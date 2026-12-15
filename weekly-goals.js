// Shared weekly goals. The server owns the credit window, roster and celebration receipt.
const weeklyGoals = (() => {
  const home = document.getElementById('weekly-goal');
  const dialog = document.getElementById('weekly-goal-dialog');
  const celebration = document.getElementById('goal-celebration');
  const presets = { chats: [1, 2, 3, 5, 8, 10, 15, 20], minutes: [15, 30, 60, 90, 120, 180] };
  let snapshot, draft, midnight, trophyTimer, pendingCelebration;
  let queue = Promise.resolve();
  let rendered = null;
  let lastRead = 0;

  function clear() {
    clearTimeout(midnight);
    clearTimeout(trophyTimer);
    pendingCelebration = false;
    snapshot = draft = null;
    lastRead = 0;
    rendered = null;
    dialog.close();
    delete dialog.dataset.busy;
    dialog.replaceChildren();
    celebration.replaceChildren();
    home.replaceChildren();
    home.hidden = true;
  }

  function showCelebration() {
    if (!pendingCelebration || document.hidden || document.querySelector('dialog[open]')) return;
    pendingCelebration = false;
    celebration.innerHTML = '<span aria-hidden="true">🏆</span><strong>You met your weekly goal!</strong>';
    clearTimeout(trophyTimer);
    trophyTimer = setTimeout(() => celebration.replaceChildren(), 5000);
  }
  document.addEventListener('close', showCelebration, true);

  // Date keys are already local calendar dates. Use UTC arithmetic on the
  // keys so that DST changes never move a Wednesday boundary.
  const dateKey = (day, offset) => new Date(Date.parse(day) + offset * 86400000).toISOString().slice(0,10);
  const weekOf = day => dateKey(day, -((new Date(day).getUTCDay() + 4) % 7));

  // Local preview only, before the RPC is installed. Never fabricate team data
  // or copy a device-only target into a shared account.
  function previewGoal(user, action, changes) {
    const key = 'gowitness-weekly-preview:' + user.authUserId;
    const state = JSON.parse(localStorage.getItem(key) || '{"targets":[]}');
    const zones = JSON.parse(localStorage.getItem('evangelism_group_timezones') || '{}');
    const zone = zones[user.groupId] || user.groupTimezone || getBrowserTimezone();
    const day = formatDateForTimezone(new Date(), zone);
    const week = weekOf(day);
    const tomorrow = dateKey(day, 1);
    const reset = localDateTimeToUTC(tomorrow + 'T00:00', zone);
    const now = new Date().toISOString();
    if (action === 'remove') state.targets = [];
    if (action === 'save') {
      if (!state.targets.length) state.start = now;
      if (state.targets[0]?.week === week) state.targets.shift();
      state.targets.unshift({ week, unit:changes.p_unit, target:changes.p_target, revision:now });
    }
    const mine = state.targets.length ? { ...state.targets[0], value:0 } : null;
    const weeks = [];
    let celebrate = false;
    if (mine) {
      const ids = new Set();
      const totals = new Map();
      const durations = new Map(chatLengthOptions.map(([id,,minutes]) => [id,minutes]));
      const logs = getStoredArray('evangelism_logs').filter(log =>
        Date.parse(log.createdAt) >= Date.parse(state.start) && Date.parse(log.createdAt) <= Date.parse(now) &&
        chatCreditsMember(log,user)
      ).sort((a,b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
      for (const log of logs) {
        if (ids.has(log.id)) continue;
        ids.add(log.id);
        const source = zones[log.groupId] || zone;
        const date = source !== zone && log.chatTime
          ? formatDateForTimezone(new Date(localDateTimeToUTC(log.date+'T'+log.chatTime,source)),zone) : log.date;
        const settings = state.targets.find(t => t.week <= date);
        if (!settings || date > day) continue;
        const period = weekOf(date);
        const before = totals.get(period) || 0;
        const value = before + (settings.unit === 'chats' ? 1 : durations.get(log.chatDuration) || 0);
        totals.set(period,value);
        if (before < settings.target && value >= settings.target) {
          weeks.push(period);
          if (period === week && action === 'read' && state.played !== week &&
              Date.parse(log.createdAt) > Date.parse(settings.revision)) {
            state.played = week;
            celebrate = true;
          }
        }
      }
      mine.value = totals.get(week) || 0;
    }
    if (action !== 'read' || celebrate) localStorage.setItem(key,JSON.stringify(state));
    return { local:true, zone, day, week, reset, mine, weeks, celebrate, people:[] };
  }

  // Serialize reads and edits so a slower response can't undo a newer result.
  function request(action, changes = {}) {
    const user = currentUser;
    queue = queue.then(async () => {
      if (!user || currentUser !== user) return;
      const writing = action !== 'read';
      try {
        const local = ['localhost','127.0.0.1','[::1]'].includes(location.hostname);
        const response = snapshot?.local ? null : await window.getSupabaseClient().rpc('gowitness_weekly_goals', {
          p_timezone: getBrowserTimezone(), p_action: action, ...changes
        });
        if (currentUser !== user) return;
        const missing = ['PGRST202','42883'].includes(response?.error?.code);
        const data = local && (missing || snapshot?.local) ? previewGoal(user,action,changes) : response?.data;
        if (!data?.day) throw response?.error || new Error('No goal data');
        const previous = snapshot;
        if (snapshot?.week !== data.week || !data.mine) pendingCelebration = false;
        snapshot = data;
        lastRead = Date.now();
        renderHome(previous);
        if (dialog.open && dialog.querySelector('.goal-roster') && (action === 'react' || data.day !== previous?.day)) {
          const scroll = dialog.querySelector('.goal-roster').scrollTop;
          const active = dialog.querySelector('.goal-segments [aria-pressed=true]').dataset.goal;
          if (data.team) {
            showTeam(active);
            dialog.querySelector('.goal-roster').scrollTop = scroll;
            const pressed = [...dialog.querySelectorAll('[data-goal=react]')].find(button =>
              button.dataset.recipient === changes.p_recipient && button.dataset.emoji === changes.p_emoji);
            pressed?.focus({preventScroll:true});
          } else dialog.close();
        } else if (dialog.open && previous?.week !== data.week) {
          dialog.close();
        }
        if ((writing && action !== 'react') || (dialog.open && !data.mine && !dialog.querySelector('.goal-presets, .goal-roster'))) dialog.close();
        if (data.celebrate) pendingCelebration = true;
        showCelebration();
        clearTimeout(midnight);
        midnight = setTimeout(refresh, Math.max(1000, Date.parse(data.reset) - Date.now() + 500));
        return true;
      } catch (error) {
        if (currentUser !== user) return;
        if (writing) {
          dialog.querySelector('[role="alert"]').textContent = error.code === '40001'
            ? 'Your goal changed on another device. Close and reopen to see it.'
            : 'Could not save your changes. Try again.';
          if (error.code === '40001') refresh();
        } else if (!snapshot) {
          rendered = null;
          home.hidden = false;
          home.innerHTML = '<div class="weekly-row">Weekly goals unavailable. <button data-goal="retry">Retry</button></div>';
        }
        return false;
      } finally {
        if (writing && user === currentUser) {
          delete dialog.dataset.busy;
          dialog.querySelectorAll('button').forEach(button => button.disabled = false);
        }
      }
    });
    return queue;
  }

  function refresh() { return request('read'); }
  // Pick up chats submitted by teammates while Home stays open.
  setInterval(() => {
    if (!document.hidden && currentUser && document.getElementById('tab-home').classList.contains('active')
        && !dialog.open && Date.now() - lastRead >= 60000) refresh();
  }, 60000);

  function bar({ value, target, unit }) {
    const ratio = value / target;
    const percent = ratio < 1 ? Math.min(99, Math.round(ratio * 100)) : Math.round(ratio * 100);
    const fill = ratio > 1 ? 100 / ratio : ratio * 100;
    return `<div class="weekly-row goal-totals"><span><b>${value}</b> of ${target} ${target === 1 ? unit.slice(0,-1) : unit}</span>
      <strong>${percent}%</strong></div>
      <div class="goal-track" aria-hidden="true"><i style="width:${fill}%"></i>${ratio > 1 ? '<em></em>' : ''}</div>`;
  }

  function period() {
    const format = key => new Date(key).toLocaleDateString('en-US', {
      weekday:'short', month:'short', day:'numeric', timeZone:'UTC'
    });
    const remaining = 7 - (Date.parse(snapshot.day) - Date.parse(snapshot.week)) / 86400000;
    return `<div class="goal-period">${format(snapshot.week)} – ${format(dateKey(snapshot.week,6))}
      <b>${remaining === 1 ? 'Ends today' : remaining + ' days left'}</b></div>`;
  }

  function milestones(goal) {
    const step = goal.unit === 'chats' ? 1 : goal.target === 15 ? 5 : goal.target <= 60 ? 10 : 15;
    const dots = Array.from({length:goal.target / step}, (_,i) => {
      const share = Math.max(0, Math.min(1, goal.value / step - i));
      return `<span data-threshold="${(i+1)*step}" class="${share === 1 ? 'hit' : ''}"
        style="--fill:${share*100}%">${share === 1 ? '✓' : ''}</span>`;
    });
    return `<div class="goal-dots" aria-hidden="true">${dots.join('')}</div>` +
      (step === 1 ? '' : `<p class="goal-step">${step} minutes per circle</p>`);
  }

  function history(weeks) {
    let best = 0, run = 0, previous;
    for (const key of [...weeks].sort()) {
      run = previous && dateKey(previous,7) === key ? run + 1 : 1;
      best = Math.max(best,run);
      previous = key;
    }
    const row = Array.from({length:7}, (_,i) => {
      const key = dateKey(snapshot.week,(i-6)*7);
      const label = i === 6 ? 'Now' : new Date(key).toLocaleDateString('en-US',{month:'numeric',day:'numeric',timeZone:'UTC'});
      const hit = weeks.has(key);
      return `<span>${label}<b class="${hit ? 'hit' : ''}" aria-label="${hit ? 'Met' : 'Incomplete'}">${hit ? '✓' : '–'}</b></span>`;
    }).join('');
    return `<h3>Weekly history</h3><div class="goal-week" aria-label="Weeks starting Wednesday">${row}</div>
      <div class="goal-records"><div>Personal best<strong>${best} ${best === 1 ? 'week' : 'weeks'}</strong></div>
      <div>Weeks completed<strong>${weeks.size}</strong></div></div>`;
  }

  function personal(details = false) {
    const goal = snapshot.mine;
    const extra = goal.value - goal.target;
    const weeks = new Set(snapshot.weeks);
    let streak = 0;
    let key = weeks.has(snapshot.week) ? snapshot.week : dateKey(snapshot.week,-7);
    while (weeks.has(key)) {
      streak++;
      key = dateKey(key,-7);
    }
    const label = streak ? `🔥 ${streak} ${streak === 1 ? 'week' : 'weeks'} in a row` : 'No streak yet';
    return `${bar(goal)}<div class="weekly-row goal-summary"><b>${label}</b>
      <span>${extra > 0 ? '+' + extra + ' over goal' : extra === 0 ? '✓ Goal met' : -extra + ' to go'}</span></div>
      ${details ? history(weeks) : milestones(goal)}`;
  }

  function roster(met) {
    return snapshot.people.filter(person => (person.value >= person.target) === met)
      .sort((a,b) => b.value / b.target - a.value / a.target);
  }

  function renderHome(previous) {
    const goal = snapshot.mine;
    const met = goal && goal.value >= goal.target;
    const team = snapshot.local ? '<p class="preview-only">Local preview · Saved on this device only</p>' : snapshot.team ? `<div class="goal-team">
      <button data-goal="met"><b>${roster(true).length}</b> met this week</button>
      <button data-goal="going"><b>${roster(false).length}</b> still going</button></div>` : '';
    const markup = `<div class="goal-inner"><div class="weekly-row">
      <h2 class="${met ? 'goal-gold' : ''}">${met ? 'Weekly goal met! 🎉' : 'Weekly goal'}</h2>
      <button class="goal-pill" data-goal="${goal ? 'view' : 'edit'}">${goal ? 'View goal' : 'Set goal'}</button></div>
      ${period()}${goal ? personal() : '<p>Choose a weekly target for chats or minutes.</p>'}</div>${team}`;
    home.hidden = false;
    if (rendered === markup && !home.querySelector('.home-loading-line')) return;
    const focus = home.contains(document.activeElement) && document.activeElement.dataset.goal;
    rendered = markup;
    home.innerHTML = markup;
    if (goal && previous?.week === snapshot.week && previous.mine?.revision === goal.revision) {
      for (const dot of home.querySelectorAll('.goal-dots .hit')) {
        if (Number(dot.dataset.threshold) > previous.mine.value) dot.classList.add('goal-pop');
      }
    }
    if (focus) home.querySelector(`[data-goal="${focus}"]`)?.focus({preventScroll:true});
  }

  function show(title, content) {
    dialog.innerHTML = `<h2 id="weekly-goal-title" tabindex="-1" autofocus>${title}</h2>${content}<p role="alert"></p>`;
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    dialog.querySelector('h2').focus({preventScroll:true});
  }

  function segments(label, items, active) {
    return `<div class="goal-segments" role="group" aria-label="${label}">${items.map(([action,text]) =>
      `<button data-goal="${action}" aria-pressed="${active === action}">${text}</button>`).join('')}</div>`;
  }

  function select(action) {
    dialog.querySelectorAll('.goal-segments button').forEach(button =>
      button.setAttribute('aria-pressed', String(button.dataset.goal === action)));
  }

  function showTeam(action) {
    if (!snapshot.team) return;
    const zone = zoneName();
    show('Team goals', `<p>${escapeHtml(snapshot.team)} · ${zone}</p>${period()}
      ${segments('Goal status', [['met',`Met (${roster(true).length})`],['going',`Still going (${roster(false).length})`]], action)}
      <div class="goal-roster" tabindex="0" aria-label="Team progress"></div><button class="goal-done" data-goal="close">Done</button>`);
    renderRoster(action);
  }

  function encouragement(person) {
    const id = person.account_id;
    const counts = snapshot.reactions.filter(r => r.recipient === id);
    const buttons = [['🙌','Celebrate'],['🔥','Fire'],['🙏','Pray']].map(([emoji,label]) => {
      const reaction = counts.find(r => r.emoji === emoji);
      if (person.mine) return reaction ? `<span>${emoji} ${reaction.total}</span>` : '';
      return `<button data-goal="react" data-recipient="${escapeHtml(id)}" data-emoji="${emoji}"
        aria-label="${label} for ${escapeHtml(person.name)}" aria-pressed="${!!reaction?.selected}">
        ${emoji} <span>${reaction?.total || 0}</span></button>`;
    }).join('');
    return buttons ? `<div class="goal-reactions">${buttons}</div>` : '';
  }

  function renderRoster(action) {
    select(action);
    const list = dialog.querySelector('.goal-roster');
    const time = new Intl.DateTimeFormat('en-US',{weekday:'short',hour:'numeric',minute:'2-digit',timeZone:snapshot.zone});
    list.innerHTML = roster(action === 'met').map(person => `
      <div class="goal-person"><div class="weekly-row"><b>${escapeHtml(person.name)}${person.mine ? ' (you)' : ''}</b>
      ${person.reached ? `<small>Met ${time.format(new Date(person.reached))}</small>` : ''}</div>${bar(person)}${action === 'met' ? encouragement(person) : ''}</div>`
    ).join('') || `<p>${action === 'met' ? 'No goals met yet this week.' : 'No goals in progress.'}</p>`;
    list.scrollTop = 0;
  }

  function icon(action, label, name) {
    return `<button data-goal="${action}" title="${label}" aria-label="${label}"><svg aria-hidden="true" viewBox="0 0 24 24"><use href="#${name}-icon"/></svg></button>`;
  }
  function trash() { return snapshot.mine ? icon('confirm','Remove goal','trash') : ''; }
  function zoneName() {
    const parts = new Intl.DateTimeFormat('en-US', {timeZone:snapshot.zone,timeZoneName:'longGeneric'}).formatToParts();
    return escapeHtml(parts.find(part => part.type === 'timeZoneName').value);
  }
  function shareNote() {
    if (snapshot.local) return `Resets Wednesday at midnight (${zoneName()}). Saved on this device only.`;
    return snapshot.team ? `Shared with ${escapeHtml(snapshot.team)}. Resets Wednesday at midnight (${zoneName()}).`
      : 'Private to you. Resets Wednesday at local midnight.';
  }

  function edit() {
    draft = { chats:3, minutes:60, revision:snapshot.mine?.revision ?? null };
    const unit = snapshot.mine?.unit || 'chats';
    if (snapshot.mine) draft[unit] = snapshot.mine.target;
    show(snapshot.mine ? 'Change weekly goal' : 'Set a weekly goal', `
      ${segments('Goal type',[['chats','Chats'],['minutes','Minutes']],unit)}
      <h3></h3><div class="goal-presets"></div>
      <p>${snapshot.mine ? 'Changes apply immediately.' : 'Starts at zero. A partial first week only counts toward your streak if you meet your goal.'} ${shareNote()}</p>
      <div class="goal-actions">${icon('save','Save goal','save')}<button data-goal="close">Cancel</button>${trash()}</div>`);
    chooseUnit(unit);
  }

  function chooseUnit(unit) {
    draft.unit = unit;
    select(unit);
    dialog.querySelector('h3').textContent = `How many ${unit} each week?`;
    const choices = dialog.querySelector('.goal-presets');
    choices.dataset.unit = unit;
    choices.innerHTML = presets[unit].map(target =>
      `<button data-goal="target" aria-pressed="${target === draft[unit]}">${target}</button>`).join('');
  }

  function write(action, reaction) {
    if (dialog.dataset.busy) return;
    dialog.dataset.busy = 'true';
    dialog.querySelectorAll('button').forEach(button => button.disabled = true);
    dialog.querySelector('[role="alert"]').textContent = '';
    const params = reaction ? {
      p_recipient:reaction.dataset.recipient, p_emoji:reaction.dataset.emoji,
      p_week:snapshot.week, p_selected:reaction.getAttribute('aria-pressed') !== 'true'
    } : { p_revision:draft.revision };
    if (action === 'save') Object.assign(params, { p_unit:draft.unit, p_target:draft[draft.unit] });
    void request(action, params);
  }

  function handleClick(event) {
    const button = event.target.closest('button[data-goal]');
    if (!button || button.disabled) return;
    const action = button.dataset.goal;
    switch (action) {
      case 'react': return write(action,button);
      case 'retry': return refresh();
      case 'met': case 'going': return dialog.open ? renderRoster(action) : showTeam(action);
      case 'view':
        draft = {revision:snapshot.mine.revision};
        return show('Your weekly goal', `${period()}${personal(true)}<p>${shareNote()}</p><div class="goal-actions">
          <button data-goal="edit">Change goal</button><button data-goal="close">Done</button>${trash()}</div>`);
      case 'edit': return edit();
      case 'chats': case 'minutes': return chooseUnit(action);
      case 'target':
        draft[draft.unit] = Number(button.textContent);
        for (const option of button.parentElement.children) option.setAttribute('aria-pressed',String(button === option));
        return;
      case 'confirm':
        return show('Remove weekly goal?', `<p>This clears your weekly goal history and streak. Your chats stay saved. A new goal starts at zero.</p>
          <div class="goal-actions"><button data-goal="close">Cancel</button><button data-goal="remove">Remove goal</button></div>`);
      case 'save': case 'remove': return write(action);
      case 'close': dialog.close();
    }
  }
  home.addEventListener('click',handleClick);
  dialog.addEventListener('click',handleClick);
  dialog.addEventListener('cancel',event => { if (dialog.dataset.busy) event.preventDefault(); });
  // The offline preview counts stored chats, which can arrive after the first read.
  function refreshLocal() {
    const user = currentUser;
    return queue.then(() => {
      if (currentUser === user && snapshot?.local) return refresh();
    });
  }
  return {refresh, refreshLocal, clear};
})();

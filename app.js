const blockedTerms = [
  'fuck', 'fucking', 'fucked', 'fucker', 'motherfucker', 'shit', 'bullshit',
  'shitty', 'asshole', 'bitch', 'bastard', 'dickhead', 'goddamn', 'damn',
  'cunt', 'prick', 'douchebag', 'piss', 'pissed', 'bullshitting', 'dumbass',
  'jackass', 'dipshit', 'shithead', 'fuck off',
  'blowjob', 'handjob', 'rimjob', 'deepthroat', 'sexting', 'sextape',
  'send nudes', 'nude pics', 'fuck me', 'finger me', 'suck my dick',
  'jerk off', 'jack off', 'cumshot', 'gangbang',
  'send me nudes', 'show me your tits', 'send a dick pic', 'send a nude pic',
  'blow job', 'hand job', 'rim job', 'sex tape', 'deep throat',
  'mother fucker', 'bull shit', 'ass hole', 'dick head', 'god damn', 'douche bag',
  'dumb ass', 'jack ass', 'dip shit', 'shit head', 'cum shot', 'gang bang',
];
const blockedExpressions = blockedTerms.map((term) => {
  const words = term.split(' ');
  const final = words.pop();
  // Some plurals change the ending rather than appending a single s.
  const ending = final.endsWith('y') ? '(?:' + final + '|' + final.slice(0, -1) + 'ies)' : final + '(?:es|s)?';
  return new RegExp('(?:^| )' + [...words, ending].join(' ') + '(?= |$)', 'u');
});

function containsBlockedText(value) {
  const words = value.normalize('NFKD').toLowerCase().replace(/\p{M}/gu, '').match(/[\p{L}\p{N}]+/gu) ?? [];
  const text = words.join(' ');
  const joinedLetters = text.replace(/(?:^| )\p{L}(?: \p{L})+(?= |$)/gu, (run) =>
    (run.startsWith(' ') ? ' ' : '') + run.replaceAll(' ', ''));
  return blockedExpressions.some((expression) => expression.test(text) || expression.test(joinedLetters));
}

function firstBlockedChatField(form) {
  return [...form.querySelectorAll('input[type="text"], textarea')]
    .find((field) => containsBlockedText(field.value));
}

function showBlockedChatNotice(field) {
  const dialog = document.getElementById('blocked-chat-notice');
  dialog.addEventListener('close', () => {
    if (field.getClientRects().length) field.focus();
  }, { once: true });
  if (!dialog.open) dialog.showModal();
}

// Keep keyboard focus visible without drawing a ring after a pointer click.
document.addEventListener('pointerdown', () => {
  document.documentElement.setAttribute('data-pointer-focus', '');
}, { capture: true });
document.addEventListener('keydown', event => {
  if (!event.altKey && !event.ctrlKey && !event.metaKey) {
    document.documentElement.removeAttribute('data-pointer-focus');
  }
}, { capture: true });

// Convert a Date or ISO string to the format a datetime-local input expects
// (YYYY-MM-DDTHH:mm in local time). Avoids the value being cleared by the
// browser when given an ISO string with a timezone suffix.
function toLocalDateTimeInput(value) {
  if (value === null || value === undefined || value === '') return '';

  const stringValue = String(value).trim();
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(stringValue)) {
    return stringValue;
  }

  const d = new Date(stringValue);
  if (isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function getBrowserTimezone() {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
}

function getTimezoneOptions() {
  const supportedTimezones = typeof Intl.supportedValuesOf === 'function'
    ? Intl.supportedValuesOf('timeZone')
    : [];
  if (!supportedTimezones.includes('UTC')) supportedTimezones.unshift('UTC');

  if (typeof Intl.supportedValuesOf === 'function') {
    return supportedTimezones;
  }
  return [
    'UTC', 'America/Los_Angeles', 'America/Denver', 'America/Chicago',
    'America/New_York', 'America/Sao_Paulo', 'Europe/London', 'Europe/Paris',
    'Africa/Johannesburg', 'Asia/Dubai', 'Asia/Kolkata', 'Asia/Singapore',
    'Asia/Tokyo', 'Australia/Sydney', 'Pacific/Auckland'
  ];
}

function populateTimezoneSelect(selectId, selectedTimezone) {
  const select = document.getElementById(selectId);
  if (!select) return;

  const options = getTimezoneOptions();
  if (selectedTimezone && !options.includes(selectedTimezone)) options.unshift(selectedTimezone);
  select.innerHTML = options.map(timezone => (
    `<option value="${escapeHtml(timezone)}">${escapeHtml(timezone.replace(/_/g, ' '))}</option>`
  )).join('');
  select.value = selectedTimezone && options.includes(selectedTimezone)
    ? selectedTimezone
    : getBrowserTimezone();
}

function getTimezoneDateParts(date, timezone) {
  return Object.fromEntries(new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
  }).formatToParts(date).filter(part => part.type !== 'literal').map(part => [part.type, part.value]));
}

function formatDateForTimezone(date, timezone) {
  const parts = getTimezoneDateParts(date, timezone);
  return `${parts.year}-${parts.month}-${parts.day}`;
}

function timezoneOffsetMilliseconds(date, timezone) {
  const parts = getTimezoneDateParts(date, timezone);
  const asUTC = Date.UTC(
    Number(parts.year), Number(parts.month) - 1, Number(parts.day),
    Number(parts.hour), Number(parts.minute), Number(parts.second)
  );
  return asUTC - date.getTime();
}

function eventTimezoneLabel(date, eventTimezone, viewerTimezone) {
  if (eventTimezone === viewerTimezone) return '';

  const zoneName = (timeZone, timeZoneName, locale) => new Intl.DateTimeFormat(locale, {
    timeZone, timeZoneName
  }).formatToParts(date).find(part => part.type === 'timeZoneName')?.value;

  // City IDs such as Detroit and New York can represent the same time zone.
  if (zoneName(eventTimezone, 'longGeneric', 'en-US') === zoneName(viewerTimezone, 'longGeneric', 'en-US')
    && timezoneOffsetMilliseconds(date, eventTimezone) === timezoneOffsetMilliseconds(date, viewerTimezone)) return '';

  return zoneName(eventTimezone, 'short');
}

function localDateTimeToUTC(value, timezone) {
  const match = String(value || '').match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
  if (!match) return new Date(value).toISOString();

  const localAsUTC = Date.UTC(
    Number(match[1]), Number(match[2]) - 1, Number(match[3]),
    Number(match[4]), Number(match[5])
  );
  let utcMilliseconds = localAsUTC - timezoneOffsetMilliseconds(new Date(localAsUTC), timezone);
  utcMilliseconds = localAsUTC - timezoneOffsetMilliseconds(new Date(utcMilliseconds), timezone);
  return new Date(utcMilliseconds).toISOString();
}

function utcToTimezoneDateTimeInput(value, timezone) {
  const parts = getTimezoneDateParts(new Date(value), timezone);
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}

const eventUrgencyWindowMs = 48 * 60 * 60 * 1000;
const singleDayEventDurationMs = 5 * 60 * 60 * 1000;
let eventDetailsSchemaAvailable = null;
let eventBadgePreviewEvents = [];

function eventRulePreviewSamples(now, groupName, timezone, userId) {
  if (!new URLSearchParams(location.search).has('event-urgency-samples')) return [];

  const samples = [
    ['in-progress', 'In progress · Going', -20 * 60 * 1000, 'going'],
    ['going-soon', 'Starts in 12 hours · Going', 12 * 60 * 60 * 1000, 'going'],
    ['maybe-tomorrow', 'Starts in 30 hours · Maybe', 30 * 60 * 60 * 1000, 'maybe'],
    ['declined-tomorrow', 'Starts in 40 hours · Declined', 40 * 60 * 60 * 1000, 'not_going'],
    ['no-response', 'Starts in 47 hours · No response', 47 * 60 * 60 * 1000, ''],
    ['outside-window', 'Starts in 50 hours · No response', 50 * 60 * 60 * 1000, '']
  ];

  return samples.map(([id, label, offset, response]) => ({
    id: `preview-event-${id}`,
    groupName,
    title: `Sample · ${label}`,
    organizer: 'Alex',
    datetime: new Date(now + offset).toISOString(),
    timezone,
    status: 'Confirmed',
    location: 'Sample meeting point',
    address: 'Preview-only sample address',
    description: 'Preview sample only. This event is not saved to the group.',
    instructions: '',
    rsvps: response && userId ? { [userId]: response } : {},
    previewOnly: true
  }));
}

function getEventTimeBounds(event, fallbackTimezone = getBrowserTimezone()) {
  const start = Date.parse(event.datetime);
  if (!Number.isFinite(start)) return { start: NaN, end: NaN };

  const timezone = event.timezone || fallbackTimezone;
  const firstDay = formatDateForTimezone(new Date(start), timezone);
  const lastDay = event.endDate || event.end_date || firstDay;
  if (lastDay === firstDay) return { start, end: start + singleDayEventDurationMs };

  // Multi-day outings run through the end of their final local calendar day.
  const [year, month, day] = lastDay.split('-').map(Number);
  const nextDay = new Date(Date.UTC(year, month - 1, day + 1)).toISOString().slice(0, 10);
  const end = new Date(localDateTimeToUTC(`${nextDay}T00:00`, timezone)).getTime();
  return { start, end: Number.isFinite(end) && end > start ? end : NaN };
}

function refreshEventCardUrgency() {
  clearTimeout(eventUrgencyTimer);
  const now = Date.now();
  let nextChangeAt = refreshUpcomingEventBadge(now);
  const list = document.getElementById('calendar-event-list');
  let removedExpiredCard = false;
  list.querySelectorAll('.event-card').forEach(card => {
    const start = Number(card.dataset.eventStartMs);
    const end = Number(card.dataset.eventEndMs);
    if (eventsView === 'list' && Number.isFinite(end) && end <= now) {
      card.remove();
      removedExpiredCard = true;
      return;
    }
    if (!(end > now)) card.querySelector('.rsvp-buttons')?.remove();
    const urgent = Number.isFinite(start) && Number.isFinite(end)
      && start <= now + eventUrgencyWindowMs && now < end;
    const response = card.dataset.eventRsvp || '';
    const urgentRsvp = urgent && ['going', 'maybe'].includes(response);

    card.classList.toggle('is-urgent', urgent);
    card.classList.toggle('is-urgent-rsvp', urgentRsvp);
    card.querySelector('.event-date')?.classList.toggle('is-urgent', urgent);
    const countdown = card.querySelector('.event-countdown');
    if (countdown) {
      countdown.hidden = !urgentRsvp;
      if (urgentRsvp) {
        const remaining = start - now;
        const hour = 60 * 60 * 1000;
        const hours = Math.floor(remaining / hour);
        countdown.querySelector('.event-countdown-label').textContent = remaining <= 0 ? 'Happening now'
          : hours ? `In ${hours} hour${hours === 1 ? '' : 's'}` : 'In less than an hour';
        if (remaining > 0) nextChangeAt = Math.min(nextChangeAt, now + remaining % hour + 1);
      }
    }

    if (Number.isFinite(start) && start - eventUrgencyWindowMs > now) {
      nextChangeAt = Math.min(nextChangeAt, start - eventUrgencyWindowMs);
    }
    if (Number.isFinite(start) && start > now) nextChangeAt = Math.min(nextChangeAt, start);
    if (Number.isFinite(end) && end > now) nextChangeAt = Math.min(nextChangeAt, end);
  });
  if (removedExpiredCard && !list.childElementCount) {
    list.innerHTML = '<p class="empty-state">No upcoming outings match this filter.</p>';
  }

  if (Number.isFinite(nextChangeAt)) {
    const delay = Math.max(250, Math.min(nextChangeAt - now + 50, 2147483647));
    eventUrgencyTimer = setTimeout(refreshEventCardUrgency, delay);
  }
}

function refreshUpcomingEventBadge(now) {
  const badge = document.getElementById('upcoming-event-badge');
  const eventTab = badge.closest('button');
  let showBadge = false;
  let nextChangeAt = Infinity;
  const userId = currentUser?.authUserId;

  if (userId && document.getElementById('upcoming-event-badge-setting').checked) {
    const group = getEffectiveGroupName();
    const events = [...getStoredArray(eventCacheKey()), ...eventBadgePreviewEvents];
    // Use the whole group's list so filtering Events does not hide the badge.
    for (const event of events) {
      if (event.groupName !== group || /^cancel/i.test(event.status || '')
        || !['going', 'maybe'].includes(event.rsvps?.[userId])) continue;
      const { start, end } = getEventTimeBounds(event, currentEventCalendarTimezone());
      if (!(end > now)) continue;
      const begins = start - eventUrgencyWindowMs;
      if (begins > now) nextChangeAt = Math.min(nextChangeAt, begins);
      else {
        showBadge = true;
        nextChangeAt = Math.min(nextChangeAt, end);
      }
    }
  }

  badge.hidden = !showBadge;
  eventTab.setAttribute('aria-label', showBadge ? 'Events, upcoming outing' : 'Events');
  return nextChangeAt;
}

// --- STATE MANAGEMENT ---
let currentUser = null;
let activeGroupName = null;
const releaseNotesSeenKeyPrefix = 'tracking_app_release_notes_seen';
let selectedStatsRange = 'all';
let selectedStatsScope = 'all-teams';
let selectedStatsMetric = 'chats';
let selectedStatsInterval = 'day';
let eventsView = 'list';
const eventFilters = [
  { label: 'All Events' },
  { label: 'Attending, Maybe', responses: ['going', 'maybe'] },
  { label: 'No response', responses: [''] },
  { label: 'Declined', responses: ['not_going'] }
];
let eventFilterIndex = 0;
let eventUrgencyTimer = null;
const pendingEventRsvpsKey = 'evangelism_pending_event_rsvps';
let eventRsvpSyncPromise = null;
let eventRsvpRevision = 0;
let eventCalendarMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
let eventCalendarDate = new Date().toISOString().slice(0, 10);
let eventCalendarRefreshVersion = 0;
let eventAudienceCatalog = null;
let eventCalendarTimezone = null;
let dashboardSelectedTeams = null;
let dashboardAvailableTeams = [];
let dashboardPinnedTeamName = null;
let logScopeFilter = 'all-teams';
let chatCalendarMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
let selectedChatCalendarDate = '';
let chatDateDefault = '';
let chatDateDefaultTimezone = '';
let chatTimeDefault = '';
const chatLengthOptions = [
  ['under-10m', '10 min', 10],
  ['10-20m', '20 min', 20],
  ['about-30m', '30 min', 30],
  ['about-45m', '45 min', 45],
  ['about-1h', '60 min', 60],
  ['about-1-5h', '90 min', 90],
  ['90m-plus', '90+ min', 90, { openEnded: true }]
];
const chatLengthLabels = new Map(chatLengthOptions);
const chatReactionOptions = [
  { emoji: '❤️', name: 'Heart' },
  { emoji: '🔥', name: 'Fire' },
  { emoji: '🙏', name: 'Prayer' },
  { emoji: '😮', name: 'Wow' }
];
const logViewState = {
  search: '',
  progress: 'all',
  evangelist: 'all',
  sort: 'date-desc',
  limit: 20
};
let logRenderVersion = 0;
const deletedChatIds = new Set();

function getReleaseNotesSeenKey(version) {
  return `${releaseNotesSeenKeyPrefix}:${currentUser.authUserId}:${version}`;
}

function parseReleaseDate(value) {
  const match = String(value || '').trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!match) return null;

  const month = Number(match[1]);
  const day = Number(match[2]);
  const year = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;

  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    return null;
  }
  return date;
}

const releaseNotesDialog = document.getElementById('release-notes-modal');

function showReleaseNotesIfNeeded() {
  const release = window.TRACKING_APP_CHANGELOG;
  if (releaseNotesDialog.open || !currentUser || !release || !release.version
    || !Array.isArray(release.changes) || release.changes.length === 0) return;

  const releaseDate = parseReleaseDate(release.releaseDate);
  const userCreatedAt = new Date(currentUser.createdAt || '');
  if (!releaseDate || Number.isNaN(userCreatedAt.getTime())) return;
  const userCreatedDate = Date.UTC(
    userCreatedAt.getUTCFullYear(),
    userCreatedAt.getUTCMonth(),
    userCreatedAt.getUTCDate()
  );
  if (userCreatedDate >= releaseDate.getTime()) return;

  const changes = release.changes
    .filter(change => typeof change === 'string')
    .map(change => change.trim())
    .filter(Boolean);
  const seenKey = getReleaseNotesSeenKey(release.version);
  if (!changes.length || localStorage.getItem(seenKey) === 'true') return;

  document.getElementById('release-notes-title').textContent = release.title || "What's new";
  document.getElementById('release-notes-version').textContent = `Version ${release.version}`;
  const list = document.getElementById('release-notes-list');
  list.textContent = '';
  changes.forEach(change => {
    const item = document.createElement('li');
    item.textContent = change;
    list.appendChild(item);
  });

  releaseNotesDialog.showModal();
  list.parentElement.scrollTop = 0;
  releaseNotesDialog.addEventListener('close', () => {
    localStorage.setItem(seenKey, 'true');
  }, { once: true });
}

document.getElementById('team-log-disclosure').addEventListener('toggle', event => {
  if (event.target.open) {
    // The initial disclosure toggle can run before session restoration finishes.
    if (currentUser && document.getElementById('tab-chat-log').classList.contains('active')) renderLogs();
  } else {
    logRenderVersion++;
  }
});

function bindWitnessDisclosure(toggleId, contentId, period) {
  document.getElementById(toggleId)?.addEventListener('click', event => {
  const content = document.getElementById(contentId);
  content.hidden = !content.hidden;
  event.currentTarget.setAttribute('aria-expanded', String(!content.hidden));
  if (!content.hidden) renderWitnessesToday(period);
  });
}
bindWitnessDisclosure('witnesses-today-toggle', 'witnesses-today-content', 'today');
bindWitnessDisclosure('witnesses-yesterday-toggle', 'witnesses-yesterday-content', 'yesterday');
document.querySelector('#dashboard-today-chats .dashboard-section-toggle')?.addEventListener('click', event => {
  const toggle = event.currentTarget;
  const content = document.getElementById(toggle.getAttribute('aria-controls'));
  if (!content) return;
  content.hidden = !content.hidden;
  toggle.setAttribute('aria-expanded', String(!content.hidden));
});
document.getElementById('home-new-chat')?.addEventListener('click', () => openChatProgressPicker());

const homeTeamFilterDialog = document.getElementById('home-team-filter-dialog');

function homeTeamFilterStorageKey() {
  const accountId = currentUser?.authUserId || currentUser?.email || 'local';
  return `tracking-home-team-filter:${accountId}`;
}

function getDashboardTeamSelection() {
  return Array.isArray(dashboardSelectedTeams) ? dashboardSelectedTeams : [];
}

function isDashboardTeamVisible(teamName) {
  const selected = getDashboardTeamSelection();
  return selected.length === 0 || selected.includes(String(teamName || ''));
}

function updateHomeTeamFilterLabel() {
  const label = document.getElementById('home-team-filter-label');
  if (!label) return;
  const selected = getDashboardTeamSelection();
  label.textContent = !selected.length ? 'All teams'
    : selected.length === 1 ? '1 team' : `${selected.length} teams`;
}

function initializeDashboardTeamFilter({ initial = false } = {}) {
  const primaryTeam = currentUser?.primaryTeamName || currentUser?.groupName;
  // Restore the saved choice before scanning local history. Validate once the roster arrives.
  const available = initial ? [] : loadLocalGroupsFromStorage()
    .map(group => group.name);
  dashboardAvailableTeams = [...new Set([...available, primaryTeam].filter(name => name && name !== 'System'))]
    .sort((first, second) => first.localeCompare(second));
  dashboardPinnedTeamName = dashboardAvailableTeams.includes(primaryTeam) ? primaryTeam : null;

  let savedSelection = null;
  try {
    const saved = localStorage.getItem(homeTeamFilterStorageKey());
    if (saved !== null) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        const availableSelection = [...new Set(parsed.filter(name => initial ? typeof name === "string" && name : dashboardAvailableTeams.includes(name)))];
        if (parsed.length === 0 || availableSelection.length) savedSelection = availableSelection;
      }
    }
  } catch {
    savedSelection = null;
  }

  dashboardSelectedTeams = savedSelection ?? (dashboardPinnedTeamName ? [dashboardPinnedTeamName] : []);
  updateHomeTeamFilterLabel();
}

function renderHomeTeamFilterOptions() {
  const options = document.getElementById('home-team-filter-options');
  if (!options) return;
  const selected = new Set(getDashboardTeamSelection());
  const orderedTeams = dashboardPinnedTeamName
    ? [dashboardPinnedTeamName, ...dashboardAvailableTeams.filter(name => name !== dashboardPinnedTeamName)]
    : dashboardAvailableTeams;
  options.replaceChildren(...orderedTeams.map((teamName, index) => {
    const label = document.createElement('label');
    label.className = 'home-team-filter-option';
    const isPinned = teamName === dashboardPinnedTeamName;
    if (isPinned) label.classList.add('home-team-filter-option-pinned');
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.value = teamName;
    checkbox.checked = selected.size === 0 || selected.has(teamName);
    checkbox.id = `home-team-filter-${index}`;
    const text = document.createElement('span');
    text.className = 'home-team-filter-option-name';
    text.textContent = teamName;
    label.append(checkbox, text);
    if (isPinned) {
      const pinnedLabel = document.createElement('span');
      pinnedLabel.className = 'home-team-filter-pinned-label';
      pinnedLabel.textContent = 'Your team';
      label.appendChild(pinnedLabel);
    }
    return label;
  }));
  if (!dashboardAvailableTeams.length) {
    const empty = document.createElement('p');
    empty.className = 'empty-state';
    empty.textContent = 'No teams are available yet.';
    options.appendChild(empty);
    return;
  }
  const noResults = document.createElement('p');
  noResults.id = 'home-team-filter-no-results';
  noResults.className = 'empty-state';
  noResults.textContent = dashboardPinnedTeamName
    ? 'No other teams match your search.'
    : 'No teams match your search.';
  noResults.hidden = true;
  options.appendChild(noResults);
  const search = document.getElementById('home-team-filter-search');
  if (search) search.value = '';
  filterHomeTeamFilterOptions();
}

function filterHomeTeamFilterOptions() {
  const search = document.getElementById('home-team-filter-search');
  const query = search?.value.trim().toLocaleLowerCase() || '';
  const options = document.getElementById('home-team-filter-options');
  if (!options) return;
  let hasOtherMatches = false;
  options.querySelectorAll('.home-team-filter-option').forEach(label => {
    const pinned = label.classList.contains('home-team-filter-option-pinned');
    const name = label.querySelector('.home-team-filter-option-name')?.textContent || '';
    const matches = pinned || name.toLocaleLowerCase().includes(query);
    label.hidden = !matches;
    if (!pinned && matches) hasOtherMatches = true;
  });
  const noResults = document.getElementById('home-team-filter-no-results');
  if (noResults) noResults.hidden = !query || hasOtherMatches;
}

document.getElementById('home-team-filter-search')?.addEventListener('input', filterHomeTeamFilterOptions);

async function openHomeTeamFilter() {
  const dialog = homeTeamFilterDialog;
  if (!dialog) return;
  await loadChatLogsFromSupabase();
  const supabase = window.getSupabaseClient ? window.getSupabaseClient() : null;
  if (supabase) {
    const { data, error } = await supabase.rpc('dashboard_team_catalog');
    if (!error && Array.isArray(data)) {
      const groupIds = JSON.parse(localStorage.getItem('evangelism_group_ids') || '{}');
      data.forEach(group => {
        if (group.id && group.name) groupIds[group.name] = group.id;
      });
      localStorage.setItem('evangelism_group_ids', JSON.stringify(groupIds));
    } else if (error) {
      console.warn('Unable to load teams for the Home filter:', error.message);
    }
  }
  initializeDashboardTeamFilter();
  if (!dashboardAvailableTeams.length) return;
  renderHomeTeamFilterOptions();
  dialog.showModal();
}

document.getElementById('home-team-filter-button')?.addEventListener('click', openHomeTeamFilter);
document.getElementById('home-team-select-all')?.addEventListener('click', () => {
  document.querySelectorAll('#home-team-filter-options input[type="checkbox"]').forEach(input => { input.checked = true; });
});
document.getElementById('home-team-clear-all')?.addEventListener('click', () => {
  document.querySelectorAll('#home-team-filter-options input[type="checkbox"]').forEach(input => { input.checked = false; });
});
document.getElementById('home-team-filter-cancel')?.addEventListener('click', () => homeTeamFilterDialog?.close());
document.getElementById('home-team-filter-apply')?.addEventListener('click', () => {
  const chosen = Array.from(document.querySelectorAll('#home-team-filter-options input[type="checkbox"]:checked'))
    .map(input => input.value);
  if (!chosen.length) return;
  dashboardSelectedTeams = chosen.length === dashboardAvailableTeams.length ? [] : chosen;
  localStorage.setItem(homeTeamFilterStorageKey(), JSON.stringify(dashboardSelectedTeams));
  updateHomeTeamFilterLabel();
  homeTeamFilterDialog?.close();
  void renderWitnessesToday('today');
  void renderWitnessesToday('yesterday');
  renderChatCalendar();
  void renderTeamAchievements();
  renderDashboardRecentTotals(getStoredArray('evangelism_logs'));
});

document.querySelectorAll('[data-log-scope]').forEach(button => {
  button.addEventListener('click', () => {
    logScopeFilter = button.dataset.logScope;
    syncLogScopeControls();
    document.querySelectorAll('[data-log-scope]').forEach(filterButton => {
      filterButton.setAttribute('aria-pressed', String(filterButton.dataset.logScope === logScopeFilter));
    });
    logViewState.limit = 20;
    void renderLogs();
  });
});

function syncLogScopeControls() {
  const evangelistFilter = document.getElementById('log-evangelist-filter');
  const evangelistGroup = evangelistFilter?.closest('.form-group');
  const hideEvangelists = logScopeFilter === 'all-teams' || logScopeFilter === 'my-log';
  if (evangelistGroup) evangelistGroup.hidden = hideEvangelists;
  if (hideEvangelists) {
    logViewState.evangelist = 'all';
    if (evangelistFilter) evangelistFilter.value = 'all';
  }
}

syncLogScopeControls();

document.querySelectorAll('[data-tab]:not(.tab-btn)').forEach(button => {
  button.addEventListener('click', () => {
    const tabId = button.dataset.tab;
    if (button.dataset.logEntry) setChatLogBackLink(button.dataset.logEntry);
    switchTab(tabId);
    if (tabId === 'tab-chat-log') void renderLogs();
    if (tabId === 'tab-team' && button.dataset.statsTeamAction) {
      void renderTeam().then(() => {
        const target = button.dataset.statsTeamAction === 'photos'
          ? document.getElementById('team-photos-disclosure')
          : document.getElementById('team-list');
        if (target?.tagName === 'DETAILS') target.open = true;
        target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  });
});

function setChatLogBackLink(entryPoint) {
  const back = document.getElementById('full-chat-log-back');
  if (!back) return;
  const fromStats = entryPoint === 'stats';
  back.dataset.tab = fromStats ? 'tab-stats' : 'tab-home';
  back.textContent = fromStats ? '← Back to Stats' : '← Back to Home';
}

// A shared device can cache outings for multiple accounts with different audiences.
function eventCacheKey() {
  return currentUser?.authUserId ? `evangelism_events:${currentUser.authUserId}` : 'evangelism_events';
}

function getStoredArray(key) {
  try {
    const value = localStorage.getItem(key);
    const parsed = value ? JSON.parse(value) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.warn(`Unable to parse ${key} from localStorage. Resetting to empty array.`);
    return [];
  }
}

async function loadTeamDataFromSupabase() {
  const viewer = currentUser;
  const supabase = window.getSupabaseClient ? window.getSupabaseClient() : null;
  if (!supabase) {
    return getStoredArray('evangelism_team').map(member => ({
      ...member,
      authUserId: member.authUserId || ''
    }));
  }

  try {
    const { data, error } = await supabase
      .from('users')
      .select('auth_user_id, full_name, email, role, group_id, groups!group_id(name)');

    if (error || !data) {
      console.warn('Supabase user query failed:', error ? error.message : 'No data returned.');
      return getStoredArray('evangelism_team');
    }

    const mapped = data.map(user => ({
      authUserId: user.auth_user_id,
      name: user.full_name,
      email: user.email,
      role: user.role,
      groupId: user.group_id,
      groupName: user.groups && user.groups.name ? user.groups.name : 'System'
    }));

    if (viewer !== currentUser) return [];
    localStorage.setItem('evangelism_team', JSON.stringify(mapped));
    return mapped;
  } catch (error) {
    console.warn('Unable to load team data from Supabase, using localStorage fallback.', error);
    return getStoredArray('evangelism_team');
  }
}

async function loadOwnProfileDetails(userId) {
  const localKey = `evangelism_profile_${userId || 'local'}`;
  const supabase = window.getSupabaseClient ? window.getSupabaseClient() : null;
  if (!supabase || !userId) {
    try { return JSON.parse(localStorage.getItem(localKey) || '{}'); } catch { return {}; }
  }
  const { data, error } = await supabase
    .from('users')
    .select('profile')
    .eq('auth_user_id', userId)
    .maybeSingle();
  if (error) {
    console.warn('Optional profile details are unavailable:', error.message);
    return {};
  }
  return data?.profile && typeof data.profile === 'object' ? data.profile : {};
}

async function loadTeamPhotosFromSupabase() {
  const supabase = window.getSupabaseClient ? window.getSupabaseClient() : null;
  const storedPhotos = getStoredArray('evangelism_team_photos');
  if (!supabase) return storedPhotos;

  try {
    const groupId = await getEffectiveGroupIdAsync();
    const { data, error } = await supabase
      .from('team_photos')
      .select('*, users!team_photos_author_id_fkey(full_name)')
      .eq('group_id', groupId)
      .order('created_at', { ascending: false });

    if (error || !data) {
      console.warn('Supabase team photo query failed:', error ? error.message : 'No data returned.');
      return storedPhotos;
    }

    const mapped = data.map(photo => ({
      id: photo.id,
      groupName: getEffectiveGroupName(),
      authorId: photo.author_id,
      authorName: photo.users && photo.users.full_name
        ? photo.users.full_name
        : getChatAuthorName({ authorId: photo.author_id }) || photo.author_name || '',
      photo: photo.photo_url || '',
      date: photo.photo_date || photo.created_at || '',
      note: photo.note || '',
      createdAt: photo.created_at || ''
    }));

    const currentGroup = getEffectiveGroupName();
    const remoteIds = new Set(mapped.map(photo => String(photo.id)));
    const cachedOnly = storedPhotos.filter(photo => (
      photo.groupName === currentGroup && !remoteIds.has(String(photo.id))
    ));
    const merged = [...mapped, ...cachedOnly];
    localStorage.setItem('evangelism_team_photos', JSON.stringify(merged));
    return merged;
  } catch (error) {
    console.warn('Unable to load team photos from Supabase, using localStorage fallback.', error);
    return storedPhotos;
  }
}

async function loadDashboardChatPages(makeQuery) {
  const logs = [];
  const pageSize = 1000;
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await makeQuery()
      .order('created_at', { ascending: false }).order('id')
      .range(offset, offset + pageSize - 1);
    if (error || !data) return { data: null, error, incomplete: logs.length > 0 };
    logs.push(...data);
    if (data.length < pageSize) return { data: logs, error: null };
  }
}

async function loadChatLogsFromSupabase({ requireFresh = false } = {}) {
  const supabase = window.getSupabaseClient ? window.getSupabaseClient() : null;
  if (!supabase) return getStoredArray('evangelism_logs');
  const user = currentUser;

  try {
    let { data, error, incomplete } = await loadDashboardChatPages(() => supabase.rpc('all_chat_logs_for_dashboard'));
    if (currentUser !== user) return [];
    if (!data && !incomplete) {
      const isSuperAdmin = user?.role === 'super_admin';
      const groupId = isSuperAdmin ? null : await getEffectiveGroupIdAsync();
      ({ data, error } = await loadDashboardChatPages(() => isSuperAdmin
        ? supabase.from('chat_logs').select('*, groups!group_id(name)')
        : supabase.from('chat_logs').select('*').eq('group_id', groupId)));
    }

    if (currentUser !== user) return [];
    if (error || !data) {
      if (requireFresh) throw error || new Error('Missing chat data');
      console.warn('Supabase chat log query failed:', error ? error.message : 'No data returned.');
      return getStoredArray('evangelism_logs');
    }

    const authors = teamNamesById();
    authors.set(user.authUserId, user.name);
    const mapped = data.filter(log => !deletedChatIds.has(String(log.id))).map(log => ({
      id: log.id,
      groupId: log.group_id || '',
      authorId: log.author_id,
      authorName: authors.get(String(log.author_id)) || log.author_name || log.author_id || '',
      groupName: log.group_name || log.groups?.name || getEffectiveGroupName(),
      name: log.person_name,
      date: log.log_date,
      chatTime: log.chat_time ? String(log.chat_time).slice(0, 5) : '',
      chatDuration: log.chat_duration || '',
      evangelists: log.evangelists || [],
      progress: log.progress || 0,
      heardGospelCount: log.heard_gospel_count || 0,
      professedCount: log.professed_count || 0,
      notes: log.notes || '',
      location: log.location || '',
      church: log.church || '',
      photo: log.photo_url || '',
      createdAt: log.created_at || (log.id && !isNaN(Number(log.id)) && Number(log.id) > 1000000000000 ? new Date(Number(log.id)).toISOString() : '')
    }));

    localStorage.setItem('evangelism_logs', JSON.stringify(mapped));
    return mapped;
  } catch (error) {
    if (currentUser !== user) return [];
    if (requireFresh) throw error;
    console.warn('Unable to load chat logs from Supabase, using localStorage fallback.', error);
    return getStoredArray('evangelism_logs');
  }
}

function setEventLoadStatus(message, { retryable = false } = {}) {
  const status = document.getElementById('event-load-status');
  if (!status) return;
  status.replaceChildren();
  if (!message) return;

  status.append(document.createTextNode(message));
  if (retryable) {
    status.append(document.createTextNode(' '));
    const retry = document.createElement('button');
    retry.type = 'button';
    retry.className = 'event-load-retry';
    retry.textContent = 'Retry';
    retry.addEventListener('click', async () => {
      retry.disabled = true;
      retry.textContent = 'Retrying…';
      await renderCalendar();
    }, { once: true });
    status.append(retry);
  }
}

function showEventLoadFallbackStatus() {
  const hasCachedEvents = getStoredArray(eventCacheKey()).some(event => event.groupName === getEffectiveGroupName());
  if (hasCachedEvents) setEventLoadStatus('');
  else setEventLoadStatus('Live events could not be loaded. Check your connection and retry.', { retryable: true });
}

function applyPendingEventRsvps(events) {
  const eventsById = new Map(events.map(event => [String(event.id), event]));
  for (const { eventId, userId, response } of readPendingEventRsvps()) {
    const event = eventsById.get(String(eventId));
    if (event && String(userId) === String(currentUser?.authUserId)) {
      event.confirmedRsvp ??= event.rsvps[userId] || '';
      event.rsvps[userId] = response;
    }
  }
}

async function loadEventsFromSupabase(groupTimezone, isCurrent) {
  const supabase = window.getSupabaseClient ? window.getSupabaseClient() : null;
  if (!supabase) return getStoredArray(eventCacheKey());

  try {
    const groupId = await getEffectiveGroupIdAsync();
    if (!isCurrent()) return [];

    // Hosted deployments grant access through the event catalog. It includes
    // attendees from invited teams without exposing their account identifiers.
    const { data: catalog, error: catalogError } = await supabase.rpc('gowitness_event_catalog');
    const audienceCatalogUnavailable = catalogError?.code === 'PGRST202';
    if (!isCurrent()) return [];
    if (!catalogError && Array.isArray(catalog?.events)) {
      const groupName = getEffectiveGroupName();
      const userId = currentUser?.authUserId;
      eventAudienceCatalog = catalog.audience_rules
        ? { primaryTeamId: catalog.primary_team_id, activeTeamId: groupId, teams: catalog.teams, userId, groupName } : null;
      refreshEventCreateButton();
      const events = catalog.events.filter(event => (catalog.audience_rules && currentUser?.role !== 'super_admin')
        || String(event.group_id) === String(groupId)
        || (Array.isArray(event.team_ids) && event.team_ids.some(teamId => String(teamId) === String(groupId)))
        || event.audience_mode === 'everyone')
        .map(event => {
          const ownRsvp = event.rsvps.find(response => response.mine);
          return {
            id: String(event.id), groupName, groupId: event.group_id, teamIds: event.team_ids,
            organizerTeamName: event.organizer_team_name, audienceMode: event.audience_mode,
            invitedTeams: Array.isArray(event.invited_teams)
              ? event.invited_teams.map(team => team.name).filter(Boolean) : [],
            title: event.title, organizer: event.organizer_name || '', datetime: event.event_datetime,
            timezone: event.event_timezone || groupTimezone, endDate: event.end_date || '',
            status: event.status || 'Confirmed', location: event.location || '', address: event.address || '',
            description: event.description || '', instructions: event.instructions || '',
            canEdit: event.can_edit, canRsvp: event.can_rsvp,
            rsvps: ownRsvp ? { [userId]: ownRsvp.response } : {},
            sharedRsvps: event.rsvps.filter(response => !response.mine)
          };
        });
      applyPendingEventRsvps(events);
      setEventLoadStatus('');
      localStorage.setItem(eventCacheKey(), JSON.stringify(events));
      return events;
    }
    if (catalogError?.code !== 'PGRST202') throw catalogError || new Error('The event catalog returned no event list.');
    eventAudienceCatalog = null;
    refreshEventCreateButton();

    // Keep support for older installations that still use direct table access.
    const requiredColumns = 'id, group_id, title, event_datetime, event_timezone, status, location, description';
    const detailsColumns = 'end_date, address, instructions';
    let includeDetails = true;
    let includeOrganizer = true;
    const readEvents = () => supabase.from('events')
      .select([requiredColumns, includeDetails && detailsColumns, includeOrganizer && 'organizer_name'].filter(Boolean).join(', '))
      .eq('group_id', groupId);
    let { data: eventsData, error: eventsError } = await readEvents();
    // Older schemas can lack either set of optional columns. Retry the read
    // with just the unavailable fields removed.
    while (eventsError && isCurrent()) {
      const message = eventsError.message || '';
      if (includeDetails && /address|instructions|end_date/i.test(message)) includeDetails = false;
      else if (includeOrganizer && /organizer_name/i.test(message)) includeOrganizer = false;
      else break;
      ({ data: eventsData, error: eventsError } = await readEvents());
      if (!isCurrent()) return [];
    }
    if (!isCurrent()) return [];

    if (eventsError || !eventsData) {
      console.warn('Supabase events query failed:', eventsError ? eventsError.message : 'No data returned.');
      showEventLoadFallbackStatus();
      return getStoredArray(eventCacheKey());
    }
    eventDetailsSchemaAvailable = includeDetails;
    const loadStatus = document.getElementById('event-load-status');

    const eventIds = eventsData.map(e => String(e.id));
    const rsvpsByEvent = {};
    const cachedEvents = getStoredArray(eventCacheKey());
    let rsvpsFailed = false;

    if (eventIds.length > 0) {
      const { data: rsvpsData, error: rsvpsError } = await supabase
        .from('event_rsvps')
        .select('event_id, user_id, response')
        .in('event_id', eventIds);
      if (!isCurrent()) return [];

      if (!rsvpsError && rsvpsData) {
        rsvpsData.forEach(r => {
          if (!rsvpsByEvent[r.event_id]) {
            rsvpsByEvent[r.event_id] = {};
          }
          rsvpsByEvent[r.event_id][r.user_id] = r.response;
        });
      } else {
        rsvpsFailed = true;
        for (const event of cachedEvents) {
          if (event.groupName === getEffectiveGroupName() && eventIds.includes(String(event.id))) {
            rsvpsByEvent[event.id] = event.rsvps || {};
          }
        }
      }
    }

    const cachedById = new Map(cachedEvents.map(event => [String(event.id), event]));
    const mapped = eventsData.map(event => ({
      id: String(event.id),
      groupName: getEffectiveGroupName(),
      title: event.title,
      organizer: includeOrganizer ? event.organizer_name || '' : cachedById.get(String(event.id))?.organizer || '',
      datetime: event.event_datetime,
      timezone: event.event_timezone || groupTimezone,
      endDate: event.end_date || cachedById.get(String(event.id))?.endDate || '',
      status: event.status || 'Confirmed',
      location: event.location,
      address: event.address || cachedById.get(String(event.id))?.address || '',
      description: event.description || '',
      instructions: event.instructions || cachedById.get(String(event.id))?.instructions || '',
      confirmedRsvp: rsvpsFailed ? cachedById.get(String(event.id))?.confirmedRsvp : undefined,
      rsvps: rsvpsByEvent[String(event.id)] || {}
    }));

    applyPendingEventRsvps(mapped);
    if (audienceCatalogUnavailable) {
      setEventLoadStatus('Invited team events are unavailable until the event audience migration is applied to this Supabase project.');
    } else if (rsvpsFailed) {
      setEventLoadStatus('Could not refresh RSVPs.', { retryable: true });
    } else if (loadStatus) {
      const detailsNeedMigration = eventDetailsSchemaAvailable === false
        && mapped.some(event => event.address || event.instructions || event.endDate);
      if (detailsNeedMigration) {
        loadStatus.textContent = 'This deployment needs the event details database update to sync addresses, instructions, and final dates to your group.';
      } else {
        loadStatus.textContent = '';
      }
    }

    localStorage.setItem(eventCacheKey(), JSON.stringify(mapped));
    return mapped;
  } catch (error) {
    if (!isCurrent()) return [];
    console.warn('Unable to load events from Supabase, using localStorage fallback.', error);
    showEventLoadFallbackStatus();
    return getStoredArray(eventCacheKey());
  }
}

function readPendingEventRsvps() {
  try {
    const pending = JSON.parse(localStorage.getItem(pendingEventRsvpsKey) || '[]');
    return Array.isArray(pending) ? pending : [];
  } catch {
    return [];
  }
}

function savePendingEventRsvps(pending) {
  localStorage.setItem(pendingEventRsvpsKey, JSON.stringify(pending));
}

function queueEventRsvp(eventId, userId, response) {
  const pending = readPendingEventRsvps();
  const updatedAt = Date.now();
  const next = pending.filter(item => !(String(item.eventId) === String(eventId)
    && String(item.userId) === String(userId)));
  next.push({ eventId: String(eventId), userId: String(userId), response, updatedAt });
  savePendingEventRsvps(next);
  eventRsvpRevision++;
}

async function syncPendingEventRsvps() {
  if (eventRsvpSyncPromise) return eventRsvpSyncPromise;
  eventRsvpSyncPromise = (async () => {
    const userId = currentUser?.authUserId;
    if (!userId) return false;
    const nextResponse = () => readPendingEventRsvps().find(item => String(item.userId) === String(userId));
    if (!nextResponse()) return false;

    const supabase = window.getSupabaseClient ? window.getSupabaseClient() : null;
    if (!supabase || navigator.onLine === false) return false;

    let rejectedClosedRsvp = false;
    const drain = async () => {
      let synced = false;
      let latest = nextResponse();
      while (latest && userId === currentUser?.authUserId) {
        let { error } = await supabase.rpc('gowitness_event_rsvp', {
          p_event_id: latest.eventId,
          p_response: latest.response
        });
        if (error?.code === 'PGRST202' && userId === currentUser?.authUserId) {
          // Older deployments use table RLS and the same unique event/user pair.
          const update = () => supabase.from('event_rsvps').update({ response: latest.response })
            .eq('event_id', latest.eventId).eq('user_id', userId).select('id').maybeSingle();
          const existing = await update();
          error = existing.error;
          if (!error && !existing.data && userId === currentUser?.authUserId) {
            ({ error } = await supabase.from('event_rsvps').insert({
              id: crypto.randomUUID(), event_id: latest.eventId, user_id: userId, response: latest.response
            }));
            if (error?.code === '23505') ({ error } = await update());
          }
        }
        const closed = error?.code === 'GW001';
        if (error && !closed) throw error;
        rejectedClosedRsvp ||= closed;
        const remaining = readPendingEventRsvps().filter(candidate => !(
          String(candidate.eventId) === String(latest.eventId)
          && String(candidate.userId) === String(latest.userId)
          && candidate.updatedAt === latest.updatedAt
          && candidate.response === latest.response
        ));
        savePendingEventRsvps(remaining);
        eventRsvpRevision++;
        synced ||= !closed;
        if (userId === currentUser?.authUserId) {
          const cachedEvents = getStoredArray(eventCacheKey());
          const cachedEvent = cachedEvents.find(event => String(event.id) === String(latest.eventId));
          if (cachedEvent) {
            // The cached response is optimistic until Supabase accepts it.
            const response = closed ? cachedEvent.confirmedRsvp : latest.response;
            if (response) cachedEvent.rsvps[latest.userId] = response;
            else if (response === '') delete cachedEvent.rsvps[latest.userId];
            delete cachedEvent.confirmedRsvp;
            applyPendingEventRsvps(cachedEvents);
            localStorage.setItem(eventCacheKey(), JSON.stringify(cachedEvents));
            const card = [...document.querySelectorAll('#calendar-event-list .event-card')]
              .find(item => item.dataset.eventId === cachedEvent.id);
            if (card) updateEventCardRsvp(card, cachedEvent, getStoredArray('evangelism_team'));
          }
        }
        latest = nextResponse();
      }
      return synced;
    };

    try {
      if (navigator.locks) return await navigator.locks.request(`gowitness-rsvp:${userId}`, drain);
      return await drain();
    } catch (error) {
      console.warn('Pending RSVP could not sync:', error.message);
      return false;
    } finally {
      if (rejectedClosedRsvp && userId === currentUser?.authUserId) await renderCalendar();
    }
  })().finally(() => {
    eventRsvpSyncPromise = null;
  });
  return eventRsvpSyncPromise;
}

window.addEventListener('online', () => void syncPendingEventRsvps());
window.setInterval(() => void syncPendingEventRsvps(), 30000);

function slugifyGroupName(value) {
  if (!value) return 'group';
  return String(value)
    .trim()
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '') || 'group';
}

function generateGroupId() {
  const characters = 'abcdefghijklmnopqrstuvwxyz0123456789';
  const randomValues = new Uint32Array(20);

  if (window.crypto && window.crypto.getRandomValues) {
    window.crypto.getRandomValues(randomValues);
  } else {
    for (let index = 0; index < randomValues.length; index += 1) {
      randomValues[index] = Math.floor(Math.random() * 0xffffffff);
    }
  }

  const randomPart = Array.from(randomValues, value => characters[value % characters.length]).join('');
  return `group_${randomPart}`;
}

function getEffectiveGroupId() {
  if (currentUser && currentUser.role !== 'super_admin' && currentUser.groupId) {
    return currentUser.groupId;
  }

  const targetGroupName = getEffectiveGroupName();
  if (!targetGroupName) return 'system';

  const cachedGroupIds = JSON.parse(localStorage.getItem('evangelism_group_ids') || '{}');
  if (cachedGroupIds[targetGroupName]) {
    return cachedGroupIds[targetGroupName];
  }

  const builtInGroupIdMap = {
    'System': 'system'
  };

  return builtInGroupIdMap[targetGroupName] || slugifyGroupName(targetGroupName);
}

async function getEffectiveGroupIdAsync() {
  if (currentUser && currentUser.role !== 'super_admin' && currentUser.groupId) {
    return currentUser.groupId;
  }

  const targetGroupName = getEffectiveGroupName();
  if (!targetGroupName) return 'system';

  const cachedGroupIds = JSON.parse(localStorage.getItem('evangelism_group_ids') || '{}');

  const builtInGroupIdMap = {
    'System': 'system'
  };

  if (builtInGroupIdMap[targetGroupName]) {
    return builtInGroupIdMap[targetGroupName];
  }

  // Look up from Supabase
  const supabase = window.getSupabaseClient ? window.getSupabaseClient() : null;
  if (supabase) {
    try {
      const { data: groupRows } = await supabase
        .from('groups')
        .select('id')
        .eq('name', targetGroupName)
        .limit(1);

      if (groupRows && groupRows.length) {
        const resolvedId = groupRows[0].id;
        cachedGroupIds[targetGroupName] = resolvedId;
        localStorage.setItem('evangelism_group_ids', JSON.stringify(cachedGroupIds));
        return resolvedId;
      }
    } catch (err) {
      console.warn('Could not resolve group ID from Supabase:', err.message);
    }
  }

  if (cachedGroupIds[targetGroupName]) {
    return cachedGroupIds[targetGroupName];
  }

  return slugifyGroupName(targetGroupName);
}

function escapeHtml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function ensureUserSession() {
  if (!currentUser) {
    dashboardScreen.classList.remove('active');
    authScreen.classList.add('active');
    return false;
  }
  return true;
}

// Give the editor the same fields and layout as a new chat, with its own draft.
const chatEditor = document.getElementById('edit-modal');
const newChatForm = document.getElementById('tracker-form');
const editChatForm = newChatForm.cloneNode(true);
const entryIds = new Set(Array.from(editChatForm.querySelectorAll('[id]'), field => field.id));
editChatForm.id = 'edit-tracker-form';
editChatForm.noValidate = true;
for (const field of editChatForm.querySelectorAll('[id], [for], [aria-controls], [aria-labelledby], [data-suggestions]')) {
  for (const attribute of ['id', 'for', 'aria-controls', 'aria-labelledby', 'data-suggestions']) {
    const value = field.getAttribute(attribute);
    if (entryIds.has(value)) field.setAttribute(attribute, 'edit-' + value);
  }
}
const editControls = document.getElementById('edit-chat-controls');
const editActions = editChatForm.querySelector('.chat-entry-save-actions');
editChatForm.querySelector('#edit-record-chat-audio').remove();
editChatForm.querySelector('#edit-cancel-new-chat').remove();
editChatForm.querySelector('#edit-save-another-chat').remove();
editChatForm.querySelector('#edit-clear-chat-photo').remove();
editChatForm.querySelector('#edit-chat-duration').add(new Option('Not recorded', ''));
editActions.querySelector('.chat-entry-save').setAttribute('aria-label', 'Save changes');
editActions.querySelector('.chat-entry-save').title = 'Save changes';
editActions.querySelector('.chat-entry-save').after(editControls.querySelector('#close-modal-btn'), editControls.querySelector('#delete-edited-chat'));
editChatForm.querySelector('.chat-entry-church-row').after(editControls.querySelector('#view-edit-chat-photo'));
const editChatErrors = document.createElement('ul');
editChatErrors.className = 'field-errors';
editChatErrors.setAttribute('aria-live', 'polite');
editChatForm.querySelector('.chat-entry-footer').before(editChatErrors);
editChatForm.append(editControls.querySelector('#edit-chat-status'));
editControls.replaceWith(editChatForm);

document.getElementById('chat-progress').addEventListener('change', () => {
  syncLogCounters(false);
  updateChatProgressTrigger();
});
document.getElementById('edit-chat-progress').addEventListener('change', () => {
  syncLogCounters(true);
  updateChatProgressTrigger('edit-');
});

const newChatPhoto = document.getElementById('chat-photo');
const clearNewChatPhoto = document.getElementById('clear-chat-photo');
const newChatPhotoDelete = document.getElementById('chat-photo-delete');
newChatPhoto.addEventListener('change', () => {
  newChatPhotoDelete.value = 'false';
  clearNewChatPhoto.style.display = newChatPhoto.files.length ? 'inline-flex' : 'none';
});
clearNewChatPhoto.addEventListener('click', () => {
  newChatPhoto.value = '';
  newChatPhotoDelete.value = 'true';
  clearNewChatPhoto.style.display = 'none';
});

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Unable to read file'));
    reader.readAsDataURL(file);
  });
}

async function compressImage(file, maxWidth = 1600, maxHeight = 1600, quality = 0.75) {
  if (!file || !file.type || !file.type.startsWith('image/')) {
    return file;
  }

  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onerror = () => resolve(file);
    reader.onload = (event) => {
      const img = new Image();
      img.onerror = () => resolve(file);
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        if (width > maxWidth || height > maxHeight) {
          if (width > height) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          } else {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        canvas.toBlob((blob) => {
          if (!blob) return resolve(file);
          const compressedFile = new File([blob], file.name.replace(/\.[^/.]+$/, "") + ".jpg", {
            type: 'image/jpeg',
            lastModified: Date.now()
          });
          resolve(compressedFile);
        }, 'image/jpeg', quality);
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  });
}

async function uploadPhotoToStorage(file, bucket = 'team_photos') {
  if (!file) return '';
  const supabase = window.getSupabaseClient ? window.getSupabaseClient() : null;

  const compressedFile = await compressImage(file);

  if (!supabase) {
    return await fileToDataUrl(compressedFile);
  }

  try {
    const groupId = await getEffectiveGroupIdAsync();
    const cleanGroup = groupId ? String(groupId).replace(/[^a-zA-Z0-9_-]/g, '') : 'default';
    const ext = compressedFile.name.split('.').pop() || 'jpg';
    const fileName = `${cleanGroup}/${Date.now()}_${Math.random().toString(36).substring(2, 9)}.${ext}`;

    const { data, error } = await supabase.storage
      .from(bucket)
      .upload(fileName, compressedFile, {
        cacheControl: '3600',
        upsert: true
      });

    if (error) {
      console.warn(`Supabase storage upload to ${bucket} failed:`, error.message);
      return await fileToDataUrl(compressedFile);
    }

    const { data: publicUrlData } = supabase.storage
      .from(bucket)
      .getPublicUrl(fileName);

    return publicUrlData && publicUrlData.publicUrl ? publicUrlData.publicUrl : await fileToDataUrl(compressedFile);
  } catch (err) {
    console.warn(`Error uploading photo to ${bucket}:`, err);
    return await fileToDataUrl(compressedFile);
  }
}


function getProgressLabel(level) {
  const labels = {
    0: '0 - No Progress',
    1: '1 - God\'s Existence',
    2: '2 - Law',
    3: '3 - False Ways',
    4: '4 - Gospel',
    5: '5 - Checking Questions',
    6: '6 - Complete (Not Professing)',
    7: '7 - Complete (Professed Faith)',
    8: '8 - Already a Believer'
  };

  return labels[String(level)] || '0 - No Progress';
}

function getProgressSymbol(level) {
  const symbols = {
    0: '🌑',
    1: '🌌',
    2: '⚖️',
    3: '🧩',
    4: '✝️',
    5: '🧠',
    6: '✔️',
    7: '✅',
    8: '😇'
  };

  return symbols[String(level)] || symbols[0];
}

function getChatAuthorName(log) {
  if (currentUser && log && String(log.authorId) === String(currentUser.authUserId)) return currentUser.name;

  const author = getStoredArray('evangelism_team').find(member => (
    String(member.authUserId) === String(log && log.authorId)
  ));
  return author ? author.name : (log && log.authorName) || '';
}

function teamNamesById() {
  return new Map(getStoredArray('evangelism_team').filter(member => member.authUserId)
    .map(member => [String(member.authUserId), member.name]));
}

function getEvangelistName(participantIdOrName) {
  const participant = String(participantIdOrName || '');
  const member = getStoredArray('evangelism_team').find(teamMember => (
    teamMember.authUserId && String(teamMember.authUserId) === participant
  ));
  return member ? member.name : participant;
}

function getEvangelistNames(participants) {
  return (participants || []).map(getEvangelistName);
}

async function loadChatReactions(chatIds) {
  const uniqueChatIds = [...new Set(chatIds.map(String))];
  if (!uniqueChatIds.length) return [];

  const supabase = window.getSupabaseClient ? window.getSupabaseClient() : null;
  if (!supabase) {
    return getStoredArray('evangelism_chat_reactions')
      .filter(reaction => uniqueChatIds.includes(String(reaction.chatId)));
  }

  const { data, error } = await supabase
    .from('chat_reactions')
    .select('chat_id, user_id, emoji')
    .in('chat_id', uniqueChatIds);
  if (error) throw new Error(error.message);

  return (data || []).map(reaction => ({
    chatId: String(reaction.chat_id),
    userId: String(reaction.user_id),
    emoji: reaction.emoji
  }));
}

async function loadChatReactionUsers(chatId, reactionName) {
  const supabase = window.getSupabaseClient ? window.getSupabaseClient() : null;
  if (!supabase) {
    const reactions = getStoredArray('evangelism_chat_reactions')
      .filter(reaction => (
        String(reaction.chatId) === String(chatId) && reaction.emoji === reactionName
      ));
    const team = getStoredArray('evangelism_team');
    return reactions.map(reaction => {
      if (String(reaction.userId) === String(currentUser.authUserId)) return currentUser.name;
      const member = team.find(user => String(user.authUserId) === String(reaction.userId));
      return member ? member.name : 'Team member';
    });
  }

  const { data, error } = await supabase.rpc('chat_reaction_users', {
    p_chat_id: String(chatId),
    p_emoji: reactionName
  });
  if (error) throw new Error(error.message);
  return (data || []).map(reaction => reaction.full_name);
}

function formatReactionCount(count) {
  return `${count} reaction${count === 1 ? '' : 's'}`;
}

function renderChatReactionControls(log, reactions, unavailable = false) {
  const chatId = String(log.id);
  if (unavailable) {
    return `<div class="chat-reactions chat-reactions-unavailable" data-chat-id="${escapeHtml(chatId)}" role="status">Reactions unavailable. Please try again later.</div>`;
  }

  const activeReactions = chatReactionOptions.map(option => {
    const matching = reactions.filter(reaction => (
      String(reaction.chatId) === chatId && reaction.emoji === option.name
    ));
    return {
      ...option,
      count: matching.length,
      selected: matching.some(reaction => String(reaction.userId) === String(currentUser.authUserId))
    };
  });
  const visibleReactions = activeReactions.filter(option => option.count > 0);
  const reactionTotal = visibleReactions.reduce((total, option) => total + option.count, 0);

  return `
    <div class="chat-reactions" data-chat-id="${escapeHtml(chatId)}">
      <div class="chat-reaction-picker-wrap">
        <button type="button" class="chat-react-toggle" aria-haspopup="true" aria-expanded="false" aria-label="Add a reaction" title="Add a reaction">
          <span aria-hidden="true">😊</span>
        </button>
        <div class="chat-reaction-picker" role="group" aria-label="Choose a reaction" hidden>
          ${activeReactions.map(option => `
            <button type="button" class="chat-reaction-btn ${option.selected ? 'active' : ''}"
              data-chat-id="${escapeHtml(chatId)}" data-reaction="${option.name}"
              aria-label="${option.name}" aria-pressed="${option.selected}" title="${option.name}">
              <span aria-hidden="true">${option.emoji}</span>
            </button>
          `).join('')}
        </div>
      </div>
      ${reactionTotal ? `
        <div class="chat-reaction-summary reaction-stack" role="group" aria-label="${formatReactionCount(reactionTotal)} total">
          ${visibleReactions.map(option => `
            <span class="chat-reaction-summary-item">
              <button type="button" class="chat-reaction-btn chat-reaction-summary-btn reaction-stack-button ${option.selected ? 'active' : ''}"
                data-chat-id="${escapeHtml(chatId)}" data-reaction="${option.name}"
                aria-label="${option.name}: ${formatReactionCount(option.count)}. Click to react; press and hold to see who reacted."
                aria-pressed="${option.selected}" title="${option.name}: ${formatReactionCount(option.count)}. Press and hold to see who reacted.">
                <span aria-hidden="true">${option.emoji}</span>
              </button>
              <span class="chat-reaction-voters" role="status" hidden></span>
            </span>
          `).join('')}
          <span class="reaction-stack-total" aria-hidden="true">${reactionTotal}</span>
        </div>
      ` : ''}
    </div>
  `;
}

const reactionVoterHideTimers = new WeakMap();

function displayChatReactionUsers(voterList, text) {
  const previousTimer = reactionVoterHideTimers.get(voterList);
  if (previousTimer) window.clearTimeout(previousTimer);

  voterList.textContent = text;
  voterList.hidden = false;
  reactionVoterHideTimers.set(voterList, window.setTimeout(() => {
    voterList.hidden = true;
    reactionVoterHideTimers.delete(voterList);
  }, 5000));
}

async function showChatReactionUsers(button) {
  const reactionName = button.dataset.reaction;
  const voterList = button.parentElement.querySelector('.chat-reaction-voters');
  if (!voterList) return;

  voterList.textContent = 'Loading...';
  voterList.hidden = false;
  try {
    const names = await loadChatReactionUsers(button.dataset.chatId, reactionName);
    displayChatReactionUsers(voterList, names.length ? names.join(', ') : 'No reactions yet.');
  } catch (error) {
    console.warn('Unable to load chat reaction names:', error);
    displayChatReactionUsers(voterList, 'Unable to load who reacted.');
  }
}

let reactionHoldTimer = null;
let reactionHoldButton = null;

function cancelReactionHold() {
  if (reactionHoldTimer !== null) {
    window.clearTimeout(reactionHoldTimer);
    reactionHoldTimer = null;
  }
  reactionHoldButton = null;
}

document.addEventListener('pointerdown', event => {
  const button = event.target.closest('.chat-reaction-summary-btn');
  if (!button || (event.pointerType === 'mouse' && event.button !== 0)) return;
  cancelReactionHold();
  reactionHoldButton = button;
  button.dataset.holdTriggered = 'false';
  reactionHoldTimer = window.setTimeout(() => {
    button.dataset.holdTriggered = 'true';
    showChatReactionUsers(button);
    reactionHoldTimer = null;
    reactionHoldButton = null;
  }, 650);
});

document.addEventListener('pointerup', cancelReactionHold);
document.addEventListener('pointercancel', cancelReactionHold);
document.addEventListener('pointerout', event => {
  if (reactionHoldButton && !reactionHoldButton.contains(event.relatedTarget)) {
    cancelReactionHold();
  }
});

document.addEventListener('contextmenu', event => {
  const button = event.target.closest('.chat-reaction-summary-btn');
  if (!button) return;
  event.preventDefault();
  showChatReactionUsers(button);
});

async function refreshChatReactionControls(chatId) {
  const reactions = await loadChatReactions([chatId]);
  document.querySelectorAll('.chat-reactions[data-chat-id]').forEach(container => {
    if (container.dataset.chatId !== String(chatId)) return;
    container.outerHTML = renderChatReactionControls({ id: chatId }, reactions);
  });
}

async function toggleChatReaction(chatId, reactionName, button) {
  if (!currentUser || !chatReactionOptions.some(option => option.name === reactionName)) return;

  const container = button.closest('.chat-reactions');
  if (!container) return;
  container.querySelectorAll('button').forEach(reactionButton => {
    reactionButton.disabled = true;
  });

  try {
    const supabase = window.getSupabaseClient ? window.getSupabaseClient() : null;
    if (supabase) {
      const alreadySelected = button.getAttribute('aria-pressed') === 'true';
      const query = supabase.from('chat_reactions');
      const result = alreadySelected
        ? await query.delete()
          .eq('chat_id', String(chatId))
          .eq('user_id', String(currentUser.authUserId))
          .eq('emoji', reactionName)
        : await query.insert([{
          chat_id: String(chatId),
          user_id: String(currentUser.authUserId),
          emoji: reactionName
        }]);
      if (result.error) throw new Error(result.error.message);
    } else {
      const reactions = getStoredArray('evangelism_chat_reactions');
      const existingIndex = reactions.findIndex(reaction => (
        String(reaction.chatId) === String(chatId)
        && String(reaction.userId) === String(currentUser.authUserId)
        && reaction.emoji === reactionName
      ));
      if (existingIndex >= 0) {
        reactions.splice(existingIndex, 1);
      } else {
        reactions.push({ chatId: String(chatId), userId: String(currentUser.authUserId), emoji: reactionName });
      }
      localStorage.setItem('evangelism_chat_reactions', JSON.stringify(reactions));
    }

    await refreshChatReactionControls(chatId);
  } catch (error) {
    console.warn('Unable to save chat reaction:', error);
    alert(`Could not save or refresh your reaction: ${error.message}`);
    container.querySelectorAll('button').forEach(reactionButton => {
      reactionButton.disabled = false;
    });
  }
}

function getTypedEvangelistNames(value) {
  return String(value || '')
    .split(',')
    .map(name => name.trim())
    .filter(Boolean);
}

function normalizeChatParticipant(value) {
  return String(value || '').trim().replace(/\s+/g, ' ').toLowerCase();
}

function mergeEvangelistNames(names) {
  const seen = new Set();
  return names.filter(name => {
    const normalized = name.toLowerCase();
    if (seen.has(normalized)) return false;
    seen.add(normalized);
    return true;
  });
}

function resolveEvangelistIds(participants) {
  const targetGroup = getEffectiveGroupName();
  const members = getStoredArray('evangelism_team')
    .filter(member => member.groupName === targetGroup);

  if (currentUser && currentUser.role !== 'super_admin'
      && currentUser.groupName === targetGroup
      && !members.some(member => String(member.authUserId) === String(currentUser.authUserId))) {
    members.push(currentUser);
  }

  const membersByName = new Map();
  const knownIds = new Map();
  members.forEach(member => {
    if (member.authUserId) {
      knownIds.set(String(member.authUserId).toLowerCase(), String(member.authUserId));
    }
    const key = normalizeChatParticipant(member.name);
    if (!key || !member.authUserId) return;
    if (!membersByName.has(key)) membersByName.set(key, new Set());
    membersByName.get(key).add(String(member.authUserId));
  });

  const resolved = (participants || []).map(participant => {
    const value = String(participant || '').trim();
    if (!value) return value;
    const knownId = knownIds.get(value.toLowerCase());
    if (knownId) return knownId;

    const matchingIds = membersByName.get(normalizeChatParticipant(value));
    return matchingIds && matchingIds.size === 1
      ? Array.from(matchingIds)[0]
      : value;
  }).filter(Boolean);

  return mergeEvangelistNames(resolved);
}

function normalizeWitnessNames(names) {
  const namesByKey = new Map();
  (names || []).forEach(value => {
    const name = String(value || '').trim();
    const key = name.toLowerCase();
    if (key && !namesByKey.has(key)) namesByKey.set(key, name);
  });
  return Array.from(namesByKey.values())
    .sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));
}

function toggleAdditionalEvangelists(isEdit, show) {
  const input = document.getElementById(isEdit ? 'edit-additional-evangelists' : 'additional-evangelists');
  const button = document.getElementById(isEdit ? 'edit-show-additional-evangelists' : 'show-additional-evangelists');
  if (!input || !button) return;

  input.style.display = show ? 'block' : 'none';
  button.textContent = show ? 'Hide extra participants' : 'Add more';
}

function syncLogCounters(isEdit = false) {
  const progressSelect = document.getElementById(isEdit ? 'edit-chat-progress' : 'chat-progress');
  const heardRow = document.getElementById(isEdit ? 'edit-heard-gospel-row' : 'heard-gospel-row');
  const professedRow = document.getElementById(isEdit ? 'edit-professed-row' : 'professed-row');
  const heardInput = document.getElementById(isEdit ? 'edit-heard-gospel-count' : 'heard-gospel-count');
  const professedInput = document.getElementById(isEdit ? 'edit-professed-count' : 'professed-count');

  if (!progressSelect || !heardRow || !professedRow || !heardInput || !professedInput) return;

  const progressValue = Number(progressSelect.value || 0);
  const showHeard = progressValue >= 4 && progressValue <= 7;
  const showProfessed = progressValue === 7;

  heardRow.style.display = showHeard ? '' : 'none';
  professedRow.style.display = showProfessed ? '' : 'none';

  if (showHeard && Number(heardInput.value || 0) < 1) {
    heardInput.value = 1;
  }

  if (showProfessed && Number(professedInput.value || 0) < 1) {
    professedInput.value = 1;
  }
  if (showProfessed && !isEdit) syncWitnessProfessionCounts();
}

function syncWitnessProfessionCounts(changedInput = null) {
  const prefix = changedInput?.closest('#edit-tracker-form') ? 'edit-' : '';
  const heardInput = document.getElementById(prefix + 'heard-gospel-count');
  const professedInput = document.getElementById(prefix + 'professed-count');
  const professedRow = document.getElementById(prefix + 'professed-row');
  if (!heardInput || !professedInput || professedRow?.style.display === 'none') return;

  const normalize = (input) => {
    const value = Number(input.value);
    if (!Number.isFinite(value)) return null;
    const min = Number(input.min || 1);
    const max = Number(input.max || Number.MAX_SAFE_INTEGER);
    const next = Math.min(max, Math.max(min, Math.trunc(value)));
    input.value = String(next);
    return next;
  };

  const heard = normalize(heardInput);
  const professed = normalize(professedInput);
  if (heard === null || professed === null) return;

  if (changedInput === professedInput && professed > heard) {
    heardInput.value = String(professed);
  } else if (changedInput === heardInput && heard < professed) {
    professedInput.value = String(heard);
  } else if (!changedInput && professed > heard) {
    heardInput.value = String(professed);
  }
}

for (const countInput of document.querySelectorAll('.chat-entry-counts input[type="number"]')) {
  countInput?.addEventListener('click', () => countInput.select());
  countInput?.addEventListener('input', () => {
    if (countInput.value !== '') syncWitnessProfessionCounts(countInput);
  });
  countInput?.addEventListener('change', () => {
    if (countInput.value === '') countInput.value = countInput.min || '1';
    syncWitnessProfessionCounts(countInput);
  });
}

function getEffectiveGroupName() {
  if (!currentUser) return null;

  if (currentUser.role === 'super_admin') {
    return activeGroupName || currentUser.groupName || 'System';
  }

  return currentUser.groupName || '';
}

async function getEffectiveGroupTimezone() {
  if (currentUser && currentUser.groupTimezone && currentUser.role !== 'super_admin') {
    return currentUser.groupTimezone;
  }

  const groupId = await getEffectiveGroupIdAsync();
  const cachedTimezones = JSON.parse(localStorage.getItem('evangelism_group_timezones') || '{}');
  if (cachedTimezones[groupId]) return cachedTimezones[groupId];

  const supabase = window.getSupabaseClient ? window.getSupabaseClient() : null;
  if (supabase && groupId !== 'system') {
    const { data: groupRows, error } = await supabase
      .from('groups')
      .select('timezone')
      .eq('id', groupId)
      .limit(1);
    if (!error && groupRows && groupRows[0] && groupRows[0].timezone) {
      cachedTimezones[groupId] = groupRows[0].timezone;
      localStorage.setItem('evangelism_group_timezones', JSON.stringify(cachedTimezones));
      return groupRows[0].timezone;
    }
  }

  return getBrowserTimezone();
}

async function setEffectiveGroupTimezone(timezone) {
  const groupId = await getEffectiveGroupIdAsync();
  const cachedTimezones = JSON.parse(localStorage.getItem('evangelism_group_timezones') || '{}');
  cachedTimezones[groupId] = timezone;
  localStorage.setItem('evangelism_group_timezones', JSON.stringify(cachedTimezones));
  if (currentUser && currentUser.role !== 'super_admin') currentUser.groupTimezone = timezone;
}

async function setActiveGroupContext(groupName) {
  if (!groupName || !currentUser || currentUser.role !== 'super_admin') return;
  activeGroupName = groupName;
  localStorage.setItem('evangelism_active_group', groupName);
  await showDashboard();
}

// --- DOM ELEMENTS ---
const authScreen = document.getElementById('auth-screen');
const dashboardScreen = document.getElementById('dashboard-screen');
const backToTop = document.getElementById('back-to-top');
const backToTopThreshold = 320;

function updateBackToTop() {
  const page = document.documentElement;
  const visible = dashboardScreen.classList.contains('active')
    && page.scrollHeight - page.clientHeight > backToTopThreshold
    && window.scrollY > backToTopThreshold;
  backToTop.classList.toggle('is-visible', visible);
  backToTop.tabIndex = visible ? 0 : -1;
}

window.addEventListener('scroll', updateBackToTop, { passive: true });
window.addEventListener('resize', updateBackToTop);
new ResizeObserver(updateBackToTop).observe(dashboardScreen);
backToTop.addEventListener('click', () => {
  const heading = dashboardScreen.querySelector('.tab-content.active h1, .tab-content.active h2');
  if (heading) {
    if (!heading.hasAttribute('tabindex')) heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({ top: 0, behavior: reducedMotion ? 'instant' : 'smooth' });
});

const loginForm = document.getElementById('login-form');
const logoutBtn = document.getElementById('logout-btn');
const staySignedInCheckbox = document.getElementById('stay-signed-in');
const rememberedLoginEmailKey = 'evangelism_last_login_email';
const loginEmailInput = document.getElementById('email');
loginEmailInput.value = localStorage.getItem(rememberedLoginEmailKey) || loginEmailInput.value;
const userDisplayName = document.getElementById('user-display-name');
const roleBadge = document.getElementById('role-badge');
const groupBadge = document.getElementById('group-badge');

const navTeamTab = document.getElementById('nav-team-tab');
const navAdminTab = document.getElementById('nav-admin-tab');
const tabBtns = document.querySelectorAll('.tab-btn');
const tabContents = document.querySelectorAll('.tab-content');
const moreMenuToggle = document.getElementById('more-menu-toggle');
const moreMenu = document.getElementById('more-menu');
const chatProgressPicker = document.getElementById('chat-progress-picker');
const recentWitnessChatsDialog = document.getElementById('recent-witness-chats-dialog');
let recentWitnessChatsRequest = 0;
let calendarDayDialogWasOpened = false;
const chatProgressSelect = document.getElementById('chat-progress');
const chatProgressTrigger = document.getElementById('chat-progress-trigger');
let chatProgressMode = 'new';
const chatProgressOptions = Array.from(document.querySelectorAll('[data-chat-progress-choice]'));
const chatDateTimePicker = document.getElementById('chat-date-time-picker');
const chatDateTimeEditorForm = document.getElementById('chat-date-time-editor-form');
const chatDurationSelect = document.getElementById('chat-duration');

// Home Screen installation guides share one expansion slot.
const installCard = document.getElementById('home-install');
if (installCard) {
  const standaloneDisplayQuery = window.matchMedia?.(
    '(display-mode: standalone), (display-mode: minimal-ui), (display-mode: fullscreen), (display-mode: window-controls-overlay)'
  );
  const isAccessedAsWebApp = () => Boolean(
    window.navigator.standalone === true
    || standaloneDisplayQuery?.matches
    || document.referrer.startsWith('android-app://')
  );
  const syncInstallCardVisibility = () => {
    if (!isAccessedAsWebApp()) return;
    installCard.hidden = true;
    installCard.remove();
  };
  syncInstallCardVisibility();
  standaloneDisplayQuery?.addEventListener?.('change', syncInstallCardVisibility);

  const deviceButtons = installCard.querySelectorAll('button[aria-controls]');
  for (const button of deviceButtons) {
    button.addEventListener('click', () => {
      const opening = button.getAttribute('aria-expanded') !== 'true';
      for (const device of deviceButtons) {
        const expanded = opening && button === device;
        device.setAttribute('aria-expanded', String(expanded));
        document.getElementById(device.getAttribute('aria-controls')).hidden = !expanded;
      }
      if (opening) installCard.scrollIntoView({ block: 'nearest' });
    });
  }
}

// Keep dashboard summaries on Home, weekly goals on Home, and the full log on its own tab.
const homeDashboardContent = document.getElementById('home-dashboard-content');
['witnesses-today-disclosure', 'witnesses-yesterday-disclosure',
  'team-achievements-card'].forEach(id => {
  const card = document.getElementById(id);
  if (card && homeDashboardContent) homeDashboardContent.append(card);
});
const dashboardTodayChats = document.getElementById('dashboard-today-chats');
if (dashboardTodayChats && homeDashboardContent) homeDashboardContent.append(dashboardTodayChats);
const dashboardChatCalendar = document.getElementById('chat-calendar-card');
if (dashboardChatCalendar && homeDashboardContent) homeDashboardContent.append(dashboardChatCalendar);
const fullChatLogSlot = document.getElementById('full-chat-log-slot');
const teamLogDisclosure = document.getElementById('team-log-disclosure');
if (teamLogDisclosure && fullChatLogSlot) {
  fullChatLogSlot.append(teamLogDisclosure);
  teamLogDisclosure.hidden = false;
  teamLogDisclosure.open = true;
}
updateChatProgressTrigger();
renderChatDateTime();
renderChatDuration();
chatProgressTrigger.addEventListener('click', () => openChatProgressPicker('draft'));
document.getElementById('edit-chat-progress-trigger').addEventListener('click', () => openChatProgressPicker('edit'));
document.getElementById('close-chat-progress-picker').addEventListener('click', () => chatProgressPicker.close());
document.getElementById('close-recent-witness-chats').addEventListener('click', () => recentWitnessChatsDialog.close());
document.querySelectorAll('dialog').forEach(dialog => {
  dialog.addEventListener('click', event => {
    if (event.target !== dialog || !dialog.open || dialog.dataset.busy) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right
      || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });
});

const voiceMemo = document.getElementById('voice-memo');
const voiceMemoStatus = document.getElementById('voice-memo-status');
const voiceMemoParseMode = document.getElementById('voice-memo-parse-mode');
const voiceMemoClock = document.getElementById('voice-memo-clock');
const voiceMemoCountdown = document.getElementById('voice-memo-countdown');
const voiceMemoDictation = document.getElementById('voice-memo-dictation');
const voiceMemoTranscript = document.getElementById('voice-memo-transcript');
const fillChatFromTranscript = document.getElementById('fill-chat-from-transcript');
const useKeyboardDictation = document.getElementById('use-keyboard-dictation');
const finishVoiceMemo = document.getElementById('finish-voice-memo');
const installVoiceMemo = document.getElementById('install-voice-memo');
const cancelVoiceMemo = document.getElementById('cancel-voice-memo');
const voiceMemoLimit = 90_000;
document.getElementById('voice-memo-limit').textContent = formatVoiceElapsed(voiceMemoLimit);
let voiceSession;

function formatVoiceElapsed(milliseconds) {
  const seconds = Math.floor(milliseconds / 1000);
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
}

function showVoiceMemoState(title, message = '', action = 'Cancel') {
  document.getElementById('voice-memo-title').textContent = title;
  voiceMemoStatus.textContent = message;
  cancelVoiceMemo.textContent = action;
  const processing = voiceSession?.phase === 'processing';
  voiceMemo.toggleAttribute('data-processing', processing);
  document.getElementById('voice-processing-wave').hidden = !processing;
  voiceMemoParseMode.disabled = processing;
  voiceMemoParseMode.hidden = processing;
  cancelVoiceMemo.hidden = processing;
  voiceMemo.querySelector('.voice-memo-actions').hidden = processing;
  if (processing) document.getElementById('voice-memo-title').focus({ preventScroll: true });
  stopRecordingMeter(voiceSession);
  document.getElementById('voice-memo-fields').hidden = !['dictation', 'countdown', 'recording'].includes(voiceSession?.phase);
  voiceMemoClock.hidden = true;
  voiceMemoCountdown.hidden = true;
  voiceMemoDictation.hidden = true;
  useKeyboardDictation.hidden = true;
  finishVoiceMemo.hidden = true;
  installVoiceMemo.hidden = true;
}

// Use only the recorder's existing stream. Native recognition uses the CSS pulse.
function startRecordingMeter(session) {
  const stream = session.localRecording?.stream;
  if (!stream || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  try {
    const context = new AudioContext();
    session.meterContext = context;
    const analyser = context.createAnalyser();
    analyser.fftSize = 512;
    context.createMediaStreamSource(stream).connect(analyser);
    const samples = new Float32Array(analyser.fftSize);
    session.meterTimer = setInterval(() => {
      if (context.state !== 'running') {
        voiceMemoClock.classList.remove('metering');
        return;
      }
      analyser.getFloatTimeDomainData(samples);
      const rms = Math.sqrt(samples.reduce((sum, x) => sum + x * x, 0) / samples.length);
      voiceMemoClock.classList.add('metering');
      voiceMemoClock.style.setProperty('--mic-scale', 1 + Math.min(.55, rms * 6));
    }, 80);
  } catch {
    stopRecordingMeter(session);
  }
}

function stopRecordingMeter(session) {
  if (!session?.meterContext) return;
  clearInterval(session.meterTimer);
  void session.meterContext.close().catch(() => {});
  session.meterContext = null;
  voiceMemoClock.classList.remove('metering');
  voiceMemoClock.style.removeProperty('--mic-scale');
}

function releaseVoiceSession(session) {
  stopRecordingMeter(session);
  clearInterval(session.clock);
  clearTimeout(session.timeout);
  session.parser?.abort();
  session.parts.clear();
  session.localRecording?.cancel();
  session.localRecording = null;
  const recognition = session.recognition;
  if (recognition) {
    recognition.onstart = recognition.onresult = recognition.onerror = recognition.onend = null;
    if (['starting', 'recording', 'processing'].includes(session.phase)) recognition.abort();
    session.recognition = null;
  }
}

function voiceSessionActive(session) {
  return Boolean(session && voiceSession === session && voiceMemo.open);
}

function setVoiceMemoParseMode(session, mode) {
  session.parseMode = mode;
  voiceMemoParseMode.querySelector(`input[value="${mode}"]`).checked = true;
}

function failVoiceMemo(session, title = 'Voice transcription failed', message = '') {
  if (!voiceSessionActive(session)) return;
  releaseVoiceSession(session);
  session.phase = 'failed';
  showVoiceMemoState(title, message, 'Dismiss');
  useKeyboardDictation.hidden = false;
  useKeyboardDictation.focus();
}

function showKeyboardDictation(session, focusTranscript = false) {
  if (!voiceSessionActive(session)) return;
  releaseVoiceSession(session);
  session.phase = 'dictation';
  showVoiceMemoState('Dictate your chat details', 'Tap the box and use your keyboard mic.');
  voiceMemoDictation.hidden = false;
  voiceMemoTranscript.value = '';
  fillChatFromTranscript.disabled = true;
  if (focusTranscript) voiceMemoTranscript.focus({ preventScroll: true });
}

function applyVoiceMemo(result) {
  const setText = (id, value) => {
    if (typeof value !== 'string' || !value.trim()) return;
    const field = document.getElementById(id);
    field.value = value.trim();
    field.dispatchEvent(new Event('input', { bubbles: true }));
  };
  setText('person-name', result.person);
  setText('chat-location', result.location);
  closeChatLocationSuggestions(newChatLocationInput);
  setText('chat-church', result.church);
  setText('chat-notes', result.notes.join(' '));

  if (Number.isInteger(result.outcome) && result.outcome >= 0 && result.outcome <= 8) {
    chatProgressSelect.value = String(result.outcome);
    chatProgressSelect.dispatchEvent(new Event('change', { bubbles: true }));
  }
  const setCount = (id, value) => {
    const field = document.getElementById(id);
    const count = Number(value);
    if (!Number.isInteger(count) || count < Number(field.min) || count > Number(field.max)) return;
    field.value = String(count);
    return field;
  };
  const heard = setCount('heard-gospel-count', result.hearers);
  const professed = setCount('professed-count', result.professions);
  if (heard || professed) syncWitnessProfessionCounts(professed || heard);

  if (result.occurredAt) {
    const [date, time] = result.occurredAt.split('T');
    if (date) {
      document.getElementById('chat-date').value = date;
      chatDateDefault = '';
    }
    if (time) {
      document.getElementById('chat-time').value = time;
      chatTimeDefault = '';
    }
    renderChatDateTime();
  }
  if (result.duration && Array.from(chatDurationSelect.options).some(option => option.value === result.duration)) {
    chatDurationSelect.value = result.duration;
    renderChatDuration();
  }

  if (result.witnessNames.length) {
    const group = getEffectiveGroupName();
    const members = getStoredArray('evangelism_team').filter(member => member.groupName === group);
    const selected = [];
    for (const name of result.witnessNames) {
      const query = normalizeChatParticipant(name.replace(/^@/, ''));
      if (!query) continue;
      const matches = members.filter(member => {
        const fullName = normalizeChatParticipant(member.name);
        return fullName === query || fullName.split(' ')[0] === query;
      });
      if (matches.length === 1) selected.push(matches[0].authUserId || matches[0].name);
    }
    if (selected.length) renderEvangelistCheckboxes(undefined, [currentUser.authUserId, ...selected]);
  }

  voiceMemo.close();
}

function hasVoiceMemoDetails(result) {
  return result && Object.values(result).some(value => Array.isArray(value) ? value.length : value !== '' && value !== undefined);
}

async function requestVoiceMemoFields(session, transcript, referenceLocal) {
  const supabase = window.getSupabaseClient?.();
  if (!supabase?.functions?.invoke || !currentUser?.authUserId || navigator.onLine === false) return null;

  const parser = new AbortController();
  session.parser = parser;
  const timeout = setTimeout(() => parser.abort(), 10_000);
  try {
    const { data, error } = await supabase.functions.invoke('parse-chat-transcript', {
      body: { transcript, referenceLocal }, signal: parser.signal
    });
    return error ? null : data?.fields;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
    session.parser = null;
  }
}

async function completeVoiceTranscript(session, text) {
  if (!voiceSessionActive(session)) return;
  clearTimeout(session.timeout);
  if (!text) {
    failVoiceMemo(session, 'Voice transcription failed', 'The browser returned no words. Wait for the recording timer before speaking.');
    return;
  }
  session.phase = 'processing';
  const active = () => voiceSessionActive(session) && session.phase === 'processing';
  session.timeout = setTimeout(() => {
    if (active()) failVoiceMemo(session, 'Processing took too long', 'Try the keyboard mic or fill in your chat manually.');
  }, 30_000);
  try {
    const { extractVoiceMemo, normalizeGeminiVoiceMemo } = await import('./voice-memo-fields.mjs');
    if (!active()) return;
    const now = new Date();
    const timezone = await getEffectiveGroupTimezone();
    if (!active()) return;
    const { year, month, day, hour, minute } = getTimezoneDateParts(now, timezone);
    const time = `${hour}:${String(Math.floor(Number(minute) / 15) * 15).padStart(2, '0')}`;
    const timestamp = `${year}-${month}-${day}T${time}`;
    const referenceLocal = `${year}-${month}-${day}T${hour}:${minute}`;
    const fields = session.parseMode === 'better' ? await requestVoiceMemoFields(session, text, referenceLocal) : null;
    if (!active()) return;
    const parsed = normalizeGeminiVoiceMemo(fields, chatLengthOptions, text, referenceLocal);
    const result = hasVoiceMemoDetails(parsed) ? parsed : extractVoiceMemo(text, timestamp, chatLengthOptions, new Date(referenceLocal));
    if (!hasVoiceMemoDetails(result)) {
      failVoiceMemo(session, 'Voice transcription failed', 'Speech was recognized, but it did not match a chat detail. Try “I spoke with Dave for thirty minutes.”');
      return;
    }
    clearTimeout(session.timeout);
    applyVoiceMemo(result);
  } catch (error) {
    if (!active()) return;
    console.warn('Unable to fill voice memo fields:', error);
    failVoiceMemo(session);
  }
}

function finishVoiceRecording(session) {
  if (!voiceSessionActive(session) || session.phase !== 'recording') return;
  session.phase = 'processing';
  clearInterval(session.clock);
  clearTimeout(session.timeout);
  showVoiceMemoState('Filling in your chat…');
  if (session.localRecording) {
    session.timeout = setTimeout(() => failVoiceMemo(session), 180_000);
    session.localRecording.transcribe().then(
      (text) => {
        if (session.phase === 'processing') completeVoiceTranscript(session, text.trim());
      },
      () => {
        if (session.phase === 'processing') failVoiceMemo(session);
      },
    );
    return;
  }
  session.timeout = setTimeout(() => failVoiceMemo(session), 15_000);
  try {
    session.recognition.stop();
  } catch {
    failVoiceMemo(session);
  }
}

function prepareVoiceRecording(session) {
  if (!voiceSessionActive(session)) return;
  session.phase = 'countdown';
  showVoiceMemoState('Record your chat details');
  voiceMemoCountdown.hidden = false;
  const secondsLabel = document.getElementById('voice-memo-countdown-seconds');
  let seconds = 3;
  secondsLabel.textContent = seconds;
  session.clock = setInterval(() => {
    seconds -= 1;
    if (seconds === 0) startVoiceRecording(session);
    else secondsLabel.textContent = seconds;
  }, 1000);
}

function showVoiceRecording(session) {
  if (!voiceSessionActive(session)) return;
  session.phase = 'recording';
  showVoiceMemoState('Recording your chat details');
  document.getElementById('voice-memo-elapsed').textContent = '0:00';
  voiceMemoClock.hidden = false;
  startRecordingMeter(session);
  finishVoiceMemo.hidden = false;
  const startedAt = performance.now();
  session.clock = setInterval(() => {
    const elapsed = Math.min(voiceMemoLimit, performance.now() - startedAt);
    document.getElementById('voice-memo-elapsed').textContent = formatVoiceElapsed(elapsed);
  }, 250);
  session.timeout = setTimeout(() => finishVoiceRecording(session), voiceMemoLimit);
}

async function startLocalVoiceRecording(session) {
  try {
    const { recordVoiceLocally } = await import('./voice-transcription.js');
    if (!voiceSessionActive(session)) return;
    const recording = await recordVoiceLocally(() => failVoiceMemo(session, 'Recording interrupted'));
    if (!voiceSessionActive(session) || session.phase !== 'starting') {
      recording.cancel();
      return;
    }
    session.localRecording = recording;
    showVoiceRecording(session);
  } catch (error) {
    if (error.name === 'NotAllowedError') {
      failVoiceMemo(session, 'Microphone access is off', 'Enable microphone access in your browser settings, or continue with manual entry.');
    } else failVoiceMemo(session, 'Voice memo unavailable', 'The microphone could not start. You can still fill in the chat manually.');
  }
}

function startVoiceRecording(session) {
  if (!voiceSessionActive(session) || session.phase !== 'countdown') return;
  clearInterval(session.clock);
  session.phase = 'starting';
  showVoiceMemoState('Record your chat details', 'Waiting for microphone access…');
  if (!voiceMemoParseMode.contains(document.activeElement)) cancelVoiceMemo.focus();
  if (session.useLocalRecorder) {
    startLocalVoiceRecording(session);
    return;
  }
  const recognition = new session.engine();
  recognition.lang = session.lang;
  recognition.processLocally = true;
  recognition.continuous = true;
  recognition.interimResults = false;
  session.recognition = recognition;
  recognition.onstart = () => showVoiceRecording(session);
  recognition.onresult = (event) => {
    if (!voiceSessionActive(session)) return;
    for (let index = event.resultIndex; index < event.results.length; index += 1) {
      const result = event.results[index];
      if (result.isFinal) session.parts.set(index, result[0].transcript);
    }
  };
  recognition.onerror = ({ error }) => {
    if (error === 'not-allowed' || error === 'service-not-allowed') {
      failVoiceMemo(session, 'Microphone access is off', 'Enable microphone access in your browser settings, or continue with manual entry.');
    } else if (error === 'aborted' || error === 'audio-capture') {
      failVoiceMemo(session, 'Recording interrupted');
    } else if (error === 'no-speech') {
      failVoiceMemo(session, 'Voice transcription failed', 'The browser did not detect speech. Wait for the recording timer before speaking.');
    } else if (error === 'language-not-supported' || error === 'network') {
      failVoiceMemo(session, 'Voice transcription failed', 'On-device speech recognition could not start. Try reopening the recorder or enter the chat manually.');
    } else failVoiceMemo(session);
  };
  recognition.onend = () => {
    if (!voiceSessionActive(session)) return;
    const finished = session.phase === 'processing';
    session.phase = 'ended';
    if (!finished) {
      failVoiceMemo(session, 'Recording interrupted');
      return;
    }
    const text = [...session.parts.values()].join(' ').trim();
    releaseVoiceSession(session);
    completeVoiceTranscript(session, text);
  };
  try {
    recognition.start();
  } catch {
    failVoiceMemo(session);
  }
}

function prepareLocalVoiceMemo(session) {
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder
    || !window.OfflineAudioContext || !window.Worker) return false;
  session.useLocalRecorder = true;
  prepareVoiceRecording(session);
  return true;
}

async function openVoiceMemo() {
  if (voiceMemo.open || !document.getElementById('tab-tracker').classList.contains('active')) return;
  const engine = window.SpeechRecognition ?? window.webkitSpeechRecognition;
  const lang = 'en-US';
  if (voiceSession) releaseVoiceSession(voiceSession);
  const parseModeKey = `gowitness-voice-parse-mode:${currentUser?.authUserId || 'local'}`;
  const session = { engine, lang, parseModeKey, parts: new Map() };
  voiceSession = session;
  setVoiceMemoParseMode(session, localStorage.getItem(parseModeKey) === 'faster' ? 'faster' : 'better');
  showVoiceMemoState('Record your chat details', 'Checking on-device speech recognition…');
  voiceMemo.showModal();
  try {
    if (!engine?.available || !('processLocally' in engine.prototype)) {
      if (!prepareLocalVoiceMemo(session)) {
        showKeyboardDictation(session, true);
      }
      return;
    }
    const availability = await engine.available({ langs: [lang], processLocally: true });
    if (!voiceSessionActive(session)) return;
    if (availability === 'available') prepareVoiceRecording(session);
    else if (availability === 'downloadable' && engine.install) {
      showVoiceMemoState('Speech download needed', 'Download the English speech pack to use voice memos on this device.');
      installVoiceMemo.hidden = false;
    } else if (availability === 'downloading') {
      if (!prepareLocalVoiceMemo(session)) {
        showKeyboardDictation(session, true);
      }
    } else if (!prepareLocalVoiceMemo(session)) {
      showKeyboardDictation(session, true);
    }
  } catch (error) {
    if (!voiceSessionActive(session)) return;
    if (!prepareLocalVoiceMemo(session)) {
      console.warn('Unable to initialize voice memo transcription:', error);
      showKeyboardDictation(session, true);
    }
  }
}

installVoiceMemo.addEventListener('click', async () => {
  const session = voiceSession;
  if (!voiceSessionActive(session)) return;
  showVoiceMemoState('Downloading speech pack…');
  try {
    const installed = await session.engine.install({ langs: [session.lang], processLocally: true });
    if (!voiceSessionActive(session)) return;
    if (installed) prepareVoiceRecording(session);
    else if (!prepareLocalVoiceMemo(session)) {
      showKeyboardDictation(session, true);
    }
  } catch {
    if (!prepareLocalVoiceMemo(session)) {
      showKeyboardDictation(session, true);
    }
  }
});
voiceMemoParseMode.addEventListener('change', event => {
  const session = voiceSession;
  const mode = event.target.value;
  if (!voiceSessionActive(session) || voiceMemoParseMode.disabled || !['faster', 'better'].includes(mode)) return;
  setVoiceMemoParseMode(session, mode);
  localStorage.setItem(session.parseModeKey, mode);
});
useKeyboardDictation.addEventListener('click', () => {
  showKeyboardDictation(voiceSession, true);
});
voiceMemoTranscript.addEventListener('input', () => {
  fillChatFromTranscript.disabled = !voiceMemoTranscript.value.trim();
});
fillChatFromTranscript.addEventListener('click', () => {
  const session = voiceSession;
  if (!voiceSessionActive(session)) return;
  const transcript = voiceMemoTranscript.value.trim();
  if (!transcript) {
    voiceMemoStatus.textContent = 'Enter or dictate a transcript first.';
    voiceMemoTranscript.focus({ preventScroll: true });
    return;
  }
  session.phase = 'processing';
  showVoiceMemoState('Filling in your chat…');
  void completeVoiceTranscript(session, transcript);
});
document.getElementById('record-chat-audio').addEventListener('click', openVoiceMemo);
document.getElementById('voice-from-progress').addEventListener('click', () => {
  chatProgressPicker.close();
  if (chatProgressMode === 'new') {
    startNewChat();
    switchTab('tab-tracker');
  }
  void openVoiceMemo();
});
voiceMemoCountdown.addEventListener('click', () => startVoiceRecording(voiceSession));
finishVoiceMemo.addEventListener('click', () => finishVoiceRecording(voiceSession));
cancelVoiceMemo.addEventListener('click', () => voiceMemo.close());
voiceMemo.addEventListener('close', () => {
  if (voiceMemo.open || !voiceSession) return;
  releaseVoiceSession(voiceSession);
  voiceSession = null;
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && ['countdown', 'starting', 'recording'].includes(voiceSession?.phase)) failVoiceMemo(voiceSession, 'Recording interrupted');
});

chatProgressOptions.forEach(choice => {
  choice.addEventListener('click', () => {
    if (chatProgressMode === 'new') startNewChat();
    const target = chatProgressMode === 'edit' ? document.getElementById('edit-chat-progress') : chatProgressSelect;
    target.value = choice.dataset.chatProgressChoice;
    target.dispatchEvent(new Event('change', { bubbles: true }));
    chatProgressPicker.close();
    if (chatProgressMode === 'edit') return;
    switchTab('tab-tracker');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    document.getElementById('chat-entry-title').focus({ preventScroll: true });
  });
});
for (const prefix of ['', 'edit-']) {
  document.getElementById(prefix + 'chat-duration-trigger').addEventListener('click', () => {
    const duration = document.getElementById(prefix + 'chat-duration');
    duration.selectedIndex = (duration.selectedIndex + 1) % duration.options.length;
    renderChatDuration(prefix);
  });
  document.getElementById(prefix + 'choose-chat-photo').addEventListener('click', () => {
    document.getElementById(prefix + 'chat-photo').click();
  });
}
const compactChatPhotoLayout = window.matchMedia('(pointer: coarse), (max-width: 480px)');
function updateChatPhotoLayout() {
  for (const form of [newChatForm, editChatForm]) {
    const photo = form.querySelector('.chat-entry-photo-field');
    const target = form.querySelector(compactChatPhotoLayout.matches ? '.chat-entry-name-field' : '.chat-entry-church-row');
    if (photo.parentElement !== target) target.append(photo);
  }
}
compactChatPhotoLayout.addEventListener('change', updateChatPhotoLayout);
updateChatPhotoLayout();
const teamStatsCard = document.getElementById('team-stats-card');
const statsPanelSlot = document.getElementById('stats-panel-slot');
const STAY_SIGNED_IN_KEY = 'evangelism_stay_signed_in';

if (teamStatsCard && statsPanelSlot) statsPanelSlot.appendChild(teamStatsCard);

// --- AUTHENTICATION & LOGIN ---
document.getElementById('forgot-password-button').addEventListener('click', async event => {
  const button = event.currentTarget;
  const emailInput = document.getElementById('email');
  const status = document.getElementById('forgot-password-status');
  const email = emailInput.value.trim();

  status.textContent = '';
  status.classList.remove('error');

  if (!email) {
    status.textContent = 'Enter your email address above first.';
    emailInput.focus();
    return;
  }
  if (!emailInput.checkValidity()) {
    status.textContent = 'Enter a valid email address.';
    status.classList.add('error');
    emailInput.focus();
    return;
  }
  if (!window.sendPasswordSetupEmail) {
    status.textContent = 'Password reset is temporarily unavailable.';
    status.classList.add('error');
    return;
  }

  button.disabled = true;
  button.textContent = 'Sending...';
  try {
    const result = await window.sendPasswordSetupEmail(email);
    if (!result.ok) throw new Error(result.message);
    status.textContent = 'If an account exists for that email, a password reset link has been sent.';
  } catch (error) {
    console.warn('Password reset email failed:', error);
    status.textContent = `Unable to send a password reset email: ${error.message}`;
    status.classList.add('error');
  } finally {
    button.disabled = false;
    button.textContent = 'Forgot password?';
  }
});

loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = loginEmailInput.value.trim();
  const password = document.getElementById('password').value;
  if (email) localStorage.setItem(rememberedLoginEmailKey, email);

  const supabase = window.getSupabaseClient ? window.getSupabaseClient() : null;

  // Use Supabase auth with email/password
  if (!email || !password) {
    alert('Please enter your email and password.');
    return;
  }

  if (!supabase) {
    alert('Authentication service is not available. Please try again later.');
    return;
  }

  try {
    // Sign in with Supabase Auth
    const authResult = await window.signInUser(email, password);
    if (!authResult.ok) {
      alert('Login failed: ' + authResult.message);
      return;
    }

    const authUser = authResult.data.user;

    // Look up the user in the users table
    let { data: users, error } = await supabase
      .from('users')
      .select('auth_user_id, full_name, email, role, group_id, created_at, groups!group_id(name)')
      .eq('auth_user_id', authUser.id);

    if (error) throw new Error(error.message);

    if ((!users || users.length === 0) && authUser.email) {
      const { data: usersByEmail, error: emailLookupError } = await supabase
        .from('users')
        .select('auth_user_id, full_name, email, role, group_id, created_at, groups!group_id(name)')
        .eq('email', authUser.email);
      if (emailLookupError) throw new Error(emailLookupError.message);

      if (usersByEmail && usersByEmail.length) {
        const { data: linkedUser, error: linkError } = await supabase
          .from('users')
          .update({ auth_user_id: authUser.id })
          .eq('email', authUser.email)
          .select('auth_user_id, full_name, email, role, group_id, created_at, groups!group_id(name)')
          .single();
        if (linkError) throw new Error(linkError.message);
        users = [linkedUser];
      }
    }

    if (!users || users.length === 0) {
      alert('User profile not found. Please contact an administrator.');
      return;
    }

    if (staySignedInCheckbox.checked) {
      localStorage.setItem(STAY_SIGNED_IN_KEY, 'true');
    } else {
      localStorage.removeItem(STAY_SIGNED_IN_KEY);
    }

    const userRecord = users[0];
    currentUser = {
      authUserId: userRecord.auth_user_id,
      name: userRecord.full_name,
      email: userRecord.email,
      role: userRecord.role,
      createdAt: userRecord.created_at,
      groupId: userRecord.group_id,
      groupName: userRecord.groups ? userRecord.groups.name : null,
      profile: null
    };

    if (currentUser.role === 'super_admin' && !currentUser.groupName) {
      const { data: directorUsers } = await supabase
        .from('users')
        .select('group_id, groups!group_id(name)')
        .eq('role', 'director');

      const directorGroups = directorUsers
        .map(u => u.groups ? u.groups.name : null)
        .filter(Boolean);
      const savedGroup = localStorage.getItem('evangelism_active_group');
      activeGroupName = currentUser.groupName || savedGroup || (directorGroups.length ? directorGroups[0] : 'System');
    } else {
      activeGroupName = currentUser.groupName || null;
    }

    showDashboard();
  } catch (err) {
    alert('An error occurred during login: ' + err.message);
  }
});

logoutBtn.addEventListener('click', async () => {
  const supabase = window.getSupabaseClient ? window.getSupabaseClient() : null;
  if (supabase) {
    await window.signOutUser();
  }
  localStorage.removeItem(STAY_SIGNED_IN_KEY);
  if (localityDialog.open) localityDialog.close();
  currentUser = null;
  weeklyGoals.clear();
  homeStreakHistory = null;
  renderHomeStreak();
  resetNewChat();
  invalidateAdminAccountSetupStatuses();
  adminGroupState.dirty = true;
  adminGroupState.initialized = false;
  dashboardScreen.classList.remove('active');
  authScreen.classList.add('active');
});

async function restoreSavedSession() {
  if (hasPasswordSetupLink()) return;

  const supabase = window.getSupabaseClient ? window.getSupabaseClient() : null;
  if (!supabase || !window.getCurrentAuthUser) return;

  try {
    const authUser = await window.getCurrentAuthUser();
    if (!authUser) {
      localStorage.removeItem(STAY_SIGNED_IN_KEY);
      return;
    }

    let { data: users, error } = await supabase
      .from('users')
      .select('auth_user_id, full_name, email, role, group_id, created_at, groups!group_id(name)')
      .eq('auth_user_id', authUser.id);

    if (error) throw new Error(error.message);

    if ((!users || users.length === 0) && authUser.email) {
      const { data: usersByEmail, error: emailLookupError } = await supabase
        .from('users')
        .select('auth_user_id, full_name, email, role, group_id, created_at, groups!group_id(name)')
        .eq('email', authUser.email);
      if (emailLookupError) throw new Error(emailLookupError.message);

      if (usersByEmail && usersByEmail.length) {
        const { data: linkedUser, error: linkError } = await supabase
          .from('users')
          .update({ auth_user_id: authUser.id })
          .eq('email', authUser.email)
          .select('auth_user_id, full_name, email, role, group_id, created_at, groups!group_id(name)')
          .single();
        if (linkError) throw new Error(linkError.message);
        users = [linkedUser];
      }
    }

    if (!users || users.length === 0) {
      localStorage.removeItem(STAY_SIGNED_IN_KEY);
      return;
    }

    const userRecord = users[0];
    currentUser = {
      authUserId: userRecord.auth_user_id,
      name: userRecord.full_name,
      email: userRecord.email,
      role: userRecord.role,
      createdAt: userRecord.created_at,
      groupId: userRecord.group_id,
      groupName: userRecord.groups ? userRecord.groups.name : null,
      profile: null
    };

    if (currentUser.role === 'super_admin' && !currentUser.groupName) {
      const { data: directorUsers } = await supabase
        .from('users')
        .select('group_id, groups!group_id(name)')
        .eq('role', 'director');
      const directorGroups = (directorUsers || [])
        .map(user => user.groups ? user.groups.name : null)
        .filter(Boolean);
      const savedGroup = localStorage.getItem('evangelism_active_group');
      activeGroupName = currentUser.groupName || savedGroup || (directorGroups.length ? directorGroups[0] : 'System');
    } else {
      activeGroupName = currentUser.groupName || null;
    }

    await showDashboard();
  } catch (error) {
    console.warn('Unable to restore saved session:', error);
  }
}

restoreSavedSession().finally(() => {
  document.getElementById('session-loading')?.remove();
  if (!dashboardScreen.classList.contains('active')) authScreen.classList.add('active');
});

// Yield between lower Home sections so taps and paint take priority on slower phones.
function dashboardIdle() {
  return new Promise(resolve => {
    if (window.requestIdleCallback) window.requestIdleCallback(resolve, { timeout: 350 });
    else setTimeout(resolve, 32);
  });
}

function loadingLine(label) {
  const line = document.createElement('span');
  line.className = 'home-loading-line';
  line.setAttribute('role', 'status');
  line.textContent = label;
  return line;
}

function prepareHome(user) {
  homeRefreshNotice.hidden = true;
  cancelHomePull();
  showRefreshIndicator('');
  dashboardChatExtra = 0;
  dashboardChatSourceLogs = [];
  for (const id of ['dashboard-earlier-chat-list', 'recent-chat-totals', 'home-team-totals', 'chat-calendar-days']) {
    document.getElementById(id).replaceChildren();
  }
  document.getElementById('dashboard-today-chat-count').textContent = '';
  document.getElementById('dashboard-chat-more').hidden = true;
  document.getElementById('more-achievements').hidden = true;
  document.getElementById('team-achievements-list').replaceChildren(loadingLine('Loading achievements'));
  document.getElementById('dashboard-today-chat-list').replaceChildren(loadingLine('Loading chats'));
  document.getElementById('chat-calendar-month').textContent = 'Loading…';
  const goal = document.getElementById('weekly-goal');
  goal.replaceChildren(loadingLine('Loading weekly goal'));
  goal.hidden = false;
  // Reuse only this account's same-day streak summary, never another person's chats.
  homeStreakHistory = null;
  try {
    const cached = JSON.parse(sessionStorage.getItem('gowitness-streak'));
    if (cached?.id === user.authUserId && cached.day === formatDateForTimezone(new Date(), getBrowserTimezone())) {
      homeStreakHistory = { user, cached };
    }
  } catch { /* Storage can be unavailable in private browsing. */ }
  document.getElementById('streak-loading').hidden = Boolean(homeStreakHistory);
}

async function loadHomeSections(user, teamRequest, refreshing = false) {
  const request = ++homeStreakRequest;
  const active = () => currentUser === user && request === homeStreakRequest;
  const logs = await loadChatLogsFromSupabase({ requireFresh: refreshing });
  if (!active()) return;
  updateHomeHistory(user, logs);
  void weeklyGoals.refreshLocal();
  autofillChatLocation();
  if (document.getElementById('tab-account').classList.contains('active')) renderAccountTab();
  if (document.getElementById('tab-stats').classList.contains('active')) void renderTeamStats(logs);

  await dashboardIdle();
  if (!active()) return;
  renderDashboardTodaysChats(logs);
  const achievements = renderTeamAchievements(logs, teamRequest, refreshing);
  await dashboardIdle();
  if (!active()) return;
  renderChatCalendar(logs);
  await dashboardIdle();
  if (active()) renderDashboardRecentTotals(logs);
  return achievements;
}

async function refreshHomeEvents(user, timezone) {
  const group = getEffectiveGroupName();
  await renderCalendar({ background: true, timezone });
  if (currentUser !== user || group !== getEffectiveGroupName()) return;
  if (await syncPendingEventRsvps() && currentUser === user && group === getEffectiveGroupName()) {
    await renderCalendar({ background: true, timezone });
  }
}

async function showDashboard() {
  if (!currentUser) {
    return;
  }

  const signedInUser = currentUser;
  restoreAppearance(currentUser.authUserId);
  prepareHome(signedInUser);
  initializeDashboardTeamFilter({ initial: true });
  document.getElementById('home-welcome-subtitle').textContent = `Welcome back, ${currentUser.name}`;
  document.getElementById('session-loading')?.remove();
  authScreen.classList.remove('active');
  dashboardScreen.classList.add('active');
  switchTab('tab-home');

  const effectiveGroup = getEffectiveGroupName();
  userDisplayName.textContent = currentUser.name;
  roleBadge.textContent = currentUser.role.replace('_', ' ');
  groupBadge.textContent = currentUser.role === 'super_admin'
    ? `${effectiveGroup || 'System'} (Admin View)`
    : (effectiveGroup || 'Global');

  const isSuper = currentUser.role === 'super_admin';
  const isDirector = currentUser.role === 'director';
  const isAdmin = currentUser.role === 'admin';
  const isLeader = isSuper || isDirector || isAdmin;
  const canRenameTeam = isSuper || isDirector;
  const canChangeTimezone = isSuper || isDirector;

  // No secondary tab or slow event request blocks Home.
  const teamRequest = loadTeamDataFromSupabase();
  void loadHomeSections(signedInUser, teamRequest).catch(error => console.warn('Home history unavailable:', error));
  void renderWitnessesToday();
  void renderWitnessesToday('yesterday');
  refreshEventCardUrgency();
  const timezoneRequest = getEffectiveGroupTimezone();
  void refreshHomeEvents(signedInUser, timezoneRequest).catch(error => console.warn('Event refresh failed:', error));

  // Nav Visibility
  navTeamTab.style.display = 'inline-block';
  navAdminTab.style.display = isSuper ? 'inline-block' : 'none';

  // Form Visibilities
  refreshEventCreateButton();
  document.getElementById('add-member-card').style.display = isLeader ? 'block' : 'none';
  document.getElementById('rename-team-card').style.display = canRenameTeam ? 'block' : 'none';
  if (canRenameTeam) {
    document.getElementById('team-name').value = getEffectiveGroupName() || '';
    void timezoneRequest.then(timezone => {
      if (currentUser === signedInUser && effectiveGroup === getEffectiveGroupName()) {
        populateTimezoneSelect('team-timezone', timezone);
      }
    }).catch(error => console.warn('Team timezone unavailable:', error));
  }
  document.getElementById('team-timezone').disabled = !canChangeTimezone;
  populateTimezoneSelect('new-group-timezone', getBrowserTimezone());
  const memberRoleSelect = document.getElementById('member-role');
  memberRoleSelect.disabled = isAdmin;
  memberRoleSelect.closest('.form-group').style.display = isAdmin ? 'none' : 'flex';
  if (isAdmin) memberRoleSelect.value = 'member';

  showReleaseNotesIfNeeded();
  await teamRequest;
  if (currentUser !== signedInUser || getEffectiveGroupName() !== effectiveGroup) return;
  const selection = JSON.stringify(dashboardSelectedTeams);
  initializeDashboardTeamFilter();
  if (selection !== JSON.stringify(dashboardSelectedTeams)) {
    void renderWitnessesToday();
    void renderWitnessesToday('yesterday');
    if (homeStreakHistory?.dates) {
      const logs = getStoredArray('evangelism_logs');
      renderDashboardTodaysChats(logs);
      renderDashboardRecentTotals(logs);
      renderChatCalendar(logs);
    }
  }
  if (document.getElementById('tab-account').classList.contains('active')) renderAccountTab();
  // A new chat initializes when opened, even if dashboard data is still loading.
  if (document.getElementById('tab-tracker').classList.contains('active')) {
    const selected = Array.from(newChatForm.querySelectorAll('#evangelists-checkbox-group input:checked'), input => input.value);
    renderEvangelistCheckboxes(undefined, selected);
  }

}

// --- TAB SWITCHING ---
tabBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    const tabId = btn.getAttribute('data-tab');
    if (tabId === 'tab-tracker') {
      if (moreMenu?.open) moreMenu.close();
      openChatProgressPicker();
      return;
    }
    switchTab(tabId);
    if (tabId === 'tab-whats-new') renderChangeLog();
    if (tabId === 'tab-resources') void renderResources();
    if (moreMenu?.open) moreMenu.close();
    if (tabId === 'tab-team' && currentUser) {
      renderTeam();
    }
  });
});

moreMenuToggle?.addEventListener('click', event => {
  event.stopPropagation();
  if (moreMenu?.open) moreMenu.close();
  else {
    moreMenu?.showModal();
    moreMenuToggle.setAttribute('aria-expanded', 'true');
  }
});

moreMenu?.addEventListener('close', () => moreMenuToggle?.setAttribute('aria-expanded', 'false'));
moreMenu?.addEventListener('click', event => {
  if (event.target !== moreMenu) return;
  const bounds = moreMenu.getBoundingClientRect();
  const clickedOutside = event.clientX < bounds.left || event.clientX > bounds.right
    || event.clientY < bounds.top || event.clientY > bounds.bottom;
  if (clickedOutside) moreMenu.close();
});

const statsPeriodButton = document.getElementById('stats-period-button');
const statsPeriodMenu = document.getElementById('stats-period-menu');
const statsTeamFilter = document.getElementById('stats-team-filter');

statsPeriodButton.addEventListener('click', () => {
  const isOpen = !statsPeriodMenu.hidden;
  statsPeriodMenu.hidden = isOpen;
  statsPeriodButton.setAttribute('aria-expanded', String(!isOpen));
});

statsPeriodMenu.addEventListener('click', (event) => {
  const option = event.target.closest('[data-stats-range]');
  if (!option) return;

  selectedStatsRange = option.dataset.statsRange;
  statsPeriodButton.innerHTML = `${escapeHtml(option.textContent.trim())} <span aria-hidden="true">&#x2304;</span>`;
  statsPeriodMenu.hidden = true;
  statsPeriodButton.setAttribute('aria-expanded', 'false');
  if (currentUser) void loadChatLogsFromSupabase().then(logs => renderTeamStats(logs));
});

statsTeamFilter?.addEventListener('change', () => {
  selectedStatsScope = statsTeamFilter.value;
  if (currentUser) void loadChatLogsFromSupabase().then(logs => renderTeamStats(logs));
});

document.addEventListener('click', (event) => {
  const metric = event.target.closest('[data-stats-metric]');
  if (metric) {
    selectedStatsMetric = metric.dataset.statsMetric;
    document.querySelectorAll('[data-stats-metric]').forEach(button => button.setAttribute('aria-pressed', String(button === metric)));
    void loadChatLogsFromSupabase().then(logs => renderTeamStats(logs));
    return;
  }
  const interval = event.target.closest('[data-stats-interval]');
  if (interval) {
    selectedStatsInterval = interval.dataset.statsInterval;
    document.querySelectorAll('[data-stats-interval]').forEach(button => button.setAttribute('aria-pressed', String(button === interval)));
    void loadChatLogsFromSupabase().then(logs => renderTeamStats(logs));
  }
});

document.addEventListener('click', (event) => {
  if (!event.target.closest('.stats-period-picker')) {
    statsPeriodMenu.hidden = true;
    statsPeriodButton.setAttribute('aria-expanded', 'false');
  }
});

function switchTab(tabId) {
  if (tabId === 'tab-admin' && currentUser?.role !== 'super_admin') return;
  if (tabId !== 'tab-tracker' && document.getElementById('tab-tracker').classList.contains('active')) {
    resetNewChat();
  }
  if (tabId !== 'tab-home') {
    cancelHomePull();
    homeRefreshNotice.hidden = true;
  }
  tabBtns.forEach(b => b.classList.remove('active'));
  tabContents.forEach(c => c.classList.remove('active'));

  const activeBtn = document.querySelector(`[data-tab="${tabId}"]`);
  const activeContent = document.getElementById(tabId);

  if (activeBtn) activeBtn.classList.add('active');
  if (activeContent) activeContent.classList.add('active');
  window.scrollTo({ top: 0, behavior: 'instant' });
  if (tabId === 'tab-tracker') autofillChatLocation();
  else showChurchSuggestions(false);
  if (tabId === 'tab-home') refreshWitnessDayIfDue();
  if (tabId === 'tab-home') renderHomeStreak();
  if (tabId === 'tab-home') void weeklyGoals.refresh();
  if (tabId === 'tab-account') void openAccountTab();
  if (tabId === 'tab-stats') void renderTeamStats();
  if (tabId === 'tab-admin') {
    renderOwnerOperations();
    void renderSuperAdminPanel();
  }
  if (tabId === 'tab-calendar' && currentUser) void renderCalendar();
}

function renderChangeLog() {
  const container = document.getElementById('update-history');
  if (!container) return;

  const release = window.TRACKING_APP_CHANGELOG;
  const releaseDate = parseReleaseDate(release?.releaseDate);
  const currentDate = releaseDate ? releaseDate.toISOString().slice(0, 10) : '';
  const entries = [];
  if (currentDate && release?.version) {
    (release.changes || []).forEach(change => entries.push([currentDate, change, release.version]));
  }
  const history = window.GOWITNESS_UPDATE_HISTORY;
  (history?.entries || []).forEach(([date, change, version]) => entries.push([
    date,
    change,
    version || history.versions?.[date] || ''
  ]));

  // A dated release is one section, even if version metadata is reused.
  const groups = new Map();
  entries.forEach(([date, change, version]) => {
    const key = date;
    const current = groups.get(key) || { date, version, changes: [] };
    if (!current.version && version) current.version = version;
    current.changes.push(change);
    groups.set(key, current);
  });

  const formatter = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });
  const sortedGroups = [...groups.values()].sort((first, second) => second.date.localeCompare(first.date));
  container.replaceChildren(...sortedGroups.map(({ date, version, changes }, index) => {
    const section = document.createElement('details');
    section.open = index === 0;
    const summary = document.createElement('summary');
    summary.append(document.createElement('span'));
    summary.lastElementChild.className = 'update-summary-label';
    summary.lastElementChild.textContent = index === 0 ? 'Latest updates' : 'Past updates';
    if (version) {
      const versionLabel = document.createElement('span');
      versionLabel.className = 'update-version';
      versionLabel.textContent = `v${version} ·`;
      summary.append(' ', versionLabel);
    }
    const dateLabel = document.createElement('time');
    dateLabel.className = 'update-date';
    dateLabel.dateTime = date;
    dateLabel.textContent = formatter.format(new Date(`${date}T12:00:00`));
    summary.append(' ', dateLabel);
    const list = document.createElement('ul');
    changes.forEach(change => {
      const item = document.createElement('li');
      item.textContent = change;
      list.append(item);
    });
    section.append(summary, list);
    return section;
  }));
}

let ownerGrowthMetric = 'registrations';
let ownerCustomRange = [];

function ownerSampleDate(now, daysAgo) {
  const date = new Date(now);
  date.setDate(date.getDate() - daysAgo);
  return formatDateForTimezone(date, getBrowserTimezone());
}

function renderOwnerOperations() {
  if (currentUser?.role !== 'super_admin') return;
  const periodSelect = document.getElementById('owner-period');
  const now = new Date();
  const today = ownerSampleDate(now, 0);
  let from = '';
  let through = today;
  if (periodSelect.value === 'custom') [from, through] = ownerCustomRange;
  else if (periodSelect.value !== 'all') {
    if (periodSelect.value === 'year') from = `${today.slice(0, 4)}-01-01`;
    else from = ownerSampleDate(now, Number(periodSelect.value) - 1);
  }
  const inRange = date => (!from || date >= from) && date <= through;
  const users = Array.from({ length: 36 }, (_, index) => ({
    id: `sample-user-${index}`,
    registered: ownerSampleDate(now, index * 3 + 2),
    lastSignIn: ownerSampleDate(now, index)
  }));
  const teams = Array.from({ length: 9 }, (_, index) => ({ created: ownerSampleDate(now, index * 10 + 3) }));
  const chats = Array.from({ length: 128 }, (_, index) => ({
    id: `sample-chat-${index}`,
    author: `sample-user-${index % users.length}`,
    date: ownerSampleDate(now, Math.floor(index * .7)),
    professions: index % 13 === 0 ? 2 : 0
  }));
  const registrations = users.filter(user => inRange(user.registered));
  const teamsCreated = teams.filter(team => inRange(team.created));
  const conversations = [...new Map(chats.filter(chat => inRange(chat.date)).map(chat => [chat.id, chat])).values()];
  const activeUsers = new Set(users.filter(user => inRange(user.lastSignIn)).map(user => user.id));
  conversations.forEach(chat => activeUsers.add(chat.author));
  const totals = [
    ['Registered users', registrations.length],
    ['Active users', activeUsers.size],
    ['Teams created', teamsCreated.length],
    ['Conversations', conversations.length],
    ['Professions of faith', conversations.reduce((sum, chat) => sum + chat.professions, 0)]
  ];
  document.getElementById('owner-totals').replaceChildren(...totals.map(([label, value]) => {
    const card = document.createElement('div');
    const term = document.createElement('dt');
    term.textContent = label;
    const amount = document.createElement('dd');
    amount.textContent = value.toLocaleString();
    card.append(term, amount);
    return card;
  }));

  const metricRows = [
    ['registrations', 'Registrations', registrations.map(user => user.registered)],
    ['teams', 'Teams created', teamsCreated.map(team => team.created)],
    ['chats', 'Conversations', conversations.map(chat => chat.date)]
  ];
  const metricGroup = document.getElementById('owner-growth-metrics');
  if (!metricGroup.children.length) {
    metricRows.forEach(([key, label]) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.addEventListener('click', () => {
        ownerGrowthMetric = key;
        renderOwnerOperations();
      });
      metricGroup.append(button);
    });
  }
  Array.from(metricGroup.children).forEach(button => button.setAttribute('aria-pressed', String(button.textContent === metricRows.find(([key]) => key === ownerGrowthMetric)?.[1])));
  const selectedDates = metricRows.find(([key]) => key === ownerGrowthMetric)?.[2] || [];
  const growth = new Map();
  selectedDates.forEach(date => {
    const month = date.slice(0, 7);
    growth.set(month, (growth.get(month) || 0) + 1);
  });
  const peak = Math.max(1, ...growth.values());
  const growthRows = [...growth].sort(([first], [second]) => first.localeCompare(second)).map(([month, count]) => {
    const row = document.createElement('li');
    row.className = 'stats-ranked-day owner-growth-row';
    const label = document.createElement('span');
    label.textContent = new Intl.DateTimeFormat(undefined, { month: 'short', year: 'numeric' }).format(new Date(`${month}-01T12:00:00`));
    const track = document.createElement('span');
    track.className = 'stats-day-track';
    const bar = document.createElement('span');
    bar.style.inlineSize = `${100 * count / peak}%`;
    track.append(bar);
    const amount = document.createElement('strong');
    amount.textContent = count.toLocaleString();
    row.append(label, track, amount);
    return row;
  });
  if (!growthRows.length) {
    const empty = document.createElement('li');
    empty.className = 'empty-state';
    empty.textContent = 'No activity in this date range.';
    growthRows.push(empty);
  }
  document.getElementById('owner-growth').replaceChildren(...growthRows);

  const auditFindings = [
    [0, 'Team has no administrator', 'Oak Street Outreach'],
    [2, 'Team has no members', 'Harbor Outreach'],
    [5, 'Possible duplicate accounts', 'Two accounts need review'],
    [12, 'Team has one member after 30 days', 'Riverside Outreach']
  ].filter(([daysAgo]) => inRange(ownerSampleDate(now, daysAgo))).map(([daysAgo, title, detail]) => {
    const item = document.createElement('li');
    const heading = document.createElement('strong');
    heading.textContent = title;
    const description = document.createElement('small');
    description.textContent = `${detail} · ${ownerSampleDate(now, daysAgo)}`;
    item.append(heading, description);
    return item;
  });
  if (!auditFindings.length) {
    const empty = document.createElement('li');
    empty.className = 'empty-state';
    empty.textContent = 'No findings in this date range.';
    auditFindings.push(empty);
  }
  document.getElementById('owner-audit-findings').replaceChildren(...auditFindings);
  document.getElementById('owner-chat-review-list').replaceChildren();
  document.getElementById('owner-chat-review-empty').hidden = false;
}

const ownerPeriodSelect = document.getElementById('owner-period');
const ownerRangeForm = document.getElementById('owner-custom-range');
ownerPeriodSelect?.addEventListener('change', () => {
  ownerRangeForm.hidden = ownerPeriodSelect.value !== 'custom';
  renderOwnerOperations();
});
ownerRangeForm?.addEventListener('submit', event => {
  event.preventDefault();
  const from = ownerRangeForm.elements.from.value;
  const through = ownerRangeForm.elements.through.value;
  if (from > through) {
    ownerRangeForm.elements.through.setCustomValidity('Choose an end date on or after the start date.');
    ownerRangeForm.reportValidity();
    return;
  }
  ownerRangeForm.elements.through.setCustomValidity('');
  ownerCustomRange = [from, through];
  renderOwnerOperations();
});
ownerRangeForm?.addEventListener('input', () => ownerRangeForm.elements.through.setCustomValidity(''));

const ACCOUNT_REMINDER_OPTIONS = [
  ['created', 'Created', 'When the event is created'],
  ['2h', '2 hrs', '2 hours before'],
  ['4h', '4 hrs', '4 hours before'],
  ['1d', '1 day', '1 day before'],
  ['2d', '2 days', '2 days before'],
  ['3d', '3 days', '3 days before'],
  ['7d', '7 days', '7 days before']
];

function getSavedAccountReminders() {
  try {
    const raw = JSON.parse(localStorage.getItem('evangelism_account_email_reminders') || 'null');
    if (Array.isArray(raw)) {
      return new Set(raw.filter(key => ACCOUNT_REMINDER_OPTIONS.some(([option]) => option === key)));
    }
  } catch {}
  return new Set(['created', '1d']);
}

function renderAccountReminderOffsets() {
  const container = document.getElementById('email-offsets');
  if (!container) return;
  const selected = getSavedAccountReminders();
  container.replaceChildren(...ACCOUNT_REMINDER_OPTIONS.map(([key, label, description]) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.setAttribute('aria-label', description);
    button.setAttribute('aria-pressed', String(selected.has(key)));
    button.addEventListener('click', () => {
      const next = getSavedAccountReminders();
      if (next.has(key)) next.delete(key);
      else next.add(key);
      localStorage.setItem('evangelism_account_email_reminders', JSON.stringify([...next]));
      button.setAttribute('aria-pressed', String(next.has(key)));
    });
    return button;
  }));
}

async function openAccountTab() {
  const user = currentUser;
  if (!user) return;
  renderAccountTab();
  const edit = document.getElementById('edit-profile');
  edit.disabled = !user.profile;
  if (user.profile) return;
  user.profileRequest ??= loadOwnProfileDetails(user.authUserId);
  try {
    const profile = await user.profileRequest;
    if (user !== currentUser || user.profile) return;
    user.profile = profile;
    edit.disabled = false;
    renderAccountTab();
  } catch (error) {
    delete user.profileRequest;
    console.warn('Profile details unavailable:', error);
  }
}

function renderAccountTab() {
  if (!currentUser) return;
  const titleEl = document.getElementById('account-profile-title');
  const memberSinceEl = document.getElementById('account-member-since');
  const summaryEl = document.getElementById('account-profile-summary');
  const teamListEl = document.getElementById('account-team-list');
  const chatsEl = document.getElementById('account-chats');

  const profile = currentUser.profile || {};
  const fullName = [profile.firstName, profile.lastName].filter(Boolean).join(' ') || currentUser.name;
  if (titleEl) titleEl.textContent = fullName || 'Account';
  const birthdayRow = document.getElementById('account-birthday-row');
  const birthdayValue = document.getElementById('account-birthday');
  const birthdayParts = getProfileBirthdayParts(profile);
  const birthday = birthdayParts.month && birthdayParts.day
    ? formatBirthdayLabel(birthdayParts.month, birthdayParts.day)
    : '';
  if (birthdayRow) birthdayRow.hidden = !birthday;
  if (birthdayValue) birthdayValue.textContent = birthday;
  const accountPhoto = document.getElementById('account-photo');
  const viewAccountPhoto = document.getElementById('view-account-photo');
  if (accountPhoto && viewAccountPhoto) {
    if (profile.photo) accountPhoto.src = profile.photo;
    else accountPhoto.removeAttribute('src');
    viewAccountPhoto.hidden = !profile.photo;
  }
  if (memberSinceEl) {
    memberSinceEl.textContent = currentUser.createdAt
      ? new Date(currentUser.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })
      : '—';
  }
  if (summaryEl) {
    const groupLabel = getEffectiveGroupName() || currentUser.groupName || '';
    const roleLabel = currentUser.role ? currentUser.role.replace('_', ' ') : '';
    summaryEl.textContent = [profile.city, profile.church, groupLabel, roleLabel].filter(Boolean).join(' · ');
    summaryEl.hidden = !summaryEl.textContent;
  }

  if (teamListEl) {
    const groupName = getEffectiveGroupName() || currentUser.groupName || 'My Team';
    const members = getStoredArray('evangelism_team')
      .filter(member => member.groupName === groupName);
    const roleLabel = currentUser.role ? currentUser.role.replace('_', ' ') : 'member';
    const card = document.createElement('article');
    card.className = 'account-team';
    card.setAttribute('role', 'button');
    card.tabIndex = 0;
    card.setAttribute('aria-label', `Open My Team: ${groupName}`);
    const openTeam = () => {
      switchTab('tab-team');
      if (moreMenu?.open) moreMenu.close();
      if (currentUser) void renderTeam();
    };
    card.addEventListener('click', openTeam);
    card.addEventListener('keydown', event => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      openTeam();
    });
    const header = document.createElement('div');
    header.className = 'account-team-header';
    const nameWrap = document.createElement('div');
    nameWrap.className = 'account-team-name';
    const heading = document.createElement('h3');
    heading.textContent = groupName;
    const primary = currentUser.primaryTeamName || currentUser.groupName;
    if (primary && primary !== 'System' && groupName === primary) {
      card.setAttribute('aria-label', `Open My Team: ${groupName}, primary team`);
      nameWrap.innerHTML = `<svg class="primary-team-star" viewBox="0 0 24 24" aria-hidden="true">
        <title>Primary team</title>
        <path d="M12 2 15 8.6 22.2 9.4 17 14.4 18.4 21.6 12 18 5.6 21.6 7 14.4 1.8 9.4 9 8.6Z"/>
      </svg>`;
    }
    nameWrap.append(heading);
    const controls = document.createElement('div');
    controls.className = 'account-team-controls';
    const badge = document.createElement('span');
    badge.className = 'account-team-badge';
    badge.textContent = roleLabel;
    controls.append(badge);
    header.append(nameWrap, controls);
    const meta = document.createElement('p');
    meta.textContent = `${members.length} ${members.length === 1 ? 'member' : 'members'}`;
    card.append(header, meta);
    teamListEl.replaceChildren(card);
  }

  if (chatsEl) {
    const myChats = getStoredArray('evangelism_logs').filter(log => (
      log.authorId === currentUser.authUserId
      || (Array.isArray(log.evangelists) && (
        log.evangelists.includes(currentUser.authUserId) || log.evangelists.includes(currentUser.name)
      ))
    ));
    const summary = chatsEl.querySelector('summary');
    if (summary) summary.textContent = `Chats (${myChats.length})`;
    let list = chatsEl.querySelector('.account-chats-list');
    if (!list) {
      list = document.createElement('div');
      list.className = 'account-chats-list';
      chatsEl.append(list);
    }
    if (myChats.length) {
      list.replaceChildren(...myChats.slice(0, 10).map(log => {
        const row = document.createElement('div');
        row.className = 'account-chat-row';
        const left = document.createElement('span');
        left.textContent = log.name || 'Unnamed chat';
        const right = document.createElement('span');
        right.textContent = [log.date, log.location].filter(Boolean).join(' · ');
        row.append(left, right);
        return row;
      }));
    } else {
      const empty = document.createElement('p');
      empty.className = 'empty-state';
      empty.textContent = 'No chats logged yet.';
      list.replaceChildren(empty);
    }
  }

  renderAccountReminderOffsets();
}

function getProfileBirthdayParts(profile = {}) {
  let month = Number(profile.birthMonth) || 0;
  let day = Number(profile.birthDay) || 0;
  if ((!month || !day) && /^\d{4}-\d{2}-\d{2}$/.test(profile.birthday || '')) {
    const [, legacyMonth, legacyDay] = profile.birthday.match(/^\d{4}-(\d{2})-(\d{2})$/);
    month ||= Number(legacyMonth);
    day ||= Number(legacyDay);
  }
  return { month, day };
}

function formatBirthdayLabel(month, day) {
  return new Intl.DateTimeFormat(undefined, { month: 'long', day: 'numeric' })
    .format(new Date(2000, Number(month) - 1, Number(day)));
}

const birthdayMonthSelect = document.getElementById('birthday-month');
const birthdayDaysGrid = document.getElementById('birthday-days');
const birthdayPicker = document.getElementById('birthday-picker');
for (let month = 1; month <= 12; month += 1) {
  birthdayMonthSelect?.add(new Option(
    new Intl.DateTimeFormat(undefined, { month: 'long' }).format(new Date(2000, month - 1, 1)),
    String(month)
  ));
}

function renderProfileBirthday() {
  const month = Number(document.getElementById('profile-birth-month')?.value);
  const day = Number(document.getElementById('profile-birth-day')?.value);
  const label = month && day ? formatBirthdayLabel(month, day) : '';
  const value = document.getElementById('birthday-value');
  if (value) {
    value.textContent = label || 'Optional';
    value.classList.toggle('field-placeholder', !label);
  }
}

function renderBirthdayDays() {
  if (!birthdayMonthSelect || !birthdayDaysGrid) return;
  const month = Number(birthdayMonthSelect.value);
  const selectedMonth = Number(document.getElementById('profile-birth-month')?.value);
  const selectedDay = Number(document.getElementById('profile-birth-day')?.value);
  birthdayDaysGrid.replaceChildren();
  for (let day = 1; day <= new Date(2000, month, 0).getDate(); day += 1) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'calendar-day birthday-day';
    button.textContent = String(day);
    button.setAttribute('aria-label', formatBirthdayLabel(month, day));
    button.setAttribute('aria-pressed', String(selectedMonth === month && selectedDay === day));
    button.addEventListener('click', () => {
      document.getElementById('profile-birth-month').value = String(month);
      document.getElementById('profile-birth-day').value = String(day);
      renderProfileBirthday();
      birthdayPicker.close();
    });
    birthdayDaysGrid.append(button);
  }
}

document.getElementById('edit-birthday')?.addEventListener('click', () => {
  const month = Number(document.getElementById('profile-birth-month').value);
  birthdayMonthSelect.value = String(month || new Date().getMonth() + 1);
  renderBirthdayDays();
  birthdayPicker.showModal();
});
birthdayMonthSelect?.addEventListener('change', renderBirthdayDays);
document.getElementById('clear-birthday')?.addEventListener('click', () => {
  document.getElementById('profile-birth-month').value = '';
  document.getElementById('profile-birth-day').value = '';
  renderProfileBirthday();
  birthdayPicker.close();
});
document.getElementById('cancel-birthday')?.addEventListener('click', () => birthdayPicker.close());

function openProfileEditor() {
  if (!currentUser) return;
  const dialog = document.getElementById('profile-editor');
  const profile = currentUser.profile || {};
  const fallbackParts = String(currentUser.name || '').trim().split(/\s+/);
  document.getElementById('profile-first-name').value = profile.firstName || fallbackParts.shift() || '';
  document.getElementById('profile-last-name').value = profile.lastName || fallbackParts.join(' ');
  document.getElementById('profile-email').value = currentUser.email || '';
  document.getElementById('profile-city').value = profile.city || '';
  const churchField = document.getElementById('profile-church');
  churchField.value = profile.church || '';
  churchField.removeAttribute('aria-invalid');
  churchField.removeAttribute('aria-describedby');
  const { month, day } = getProfileBirthdayParts(profile);
  document.getElementById('profile-birth-month').value = month ? String(month) : '';
  document.getElementById('profile-birth-day').value = day ? String(day) : '';
  renderProfileBirthday();
  pendingProfilePhoto = profile.photo || '';
  document.getElementById('profile-form-status').textContent = '';
  document.getElementById('profile-photo-file').value = '';
  const preview = document.getElementById('profile-photo-preview');
  const previewImage = document.getElementById('profile-photo-image');
  preview.hidden = !profile.photo;
  if (profile.photo) previewImage.src = profile.photo;
  dialog?.showModal();
}

async function createProfilePhotoDataUrl(file) {
  if (!file || !file.type.startsWith('image/')) throw new Error('Choose an image file.');
  if (file.size > 10 * 1024 * 1024) throw new Error('Choose an image smaller than 10 MB.');
  const image = new Image();
  const source = await new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    image.onload = () => { URL.revokeObjectURL(url); resolve(image); };
    image.onerror = () => { URL.revokeObjectURL(url); reject(new Error('This image could not be opened.')); };
    image.src = url;
  });
  const scale = Math.min(1, 320 / Math.max(source.naturalWidth, source.naturalHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(source.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(source.naturalHeight * scale));
  canvas.getContext('2d').drawImage(source, 0, 0, canvas.width, canvas.height);
  const dataUrl = canvas.toDataURL('image/webp', .78);
  if (dataUrl.length > 300_000) throw new Error('Choose a smaller photo.');
  return dataUrl;
}

let pendingProfilePhoto = '';
document.getElementById('cancel-profile')?.addEventListener('click', () => {
  document.getElementById('profile-editor')?.close();
});
document.getElementById('choose-profile-photo')?.addEventListener('click', () => {
  document.getElementById('profile-photo-file')?.click();
});
document.getElementById('profile-photo-file')?.addEventListener('change', async event => {
  const file = event.target.files?.[0];
  if (!file) return;
  const status = document.getElementById('profile-form-status');
  try {
    const photo = await createProfilePhotoDataUrl(file);
    pendingProfilePhoto = photo;
    document.getElementById('profile-photo-image').src = photo;
    document.getElementById('profile-photo-preview').hidden = false;
    status.textContent = 'Photo ready. Save your profile to keep it.';
  } catch (error) {
    status.textContent = error.message;
  }
});
document.getElementById('profile-photo-preview')?.addEventListener('click', () => {
  if (!pendingProfilePhoto) return;
  document.getElementById('profile-photo-large').src = pendingProfilePhoto;
  document.getElementById('profile-photo-viewer')?.showModal();
});
document.getElementById('remove-profile-photo')?.addEventListener('click', () => {
  pendingProfilePhoto = '';
  document.getElementById('profile-photo-preview').hidden = true;
  document.getElementById('profile-photo-file').value = '';
  document.getElementById('profile-photo-viewer')?.close();
  document.getElementById('choose-profile-photo')?.focus();
  document.getElementById('profile-form-status').textContent = 'Photo removed. Save your profile to keep the change.';
});
document.getElementById('profile-church').addEventListener('input', event => {
  if (!event.target.hasAttribute('aria-invalid')) return;
  event.target.removeAttribute('aria-invalid');
  event.target.removeAttribute('aria-describedby');
  document.getElementById('profile-form-status').textContent = '';
});
document.getElementById('profile-form')?.addEventListener('submit', async event => {
  event.preventDefault();
  if (!currentUser) return;
  const status = document.getElementById('profile-form-status');
  const saveButton = document.getElementById('save-profile');
  if (saveButton.disabled) return;
  const firstName = document.getElementById('profile-first-name').value.trim();
  const lastName = document.getElementById('profile-last-name').value.trim();
  if (!/^[A-Za-z]+$/.test(firstName) || (lastName && !/^[A-Za-z]+$/.test(lastName))) {
    status.textContent = 'Use letters only for first and last name.';
    return;
  }
  const churchField = document.getElementById('profile-church');
  const church = churchField.value.trim();
  const profile = {
    ...(currentUser.profile || {}),
    firstName,
    lastName,
    city: document.getElementById('profile-city').value.trim(),
    church: church.replace(/[^\p{L}\p{M}\p{N} .·]/gu, '').trim(),
    birthMonth: document.getElementById('profile-birth-month').value,
    birthDay: document.getElementById('profile-birth-day').value,
    ...(pendingProfilePhoto ? { photo: pendingProfilePhoto } : {})
  };
  delete profile.username;
  delete profile.displayName;
  delete profile.birthday;
  if (!pendingProfilePhoto) delete profile.photo;
  const fullName = [firstName, lastName].filter(Boolean).join(' ');
  saveButton.disabled = true;
  try {
    if (containsBlockedText(church) || containsBlockedText(profile.church)) {
      status.textContent = 'Church: Remove the blocked word or phrase.';
      churchField.setAttribute('aria-invalid', 'true');
      churchField.setAttribute('aria-describedby', status.id);
      churchField.focus();
      return;
    }
    status.textContent = 'Saving profile…';
    const supabase = window.getSupabaseClient ? window.getSupabaseClient() : null;
    if (supabase && currentUser.authUserId) {
      const { error } = await supabase.from('users')
        .update({ full_name: fullName, profile })
        .eq('auth_user_id', currentUser.authUserId);
      if (error) throw error;
    } else {
      localStorage.setItem(`evangelism_profile_${currentUser.authUserId || currentUser.email || 'local'}`, JSON.stringify(profile));
    }
    currentUser.name = fullName;
    currentUser.profile = profile;
    renderAccountTab();
    status.textContent = 'Profile saved.';
    document.getElementById('profile-editor').close();
  } catch (error) {
    console.warn('Unable to save profile:', error);
    status.textContent = 'Profile could not be saved. Check the profile migration and try again.';
  } finally {
    saveButton.disabled = false;
  }
});

(function initAccountTabControls() {
  const helpBtn = document.getElementById('notification-help-button');
  if (helpBtn) {
    const closeHelp = () => helpBtn.setAttribute('aria-expanded', 'false');
    helpBtn.addEventListener('click', () => {
      const expanded = helpBtn.getAttribute('aria-expanded') === 'true';
      helpBtn.setAttribute('aria-expanded', String(!expanded));
    });
    helpBtn.addEventListener('keydown', event => {
      if (event.key === 'Escape') closeHelp();
    });
    document.addEventListener('click', event => {
      if (!helpBtn.parentElement.contains(event.target)) closeHelp();
    });
  }

  const badgeToggle = document.getElementById('upcoming-event-badge-setting');
  if (badgeToggle) {
    const saved = localStorage.getItem('evangelism_upcoming_event_badge');
    if (saved !== null) badgeToggle.checked = saved === 'true';
    badgeToggle.addEventListener('change', () => {
      localStorage.setItem('evangelism_upcoming_event_badge', String(badgeToggle.checked));
      refreshEventCardUrgency();
    });
  }

  document.getElementById('edit-profile')?.addEventListener('click', openProfileEditor);

  const openFeedbackHandler = () => {
    const feedbackDetails = document.getElementById('account-feedback');
    if (feedbackDetails) feedbackDetails.open = true;
    const status = document.getElementById('feedback-inbox-status');
    if (status) status.textContent = 'Feedback inbox is ready.';
  };
  document.getElementById('open-feedback')?.addEventListener('click', openFeedbackHandler);
  document.getElementById('open-account-feedback-inbox')?.addEventListener('click', openFeedbackHandler);

  const personalGoalDialog = document.getElementById('personal-goal-dialog');
  document.getElementById('create-goal')?.addEventListener('click', () => {
    const savedGoal = JSON.parse(localStorage.getItem(`tracking-personal-goal-${currentUser?.authUserId || currentUser?.email || 'local'}`) || 'null');
    document.getElementById('personal-goal-target').value = savedGoal?.target || '';
    document.getElementById('personal-goal-status').textContent = '';
    personalGoalDialog?.showModal();
  });
  document.getElementById('cancel-personal-goal')?.addEventListener('click', () => personalGoalDialog?.close());

})();

const appearances = [
  { theme: 'light', name: 'Light', icon: '#sun-icon' },
  { theme: 'dark', name: 'Dark', icon: '#moon-icon' },
  { theme: 'charcoal', name: 'Charcoal Dark', icon: '#charcoal-dark-icon' },
  { theme: 'classic', name: 'Classic Dark', icon: '#classic-dark-icon' }
];
const appearanceButtons = document.querySelectorAll('[data-cycle-appearance]');
const appearanceStorageKey = 'evangelism_theme';
let appearanceIndex = 0;

function renderAppearance() {
  const { theme, name, icon } = appearances[appearanceIndex];
  const next = appearances[(appearanceIndex + 1) % appearances.length];
  const root = document.documentElement;
  root.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', getComputedStyle(root).getPropertyValue('--wash').trim());
  const description = `${name} theme. Switch to ${next.name}.`;
  for (const button of appearanceButtons) {
    button.querySelector('use').setAttribute('href', icon);
    button.setAttribute('aria-label', description);
    button.title = description;
  }
}

function restoreAppearance(accountId) {
  const accountKey = accountId ? `${appearanceStorageKey}:${accountId}` : '';
  const saved = (accountKey && localStorage.getItem(accountKey)) || localStorage.getItem(appearanceStorageKey);
  const theme = saved === 'prototype' ? 'dark' : saved;
  appearanceIndex = Math.max(0, appearances.findIndex(appearance => appearance.theme === theme));
  renderAppearance();
  if (accountKey) localStorage.setItem(accountKey, appearances[appearanceIndex].theme);
  localStorage.setItem(appearanceStorageKey, appearances[appearanceIndex].theme);
}

function cycleAppearance() {
  appearanceIndex = (appearanceIndex + 1) % appearances.length;
  renderAppearance();
  const { theme } = appearances[appearanceIndex];
  localStorage.setItem(appearanceStorageKey, theme);
  if (currentUser?.authUserId) localStorage.setItem(`${appearanceStorageKey}:${currentUser.authUserId}`, theme);
}

restoreAppearance();
for (const button of appearanceButtons) button.addEventListener('click', cycleAppearance);

function updateChatProgressTrigger(prefix = '') {
  const progress = document.getElementById(prefix + 'chat-progress').value;
  const selectedChoice = chatProgressOptions.find(choice => (
    choice.dataset.chatProgressChoice === progress
  ));
  if (!selectedChoice) return;

  const icon = selectedChoice.querySelector('.chat-progress-option-icon').textContent;
  const label = selectedChoice.querySelector('.chat-progress-option-label').textContent;
  document.getElementById(prefix + 'chat-progress-trigger-label').textContent = `${progress} ${icon} ${label}`;
  document.getElementById(prefix + 'chat-progress-trigger').setAttribute('aria-label', `Conversation progress: ${label}. Change progress`);
}

function formatChatTime(value) {
  const [hours, minutes] = String(value || '').split(':').map(Number);
  if (!Number.isInteger(hours) || !Number.isInteger(minutes)) return '';
  return new Date(2000, 0, 1, hours, minutes).toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit'
  });
}

function renderChatDateTime(prefix = '') {
  const date = document.getElementById(prefix + 'chat-date').value;
  const time = document.getElementById(prefix + 'chat-time').value;
  const dateLabel = date
    ? new Date(`${date}T12:00:00`).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })
    : 'Choose date';
  const timeLabel = formatChatTime(time) || 'Choose time';
  document.getElementById(prefix + 'chat-date-value').textContent = dateLabel;
  document.getElementById(prefix + 'chat-time-value').textContent = timeLabel;
  document.getElementById(prefix + 'chat-date-time-trigger').setAttribute('aria-label', `Chat date and time: ${dateLabel}, ${timeLabel}. Edit date and time`);
}

function renderChatDuration(prefix = '') {
  const duration = document.getElementById(prefix + 'chat-duration');
  const label = duration.selectedOptions[0]?.textContent || 'Not recorded';
  document.getElementById(prefix + 'chat-duration-label').textContent = label;
  document.getElementById(prefix + 'chat-duration-trigger').setAttribute('aria-label', `Chat length: ${label}. Show next length`);
}

const newChatName = document.getElementById('person-name');
newChatName.addEventListener('invalid', () => newChatName.setAttribute('aria-invalid', 'true'));
newChatName.addEventListener('input', () => newChatName.removeAttribute('aria-invalid'));

let newChatVersion = 0;
function resetNewChat() {
  newChatVersion++;
  newChatForm.reset();
  closeChatLocationSuggestions(newChatLocationInput);
  showChurchSuggestions(false);
  voiceMemoTranscript.value = '';
  renderChatDateTime();
  clearTimeout(chatLocationExpiration);
  newChatName.removeAttribute('aria-invalid');
  chatLocationEdited = false;
  updateChatProgressTrigger();
  renderChatDuration();
  document.getElementById('heard-gospel-count').value = 1;
  document.getElementById('professed-count').value = 1;
  document.getElementById('chat-photo-delete').value = 'false';
  document.getElementById('additional-evangelists').value = '';
  toggleAdditionalEvangelists(false, false);
  document.getElementById('clear-chat-photo').style.display = 'none';
  syncLogCounters(false);
  const witnessPicker = document.getElementById('chat-entry-participants');
  const witnessToggle = document.getElementById('toggle-evangelists');
  if (witnessPicker && witnessToggle) {
    witnessPicker.hidden = true;
    witnessToggle.setAttribute('aria-expanded', 'false');
    witnessToggle.setAttribute('aria-label', 'Add witnesses');
    witnessToggle.title = 'Add witnesses';
  }
}

window.addEventListener('pageshow', event => {
  if (event.persisted && document.getElementById('tab-tracker').classList.contains('active')) {
    voiceMemo.close();
    chatProgressPicker.close();
    chatDateTimePicker.close();
    switchTab('tab-home');
  }
});

// Commit to a fresh draft only after a choice, so dismissing Add a Chat is safe.
function startNewChat() {
  resetNewChat();
  renderEvangelistCheckboxes();
  void refreshChatDateDefault().then(autofillChatLocation);
}

function openChatProgressPicker(mode = 'new') {
  if (chatProgressPicker.open) return;
  chatProgressMode = mode;
  document.getElementById('voice-from-progress').hidden = mode === 'edit';
  const current = mode === 'edit' ? document.getElementById('edit-chat-progress').value : chatProgressSelect.value;
  chatProgressOptions.forEach(choice => {
    const selected = mode !== 'new' && choice.dataset.chatProgressChoice === current;
    choice.setAttribute('aria-pressed', String(Boolean(selected)));
  });
  chatProgressPicker.showModal();
}

async function refreshChatDateDefault(force = false) {
  const dateInput = document.getElementById('chat-date');
  const timeInput = document.getElementById('chat-time');
  if (!dateInput || !timeInput) return;

  const version = newChatVersion;
  const timezone = await getEffectiveGroupTimezone();
  if (version !== newChatVersion) return;
  chatDateDefaultTimezone = timezone;
  const now = new Date();
  const parts = getTimezoneDateParts(now, timezone);
  const today = `${parts.year}-${parts.month}-${parts.day}`;
  const roundedMinutes = Math.floor(Number(parts.minute) / 15) * 15;
  const currentTime = `${parts.hour}:${String(roundedMinutes).padStart(2, '0')}`;
  if (force || !dateInput.value || dateInput.value === chatDateDefault) {
    dateInput.value = today;
    chatDateDefault = today;
  }
  if (force || !timeInput.value || timeInput.value === chatTimeDefault) {
    timeInput.value = currentTime;
    chatTimeDefault = currentTime;
  }
  renderChatDateTime();
}

const newChatLocationInput = document.getElementById('chat-location');
let chatLocationEdited = false;
let chatLocationExpiration;
const chatLocationRecallWindow = 2 * 60 * 60 * 1000;
const chatPointerCanHover = window.matchMedia('(hover: hover) and (pointer: fine)');

function dismissedSuggestionKey(kind) {
  return `gowitness-dismissed-suggestions:${currentUser?.authUserId}:${kind}`;
}

function dismissedSuggestions(kind) {
  return new Set(getStoredArray(dismissedSuggestionKey(kind)));
}

function dismissSuggestion(kind, value) {
  if (!currentUser?.authUserId) return;
  const dismissed = dismissedSuggestions(kind);
  dismissed.add(normalizeChatParticipant(value));
  localStorage.setItem(dismissedSuggestionKey(kind), JSON.stringify([...dismissed]));
}

function suggestionRow(value, onChoose, onDismiss, inGrid = false) {
  const row = document.createElement('div');
  row.className = 'suggestion-row';
  if (inGrid) row.setAttribute('role', 'row');
  const choice = document.createElement('button');
  choice.type = 'button';
  choice.className = 'suggestion-choice';
  choice.textContent = value;
  choice.addEventListener('click', () => onChoose(value));
  const dismiss = document.createElement('button');
  dismiss.type = 'button';
  dismiss.className = 'suggestion-dismiss';
  dismiss.textContent = '×';
  dismiss.setAttribute('aria-label', `Dismiss suggestion: ${value}`);
  dismiss.title = 'Dismiss suggestion';
  dismiss.addEventListener('click', () => onDismiss(value));
  for (const button of [choice, dismiss]) {
    if (inGrid) {
      const cell = document.createElement('div');
      cell.setAttribute('role', 'gridcell');
      cell.append(button);
      row.append(cell);
    } else row.append(button);
  }
  return row;
}

function showChurchSuggestions(show, prefix = '') {
  document.getElementById(prefix + 'chat-church-options').hidden = !show;
  document.getElementById(prefix + 'chat-church-heading').setAttribute('aria-expanded', String(show));
}

for (const prefix of ['', 'edit-']) {
  const field = document.getElementById(prefix + 'chat-church');
  const heading = document.getElementById(prefix + 'chat-church-heading');
  const options = document.getElementById(prefix + 'chat-church-options');
  const row = options.parentElement;
  const choices = [...options.querySelectorAll('button')].map(button => button.textContent);
  const choose = value => {
    field.value = value;
    field.dispatchEvent(new Event('input', { bubbles: true }));
    field.focus({ preventScroll: true });
    showOptions(false);
  };
  const dismiss = value => {
    dismissSuggestion('church', value);
    showOptions(true);
    (options.querySelector('.suggestion-choice') || field).focus({ preventScroll: true });
  };
  const showOptions = show => {
    if (show) {
      const excluded = dismissedSuggestions('church');
      options.replaceChildren(...choices.filter(value => !excluded.has(normalizeChatParticipant(value)))
        .map(value => suggestionRow(value, choose, dismiss)));
    }
    showChurchSuggestions(show && options.childElementCount > 0, prefix);
  };
  heading.addEventListener('click', () => showOptions(options.hidden));
  for (const type of ['focus', 'click']) {
    field.addEventListener(type, () => {
      if (chatPointerCanHover.matches || field.value) showOptions(true);
    });
  }
  row.addEventListener('focusout', event => {
    if (event.relatedTarget && !row.contains(event.relatedTarget)) showOptions(false);
  });
  row.addEventListener('keydown', event => {
    if (event.key === 'ArrowDown' && [heading, field].includes(event.target)) {
      event.preventDefault();
      showOptions(true);
      options.querySelector('button')?.focus();
    } else if (event.key === 'Escape' && !options.hidden) {
      event.preventDefault();
      showOptions(false);
      if (options.contains(event.target)) (field.value ? field : heading).focus();
    }
  });
  document.addEventListener('click', event => {
    if (!event.composedPath().includes(row)) showOptions(false);
  });
}

function recentChatLocations(logs, group, user, timezone, { now = Date.now(), includeEmpty = false } = {}) {
  if (!group) return [];
  const userKeys = user && new Set([user.authUserId, user.name, user.fullName].filter(Boolean).map(normalizeChatParticipant));
  return logs.flatMap(log => {
    const location = log.location?.trim() || '';
    if ((!includeEmpty && !location) || log.groupName !== group) return [];
    const people = [log.authorId || log.authorName, ...(log.evangelists || [])];
    if (userKeys && !people.some(person => userKeys.has(normalizeChatParticipant(person)))) return [];
    const created = Date.parse(log.createdAt);
    // A backdated entry with no recorded time has no reliable time for autofill.
    const sameDayAsEntry = Number.isFinite(created)
      && (!log.date || log.date === formatDateForTimezone(new Date(created), timezone));
    const hasLogTime = /^\d{4}-\d{2}-\d{2}$/.test(log.date || '')
      && /^\d{2}:\d{2}/.test(log.chatTime || '');
    const recorded = hasLogTime
      ? Date.parse(localDateTimeToUTC(log.date + 'T' + log.chatTime, timezone))
      : sameDayAsEntry ? created : Number.NaN;
    if (recorded > now) return [];
    return [{ location, recorded, order: Number.isFinite(recorded) ? recorded : Date.parse(log.date + 'T00:00Z') || 0 }];
  }).sort((first, second) => second.order - first.order);
}

function chatLocationEvents(events, { group, userId, timezone }) {
  if (!group || !userId) return [];
  return events.flatMap(event => {
    const title = event.title?.trim();
    if (event.groupName !== group || event.previewOnly || eventIsCanceled(event)
      || event.rsvps?.[userId] !== 'going' || !title) return [];
    const eventTimezone = event.timezone || timezone;
    const { start, end } = getEventTimeBounds(event, eventTimezone);
    if (!Number.isFinite(end)) return [];
    const firstDay = formatDateForTimezone(new Date(start), eventTimezone);
    const dayStart = Date.parse(localDateTimeToUTC(firstDay + 'T00:00', eventTimezone));
    return [{ title, start, end, firstDay, dayStart, location: event.location, address: event.address }];
  });
}

// Programmatic changes need a resize without triggering typing or suggestions.
function setChatText(field, value) {
  field.value = value.replace(/\r\n?|\n/g, ' ');
  field.dispatchEvent(new Event('autosize', { bubbles: true }));
}

function autofillChatLocation() {
  clearTimeout(chatLocationExpiration);
  if (chatLocationEdited || !currentUser) return;
  const group = getEffectiveGroupName();
  const timezone = chatDateDefaultTimezone || getBrowserTimezone();
  const now = Date.now();
  const date = document.getElementById('chat-date').value;
  const time = document.getElementById('chat-time').value || '00:00';
  const chatTime = date ? Date.parse(localDateTimeToUTC(date + 'T' + time, timezone)) : NaN;
  const events = chatLocationEvents(getStoredArray(eventCacheKey()), {
    group, timezone, userId: currentUser.authUserId
  });
  const distance = event => event.firstDay === date ? Math.abs(event.start - chatTime) : Infinity;
  const outing = events.filter(event => event.dayStart <= chatTime && Math.max(now, chatTime) < event.end)
    .sort((first, second) => distance(first) - distance(second) || first.start - second.start)[0];
  if (outing) {
    setChatText(newChatLocationInput, outing.title);
    chatLocationExpiration = setTimeout(autofillChatLocation, Math.min(outing.end - now, 2147483647));
    return;
  }
  const previous = recentChatLocations(getStoredArray('evangelism_logs'), group, currentUser, timezone, { now, includeEmpty: true })[0];
  const expiresAt = previous?.recorded + chatLocationRecallWindow;
  const previousLocation = normalizeChatParticipant(previous?.location);
  // A recent chat from an ended outing must not reintroduce its location.
  const endedOuting = events.some(event => event.end <= now && event.dayStart <= previous?.recorded
    && previous.recorded < event.end && normalizeChatParticipant(event.title) === previousLocation);
  const usable = previous?.location && expiresAt > now
    && !endedOuting && !dismissedSuggestions('location').has(previousLocation);
  const nextLocation = usable ? previous.location : '';
  if (newChatLocationInput.value !== nextLocation) setChatText(newChatLocationInput, nextLocation);
  if (usable) chatLocationExpiration = setTimeout(autofillChatLocation, expiresAt - now);
}

function closeChatLocationSuggestions(input) {
  const list = document.getElementById(input.dataset.suggestions);
  if (!list) return;

  list.hidden = true;
  list.classList.remove('is-open');
  input.setAttribute('aria-expanded', 'false');
  input.removeAttribute('aria-activedescendant');
  input.dataset.activeIndex = '-1';
}

function showChatLocationSuggestions(input, search = '') {
  const list = document.getElementById(input.dataset.suggestions);
  if (!list || !currentUser) return;

  const logs = getStoredArray('evangelism_logs');
  const group = getEffectiveGroupName();
  const timezone = chatDateDefaultTimezone || getBrowserTimezone();
  const query = normalizeChatParticipant(search);
  list.dataset.search = query;
  const excluded = dismissedSuggestions('location');
  const seen = new Set();
  const matches = [];
  const user = input === newChatLocationInput ? currentUser : null;
  for (const { location } of recentChatLocations(logs, group, user, timezone)) {
    const key = normalizeChatParticipant(location);
    if (!key.includes(query) || seen.has(key) || excluded.has(key)) continue;
    seen.add(key);
    matches.push(location);
    if (matches.length === 5) break;
  }
  const options = matches.map((location, index) => {
    const row = suggestionRow(location, value => chooseChatLocation(input, value), value => {
      dismissChatLocation(input, value, query);
    }, true);
    row.firstElementChild.id = `${list.id}-option-${index}`;
    row.firstElementChild.setAttribute('aria-selected', 'false');
    const choice = row.querySelector('.suggestion-choice');
    choice.classList.add('location-suggestion');
    choice.tabIndex = -1;
    return row;
  });
  list.replaceChildren(...options);
  if (!options.length) {
    closeChatLocationSuggestions(input);
    return;
  }
  list.hidden = false;
  input.setAttribute('aria-expanded', 'true');
  input.removeAttribute('aria-activedescendant');
  input.dataset.activeIndex = '-1';
}

function chooseChatLocation(input, value) {
  setChatText(input, value);
  if (input === newChatLocationInput) chatLocationEdited = true;
  input.focus({ preventScroll: true });
  closeChatLocationSuggestions(input);
}

function dismissChatLocation(input, value, search) {
  dismissSuggestion('location', value);
  if (input === newChatLocationInput) autofillChatLocation();
  input.focus({ preventScroll: true });
  showChatLocationSuggestions(input, search);
}

document.addEventListener('input', event => {
  const input = event.target.closest('.chat-location-input');
  if (!input) return;
  if (input === newChatLocationInput) chatLocationEdited = true;
  showChatLocationSuggestions(input, input.value);
});

document.addEventListener('focusin', event => {
  const input = event.target.closest('.chat-location-input');
  if (!input) return;
  if (input === newChatLocationInput && input.value) input.select();
  showChatLocationSuggestions(input);
});

// Only the new-chat form uses Enter for navigation. Save stays explicit.
const chatEntryFields = ['person-name', 'chat-location', 'chat-notes', 'chat-church']
  .map(id => document.getElementById(id));
chatEntryFields.forEach((field, index) => {
  const next = chatEntryFields[index + 1];
  field.enterKeyHint = next ? 'next' : 'done';
  function advance(event) {
    if (event.isComposing || event.keyCode === 229 || event.defaultPrevented) return;
    event.preventDefault();
    if (event.repeat) return;
    if (field === newChatLocationInput) {
      const list = document.getElementById(field.dataset.suggestions);
      const selected = list.querySelector('.location-suggestion.is-active');
      if (!list.hidden && selected) {
        chooseChatLocation(field, selected.textContent);
        return;
      }
      closeChatLocationSuggestions(field);
    }
    if (!next) {
      showChurchSuggestions(false);
      field.blur();
      return;
    }
    next.focus();
    if (next.value) next.select();
  }
  field.addEventListener('keydown', event => {
    if (event.key === 'Enter') advance(event);
  });
  // Some phone keyboards send an editing action without a physical key.
  field.addEventListener('beforeinput', event => {
    if (['insertLineBreak', 'insertParagraph'].includes(event.inputType)) advance(event);
  });
});

document.addEventListener('keydown', event => {
  const input = event.target.closest('.chat-location-input');
  if (!input || event.defaultPrevented || event.isComposing) return;

  const list = document.getElementById(input.dataset.suggestions);
  if (!list) return;
  if (event.key === 'Escape') {
    if (!list.hidden) {
      event.preventDefault();
      event.stopPropagation();
      closeChatLocationSuggestions(input);
    }
  } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    if (list.hidden) showChatLocationSuggestions(input);
    const options = Array.from(list.querySelectorAll('.location-suggestion'));
    if (!options.length) return;

    event.preventDefault();
    const previousIndex = Number(input.dataset.activeIndex || -1);
    const direction = event.key === 'ArrowDown' ? 1 : -1;
    const nextIndex = previousIndex < 0 ? (direction > 0 ? 0 : options.length - 1)
      : (previousIndex + direction + options.length) % options.length;
    input.dataset.activeIndex = String(nextIndex);
    options.forEach((option, index) => {
      const isActive = index === nextIndex;
      option.parentElement.setAttribute('aria-selected', String(isActive));
      option.classList.toggle('is-active', isActive);
    });
    input.setAttribute('aria-activedescendant', options[nextIndex].parentElement.id);
    options[nextIndex].scrollIntoView({ block: 'nearest' });
  } else if (['Enter', 'Delete'].includes(event.key) && !list.hidden) {
    const activeIndex = Number(input.dataset.activeIndex || -1);
    const option = list.children[activeIndex]?.querySelector('.location-suggestion');
    if (option) {
      event.preventDefault();
      if (event.key === 'Delete') dismissChatLocation(input, option.textContent, list.dataset.search);
      else chooseChatLocation(input, option.textContent);
    }
  }
});

document.addEventListener('pointerdown', event => {
  // Keep focus in Location until the tap clicks the choice or ×. On iOS,
  // losing focus can hide the list before the button receives its click.
  if (event.target.closest('.location-autocomplete .suggestion-row button')) event.preventDefault();
});

document.addEventListener('focusout', event => {
  const wrapper = event.target.closest('.location-autocomplete');
  if (wrapper && !wrapper.contains(event.relatedTarget)) {
    const input = wrapper.querySelector('.chat-location-input');
    if (input) closeChatLocationSuggestions(input);
  }
});

document.addEventListener('click', event => {
  if (event.target === newChatLocationInput) {
    if (newChatLocationInput.value) newChatLocationInput.select();
    showChatLocationSuggestions(newChatLocationInput);
  }
  const insideLocationField = event.composedPath().some(node => node instanceof Element && node.matches('.location-autocomplete'));
  if (!insideLocationField) {
    document.querySelectorAll('.chat-location-input').forEach(closeChatLocationSuggestions);
  }
});

document.getElementById('chat-date').addEventListener('change', () => autofillChatLocation());
document.getElementById('edit-chat-date').addEventListener('change', event => {
  const date = event.target.value;
  if (!date || document.getElementById('edit-chat-location').value.trim()) return;
  const matchingEvent = getStoredArray(eventCacheKey()).find(item => (
    item.groupName === getEffectiveGroupName() && !eventIsCanceled(item) && item.datetime
    && formatDateForTimezone(new Date(item.datetime), item.timezone || getBrowserTimezone()) === date
  ));
  if (matchingEvent?.title) setChatText(document.getElementById('edit-chat-location'), matchingEvent.title);
});
document.getElementById('show-additional-evangelists').addEventListener('click', () => {
  const input = document.getElementById('additional-evangelists');
  toggleAdditionalEvangelists(false, input.style.display === 'none');
});
document.getElementById('edit-show-additional-evangelists').addEventListener('click', () => {
  const input = document.getElementById('edit-additional-evangelists');
  toggleAdditionalEvangelists(true, input.style.display === 'none');
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden || !currentUser) return;
  renderHomeStreak();
  void weeklyGoals.refresh();
  void refreshChatDateDefault().then(autofillChatLocation);
  if (document.getElementById('tab-calendar').classList.contains('active')) {
    void syncPendingEventRsvps().then(() => renderCalendar());
  }
});

// --- EVANGELIST CHECKBOXES ---
function renderEvangelistCheckboxes(container = document.getElementById('evangelists-checkbox-group'), selected = []) {
  if (!ensureUserSession()) return;

  const addButtonId = container.id === 'edit-evangelists-checkbox-group'
    ? 'edit-show-additional-evangelists'
    : 'show-additional-evangelists';
  const addButton = document.getElementById(addButtonId);
  if (addButton && addButton.parentElement === container) container.removeChild(addButton);

  const team = getStoredArray('evangelism_team');
  const targetGroup = getEffectiveGroupName();
  const localMembers = team.filter(m => currentUser.role === 'super_admin'
    ? m.groupName === targetGroup
    : m.groupName === currentUser.groupName);

  container.innerHTML = '';
  localMembers.forEach(member => {
    const isCurrentUser = member.authUserId === currentUser.authUserId;
    const isChecked = selected.length > 0 || container.id === 'edit-evangelists-checkbox-group'
      ? selected.includes(member.authUserId || member.name) || selected.includes(member.name)
      : isCurrentUser;

    const label = document.createElement('label');
    label.className = `checkbox-chip ${isCurrentUser ? 'highlighted' : ''}`;
    label.innerHTML = `
      <input type="checkbox" value="${escapeHtml(member.authUserId || member.name)}" ${isChecked ? 'checked' : ''}>
      ${escapeHtml(member.name)} ${isCurrentUser ? '(You)' : ''}
    `;
    container.appendChild(label);
  });

  if (addButton) container.appendChild(addButton);
  const toggle = document.getElementById(container.id === 'edit-evangelists-checkbox-group' ? 'edit-toggle-evangelists' : 'toggle-evangelists');
  updateWitnessButton(container, toggle);
}

function updateWitnessButton(container, button) {
  const selected = [...container.querySelectorAll('input[type="checkbox"]:checked')]
    .filter(input => input.value !== currentUser?.authUserId).length;
  const label = selected ? `Add witnesses, ${selected} selected` : 'Add witnesses';
  button.setAttribute('aria-label', label);
  button.title = label;
}

// --- LOG CREATION & RENDER ---
document.addEventListener('input', (event) => {
  const input = event.target;
  if (!input.matches('.number-input-control input[type="number"]') || input.value === '') return;

  const min = Number(input.min || 1);
  if (Number(input.value) < min) input.value = String(min);
});

document.addEventListener('change', (event) => {
  const input = event.target;
  if (!input.matches('.number-input-control input[type="number"]')) return;

  const min = Number(input.min || 1);
  if (input.value === '' || Number(input.value) < min) input.value = String(min);
});

document.addEventListener('click', (event) => {
  const stepper = event.target.closest('.number-stepper');
  if (!stepper) return;

  const input = stepper.parentElement.querySelector('input[type="number"]');
  if (!input) return;

  const min = input.min === '' ? Number.NEGATIVE_INFINITY : Number(input.min);
  const max = input.max === '' ? Number.POSITIVE_INFINITY : Number(input.max);
  const currentValue = input.value === '' ? 0 : Number(input.value);
  const nextValue = currentValue + Number(stepper.dataset.numberStep) * Number(input.step || 1);
  input.value = String(Math.max(min, Math.min(max, nextValue)));
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
});

const localityDialog = document.getElementById('chat-locality-permission');
const skippedLocality = new Set();

async function allowChatLocality(authorId) {
  const key = 'gowitness-chat-locality-opt-in:' + authorId;
  if (skippedLocality.has(authorId) || localityDialog.open) return false;
  if (localStorage.getItem(key) === 'yes') return true;
  localityDialog.returnValue = '';
  const closed = new Promise(resolve => localityDialog.addEventListener('close', resolve, { once: true }));
  localityDialog.showModal();
  await closed;
  if (currentUser?.authUserId !== authorId) return false;
  if (localityDialog.returnValue !== 'continue') {
    skippedLocality.add(authorId);
    return false;
  }
  localStorage.setItem(key, 'yes');
  return true;
}

// Run separately from the chat insert. A permission prompt or slow directory
// download must never block Save + or attach a result to the next draft.
async function saveChatLocality(chat, client, timezone) {
  const { id: chatId, authorId } = chat;
  const active = () => currentUser?.authUserId === authorId && !deletedChatIds.has(chatId);
  try {
    if (!active() || !await allowChatLocality(authorId) || !active()) return;
    const { resolveChatLocality, matchingEventPosition } = await import('./chat-locality.mjs');
    const city = await resolveChatLocality(active, () => {
      if (!chat.date || !chat.chatTime || !chat.location) return;
      const at = Date.parse(localDateTimeToUTC(chat.date + 'T' + chat.chatTime, timezone));
      const going = chatLocationEvents(getStoredArray(eventCacheKey()), {
        group: chat.groupName, userId: authorId, timezone
      });
      return matchingEventPosition(going, chat.location, at);
    });
    if (!city || !active()) return;
    const record = { chat_id: chatId, source: city.source, geoname_id: city.id, city: city.name, region: city.region, country: city.country };
    if (client) {
      const { error } = await client.from('chat_localities').insert(record);
      if (error) console.warn('Chat saved without a city. Check the chat localities migration and connection.');
    } else {
      const logs = getStoredArray('evangelism_logs');
      const saved = logs.find(log => log.id === chatId && log.authorId === authorId);
      if (!saved) return;
      saved.locality = record;
      localStorage.setItem('evangelism_logs', JSON.stringify(logs));
    }
  } catch {
    // Permission denial, timeout, or an unavailable dataset leaves the chat unmapped.
  }
}

// Keep release reloads from interrupting chat uploads or a pending city lookup.
let pendingChatWork = 0;
newChatForm.addEventListener('submit', async e => {
  pendingChatWork++;
  try {
    await submitNewChat(e);
  } finally {
    pendingChatWork--;
  }
});

async function submitNewChat(e) {
  e.preventDefault();
  const blockedField = firstBlockedChatField(e.currentTarget);
  if (blockedField) {
    showBlockedChatNotice(blockedField);
    return;
  }
  const saveAndContinue = e.submitter?.value === 'another';

  const version = newChatVersion;
  await refreshChatDateDefault();
  if (version !== newChatVersion) return;

  const selectedEvangelists = Array.from(
    document.getElementById('evangelists-checkbox-group').querySelectorAll('input[type="checkbox"]:checked')
  ).map(cb => cb.value);
  const additionalEvangelists = getTypedEvangelistNames(document.getElementById('additional-evangelists').value);

  const targetGroup = getEffectiveGroupName();
  const heardGospelCount = Number(document.getElementById('heard-gospel-count').value || 1);
  const professedCount = Number(document.getElementById('professed-count').value || 1);
  const progress = Number(document.getElementById('chat-progress').value);

  const newLog = {
    id: String(Date.now()),
    createdAt: new Date().toISOString(),
    authorId: currentUser.authUserId,
    authorName: currentUser.name,
    groupName: targetGroup,
    name: document.getElementById('person-name').value,
    date: document.getElementById('chat-date').value,
    chatTime: document.getElementById('chat-time').value,
    chatDuration: document.getElementById('chat-duration').value,
    location: document.getElementById('chat-location').value,
    church: document.getElementById('chat-church').value.trim(),
    evangelists: resolveEvangelistIds([...selectedEvangelists, ...additionalEvangelists]),
    progress: progress,
    heardGospelCount: progress >= 4 && progress <= 7 ? heardGospelCount : 0,
    professedCount: progress === 7 ? professedCount : 0,
    photo: '',
    notes: document.getElementById('chat-notes').value
  };
  // Capture the form before the upload, which may finish after navigation.
  const photo = document.getElementById('chat-photo').files?.[0];
  if (photo && document.getElementById('chat-photo-delete').value !== 'true') {
    newLog.photo = await uploadPhotoToStorage(photo, 'chat_photos');
    if (currentUser?.authUserId !== newLog.authorId) return;
  }

  // Try to save to Supabase first
  const supabase = window.getSupabaseClient ? window.getSupabaseClient() : null;
  if (supabase) {
    try {
      const groupId = await getEffectiveGroupIdAsync();
      const { error: insertError } = await supabase
        .from('chat_logs')
        .insert([{
          id: newLog.id,
          group_id: groupId,
          author_id: newLog.authorId,
          person_name: newLog.name,
          log_date: newLog.date,
          chat_time: newLog.chatTime || null,
          chat_duration: newLog.chatDuration,
          evangelists: newLog.evangelists,
          progress: newLog.progress,
          heard_gospel_count: newLog.heardGospelCount,
          professed_count: newLog.professedCount,
          notes: newLog.notes,
          location: newLog.location,
          church: newLog.church,
          photo_url: newLog.photo,
          created_at: newLog.createdAt
        }]);

      if (insertError) {
        throw new Error(insertError.message);
      } else {
        console.log('Chat log saved to Supabase:', newLog.id);
      }
    } catch (err) {
      alert(`Unable to save the chat log: ${err.message}`);
      return;
    }
  }

  // Always save to localStorage as backup
  const logs = JSON.parse(localStorage.getItem('evangelism_logs') || '[]');
  logs.unshift(newLog);
  localStorage.setItem('evangelism_logs', JSON.stringify(logs));
  pendingChatWork++;
  void saveChatLocality(newLog, supabase, chatDateDefaultTimezone || getBrowserTimezone())
    .finally(() => pendingChatWork--);
  if (version !== newChatVersion) {
    await renderLogs();
    return;
  }
  resetNewChat();
  const nextVersion = newChatVersion;
  if (saveAndContinue) {
    renderEvangelistCheckboxes();
    await refreshChatDateDefault();
    autofillChatLocation();
  }
  await renderLogs();
  void renderTeamAchievements(getStoredArray('evangelism_logs'));
  await Promise.all([renderWitnessesToday(), renderWitnessesToday('yesterday')]);
  if (nextVersion !== newChatVersion) return;
  if (saveAndContinue) {
    switchTab('tab-tracker');
    document.getElementById('person-name').focus({ preventScroll: true });
  } else {
    switchTab('tab-home');
  }
}

for (const prefix of ['', 'edit-']) {
  const button = document.getElementById(prefix + 'toggle-evangelists');
  const roster = document.getElementById(prefix + 'chat-entry-participants');
  const checkboxes = document.getElementById(prefix + 'evangelists-checkbox-group');
  button.addEventListener('click', () => {
    roster.hidden = !roster.hidden;
    button.setAttribute('aria-expanded', String(!roster.hidden));
    if (!roster.hidden) checkboxes.querySelector('input[type="checkbox"]')?.focus({ preventScroll: true });
    else button.focus({ preventScroll: true });
  });
  checkboxes.addEventListener('change', event => {
    if (!event.target.matches('input[type="checkbox"]')) return;
    updateWitnessButton(checkboxes, button);
  });
}

document.getElementById('cancel-new-chat')?.addEventListener('click', () => {
  switchTab('tab-home');
});

let dashboardChatExtra = 0;
let dashboardChatSourceLogs = [];
function renderDashboardTodaysChats(logs) {
  const list = document.getElementById('dashboard-today-chat-list');
  const count = document.getElementById('dashboard-today-chat-count');
  const earlierList = document.getElementById('dashboard-earlier-chat-list');
  const moreButton = document.getElementById('dashboard-chat-more');
  if (!list || !count || !earlierList || !moreButton || !currentUser) return;
  dashboardChatSourceLogs = Array.isArray(logs) ? logs : [];

  const names = teamNamesById();
  const userIds = new Set([currentUser.authUserId].filter(Boolean).map(value => String(value).trim().toLowerCase()));
  const userNames = new Set([currentUser.name, currentUser.fullName]
    .filter(Boolean).map(value => String(value).trim().toLowerCase()));
  const todayKey = formatDateForTimezone(new Date(), getBrowserTimezone());
  const uniqueChats = new Map();

  (logs || []).forEach(log => {
    const dateKey = String(log.date || '').slice(0, 10);
    if (dateKey > todayKey || !isDashboardTeamVisible(log.groupName)) return;

    const submittedByUser = userIds.has(String(log.authorId || '').trim().toLowerCase())
      || userNames.has(String(log.authorName || '').trim().toLowerCase());
    const listedAsWitness = (log.evangelists || []).some(participant => {
      const value = String(participant || '').trim().toLowerCase();
      return userIds.has(value) || userNames.has((names.get(String(participant)) || String(participant || '')).trim().toLowerCase());
    });
    if (!submittedByUser && !listedAsWitness) return;

    const id = String(log.id || '');
    if (id && !uniqueChats.has(id)) uniqueChats.set(id, log);
  });

  const allChats = Array.from(uniqueChats.values()).sort(compareLogs);
  const todayChats = allChats.filter(log => String(log.date || '').slice(0, 10) === todayKey);
  const earlierChats = allChats.filter(log => String(log.date || '').slice(0, 10) < todayKey);
  count.textContent = `(${todayChats.length})`;
  list.replaceChildren();
  earlierList.replaceChildren();

  if (!todayChats.length) {
    const empty = document.createElement('p');
    empty.className = 'empty-state';
    empty.textContent = 'No chats logged today.';
    list.append(empty);
  }

  const createChatRow = log => {
    const row = document.createElement('article');
    row.className = 'dashboard-today-chat';

    const heading = document.createElement('h4');
    heading.className = 'dashboard-today-chat-name';
    row.append(heading);
    setChatTitle(heading, log);

    const details = [formatChatTime(log.chatTime), log.location, chatLengthLabels.get(log.chatDuration)]
      .filter(Boolean).join(' · ');
    if (details) {
      const meta = document.createElement('p');
      meta.className = 'dashboard-today-chat-meta';
      meta.textContent = details;
      row.append(meta);
    }

    const progress = document.createElement('p');
    progress.className = 'dashboard-today-chat-progress';
    progress.textContent = `${getProgressSymbol(log.progress)} ${getProgressLabel(log.progress)}`;
    row.append(progress);

    if (log.notes) {
      const notes = document.createElement('p');
      notes.className = 'dashboard-today-chat-notes';
      notes.textContent = log.notes;
      row.append(notes);
    }
    return row;
  };

  const visibleLimit = 6 + dashboardChatExtra;
  todayChats.slice(0, visibleLimit).forEach(log => list.append(createChatRow(log)));
  const earlierLimit = Math.max(0, visibleLimit - Math.max(todayChats.length, 6));
  earlierChats.slice(0, earlierLimit).forEach(log => earlierList.append(createChatRow(log)));

  const moreAvailable = Math.max(0, todayChats.length - 6) + earlierChats.length;
  moreButton.hidden = dashboardChatExtra > 0 || moreAvailable === 0;
}

document.getElementById('dashboard-chat-more')?.addEventListener('click', () => {
  if (dashboardChatExtra > 0) return;
  dashboardChatExtra = 6;
  renderDashboardTodaysChats(dashboardChatSourceLogs);
});

function renderDashboardRecentTotals(logs) {
  const personalList = document.getElementById('recent-chat-totals');
  const teamList = document.getElementById('home-team-totals');
  if (!personalList || !teamList || !currentUser) return;

  const todayKey = formatDateForTimezone(new Date(), getBrowserTimezone());
  const dateFromOffset = offset => {
    const date = new Date(`${todayKey}T12:00:00`);
    date.setDate(date.getDate() + offset);
    return formatDateForTimezone(date, getBrowserTimezone());
  };
  const windows = [14, 60].map(days => ({ days, firstDay: dateFromOffset(1 - days) }));
  const names = teamNamesById();
  const userIds = new Set([currentUser.authUserId].filter(Boolean).map(value => String(value).trim().toLowerCase()));
  const userNames = new Set([currentUser.name, currentUser.fullName, currentUser.email]
    .filter(Boolean).map(value => String(value).trim().toLowerCase()));
  const visibleLogs = (logs || []).filter(log => isDashboardTeamVisible(log.groupName));
  const keyFor = log => String(log.id || `${log.date}|${log.authorId}|${log.name}|${log.chatTime}`);
  const belongsToUser = log => userIds.has(String(log.authorId || '').trim().toLowerCase())
    || userNames.has(String(log.authorName || '').trim().toLowerCase())
    || (log.evangelists || []).some(participant => userIds.has(String(participant || '').trim().toLowerCase())
      || userNames.has((names.get(String(participant)) || String(participant || '')).trim().toLowerCase()));
  const durationMinutes = new Map([
    ['under-10m', 10], ['10-20m', 20], ['about-30m', 30], ['about-45m', 45],
    ['about-1h', 60], ['about-1-5h', 90], ['90m-plus', 90]
  ]);
  const timeLabel = chats => {
    if (!chats.length) return 'Time not recorded';
    const estimates = chats.map(chat => durationMinutes.get(chat.chatDuration));
    if (estimates.some(value => value === undefined)) return 'Time not recorded';
    const minutes = estimates.reduce((sum, value) => sum + value, 0);
    const hours = Math.floor(minutes / 60);
    const remainder = minutes % 60;
    return [hours ? `${hours} ${hours === 1 ? 'hour' : 'hours'}` : '', remainder ? `${remainder} min` : '']
      .filter(Boolean).join(' ');
  };
  const line = (subject, chats, days) => {
    const item = document.createElement('li');
    const count = chats.length;
    const countText = `${count} ${count === 1 ? 'chat' : 'chats'}`;
    const strong = document.createElement('strong');
    strong.textContent = countText;
    const time = document.createElement('span');
    time.className = 'activity-minutes';
    time.textContent = timeLabel(chats);
    item.append(`${subject} · `, strong, ` / ${days}d · `, time);
    return item;
  };
  const selectedLogs = (firstDay, predicate = () => true) => {
    const unique = new Map();
    visibleLogs.forEach(log => {
      const day = String(log.date || '').slice(0, 10);
      if (day < firstDay || day > todayKey || !predicate(log)) return;
      unique.set(keyFor(log), log);
    });
    return Array.from(unique.values());
  };

  personalList.replaceChildren(...windows.map(({ days, firstDay }) =>
    line('You', selectedLogs(firstDay, belongsToUser), days)));

  const teams = [...new Set((dashboardAvailableTeams.length
    ? dashboardAvailableTeams
    : loadLocalGroupsFromStorage().map(group => group.name))
    .filter(name => name && isDashboardTeamVisible(name)))];
  teamList.setAttribute('aria-label', 'Recent team chats');
  teamList.replaceChildren(...teams.flatMap(teamName => windows.map(({ days, firstDay }) =>
    line(teamName, selectedLogs(firstDay, log => log.groupName === teamName), days))));
}

const skipDayCreditIntervals = [7, 14, 30];

// Work with calendar-date keys. UTC day numbers keep DST out of the gaps.
function witnessingStreak(creditedDates, today, onCredit) {
  const dates = [...new Set(creditedDates)].filter(date => date && date <= today).sort();
  let streak = 0;
  let skipDays = 0;
  let daysTowardSkip = 0;
  let skipsEarned = 0;
  let lastCredit;

  function passMissedDays(nextDate) {
    if (!lastCredit) return;
    const missed = (Date.parse(nextDate) - Date.parse(lastCredit)) / 86400000 - 1;
    if (missed <= 0) return;
    if (missed > skipDays) {
      streak = 0;
      daysTowardSkip = 0;
    }
    skipDays = Math.max(0, skipDays - missed);
  }

  for (const date of dates) {
    passMissedDays(date);
    lastCredit = date;
    streak += 1;
    if (skipDays < 10) {
      daysTowardSkip += 1;
      if (daysTowardSkip === skipDayCreditIntervals[Math.min(skipsEarned, skipDayCreditIntervals.length - 1)]) {
        skipDays += 1;
        skipsEarned += 1;
        daysTowardSkip = 0;
      }
    }
    onCredit?.(date, streak);
  }
  // Today's chat can still be logged, so only spend for completed days.
  passMissedDays(today);
  return { streak, skipDays };
}

function witnessingDatesFor(logs, user) {
  return logs.filter(log => chatCreditsMember(log, user)).map(achievementDateKey);
}

let homeStreakHistory = null;
let homeStreakRequest = 0;
let homeStreakMidnight;

function updateHomeHistory(user, logs) {
  homeStreakHistory = { user, dates: witnessingDatesFor(logs, user) };
  document.getElementById('streak-loading').hidden = true;
  renderHomeStreak();
}

function renderHomeStreak() {
  clearTimeout(homeStreakMidnight);
  const banner = document.getElementById('streak-banner');
  const balance = document.getElementById('skip-day-balance');
  const hasHistory = currentUser && homeStreakHistory?.user === currentUser;
  balance.hidden = !hasHistory;
  if (!hasHistory) {
    banner.hidden = true;
    return;
  }
  const now = new Date();
  const today = formatDateForTimezone(now, getBrowserTimezone());
  const { streak, skipDays } = homeStreakHistory.cached || witnessingStreak(homeStreakHistory.dates, today);
  if (!homeStreakHistory.cached) {
    try {
      sessionStorage.setItem('gowitness-streak', JSON.stringify({ id: currentUser.authUserId, day: today, streak, skipDays }));
    } catch { /* The live result still works without storage. */ }
  }
  banner.hidden = streak === 0;
  document.getElementById('streak-value').textContent = `${streak} ${streak === 1 ? 'day' : 'days'}`;
  document.getElementById('skip-day-count').textContent = String(skipDays);
  document.getElementById('skip-day-label').textContent = skipDays === 1 ? ' skip day available' : ' skip days available';
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  homeStreakMidnight = setTimeout(renderHomeStreak, midnight - now);
}

async function renderLogs(useCachedLogs = false) {
  if (!ensureUserSession()) return;
  const user = currentUser;
  const streakRequest = useCachedLogs ? null : ++homeStreakRequest;

  const teamLogDisclosure = document.getElementById('team-log-disclosure');

  const renderVersion = ++logRenderVersion;
  const logList = document.getElementById('log-list');
  const loadMoreContainer = document.getElementById('log-load-more-container');
  logList.innerHTML = '<li class="empty-state">Loading team conversations...</li>';
  if (loadMoreContainer) loadMoreContainer.innerHTML = '';
  const logs = useCachedLogs
    ? getStoredArray('evangelism_logs')
    : await loadChatLogsFromSupabase();
  if (currentUser !== user) return;
  if (streakRequest === homeStreakRequest) {
    void weeklyGoals.refresh();
    updateHomeHistory(user, logs);
    if (document.querySelector('#team-achievements-list .home-loading-line')) {
      void renderTeamAchievements(logs);
    }
  }
  if (renderVersion === logRenderVersion) {
    autofillChatLocation();
    renderChatCalendar(logs);
    const locationField = document.activeElement;
    if (locationField?.matches('.chat-location-input[aria-expanded="true"]')) {
      showChatLocationSuggestions(locationField, locationField === newChatLocationInput && !chatLocationEdited ? '' : locationField.value);
    }
  }
  renderDashboardTodaysChats(logs);
  renderDashboardRecentTotals(logs);
  if (document.getElementById('tab-stats').classList.contains('active')) void renderTeamStats(logs);
  if (renderVersion !== logRenderVersion || !teamLogDisclosure.open
    || !document.getElementById('tab-chat-log').classList.contains('active')) return;

  logList.innerHTML = '';
  if (loadMoreContainer) loadMoreContainer.innerHTML = '';

  const targetGroup = getEffectiveGroupName();
  const currentKeys = new Set([currentUser.authUserId, currentUser.name, currentUser.fullName]
    .filter(Boolean).map(value => String(value).trim().toLowerCase()));
  const relevantLogs = logs.filter(log => {
    if (logScopeFilter === 'my-team') return log.groupName === targetGroup
      || log.groupName === currentUser.groupName;
    if (logScopeFilter === 'my-log') {
      const participants = [log.authorId, ...(log.evangelists || []), ...getEvangelistNames(log.evangelists || [])]
        .filter(Boolean).map(value => String(value).trim().toLowerCase());
      return participants.some(value => currentKeys.has(value));
    }
    return true;
  });

  updateLogFilterOptions(relevantLogs);


  const searchTerm = logViewState.search.trim().toLowerCase();
  const filteredLogs = relevantLogs
    .filter(log => {
      const searchableText = [
        log.name,
        log.notes,
        ...getEvangelistNames(log.evangelists),
        getProgressLabel(log.progress),
        log.location
      ].join(' ').toLowerCase();
      return !searchTerm || searchableText.includes(searchTerm);
    })
    .filter(log => logViewState.progress === 'all' || String(log.progress || 0) === logViewState.progress)
    .filter(log => logViewState.evangelist === 'all' || (log.evangelists || []).includes(logViewState.evangelist))
    .sort(compareLogs);

  if (filteredLogs.length === 0) {
    logList.innerHTML = relevantLogs.length === 0
      ? '<li class="empty-state">No conversations logged yet.</li>'
      : '<li class="empty-state">No conversations match the current search and filters.</li>';
    return;
  }

  const visibleLogs = filteredLogs.slice(0, logViewState.limit || 20);
  let reactions = [];
  let reactionsUnavailable = false;
  try {
    reactions = await loadChatReactions(visibleLogs.map(log => log.id));
  } catch (error) {
    console.warn('Unable to load chat reactions:', error);
    reactionsUnavailable = true;
  }
  if (renderVersion !== logRenderVersion || !teamLogDisclosure.open) return;

  visibleLogs.forEach(log => {
    const li = document.createElement('li');
    li.className = 'log-item';

    const tagsHtml = (log.evangelists || []).map(participant => {
      const name = getEvangelistName(participant);
      return `
      <span class="tag ${name === log.authorName ? 'logged-by' : ''}">${escapeHtml(name)}</span>
    `;
    }).join('');

    const photoUrl = typeof log.photo === 'string' ? log.photo.trim() : '';
    const hasPhoto = photoUrl && !['null', 'undefined'].includes(photoUrl.toLowerCase());
    const photoHtml = hasPhoto
      ? `<img src="${escapeHtml(photoUrl)}" alt="Conversation photo" class="log-photo" />`
      : '';

    const progressHtml = `
      <div class="log-progress">
        <span class="progress-symbol" aria-hidden="true">${getProgressSymbol(log.progress)}</span>
        <span class="progress-value">${escapeHtml(getProgressLabel(log.progress))}</span>
      </div>
    `;

    const teamHtml = logScopeFilter === 'all-teams' && log.groupName
      ? `<div class="log-item-team">Team: ${escapeHtml(log.groupName)}</div>`
      : '';
    const timeAndLength = [formatChatTime(log.chatTime), chatLengthLabels.get(log.chatDuration)]
      .filter(Boolean)
      .map(escapeHtml)
      .join(' · ');

    li.innerHTML = `
      <div class="log-item-header">
        <span class="log-item-title"></span>
        <span class="log-item-date">${escapeHtml(log.date)}</span>
      </div>
      ${teamHtml}
      <div class="evangelist-tags">${tagsHtml}</div>
      ${log.location ? `<div class="log-item-location">${escapeHtml(log.location)}</div>` : ''}
      ${timeAndLength ? `<div class="log-item-location chat-time-length">${timeAndLength}</div>` : ''}
      ${log.church ? `<div class="log-item-location"><strong>Church:</strong> ${escapeHtml(log.church)}</div>` : ''}
      ${progressHtml}
      ${photoHtml}
      <p class="log-item-notes">${escapeHtml(log.notes || 'No notes added.')}</p>
      ${renderChatReactionControls(log, reactions, reactionsUnavailable)}
    `;
    setChatTitle(li.querySelector('.log-item-title'), log);
    logList.appendChild(li);
  });

  if (loadMoreContainer && filteredLogs.length > visibleLogs.length) {
    loadMoreContainer.innerHTML = `
      <button type="button" id="btn-load-more-logs" class="btn-load-more">
        Load More Chats (${visibleLogs.length} of ${filteredLogs.length} shown)
      </button>
    `;
    document.getElementById('btn-load-more-logs').addEventListener('click', () => {
      logViewState.limit = (logViewState.limit || 20) + 20;
      renderLogs();
    });
  }
}

document.addEventListener('click', event => {
  if (!event.target.closest('.chat-reaction-picker-wrap')) {
    document.querySelectorAll('.chat-reaction-picker:not([hidden])').forEach(picker => {
      picker.hidden = true;
      const toggle = picker.parentElement.querySelector('.chat-react-toggle');
      if (toggle) toggle.setAttribute('aria-expanded', 'false');
    });
  }

  const pickerToggle = event.target.closest('.chat-react-toggle');
  if (pickerToggle) {
    const picker = pickerToggle.parentElement.querySelector('.chat-reaction-picker');
    picker.hidden = !picker.hidden;
    pickerToggle.setAttribute('aria-expanded', String(!picker.hidden));
    event.preventDefault();
    event.stopPropagation();
    return;
  }

  const button = event.target.closest('.chat-reaction-btn');
  if (!button) return;
  event.preventDefault();
  event.stopPropagation();
  if (button.dataset.holdTriggered === 'true') {
    delete button.dataset.holdTriggered;
    return;
  }
  toggleChatReaction(button.dataset.chatId, button.dataset.reaction, button);
});

document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  document.querySelectorAll('.chat-reaction-picker:not([hidden])').forEach(picker => {
    picker.hidden = true;
    const toggle = picker.parentElement.querySelector('.chat-react-toggle');
    if (toggle) {
      toggle.setAttribute('aria-expanded', 'false');
      toggle.focus();
    }
  });
});

const editChatStatus = document.getElementById('edit-chat-status');
const deleteEditedChat = document.getElementById('delete-edited-chat');
const deleteChatDialog = document.getElementById('delete-chat-dialog');
const deleteChatForm = document.getElementById('delete-chat-form');
const deleteChatStatus = document.getElementById('delete-chat-status');
let editingChat = null;
let deletingChat = null;
let pendingChatTitles = [];

function legacyChatActions(log, user, localOnly) {
  const isAuthor = String(log.authorId) === String(user.authUserId);
  const sameGroup = log.groupId && user.groupId ? log.groupId === user.groupId : log.groupName === user.groupName;
  const leadsGroup = sameGroup && ['owner', 'director', 'admin'].includes(user.role);
  const isSuperAdmin = user.role === 'super_admin';
  const isLocalWitness = localOnly && log.evangelists?.some(id => String(id) === String(user.authUserId));
  return {
    can_edit: isAuthor || leadsGroup || isLocalWitness || isSuperAdmin,
    can_delete: isAuthor || leadsGroup || isSuperAdmin || user.role === 'super_owner',
    legacy: true
  };
}

async function loadChatEditorActions(logs, user) {
  const client = window.getSupabaseClient?.();
  const idList = [...new Set(logs.map(log => String(log.id)))];
  if (client) {
    const results = [];
    for (let index = 0; index < idList.length; index += 100) {
      results.push(await client.rpc('gowitness_chat_editor_actions', { p_chat_ids: idList.slice(index, index + 100) }));
    }
    if (results.every(result => !result.error && Array.isArray(result.data))) {
      return new Map(results.flatMap(result => result.data.map(rights => [String(rights.id), rights])));
    }
    if (results.some(result => result.error?.code !== 'PGRST202')) return new Map();
  }
  return new Map(logs.map(log => [String(log.id), legacyChatActions(log, user, !client)]));
}

function chatActionButton(label, className, handler) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = className;
  button.textContent = label;
  button.setAttribute('aria-haspopup', 'dialog');
  button.addEventListener('click', handler);
  return button;
}

function setChatTitle(container, log, sourceDialog = null) {
  container.textContent = log.name || 'Conversation';
  if (!currentUser || !log.id) return;
  if (!pendingChatTitles.length) queueMicrotask(updateChatTitles);
  pendingChatTitles.push({ container, log, sourceDialog });
}

async function updateChatTitles() {
  const items = pendingChatTitles;
  pendingChatTitles = [];
  const user = currentUser;
  if (!user) return;

  try {
    const actions = await loadChatEditorActions(items.map(({ log }) => log), user);
    if (currentUser?.authUserId !== user.authUserId) return;

    for (const { container, log, sourceDialog } of items) {
      if (!container.isConnected || deletedChatIds.has(String(log.id))) continue;
      const rights = actions.get(String(log.id));
      if (rights?.can_edit) {
        const button = chatActionButton(container.textContent, 'chat-title-button', () => {
          openChatEditor(log, rights, sourceDialog);
        });
        container.replaceChildren(button);
      } else if (rights?.can_delete) {
        const button = chatActionButton('Delete chat', 'btn-text small danger chat-delete-action', () => {
          openChatDeletion(log, rights, sourceDialog);
        });
        button.setAttribute('aria-label', 'Delete chat: ' + container.textContent);
        container.after(button);
      }
    }
  } catch (error) {
    console.warn('Could not load chat permissions:', error.message);
  }
}

function openChatDeletion(log, rights, sourceDialog) {
  if (!rights.can_delete || !currentUser || deleteChatDialog.open || chatEditor.dataset.busy) return;
  deletingChat = { log, rights, sourceDialog, userId: currentUser.authUserId };
  const name = log.name || 'Conversation';
  document.getElementById('delete-chat-description').textContent =
    'Permanently delete “' + name + '”' + (log.date ? ' from ' + log.date : '') + '? It will be removed from everyone’s log.';
  deleteChatStatus.textContent = '';
  deleteChatDialog.showModal();
}

document.getElementById('keep-chat').addEventListener('click', () => deleteChatDialog.close());
deleteChatDialog.addEventListener('close', () => {
  if (!deleteChatDialog.open) deletingChat = null;
});
for (const dialog of [chatEditor, deleteChatDialog]) {
  dialog.addEventListener('cancel', event => {
    if (dialog.dataset.busy) event.preventDefault();
  });
}

deleteChatForm.addEventListener('submit', async event => {
  event.preventDefault();
  const selection = deletingChat;
  if (!selection || currentUser?.authUserId !== selection.userId || deleteChatDialog.dataset.busy) return;
  const { log, rights, sourceDialog } = selection;
  const id = String(log.id);
  const client = window.getSupabaseClient?.();
  const confirm = deleteChatForm.querySelector('button[type="submit"]');
  const keep = document.getElementById('keep-chat');
  deleteChatDialog.dataset.busy = 'true';
  confirm.disabled = keep.disabled = true;
  deleteChatStatus.textContent = 'Deleting chat…';

  try {
    if (!client) {
      const latest = getStoredArray('evangelism_logs').find(item => String(item.id) === id);
      if (!latest || !legacyChatActions(latest, currentUser, true).can_delete) {
        deleteChatStatus.textContent = 'This chat is no longer available to delete.';
        return;
      }
    } else if (rights.legacy) {
      const { data, error } = await client.from('chat_logs').delete().eq('id', id).select('id').maybeSingle();
      if (error) throw error;
      if (!data) {
        deleteChatStatus.textContent = 'This chat is no longer available to delete.';
        return;
      }
    } else {
      const { data, error } = await client.rpc('gowitness_delete_chat', { p_chat_id: id });
      if (error) throw error;
      if (data !== true) {
        deleteChatStatus.textContent = 'This chat is no longer available to delete.';
        return;
      }
    }

    deletedChatIds.add(id);
    const cached = getStoredArray('evangelism_logs').filter(item => String(item.id) !== id);
    localStorage.setItem('evangelism_logs', JSON.stringify(cached));
    deleteChatDialog.close();
    if (sourceDialog?.open) sourceDialog.close();
    if (currentUser?.authUserId === selection.userId) {
      await Promise.allSettled([renderLogs(), renderWitnessesToday(), renderWitnessesToday('yesterday'), renderTeamAchievements()]);
    }
  } catch (error) {
    console.warn('Could not delete chat:', error.message);
    deleteChatStatus.textContent = 'Could not delete this chat. Try again.';
  } finally {
    delete deleteChatDialog.dataset.busy;
    confirm.disabled = keep.disabled = false;
  }
});

function getLogCreatedAtTime(log) {
  if (!log) return 0;
  if (log.createdAt) {
    const time = new Date(log.createdAt).getTime();
    if (!isNaN(time)) return time;
  }
  if (log.created_at) {
    const time = new Date(log.created_at).getTime();
    if (!isNaN(time)) return time;
  }
  if (log.id && !isNaN(Number(log.id)) && Number(log.id) > 1000000000000) {
    return Number(log.id);
  }
  if (log.date) {
    const time = new Date(log.date).getTime();
    if (!isNaN(time)) return time;
  }
  return 0;
}

function compareLogs(left, right) {
  const nameCompare = String(left.name || '').localeCompare(String(right.name || ''), undefined, { sensitivity: 'base' });
  const dateCompare = String(left.date || '').localeCompare(String(right.date || ''));
  const progressCompare = Number(left.progress || 0) - Number(right.progress || 0);
  const createdCompare = getLogCreatedAtTime(left) - getLogCreatedAtTime(right);

  switch (logViewState.sort) {
    case 'date-asc': return dateCompare || createdCompare || nameCompare;
    case 'name-asc': return nameCompare || -dateCompare || -createdCompare;
    case 'name-desc': return -nameCompare || -dateCompare || -createdCompare;
    case 'progress-asc': return progressCompare || -dateCompare || -createdCompare;
    case 'progress-desc': return -progressCompare || -dateCompare || -createdCompare;
    case 'date-desc':
    default: return -dateCompare || -createdCompare || nameCompare;
  }
}

function updateLogFilterOptions(logs) {
  const progressFilter = document.getElementById('log-progress-filter');
  const evangelistFilter = document.getElementById('log-evangelist-filter');
  if (!progressFilter || !evangelistFilter) return;

  const progressOptions = [...new Set(logs.map(log => String(log.progress || 0)))].sort((a, b) => Number(a) - Number(b));
  const evangelistOptions = [...new Set(logs.flatMap(log => log.evangelists || []))]
    .filter(Boolean)
    .sort((a, b) => getEvangelistName(a).localeCompare(getEvangelistName(b), undefined, { sensitivity: 'base' }));

  progressFilter.innerHTML = '<option value="all">All progress</option>';
  progressOptions.forEach(value => {
    progressFilter.insertAdjacentHTML('beforeend', `<option value="${escapeHtml(value)}">${escapeHtml(getProgressLabel(value))}</option>`);
  });
  evangelistFilter.innerHTML = '<option value="all">All evangelists</option>';
  evangelistOptions.forEach(participant => {
    evangelistFilter.insertAdjacentHTML('beforeend', `<option value="${escapeHtml(participant)}">${escapeHtml(getEvangelistName(participant))}</option>`);
  });

  progressFilter.value = progressOptions.includes(logViewState.progress) ? logViewState.progress : 'all';
  evangelistFilter.value = evangelistOptions.includes(logViewState.evangelist) ? logViewState.evangelist : 'all';
  logViewState.progress = progressFilter.value;
  logViewState.evangelist = evangelistFilter.value;
}

['log-search', 'log-progress-filter', 'log-evangelist-filter', 'log-sort'].forEach(id => {
  const control = document.getElementById(id);
  if (!control) return;
  const updateLogView = () => {
    if (id === 'log-search') logViewState.search = control.value;
    if (id === 'log-progress-filter') logViewState.progress = control.value;
    if (id === 'log-evangelist-filter') logViewState.evangelist = control.value;
    if (id === 'log-sort') logViewState.sort = control.value;
    logViewState.limit = 20;
    renderLogs(true);
  };

  control.addEventListener(id === 'log-search' ? 'input' : 'change', updateLogView);
});

const editChatPhotoInput = document.getElementById('edit-chat-photo');
const editChatPhotoDelete = document.getElementById('edit-chat-photo-delete');
const editChatPhotoPreview = document.getElementById('edit-photo-preview');
const editChatPhotoButton = document.getElementById('view-edit-chat-photo');
const editChatPhotoViewer = document.getElementById('chat-photo-viewer');
const largeChatPhoto = document.getElementById('large-chat-photo');
let editChatPhotoUrl;

function renderEditChatPhoto(savedPhoto, file) {
  if (editChatPhotoUrl) URL.revokeObjectURL(editChatPhotoUrl);
  editChatPhotoUrl = file ? URL.createObjectURL(file) : '';
  const source = editChatPhotoUrl || savedPhoto;
  if (source) editChatPhotoPreview.src = source;
  else editChatPhotoPreview.removeAttribute('src');
  editChatPhotoButton.hidden = !source;
  const pick = document.getElementById('edit-choose-chat-photo');
  pick.setAttribute('aria-label', source ? 'Replace chat photo' : 'Add chat photo');
  pick.title = source ? 'Replace photo' : 'Add photo';
}

editChatPhotoInput.addEventListener('change', () => {
  if (!editingChat || !editChatPhotoInput.files.length) return;
  editChatPhotoDelete.value = 'false';
  renderEditChatPhoto(editingChat.log.photo, editChatPhotoInput.files[0]);
});
editChatPhotoButton.addEventListener('click', () => {
  largeChatPhoto.src = editChatPhotoPreview.src;
  editChatPhotoViewer.showModal();
});
document.getElementById('remove-edit-chat-photo').addEventListener('click', () => {
  editChatPhotoInput.value = '';
  editChatPhotoDelete.value = 'true';
  editChatPhotoViewer.close();
  renderEditChatPhoto();
  document.getElementById('edit-choose-chat-photo').focus({ preventScroll: true });
});
editChatPhotoViewer.addEventListener('close', () => {
  if (!editChatPhotoViewer.open) largeChatPhoto.removeAttribute('src');
});

function openChatEditor(log, rights, sourceDialog) {
  if (!rights.can_edit || !currentUser || chatEditor.open) return;
  editingChat = { log, rights, userId: currentUser.authUserId };
  if (sourceDialog?.open) sourceDialog.close();
  editChatStatus.textContent = '';
  editChatForm.querySelectorAll('[aria-invalid]').forEach(clearEditChatFieldError);
  deleteEditedChat.hidden = !rights.can_delete;
  const witnesses = document.getElementById('edit-toggle-evangelists');
  witnesses.hidden = Boolean(rights.witnesses_locked);
  witnesses.setAttribute('aria-expanded', 'false');
  document.getElementById('edit-chat-entry-participants').hidden = true;
  showChurchSuggestions(false, 'edit-');
  closeChatLocationSuggestions(document.getElementById('edit-chat-location'));
  document.getElementById('edit-chat-title').textContent = log.name ? 'Edit ' + log.name : 'Edit conversation';
  setChatText(document.getElementById('edit-person-name'), log.name || '');
  document.getElementById('edit-chat-date').value = log.date;
  document.getElementById('edit-chat-time').value = log.chatTime || '';
  document.getElementById('edit-chat-duration').value = log.chatDuration || '';
  setChatText(document.getElementById('edit-chat-location'), log.location || '');
  document.getElementById('edit-chat-church').value = log.church || '';
  const progress = document.getElementById('edit-chat-progress');
  progress.value = String(log.progress || 0);
  if (!progress.value) progress.value = '0';
  for (const [id, value, limit] of [
    ['edit-heard-gospel-count', log.heardGospelCount, 200], ['edit-professed-count', log.professedCount, 100]
  ]) {
    const input = document.getElementById(id);
    input.value = Number(value || 1);
    input.max = Math.max(Number(input.value), limit);
  }
  document.getElementById('edit-chat-notes').value = log.notes || '';
  const teamIdentifiers = new Set(getStoredArray('evangelism_team').flatMap(member => [
    String(member.name || '').toLowerCase(),
    String(member.authUserId || '').toLowerCase()
  ]));
  const additionalParticipants = (log.evangelists || [])
    .filter(participant => !teamIdentifiers.has(String(participant).toLowerCase()));
  const additionalEvangelists = additionalParticipants.map(getEvangelistName).join(', ');
  document.getElementById('edit-additional-evangelists').value = additionalEvangelists;
  editingChat.additionalEvangelists = additionalEvangelists;
  editingChat.additionalParticipants = additionalParticipants;
  toggleAdditionalEvangelists(true, Boolean(additionalEvangelists));
  editChatPhotoInput.value = '';
  editChatPhotoDelete.value = 'false';
  renderEditChatPhoto(log.photo);
  renderChatDateTime('edit-');
  renderChatDuration('edit-');
  updateChatProgressTrigger('edit-');
  renderEvangelistCheckboxes(document.getElementById('edit-evangelists-checkbox-group'), log.evangelists || []);
  editingChat.selectedWitnesses = getEditedChatWitnesses();
  syncLogCounters(true);
  chatEditor.showModal();
}

document.getElementById('close-modal-btn').addEventListener('click', () => chatEditor.close());
chatEditor.addEventListener('close', () => {
  if (chatEditor.open) return;
  editingChat = null;
  renderEditChatPhoto();
});
deleteEditedChat.addEventListener('click', () => {
  if (editingChat) openChatDeletion(editingChat.log, editingChat.rights, chatEditor);
});

function clearEditChatFieldError(field) {
  document.getElementById(field.id + '-error')?.remove();
  field.removeAttribute('aria-invalid');
  field.removeAttribute('aria-describedby');
}

function getEditedChatWitnesses() {
  return Array.from(editChatForm.querySelectorAll('#edit-evangelists-checkbox-group input:checked'), field => field.value);
}

function addEditChatFieldError(field, message) {
  const error = document.createElement('li');
  error.id = field.id + '-error';
  error.textContent = message;
  field.setAttribute('aria-invalid', 'true');
  field.setAttribute('aria-describedby', error.id);
  editChatErrors.append(error);
}

for (const type of ['input', 'change']) {
  editChatForm.addEventListener(type, ({ target }) => {
    if (target.hasAttribute('aria-invalid')) clearEditChatFieldError(target);
  });
}

editChatForm.addEventListener('submit', async event => {
  event.preventDefault();
  const blockedField = firstBlockedChatField(e.currentTarget);
  if (blockedField) {
    showBlockedChatNotice(blockedField);
    return;
  }
  const selection = editingChat;
  if (!selection || !selection.rights.can_edit || currentUser?.authUserId !== selection.userId
    || chatEditor.dataset.busy || deleteChatDialog.open) return;

  const { log, rights } = selection;
  editChatStatus.textContent = '';
  editChatForm.querySelectorAll('[aria-invalid]').forEach(clearEditChatFieldError);
  const progress = Number(document.getElementById('edit-chat-progress').value);
  const heard = progress >= 4 && progress <= 7 ? Number(document.getElementById('edit-heard-gospel-count').value || 1) : 0;
  const professed = progress === 7 ? Number(document.getElementById('edit-professed-count').value || 1) : 0;

  const submit = editChatForm.querySelector('button[type="submit"]');
  const cancel = document.getElementById('close-modal-btn');
  chatEditor.dataset.busy = 'true';
  submit.disabled = cancel.disabled = deleteEditedChat.disabled = true;
  try {
    const { containsBlockedText } = await import('./text-validation.mjs');
    if (currentUser?.authUserId !== selection.userId || editingChat !== selection) return;
    const textFields = [
      ['person_name', 'edit-person-name', 'Name(s)', log.name, /[^\p{L}\p{M}\p{N} .·'-]/gu],
      ['location', 'edit-chat-location', 'Location', log.location, /[^\p{L}\p{M}\p{N} .·-]/gu],
      ['church', 'edit-chat-church', 'Church', log.church, /[^\p{L}\p{M}\p{N} .·]/gu],
      ['notes', 'edit-chat-notes', 'Notes', log.notes, /[^\p{L}\p{M}\p{N} .·\n-]/gu]
    ];
    const text = {};
    for (const [key, id, label, saved, unsupported] of textFields) {
      const field = document.getElementById(id);
      const raw = field.value;
      const changed = raw !== (saved || '');
      const clean = changed ? raw.replace(/[’]/g, "'").replace(unsupported, '')
        .replace(/(?<!\p{L})['-]|['-](?!\p{L})/gu, '').trim() : raw;
      text[key] = clean;
      if (key === 'person_name' && !clean.trim()) addEditChatFieldError(field, 'Enter the name or details.');
      else if (changed && (containsBlockedText(raw) || containsBlockedText(clean))) {
        addEditChatFieldError(field, `${label} contains a blocked word or phrase. Remove it to save.`);
      }
    }
    const date = document.getElementById('edit-chat-date').value;
    if (!date) addEditChatFieldError(document.getElementById('edit-chat-date-time-trigger'), 'Choose a date for the chat.');
    for (const [id, value] of [['edit-heard-gospel-count', heard], ['edit-professed-count', professed]]) {
      const input = document.getElementById(id);
      if (!input.closest('.form-group').style.display && (!Number.isInteger(value) || value < 1 || value > Number(input.max))) {
        addEditChatFieldError(input, `Enter a whole number from 1 to ${input.max}.`);
      }
    }
    const professionsField = document.getElementById('edit-professed-count');
    if (professed > heard && !professionsField.hasAttribute('aria-invalid')) {
      addEditChatFieldError(professionsField, 'Enter a count no higher than the number who heard.');
    }
    const additionalField = document.getElementById('edit-additional-evangelists');
    if (!rights.witnesses_locked && additionalField.value !== selection.additionalEvangelists
      && containsBlockedText(additionalField.value)) {
      addEditChatFieldError(additionalField, 'Remove the blocked word or phrase from the added witnesses.');
    }
    const invalidField = editChatForm.querySelector('[aria-invalid]');
    if (invalidField) {
      invalidField.focus();
      return;
    }
    editChatStatus.textContent = 'Saving chat…';
    const changes = {
      ...text, log_date: date,
      chat_time: document.getElementById('edit-chat-time').value || null,
      chat_duration: document.getElementById('edit-chat-duration').value || null,
      progress,
      heard_gospel_count: heard,
      professed_count: professed,
      photo_url: log.photo || null
    };
    if (!rights.witnesses_locked) {
      const selected = getEditedChatWitnesses();
      const selectionChanged = selected.length !== selection.selectedWitnesses.length
        || selected.some((id, index) => id !== selection.selectedWitnesses[index]);
      const additionalChanged = additionalField.value !== selection.additionalEvangelists;
      if (selectionChanged || additionalChanged) {
        const additional = additionalChanged
          ? getTypedEvangelistNames(additionalField.value) : selection.additionalParticipants;
        changes.evangelists = resolveEvangelistIds([...selected, ...additional]);
      }
    }
    if (editChatPhotoDelete.value === 'true') {
      changes.photo_url = null;
    } else if (editChatPhotoInput.files[0]) {
      changes.photo_url = await uploadPhotoToStorage(editChatPhotoInput.files[0], 'chat_photos');
    }

    if (currentUser?.authUserId !== selection.userId) return;
    const client = window.getSupabaseClient?.();
    const id = String(log.id);
    if (client) {
      const { data, error } = rights.legacy
        ? await client.from('chat_logs').update({ ...changes, updated_at: new Date().toISOString() })
          .eq('id', id).select('id').maybeSingle()
        : await client.rpc('gowitness_update_tracker_chat', {
          p_chat_id: id, p_version: rights.version, p_changes: changes
        });
      if (error) throw error;
      if (!data) {
        editChatStatus.textContent = 'This chat is no longer available to edit.';
        return;
      }
    } else {
      const cached = getStoredArray('evangelism_logs');
      const existing = cached.find(item => String(item.id) === id);
      if (!existing || !legacyChatActions(existing, currentUser, true).can_edit) {
        editChatStatus.textContent = 'This chat is no longer available to edit.';
        return;
      }
      Object.assign(existing, {
        name: changes.person_name, date: changes.log_date, chatTime: changes.chat_time,
        chatDuration: changes.chat_duration, location: changes.location, church: changes.church,
        notes: changes.notes, evangelists: changes.evangelists ?? existing.evangelists,
        progress, heardGospelCount: heard, professedCount: professed, photo: changes.photo_url
      });
      localStorage.setItem('evangelism_logs', JSON.stringify(cached));
    }

    chatEditor.close();
    await Promise.allSettled([renderLogs(), renderWitnessesToday(), renderWitnessesToday('yesterday'), renderTeamAchievements()]);
  } catch (error) {
    console.warn('Could not update chat:', error.message);
    editChatStatus.textContent = error.code === 'PT409'
      ? 'This conversation changed while you were editing. Close and reopen it to load the latest version.'
      : 'Could not update this chat. Check the details and try again.';
  } finally {
    delete chatEditor.dataset.busy;
    submit.disabled = cancel.disabled = deleteEditedChat.disabled = false;
  }
});

// --- CALENDAR MANAGEMENT ---
const eventForm = document.getElementById('event-form');
const eventEditor = document.getElementById('event-picker');
const eventDatePicker = document.getElementById('event-date-picker');
const eventDeletion = document.getElementById('event-deletion');
const eventCalendarExport = document.getElementById('event-calendar-export');
const eventDirections = document.getElementById('event-directions');
let eventDraft = null;
let eventSchedule = null;
let eventCalendarDownloadUrl = '';

function eventSvg(icon) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#${icon}"/></svg>`;
}

function eventIsCanceled(event) {
  return /^Canceled\b/i.test(event.status || '');
}

function eventDateKey(year, month, day) {
  return [year, String(month).padStart(2, '0'), String(day).padStart(2, '0')].join('-');
}

function eventDayOffset(key, offset) {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day + offset)).toISOString().slice(0, 10);
}

function eventPlainDate(key, options = { month: 'short', day: 'numeric', year: 'numeric' }) {
  return new Date(key + 'T12:00').toLocaleDateString(undefined, options);
}

function renderScheduleDays(container, month, { start, end = '', today }) {
  const fragment = document.createDocumentFragment();
  for (let index = 0; index < month.getDay(); index += 1) fragment.append(document.createElement('span'));
  const year = month.getFullYear();
  const monthNumber = month.getMonth() + 1;
  for (let day = 1; day <= new Date(year, monthNumber, 0).getDate(); day += 1) {
    const key = eventDateKey(year, monthNumber, day);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'calendar-day';
    button.textContent = String(day);
    button.dataset.date = key;
    button.setAttribute('aria-label', eventPlainDate(key, { dateStyle: 'full' }));
    button.setAttribute('aria-pressed', String(key === start || key === end));
    if (key === today) button.setAttribute('aria-current', 'date');
    if (end && key > start && key < end) button.classList.add('event-date-in-range');
    fragment.append(button);
  }
  container.replaceChildren(fragment);
}

// Chat dates are local wall-clock values. Keep a separate draft until Done.
const chatDateMonthButton = document.getElementById('chat-date-month');
const chatDateDays = document.getElementById('chat-date-days');
const chatDateHour = document.getElementById('chat-date-hour');
const chatDateMinute = document.getElementById('chat-date-minute');
const chatDatePeriod = document.getElementById('chat-date-period');
const chatOriginalTime = document.getElementById('chat-date-original-time');
const clearEditChatTime = document.getElementById('clear-edit-chat-time');
let chatSchedule;

for (let hour = 1; hour <= 12; hour += 1) chatDateHour.add(new Option(hour, hour));

function bindChatTimeMenu(select) {
  const label = select.getAttribute('aria-label');
  const menu = document.createElement('div');
  menu.className = 'chat-time-menu';
  const trigger = document.createElement('button');
  trigger.className = 'btn outline';
  trigger.type = 'button';
  const options = document.createElement('div');
  options.className = 'chat-time-options';
  options.id = select.id + '-options';
  options.setAttribute('role', 'group');
  options.setAttribute('aria-label', 'Choose ' + label.toLowerCase());
  trigger.setAttribute('aria-controls', options.id);
  menu.append(trigger, options);
  select.after(menu);

  function close() {
    options.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
  }
  function update(value) {
    trigger.textContent = value;
    trigger.setAttribute('aria-label', label + ': ' + value);
    for (const option of options.children) option.setAttribute('aria-pressed', String(option.value === value));
  }
  options.replaceChildren(...Array.from(select.options, ({ value, text }) => {
    const option = document.createElement('button');
    option.type = 'button';
    option.value = value;
    option.textContent = text;
    option.addEventListener('click', () => {
      select.value = option.value;
      select.dispatchEvent(new Event('change'));
      close();
      trigger.focus({ preventScroll: true });
    });
    return option;
  }));
  close();
  trigger.addEventListener('click', () => {
    if (!options.hidden) {
      close();
      return;
    }
    options.hidden = false;
    trigger.setAttribute('aria-expanded', 'true');
    (options.querySelector('[aria-pressed="true"]') || options.firstElementChild).focus();
  });
  menu.addEventListener('focusout', event => {
    if (!menu.contains(event.relatedTarget)) close();
  });
  menu.addEventListener('keydown', event => {
    if (options.hidden || event.key !== 'Escape') return;
    event.preventDefault();
    close();
    trigger.focus({ preventScroll: true });
  });
  chatDateTimePicker.addEventListener('click', event => {
    if (!menu.contains(event.target)) close();
  });
  chatDateTimePicker.addEventListener('close', close);
  return update;
}

const updateChatHourMenu = bindChatTimeMenu(chatDateHour);
const updateChatMinuteMenu = bindChatTimeMenu(chatDateMinute);

function renderChatScheduleMonth() {
  const { month, start } = chatSchedule;
  chatDateMonthButton.textContent = month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  chatDateMonthButton.setAttribute('aria-label', chatDateMonthButton.textContent + ', return to today');
  renderScheduleDays(chatDateDays, month, { start, today: formatDateForTimezone(new Date(), getBrowserTimezone()) });
}

function setChatSchedulePeriod(period) {
  chatDatePeriod.value = period;
  chatDatePeriod.textContent = period;
  chatDatePeriod.setAttribute('aria-label', period + '. Switch to ' + (period === 'AM' ? 'PM' : 'AM'));
}

function updateChatScheduleTime() {
  chatSchedule.timeEdited = true;
  chatSchedule.cleared = false;
  clearEditChatTime.disabled = false;
  if (!chatDateMinute.value) chatDateMinute.value = String(Math.floor(Number(chatSchedule.originalMinute) / 15) * 15).padStart(2, '0');
  chatOriginalTime.hidden = true;
  updateChatHourMenu(chatDateHour.value);
  updateChatMinuteMenu(chatDateMinute.value);
}

for (const prefix of ['', 'edit-']) {
  document.getElementById(prefix + 'chat-date-time-trigger').addEventListener('click', () => {
    const now = new Date();
    const today = formatDateForTimezone(now, getBrowserTimezone());
    const dateField = document.getElementById(prefix + 'chat-date');
    const timeField = document.getElementById(prefix + 'chat-time');
    const start = dateField.value || today;
    const time = timeField.value
      || [now.getHours(), Math.floor(now.getMinutes() / 15) * 15].map(value => String(value).padStart(2, '0')).join(':');
    const [hour, minute] = time.split(':');
    const [year, month] = start.split('-').map(Number);
    chatSchedule = { prefix, dateField, timeField, start, month: new Date(year, month - 1, 1), originalMinute: minute };
    chatDateHour.value = String(Number(hour) % 12 || 12);
    chatDateMinute.value = prefix && !timeField.value ? '' : minute;
    chatOriginalTime.textContent = timeField.value ? 'Original time: ' + formatChatTime(time) : 'Time not recorded';
    chatOriginalTime.hidden = Boolean(chatDateMinute.value && (timeField.value || !prefix));
    clearEditChatTime.hidden = !prefix;
    clearEditChatTime.disabled = !timeField.value;
    setChatSchedulePeriod(Number(hour) < 12 ? 'AM' : 'PM');
    updateChatHourMenu(chatDateHour.value);
    updateChatMinuteMenu(chatDateMinute.value || '–');
    renderChatScheduleMonth();
    chatDateTimePicker.showModal();
  });
}

clearEditChatTime.addEventListener('click', () => {
  chatSchedule.cleared = true;
  chatDateMinute.value = '';
  updateChatMinuteMenu('–');
  chatOriginalTime.textContent = 'Time not recorded';
  chatOriginalTime.hidden = false;
  clearEditChatTime.disabled = true;
});

for (const [id, offset] of [['chat-date-previous', -1], ['chat-date-next', 1]]) {
  document.getElementById(id).addEventListener('click', () => {
    const { month } = chatSchedule;
    chatSchedule.month = new Date(month.getFullYear(), month.getMonth() + offset, 1);
    renderChatScheduleMonth();
  });
}
chatDateMonthButton.addEventListener('click', () => {
  const today = new Date();
  chatSchedule.start = formatDateForTimezone(today, getBrowserTimezone());
  chatSchedule.month = new Date(today.getFullYear(), today.getMonth(), 1);
  renderChatScheduleMonth();
});
chatDateDays.addEventListener('click', event => {
  const day = event.target.closest('[data-date]');
  if (!day) return;
  chatSchedule.start = day.dataset.date;
  chatDateDays.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
  day.setAttribute('aria-pressed', 'true');
});
chatDateHour.addEventListener('change', updateChatScheduleTime);
chatDateMinute.addEventListener('change', updateChatScheduleTime);
chatDatePeriod.addEventListener('click', () => {
  setChatSchedulePeriod(chatDatePeriod.value === 'AM' ? 'PM' : 'AM');
  updateChatScheduleTime();
});
document.getElementById('cancel-chat-date-time').addEventListener('click', () => chatDateTimePicker.close());
chatDateTimeEditorForm.addEventListener('submit', event => {
  event.preventDefault();
  const { prefix, dateField, timeField, start, cleared, timeEdited } = chatSchedule;
  const dateChanged = dateField.value !== start;
  dateField.value = start;
  if (cleared) timeField.value = '';
  else if (!prefix || timeEdited) {
    const hour = Number(chatDateHour.value) % 12 + (chatDatePeriod.value === 'PM' ? 12 : 0);
    timeField.value = String(hour).padStart(2, '0') + ':' + (chatDateMinute.value || chatSchedule.originalMinute);
  }
  renderChatDateTime(prefix);
  if (!prefix) autofillChatLocation();
  else {
    clearEditChatFieldError(document.getElementById('edit-chat-date-time-trigger'));
    if (dateChanged) dateField.dispatchEvent(new Event('change'));
  }
  chatDateTimePicker.close();
});

function eventStatusIcon(status) {
  return status === 'Tentative' ? 'tentative-event-icon' : 'circle-check-icon';
}

function renderEventDraftSchedule() {
  const { start, endDate, status } = eventForm.elements;
  const [day, time] = start.value.split('T');
  const date = endDate.value && endDate.value !== day
    ? eventPlainDate(day, { weekday: 'short' }) + ', ' + formatEventRange(day, endDate.value)
    : eventPlainDate(day);
  const viewerTimezone = getBrowserTimezone();
  const timezoneLabel = start.value && eventDraft.timezone !== viewerTimezone
    ? eventTimezoneLabel(new Date(localDateTimeToUTC(start.value, eventDraft.timezone)), eventDraft.timezone, viewerTimezone)
    : '';
  const clock = [formatChatTime(time), timezoneLabel].filter(Boolean).join(' ');
  document.getElementById('event-date-time-value').textContent = date + ' · ' + clock;
  const statusButton = document.getElementById('cycle-event-status');
  statusButton.innerHTML = eventSvg(eventStatusIcon(status.value));
  statusButton.title = status.value + ' · click to change';
  statusButton.setAttribute('aria-label', 'Status: ' + status.value + '. Activate to change');
}

function formatEventRange(start, end) {
  const options = { month: 'short', day: 'numeric' };
  if (start.slice(0, 4) !== end.slice(0, 4)) options.year = 'numeric';
  return new Intl.DateTimeFormat(undefined, options)
    .formatRange(new Date(start + 'T12:00'), new Date(end + 'T12:00'));
}

function getEventAudienceCatalog() {
  return eventAudienceCatalog && eventAudienceCatalog.userId === currentUser?.authUserId
    && eventAudienceCatalog.groupName === getEffectiveGroupName()
    ? eventAudienceCatalog : null;
}

function isLegacyEventLeader() {
  return ['super_admin', 'director', 'admin'].includes(currentUser?.role);
}

function eventCreationTeam(catalog) {
  if (currentUser?.role === 'super_admin') {
    const active = catalog.teams.find(team => team.id === catalog.activeTeamId);
    if (active) return active;
  }
  return catalog.teams.find(team => team.id === catalog.primaryTeamId);
}

function refreshEventCreateButton() {
  const catalog = getEventAudienceCatalog();
  const canCreate = catalog ? Boolean(eventCreationTeam(catalog)) : isLegacyEventLeader();
  document.getElementById('open-event-form-layout').hidden = !canCreate;
}

function updateEventAudienceLabel() {
  const { everyone, teams, teamIds, group } = eventDraft;
  const selectedNames = teams.filter(team => teamIds.includes(team.id)).map(team => team.name);
  const label = everyone ? 'Every team' : selectedNames.join(', ') || group;
  const audience = document.getElementById('event-audience-trigger');
  audience.title = 'Invited teams: ' + label;
  audience.setAttribute('aria-label', audience.title);
}

function openEventEditor(event = null, fieldName = 'title') {
  if (!currentUser || eventEditor.open) return;
  const group = getEffectiveGroupName();
  const userId = currentUser.authUserId;
  if (event && (event.previewOnly || !(event.canEdit ?? isLegacyEventLeader()) || eventIsCanceled(event) || event.groupName !== group)) return;
  if (!event && document.getElementById('open-event-form-layout').hidden) return;
  const catalog = getEventAudienceCatalog();
  const hostTeamId = event?.groupId ?? (catalog ? eventCreationTeam(catalog)?.id : null);
  const host = catalog?.teams.find(team => team.id === hostTeamId);
  if (catalog && !host) return;
  const mayBroadcast = Boolean(host?.can_broadcast);
  const teams = catalog ? catalog.teams.filter(team => mayBroadcast || team.is_member) : [{ id: hostTeamId, name: group }];
  const timezone = event?.timezone || currentEventCalendarTimezone();
  const tomorrow = eventDayOffset(formatDateForTimezone(new Date(), timezone), 1);
  eventDraft = {
    event, group, userId, timezone, id: event?.id || (crypto.randomUUID?.() ?? String(Date.now())),
    hasAudienceRules: Boolean(catalog), hostTeamId, hostTeamName: host?.name || group,
    mayBroadcast, teams, teamIds: event?.teamIds ?? [hostTeamId], everyone: event?.audienceMode === 'everyone'
  };
  eventForm.reset();
  eventForm.querySelectorAll('.recent-event-options').forEach(options => { options.hidden = true; });
  for (const field of ['title', 'location', 'address', 'description', 'instructions']) {
    eventForm.elements[field].value = event?.[field] || '';
  }
  eventForm.elements.start.value = event ? utcToTimezoneDateTimeInput(event.datetime, timezone) : tomorrow + 'T10:00';
  eventForm.elements.endDate.value = event?.endDate || event?.end_date || '';
  eventForm.elements.status.value = event?.status === 'Tentative' ? 'Tentative' : 'Confirmed';
  const heading = document.getElementById('event-form-title');
  heading.textContent = event ? 'Edit event' : 'Create an event';
  heading.classList.toggle('sr-only', Boolean(event));
  document.getElementById('open-event-deletion').hidden = !event;
  document.getElementById('create-event-label').hidden = Boolean(event);
  document.getElementById('save-event-icon').toggleAttribute('hidden', !event);
  const submit = document.getElementById('submit-event');
  submit.title = event ? 'Save changes' : 'Create event';
  submit.setAttribute('aria-label', submit.title);
  updateEventAudienceLabel();
  clearEventFormErrors();
  renderEventDraftSchedule();
  eventEditor.showModal();
  eventForm.elements[fieldName]?.focus();
}

function clearEventFormErrors() {
  eventForm.querySelector('.field-errors').replaceChildren();
  eventForm.querySelectorAll('[aria-invalid="true"]').forEach(field => {
    field.removeAttribute('aria-invalid');
    field.removeAttribute('aria-describedby');
  });
  document.getElementById('event-form-status').textContent = '';
}

function addEventFieldError(field, message) {
  const error = document.createElement('li');
  error.id = field.id + '-error';
  error.textContent = message;
  eventForm.querySelector('.field-errors').append(error);
  field.setAttribute('aria-invalid', 'true');
  field.setAttribute('aria-describedby', error.id);
}

function eventDraftIsCurrent(draft) {
  return draft === eventDraft && eventEditor.open && draft.userId === currentUser?.authUserId
    && draft.group === getEffectiveGroupName();
}

async function saveEventRecord(event, { original = null } = {}) {
  const cacheKey = eventCacheKey();
  const client = window.getSupabaseClient?.();
  if (client) {
    const groupId = await getEffectiveGroupIdAsync();
    if (event.groupName !== getEffectiveGroupName()) throw new Error('The active group changed.');
    const record = {
      title: event.title, event_datetime: event.datetime, event_timezone: event.timezone,
      end_date: event.endDate || null, status: event.status, location: event.location,
      address: event.address, description: event.description, instructions: event.instructions,
      organizer_name: currentUser?.name || '',
      updated_at: new Date().toISOString()
    };
    const write = values => original
      ? client.from('events').update(values).eq('id', event.id).eq('group_id', groupId)
        .eq('status', original.status).select('id').single()
      : client.from('events').insert({ ...values, id: event.id, group_id: groupId });
    let result;
    if (original?.teamIds && eventIsCanceled(event)) {
      result = await client.rpc('gowitness_cancel_event', { p_event_id: event.id });
    } else if (original?.audienceMode && eventIsCanceled(original)) {
      result = await client.rpc('gowitness_restore_event', { p_event_id: event.id });
    } else if (!original || (original.teamIds && !eventIsCanceled(original))) {
      result = await client.rpc('gowitness_save_event', {
        p_event: { ...record, id: event.id, ...(event.audienceMode && { group_id: event.groupId, audience_mode: event.audienceMode }) },
        p_teams: event.audienceMode === 'everyone' ? [] : event.teamIds?.length ? event.teamIds : [groupId]
      });
    }
    if (event.audienceMode && result?.error?.code === 'PGRST202') throw result.error;
    if (!result || result.error?.code === 'PGRST202') {
      result = await write(record);
      if (result.error && /address|instructions|end_date/i.test(result.error.message || '')) {
        eventDetailsSchemaAvailable = false;
        const { address, instructions, end_date, ...legacy } = record;
        result = await write(legacy);
      }
      // Retries of a lost create response can reuse the existing draft ID.
      if (!original && result.error?.code === '23505') {
        const existing = await client.from('events').select('id').eq('id', event.id).eq('group_id', groupId).maybeSingle();
        if (!existing.error && existing.data) result = existing;
      }
    }
    if (result.error) throw result.error;
  }
  const events = getStoredArray(cacheKey);
  const saved = events.findIndex(item => item.id === event.id);
  if (saved < 0) events.push(event);
  else events[saved] = { ...event, rsvps: events[saved].rsvps };
  localStorage.setItem(cacheKey, JSON.stringify(events));
}

document.getElementById('open-event-form-layout').addEventListener('click', () => void openEventEditor());
document.getElementById('cancel-event-form').addEventListener('click', () => eventEditor.close());
document.getElementById('cycle-event-status').addEventListener('click', () => {
  const status = eventForm.elements.status;
  status.value = status.value === 'Confirmed' ? 'Tentative' : 'Confirmed';
  renderEventDraftSchedule();
});
const eventAudienceDialog = document.getElementById('event-audience');
const eventAudienceOptions = document.getElementById('event-audience-options');
const eventAudienceEveryone = document.getElementById('event-audience-everyone');
const eventAudienceError = document.getElementById('event-audience-error');

document.getElementById('event-audience-trigger').addEventListener('click', () => {
  if (!eventDraft || !eventDraftIsCurrent(eventDraft)) return;
  eventAudienceEveryone.closest('label').hidden = !eventDraft.mayBroadcast;
  eventAudienceEveryone.checked = eventDraft.mayBroadcast && eventDraft.everyone;
  eventAudienceError.textContent = '';
  eventAudienceOptions.replaceChildren(...eventDraft.teams.map(team => {
    const label = document.createElement('label');
    label.className = 'event-audience-option';
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.value = team.id;
    input.checked = eventDraft.teamIds.includes(team.id);
    const name = document.createElement('span');
    name.textContent = team.name;
    label.append(input, name);
    return label;
  }));
  eventAudienceOptions.disabled = !eventDraft.hasAudienceRules || eventAudienceEveryone.checked;
  eventAudienceDialog.showModal();
});
eventAudienceDialog.addEventListener('change', () => {
  eventAudienceOptions.disabled = !eventDraft.hasAudienceRules || eventAudienceEveryone.checked;
  eventAudienceError.textContent = '';
});
document.getElementById('event-audience-form').addEventListener('submit', e => {
  e.preventDefault();
  if (!eventDraft || !eventDraftIsCurrent(eventDraft)) return;
  const teamIds = [...eventAudienceOptions.querySelectorAll('input:checked')].map(input => input.value);
  if (eventDraft.hasAudienceRules && !eventAudienceEveryone.checked && !teamIds.length) {
    eventAudienceError.textContent = 'Choose at least one team.';
    eventAudienceOptions.querySelector('input')?.focus();
    return;
  }
  if (eventDraft.hasAudienceRules) {
    eventDraft.everyone = eventAudienceEveryone.checked;
    eventDraft.teamIds = teamIds;
    const trigger = document.getElementById('event-audience-trigger');
    document.getElementById(trigger.id + '-error')?.remove();
    trigger.removeAttribute('aria-invalid');
    trigger.removeAttribute('aria-describedby');
    updateEventAudienceLabel();
  }
  eventAudienceDialog.close();
});
eventForm.addEventListener('input', ({ target }) => {
  const error = target.getAttribute('aria-describedby');
  if (target.getAttribute('aria-invalid') !== 'true' || !error) return;
  document.getElementById(error)?.remove();
  target.removeAttribute('aria-invalid');
  target.removeAttribute('aria-describedby');
});
eventForm.addEventListener('submit', async e => {
  e.preventDefault();
  const draft = eventDraft;
  if (!draft || !eventDraftIsCurrent(draft) || eventEditor.dataset.busy) return;
  const fields = eventForm.elements;
  const submit = document.getElementById('submit-event');
  const status = document.getElementById('event-form-status');
  const schedule = document.getElementById('edit-event-date-time');
  clearEventFormErrors();
  eventEditor.dataset.busy = 'true';
  submit.disabled = true;
  document.getElementById('cancel-event-form').disabled = true;
  try {
    if (!eventDraftIsCurrent(draft)) return;
    const text = {};
    for (const name of ['title', 'location', 'address', 'description', 'instructions']) {
      const field = fields[name];
      const raw = field.value.trim();
      const allowed = name === 'title' ? /[^\p{L}\p{M}\p{N} ·]/gu
        : name === 'address' || name === 'location' ? /[^\p{L}\p{M}\p{N} .·,+-]/gu
        : /[^\p{L}\p{M}\p{N} .·\n]/gu;
      text[name] = raw.replace(allowed, '').trim();
      if (name === 'title' && !text[name]) addEventFieldError(field, 'Enter an event name.');
      else if (containsBlockedText(raw) || containsBlockedText(text[name])) {
        const label = name[0].toUpperCase() + name.slice(1);
        addEventFieldError(field, label + ': Remove the blocked word or phrase.');
      }
    }
    const start = fields.start.value;
    const endDate = fields.endDate.value;
    const datetime = start ? localDateTimeToUTC(start, draft.timezone) : '';
    if (!datetime || (!draft.event && new Date(datetime).getTime() <= Date.now())) {
      addEventFieldError(schedule, 'Choose a future date and time for the outing.');
    } else if (endDate && endDate < start.slice(0, 10)) {
      addEventFieldError(schedule, 'Choose a final date on or after the start date.');
    }
    if (draft.hasAudienceRules && (draft.everyone ? !draft.mayBroadcast
      : !draft.teamIds.length || draft.teamIds.some(id => !draft.teams.some(team => team.id === id)))) {
      addEventFieldError(document.getElementById('event-audience-trigger'), 'Choose the teams you can invite.');
    }
    const invalidField = eventForm.querySelector('[aria-invalid="true"]');
    if (invalidField) {
      invalidField.focus();
      return;
    }
    status.textContent = 'Saving event…';
    const event = {
      ...(draft.event || {}), ...text, id: draft.id, groupName: draft.group,
      organizer: draft.event ? draft.event.organizer : currentUser.name,
      ...(draft.hasAudienceRules && {
        groupId: draft.hostTeamId, organizerTeamName: draft.hostTeamName, teamIds: draft.teamIds,
        audienceMode: draft.everyone ? 'everyone' : 'teams', canEdit: true,
        canRsvp: draft.everyone || draft.teams.some(team => team.is_member && draft.teamIds.includes(team.id))
      }),
      datetime, endDate, timezone: draft.timezone, status: fields.status.value,
      rsvps: draft.event?.rsvps || {}
    };
    await saveEventRecord(event, { original: draft.event });
    eventEditor.close();
    renderSavedEventCalendar();
    void renderCalendar();
  } catch (error) {
    console.warn('Unable to save the event:', error);
    status.textContent = error.code === '42501'
      ? 'You no longer have permission to save this event or invite one of the selected teams.'
      : 'Could not save the event. Check your connection and try again.';
  } finally {
    delete eventEditor.dataset.busy;
    submit.disabled = false;
    document.getElementById('cancel-event-form').disabled = false;
  }
});

// All date edits are drafts until Done is pressed, including a selected range.
function renderEventSchedulePicker() {
  const { month, start, end } = eventSchedule;
  document.getElementById('event-date-month').textContent = month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  const days = document.getElementById('event-date-days');
  renderScheduleDays(days, month, { start, end, today: formatDateForTimezone(new Date(), eventDraft.timezone) });
}

function setEventScheduleMonth(key) {
  const [year, month] = key.split('-').map(Number);
  eventSchedule.month = new Date(year, month - 1, 1);
  renderEventSchedulePicker();
}

const eventHourInput = document.getElementById('event-hour');
const eventMinuteInput = document.getElementById('event-minute');
const eventPeriodButton = document.getElementById('event-period');
for (let hour = 1; hour <= 12; hour += 1) eventHourInput.add(new Option(hour, hour));
function setEventSchedulePeriod(period) {
  eventPeriodButton.textContent = period;
  eventPeriodButton.setAttribute('aria-label', period + '. Change time period');
}
document.getElementById('edit-event-date-time').addEventListener('click', () => {
  const [start, time] = eventForm.elements.start.value.split('T');
  const [hour, minute] = time.split(':').map(Number);
  eventSchedule = { start, end: eventForm.elements.endDate.value, choosingEnd: false };
  eventHourInput.value = String(hour % 12 || 12);
  eventMinuteInput.replaceChildren(...[...new Set([0, 15, 30, 45, minute])].sort((a, b) => a - b)
    .map(value => new Option(String(value).padStart(2, '0'), value)));
  eventMinuteInput.value = String(minute);
  setEventSchedulePeriod(hour < 12 ? 'AM' : 'PM');
  setEventScheduleMonth(start);
  eventDatePicker.showModal();
});
for (const [id, offset] of [['event-date-previous', -1], ['event-date-next', 1]]) {
  document.getElementById(id).addEventListener('click', () => {
    const { month } = eventSchedule;
    eventSchedule.month = new Date(month.getFullYear(), month.getMonth() + offset, 1);
    renderEventSchedulePicker();
  });
}
document.getElementById('event-date-month').addEventListener('click', () => setEventScheduleMonth(eventSchedule.start));
document.getElementById('event-date-days').addEventListener('click', e => {
  const day = e.target.closest('[data-date]')?.dataset.date;
  if (!day) return;
  if (eventSchedule.choosingEnd && day > eventSchedule.start) {
    eventSchedule.end = day;
    eventSchedule.choosingEnd = false;
  } else {
    eventSchedule.start = day;
    eventSchedule.end = '';
    eventSchedule.choosingEnd = true;
  }
  renderEventSchedulePicker();
  document.querySelector(`#event-date-days [data-date="${day}"]`)?.focus({ preventScroll: true });
});
eventPeriodButton.addEventListener('click', () => setEventSchedulePeriod(eventPeriodButton.textContent === 'AM' ? 'PM' : 'AM'));
document.getElementById('cancel-event-date').addEventListener('click', () => eventDatePicker.close());
document.getElementById('event-date-form').addEventListener('submit', e => {
  e.preventDefault();
  const hour = Number(eventHourInput.value) % 12 + (eventPeriodButton.textContent === 'PM' ? 12 : 0);
  const time = [hour, eventMinuteInput.value].map(value => String(value).padStart(2, '0')).join(':');
  eventForm.elements.start.value = eventSchedule.start + 'T' + time;
  eventForm.elements.endDate.value = eventSchedule.end;
  const trigger = document.getElementById('edit-event-date-time');
  document.getElementById(trigger.getAttribute('aria-describedby'))?.remove();
  trigger.removeAttribute('aria-invalid');
  trigger.removeAttribute('aria-describedby');
  renderEventDraftSchedule();
  eventDatePicker.close();
});

// Keep the native dialog open while a write is pending.
for (const dialog of [eventEditor, eventDeletion]) {
  dialog.addEventListener('cancel', e => {
    if (dialog.dataset.busy) e.preventDefault();
  });
}

document.getElementById('open-event-deletion').addEventListener('click', () => {
  const event = eventDraft?.event;
  if (!event || eventEditor.dataset.busy) return;
  document.getElementById('event-deletion-description').textContent = `Cancel “${event.title}”? A system admin can restore it for four weeks after its final day. Logged chats stay in the log.`;
  document.getElementById('event-deletion-form').reset();
  document.getElementById('event-deletion-status').textContent = '';
  document.querySelector('#event-deletion-form button[type="submit"]').disabled = true;
  eventDeletion.showModal();
});
document.getElementById('keep-event').addEventListener('click', () => eventDeletion.close());
document.getElementById('event-deletion-confirmation').addEventListener('input', e => {
  document.querySelector('#event-deletion-form button[type="submit"]').disabled = e.target.value.trim().toLowerCase() !== 'cancel';
});
document.getElementById('event-deletion-form').addEventListener('submit', async e => {
  e.preventDefault();
  const draft = eventDraft;
  if (!draft?.event || !eventDraftIsCurrent(draft) || eventDeletion.dataset.busy
    || document.getElementById('event-deletion-confirmation').value.trim().toLowerCase() !== 'cancel') return;
  const event = draft.event;
  const status = document.getElementById('event-deletion-status');
  const submit = e.currentTarget.querySelector('button[type="submit"]');
  const keep = document.getElementById('keep-event');
  eventDeletion.dataset.busy = 'true';
  submit.disabled = keep.disabled = true;
  try {
    const canceled = event.status === 'Tentative' ? 'Canceled (Tentative)' : 'Canceled';
    await saveEventRecord({ ...event, status: canceled }, { original: event });
    eventDeletion.close();
    eventEditor.close();
    renderSavedEventCalendar();
    void renderCalendar();
  } catch (error) {
    console.warn('Unable to cancel the event:', error);
    status.textContent = 'Could not cancel the event. Check your connection and try again.';
  } finally {
    delete eventDeletion.dataset.busy;
    submit.disabled = keep.disabled = false;
  }
});

function renderCanceledEvents() {
  const list = document.getElementById('owner-canceled-events-list');
  if (!list || currentUser?.role !== 'super_admin') return;
  const canceled = getStoredArray(eventCacheKey()).filter(event => event.groupName === getEffectiveGroupName() && eventIsCanceled(event));
  list.replaceChildren();
  for (const event of canceled) {
    const timezone = event.timezone || currentEventCalendarTimezone();
    const lastDay = event.endDate || formatDateForTimezone(new Date(event.datetime), timezone);
    const deadline = eventDayOffset(lastDay, 29);
    if (new Date(localDateTimeToUTC(deadline + 'T00:00', timezone)).getTime() <= Date.now()) continue;
    const item = document.createElement('li');
    const restore = document.createElement('button');
    restore.type = 'button';
    restore.className = 'btn outline';
    restore.textContent = 'Restore';
    restore.setAttribute('aria-label', 'Restore ' + event.title);
    item.append(event.title, ' ', restore);
    list.append(item);
    restore.addEventListener('click', async () => {
      restore.disabled = true;
      const status = document.getElementById('owner-canceled-events-status');
      try {
        await saveEventRecord({ ...event, status: event.status === 'Canceled (Tentative)' ? 'Tentative' : 'Confirmed' }, { original: event });
        status.textContent = 'Event restored.';
        renderSavedEventCalendar();
        void renderCalendar();
        renderCanceledEvents();
      } catch (error) {
        console.warn('Unable to restore the event:', error);
        status.textContent = 'Could not restore the event. Try again.';
        restore.disabled = false;
      }
    });
  }
  if (!list.childElementCount) {
    const empty = document.createElement('li');
    empty.textContent = 'No canceled events available to restore for this group.';
    list.append(empty);
  }
}
document.getElementById('owner-canceled-events').addEventListener('toggle', e => {
  if (e.currentTarget.open) renderCanceledEvents();
});

function displayEventLocation(location) {
  const coordinates = /^([+-]?\d{1,3}(?:\.\d+)?)\s*,\s*([+-]?\d{1,3}(?:\.\d+)?)$/.exec(location.trim());
  if (!coordinates) return location;
  const latitude = Number(coordinates[1]);
  const longitude = Number(coordinates[2]);
  if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return location;
  const degrees = (value, positive, negative) => `${Math.abs(value).toFixed(3)}° ${value < 0 ? negative : positive}`;
  return `${degrees(latitude, 'N', 'S')}, ${degrees(longitude, 'E', 'W')}`;
}

async function copyEventLocation(value, button, label = 'Location') {
  if (!value.trim()) return;
  const status = button.closest('dialog')?.querySelector('[role="status"]') || document.getElementById('event-copy-status');
  try {
    await navigator.clipboard.writeText(value);
    status.textContent = label + ' copied.';
  } catch {
    status.textContent = 'Could not copy the ' + label.toLowerCase() + '.';
  }
  const message = status.textContent;
  setTimeout(() => {
    if (status.textContent === message) status.textContent = '';
  }, 2000);
}

document.getElementById('copy-event-location').addEventListener('click', e => {
  const { location, address } = eventForm.elements;
  void copyEventLocation([location.value.trim(), address.value.trim()].filter(Boolean).join('\n'), e.currentTarget);
});
document.getElementById('copy-event-address').addEventListener('click', e => {
  void copyEventLocation(eventForm.elements.address.value, e.currentTarget, 'Address');
});

// Editing can suggest details from past outings. New outings start with blank fields.
for (const fieldName of ['title', 'location', 'address']) {
  const field = eventForm.elements[fieldName];
  const suggestions = document.getElementById('event-' + fieldName + '-options');
  const update = () => {
    if (!eventDraft?.event) return;
    const value = normalizeChatParticipant(field.value);
    const kind = 'event-' + fieldName;
    const excluded = dismissedSuggestions(kind);
    const group = eventDraft.group;
    const recent = getStoredArray(eventCacheKey()).filter(event => event.groupName === group && !eventIsCanceled(event)
      && new Date(event.datetime).getTime() < Date.now()).sort((a, b) => new Date(b.datetime) - new Date(a.datetime));
    const choices = [...new Set(recent.map(event => event[fieldName]).filter(Boolean))];
    const choose = choice => {
      field.value = choice;
      field.dispatchEvent(new Event('input', { bubbles: true }));
      field.focus();
      suggestions.hidden = true;
    };
    const dismiss = choice => {
      dismissSuggestion(kind, choice);
      field.focus({ preventScroll: true });
      update();
    };
    suggestions.replaceChildren(...choices.filter(choice => {
      const key = normalizeChatParticipant(choice);
      return key.includes(value) && key !== value && !excluded.has(key);
    }).slice(0, 5).map(choice => suggestionRow(choice, choose, dismiss)));
    suggestions.hidden = !suggestions.childElementCount;
  };
  field.addEventListener('input', update);
  field.addEventListener('focus', () => {
    if (field.value) update();
  });
  const wrapper = field.closest('.event-name-field, .event-location-field');
  wrapper.addEventListener('focusout', e => {
    if (e.relatedTarget && e.relatedTarget !== field && !suggestions.contains(e.relatedTarget)) suggestions.hidden = true;
  });
  suggestions.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    e.preventDefault();
    field.focus();
    suggestions.hidden = true;
  });
  field.addEventListener('keydown', e => {
    if (suggestions.hidden) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      suggestions.hidden = true;
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      suggestions.querySelector('button')?.focus();
    }
  });
}

function openEventDirections(location) {
  const coordinate = displayEventLocation(location) !== location;
  const query = encodeURIComponent(location);
  const choices = [
    ['Apple Maps', 'https://maps.apple.com/directions?mode=driving&start=0&destination=' + query],
    ['Google Maps', 'https://www.google.com/maps/dir/?api=1&dir_action=navigate&destination=' + query],
    ['Waze', 'https://www.waze.com/ul?navigate=yes&' + (coordinate ? 'll=' : 'q=') + query]
  ];
  const options = document.getElementById('event-directions-options');
  options.replaceChildren(...choices.filter(([name]) => name !== 'Apple Maps' || !/Android/i.test(navigator.userAgent))
    .map(([label, url]) => {
      const link = document.createElement('a');
      link.className = 'btn outline';
      link.textContent = label;
      link.href = url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.addEventListener('click', () => eventDirections.close());
      return link;
    }));
  const copy = document.getElementById('event-directions-address');
  const label = coordinate ? 'Coordinates' : 'Address';
  copy.textContent = displayEventLocation(location);
  copy.title = 'Copy ' + label.toLowerCase();
  copy.setAttribute('aria-label', copy.title + ': ' + copy.textContent);
  copy.onclick = () => void copyEventLocation(location, copy, label);
  eventDirections.showModal();
}

function eventCalendarUtc(date) {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

function eventCalendarText(value) {
  return String(value || '').replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\r?\n/g, '\\n');
}

function foldEventCalendarLine(line) {
  const encoder = new TextEncoder();
  let rowBytes = 0;
  let folded = '';
  for (const character of line) {
    const bytes = encoder.encode(character).length;
    if (rowBytes + bytes > 75) {
      folded += '\r\n ';
      rowBytes = 1;
    }
    folded += character;
    rowBytes += bytes;
  }
  return folded;
}

function openEventCalendarExport(event) {
  const start = new Date(event.datetime).getTime();
  const options = document.getElementById('event-calendar-export-options');
  const status = document.getElementById('event-calendar-export-status');
  const valid = Boolean(event.datetime) && Number.isFinite(start);
  status.textContent = valid ? '' : 'This event has no scheduled date and time.';
  options.hidden = !valid;
  if (valid) {
    const dateStart = eventCalendarUtc(new Date(start));
    const dateEnd = eventCalendarUtc(new Date(start + 3 * 60 * 60 * 1000));
    const location = event.address?.trim() || event.location?.trim() || '';
    const rsvp = { going: 'Going', maybe: 'Maybe', not_going: 'Not Going' }[event.rsvps?.[currentUser?.authUserId]];
    const notes = [
      event.location && 'Location: ' + event.location,
      rsvp && 'Your RSVP: ' + rsvp,
      event.description,
      event.instructions && 'Instructions: ' + event.instructions
    ].filter(Boolean).join('\n');
    const file = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//GoWitness//Event Export//EN',
      'BEGIN:VEVENT', 'UID:' + eventCalendarText(event.id) + '@gowitness',
      'DTSTAMP:' + eventCalendarUtc(new Date()), 'DTSTART:' + dateStart, 'DTEND:' + dateEnd,
      'SUMMARY:' + eventCalendarText(event.title), 'LOCATION:' + eventCalendarText(location),
      'DESCRIPTION:' + eventCalendarText(notes), 'END:VEVENT', 'END:VCALENDAR'
    ].map(foldEventCalendarLine).join('\r\n') + '\r\n';
    if (eventCalendarDownloadUrl) URL.revokeObjectURL(eventCalendarDownloadUrl);
    eventCalendarDownloadUrl = URL.createObjectURL(new Blob([file], { type: 'text/calendar;charset=utf-8' }));
    options.querySelectorAll('[download]').forEach(link => { link.href = eventCalendarDownloadUrl; });
    const google = new URL('https://calendar.google.com/calendar/render');
    google.search = new URLSearchParams({
      action: 'TEMPLATE', text: event.title, dates: dateStart + '/' + dateEnd, location, details: notes
    });
    document.getElementById('event-calendar-google').href = google.href;
  }
  eventCalendarExport.showModal();
}
eventCalendarExport.addEventListener('close', () => {
  if (eventCalendarExport.open) return;
  if (eventCalendarDownloadUrl) URL.revokeObjectURL(eventCalendarDownloadUrl);
  eventCalendarDownloadUrl = '';
});

function renderEventAttendees(container, attendeeNames, event) {
  const rows = [
    ['going', 'Going'], ['maybe', 'Maybe'], ['not_going', 'Not Going']
  ].map(([key, label], index) => {
    const row = document.createElement('div');
    row.className = 'rsvp-attendance-row';
    const text = document.createElement('dd');
    const names = attendeeNames[key];
    const labelCell = document.createElement('dt');
    labelCell.textContent = label;
    text.textContent = names.join(', ') || '—';
    row.append(labelCell, text);

    if (index === 2) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'event-calendar-download';
      button.setAttribute('aria-label', `Add to calendar: ${event.title}`);
      button.setAttribute('aria-haspopup', 'dialog');
      button.title = 'Add to calendar';
      button.innerHTML = eventSvg('calendar-plus-icon');
      button.addEventListener('click', () => openEventCalendarExport(event));
      text.classList.add('event-attendance-with-calendar');
      text.append(button);
    }
    return row;
  });
  container.replaceChildren(...rows);
}

function updateEventCardRsvp(card, event, team) {
  const choices = { going: 'Going', maybe: 'Maybe', not_going: 'Not Going' };
  const currentId = currentUser?.authUserId;
  const selected = event.rsvps?.[currentId] || '';
  card.dataset.eventRsvp = selected;
  card.querySelectorAll('[data-rsvp]').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.rsvp === selected));
  });
  const pending = selected && readPendingEventRsvps().some(item => (
    String(item.eventId) === String(event.id) && String(item.userId) === String(currentId)
  ));
  const responseLabel = selected ? 'Your RSVP: ' + choices[selected] : 'Your RSVP: No response yet';
  card.querySelector('.event-response').textContent = pending ? responseLabel + ' · Waiting to sync' : responseLabel;
  const attendees = { going: [], maybe: [], not_going: [] };
  for (const { name, response } of event.sharedRsvps || []) {
    if (Object.hasOwn(attendees, response)) attendees[response].push(name || 'Member');
  }
  for (const [id, response] of Object.entries(event.rsvps || {})) {
    if (!attendees[response]) continue;
    const you = String(id) === String(currentId);
    const member = team.find(person => String(person.authUserId) === String(id));
    const name = you ? currentUser?.name : member?.name;
    if (name) attendees[response].push(you ? name + ' (you)' : name);
  }
  renderEventAttendees(card.querySelector('.rsvp-attendees'), attendees, event);
}

async function renderCalendar({ background = false, timezone } = {}) {
  if (!ensureUserSession()) return;

  const version = ++eventCalendarRefreshVersion;
  const userId = currentUser.authUserId;
  const group = getEffectiveGroupName();
  const rsvpRevision = eventRsvpRevision;
  const isCurrent = () => version === eventCalendarRefreshVersion
    && userId === currentUser?.authUserId && group === getEffectiveGroupName() && rsvpRevision === eventRsvpRevision;
  const groupTimezone = await (timezone ?? getEffectiveGroupTimezone());
  if (!isCurrent()) return;
  if (eventCalendarTimezone?.group !== group || eventCalendarTimezone?.timezone !== groupTimezone) {
    eventCalendarDate = formatDateForTimezone(new Date(), groupTimezone);
    const [year, month] = eventCalendarDate.split('-').map(Number);
    eventCalendarMonth = new Date(year, month - 1, 1);
  }
  eventCalendarTimezone = { group, timezone: groupTimezone };
  const savedEvents = await loadEventsFromSupabase(groupTimezone, isCurrent);
  if (isCurrent()) {
    if (background && !document.getElementById('tab-calendar').classList.contains('active')) {
      refreshEventCardUrgency();
    } else {
      renderEventCalendar(savedEvents, groupTimezone);
    }
    autofillChatLocation();
    if (document.getElementById('owner-canceled-events').open) renderCanceledEvents();
  }
}

function currentEventCalendarTimezone() {
  return (eventCalendarTimezone?.group === getEffectiveGroupName() && eventCalendarTimezone.timezone)
    || (currentUser?.role !== 'super_admin' && currentUser?.groupTimezone)
    || getBrowserTimezone();
}

// Month, date, view and filter changes reuse the latest saved catalog.
function renderSavedEventCalendar() {
  if (!currentUser) return;
  renderEventCalendar(getStoredArray(eventCacheKey()), currentEventCalendarTimezone());
}

function renderEventCalendar(savedEvents, groupTimezone) {
  const now = Date.now();
  const targetGroup = getEffectiveGroupName();
  eventBadgePreviewEvents = eventRulePreviewSamples(now, targetGroup, groupTimezone, currentUser.authUserId);
  const events = [...savedEvents, ...eventBadgePreviewEvents];
  const team = getStoredArray('evangelism_team');
  const list = document.getElementById('calendar-event-list');
  list.innerHTML = '';
  const groupEvents = events.filter(evt => evt.groupName === targetGroup && !eventIsCanceled(evt));

  // Sort by date ascending
  groupEvents.sort((a, b) => new Date(a.datetime) - new Date(b.datetime));
  const activeFilter = eventFilters[eventFilterIndex];
  const filteredGroupEvents = groupEvents.filter(evt => {
    if (!activeFilter.responses) return true;
    const response = evt.rsvps?.[currentUser.authUserId] || '';
    return activeFilter.responses.includes(response);
  });

  const eventCalendar = document.getElementById('event-calendar');
  const viewButton = document.getElementById('cycle-event-view');
  const isCalendarView = eventsView === 'calendar';
  if (eventCalendar) eventCalendar.hidden = !isCalendarView;
  if (viewButton) {
    const nextViewLabel = isCalendarView ? 'List view' : 'Calendar view';
    viewButton.setAttribute('aria-label', `Switch to ${nextViewLabel.toLowerCase()}`);
    viewButton.title = nextViewLabel;
    const label = viewButton.querySelector('.sr-only');
    if (label) label.textContent = nextViewLabel;
    viewButton.querySelector('use')?.setAttribute('href', isCalendarView ? '#calendar-icon' : '#bulleted-list-icon');
  }
  const eventsByDate = new Map();
  if (isCalendarView) {
    const year = eventCalendarMonth.getFullYear();
    const month = eventCalendarMonth.getMonth() + 1;
    const firstDay = eventDateKey(year, month, 1);
    const lastDay = eventDateKey(year, month, new Date(year, month, 0).getDate());
    for (const event of filteredGroupEvents) {
      const { start, end } = getEventTimeBounds(event, groupTimezone);
      if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) continue;
      const firstTeamDay = formatDateForTimezone(new Date(start), groupTimezone);
      const lastTeamDay = formatDateForTimezone(new Date(end - 1), groupTimezone);
      for (let key = firstTeamDay < firstDay ? firstDay : firstTeamDay;
        key <= lastDay && key <= lastTeamDay; key = eventDayOffset(key, 1)) {
        if (!eventsByDate.has(key)) eventsByDate.set(key, []);
        eventsByDate.get(key).push(event);
      }
    }
    renderEventCalendarCopy(eventsByDate, formatDateForTimezone(new Date(now), groupTimezone));
  }

  const upcomingEvents = isCalendarView
    ? eventsByDate.get(eventCalendarDate) || []
    : filteredGroupEvents.filter(evt => {
      const { start, end } = getEventTimeBounds(evt, groupTimezone);
      return Number.isFinite(start) && end > now;
    });

  const filterButton = document.getElementById('open-event-filter');
  const filterLabel = document.getElementById('event-filter-label');
  if (filterLabel) filterLabel.textContent = activeFilter.label;
  if (filterButton) {
    filterButton.title = 'Show next RSVP filter';
    filterButton.setAttribute('aria-label', `RSVP filter: ${activeFilter.label}. Show next filter`);
  }

  if (upcomingEvents.length === 0) {
    if (!isCalendarView || eventCalendarDate) {
      list.innerHTML = `<p class="empty-state">${isCalendarView ? 'No events on this day.' : 'No upcoming outings match this filter.'}</p>`;
    }
    refreshEventCardUrgency();
    return;
  }

  const rsvpOptions = [
    ['going', 'Going', 'check-icon'],
    ['maybe', 'Maybe', 'question-mark-icon'],
    ['not_going', 'Not Going', 'cross-mark-icon']
  ];
  for (const evt of upcomingEvents) {
    const { start, end } = getEventTimeBounds(evt, groupTimezone);
    const timezone = groupTimezone || evt.timezone;
    const eventDate = new Date(start);
    const startDay = formatDateForTimezone(eventDate, timezone);
    const lastDay = Number.isFinite(end) && end > start
      ? formatDateForTimezone(new Date(end - 1), timezone)
      : startDay;
    const weekday = eventDate.toLocaleDateString(undefined, { weekday: 'short', timeZone: timezone });
    const dateLabel = lastDay === startDay
      ? eventDate.toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone: timezone })
      : formatEventRange(startDay, lastDay);
    const clock = eventDate.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit', timeZone: timezone });
    const timezoneLabel = eventTimezoneLabel(eventDate, timezone, evt.timezone || timezone);
    const timeLabel = [clock, timezoneLabel].filter(Boolean).join(' ');
    const currentRsvp = evt.rsvps?.[currentUser.authUserId] || '';
    const statusLabel = evt.status === 'Tentative' ? 'Tentative' : 'Confirmed';
    const location = evt.location?.trim() || '';
    const address = evt.address?.trim() || '';
    const hostTeamName = evt.organizerTeamName || evt.groupName;
    const teamsLabel = evt.audienceMode === 'everyone' ? 'All teams'
      : [hostTeamName, ...(evt.invitedTeams || []).filter(name => name !== hostTeamName)].filter(Boolean).join(', ');
    const canEdit = !evt.previewOnly && (evt.canEdit ?? isLegacyEventLeader());
    const canRsvp = !evt.previewOnly && evt.canRsvp !== false;
    const card = document.createElement('article');
    card.className = 'event-card';
    card.dataset.eventId = String(evt.id);
    card.dataset.eventRsvp = currentRsvp;
    card.dataset.eventStartMs = String(start);
    card.dataset.eventEndMs = String(end);
    card.innerHTML = `
      <header class="event-header">
        <h3 class="event-title">${canEdit
          ? '<button type="button" class="event-title-button" aria-haspopup="dialog" title="Edit event">' + escapeHtml(evt.title) + '</button>'
          : escapeHtml(evt.title)}</h3>
        <span class="event-status-marker" role="img" aria-label="${statusLabel}" title="${statusLabel}">${eventSvg(eventStatusIcon(statusLabel))}</span>
      </header>
      <time class="event-time" datetime="${eventDate.toISOString()}">${escapeHtml(timeLabel)} · ${escapeHtml(weekday)}, <strong class="event-date">${escapeHtml(dateLabel)}</strong></time>
      <p class="event-countdown" hidden><span aria-hidden="true">!</span> <span class="event-countdown-label"></span></p>
      <div class="event-meeting"></div>
      ${evt.organizer ? '<p class="event-organizer">Organized by ' + escapeHtml(evt.organizer) + '</p>' : ''}
      ${teamsLabel ? '<p class="event-organizer">Teams: ' + escapeHtml(teamsLabel) + '</p>' : ''}
      ${evt.description ? '<p class="event-desc">' + escapeHtml(evt.description) + '</p>' : ''}
      ${evt.instructions ? '<p class="event-instructions">' + (canEdit
        ? '<button type="button" class="event-inline-action event-edit-instructions" title="Edit instructions" aria-haspopup="dialog">' + escapeHtml(evt.instructions) + '</button>'
        : escapeHtml(evt.instructions)) + '</p>' : ''}
      ${evt.previewOnly ? '<p class="event-preview-note">Preview sample</p>' : ''}
      ${end > now ? `<div class="rsvp-buttons" role="group" aria-label="RSVP for ${escapeHtml(evt.title)}">
        ${rsvpOptions.map(([key, label, icon]) => `<button type="button" class="rsvp-btn" data-rsvp="${key}" title="${label}" aria-label="${label}" aria-pressed="${currentRsvp === key}" ${canRsvp ? '' : 'disabled'}>${eventSvg(icon)}</button>`).join('')}
      </div>` : ''}
      <p class="event-response" aria-live="polite"></p>
      <dl class="rsvp-attendees"></dl>`;
    card.querySelector('.event-title-button')?.addEventListener('click', () => void openEventEditor(evt));
    card.querySelector('.event-edit-instructions')?.addEventListener('click', () => void openEventEditor(evt, 'instructions'));
    for (const [label, value] of [['Location', location], ['Address', address]]) {
      if (!value) continue;
      const displayed = displayEventLocation(value);
      const isCoordinates = displayed !== value;
      const copyLabel = isCoordinates ? 'Coordinates' : label;
      const row = document.createElement('p');
      row.className = 'event-meeting-row';
      const copyButton = document.createElement('button');
      copyButton.type = 'button';
      copyButton.className = 'event-inline-action event-copy-details';
      copyButton.title = 'Copy ' + copyLabel.toLowerCase();
      copyButton.setAttribute('aria-label', copyButton.title + ': ' + displayed);
      copyButton.append(document.createTextNode(displayed));
      copyButton.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>');
      copyButton.addEventListener('click', () => void copyEventLocation(
        label === 'Location' && !isCoordinates ? [location, address].filter(Boolean).join('\n') : value, copyButton, copyLabel));
      row.append(copyButton);
      if (!address || label === 'Address') {
        const pin = document.createElement('button');
        pin.type = 'button';
        pin.className = 'event-direction-button event-dialog-icon';
        pin.title = 'Get directions';
        pin.setAttribute('aria-label', 'Get directions to ' + displayed);
        pin.setAttribute('aria-haspopup', 'dialog');
        pin.innerHTML = eventSvg('map-pin-icon');
        pin.addEventListener('click', () => openEventDirections(value));
        row.append(pin);
      }
      card.querySelector('.event-meeting').append(row);
    }
    card.querySelectorAll('[data-rsvp]').forEach(button => {
      button.addEventListener('click', () => void window.setRSVP(String(evt.id), button.dataset.rsvp));
    });
    list.append(card);
    updateEventCardRsvp(card, evt, team);
  }
  refreshEventCardUrgency();
}

function renderEventCalendarCopy(eventsByDate, today) {
  const monthButton = document.getElementById('event-calendar-month');
  const days = document.getElementById('event-calendar-days');
  if (!monthButton || !days) return;
  monthButton.textContent = eventCalendarMonth.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  days.innerHTML = '';
  for (let index = 0; index < eventCalendarMonth.getDay(); index += 1) days.appendChild(document.createElement('span'));
  const nextMonth = new Date(eventCalendarMonth.getFullYear(), eventCalendarMonth.getMonth() + 1, 1);
  for (let date = new Date(eventCalendarMonth); date < nextMonth; date.setDate(date.getDate() + 1)) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const key = `${year}-${month}-${day}`;
    const count = eventsByDate.get(key)?.length || 0;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'calendar-day';
    button.dataset.date = key;
    button.setAttribute('aria-label', `${date.toLocaleDateString(undefined, { dateStyle: 'full' })}, ${count} event${count === 1 ? '' : 's'}`);
    button.setAttribute('aria-pressed', String(key === eventCalendarDate));
    if (key === today) button.setAttribute('aria-current', 'date');
    if (count) button.classList.add('active');
    button.innerHTML = `<span class="calendar-day-number">${date.getDate()}</span>${count ? `<span class="calendar-day-mark">• ${count}</span>` : ''}`;
    button.addEventListener('click', () => {
      eventCalendarDate = key;
      renderSavedEventCalendar();
      days.querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true });
    });
    days.appendChild(button);
  }
}

document.getElementById('open-event-filter')?.addEventListener('click', () => {
  eventFilterIndex = (eventFilterIndex + 1) % eventFilters.length;
  renderSavedEventCalendar();
});

document.getElementById('cycle-event-view')?.addEventListener('click', () => {
  eventsView = eventsView === 'calendar' ? 'list' : 'calendar';
  renderSavedEventCalendar();
});
for (const [id, offset] of [['previous-event-month', -1], ['next-event-month', 1]]) {
  document.getElementById(id)?.addEventListener('click', () => {
    eventCalendarMonth = new Date(eventCalendarMonth.getFullYear(), eventCalendarMonth.getMonth() + offset, 1);
    eventCalendarDate = '';
    renderSavedEventCalendar();
  });
}
document.getElementById('event-calendar-month')?.addEventListener('click', () => {
  eventCalendarDate = formatDateForTimezone(new Date(), currentEventCalendarTimezone());
  const [year, month] = eventCalendarDate.split('-').map(Number);
  eventCalendarMonth = new Date(year, month - 1, 1);
  renderSavedEventCalendar();
});
window.setRSVP = async function(eventId, status) {
  if (!currentUser?.authUserId || !['going', 'maybe', 'not_going'].includes(status)) return;
  const events = getStoredArray(eventCacheKey());
  const evt = events.find(e => String(e.id) === String(eventId));
  if (evt && evt.canRsvp !== false && evt.groupName === getEffectiveGroupName() && !eventIsCanceled(evt)) {
    if (!(getEventTimeBounds(evt, currentEventCalendarTimezone()).end > Date.now())) {
      refreshEventCardUrgency();
      return;
    }
    if (!evt.rsvps) evt.rsvps = {};
    if (evt.rsvps[currentUser.authUserId] === status) return;
    evt.confirmedRsvp ??= evt.rsvps[currentUser.authUserId] || '';
    evt.rsvps[currentUser.authUserId] = status;
    localStorage.setItem(eventCacheKey(), JSON.stringify(events));
    queueEventRsvp(evt.id, currentUser.authUserId, status);
    const card = [...document.querySelectorAll('#calendar-event-list .event-card')]
      .find(item => String(item.dataset.eventId) === String(evt.id));
    if (card) {
      updateEventCardRsvp(card, evt, getStoredArray('evangelism_team'));
      refreshEventCardUrgency();
      const activeFilter = eventFilters[eventFilterIndex];
      if (activeFilter.responses && !activeFilter.responses.includes(status)) {
        card.remove();
        if (!document.querySelector('#calendar-event-list .event-card')) {
          const empty = document.createElement('p');
          empty.className = 'empty-state';
          empty.textContent = eventsView === 'calendar' ? 'No events on this day.' : 'No events match this RSVP filter.';
          document.getElementById('calendar-event-list')?.append(empty);
        }
        refreshEventCardUrgency();
      }
    }
    // The card already reflects the local RSVP above. Re-rendering the entire
    // Events list after sync makes the page jump and loses the user's position.
    void syncPendingEventRsvps();
  }
};

document.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || document.querySelector('dialog:modal')) return;
  document.querySelector('.modal.active')?.classList.remove('active');
});

// --- RESOURCES MANAGEMENT ---
function localResourceAccess(viewer) {
  const globalManager = ['super_admin', 'super_owner'].includes(viewer.role);
  const primaryId = viewer.groupId || loadLocalGroupsFromStorage().find(team => team.name === viewer.groupName)?.id;
  return {
    globalManager,
    teams: primaryId ? [{
      id: primaryId,
      name: viewer.groupName,
      is_primary: true,
      is_member: true,
      can_manage: globalManager || ['owner', 'director', 'admin'].includes(viewer.role)
    }] : []
  };
}

function legacyResourceCatalog(viewer, records, mode) {
  const access = localResourceAccess(viewer);
  const groupsByName = new Map(loadLocalGroupsFromStorage().map(team => [team.name, team.id]));
  for (const team of access.teams) groupsByName.set(team.name, team.id);
  const joinedIds = new Set(access.teams.map(team => team.id));
  const data = new Map();
  records.forEach(record => {
    const teamId = record.group_id || groupsByName.get(record.groupName);
    const everyone = record.is_default || record.isDefault || record.audience_mode === 'everyone';
    const audience = record.audience_mode || (everyone ? 'everyone' : 'selected');
    const id = everyone ? record.default_key || record.defaultKey || record.id : record.id;
    const team = access.teams.find(team => team.id === teamId);
    const canEdit = access.globalManager || (!everyone && Boolean(team?.can_manage));
    const teamIds = record.team_ids || (everyone || !teamId ? [] : [teamId]);
    if (!everyone && !canEdit && !teamIds.some(id => joinedIds.has(id))) return;
    if (!data.has(id) || record.id === id) {
      data.set(id, {
        id: record.id, group_id: teamId, title: record.title, url: record.url,
        description: record.description || record.desc || '',
        audience_mode: audience,
        team_ids: teamIds,
        has_other_selected_teams: canEdit && audience === 'selected' && teamIds.some(id => !joinedIds.has(id)),
        defaultKey: record.default_key || record.defaultKey, can_edit: canEdit
      });
    }
  });
  return { ...access, mode, resources: [...data.values()] };
}

async function loadResourceCatalog(viewer) {
  const supabase = window.getSupabaseClient?.();
  if (!supabase) {
    return legacyResourceCatalog(viewer, getStoredArray('evangelism_resources'), 'local');
  }

  const { data, error } = await supabase.rpc('gowitness_resource_catalog');
  if (!error && Array.isArray(data?.resources) && Array.isArray(data.teams)) {
    const teams = data.teams.filter(team => team.is_member);
    return { globalManager: data.global_manager, teams, resources: data.resources, mode: 'hosted' };
  }
  if (error?.code === 'PGRST202') {
    // A preview can open existing links while the hosted schema is awaiting its migration.
    const { data: rows, error: readError } = await supabase.from('resources').select('*');
    if (readError && readError.code !== '42501') throw readError;
    return { ...legacyResourceCatalog(viewer, rows || [], 'legacy'), unavailable: Boolean(readError) };
  }
  throw error || new Error('The server returned no resource catalog.');
}

const resourceEditor = document.getElementById('resource-editor');
const resourceForm = document.getElementById('resource-form');
const resourceErrors = document.getElementById('resource-form-errors');
const resourceFormStatus = document.getElementById('resource-form-status');
const resourcesStatus = document.getElementById('resources-status');
const resourceDeleteButton = document.getElementById('delete-resource');
let resourceDraft = null;
let resourceStatusTimer;

let resourceCatalog = null;
let resourceCatalogUser = null;
let resourceCatalogRequest = 0;
let resourceFilter = null;

function resourceWebUrl(value) {
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : '';
  } catch {
    return '';
  }
}

function resourceAction(label, icon, url = '') {
  const action = document.createElement(url ? 'a' : 'button');
  action.className = 'resource-action';
  action.title = label;
  action.setAttribute('aria-label', label);
  action.innerHTML = eventSvg(icon);
  if (url) {
    action.href = url;
    action.target = '_blank';
    action.rel = 'noopener noreferrer';
  } else {
    action.type = 'button';
  }
  return action;
}

function showResourceStatus(message) {
  clearTimeout(resourceStatusTimer);
  resourcesStatus.textContent = message;
  resourceStatusTimer = setTimeout(() => { resourcesStatus.textContent = ''; }, 2500);
}

async function copyResourceLink(url) {
  try {
    await navigator.clipboard.writeText(url);
    showResourceStatus('Link copied.');
  } catch {
    showResourceStatus('Could not copy the link.');
  }
}

async function shareResourceLink(title, url) {
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ title, url });
      return;
    } catch (error) {
      if (error.name === 'AbortError') return;
    }
  }
  await copyResourceLink(url);
}

function resourceCard(resource) {
  const card = document.createElement('li');
  card.className = 'resource-card';
  const heading = document.createElement('div');
  heading.className = 'resource-card-heading';
  const title = document.createElement('h2');
  const url = resourceWebUrl(resource.url);
  if (resource.can_edit) {
    const edit = document.createElement('button');
    edit.className = 'resource-card-title';
    edit.type = 'button';
    edit.textContent = resource.title;
    edit.title = 'Edit resource';
    edit.setAttribute('aria-haspopup', 'dialog');
    edit.addEventListener('click', () => openResourceEditor(resource));
    title.append(edit);
  } else if (url) {
    const link = document.createElement('a');
    link.className = 'resource-card-title';
    link.textContent = resource.title;
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    title.append(link);
  } else {
    title.className = 'resource-card-title';
    title.textContent = resource.title;
  }
  heading.append(title);

  if (url) {
    const actions = document.createElement('div');
    actions.className = 'resource-card-actions';
    const open = resourceAction('Open link', 'external-link-icon', url);
    const copy = resourceAction('Copy link', 'copy-icon');
    const share = resourceAction('Share resource', 'share-icon');
    copy.addEventListener('click', () => void copyResourceLink(url));
    share.addEventListener('click', () => void shareResourceLink(resource.title, url));
    actions.append(open, copy, share);
    heading.append(actions);
  }

  card.append(heading);
  if (resource.description) {
    const description = document.createElement('p');
    description.className = 'resource-description';
    description.textContent = resource.description;
    card.append(description);
  }
  return card;
}

function resourceTeamCheckbox(team, name, checked) {
  const label = document.createElement('label');
  label.className = 'home-team-filter-option';
  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.name = name;
  checkbox.value = team.id;
  checkbox.checked = checked;
  const text = document.createElement('span');
  text.className = 'home-team-filter-option-name';
  text.textContent = team.name;
  label.append(checkbox, text);
  return label;
}

function showResourceCards() {
  const list = document.getElementById('resource-list');
  const catalog = resourceCatalog;
  const filter = resourceFilter;
  let resources = catalog?.resources || [];
  if (filter) {
    resources = resources.filter(resource => resource.audience_mode === 'everyone'
      ? filter.everyone
      : resource.team_ids.some(teamId => filter.teams.has(teamId)));
  }
  if (resources.length) {
    list.replaceChildren(...resources.map(resourceCard));
  } else {
    const empty = document.createElement('li');
    empty.className = 'empty-state';
    empty.textContent = 'No resources available.';
    list.replaceChildren(empty);
  }

  const filterLabel = document.getElementById('resource-filter-label');
  const count = filter ? catalog?.teams.filter(team => filter.teams.has(team.id)).length || 0 : 0;
  filterLabel.textContent = !filter ? 'All resources'
    : count === 0 ? (filter.everyone ? 'App-wide' : 'No teams')
      : count === 1 ? '1 team' : count + ' teams';
}

async function renderResources() {
  if (!ensureUserSession()) return;
  const viewer = currentUser;
  const userId = viewer.authUserId || viewer.email;
  const request = ++resourceCatalogRequest;
  if (resourceCatalogUser !== userId) {
    resourceCatalog = null;
    resourceFilter = null;
    resourceCatalogUser = userId;
    document.getElementById('add-resource').hidden = true;
    showResourceCards();
  }
  try {
    const data = await loadResourceCatalog(viewer);
    if (viewer !== currentUser || request !== resourceCatalogRequest) return;
    resourceCatalog = data;
    document.getElementById('add-resource').hidden = !canCreateResource();
    document.getElementById('resource-load-status').textContent = data.unavailable
      ? 'Resources need a database update to load.' : '';
    showResourceCards();
  } catch (error) {
    if (viewer !== currentUser || request !== resourceCatalogRequest) return;
    resourceCatalog = null;
    document.getElementById('add-resource').hidden = true;
    document.getElementById('resource-load-status').textContent = 'Resources are temporarily unavailable.';
    showResourceCards();
    console.warn('Unable to load resources:', error.message);
  }
}

function canCreateResource() {
  return Boolean(resourceCatalog?.globalManager || resourceCatalog?.teams.some(team => team.can_manage));
}

const resourceFilterDialog = document.getElementById('resource-filter-dialog');
const resourceFilterForm = document.getElementById('resource-filter-form');
const resourceFilterTeams = document.getElementById('resource-filter-teams');
const resourceFilterSearch = document.getElementById('resource-filter-search');

document.getElementById('resource-filter-button').addEventListener('click', async () => {
  if (!resourceCatalog) await renderResources();
  if (!resourceCatalog || resourceFilterDialog.open) return;
  resourceFilterForm.elements.everyone.checked = Boolean(resourceFilter?.everyone);
  resourceFilterSearch.value = '';
  document.getElementById('resource-filter-empty').hidden = true;
  resourceFilterTeams.replaceChildren(...resourceCatalog.teams.map(team =>
    resourceTeamCheckbox(team, 'team', Boolean(resourceFilter?.teams.has(team.id)))
  ));
  resourceFilterDialog.showModal();
});

resourceFilterSearch.addEventListener('input', () => {
  const query = resourceFilterSearch.value.trim().toLocaleLowerCase();
  for (const team of resourceFilterTeams.children) {
    team.hidden = !team.textContent.toLocaleLowerCase().includes(query);
  }
  document.getElementById('resource-filter-empty').hidden = !query || Boolean(resourceFilterTeams.querySelector(':not([hidden]).home-team-filter-option'));
});

document.getElementById('resource-filter-show-all').addEventListener('click', () => applyResourceFilter(null));
document.getElementById('resource-filter-cancel').addEventListener('click', () => resourceFilterDialog.close());
resourceFilterForm.addEventListener('submit', event => {
  event.preventDefault();
  const selected = new FormData(resourceFilterForm);
  const teams = new Set(selected.getAll('team'));
  const everyone = selected.has('everyone');
  applyResourceFilter(everyone || teams.size ? { everyone, teams } : null);
});

function applyResourceFilter(filter) {
  resourceFilter = filter;
  resourceFilterDialog.close();
  showResourceCards();
}

function getResourceHostTeam() {
  const teams = resourceCatalog.teams.filter(team => team.can_manage);
  const activeTeam = teams.find(team => team.name === getEffectiveGroupName());
  return activeTeam || teams.find(team => team.is_primary) || teams[0];
}

function openResourceEditor(resource = null) {
  if (resourceEditor.open || (resource ? !resource.can_edit : !canCreateResource())) return;

  const { teams, globalManager, mode } = resourceCatalog;
  const hostTeam = resource ? null : getResourceHostTeam();
  resourceDraft = {
    resource, hostTeamId: hostTeam?.id || null, user: currentUser, mode,
    id: resource?.id || 'res_' + crypto.randomUUID()
  };
  resourceForm.reset();
  resourceFormStatus.textContent = '';
  document.getElementById('resource-editor-title').textContent = resource ? 'Edit resource' : 'Add resource';
  resourceDeleteButton.hidden = !resource;

  const { title, url, description, visibility } = resourceForm.elements;
  if (resource) {
    title.value = resource.title;
    url.value = resource.url;
    description.value = resource.description;
  }
  for (const option of visibility.options) {
    if (option.value === 'everyone') option.disabled = !globalManager;
    if (option.value === 'all_my_teams') option.disabled = !teams.some(team => team.is_member) && resource?.audience_mode !== 'all_my_teams';
    if (option.value === 'selected') option.disabled = teams.length === 0
      && resource?.audience_mode !== 'selected';
  }
  visibility.value = resource?.audience_mode || (hostTeam ? 'selected' : 'everyone');
  const selection = new Set(resource ? resource.team_ids : hostTeam ? [hostTeam.id] : []);
  document.getElementById('resource-team-choices').replaceChildren(...teams.map(team =>
    resourceTeamCheckbox(team, 'resourceTeam', selection.has(team.id))
  ));
  document.getElementById('resource-other-teams').hidden = !resource?.has_other_selected_teams;
  updateResourceTeamChoices();
  resourceEditor.showModal();
}

function updateResourceTeamChoices() {
  document.getElementById('resource-teams-field').hidden = resourceForm.elements.visibility.value !== 'selected';
}

resourceForm.elements.visibility.addEventListener('change', updateResourceTeamChoices);
document.getElementById('add-resource').addEventListener('click', () => openResourceEditor());
document.getElementById('close-resource-editor').addEventListener('click', () => resourceEditor.close());
resourceEditor.addEventListener('cancel', event => {
  if (resourceEditor.dataset.busy) event.preventDefault();
});
resourceEditor.addEventListener('close', () => {
  resourceDraft = null;
});

function canSaveResource() {
  return resourceDraft?.user === currentUser && !resourceEditor.dataset.busy;
}

async function submitResourceChange(write, failureMessage) {
  if (resourceDraft.mode === 'legacy') {
    resourceFormStatus.textContent = 'The database needs the resource sharing update before resources can be changed.';
    return;
  }
  resourceEditor.dataset.busy = 'true';
  resourceForm.inert = true;
  resourceFormStatus.textContent = '';
  try {
    await write();
    resourceEditor.close();
    await renderResources();
  } catch (error) {
    resourceFormStatus.textContent = error.code === '42501'
      ? 'Your access has changed. Reopen Resources and try again.' : failureMessage;
    console.warn(failureMessage, error.message);
  } finally {
    delete resourceEditor.dataset.busy;
    resourceForm.inert = false;
  }
}
resourceForm.addEventListener('submit', async event => {
  event.preventDefault();
  if (!canSaveResource()) return;

  const { title, url, description, visibility } = resourceForm.elements;
  const { resource, hostTeamId, id, mode } = resourceDraft;
  const cleanTitle = title.value.replace(/[^\p{L}\p{M}\p{N} .·]/gu, '').trim();
  const cleanDescription = description.value.replace(/[^\p{L}\p{M}\p{N} .·\n]/gu, '').trim();
  const cleanUrl = resourceWebUrl(url.value);
  const checkedTeams = new FormData(resourceForm).getAll('resourceTeam');
  const audience = visibility.value;

  for (const field of resourceForm.querySelectorAll('[aria-invalid]')) clearResourceFieldError(field);
  const errors = [
    [title, !cleanTitle ? 'Enter a title.' : containsBlockedText(title.value) ? 'Remove the blocked terms from the title.' : ''],
    [url, cleanUrl ? '' : 'Enter a link that starts with https:// or http://.'],
    [description, containsBlockedText(description.value) ? 'Remove the blocked terms from the description.' : ''],
    [visibility, !audience ? 'Choose who can see the resource.'
      : audience === 'selected' && !checkedTeams.length && !resource?.has_other_selected_teams ? 'Select at least one team.' : '']
  ].filter(([, message]) => message);

  if (errors.length) {
    for (const [field, message] of errors) {
      const item = document.createElement('li');
      item.id = field.id + '-error';
      item.textContent = message;
      resourceErrors.append(item);
      field.setAttribute('aria-invalid', 'true');
      field.setAttribute('aria-describedby', item.id);
    }
    errors[0][0].focus();
    return;
  }

  await submitResourceChange(async () => {
    if (mode === 'hosted') {
      const { error } = await window.getSupabaseClient().rpc('gowitness_save_resource', {
        p_id: id, p_edit: Boolean(resource), p_host_team: hostTeamId,
        p_title: cleanTitle, p_url: cleanUrl, p_description: cleanDescription,
        p_audience: audience, p_team_ids: audience === 'selected' ? checkedTeams : []
      });
      if (error) throw error;
      return;
    }
    const joinedIds = new Set(resourceCatalog.teams.map(team => team.id));
    const retainedTeams = resource?.audience_mode === 'selected'
      ? resource.team_ids.filter(id => !joinedIds.has(id)) : [];
    const teamIds = audience === 'selected' ? [...checkedTeams, ...retainedTeams] : audience === 'everyone' ? []
      : resource?.audience_mode === audience ? resource.team_ids
        : resourceCatalog.teams.filter(team => team.is_member).map(team => team.id);
    const records = getStoredArray('evangelism_resources').filter(row =>
      row.id !== id && !(resource?.audience_mode === 'everyone' && row.defaultKey && row.defaultKey === resource.defaultKey)
    );
    records.unshift({
      id, group_id: resource ? resource.group_id : hostTeamId, title: cleanTitle, url: cleanUrl,
      description: cleanDescription, audience_mode: audience, team_ids: teamIds
    });
    localStorage.setItem('evangelism_resources', JSON.stringify(records));
  }, 'Could not save the resource. Try again.');
});

function clearResourceFieldError(field) {
  document.getElementById(field.id + '-error')?.remove();
  field.removeAttribute('aria-invalid');
  field.removeAttribute('aria-describedby');
}

resourceForm.addEventListener('input', event => {
  const field = event.target.name === 'resourceTeam' ? resourceForm.elements.visibility : event.target;
  clearResourceFieldError(field);
  resourceFormStatus.textContent = '';
});
resourceForm.addEventListener('reset', () => {
  for (const field of resourceForm.querySelectorAll('[aria-invalid]')) clearResourceFieldError(field);
});

resourceDeleteButton.addEventListener('click', async () => {
  if (!canSaveResource() || !resourceDraft.resource || !confirm('Delete this resource?')) return;
  const { id, mode, resource } = resourceDraft;
  await submitResourceChange(async () => {
    if (mode === 'hosted') {
      const { error } = await window.getSupabaseClient().rpc('gowitness_delete_resource', { p_id: id });
      if (error) throw error;
      return;
    }
    const records = getStoredArray('evangelism_resources').filter(row =>
      row.id !== id && !(resource.defaultKey && row.defaultKey === resource.defaultKey)
    );
    localStorage.setItem('evangelism_resources', JSON.stringify(records));
  }, 'Could not delete the resource. Try again.');
});

// --- TEAM MANAGEMENT (DIRECTOR & ADMIN LEVEL) ---
document.getElementById('rename-team-form').addEventListener('submit', async (e) => {
  e.preventDefault();

  const isDirectorView = currentUser && currentUser.role === 'super_admin' && getStoredArray('evangelism_team').some(member => (
    member.role === 'director' && member.groupName === activeGroupName
  ));
  if (!currentUser || (currentUser.role !== 'director' && !isDirectorView && currentUser.role !== 'super_admin')) {
    alert('Only the team director or system admin can change group settings.');
    return;
  }

  const oldName = getEffectiveGroupName();
  const newName = document.getElementById('team-name').value.trim();
  const newTimezone = document.getElementById('team-timezone').value;
  if (!newName || (!newTimezone && newName === oldName)) return;

  const currentTimezone = await getEffectiveGroupTimezone();
  if (newTimezone !== currentTimezone && !['director', 'super_admin'].includes(currentUser.role)) {
    alert('Only the team director or system admin can change the group timezone.');
    return;
  }

  const supabase = window.getSupabaseClient ? window.getSupabaseClient() : null;
  let currentGroupId = currentUser.role !== 'super_admin' && currentUser.groupId
    ? currentUser.groupId
    : null;
  if (supabase && !currentGroupId) {
    const { data: currentGroups, error: groupLookupError } = await supabase
      .from('groups')
      .select('id')
      .eq('name', oldName)
      .limit(1);
    if (groupLookupError) {
      console.warn('Current group lookup failed:', groupLookupError.message);
      alert('Unable to find this group. No changes were made.');
      return;
    }
    currentGroupId = currentGroups && currentGroups.length ? currentGroups[0].id : null;
  }
  if (!currentGroupId) currentGroupId = await getEffectiveGroupIdAsync();

  if (newName !== oldName) {
    let duplicateGroupExists = false;
    if (supabase) {
      const { data: matchingGroups, error: groupLookupError } = await supabase
        .from('groups')
        .select('id')
        .eq('name', newName)
        .limit(1);
      duplicateGroupExists = !groupLookupError && matchingGroups && matchingGroups.some(group => group.id !== currentGroupId);
    } else {
      const localTeam = getStoredArray('evangelism_team');
      duplicateGroupExists = localTeam.some(member => member.groupName === newName && member.groupName !== oldName);
    }

    if (duplicateGroupExists) {
      alert('A team with that name already exists.');
      return;
    }
  }

  if (supabase) {
    const groupId = currentGroupId;
    const groupUpdate = { name: newName };
    if (['director', 'super_admin'].includes(currentUser.role)) {
      groupUpdate.timezone = newTimezone;
    }
    const { data: updatedGroup, error } = await supabase
      .from('groups')
      .update(groupUpdate)
      .eq('id', groupId)
      .select('id')
      .maybeSingle();

    if (error || !updatedGroup) {
      if (error) console.warn('Team rename failed:', error.message);
      else console.warn('Team rename matched no group:', groupId);
      alert('Unable to change the team name. It may already be in use.');
      return;
    }
  }

  ['evangelism_team', 'evangelism_logs', eventCacheKey(), 'evangelism_resources', 'evangelism_team_photos'].forEach(key => {
    const records = getStoredArray(key).map(record => (
      record.groupName === oldName ? { ...record, groupName: newName } : record
    ));
    localStorage.setItem(key, JSON.stringify(records));
  });

  const cachedGroupIds = JSON.parse(localStorage.getItem('evangelism_group_ids') || '{}');
  cachedGroupIds[newName] = currentGroupId;
  delete cachedGroupIds[oldName];
  localStorage.setItem('evangelism_group_ids', JSON.stringify(cachedGroupIds));

  const localCategories = JSON.parse(localStorage.getItem('evangelism_needgod_groups') || '{}');
  if (Object.prototype.hasOwnProperty.call(localCategories, oldName)) {
    localCategories[newName] = localCategories[oldName];
    delete localCategories[oldName];
    localStorage.setItem('evangelism_needgod_groups', JSON.stringify(localCategories));
  }
  const localCountries = JSON.parse(localStorage.getItem('evangelism_group_countries') || '{}');
  if (Object.prototype.hasOwnProperty.call(localCountries, oldName)) {
    localCountries[newName] = localCountries[oldName];
    delete localCountries[oldName];
    localStorage.setItem('evangelism_group_countries', JSON.stringify(localCountries));
  }

  if (currentUser.role === 'director') currentUser.groupName = newName;
  if (currentUser.role === 'super_admin') {
    localStorage.setItem('evangelism_active_group', newName);
  }
  activeGroupName = newName;
  if (['director', 'super_admin'].includes(currentUser.role)) {
    await setEffectiveGroupTimezone(newTimezone);
  }
  groupBadge.textContent = currentUser.role === 'super_admin' ? `${newName} (Admin View)` : newName;
  document.getElementById('team-name').value = newName;
  populateTimezoneSelect('team-timezone', newTimezone);
  await refreshChatDateDefault(true);

  await renderTeam();
  renderEvangelistCheckboxes();
  await renderLogs();
  await renderCalendar();
  await Promise.all([renderWitnessesToday(), renderWitnessesToday('yesterday')]);
  await renderResources();
  alert(`Group settings updated successfully for "${newName}".`);
});

let memberLinkCandidates = [];
let memberLinkCandidatesGroup = '';
let memberLinkCandidatesLoaded = false;
let memberLinkCandidatesPromise = null;
let memberLinkCandidatesPromiseGroup = '';
let selectedLegacyParticipantName = '';
let selectedLegacyParticipantGroup = '';

function isAuthUserId(value) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(value || '').trim());
}

async function loadChatParticipantRows(supabase, groupId) {
  const rows = [];
  const pageSize = 500;

  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await supabase
      .from('chat_logs')
      .select('id, evangelists')
      .eq('group_id', groupId)
      .order('id')
      .range(offset, offset + pageSize - 1);
    if (error) throw new Error(error.message);

    const page = data || [];
    rows.push(...page);
    if (page.length < pageSize) return rows;
  }
}

function getLegacyParticipantCandidates(logRows, team, groupId, groupName) {
  const groupMembers = team.filter(member => member.groupId
    ? String(member.groupId) === String(groupId)
    : member.groupName === groupName);
  const knownParticipants = new Set(groupMembers.flatMap(member => [
    normalizeChatParticipant(member.name),
    normalizeChatParticipant(member.authUserId)
  ]).filter(Boolean));
  const candidates = new Map();

  logRows.forEach(log => {
    (log.evangelists || []).forEach(participant => {
      const name = String(participant || '').trim().replace(/\s+/g, ' ');
      const key = normalizeChatParticipant(name);
      if (!key || knownParticipants.has(key) || isAuthUserId(name) || candidates.has(key)) return;
      candidates.set(key, name);
    });
  });

  return Array.from(candidates.values()).sort((first, second) => first.localeCompare(second));
}

async function refreshMemberLinkCandidates() {
  const groupName = getEffectiveGroupName();
  if (!groupName) return;

  if (memberLinkCandidatesGroup !== groupName) {
    memberLinkCandidatesGroup = groupName;
    memberLinkCandidates = [];
    memberLinkCandidatesLoaded = false;
  }
  if (memberLinkCandidatesLoaded) return;
  if (memberLinkCandidatesPromise && memberLinkCandidatesPromiseGroup === groupName) {
    return memberLinkCandidatesPromise;
  }

  memberLinkCandidatesPromiseGroup = groupName;
  const request = (async () => {
    const groupId = await getEffectiveGroupIdAsync();
    const team = await loadTeamDataFromSupabase();
    const localRows = getStoredArray('evangelism_logs')
      .filter(log => log.groupName === groupName)
      .map(log => ({ id: log.id, evangelists: log.evangelists || [] }));
    let rows = localRows;
    const supabase = window.getSupabaseClient ? window.getSupabaseClient() : null;

    if (supabase) {
      try {
        rows = await loadChatParticipantRows(supabase, groupId);
      } catch (error) {
        console.warn('Unable to load chat participant suggestions:', error);
      }
    }

    if (getEffectiveGroupName() !== groupName) return;
    memberLinkCandidates = getLegacyParticipantCandidates(rows, team, groupId, groupName);
    memberLinkCandidatesLoaded = true;
  })();
  memberLinkCandidatesPromise = request;

  try {
    await request;
  } finally {
    if (memberLinkCandidatesPromise === request) {
      memberLinkCandidatesPromise = null;
      memberLinkCandidatesPromiseGroup = '';
    }
  }
}

function renderMemberLinkSuggestions() {
  const input = document.getElementById('member-name');
  const list = document.getElementById('member-link-suggestions');
  const query = normalizeChatParticipant(input.value);
  list.replaceChildren();

  if (selectedLegacyParticipantName || query.length < 2) {
    list.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    return;
  }

  const matches = memberLinkCandidates.filter(name => normalizeChatParticipant(name).includes(query));
  matches.forEach(name => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'location-suggestion member-link-suggestion';
    button.setAttribute('role', 'option');
    button.dataset.legacyName = name;

    const nameLabel = document.createElement('span');
    nameLabel.textContent = name;
    const actionLabel = document.createElement('span');
    actionLabel.className = 'member-link-suggestion-action';
    actionLabel.textContent = ' Link Member';
    button.append(nameLabel, actionLabel);
    list.appendChild(button);
  });

  list.hidden = matches.length === 0;
  input.setAttribute('aria-expanded', matches.length ? 'true' : 'false');
}

function renderMemberLinkSelection() {
  const selection = document.getElementById('member-link-selection');
  selection.replaceChildren();
  selection.hidden = !selectedLegacyParticipantName;
  if (!selectedLegacyParticipantName) return;

  selection.appendChild(document.createTextNode(`Existing chats for "${selectedLegacyParticipantName}" will be linked. `));
  const clearButton = document.createElement('button');
  clearButton.type = 'button';
  clearButton.className = 'member-link-clear';
  clearButton.textContent = 'Remove link';
  selection.appendChild(clearButton);
}

document.getElementById('member-name').addEventListener('input', () => {
  renderMemberLinkSuggestions();
  if (normalizeChatParticipant(document.getElementById('member-name').value).length >= 2
      && !memberLinkCandidatesLoaded) {
    refreshMemberLinkCandidates()
      .then(renderMemberLinkSuggestions)
      .catch(error => console.warn('Unable to prepare member-link suggestions:', error));
  }
});

document.getElementById('member-link-suggestions').addEventListener('click', event => {
  const suggestion = event.target.closest('.member-link-suggestion');
  if (!suggestion) return;

  selectedLegacyParticipantName = suggestion.dataset.legacyName;
  selectedLegacyParticipantGroup = getEffectiveGroupName();
  document.getElementById('member-name').value = selectedLegacyParticipantName;
  document.getElementById('member-link-suggestions').hidden = true;
  document.getElementById('member-name').setAttribute('aria-expanded', 'false');
  renderMemberLinkSelection();
});

document.getElementById('member-link-selection').addEventListener('click', event => {
  if (!event.target.closest('.member-link-clear')) return;
  selectedLegacyParticipantName = '';
  selectedLegacyParticipantGroup = '';
  renderMemberLinkSelection();
  renderMemberLinkSuggestions();
});

async function linkLegacyChatParticipants(supabase, groupId, legacyName, authUserId) {
  let linkedCount = 0;
  const legacyKey = normalizeChatParticipant(legacyName);

  try {
    const rows = await loadChatParticipantRows(supabase, groupId);
    for (const log of rows) {
      const participants = Array.isArray(log.evangelists) ? log.evangelists : [];
      if (!participants.some(participant => normalizeChatParticipant(participant) === legacyKey)) continue;

      const updatedParticipants = mergeEvangelistNames(participants.map(participant =>
        normalizeChatParticipant(participant) === legacyKey ? authUserId : String(participant)
      ));
      const { data: updatedRows, error } = await supabase
        .from('chat_logs')
        .update({ evangelists: updatedParticipants, updated_at: new Date().toISOString() })
        .eq('id', log.id)
        .eq('group_id', groupId)
        .select('id');
      if (error) return { linkedCount, error: new Error(error.message) };
      if (!updatedRows || updatedRows.length !== 1) {
        return { linkedCount, error: new Error(`Chat log ${log.id} could not be updated.`) };
      }

      linkedCount += 1;
      const cachedLogs = getStoredArray('evangelism_logs');
      const cachedIndex = cachedLogs.findIndex(cachedLog => String(cachedLog.id) === String(log.id));
      if (cachedIndex !== -1) {
        cachedLogs[cachedIndex].evangelists = mergeEvangelistNames(
          (cachedLogs[cachedIndex].evangelists || []).map(participant =>
            normalizeChatParticipant(participant) === legacyKey ? authUserId : String(participant)
          )
        );
        localStorage.setItem('evangelism_logs', JSON.stringify(cachedLogs));
      }
    }

    return { linkedCount, error: null };
  } catch (error) {
    return { linkedCount, error };
  }
}

document.getElementById('add-member-form').addEventListener('submit', async (e) => {
  e.preventDefault();

  if (!currentUser || !['super_admin', 'director', 'admin'].includes(currentUser.role)) {
    alert('Only team leaders can add members.');
    return;
  }

  const targetGroup = getEffectiveGroupName();
  const newMemberName = document.getElementById('member-name').value.trim();
  const newMemberEmail = document.getElementById('member-email').value;
  const newMemberRole = document.getElementById('member-role').value;
  const legacyNameToLink = selectedLegacyParticipantName;
  const supabase = window.getSupabaseClient ? window.getSupabaseClient() : null;

  if (currentUser.role === 'admin' && newMemberRole !== 'member') {
    alert('Administrators can only add basic members.');
    return;
  }
  if (legacyNameToLink && !supabase) {
    alert('Linking previous chats requires an active connection. Please reconnect before adding this member.');
    return;
  }
  if (legacyNameToLink && selectedLegacyParticipantGroup !== targetGroup) {
    alert('The active group changed after you selected this name. Please select a suggestion for the current group.');
    selectedLegacyParticipantName = '';
    selectedLegacyParticipantGroup = '';
    renderMemberLinkSelection();
    return;
  }

  const newMember = {
    authUserId: '',
    name: newMemberName,
    email: newMemberEmail,
    role: newMemberRole,
    groupName: targetGroup
  };

  let memberNotice = '';
  let linkNotice = '';

  // Try to save to Supabase first
  if (supabase) {
    try {
      let { data: groupRows, error: groupLookupError } = await supabase
        .from('groups')
        .select('id')
        .eq('name', targetGroup)
        .limit(1);

      if (groupLookupError) throw new Error(groupLookupError.message);

      let groupId = groupRows && groupRows.length ? groupRows[0].id : null;

      if (!groupId) {
        const groupTimezone = await getEffectiveGroupTimezone();
        const { data: insertedGroup, error: insertGroupError } = await supabase
          .from('groups')
          .insert([{ id: generateGroupId(), name: targetGroup, timezone: groupTimezone }])
          .select('id');

        if (insertGroupError) {
          throw new Error(insertGroupError.message);
        } else if (insertedGroup && insertedGroup[0]) {
          groupId = insertedGroup[0].id;
        }
      }

      if (!groupId) throw new Error('The selected team could not be found.');
      newMember.groupId = groupId;

      if (!window.createAuthUserForInvite) {
        throw new Error('Authentication setup is not available.');
      }

      const authResult = await window.createAuthUserForInvite(newMemberEmail);
      if (!authResult.ok) {
        throw new Error(`Authentication user could not be created: ${authResult.message}`);
      }

      const authUserId = authResult.data.user.id;
      newMember.authUserId = authUserId;

      const { error: insertError } = await supabase
        .from('users')
        .insert([{
          auth_user_id: authUserId,
          full_name: newMemberName,
          email: newMemberEmail,
          role: newMemberRole,
          group_id: groupId
        }]);

      if (insertError) {
        throw new Error(insertError.message);
      } else {
        console.log('User saved to Supabase:', authUserId);
        if (legacyNameToLink) {
          const linkResult = await linkLegacyChatParticipants(
            supabase,
            groupId,
            legacyNameToLink,
            authUserId
          );
          if (linkResult.error) {
            console.warn('Unable to link existing chat participants:', linkResult.error);
            const linkedChatLabel = linkResult.linkedCount === 1 ? 'chat' : 'chats';
            linkNotice = `Member added, but linking chats for "${legacyNameToLink}" stopped after ${linkResult.linkedCount} ${linkedChatLabel}: ${linkResult.error.message}`;
          } else if (linkResult.linkedCount) {
            const linkedChatLabel = linkResult.linkedCount === 1 ? 'chat' : 'chats';
            linkNotice = `Linked ${linkResult.linkedCount} previous ${linkedChatLabel} for "${legacyNameToLink}" to ${newMemberName}.`;
          } else {
            linkNotice = `Member added, but no existing chats contained "${legacyNameToLink}".`;
          }
        }

        if (window.sendPasswordSetupEmail) {
          try {
            const emailResult = await window.sendPasswordSetupEmail(newMemberEmail);
            if (!emailResult.ok) {
              console.warn('Password setup email status:', emailResult.message);
              memberNotice = `Member added, but password setup email could not be sent: ${emailResult.message}`;
            } else {
              memberNotice = `Member added! A password setup email was sent to ${newMemberEmail}.`;
            }
          } catch (error) {
            console.warn('Password setup email failed:', error);
            memberNotice = `Member added, but password setup email could not be sent: ${error.message}`;
          }
        }
      }
    } catch (err) {
      console.warn('Supabase error:', err.message);
      alert(`Member was not added: ${err.message}`);
      return;
    }
  }

  // Always save to localStorage as backup
  const team = JSON.parse(localStorage.getItem('evangelism_team') || '[]');
  team.push(newMember);
  localStorage.setItem('evangelism_team', JSON.stringify(team));

  document.getElementById('add-member-form').reset();
  selectedLegacyParticipantName = '';
  selectedLegacyParticipantGroup = '';
  document.getElementById('member-link-suggestions').replaceChildren();
  document.getElementById('member-name').setAttribute('aria-expanded', 'false');
  renderMemberLinkSelection();
  memberLinkCandidates = [];
  memberLinkCandidatesLoaded = false;
  await renderTeam();
  renderEvangelistCheckboxes();
  if (legacyNameToLink) {
    await renderLogs();
    await Promise.all([renderWitnessesToday(), renderWitnessesToday('yesterday')]);
  }
  const notices = [memberNotice, linkNotice].filter(Boolean);
  if (notices.length) alert(notices.join('\n\n'));
});

function canManageUser(targetUser) {
  if (!currentUser || !targetUser) return false;

  if (currentUser.role === 'super_admin') return true;

  const currentGroup = currentUser.groupName || activeGroupName;
  if (!currentGroup) return false;

  if (currentUser.role === 'director') {
    return targetUser.groupName === currentGroup && ['member', 'admin'].includes(targetUser.role);
  }

  if (currentUser.role === 'admin') {
    return targetUser.groupName === currentGroup && targetUser.role === 'member';
  }

  return false;
}

function canManageAllTeamPhotos() {
  return currentUser && ['super_admin', 'director', 'admin'].includes(currentUser.role);
}

function canManageTeamPhoto(photo) {
  return canManageAllTeamPhotos() || (currentUser && photo.authorId === currentUser.authUserId);
}

function getTeamPhotosForCurrentUser(photos) {
  const targetGroup = getEffectiveGroupName();
  return photos.filter(photo => photo.groupName === targetGroup);
}

async function renderTeamPhotos() {
  const photoList = document.getElementById('team-photo-list');
  if (!photoList || !currentUser) return;

  const photos = getTeamPhotosForCurrentUser(await loadTeamPhotosFromSupabase());
  photoList.innerHTML = '';

  if (photos.length === 0) {
    photoList.innerHTML = '<p class="empty-state">No team photos added yet.</p>';
    return;
  }

  photos.forEach(photo => {
    const photoUrl = typeof photo.photo === 'string' ? photo.photo.trim() : '';
    if (!photoUrl || ['null', 'undefined'].includes(photoUrl.toLowerCase())) return;
    const authorName = getChatAuthorName({ authorId: photo.authorId }) || photo.authorName || 'Team member';

    const item = document.createElement('article');
    item.className = 'team-photo-item';
    item.innerHTML = `
      <img src="${escapeHtml(photoUrl)}" alt="Team photo added by ${escapeHtml(authorName)}" class="team-photo-image">
      <div class="team-photo-meta">
        <strong>${escapeHtml(photo.date || 'Date not set')}</strong>
        <span>${escapeHtml(photo.note || 'No note added.')}</span>
        <span>Added by ${escapeHtml(authorName)}</span>
        ${canManageTeamPhoto(photo) ? `
          <div class="log-actions">
            <button type="button" class="btn-action edit" onclick="editTeamPhoto('${escapeHtml(String(photo.id))}')">Edit Photo</button>
            <button type="button" class="btn-action delete" onclick="deleteTeamPhoto('${escapeHtml(String(photo.id))}')">Delete Photo</button>
          </div>
        ` : ''}
      </div>
    `;
    photoList.appendChild(item);
  });

  if (!photoList.children.length) {
    photoList.innerHTML = '<p class="empty-state">No team photos added yet.</p>';
  }
}

document.getElementById('team-photo-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const input = document.getElementById('team-photo-file');
  const file = input.files && input.files[0];
  const photoDate = document.getElementById('team-photo-date').value;
  const photoNote = document.getElementById('team-photo-note').value.trim();

  if (!currentUser) {
    alert('Please sign in before adding a team photo.');
    return;
  }

  if (!file) {
    alert('Please choose a photo first.');
    input.focus();
    return;
  }

  if (!photoDate) {
    alert('Please choose a date for the photo.');
    document.getElementById('team-photo-date').focus();
    return;
  }

  const newPhoto = {
    id: `team_photo_${Date.now()}`,
    groupName: getEffectiveGroupName(),
    authorId: currentUser.authUserId,
    authorName: currentUser.name,
    photo: await uploadPhotoToStorage(file, 'team_photos'),
    date: photoDate,
    note: photoNote,
    createdAt: new Date().toISOString()
  };

  const supabase = window.getSupabaseClient ? window.getSupabaseClient() : null;
  if (supabase) {
    try {
      const { error } = await supabase.from('team_photos').insert([{
        id: newPhoto.id,
        group_id: await getEffectiveGroupIdAsync(),
        author_id: newPhoto.authorId,
        author_name: newPhoto.authorName,
        photo_url: newPhoto.photo,
        photo_date: newPhoto.date,
        note: newPhoto.note
      }]);
      if (error) console.warn('Supabase team photo insert failed:', error.message);
    } catch (error) {
      console.warn('Unable to save team photo to Supabase:', error);
    }
  }

  const photos = getStoredArray('evangelism_team_photos');
  photos.unshift(newPhoto);
  localStorage.setItem('evangelism_team_photos', JSON.stringify(photos));
  event.target.reset();
  document.getElementById('team-photo-date').valueAsDate = new Date();
  await renderTeamPhotos();
});

document.getElementById('team-photo-date').valueAsDate = new Date();

window.editTeamPhoto = async function(photoId) {
  const photos = await loadTeamPhotosFromSupabase();
  const photo = photos.find(item => String(item.id) === String(photoId));
  if (!photo || !canManageTeamPhoto(photo)) return;

  document.getElementById('edit-team-photo-id').value = photo.id;
  document.getElementById('edit-team-photo-date').value = String(photo.date || '').slice(0, 10);
  document.getElementById('edit-team-photo-note').value = photo.note || '';
  document.getElementById('edit-team-photo-preview').src = photo.photo || '';
  document.getElementById('edit-team-photo-file').value = '';
  document.getElementById('edit-team-photo-modal').classList.add('active');
};

document.getElementById('close-team-photo-modal-btn').addEventListener('click', () => {
  document.getElementById('edit-team-photo-modal').classList.remove('active');
});

document.getElementById('edit-team-photo-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const photoId = document.getElementById('edit-team-photo-id').value;
  const photos = await loadTeamPhotosFromSupabase();
  const photo = photos.find(item => String(item.id) === String(photoId));
  if (!photo || !canManageTeamPhoto(photo)) return;

  const file = document.getElementById('edit-team-photo-file').files[0];
  const photoData = file ? await uploadPhotoToStorage(file, 'team_photos') : photo.photo;
  const photoDate = document.getElementById('edit-team-photo-date').value;
  const photoNote = document.getElementById('edit-team-photo-note').value.trim();
  const supabase = window.getSupabaseClient ? window.getSupabaseClient() : null;

  if (supabase) {
    try {
      const { error } = await supabase.from('team_photos').update({
        photo_url: photoData,
        photo_date: photoDate,
        note: photoNote
      }).eq('id', photo.id);
      if (error) throw new Error(error.message);
    } catch (error) {
      alert(`Unable to update the team photo: ${error.message}`);
      return;
    }
  }

  const storedPhotos = getStoredArray('evangelism_team_photos');
  const index = storedPhotos.findIndex(item => String(item.id) === String(photo.id));
  if (index !== -1) {
    storedPhotos[index].photo = photoData;
    storedPhotos[index].date = photoDate;
    storedPhotos[index].note = photoNote;
    localStorage.setItem('evangelism_team_photos', JSON.stringify(storedPhotos));
  }

  document.getElementById('edit-team-photo-modal').classList.remove('active');
  await renderTeamPhotos();
});

window.deleteTeamPhoto = async function(photoId) {
  const photos = await loadTeamPhotosFromSupabase();
  const photo = photos.find(item => String(item.id) === String(photoId));
  if (!photo || !canManageTeamPhoto(photo) || !confirm('Delete this team photo?')) return;

  const supabase = window.getSupabaseClient ? window.getSupabaseClient() : null;
  if (supabase) {
    try {
      const { error } = await supabase.from('team_photos').delete().eq('id', photo.id);
      if (error) throw new Error(error.message);
    } catch (error) {
      alert(`Unable to delete the team photo: ${error.message}`);
      return;
    }
  }
  const storedPhotos = getStoredArray('evangelism_team_photos')
    .filter(item => String(item.id) !== String(photo.id));
  localStorage.setItem('evangelism_team_photos', JSON.stringify(storedPhotos));
  await renderTeamPhotos();
};

async function renderTeam(logs = null, teamData = null) {
  if (!ensureUserSession()) return;

  const team = teamData || await loadTeamDataFromSupabase();
  await renderTeamPhotos();
  const teamList = document.getElementById('team-list');
  const loginStatusWarning = document.getElementById('team-login-status-warning');
  teamList.innerHTML = '';
  loginStatusWarning.hidden = true;

  let loginStatuses = null;
  if (['super_admin', 'director', 'admin'].includes(currentUser.role)) {
    try {
      loginStatuses = await loadAdminAccountSetupStatuses();
    } catch (error) {
      console.warn('Unable to load account setup status:', error);
      loginStatusWarning.textContent = 'Account setup status is unavailable. Run the updated supabase-schema.sql in the Supabase SQL editor.';
      loginStatusWarning.hidden = false;
    }
  }

  const targetGroup = getEffectiveGroupName();
  const groupMembers = team.filter(m => currentUser.role === 'super_admin'
    ? m.groupName === targetGroup
    : m.groupName === currentUser.groupName);

  groupMembers.forEach(m => {
    const canEdit = canManageUser(m);
    const li = document.createElement('li');
    li.className = 'log-item';
    const isAccountSetup = loginStatuses && loginStatuses.get(String(m.authUserId));
    const setupLabel = isAccountSetup === false
      ? '<span class="login-setup-badge">Account Not Setup</span>'
      : '';
    li.innerHTML = `
      <div class="log-item-header">
        <span class="log-item-title">${escapeHtml(m.name)}${setupLabel}</span>
        <span class="badge">${escapeHtml(m.role)}</span>
      </div>
      <p class="log-item-notes">${escapeHtml(m.email)} | Group: ${escapeHtml(m.groupName)}</p>

      ${canEdit ? `
        <div class="log-actions">
          <button class="btn-action edit" onclick="openEditUserModal('${m.authUserId}')">Edit Member</button>
          <button class="btn-action delete" onclick="deleteUser('${m.authUserId}')">Remove Member</button>
        </div>
      ` : ''}
    `;
    if (currentUser.role === 'super_admin') {
      const actions = li.querySelector('.log-actions');
      const resetPasswordButton = document.createElement('button');
      resetPasswordButton.type = 'button';
      resetPasswordButton.className = 'btn-action edit';
      resetPasswordButton.textContent = 'Send Password Reset';
      resetPasswordButton.addEventListener('click', async () => {
        if (!currentUser || currentUser.role !== 'super_admin') return;
        if (!window.sendPasswordSetupEmail) {
          alert('Password setup email is not available.');
          return;
        }

        resetPasswordButton.disabled = true;
        try {
          const emailResult = await window.sendPasswordSetupEmail(m.email);
          if (!emailResult.ok) throw new Error(emailResult.message);
          alert(`A password reset email was sent to ${m.email}.`);
        } catch (error) {
          console.warn('Password reset email failed:', error);
          alert(`Unable to send a password reset email: ${error.message}`);
        } finally {
          resetPasswordButton.disabled = false;
        }
      });
      actions.appendChild(resetPasswordButton);
    }
    teamList.appendChild(li);
  });
}

async function loadAdminAccountSetupStatuses() {
  const supabase = window.getSupabaseClient ? window.getSupabaseClient() : null;
  if (!supabase) throw new Error('Supabase is not available.');

  const { data, error } = await supabase.rpc('admin_user_setup_status');
  if (error) throw new Error(error.message);

  return new Map((data || []).map(status => [
    String(status.auth_user_id),
    Boolean(status.account_is_setup)
  ]));
}

async function renderTeamStats(logs = null) {
  const chatLogs = logs || getStoredArray('evangelism_logs');
  const groupTimezone = await getEffectiveGroupTimezone();
  const targetGroup = getEffectiveGroupName();
  const myGroup = currentUser.role === 'super_admin' ? targetGroup : currentUser.groupName;
  const groupLogs = chatLogs.filter(log => log.groupName === myGroup);
  const scopedLogs = selectedStatsScope === 'me'
    ? chatLogs.filter(log => String(log.authorId || '') === String(currentUser.authUserId || ''))
    : selectedStatsScope === 'my-team' ? groupLogs : chatLogs;
  const relevantLogs = scopedLogs.filter(log => isLogInStatsRange(log.date, groupTimezone));
  const statsTitle = document.getElementById('team-stats-title');
  if (statsTitle) statsTitle.textContent = selectedStatsScope === 'me' ? 'My Stats' : selectedStatsScope === 'my-team' ? 'My Team Stats' : 'All Teams Stats';

  const totalConversations = relevantLogs.length;
  const heardGospel = relevantLogs.reduce((total, log) => total + Number(log.heardGospelCount || 0), 0);
  const professions = relevantLogs.reduce((total, log) => total + Number(log.professedCount || 0), 0);
  const gospelStageConversations = relevantLogs.filter(log => {
    const progress = Number(log.progress || 0);
    return progress >= 4 && progress <= 7;
  }).length;
  const gospelReachRate = totalConversations
    ? Math.round((gospelStageConversations / totalConversations) * 100)
    : 0;

  document.getElementById('stat-total-conversations').textContent = totalConversations.toLocaleString();
  document.getElementById('stat-heard-gospel').textContent = heardGospel.toLocaleString();
  document.getElementById('stat-professions').textContent = professions.toLocaleString();
  document.getElementById('stat-gospel-reach-rate').textContent = `${gospelReachRate}%`;
  document.getElementById('stat-progress-total').textContent = `${totalConversations.toLocaleString()} conversation${totalConversations === 1 ? '' : 's'}`;

  const progressList = document.getElementById('stats-progress-list');
  const progressLevels = [
    [0, 'No Progress'],
    [1, "God's Existence"],
    [2, 'Law'],
    [3, 'False Ways'],
    [4, 'Gospel'],
    [5, 'Checking Questions'],
    [6, 'Complete (Not Professing)'],
    [7, 'Complete (Professed Faith)'],
    [8, 'Already a Believer']
  ];
  const counts = progressLevels.map(([level]) => relevantLogs.filter(log => Number(log.progress || 0) === level).length);
  const largestCount = Math.max(...counts, 1);

  progressList.innerHTML = progressLevels.map(([level, label], index) => {
    const count = counts[index];
    const width = Math.round((count / largestCount) * 100);
    return `
      <div class="stats-progress-item">
        <div class="stats-progress-label"><span>${escapeHtml(label)}</span><strong>${count}</strong></div>
        <div class="stats-progress-track" aria-hidden="true"><span style="width: ${width}%"></span></div>
      </div>
    `;
  }).join('');

  const topDays = document.getElementById('stats-top-days');
  const topDaysEmpty = document.getElementById('stats-top-days-empty');
  if (topDays && topDaysEmpty) {
    const byDay = new Map();
    relevantLogs.forEach(log => {
      const day = String(log.date || '').slice(0, 10);
      if (/^\d{4}-\d{2}-\d{2}$/.test(day)) byDay.set(day, (byDay.get(day) || 0) + 1);
    });
    const rankedDays = [...byDay.entries()]
      .sort((left, right) => right[1] - left[1] || right[0].localeCompare(left[0]))
      .slice(0, 5);
    topDays.innerHTML = rankedDays.map(([day, count]) => `
      <li><span>${escapeHtml(new Date(`${day}T00:00:00Z`).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }))}</span><strong>${count}</strong></li>
    `).join('');
    topDaysEmpty.hidden = rankedDays.length > 0;
  }
  if (!document.querySelector('[aria-labelledby="account-goals-title"]')?.hidden) renderPersonalGoal(groupLogs);
  renderExpandedStats(relevantLogs);
}

function renderExpandedStats(logs) {
  const topDays = document.getElementById('expanded-stats-top-days');
  const empty = document.getElementById('expanded-stats-empty');
  const chart = document.getElementById('stats-trend-chart');
  if (!topDays || !empty || !chart) return;
  const metricValue = log => selectedStatsMetric === 'heard'
    ? Number(log.heardGospelCount || 0)
    : selectedStatsMetric === 'professions' ? Number(log.professedCount || 0) : 1;
  const byDay = new Map();
  logs.forEach(log => {
    const day = String(log.date || '').slice(0, 10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(day)) byDay.set(day, (byDay.get(day) || 0) + metricValue(log));
  });
  const ranked = [...byDay.entries()].sort((a, b) => b[1] - a[1] || b[0].localeCompare(a[0])).slice(0, 10);
  topDays.innerHTML = ranked.map(([day, value], index) => `<li class="stats-ranked-day"><span class="stats-day-rank">${index + 1}</span><span>${escapeHtml(new Date(`${day}T00:00:00Z`).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }))}</span><span class="stats-day-track"><span style="width:${ranked[0] ? Math.round(value / ranked[0][1] * 100) : 0}%"></span></span><strong>${value.toLocaleString()}</strong></li>`).join('');
  empty.hidden = ranked.length > 0;

  const buckets = new Map();
  logs.forEach(log => {
    const date = new Date(`${String(log.date || '').slice(0, 10)}T00:00:00Z`);
    if (Number.isNaN(date.getTime())) return;
    let key = String(log.date).slice(0, 10);
    if (selectedStatsInterval === 'week') {
      const monday = new Date(date);
      monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
      key = monday.toISOString().slice(0, 10);
    } else if (selectedStatsInterval === 'month') key = key.slice(0, 7);
    buckets.set(key, (buckets.get(key) || 0) + metricValue(log));
  });
  const trend = [...buckets.entries()].sort((a, b) => a[0].localeCompare(b[0])).slice(-12);
  const peak = Math.max(...trend.map(([, value]) => value), 1);
  chart.innerHTML = trend.length ? trend.map(([key, value]) => `<div class="stats-trend-period" title="${escapeHtml(key)}: ${value}"><div class="stats-trend-bars"><span style="height:${Math.max(4, Math.round(value / peak * 100))}%"></span><strong class="stats-trend-number">${value}</strong></div><span>${escapeHtml(key)}</span></div>`).join('') : '';
  const detail = document.getElementById('stats-trend-detail');
  if (detail) detail.textContent = trend.length ? `Showing the last ${trend.length} ${selectedStatsInterval}${trend.length === 1 ? '' : 's'} in this range.` : 'No conversations in this range yet.';
}

function currentGoalWeekKey() {
  const today = new Date();
  const day = today.getUTCDay();
  const monday = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - ((day + 6) % 7)));
  return monday.toISOString().slice(0, 10);
}

function renderPersonalGoal(logs) {
  const progress = document.getElementById('personal-goal-progress');
  if (!progress || !currentUser) return;
  const key = `tracking-personal-goal-${currentUser.authUserId || currentUser.email || 'local'}`;
  const goal = JSON.parse(localStorage.getItem(key) || 'null');
  const target = Number(goal?.target || 0);
  const weekKey = currentGoalWeekKey();
  const start = new Date(`${weekKey}T00:00:00Z`);
  const count = logs.filter(log => log.authorId === currentUser.authUserId && new Date(`${String(log.date || '').slice(0, 10)}T00:00:00Z`) >= start).length;
  progress.textContent = target ? `${Math.min(count, target)} of ${target} conversations this week` : 'Set a weekly target';
}

document.getElementById('personal-goal-form')?.addEventListener('submit', event => {
  event.preventDefault();
  if (!currentUser) return;
  const target = Number(document.getElementById('personal-goal-target').value);
  if (!Number.isInteger(target) || target < 1) return;
  const key = `tracking-personal-goal-${currentUser.authUserId || currentUser.email || 'local'}`;
  localStorage.setItem(key, JSON.stringify({ target, updatedAt: new Date().toISOString() }));
  const status = document.getElementById('personal-goal-status');
  status.textContent = 'Goal saved.';
  document.getElementById('personal-goal-dialog')?.close();
  void renderTeamStats();
});

function csvCell(value) {
  const text = String(value ?? '');
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

async function exportChatCsv() {
  if (!currentUser) return;
  const logs = await loadChatLogsFromSupabase();
  const targetGroup = getEffectiveGroupName();
  const rows = logs.filter(log => currentUser.role === 'super_admin'
    ? log.groupName === targetGroup
    : log.groupName === currentUser.groupName);
  const headers = ['Date', 'Chat time', 'Chat length', 'Person', 'Location', 'Church', 'Progress', 'Heard Gospel', 'Professions', 'Witnesses', 'Notes'];
  const csv = [headers, ...rows.map(log => [
    log.date, formatChatTime(log.chatTime), chatLengthLabels.get(log.chatDuration) || '', log.name, log.location, log.church, getProgressLabel(log.progress),
    log.heardGospelCount || 0, log.professedCount || 0, getEvangelistNames(log.evangelists).join(', '), log.notes
  ])].map(row => row.map(csvCell).join(',')).join('\r\n');
  const blob = new Blob([`\ufeff${csv}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `tracking-conversations-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

document.getElementById('export-chat-csv')?.addEventListener('click', exportChatCsv);

function isLogInStatsRange(logDate, timezone) {
  if (selectedStatsRange === 'all') return true;
  if (!logDate || !/^\d{4}-\d{2}-\d{2}$/.test(logDate)) return false;

  const todayKey = formatDateForTimezone(new Date(), timezone);
  const today = new Date(`${todayKey}T00:00:00Z`);
  const logDay = new Date(`${logDate}T00:00:00Z`);
  const startDate = new Date(today);

  if (selectedStatsRange === 'today') {
    return logDate === todayKey;
  }

  if (selectedStatsRange === 'week') startDate.setUTCDate(startDate.getUTCDate() - 6);
  if (selectedStatsRange === 'month') startDate.setUTCMonth(startDate.getUTCMonth() - 1);
  if (selectedStatsRange === 'six-months') startDate.setUTCMonth(startDate.getUTCMonth() - 6);

  return logDay >= startDate && logDay <= today;
}

// --- SUPER ADMIN PANEL (MANAGE DIRECTORS & ALL GROUPS) ---
document.getElementById('appoint-director-form').addEventListener('submit', async (e) => {
  e.preventDefault();

  if (!currentUser || currentUser.role !== 'super_admin') {
    alert('Only the System Admin can create groups.');
    return;
  }

  const groupName = document.getElementById('group-name').value.trim();
  const directorName = document.getElementById('director-name').value.trim();
  const directorEmail = document.getElementById('director-email').value.trim();
  const groupTimezone = document.getElementById('new-group-timezone').value;
  const groupCountry = document.getElementById('group-country').value.trim();
  const needGodNet = document.getElementById('new-group-needgod').checked;

  if (!groupName || !directorName || !directorEmail || !groupTimezone) {
    alert('Please complete the group name, director name, and director email.');
    return;
  }

  const supabase = window.getSupabaseClient ? window.getSupabaseClient() : null;
  const groupId = generateGroupId();
  const newDirector = {
    authUserId: '',
    name: directorName,
    email: directorEmail,
    role: 'director',
    groupName: groupName
  };

  try {
    if (supabase) {
      const { data: existingGroup, error: existingGroupError } = await supabase
        .from('groups')
        .select('id')
        .eq('name', groupName)
        .limit(1);

      let resolvedGroupId = groupId;

      if (existingGroupError) {
        throw new Error(`Group lookup failed: ${existingGroupError.message}`);
      } else if (existingGroup && existingGroup.length) {
        resolvedGroupId = existingGroup[0].id;
      } else {
        const { data: insertedGroup, error: insertGroupError } = await supabase
          .from('groups')
          .upsert([{ id: resolvedGroupId, name: groupName, timezone: groupTimezone, country: groupCountry }], { onConflict: 'id' })
          .select('id');

        if (insertGroupError) {
          throw new Error(`Supabase group insert failed: ${insertGroupError.message}`);
        }
        if (!insertedGroup || !insertedGroup.length) {
          throw new Error('Supabase did not return the created group.');
        }
        resolvedGroupId = insertedGroup[0].id;

      }

      if (!existingGroup || !existingGroup.length || groupCountry) {
        await saveGroupCountry(groupName, resolvedGroupId, groupCountry);
      }
      await saveNeedGodGroupCategory(groupName, resolvedGroupId, needGodNet);

      if (!window.createAuthUserForInvite) {
        throw new Error('Authentication setup is not available.');
      }

      const authResult = await window.createAuthUserForInvite(directorEmail);
      if (!authResult.ok) {
        throw new Error(`Authentication user could not be created: ${authResult.message}`);
      }

      const authUserId = authResult.data.user.id;
      newDirector.authUserId = authUserId;
      const { error: insertUserError } = await supabase
        .from('users')
        .insert([{
          auth_user_id: authUserId,
          full_name: directorName,
          email: directorEmail,
          role: 'director',
          group_id: resolvedGroupId
        }]);

      if (insertUserError) {
        throw new Error(`Director could not be saved: ${insertUserError.message}`);
      }

      const cachedGroupIds = JSON.parse(localStorage.getItem('evangelism_group_ids') || '{}');
      cachedGroupIds[groupName] = resolvedGroupId;
      localStorage.setItem('evangelism_group_ids', JSON.stringify(cachedGroupIds));

    }

    if (!supabase) {
      await saveGroupCountry(groupName, groupId, groupCountry);
      await saveNeedGodGroupCategory(groupName, groupId, needGodNet);
    }

    const team = getStoredArray('evangelism_team');
    team.push(newDirector);
    localStorage.setItem('evangelism_team', JSON.stringify(team));
    activeGroupName = groupName;

    document.getElementById('appoint-director-form').reset();

    if (window.sendPasswordSetupEmail && supabase) {
      const emailResult = await window.sendPasswordSetupEmail(directorEmail);
      if (!emailResult.ok) {
        console.warn('Password setup email status:', emailResult.message);
        alert(`Director & group created, but password setup email could not be sent: ${emailResult.message}`);
      } else {
        alert(`Group created & director appointed! A password setup email was sent to ${directorEmail}.`);
      }
    }

    invalidateAdminAccountSetupStatuses();
    await renderSuperAdminPanel();
    await renderTeam();
    await renderResources();
  } catch (error) {
    console.warn('Director creation failed:', error);
    alert('Unable to save the director and group right now. Please try again.');
  }
});

function loadLocalGroupsFromStorage() {
  const groupsByName = new Map();
  const cachedGroupIds = JSON.parse(localStorage.getItem('evangelism_group_ids') || '{}');
  const localCountries = JSON.parse(localStorage.getItem('evangelism_group_countries') || '{}');
  const cachedTimezones = JSON.parse(localStorage.getItem('evangelism_group_timezones') || '{}');

  const addGroupName = name => {
    if (name && name !== 'System' && !groupsByName.has(name)) {
      const id = cachedGroupIds[name] || null;
      groupsByName.set(name, {
        id,
        name,
        country: localCountries[name] || '',
        timezone: id ? cachedTimezones[id] || 'UTC' : 'UTC',
        created_at: null
      });
    }
  };
  const team = getStoredArray('evangelism_team');
  team.forEach(m => addGroupName(m.groupName));

  Object.keys(cachedGroupIds).forEach(addGroupName);

  const resources = getStoredArray('evangelism_resources');
  resources.forEach(r => addGroupName(r.groupName));

  const logs = getStoredArray('evangelism_logs');
  logs.forEach(l => addGroupName(l.groupName));

  const events = getStoredArray(eventCacheKey());
  events.forEach(e => addGroupName(e.groupName));

  return Array.from(groupsByName.values());
}

async function saveNeedGodGroupCategory(groupName, groupId, needGodNet) {
  if (!currentUser || currentUser.role !== 'super_admin') {
    throw new Error('Only the System Admin can change this group category.');
  }

  const supabase = window.getSupabaseClient ? window.getSupabaseClient() : null;
  if (supabase) {
    let resolvedGroupId = groupId;
    if (!resolvedGroupId) {
      const { data, error } = await supabase
        .from('groups')
        .select('id')
        .eq('name', groupName)
        .limit(1);
      if (error) throw new Error(`Unable to find group: ${error.message}`);
      if (!data || !data.length) throw new Error('Unable to find this group.');
      resolvedGroupId = data[0].id;
    }

    const { error } = await supabase
      .from('admin_group_categories')
      .upsert([{
        group_id: resolvedGroupId,
        needgod_net: Boolean(needGodNet),
        updated_at: new Date().toISOString()
      }], { onConflict: 'group_id' });
    if (error) throw new Error(error.message);
  } else {
    const localCategories = JSON.parse(localStorage.getItem('evangelism_needgod_groups') || '{}');
    localCategories[groupName] = Boolean(needGodNet);
    localStorage.setItem('evangelism_needgod_groups', JSON.stringify(localCategories));
  }
}

async function saveGroupCountry(groupName, groupId, country) {
  if (!currentUser || currentUser.role !== 'super_admin') {
    throw new Error('Only the System Admin can change a group country.');
  }

  const normalizedCountry = String(country || '').trim();
  const supabase = window.getSupabaseClient ? window.getSupabaseClient() : null;
  if (supabase) {
    let resolvedGroupId = groupId;
    if (!resolvedGroupId) {
      const { data, error } = await supabase
        .from('groups')
        .select('id')
        .eq('name', groupName)
        .limit(1);
      if (error) throw new Error(`Unable to find group: ${error.message}`);
      if (!data || !data.length) throw new Error('Unable to find this group.');
      resolvedGroupId = data[0].id;
    }

    const { error } = await supabase
      .from('groups')
      .update({ country: normalizedCountry })
      .eq('id', resolvedGroupId);
    if (error) throw new Error(error.message);
  }
  const localCountries = JSON.parse(localStorage.getItem('evangelism_group_countries') || '{}');
  localCountries[groupName] = normalizedCountry;
  localStorage.setItem('evangelism_group_countries', JSON.stringify(localCountries));
}

// log_date and chat_time are wall-clock values in the conversation team's zone.
function partitionWitnessChats(chats, now) {
  const days = { today: [], yesterday: [], nextRefresh: Infinity };
  const clocks = new Map();
  for (const chat of chats) {
    if (!chat.date || !chat.groupName || !isDashboardTeamVisible(chat.groupName)) continue;
    const zone = chat.teamTimezone;
    if (!clocks.has(zone)) {
      const parts = getTimezoneDateParts(now, zone);
      const today = `${parts.year}-${parts.month}-${parts.day}`;
      clocks.set(zone, { today, yesterday: eventDayOffset(today, -1), time: parts.hour + ':' + parts.minute });
      const midnight = localDateTimeToUTC(eventDayOffset(today, 1) + 'T00:00', zone);
      days.nextRefresh = Math.min(days.nextRefresh, Date.parse(midnight));
    }
    const clock = clocks.get(zone);
    if (chat.date === clock.yesterday) days.yesterday.push(chat);
    if (chat.date !== clock.today) continue;
    if (chat.chatTime && chat.chatTime > clock.time) {
      const due = Date.parse(localDateTimeToUTC(chat.date + 'T' + chat.chatTime, zone));
      if (due > now.getTime()) days.nextRefresh = Math.min(days.nextRefresh, due);
    } else {
      days.today.push(chat);
    }
  }
  return days;
}

async function fetchWitnessDays() {
  const client = window.getSupabaseClient?.();
  if (client) {
    const { data, error } = await loadDashboardChatPages(() => client.rpc('dashboard_witness_chats'));
    if (!error && data) return partitionWitnessChats(data.map(mapRecentWitnessChat), new Date());
    if (!['PGRST202', '42883'].includes(error?.code)) throw error || new Error('Missing witness data');
  }

  // Support local profiles and installations still waiting for the new RPC.
  const zones = new Map();
  let chats;
  if (client) {
    const utcDay = new Date().toISOString().slice(0, 10);
    const [groups, logs] = await Promise.all([
      client.from('groups').select('name, timezone'),
      loadDashboardChatPages(() => client.rpc('all_chat_logs_for_dashboard')
        .gte('log_date', eventDayOffset(utcDay, -2)).lte('log_date', eventDayOffset(utcDay, 1)))
    ]);
    if (groups.error || logs.error) throw groups.error || logs.error;
    groups.data.forEach(group => zones.set(group.name, group.timezone));
    chats = logs.data.map(mapRecentWitnessChat);
  } else {
    loadLocalGroupsFromStorage().forEach(group => zones.set(group.name, group.timezone));
    chats = getStoredArray('evangelism_logs');
  }
  const team = getEffectiveGroupName();
  if (!client || !zones.has(team)) zones.set(team, await getEffectiveGroupTimezone());
  const visible = chats.filter(chat => isDashboardTeamVisible(chat.groupName));
  return partitionWitnessChats(visible.map(chat => {
    const teamTimezone = zones.get(chat.groupName);
    if (!teamTimezone) throw new Error('Team time zone unavailable. Apply the dashboard_witness_chats migration.');
    return { ...chat, teamTimezone };
  }), new Date());
}

// Pair Today and Yesterday on the same snapshot, without caching across refreshes.
let witnessRequest;
function loadWitnessDays() {
  if (!witnessRequest || witnessRequest.user !== currentUser) {
    witnessRequest = { user: currentUser, days: fetchWitnessDays() };
    queueMicrotask(() => { witnessRequest = null; });
  }
  return witnessRequest.days;
}

let witnessTimer;
let witnessRefreshAt = Infinity;
function refreshWitnessDayIfDue() {
  if (document.hidden || !homeVisible() || Date.now() < witnessRefreshAt) return;
  witnessRefreshAt = Infinity;
  void renderWitnessesToday();
  void renderWitnessesToday('yesterday');
}
document.addEventListener('visibilitychange', refreshWitnessDayIfDue);

function mapRecentWitnessChat(chat) {
  return {
    teamTimezone: chat.team_timezone,
    id: chat.id,
    authorId: chat.author_id,
    authorName: chat.author_name || '',
    groupName: chat.group_name || '',
    name: chat.person_name || '',
    date: chat.log_date || '',
    chatTime: chat.chat_time ? String(chat.chat_time).slice(0, 5) : '',
    chatDuration: chat.chat_duration || '',
    evangelists: getEvangelistNames(chat.evangelists || []),
    progress: chat.progress || 0,
    heardGospelCount: chat.heard_gospel_count || 0,
    professedCount: chat.professed_count || 0,
    notes: chat.notes || '',
    location: chat.location || '',
    church: chat.church || '',
    photo: chat.photo_url || '',
    createdAt: chat.created_at || ''
  };
}

function createWitnessChatListItem(chat, sourceDialog) {
  const item = document.createElement('li');
  item.className = 'log-item';
  const tagsHtml = (chat.evangelists || []).map(participant => {
    const name = getEvangelistName(participant);
    return `<span class="tag ${name === chat.authorName ? 'logged-by' : ''}">${escapeHtml(name)}</span>`;
  }).join('');
  const photoUrl = typeof chat.photo === 'string' ? chat.photo.trim() : '';
  const photoHtml = photoUrl && !['null', 'undefined'].includes(photoUrl.toLowerCase())
    ? `<img src="${escapeHtml(photoUrl)}" alt="Conversation photo" class="log-photo" />`
    : '';
  item.innerHTML = `
    <div class="log-item-header">
      <span class="log-item-title"></span>
      <span class="log-item-date">${escapeHtml(chat.date || '')}</span>
    </div>
    <div class="evangelist-tags">${tagsHtml}</div>
    ${chat.location ? `<div class="log-item-location">${escapeHtml(chat.location)}</div>` : ''}
    ${chat.church ? `<div class="log-item-location"><strong>Church:</strong> ${escapeHtml(chat.church)}</div>` : ''}
    <div class="log-progress"><span class="progress-symbol" aria-hidden="true">${getProgressSymbol(chat.progress)}</span><span class="progress-value">${escapeHtml(getProgressLabel(chat.progress))}</span></div>
    ${photoHtml}
    <p class="log-item-notes">${escapeHtml(chat.notes || 'No notes added.')}</p>
    <div class="witness-chat-reactions"></div>
  `;
  setChatTitle(item.querySelector('.log-item-title'), chat, sourceDialog);
  return { item, reactions: item.querySelector('.witness-chat-reactions') };
}

async function showRecentWitnessChats(person, chats) {
  const request = ++recentWitnessChatsRequest;
  calendarDayDialogWasOpened = false;
  const dialog = document.getElementById('recent-witness-chats-dialog');
  const title = document.getElementById('recent-witness-chats-title');
  const subtitle = document.getElementById('recent-witness-chats-date');
  const list = document.getElementById('recent-witness-chats-list');
  if (!dialog || !title || !subtitle || !list) return;

  title.textContent = `${person.name}'s witnessing log`;
  subtitle.textContent = [...new Set(chats.map(chat => chat.date))].map(day => eventPlainDate(day, {
    weekday: 'long', month: 'long', day: 'numeric', year: 'numeric'
  })).join(' · ');
  list.innerHTML = '<li class="empty-state">Loading chats...</li>';
  if (!dialog.open) dialog.showModal();

  try {
    let reactions = [];
    let reactionsUnavailable = false;
    try {
      reactions = await loadChatReactions(chats.map(chat => chat.id));
    } catch (error) {
      console.warn('Unable to load recent chat reactions:', error);
      reactionsUnavailable = true;
    }

    if (!dialog.open || request !== recentWitnessChatsRequest) return;

    list.innerHTML = '';
    if (!chats.length) {
      list.innerHTML = '<li class="empty-state">No chats found for this day.</li>';
      return;
    }
    chats.forEach(chat => {
      const entry = createWitnessChatListItem(chat, dialog);
      entry.reactions.innerHTML = renderChatReactionControls(chat, reactions, reactionsUnavailable);
      list.appendChild(entry.item);
    });
  } catch (error) {
    console.warn('Unable to load witness chats:', error);
    list.innerHTML = '<li class="empty-state">Chats are unavailable. Close and try again.</li>';
  }
}

const witnessRenderVersions = new Map();

async function renderWitnessesToday(period = 'today', { preserveActivity = false } = {}) {
  const user = currentUser;
  const isToday = period === 'today';
  const suffix = isToday ? 'today' : 'yesterday';
  const summaryCount = document.getElementById(`witnesses-${suffix}-count`);
  const list = document.getElementById(`witnesses-${suffix}-list`);
  const teamTotal = document.getElementById(`witnesses-${suffix}-team-total`);
  const renderVersion = (witnessRenderVersions.get(period) || 0) + 1;
  witnessRenderVersions.set(period, renderVersion);
  if (!preserveActivity) {
    if (teamTotal) teamTotal.textContent = '';
    summaryCount.textContent = '(…)';
    const row = document.createElement('li');
    row.append(loadingLine('Loading recent activity'));
    list.replaceChildren(row);
  }

  try {
    const days = await loadWitnessDays();
    if (currentUser !== user || witnessRenderVersions.get(period) !== renderVersion) return;
    clearTimeout(witnessTimer);
    witnessRefreshAt = days.nextRefresh;
    if (Number.isFinite(witnessRefreshAt)) {
      witnessTimer = setTimeout(refreshWitnessDayIfDue, Math.max(0, witnessRefreshAt - Date.now()) + 100);
    }
    const chatById = new Map(days[period].map(chat => [String(chat.id), chat]));
    const witnessCounts = new Map();
    chatById.forEach((chat, id) => {
      const names = chat.evangelists?.length ? getEvangelistNames(chat.evangelists) : [getChatAuthorName(chat)];
      normalizeWitnessNames(names).forEach(name => {
        const key = name.toLowerCase();
        if (!witnessCounts.has(key)) witnessCounts.set(key, { name, chatIds: new Set() });
        witnessCounts.get(key).chatIds.add(id);
      });
    });

    const witnessList = Array.from(witnessCounts.values())
      .map(person => ({
        participants: [person.name],
        chats: person.chatIds.size,
        chatIds: [...person.chatIds]
      }))
      .filter(person => person.chats > 0)
      .sort((a, b) => b.chats - a.chats
        || a.participants[0].localeCompare(b.participants[0], undefined, { sensitivity: 'base' }));
    const peopleCount = witnessList.length;
    if (currentUser !== user || witnessRenderVersions.get(period) !== renderVersion) return;

    const allChatIds = [...new Set(witnessList.flatMap(witness => witness.chatIds))];
    summaryCount.textContent = `(${peopleCount} ${peopleCount === 1 ? 'person' : 'people'})`;
    if (!witnessList.length) {
      list.innerHTML = `<li class="empty-state">No chats have been logged ${suffix}.</li>`;
      if (teamTotal) teamTotal.textContent = '';
      return true;
    }
    const minutesByDuration = new Map([
      ['under-10m', 10], ['10-20m', 20], ['about-30m', 30], ['about-45m', 45],
      ['about-1h', 60], ['about-1-5h', 90], ['90m-plus', 90]
    ]);
    const durationLabel = chatIds => {
      const chats = chatIds.map(id => chatById.get(String(id))).filter(Boolean);
      if (!chats.length || chats.length !== chatIds.length) return 'Time not recorded';
      const minutes = chats.map(chat => minutesByDuration.get(chat.chatDuration));
      if (minutes.some(value => value === undefined)) return 'Time not recorded';
      const total = minutes.reduce((sum, value) => sum + value, 0);
      const hours = Math.floor(total / 60);
      const remainder = total % 60;
      return [hours ? `${hours} ${hours === 1 ? 'hour' : 'hours'}` : '', remainder ? `${remainder} min` : '']
        .filter(Boolean).join(' ');
    };

    const items = document.createDocumentFragment();
    witnessList.forEach(witness => {
      const item = document.createElement('li');
      item.className = 'witnesses-today-item';
      const name = document.createElement('span');
      name.className = 'witnesses-today-name';
      name.textContent = witness.participants[0];
      const duration = document.createElement('span');
      duration.className = 'witnesses-today-duration';
      duration.textContent = durationLabel(witness.chatIds);
      const count = document.createElement('button');
      count.type = 'button';
      count.className = 'witnesses-today-chat-count';
      count.textContent = `(${witness.chats} ${witness.chats === 1 ? 'chat' : 'chats'})`;
      count.setAttribute('aria-label', `View ${witness.chats} ${witness.chats === 1 ? 'chat' : 'chats'} for ${witness.participants[0]}`);
      count.addEventListener('click', () => showRecentWitnessChats(
        { name: witness.participants[0] }, witness.chatIds.map(id => chatById.get(id))
      ));
      item.append(name, duration, count);
      items.appendChild(item);
    });
    list.replaceChildren(items);
    if (teamTotal) {
      const chatTotal = allChatIds.length || witnessList.reduce((sum, witness) => sum + witness.chats, 0);
      teamTotal.textContent = `Team total ${isToday ? 'today' : 'yesterday'} · ${durationLabel(allChatIds)} · ${chatTotal} ${chatTotal === 1 ? 'chat' : 'chats'}`;
    }
    return true;
  } catch (error) {
    console.warn('Unable to load recent witness activity:', error);
    if (!preserveActivity && witnessRenderVersions.get(period) === renderVersion) {
      summaryCount.textContent = '(Unavailable)';
      list.innerHTML = '<li class="empty-state">Recent witness activity is unavailable. Please try again.</li>';
    }
    return false;
  }
}

const refreshActivityButton = document.getElementById('refresh-activity');
const homeRefreshNotice = document.getElementById('home-refresh-notice');
const homeSpinner = document.getElementById('home-refresh-spinner');
const homeTab = document.getElementById('tab-home');
let refreshOwner = null;
let pullStart = null;
let popTimer;

function homeVisible() {
  return currentUser && dashboardScreen.classList.contains('active') && homeTab.classList.contains('active');
}

function showRefreshIndicator(state, pullOffset) {
  clearTimeout(popTimer);
  const header = homeSpinner.parentElement;
  if (pullOffset === undefined) header.style.removeProperty('--home-pull');
  else header.style.setProperty('--home-pull', pullOffset + 'px');
  homeSpinner.dataset.state = state;
  if (state === 'done') popTimer = setTimeout(() => showRefreshIndicator(''), 330);
}

const updateToast = document.getElementById('home-update-toast');

// Both direct staging pushes and packaged builds stamp the same Home marker.
async function hasNewHomeRelease() {
  const current = Date.parse(document.getElementById('home-release-time')?.dateTime);
  if (!Number.isFinite(current)) return false;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);
  try {
    const url = new URL('./', location.href);
    url.searchParams.set('gw-release-check', String(current));
    const response = await fetch(url, { cache: 'no-store', signal: controller.signal });
    if (!response.ok) return false;
    const html = await response.text();
    const stamp = /<time id="home-release-time" datetime="([^"]+)"/.exec(html)?.[1];
    return Date.parse(stamp) > current;
  } catch {
    // A failed release check must not turn a successful data refresh into an error.
    return false;
  } finally {
    clearTimeout(timer);
  }
}

function canReloadHome(user) {
  return currentUser === user && homeVisible() && navigator.onLine && !document.hidden
    && !voiceSession && !pendingChatWork && !pendingAchievementReactions.size
    && !document.querySelector('dialog[open], .modal.active, [data-busy="true"], #goal-celebration:not(:empty)')
    && !document.activeElement?.matches('input, textarea, select, [contenteditable]');
}

// Opening a form during either the check or toast defers the update to another swipe.
function watchHomeUpdate(user) {
  const listeners = new AbortController();
  const stop = () => {
    listeners.abort();
    updateToast.hidden = true;
  };
  for (const type of ['pointerdown', 'keydown', 'input', 'visibilitychange', 'beforetoggle']) {
    document.addEventListener(type, stop, { capture: true, signal: listeners.signal });
  }
  const safe = () => !listeners.signal.aborted && canReloadHome(user);
  return {
    stop,
    async reload() {
      if (!safe()) return;
      updateToast.hidden = false;
      await new Promise(resolve => setTimeout(resolve, 900));
      if (!safe()) return;
      // Only a user-initiated refresh calls this, never initial load.
      location.reload();
    }
  };
}

async function refreshHome() {
  if (!homeVisible() || refreshOwner === currentUser) return;
  const user = currentUser;
  refreshOwner = user;
  pullStart = null;
  homeRefreshNotice.hidden = true;
  refreshActivityButton.setAttribute('aria-disabled', 'true');
  homeTab.setAttribute('aria-busy', 'true');
  showRefreshIndicator('busy');
  const update = watchHomeUpdate(user);
  let success = false;
  try {
    if (!navigator.onLine) return;
    const newerRelease = hasNewHomeRelease();
    const results = await Promise.allSettled([
      renderWitnessesToday('today', { preserveActivity: true }),
      renderWitnessesToday('yesterday', { preserveActivity: true }),
      loadHomeSections(user, loadTeamDataFromSupabase(), true),
      weeklyGoals.refresh(),
      refreshHomeEvents(user, getEffectiveGroupTimezone())
    ]);
    success = results.every(result => result.status === 'fulfilled' && result.value !== false);
    if (await newerRelease) await update.reload();
  } finally {
    update.stop();
    if (refreshOwner === user) {
      refreshOwner = null;
      refreshActivityButton.removeAttribute('aria-disabled');
      homeTab.removeAttribute('aria-busy');
      const visible = currentUser === user && homeVisible();
      homeRefreshNotice.hidden = !visible || success;
      showRefreshIndicator(visible && success ? 'done' : '');
    }
  }
}

refreshActivityButton.addEventListener('click', refreshHome);
homeRefreshNotice.querySelector('button').addEventListener('click', refreshHome);

function cancelHomePull() {
  if (pullStart) showRefreshIndicator('');
  pullStart = null;
}

// Claim only a single downward swipe starting at the top of Home.
dashboardScreen.addEventListener('touchstart', event => {
  cancelHomePull();
  if (!homeVisible() || refreshOwner || window.scrollY > 0 || event.touches.length !== 1
      || window.visualViewport?.scale > 1 || document.querySelector('dialog[open], .modal.active')
      || event.target.closest('input, textarea, select, [contenteditable], .tab-bar')) return;
  const touch = event.touches[0];
  pullStart = { x: touch.clientX, y: touch.clientY, ready: false };
}, { passive: true });

dashboardScreen.addEventListener('touchmove', event => {
  if (!pullStart) return;
  if (!homeVisible() || event.touches.length !== 1 || window.scrollY > 0) return cancelHomePull();
  const touch = event.touches[0];
  const distance = touch.clientY - pullStart.y;
  if (distance <= 0 || Math.abs(touch.clientX - pullStart.x) > distance) return cancelHomePull();
  if (event.cancelable) event.preventDefault();
  // Follow the finger directly, then resist longer pulls without a hard stop.
  pullStart.ready = distance >= 85;
  const offset = 112 * (1 - Math.exp(-distance / 115));
  showRefreshIndicator(pullStart.ready ? 'ready' : offset >= 24 ? 'pull' : 'drag', offset);
}, { passive: false });

dashboardScreen.addEventListener('touchend', () => {
  if (pullStart?.ready && homeVisible()) void refreshHome();
  else cancelHomePull();
});
dashboardScreen.addEventListener('touchcancel', cancelHomePull);

function calendarChatCount(count) {
  return `${count} ${count === 1 ? 'chat' : 'chats'}`;
}

function groupCalendarChats(logs) {
  const chatsByDate = new Map();
  const seen = new Set();
  const timezone = getBrowserTimezone();
  for (const chat of logs) {
    if (!isDashboardTeamVisible(chat.groupName) || chat.id == null || seen.has(String(chat.id))) continue;
    const loggedDate = String(chat.date || chat.logDate || '').slice(0, 10);
    const created = new Date(chat.createdAt || '');
    const date = loggedDate || (Number.isFinite(created.getTime()) ? formatDateForTimezone(created, timezone) : '');
    if (!date) continue;
    seen.add(String(chat.id));
    if (!chatsByDate.has(date)) chatsByDate.set(date, []);
    chatsByDate.get(date).push(chat);
  }
  return chatsByDate;
}

async function showCalendarDayChats(dateLabel, chats) {
  const request = ++recentWitnessChatsRequest;
  calendarDayDialogWasOpened = true;
  const userId = currentUser?.authUserId;
  const sorted = [...chats].sort((first, second) => String(second.chatTime || '').localeCompare(String(first.chatTime || ''))
    || getLogCreatedAtTime(second) - getLogCreatedAtTime(first));
  const dialog = recentWitnessChatsDialog;
  const title = document.getElementById('recent-witness-chats-title');
  const subtitle = document.getElementById('recent-witness-chats-date');
  const list = document.getElementById('recent-witness-chats-list');
  const rows = sorted.map(chat => createWitnessChatListItem(chat, dialog));
  title.textContent = 'Witnessing log';
  subtitle.textContent = dateLabel;
  list.replaceChildren(...rows.map(({ item }) => item));
  dialog.scrollTop = 0;
  if (!dialog.open) dialog.showModal();

  let reactions = [];
  let unavailable = false;
  try {
    reactions = await loadChatReactions(sorted.map(chat => chat.id));
  } catch (error) {
    console.warn('Unable to load calendar chat reactions:', error);
    unavailable = true;
  }
  if (!dialog.open || request !== recentWitnessChatsRequest || userId !== currentUser?.authUserId) return;
  rows.forEach((entry, index) => {
    entry.reactions.innerHTML = renderChatReactionControls(sorted[index], reactions, unavailable);
  });
}

recentWitnessChatsDialog.addEventListener('close', () => {
  if (!calendarDayDialogWasOpened || document.querySelector('dialog:modal, .modal.active')) return;
  calendarDayDialogWasOpened = false;
  document.querySelector('#chat-calendar-days [aria-pressed="true"]')?.focus({ preventScroll: true });
});

function renderChatCalendar(logs = getStoredArray('evangelism_logs')) {
  const monthButton = document.getElementById('chat-calendar-month');
  const days = document.getElementById('chat-calendar-days');
  if (!monthButton || !days) return;
  const month = new Date(chatCalendarMonth);
  const chatsByDate = groupCalendarChats(logs);
  const focusedDate = days.contains(document.activeElement) ? document.activeElement.dataset.date : '';
  const today = formatDateForTimezone(new Date(), getBrowserTimezone());
  const nextMonth = new Date(month.getFullYear(), month.getMonth() + 1, 1);
  const fragment = document.createDocumentFragment();
  for (let index = 0; index < month.getDay(); index += 1) fragment.appendChild(document.createElement('span'));
  for (let date = new Date(month); date < nextMonth; date.setDate(date.getDate() + 1)) {
    const key = formatDateForTimezone(date, getBrowserTimezone());
    const chats = chatsByDate.get(key) || [];
    const count = chats.length;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `calendar-day${count ? ' active' : ''}`;
    const dateLabel = date.toLocaleDateString(undefined, { dateStyle: 'full' });
    button.dataset.date = key;
    button.setAttribute('aria-label', `${dateLabel}, ${calendarChatCount(count)}`);
    if (key === today) button.setAttribute('aria-current', 'date');
    button.innerHTML = `<span class="calendar-day-number">${date.getDate()}</span>`;
    if (count) {
      button.insertAdjacentHTML('beforeend', `<span class="calendar-day-mark" aria-hidden="true">• ${count}</span>`);
      button.setAttribute('aria-pressed', String(key === selectedChatCalendarDate));
      button.setAttribute('aria-haspopup', 'dialog');
      button.addEventListener('click', () => {
        selectedChatCalendarDate = key;
        days.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
        button.setAttribute('aria-pressed', 'true');
        void showCalendarDayChats(dateLabel, chats);
      });
    } else {
      button.setAttribute('aria-disabled', 'true');
      button.tabIndex = -1;
    }
    fragment.appendChild(button);
  }
  monthButton.textContent = month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  days.replaceChildren(fragment);
  if (focusedDate) days.querySelector(`[data-date="${focusedDate}"][aria-haspopup="dialog"]`)?.focus({ preventScroll: true });
}

document.getElementById('previous-chat-month')?.addEventListener('click', () => {
  chatCalendarMonth = new Date(chatCalendarMonth.getFullYear(), chatCalendarMonth.getMonth() - 1, 1);
  renderChatCalendar();
});
document.getElementById('next-chat-month')?.addEventListener('click', () => {
  chatCalendarMonth = new Date(chatCalendarMonth.getFullYear(), chatCalendarMonth.getMonth() + 1, 1);
  renderChatCalendar();
});
document.getElementById('chat-calendar-month')?.addEventListener('click', () => {
  const today = new Date();
  chatCalendarMonth = new Date(today.getFullYear(), today.getMonth(), 1);
  renderChatCalendar();
});

const achievementReactionChoices = [
  { emoji: '👍', name: 'Thumbs up' },
  { emoji: '❤️', name: 'Heart' },
  { emoji: '🙌', name: 'Raised hands' },
  { emoji: '🔥', name: 'Fire' },
  { emoji: '🙏', name: 'Prayer' }
];
const initialAchievementCount = 10;
const additionalAchievementCount = 10;
const maximumAchievementAgeDays = 90;
let achievementDisplayLimit = initialAchievementCount;
let activeAchievementForReaction = null;
let achievementReactionRecords = new Map();
let achievementReactionViews = new Map();
const pendingAchievementReactions = new Set();
let achievementReactionRevision = 0;
let achievementRenderVersion = 0;

function achievementDateKey(log) {
  const value = String(log.date || log.createdAt || '').slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : '';
}

function achievementAgeDays(dayKey) {
  if (!dayKey) return Infinity;
  const todayKey = formatDateForTimezone(new Date(), getBrowserTimezone());
  const [todayYear, todayMonth, todayDay] = todayKey.split('-').map(Number);
  const [year, month, day] = dayKey.split('-').map(Number);
  return Math.floor((Date.UTC(todayYear, todayMonth - 1, todayDay)
    - Date.UTC(year, month - 1, day)) / 86400000);
}

function achievementDateLabel(dayKey) {
  const age = achievementAgeDays(dayKey);
  if (age === 0) return 'Today';
  if (age === 1) return 'Yesterday';
  if (age >= 2 && age <= 6) return `${age} days ago`;
  const [year, month, day] = dayKey.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function getAchievementGroupId(log) {
  if (log.groupId) return String(log.groupId);
  const ids = JSON.parse(localStorage.getItem('evangelism_group_ids') || '{}');
  return String(ids[log.groupName] || '');
}

function chatCreditsMember(log, member) {
  const memberId = normalizeChatParticipant(member.authUserId);
  if (!memberId || log.sample) return false;
  const authorId = normalizeChatParticipant(log.authorId);
  const names = [member.name, member.fullName].map(normalizeChatParticipant).filter(Boolean);
  // Older records can still contain a witness name in place of an account ID.
  return authorId === memberId || (!authorId && names.includes(normalizeChatParticipant(log.authorName)))
    || (log.evangelists || []).some(participant => {
      const value = normalizeChatParticipant(participant);
      return value === memberId || names.includes(value);
    });
}

function createAchievement({ id, type, groupId, teamName, actorId = '', actorName = '', title, detail, dateKey }) {
  if (!dateKey || achievementAgeDays(dateKey) < 0 || achievementAgeDays(dateKey) > maximumAchievementAgeDays) return null;
  return {
    id,
    type,
    groupId,
    teamName,
    actorId,
    actorName,
    title,
    detail: `${detail} · ${achievementDateLabel(dateKey)}`,
    dateKey,
    at: `${dateKey}T12:00:00.000Z`
  };
}

function buildDashboardAchievements(logs, members) {
  const datedLogs = logs.filter(log => achievementDateKey(log))
    .sort((first, second) => achievementDateKey(first).localeCompare(achievementDateKey(second))
      || String(first.createdAt || '').localeCompare(String(second.createdAt || '')));
  const visibleLogs = datedLogs.filter(log => isDashboardTeamVisible(log.groupName));
  const today = formatDateForTimezone(new Date(), getBrowserTimezone());
  const achievements = [];
  const personalMilestones = [10, 25, 50, 100, 500, 1000, 5000, 10000];
  const streakMilestones = [7, 14];

  members.filter(member => member.authUserId).forEach(member => {
    const allCredits = datedLogs.filter(log => chatCreditsMember(log, member));
    const creditedLogs = allCredits.filter(log => isDashboardTeamVisible(log.groupName));
    if (!creditedLogs.length) return;
    const actorName = member.name || member.fullName || 'A teammate';
    const firstLog = creditedLogs[0];
    const first = createAchievement({
      id: `personal:first:${member.authUserId}`,
      type: 'personal',
      groupId: getAchievementGroupId(firstLog),
      teamName: firstLog.groupName,
      actorId: member.authUserId,
      actorName,
      title: `${actorName} logged their first conversation`,
      detail: 'First chat',
      dateKey: achievementDateKey(firstLog)
    });
    if (first) achievements.push(first);

    personalMilestones.forEach(target => {
      if (creditedLogs.length < target) return;
      const milestoneLog = creditedLogs[target - 1];
      const item = createAchievement({
        id: `personal:count:${member.authUserId}:${target}`,
        type: 'personal',
        groupId: getAchievementGroupId(milestoneLog),
        teamName: milestoneLog.groupName,
        actorId: member.authUserId,
        actorName,
        title: `${actorName} reached ${target.toLocaleString()} conversations`,
        detail: 'Personal milestone',
        dateKey: achievementDateKey(milestoneLog)
      });
      if (item) achievements.push(item);
    });

    witnessingStreak(allCredits.map(achievementDateKey), today, (dayKey, streak) => {
      if (!streakMilestones.includes(streak)) return;
      const milestoneLog = creditedLogs.find(log => achievementDateKey(log) === dayKey);
      if (!milestoneLog) return;
      const item = createAchievement({
        id: `personal:streak:${member.authUserId}:${streak}:${dayKey}`,
        type: 'personal',
        groupId: getAchievementGroupId(milestoneLog),
        teamName: '',
        actorId: member.authUserId,
        actorName,
        title: `${actorName} reached a ${streak}-day witnessing streak`,
        detail: 'Personal milestone',
        dateKey: dayKey
      });
      if (item) achievements.push(item);
    });
  });

  const logsByTeam = new Map();
  visibleLogs.forEach(log => {
    const teamName = String(log.groupName || '');
    if (!teamName) return;
    if (!logsByTeam.has(teamName)) logsByTeam.set(teamName, []);
    logsByTeam.get(teamName).push(log);
  });

  logsByTeam.forEach((teamLogs, teamName) => {
    const groupId = getAchievementGroupId(teamLogs[0]);
    [10, 50, 100, 500, 1000, 10000].forEach(target => {
      if (teamLogs.length < target) return;
      const milestoneLog = teamLogs[target - 1];
      const item = createAchievement({
        id: `team:count:${groupId || teamName}:${target}`,
        type: 'team', groupId, teamName,
        title: `${teamName} reached ${target.toLocaleString()} conversations`,
        detail: 'Team milestone',
        dateKey: achievementDateKey(milestoneLog)
      });
      if (item) achievements.push(item);
    });

    const chatsByDate = new Map();
    teamLogs.forEach(log => {
      const dayKey = achievementDateKey(log);
      chatsByDate.set(dayKey, (chatsByDate.get(dayKey) || 0) + 1);
    });
    let record = 0;
    [...chatsByDate.entries()].sort(([first], [second]) => first.localeCompare(second)).forEach(([dayKey, count]) => {
      if (count <= record) return;
      record = count;
      const item = createAchievement({
        id: `team:record:${groupId || teamName}:${dayKey}`,
        type: 'team', groupId, teamName,
        title: `${teamName} set a new daily record of ${count.toLocaleString()} conversations`,
        detail: 'Team daily record',
        dateKey: dayKey
      });
      if (item) achievements.push(item);
    });
  });

  return achievements.sort((first, second) => second.at.localeCompare(first.at)
    || first.title.localeCompare(second.title));
}

async function loadAchievementReactions(achievements) {
  const records = new Map();
  if (!achievements.length) return records;
  const supabase = window.getSupabaseClient ? window.getSupabaseClient() : null;
  if (!supabase) {
    const local = JSON.parse(localStorage.getItem('tracking_achievement_reactions') || '{}');
    achievements.forEach(item => { records.set(item.id, Array.isArray(local[item.id]) ? local[item.id] : []); });
    return records;
  }
  const { data, error } = await supabase
    .from('achievement_reactions')
    .select('achievement_id, user_id, emoji')
    .in('achievement_id', achievements.map(item => item.id));
  if (error) throw new Error(error.message);
  (data || []).forEach(record => {
    if (!records.has(record.achievement_id)) records.set(record.achievement_id, []);
    records.get(record.achievement_id).push({ userId: record.user_id, emoji: record.emoji });
  });
  return records;
}

function achievementReactionKey(achievementId, userId, emoji) {
  return JSON.stringify([achievementId, userId, emoji]);
}

function setDisplayedAchievementReaction(achievementId, userId, emoji, selected) {
  const records = achievementReactionRecords.get(achievementId) || [];
  const next = records.filter(record => record.userId !== userId || record.emoji !== emoji);
  if (selected) next.push({ userId, emoji });
  achievementReactionRecords.set(achievementId, next);
  achievementReactionRevision++;
}

function updateAchievementReactionView(achievementId, { repaint = false, errorMessage } = {}) {
  const view = achievementReactionViews.get(achievementId);
  if (view) {
    if (repaint) view.paint();
    if (errorMessage !== undefined) view.error.textContent = errorMessage;
  }
  const dialog = document.getElementById('achievement-reaction-picker');
  if (!dialog?.open || activeAchievementForReaction?.id !== achievementId) return;
  const records = achievementReactionRecords.get(achievementId) || [];
  const userId = currentUser?.authUserId;
  dialog.querySelectorAll('.achievement-reaction-choice').forEach(button => {
    const emoji = button.dataset.emoji;
    button.setAttribute('aria-pressed', String(records.some(record => record.userId === userId && record.emoji === emoji)));
    button.setAttribute('aria-busy', String(pendingAchievementReactions.has(achievementReactionKey(achievementId, userId, emoji))));
  });
  if (errorMessage !== undefined) document.getElementById('achievement-reaction-status').textContent = errorMessage;
}

async function toggleAchievementReaction(achievement, emoji) {
  const userId = currentUser?.authUserId;
  if (!userId || !achievement.groupId) return false;
  const achievementId = achievement.id;
  const key = achievementReactionKey(achievementId, userId, emoji);
  if (pendingAchievementReactions.has(key)) return false;
  const current = achievementReactionRecords.get(achievementId) || [];
  const existing = current.some(record => record.userId === userId && record.emoji === emoji);
  pendingAchievementReactions.add(key);
  setDisplayedAchievementReaction(achievementId, userId, emoji, !existing);
  updateAchievementReactionView(achievementId, { repaint: true, errorMessage: '' });
  let errorMessage;
  try {
    const supabase = window.getSupabaseClient ? window.getSupabaseClient() : null;
    if (supabase) {
      const request = supabase.from('achievement_reactions');
      const result = existing
        ? await request.delete().eq('achievement_id', achievementId).eq('user_id', userId).eq('emoji', emoji)
        : await request.insert([{ achievement_id: achievementId, user_id: userId, emoji }]);
      if (result.error && (existing || result.error.code !== '23505')) throw result.error;
    } else {
      const local = JSON.parse(localStorage.getItem('tracking_achievement_reactions') || '{}');
      const next = (local[achievementId] || []).filter(record => record.userId !== userId || record.emoji !== emoji);
      if (!existing) next.push({ userId, emoji });
      local[achievementId] = next;
      localStorage.setItem('tracking_achievement_reactions', JSON.stringify(local));
    }
  } catch (error) {
    console.warn('Unable to save achievement reaction:', error.message);
    errorMessage = 'Could not save that reaction. Please try again.';
    if (currentUser?.authUserId === userId) setDisplayedAchievementReaction(achievementId, userId, emoji, existing);
  } finally {
    pendingAchievementReactions.delete(key);
    achievementReactionRevision++;
    if (currentUser?.authUserId === userId) {
      updateAchievementReactionView(achievementId, { repaint: Boolean(errorMessage), errorMessage });
    }
  }
  return !errorMessage;
}

function openAchievementReactionPicker(achievement) {
  const dialog = document.getElementById('achievement-reaction-picker');
  const options = document.getElementById('achievement-reaction-options');
  if (!dialog || !options) return;
  activeAchievementForReaction = achievement;
  dialog.setAttribute('aria-label', `React to: ${achievement.title}`);
  options.replaceChildren(...achievementReactionChoices.map(choice => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'achievement-reaction-choice';
    button.dataset.emoji = choice.emoji;
    button.textContent = choice.emoji;
    button.setAttribute('aria-label', choice.name);
    button.setAttribute('title', choice.name);
    button.addEventListener('click', () => { void toggleAchievementReaction(achievement, choice.emoji); });
    return button;
  }));
  if (!dialog.open) dialog.showModal();
  updateAchievementReactionView(achievement.id, { errorMessage: '' });
}

function renderAchievementCard(achievement, members, reactionViews) {
  const card = document.createElement('article');
  card.className = 'achievement';
  const summary = document.createElement('div');
  summary.className = 'achievement-summary';
  const title = document.createElement('h4');
  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'achievement-trigger';
  const boldName = achievement.actorName || achievement.teamName;
  if (boldName && achievement.title.startsWith(boldName)) {
    const name = document.createElement('strong');
    name.textContent = boldName;
    trigger.append(name, document.createTextNode(achievement.title.slice(boldName.length)));
  } else {
    trigger.textContent = achievement.title;
  }
  trigger.setAttribute('aria-label', `React to: ${achievement.title}`);
  trigger.addEventListener('click', () => openAchievementReactionPicker(achievement));
  title.appendChild(trigger);
  const detail = document.createElement('p');
  detail.textContent = achievement.detail;
  summary.append(title, detail);

  const chips = document.createElement('div');
  chips.className = 'reaction-chips reaction-stack';
  chips.setAttribute('role', 'group');
  const total = document.createElement('span');
  total.className = 'reaction-stack-total';
  total.setAttribute('aria-hidden', 'true');
  const error = document.createElement('p');
  error.className = 'achievement-reaction-error';
  error.setAttribute('role', 'status');
  function paint() {
    const focusedEmoji = chips.contains(document.activeElement) ? document.activeElement.dataset.emoji : '';
    const reactions = achievementReactionRecords.get(achievement.id) || [];
    const buttons = [];
    let reactionTotal = 0;
    achievementReactionChoices.forEach(choice => {
      const matching = reactions.filter(record => record.emoji === choice.emoji);
      if (!matching.length) return;
      reactionTotal += matching.length;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'reaction-stack-button';
      button.dataset.emoji = choice.emoji;
      const reacted = matching.some(record => record.userId === currentUser?.authUserId);
      const names = matching.map(record => {
        if (record.userId === currentUser?.authUserId) return `${currentUser.name} (you)`;
        return members.find(member => String(member.authUserId) === String(record.userId))?.name || 'A teammate';
      });
      const glyph = document.createElement('span');
      glyph.textContent = choice.emoji;
      glyph.setAttribute('aria-hidden', 'true');
      button.append(glyph);
      button.title = `${formatReactionCount(matching.length)} · ${names.join(', ')}`;
      button.setAttribute('aria-label', `${choice.name}: ${formatReactionCount(matching.length)}${reacted ? '. Remove your reaction' : ''}. ${names.join(', ')}`);
      button.setAttribute('aria-pressed', String(reacted));
      button.addEventListener('click', () => { void toggleAchievementReaction(achievement, choice.emoji); });
      buttons.push(button);
    });
    chips.replaceChildren(...buttons);
    if (reactionTotal) {
      total.textContent = String(reactionTotal);
      chips.setAttribute('aria-label', `${formatReactionCount(reactionTotal)} total`);
      chips.append(total);
    }
    if (focusedEmoji) (buttons.find(button => button.dataset.emoji === focusedEmoji) || trigger).focus({ preventScroll: true });
  }
  summary.append(error);
  card.append(summary, chips);
  reactionViews.set(achievement.id, { paint, error });
  paint();
  return card;
}

async function renderTeamAchievements(cachedLogs, cachedMembers, preserve = false) {
  const list = document.getElementById('team-achievements-list');
  if (!list) return;
  const renderVersion = ++achievementRenderVersion;
  const user = currentUser;
  try {
    const [logs, members] = await Promise.all([cachedLogs ?? loadChatLogsFromSupabase(), cachedMembers ?? loadTeamDataFromSupabase()]);
    if (renderVersion !== achievementRenderVersion || currentUser !== user) return;
    const achievements = buildDashboardAchievements(logs, members);
    const reactionRevision = achievementReactionRevision;
    const reactions = await loadAchievementReactions(achievements);
    if (renderVersion !== achievementRenderVersion || currentUser !== user) return;
    // A read started during a save can return before the optimistic change reaches the server.
    if (reactionRevision === achievementReactionRevision && pendingAchievementReactions.size === 0) {
      achievementReactionRecords = reactions;
    }
    const reactionViews = new Map();
    if (!achievements.length) {
      list.innerHTML = '<p class="empty-state">Your team achievements will show up here as you make progress together.</p>';
    } else {
      list.replaceChildren(...achievements.slice(0, achievementDisplayLimit).map(item => renderAchievementCard(item, members, reactionViews)));
    }
    achievementReactionViews = reactionViews;
    const more = document.getElementById('more-achievements');
    if (more) more.hidden = achievements.length <= achievementDisplayLimit;
  } catch (error) {
    if (renderVersion !== achievementRenderVersion || currentUser !== user) return;
    console.warn('Unable to load team achievements:', error);
    if (preserve) return false;
    achievementReactionViews.clear();
    list.innerHTML = '<p class="empty-state">Team achievements are unavailable right now.</p>';
  }
}

document.getElementById('more-achievements')?.addEventListener('click', () => {
  achievementDisplayLimit += additionalAchievementCount;
  void renderTeamAchievements();
});

window.prefillAppointDirector = function(groupName) {
  const groupInput = document.getElementById('group-name');
  const nameInput = document.getElementById('director-name');
  if (groupInput) groupInput.value = groupName;
  if (nameInput) nameInput.focus();
};

window.deleteGroupOnly = async function(groupName) {
  if (!confirm(`Delete group "${groupName}" and all associated data?`)) return;

  const supabase = window.getSupabaseClient ? window.getSupabaseClient() : null;

  try {
    if (supabase) {
      const { data: groupRows } = await supabase
        .from('groups')
        .select('id')
        .eq('name', groupName);

      if (groupRows && groupRows.length) {
        for (const g of groupRows) {
          const { error: groupDeleteError } = await supabase
            .from('groups')
            .delete()
            .eq('id', g.id);

          if (groupDeleteError) {
            console.warn('Supabase group delete failed:', groupDeleteError.message);
          }
        }
      }
    }

    let localTeam = getStoredArray('evangelism_team');
    localTeam = localTeam.filter(m => m.groupName !== groupName);
    localStorage.setItem('evangelism_team', JSON.stringify(localTeam));

    let localResources = getStoredArray('evangelism_resources');
    localResources = localResources.filter(r => r.groupName !== groupName);
    localStorage.setItem('evangelism_resources', JSON.stringify(localResources));

    let localLogs = getStoredArray('evangelism_logs');
    localLogs = localLogs.filter(l => l.groupName !== groupName);
    localStorage.setItem('evangelism_logs', JSON.stringify(localLogs));

    let localEvents = getStoredArray(eventCacheKey());
    localEvents = localEvents.filter(e => e.groupName !== groupName);
    localStorage.setItem(eventCacheKey(), JSON.stringify(localEvents));

    const cachedGroupIds = JSON.parse(localStorage.getItem('evangelism_group_ids') || '{}');
    delete cachedGroupIds[groupName];
    localStorage.setItem('evangelism_group_ids', JSON.stringify(cachedGroupIds));

    const localCategories = JSON.parse(localStorage.getItem('evangelism_needgod_groups') || '{}');
    delete localCategories[groupName];
    localStorage.setItem('evangelism_needgod_groups', JSON.stringify(localCategories));
    const localCountries = JSON.parse(localStorage.getItem('evangelism_group_countries') || '{}');
    delete localCountries[groupName];
    localStorage.setItem('evangelism_group_countries', JSON.stringify(localCountries));

    if (activeGroupName === groupName) {
      activeGroupName = null;
    }

    await renderTeam();
    if (currentUser && currentUser.role === 'super_admin') await renderSuperAdminPanel();
  } catch (error) {
    console.warn('Group deletion failed:', error);
    alert('Unable to delete group right now.');
  }
};

const ADMIN_GROUP_PAGE_SIZE = 10;
const adminGroupState = {
  offset: 0,
  hasMore: true,
  loadedCount: 0,
  requestId: 0,
  initialized: false,
  dirty: true,
  loading: false
};
let adminAccountSetupStatuses = null;
let adminAccountSetupStatusLoaded = false;
let adminGroupSearchTimer = null;

function invalidateAdminAccountSetupStatuses() {
  adminAccountSetupStatuses = null;
  adminAccountSetupStatusLoaded = false;
}

async function renderSuperAdminPanel({ reset = true } = {}) {
  if (!ensureUserSession() || currentUser.role !== 'super_admin') return;

  const disclosure = document.getElementById('admin-groups-disclosure');
  const directorList = document.getElementById('director-list');
  const loginStatusWarning = document.getElementById('admin-login-status-warning');
  const categoryStatusWarning = document.getElementById('admin-category-status-warning');
  const status = document.getElementById('admin-group-status');
  const loadMoreButton = document.getElementById('admin-load-more-groups');

  if (!disclosure.open) {
    adminGroupState.dirty = true;
    return;
  }

  if (reset) {
    adminGroupState.offset = 0;
    adminGroupState.hasMore = true;
    adminGroupState.loadedCount = 0;
    adminGroupState.requestId += 1;
    adminGroupState.initialized = false;
    directorList.innerHTML = '';
    loginStatusWarning.hidden = true;
    categoryStatusWarning.hidden = true;
  } else if (adminGroupState.loading || !adminGroupState.hasMore) {
    return;
  }

  const requestId = ++adminGroupState.requestId;
  adminGroupState.loading = true;
  loadMoreButton.disabled = true;
  loadMoreButton.hidden = true;
  status.textContent = 'Loading groups...';

  try {
    const supabase = window.getSupabaseClient ? window.getSupabaseClient() : null;
    const search = document.getElementById('admin-group-search').value.trim();
    const country = document.getElementById('admin-group-country-filter').value.trim();
    const timezone = document.getElementById('admin-group-timezone-filter').value.trim();
    const sort = document.getElementById('admin-group-sort').value;
    const offset = reset ? 0 : adminGroupState.offset;
    let groups;

  if (supabase) {
    let request = supabase
      .from('groups')
      .select('id, name, country, timezone, created_at');
    if (search) request = request.ilike('name', `%${search}%`);
    if (country) request = request.ilike('country', `%${country}%`);
    if (timezone) request = request.ilike('timezone', `%${timezone}%`);

    const sortOptions = {
      newest: ['created_at', false],
      oldest: ['created_at', true],
      'name-asc': ['name', true],
      'name-desc': ['name', false],
      country: ['country', true],
      timezone: ['timezone', true]
    };
    const [sortColumn, ascending] = sortOptions[sort] || sortOptions.newest;
    request = request
      .order(sortColumn, { ascending, nullsFirst: false })
      .order('name', { ascending: true })
      .range(offset, offset + ADMIN_GROUP_PAGE_SIZE - 1);

    const { data, error } = await request;
    if (error) throw new Error(error.message);
    groups = data || [];
  } else {
    groups = loadLocalGroupsFromStorage();
    const normalize = value => String(value || '').toLocaleLowerCase();
    groups = groups.filter(group => (
      (!search || normalize(group.name).includes(normalize(search)))
      && (!country || normalize(group.country).includes(normalize(country)))
      && (!timezone || normalize(group.timezone).includes(normalize(timezone)))
    ));
    groups.sort((first, second) => {
      if (sort === 'name-asc') return first.name.localeCompare(second.name);
      if (sort === 'name-desc') return second.name.localeCompare(first.name);
      if (sort === 'country') return (first.country || '').localeCompare(second.country || '');
      if (sort === 'timezone') return (first.timezone || '').localeCompare(second.timezone || '');
      if (first.created_at && second.created_at) {
        const dateOrder = Date.parse(second.created_at) - Date.parse(first.created_at);
        return sort === 'oldest' ? -dateOrder : dateOrder;
      }
      return first.name.localeCompare(second.name);
    });
    groups = groups.slice(offset, offset + ADMIN_GROUP_PAGE_SIZE);
  }

  const categoryStatusById = new Map();
  let needGodCategoriesAvailable = true;
  const groupIds = groups.map(group => group.id).filter(Boolean);
  if (supabase && groupIds.length) {
    try {
      const { data, error } = await supabase
        .from('admin_group_categories')
        .select('group_id, needgod_net')
        .in('group_id', groupIds);
      if (error) throw new Error(error.message);
      (data || []).forEach(category => {
        categoryStatusById.set(String(category.group_id), Boolean(category.needgod_net));
      });
    } catch (error) {
      console.warn('Unable to load private group categories:', error);
      needGodCategoriesAvailable = false;
    }
  } else {
    const localCategories = JSON.parse(localStorage.getItem('evangelism_needgod_groups') || '{}');
    groups.forEach(group => {
      categoryStatusById.set(String(group.id || group.name), Boolean(localCategories[group.name]));
    });
  }

  if (requestId !== adminGroupState.requestId) return;

  let team;
  if (supabase && groupIds.length) {
    const { data, error } = await supabase
      .from('users')
      .select('auth_user_id, full_name, email, role, group_id')
      .in('group_id', groupIds);
    if (error) throw new Error(error.message);
    const groupNamesById = new Map(groups.map(group => [String(group.id), group.name]));
    team = (data || []).map(user => ({
      authUserId: user.auth_user_id,
      name: user.full_name,
      email: user.email,
      role: user.role,
      groupId: user.group_id,
      groupName: groupNamesById.get(String(user.group_id)) || ''
    }));
  } else if (supabase) {
    team = [];
  } else {
    team = getStoredArray('evangelism_team').filter(member =>
      groups.some(group => group.name === member.groupName));
  }

  if (!adminAccountSetupStatusLoaded && supabase
    && team.some(member => member.role === 'director' || member.role === 'super_admin')) {
    try {
      adminAccountSetupStatuses = await loadAdminAccountSetupStatuses();
    } catch (error) {
      console.warn('Unable to load account setup status:', error);
      loginStatusWarning.textContent = 'Account setup status is unavailable. Run the updated supabase-schema.sql in the Supabase SQL editor.';
      loginStatusWarning.hidden = false;
    }
    adminAccountSetupStatusLoaded = true;
  }

  if (requestId !== adminGroupState.requestId) return;

  const needGodFilter = document.getElementById('admin-group-needgod-filter').value;
  const matchingGroups = groups.filter(group => {
    const key = String(group.id || group.name);
    const isNeedGod = categoryStatusById.get(key) === true;
    return needGodFilter === 'all'
      || (needGodFilter === 'yes' && isNeedGod)
      || (needGodFilter === 'no' && !isNeedGod);
  });
  const groupIndexOffset = adminGroupState.offset;
  adminGroupState.offset += groups.length;
  adminGroupState.loadedCount += matchingGroups.length;
  adminGroupState.hasMore = groups.length === ADMIN_GROUP_PAGE_SIZE;
  adminGroupState.initialized = true;
  adminGroupState.dirty = false;

  if (groups.length && !needGodCategoriesAvailable) {
    categoryStatusWarning.textContent = 'Private group categories are unavailable. Run the updated supabase-schema.sql in the Supabase SQL editor.';
    categoryStatusWarning.hidden = false;
  } else {
    categoryStatusWarning.hidden = true;
  }

  if (!groups.length && reset) {
    directorList.innerHTML = '<li class="empty-state">No groups match these filters.</li>';
  } else if (!matchingGroups.length && !directorList.children.length) {
    const emptyMessage = adminGroupState.hasMore
      ? 'No groups match in this batch. Load more groups to continue.'
      : 'No groups match these filters.';
    directorList.innerHTML = `<li class="empty-state">${emptyMessage}</li>`;
  } else if (directorList.querySelector('.empty-state')) {
    directorList.innerHTML = '';
  }

  matchingGroups.forEach((group, index) => {
  const groupName = group.name;
  const director = team.find(m => m.groupName === groupName && (m.role === 'director' || m.role === 'super_admin'));
  const membersCount = team.filter(m => m.groupName === groupName).length;

    const li = document.createElement('li');
    li.className = 'log-item';
    li.style.cursor = 'pointer';
    li.title = `Open ${groupName} as director view`;
    const isActive = activeGroupName === groupName;

    const headerDiv = document.createElement('div');
    headerDiv.className = 'log-item-header';

    if (director) {
      const roleLabel = director.role === 'super_admin' ? 'System Admin & Director' : 'Director';
      const isAccountSetup = adminAccountSetupStatuses && adminAccountSetupStatuses.get(String(director.authUserId));
      const setupLabel = isAccountSetup === false
        ? '<span class="login-setup-badge">Account Not Setup</span>'
        : '';
      headerDiv.innerHTML = `
        <span class="log-item-title">${escapeHtml(director.name)} (${roleLabel})${setupLabel}</span>
        <span class="badge group-tag">${escapeHtml(groupName)}</span>
      `;
    } else {
      headerDiv.innerHTML = `
        <span class="log-item-title" style="color: var(--text-muted); font-style: italic;">No Director Assigned</span>
        <span class="badge group-tag">${escapeHtml(groupName)}</span>
      `;
    }
    li.appendChild(headerDiv);

    const notesP = document.createElement('p');
    notesP.className = 'log-item-notes';
    notesP.textContent = director ? `${director.email} | ${membersCount} member(s)` : `${membersCount} member(s)`;
    li.appendChild(notesP);

    const countryRow = document.createElement('p');
    countryRow.className = 'log-item-notes';
    countryRow.textContent = `Country: ${group.country || 'Not set'} | Timezone: ${group.timezone || 'UTC'}`;
    li.appendChild(countryRow);

    const countryForm = document.createElement('form');
    countryForm.className = 'group-country-form';
    const countryLabel = document.createElement('label');
    const groupIndex = groupIndexOffset + index;
    countryLabel.htmlFor = `group-country-${groupIndex}`;
    countryLabel.textContent = 'Group country';
    const countryInput = document.createElement('input');
    countryInput.type = 'text';
    countryInput.id = `group-country-${groupIndex}`;
    countryInput.value = group.country || '';
    countryInput.placeholder = 'e.g., United States';
    countryInput.autocomplete = 'country-name';
    countryInput.maxLength = 100;
    const saveCountryButton = document.createElement('button');
    saveCountryButton.type = 'submit';
    saveCountryButton.className = 'btn-action edit';
    saveCountryButton.textContent = 'Save Country';
    countryForm.append(countryLabel, countryInput, saveCountryButton);
    countryForm.addEventListener('click', event => event.stopPropagation());
    countryForm.addEventListener('submit', async event => {
      event.preventDefault();
      event.stopPropagation();
      saveCountryButton.disabled = true;
      try {
        await saveGroupCountry(groupName, group.id, countryInput.value);
        await renderSuperAdminPanel();
      } catch (error) {
        console.warn('Group country update failed:', error);
        alert(`Unable to save this group country: ${error.message}`);
      } finally {
        saveCountryButton.disabled = false;
      }
    });
    li.appendChild(countryForm);

    const categoryForm = document.createElement('form');
    categoryForm.className = 'checkbox-label';
    categoryForm.dataset.groupName = groupName;
    categoryForm.dataset.groupId = group.id || '';
    const categoryInput = document.createElement('input');
    categoryInput.type = 'checkbox';
    categoryInput.id = `needgod-category-${groupIndex}`;
    categoryInput.checked = categoryStatusById.get(String(group.id || group.name)) === true;
    categoryInput.disabled = !needGodCategoriesAvailable;
    const categoryLabel = document.createElement('label');
    categoryLabel.htmlFor = categoryInput.id;
    categoryLabel.textContent = 'NeedGod.net';
    categoryForm.append(categoryInput, categoryLabel);
    const saveCategoryButton = document.createElement('button');
    saveCategoryButton.type = 'submit';
    saveCategoryButton.className = 'btn-action edit';
    saveCategoryButton.textContent = 'Save Category';
    saveCategoryButton.disabled = !needGodCategoriesAvailable;
    categoryForm.appendChild(saveCategoryButton);
    categoryForm.addEventListener('click', event => event.stopPropagation());
    categoryForm.addEventListener('submit', async event => {
      event.preventDefault();
      event.stopPropagation();
      saveCategoryButton.disabled = true;
      try {
        await saveNeedGodGroupCategory(groupName, group.id, categoryInput.checked);
        await renderSuperAdminPanel();
      } catch (error) {
        console.warn('Group category update failed:', error);
        alert(`Unable to save this group category: ${error.message}`);
      } finally {
        saveCategoryButton.disabled = false;
      }
    });
    li.appendChild(categoryForm);

    const actionsDiv = document.createElement('div');
    actionsDiv.className = 'log-actions';

    const btnOpen = document.createElement('button');
    btnOpen.className = 'btn-action edit';
    btnOpen.textContent = isActive ? 'Active Group' : 'Open Group';
    btnOpen.onclick = (e) => {
      e.stopPropagation();
      setActiveGroupContext(groupName);
    };
    actionsDiv.appendChild(btnOpen);

    if (director) {
      const btnEdit = document.createElement('button');
      btnEdit.className = 'btn-action edit';
      btnEdit.textContent = 'Edit Director';
      btnEdit.onclick = (e) => {
        e.stopPropagation();
        openEditUserModal(director.authUserId);
      };
      actionsDiv.appendChild(btnEdit);

      const btnDelete = document.createElement('button');
      btnDelete.className = 'btn-action delete';
      btnDelete.textContent = 'Remove Director';
      btnDelete.onclick = (e) => {
        e.stopPropagation();
        deleteUser(director.authUserId);
      };
      actionsDiv.appendChild(btnDelete);
    } else {
      const btnAppoint = document.createElement('button');
      btnAppoint.className = 'btn-action edit';
      btnAppoint.textContent = 'Appoint Director';
      btnAppoint.onclick = (e) => {
        e.stopPropagation();
        prefillAppointDirector(groupName);
      };
      actionsDiv.appendChild(btnAppoint);

      const btnDeleteGrp = document.createElement('button');
      btnDeleteGrp.className = 'btn-action delete';
      btnDeleteGrp.textContent = 'Delete Group';
      btnDeleteGrp.onclick = (e) => {
        e.stopPropagation();
        deleteGroupOnly(groupName);
      };
      actionsDiv.appendChild(btnDeleteGrp);
    }

    li.appendChild(actionsDiv);

    li.addEventListener('click', (event) => {
      if (event.target.closest('button')) return;
      setActiveGroupContext(groupName);
    });

    directorList.appendChild(li);
    });

    status.textContent = `Showing ${adminGroupState.loadedCount} matching group${adminGroupState.loadedCount === 1 ? '' : 's'} (${adminGroupState.offset} loaded).`;
    loadMoreButton.hidden = !adminGroupState.hasMore;
    loadMoreButton.disabled = false;
  } catch (error) {
    if (requestId !== adminGroupState.requestId) return;
    console.warn('Unable to load admin groups:', error);
    adminGroupState.dirty = true;
    status.textContent = `Unable to load groups: ${error.message}`;
    loadMoreButton.hidden = true;
    loadMoreButton.disabled = false;
  } finally {
    if (requestId === adminGroupState.requestId) {
      adminGroupState.loading = false;
    }
  }
}

document.getElementById('admin-groups-disclosure').addEventListener('toggle', event => {
  if (event.currentTarget.open && adminGroupState.dirty) {
    renderSuperAdminPanel({ reset: true });
  }
});

document.getElementById('admin-load-more-groups').addEventListener('click', () => {
  renderSuperAdminPanel({ reset: false });
});

document.getElementById('admin-group-search').addEventListener('input', () => {
  clearTimeout(adminGroupSearchTimer);
  adminGroupSearchTimer = setTimeout(() => renderSuperAdminPanel({ reset: true }), 250);
});

['admin-group-country-filter', 'admin-group-timezone-filter'].forEach(id => {
  document.getElementById(id).addEventListener('input', () => {
    clearTimeout(adminGroupSearchTimer);
    adminGroupSearchTimer = setTimeout(() => renderSuperAdminPanel({ reset: true }), 250);
  });
});

['admin-group-sort', 'admin-group-needgod-filter'].forEach(id => {
  document.getElementById(id).addEventListener('change', () => renderSuperAdminPanel({ reset: true }));
});

// --- USER EDIT & DELETE MODAL (SUPER ADMIN & DIRECTORS) ---
window.openEditUserModal = async function(userId) {
  const team = await loadTeamDataFromSupabase();
  const u = team.find(m => m.authUserId === userId);
  if (!u) return;

  if (!canManageUser(u)) {
    alert('You do not have permission to edit this account.');
    return;
  }

  document.getElementById('edit-user-id').value = u.authUserId;
  document.getElementById('edit-user-name').value = u.name;
  document.getElementById('edit-user-email').value = u.email;
  document.getElementById('edit-user-role').value = u.role;
  document.getElementById('edit-user-role').disabled = currentUser.role === 'admin';

  const groupSelect = document.getElementById('edit-user-group');
  const supabase = window.getSupabaseClient ? window.getSupabaseClient() : null;
  let groups = [];
  if (currentUser.role === 'super_admin') {
    if (supabase) {
      const { data, error } = await supabase.from('groups').select('id, name').order('name');
      if (error) {
        console.warn('Unable to load groups for user editing:', error.message);
        alert('Unable to load groups. Please try again before editing this user.');
        return;
      }
      groups = data || [];
    } else {
      groups = loadLocalGroupsFromStorage();
    }
  } else if (u.groupId || u.groupName) {
    groups = [{ id: u.groupId || '', name: u.groupName || 'Current group' }];
  }

  groupSelect.innerHTML = '';
  const addGroupOption = (group, isUnassigned) => {
    const option = document.createElement('option');
    option.value = group.id ? String(group.id) : (isUnassigned ? '' : group.name);
    option.textContent = isUnassigned ? 'System (no group)' : group.name;
    option.dataset.groupId = group.id ? String(group.id) : '';
    option.dataset.groupName = isUnassigned ? 'System' : group.name;
    groupSelect.appendChild(option);
  };

  if (currentUser.role === 'super_admin') {
    addGroupOption({ id: '', name: 'System' }, true);
  }
  groups.forEach(group => addGroupOption(group, false));
  if (!groupSelect.options.length) {
    addGroupOption({ id: '', name: 'System' }, true);
  }

  let selectedGroup = u.groupId
    ? Array.from(groupSelect.options).find(option => option.dataset.groupId === String(u.groupId))
    : null;
  if (!selectedGroup && u.groupName && u.groupName !== 'System') {
    selectedGroup = Array.from(groupSelect.options).find(option => option.dataset.groupName === u.groupName);
  }
  if (!selectedGroup && u.groupId) {
    addGroupOption({ id: u.groupId, name: u.groupName || 'Current group' }, false);
    selectedGroup = groupSelect.options[groupSelect.options.length - 1];
  }
  if (selectedGroup) {
    groupSelect.value = selectedGroup.value;
  } else if (currentUser.role === 'super_admin') {
    groupSelect.value = '';
  }
  groupSelect.disabled = currentUser.role !== 'super_admin';

  document.getElementById('edit-user-modal').classList.add('active');
};

document.getElementById('close-user-modal-btn').addEventListener('click', () => {
  document.getElementById('edit-user-modal').classList.remove('active');
});

document.getElementById('edit-user-form').addEventListener('submit', async (e) => {
  e.preventDefault();

  const uId = document.getElementById('edit-user-id').value;
  const updatedName = document.getElementById('edit-user-name').value.trim();
  const updatedRole = document.getElementById('edit-user-role').value;
  const groupSelect = document.getElementById('edit-user-group');
  const selectedGroupOption = groupSelect.selectedOptions[0];

  if (!uId || !updatedName) {
    alert('Please complete the user name.');
    return;
  }
  if (!selectedGroupOption) {
    alert('Please select a local group.');
    return;
  }

  const team = await loadTeamDataFromSupabase();
  const targetUser = team.find(m => m.authUserId === uId);
  if (!targetUser || !canManageUser(targetUser)) {
    alert('You do not have permission to edit this account.');
    return;
  }

  if (currentUser.role === 'director' && !['member', 'admin'].includes(updatedRole)) {
    alert('A director can only manage members and admins in their group.');
    return;
  }

  if (currentUser.role === 'admin' && updatedRole !== targetUser.role) {
    alert('Administrators cannot change a member’s role.');
    return;
  }

  const updatedGroupName = currentUser.role === 'super_admin'
    ? selectedGroupOption.dataset.groupName
    : targetUser.groupName;
  let groupId = currentUser.role === 'super_admin'
    ? selectedGroupOption.dataset.groupId || null
    : targetUser.groupId || null;

  if (currentUser.role !== 'super_admin' && updatedGroupName !== targetUser.groupName) {
    alert('Only the System Admin can move a member to a different team.');
    return;
  }

  const supabase = window.getSupabaseClient ? window.getSupabaseClient() : null;

  try {
    if (supabase && updatedGroupName !== 'System' && !groupId) {
      const { data: groupRows, error: groupError } = await supabase
        .from('groups')
        .select('id')
        .eq('name', updatedGroupName)
        .limit(1);
      if (groupError) throw new Error(groupError.message);
      if (!groupRows || !groupRows.length) {
        throw new Error(`Group "${updatedGroupName}" no longer exists.`);
      }
      groupId = groupRows[0].id;
    }

    const updatedUserPayload = {
      full_name: updatedName,
      role: updatedRole,
      group_id: groupId
    };

    if (supabase) {
      const { error: updateError } = await supabase
        .from('users')
        .update(updatedUserPayload)
        .eq('auth_user_id', uId);

      if (updateError) {
        throw new Error(updateError.message);
      }
    }

    const localTeam = getStoredArray('evangelism_team');
    const index = localTeam.findIndex(m => m.authUserId === uId);
    if (index !== -1) {
      localTeam[index].name = updatedName;
      localTeam[index].role = updatedRole;
      localTeam[index].groupName = updatedGroupName;
      localTeam[index].groupId = groupId;
      localStorage.setItem('evangelism_team', JSON.stringify(localTeam));
    }

    if (targetUser.name !== updatedName) {
      if (supabase) {
        const { error: photoUpdateError } = await supabase
          .from('team_photos')
          .update({ author_name: updatedName })
          .eq('author_id', uId);
        if (photoUpdateError) throw new Error(photoUpdateError.message);
      }

      const storedPhotos = getStoredArray('evangelism_team_photos').map(photo => (
        String(photo.authorId) === String(uId) ? { ...photo, authorName: updatedName } : photo
      ));
      localStorage.setItem('evangelism_team_photos', JSON.stringify(storedPhotos));
    }

    if (currentUser && uId === currentUser.authUserId) {
      currentUser.name = updatedName;
      userDisplayName.textContent = updatedName;
    }

    document.getElementById('edit-user-modal').classList.remove('active');
    await renderTeam();
    await renderTeamPhotos();
    renderEvangelistCheckboxes();
    await renderLogs();
    await Promise.all([renderWitnessesToday(), renderWitnessesToday('yesterday')]);
    await renderCalendar();
    if (currentUser && currentUser.role === 'super_admin') {
      invalidateAdminAccountSetupStatuses();
      await renderSuperAdminPanel();
    }
  } catch (error) {
    console.warn('User edit failed:', error);
    alert(`Unable to update this user right now: ${error.message}`);
  }
});

const memberDeletionDialog = document.getElementById('member-deletion-confirmation');
const memberDeletionForm = document.getElementById('member-deletion-form');
const memberDeletionNameInput = document.getElementById('member-deletion-name');
const memberDeletionSubmit = document.getElementById('confirm-member-deletion');

function openMemberDeletionConfirmation(memberName, groupName = null) {
  const expectedName = String(memberName || '').trim();
  memberDeletionForm.reset();
  memberDeletionDialog.returnValue = '';
  memberDeletionNameInput.dataset.expectedName = expectedName;
  document.getElementById('member-deletion-description').textContent = groupName
    ? `Are you sure you want to delete ${expectedName} and the team "${groupName}"? This cannot be undone.`
    : `Are you sure you want to delete ${expectedName}? This cannot be undone.`;
  memberDeletionSubmit.textContent = groupName ? 'Delete director and team' : 'Delete member';
  memberDeletionSubmit.disabled = true;

  return new Promise(resolve => {
    memberDeletionDialog.addEventListener('close', () => {
      resolve(memberDeletionDialog.returnValue === 'confirm');
    }, { once: true });
    memberDeletionDialog.showModal();
    memberDeletionNameInput.focus();
  });
}

memberDeletionNameInput.addEventListener('input', () => {
  const expected = memberDeletionNameInput.dataset.expectedName || '';
  memberDeletionSubmit.disabled = memberDeletionNameInput.value.trim().toLocaleLowerCase()
    !== expected.toLocaleLowerCase();
});
memberDeletionForm.addEventListener('submit', event => {
  event.preventDefault();
  const expected = memberDeletionNameInput.dataset.expectedName || '';
  if (memberDeletionNameInput.value.trim().toLocaleLowerCase() !== expected.toLocaleLowerCase()) return;
  memberDeletionDialog.close('confirm');
});
document.getElementById('cancel-member-deletion').addEventListener('click', () => memberDeletionDialog.close());

window.deleteUser = async function(userId, groupNameToDelete = null) {
  const team = await loadTeamDataFromSupabase();
  const targetUser = team.find(m => m.authUserId === userId);
  if (!targetUser || !canManageUser(targetUser)) {
    alert('You do not have permission to delete this account.');
    return;
  }
  if (!await openMemberDeletionConfirmation(targetUser.name, groupNameToDelete)) return;

  const supabase = window.getSupabaseClient ? window.getSupabaseClient() : null;

  try {
    if (supabase) {
      const { data: deleteResult, error: deleteAuthError } = await supabase.functions.invoke('delete-user', {
        body: { authUserId: userId }
      });
      if (deleteAuthError) {
        let functionMessage = deleteAuthError.message;
        if (deleteAuthError.context && typeof deleteAuthError.context.json === 'function') {
          try {
            const responseBody = await deleteAuthError.context.json();
            if (responseBody && responseBody.error) functionMessage = responseBody.error;
          } catch (error) {
            console.warn('Could not read delete-user response:', error);
          }
        }
        throw new Error(`${functionMessage} Deploy the delete-user Edge Function if it has not been deployed yet.`);
      }
      if (!deleteResult || deleteResult.ok !== true) {
        throw new Error(deleteResult && deleteResult.error ? deleteResult.error : 'The authentication account could not be deleted.');
      }

      if (groupNameToDelete) {
        const { data: groupRows } = await supabase
          .from('groups')
          .select('id')
          .eq('name', groupNameToDelete);

        if (groupRows && groupRows.length) {
          for (const g of groupRows) {
            const { error: groupDeleteError } = await supabase
              .from('groups')
              .delete()
              .eq('id', g.id);

            if (groupDeleteError) {
              console.warn('Supabase group delete failed:', groupDeleteError.message);
            }
          }
        }
      }
    }

    let localTeam = getStoredArray('evangelism_team');
    localTeam = localTeam.filter(m => m.authUserId !== userId);
    const localLogs = getStoredArray('evangelism_logs').map(log => (
      String(log.authorId) === String(userId)
        ? { ...log, authorId: targetUser.name, authorName: targetUser.name }
        : log
    ));
    localStorage.setItem('evangelism_logs', JSON.stringify(localLogs));

    if (groupNameToDelete) {
      localTeam = localTeam.filter(m => m.groupName !== groupNameToDelete);

      let localResources = getStoredArray('evangelism_resources');
      localResources = localResources.filter(r => r.groupName !== groupNameToDelete);
      localStorage.setItem('evangelism_resources', JSON.stringify(localResources));

      let localLogs = getStoredArray('evangelism_logs');
      localLogs = localLogs.filter(l => l.groupName !== groupNameToDelete);
      localStorage.setItem('evangelism_logs', JSON.stringify(localLogs));

      let localEvents = getStoredArray(eventCacheKey());
      localEvents = localEvents.filter(e => e.groupName !== groupNameToDelete);
      localStorage.setItem(eventCacheKey(), JSON.stringify(localEvents));

      const cachedGroupIds = JSON.parse(localStorage.getItem('evangelism_group_ids') || '{}');
      delete cachedGroupIds[groupNameToDelete];
      localStorage.setItem('evangelism_group_ids', JSON.stringify(cachedGroupIds));

      const localCategories = JSON.parse(localStorage.getItem('evangelism_needgod_groups') || '{}');
      delete localCategories[groupNameToDelete];
      localStorage.setItem('evangelism_needgod_groups', JSON.stringify(localCategories));

      const localCountries = JSON.parse(localStorage.getItem('evangelism_group_countries') || '{}');
      delete localCountries[groupNameToDelete];
      localStorage.setItem('evangelism_group_countries', JSON.stringify(localCountries));

      if (activeGroupName === groupNameToDelete) {
        activeGroupName = null;
      }
    }

    localStorage.setItem('evangelism_team', JSON.stringify(localTeam));

    await renderTeam();
    if (currentUser && currentUser.role === 'super_admin') {
      invalidateAdminAccountSetupStatuses();
      await renderSuperAdminPanel();
    }
  } catch (error) {
    console.warn('User deletion failed:', error);
    alert('Unable to delete this user right now.');
  }
};

// --- PASSWORD SETUP MODAL HANDLER (EMAIL LINK REDIRECT) ---
function showPasswordSetupModal() {
  const setModal = document.getElementById('set-password-modal');
  if (setModal) setModal.classList.add('active');
}

function getPasswordSetupLinkType() {
  const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
  const searchParams = new URLSearchParams(window.location.search);
  return (hashParams.get('type') || searchParams.get('type') || '').toLowerCase();
}

function hasPasswordSetupLink() {
  return ['recovery', 'signup', 'invite'].includes(getPasswordSetupLinkType())
    || new URLSearchParams(window.location.search).has('code');
}

function checkPasswordSetupRedirect() {
  if (['recovery', 'signup', 'invite'].includes(getPasswordSetupLinkType())) {
    showPasswordSetupModal();
  }
}

checkPasswordSetupRedirect();

const isPasswordSetupRedirect = hasPasswordSetupLink();
let passwordSetupCompleted = false;
const supabaseAuthCheck = window.getSupabaseClient ? window.getSupabaseClient() : null;
if (supabaseAuthCheck) {
  supabaseAuthCheck.auth.onAuthStateChange(async (event, session) => {
    if (!passwordSetupCompleted && isPasswordSetupRedirect && session
      && (event === 'PASSWORD_RECOVERY' || event === 'SIGNED_IN')) {
      showPasswordSetupModal();
    }
  });
}

document.querySelectorAll('.password-visibility-toggle').forEach((toggle) => {
  toggle.addEventListener('click', () => {
    const passwordInput = document.getElementById(toggle.dataset.passwordTarget);
    if (!passwordInput) return;

    const isVisible = passwordInput.type === 'text';
    passwordInput.type = isVisible ? 'password' : 'text';
    toggle.setAttribute('aria-pressed', String(!isVisible));
    toggle.setAttribute('aria-label', isVisible ? 'Show password' : 'Hide password');
  });
});

document.getElementById('set-password-form').addEventListener('submit', async (e) => {
  e.preventDefault();

  const newPassword = document.getElementById('new-password').value;
  const confirmPassword = document.getElementById('confirm-new-password').value;

  if (newPassword !== confirmPassword) {
    alert('Passwords do not match. Please check and try again.');
    return;
  }

  if (!window.updateUserPassword) {
    alert('Authentication service is not available.');
    return;
  }

  const result = await window.updateUserPassword(newPassword);
  if (!result.ok) {
    alert('Failed to set password: ' + result.message);
    return;
  }

  passwordSetupCompleted = true;
  if (window.history && window.history.replaceState) {
    window.history.replaceState(null, null, window.location.pathname);
  }

  const supabase = window.getSupabaseClient ? window.getSupabaseClient() : null;
  if (supabase) {
    try {
      const authUser = await window.getCurrentAuthUser();
      if (authUser && authUser.email) {
        await supabase
          .from('users')
          .update({ auth_user_id: authUser.id })
          .eq('email', authUser.email);
      }
    } catch (err) {
      console.warn('Could not link auth_user_id:', err);
    }
  }

  try {
    const signOutResult = await window.signOutUser('local');
    if (!signOutResult.ok) {
      alert(`Password was saved, but automatic sign-out failed: ${signOutResult.message}. Please close this page and sign in again.`);
      return;
    }
  } catch (error) {
    alert(`Password was saved, but automatic sign-out failed: ${error.message}. Please close this page and sign in again.`);
    return;
  }

  localStorage.removeItem(STAY_SIGNED_IN_KEY);
  if (localityDialog.open) localityDialog.close();
  currentUser = null;
  weeklyGoals.clear();
  dashboardScreen.classList.remove('active');
  authScreen.classList.add('active');
  document.getElementById('set-password-modal').classList.remove('active');
  alert('Your password has been saved. Please sign in with your new password.');
});

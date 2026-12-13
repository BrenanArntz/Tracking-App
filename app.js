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

// --- STATE MANAGEMENT ---
let currentUser = null;
let activeGroupName = null;
const releaseNotesSeenKeyPrefix = 'tracking_app_release_notes_seen';
let selectedStatsRange = 'all';
let selectedStatsScope = 'all-teams';
let selectedStatsMetric = 'chats';
let selectedStatsInterval = 'day';
let eventsView = 'list';
const pendingEventRsvpsKey = 'evangelism_pending_event_rsvps';
let eventRsvpSyncPromise = null;
let eventCalendarMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
let eventCalendarDate = new Date().toISOString().slice(0, 10);
let witnessTeamFilter = 'all-teams';
let logScopeFilter = 'all-teams';
let chatCalendarMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
let chatDateDefault = '';
let chatTimeDefault = '';
const chatLengthOptions = [
  ['under-10m', '10 min'],
  ['10-20m', '20 min'],
  ['about-30m', '30 min'],
  ['about-45m', '45 min'],
  ['about-1h', '60 min'],
  ['about-1-5h', '90 min'],
  ['90m-plus', '90+ min']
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

function showReleaseNotesIfNeeded() {
  const release = window.TRACKING_APP_CHANGELOG;
  if (!currentUser || !release || !release.version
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
  if (!changes.length || localStorage.getItem(getReleaseNotesSeenKey(release.version)) === 'true') return;

  document.getElementById('release-notes-title').textContent = release.title || "What's new";
  document.getElementById('release-notes-version').textContent = `Version ${release.version}`;
  const list = document.getElementById('release-notes-list');
  list.textContent = '';
  changes.forEach(change => {
    const item = document.createElement('li');
    item.textContent = change;
    list.appendChild(item);
  });

  const modal = document.getElementById('release-notes-modal');
  modal.classList.add('active');
  modal.setAttribute('aria-hidden', 'false');
  document.getElementById('release-notes-dismiss').focus();
}

function dismissReleaseNotes() {
  const release = window.TRACKING_APP_CHANGELOG;
  if (currentUser && release && release.version) {
    localStorage.setItem(getReleaseNotesSeenKey(release.version), 'true');
  }
  const modal = document.getElementById('release-notes-modal');
  modal.classList.remove('active');
  modal.setAttribute('aria-hidden', 'true');
}

document.getElementById('release-notes-dismiss').addEventListener('click', dismissReleaseNotes);
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && document.getElementById('release-notes-modal').classList.contains('active')) {
    dismissReleaseNotes();
  }
});

const installAppButton = document.getElementById('install-app-button');
const installAppInstructions = document.getElementById('install-app-instructions');
const installAppInstructionsText = document.getElementById('install-app-instructions-text');
let deferredInstallPrompt = null;

function isRunningAsInstalledApp() {
  const standaloneMode = window.matchMedia
    && (window.matchMedia('(display-mode: standalone)').matches
      || window.matchMedia('(display-mode: fullscreen)').matches);
  return Boolean(standaloneMode || navigator.standalone === true);
}

function updateInstallAppButton() {
  if (installAppButton) installAppButton.hidden = isRunningAsInstalledApp();
  if (isRunningAsInstalledApp() && installAppInstructions) installAppInstructions.hidden = true;
}

function showInstallAppInstructions() {
  if (!installAppInstructions || !installAppInstructionsText) return;

  const userAgent = navigator.userAgent || '';
  const isIOS = /iPhone|iPad|iPod/i.test(userAgent)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(userAgent);

  if (isIOS) {
    installAppInstructionsText.textContent = 'To install, tap your browser’s Share button, then choose “Add to Home Screen.” In Chrome, open the Share menu first.';
  } else if (isAndroid) {
    installAppInstructionsText.textContent = 'Open your browser menu (⋮), then choose “Install app” or “Add to Home screen” and confirm.';
  } else {
    installAppInstructionsText.textContent = 'Use your browser’s install icon in the address bar, or open its menu and choose “Install app” or “Install this site as an app.”';
  }

  installAppInstructions.hidden = false;
}

updateInstallAppButton();

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  deferredInstallPrompt = event;
});

document.getElementById('team-log-disclosure').addEventListener('toggle', event => {
  if (event.target.open) {
    renderLogs();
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
document.getElementById('home-new-chat')?.addEventListener('click', openChatProgressPicker);

document.querySelectorAll('[data-witness-filter]').forEach(button => {
  button.addEventListener('click', () => {
    witnessTeamFilter = button.dataset.witnessFilter;
    document.querySelectorAll('[data-witness-filter]').forEach(filterButton => {
      filterButton.setAttribute('aria-pressed', String(filterButton.dataset.witnessFilter === witnessTeamFilter));
    });
    void renderWitnessesToday('today');
    void renderWitnessesToday('yesterday');
    void renderChatCalendar();
  });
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

window.addEventListener('appinstalled', () => {
  deferredInstallPrompt = null;
  updateInstallAppButton();
});

if (installAppButton) {
  installAppButton.addEventListener('click', async () => {
    if (isRunningAsInstalledApp()) {
      updateInstallAppButton();
      return;
    }

    if (!deferredInstallPrompt) {
      showInstallAppInstructions();
      return;
    }

    const installPrompt = deferredInstallPrompt;
    deferredInstallPrompt = null;

    try {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        installAppButton.hidden = true;
      } else {
        showInstallAppInstructions();
      }
    } catch (error) {
      console.warn('App installation prompt failed:', error);
      showInstallAppInstructions();
    }
  });
}

const dismissInstallAppInstructionsButton = document.getElementById('dismiss-install-app-instructions');
if (dismissInstallAppInstructionsButton && installAppInstructions) {
  dismissInstallAppInstructionsButton.addEventListener('click', () => {
    installAppInstructions.hidden = true;
  });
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

    localStorage.setItem('evangelism_team', JSON.stringify(mapped));
    return mapped;
  } catch (error) {
    console.warn('Unable to load team data from Supabase, using localStorage fallback.', error);
    return getStoredArray('evangelism_team');
  }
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

async function loadChatLogsFromSupabase() {
  const supabase = window.getSupabaseClient ? window.getSupabaseClient() : null;
  if (!supabase) return getStoredArray('evangelism_logs');

  try {
    let { data, error } = await supabase.rpc('all_chat_logs_for_dashboard');
    if (error) {
      const fallback = currentUser?.role === 'super_admin'
        ? await supabase.from('chat_logs').select('*, groups!group_id(name)')
        : await supabase.from('chat_logs').select('*').eq('group_id', await getEffectiveGroupIdAsync());
      data = fallback.data;
      error = fallback.error;
    }

    if (error || !data) {
      console.warn('Supabase chat log query failed:', error ? error.message : 'No data returned.');
      return getStoredArray('evangelism_logs');
    }

    const mapped = data.map(log => ({
      id: log.id,
      authorId: log.author_id,
      authorName: getChatAuthorName({ authorId: log.author_id }) || log.author_name || '',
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
    console.warn('Unable to load chat logs from Supabase, using localStorage fallback.', error);
    return getStoredArray('evangelism_logs');
  }
}

async function loadEventsFromSupabase() {
  const supabase = window.getSupabaseClient ? window.getSupabaseClient() : null;
  if (!supabase) return getStoredArray('evangelism_events');

  try {
    const groupId = await getEffectiveGroupIdAsync();
    const groupTimezone = await getEffectiveGroupTimezone();
    const { data: eventsData, error: eventsError } = await supabase
      .from('events')
      // Stay within the columns granted for event browsing in tracking-app-dev.
      .select('id, group_id, title, event_datetime, event_timezone, status, location, description')
      .eq('group_id', groupId);

    if (eventsError || !eventsData) {
      console.warn('Supabase events query failed:', eventsError ? eventsError.message : 'No data returned.');
      const loadStatus = document.getElementById('event-load-status');
      if (loadStatus) loadStatus.textContent = 'Events could not be loaded. Check your connection and try again.';
      return getStoredArray('evangelism_events');
    }
    const loadStatus = document.getElementById('event-load-status');
    if (loadStatus) loadStatus.textContent = '';

    const eventIds = eventsData.map(e => String(e.id));
    let rsvpsByEvent = {};

    if (eventIds.length > 0) {
      const { data: rsvpsData, error: rsvpsError } = await supabase
        .from('event_rsvps')
        .select('event_id, user_id, response')
        .in('event_id', eventIds);

      if (!rsvpsError && rsvpsData) {
        rsvpsData.forEach(r => {
          if (!rsvpsByEvent[r.event_id]) {
            rsvpsByEvent[r.event_id] = {};
          }
          rsvpsByEvent[r.event_id][r.user_id] = r.response;
        });
      }
    }

    readPendingEventRsvps()
      .filter(rsvp => String(rsvp.userId) === String(currentUser?.authUserId)
        && eventIds.includes(String(rsvp.eventId)))
      .forEach(rsvp => {
        if (!rsvpsByEvent[rsvp.eventId]) rsvpsByEvent[rsvp.eventId] = {};
        rsvpsByEvent[rsvp.eventId][rsvp.userId] = rsvp.response;
      });

    const mapped = eventsData.map(event => ({
      id: String(event.id),
      groupName: getEffectiveGroupName(),
      title: event.title,
      datetime: event.event_datetime,
      timezone: event.event_timezone || groupTimezone,
      status: event.status || 'Confirmed',
      location: event.location,
      description: event.description || '',
      rsvps: rsvpsByEvent[String(event.id)] || {}
    }));

    localStorage.setItem('evangelism_events', JSON.stringify(mapped));
    return mapped;
  } catch (error) {
    console.warn('Unable to load events from Supabase, using localStorage fallback.', error);
    const loadStatus = document.getElementById('event-load-status');
    if (loadStatus) loadStatus.textContent = 'Events could not be loaded. Check your connection and try again.';
    return getStoredArray('evangelism_events');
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
}

async function syncPendingEventRsvps() {
  if (eventRsvpSyncPromise) return eventRsvpSyncPromise;
  eventRsvpSyncPromise = (async () => {
    const userId = currentUser?.authUserId;
    if (!userId) return false;
    let pending = readPendingEventRsvps().filter(item => String(item.userId) === String(userId));
    if (!pending.length) {
      const status = document.getElementById('event-rsvp-status');
      if (status) status.textContent = '';
      return false;
    }

    const supabase = window.getSupabaseClient ? window.getSupabaseClient() : null;
    if (!supabase || navigator.onLine === false) {
      const status = document.getElementById('event-rsvp-status');
      if (status) status.textContent = 'RSVP queued. It will retry when the connection returns.';
      return false;
    }

    const status = document.getElementById('event-rsvp-status');
    try {
      while (pending.length) {
        const item = pending[0];
        const latest = readPendingEventRsvps().find(candidate => (
          String(candidate.eventId) === String(item.eventId)
          && String(candidate.userId) === String(item.userId)
        ));
        if (!latest) {
          pending = readPendingEventRsvps().filter(candidate => String(candidate.userId) === String(userId));
          continue;
        }

        const { error } = await supabase.rpc('gowitness_event_rsvp', {
          p_event_id: latest.eventId,
          p_response: latest.response
        });
        if (error) throw error;

        const remaining = readPendingEventRsvps().filter(candidate => !(
          String(candidate.eventId) === String(latest.eventId)
          && String(candidate.userId) === String(latest.userId)
          && candidate.updatedAt === latest.updatedAt
          && candidate.response === latest.response
        ));
        savePendingEventRsvps(remaining);
        pending = remaining.filter(candidate => String(candidate.userId) === String(userId));
      }

      if (status) status.textContent = '';
      return true;
    } catch (error) {
      console.warn('Pending RSVP could not sync:', error.message);
      if (status) status.textContent = 'RSVP queued. It will retry automatically.';
      return false;
    }
  })().finally(() => {
    eventRsvpSyncPromise = null;
  });
  return eventRsvpSyncPromise;
}

window.addEventListener('online', () => {
  void syncPendingEventRsvps().then(synced => {
    if (synced) void renderCalendar();
  });
});
window.setInterval(() => {
  void syncPendingEventRsvps().then(synced => {
    if (synced) void renderCalendar();
  });
}, 30000);

async function loadResourcesFromSupabase() {
  const supabase = window.getSupabaseClient ? window.getSupabaseClient() : null;
  if (!supabase) return getStoredArray('evangelism_resources');

  try {
    const groupId = await getEffectiveGroupIdAsync();
    const { data, error } = await supabase
      .from('resources')
      .select('*, groups!group_id(name)')
      .eq('group_id', groupId);

    if (error || !data) {
      console.warn('Supabase resources query failed:', error ? error.message : 'No data returned.');
      return getStoredArray('evangelism_resources');
    }

    const mapped = data.map(resource => ({
      id: resource.id,
      groupName: resource.groups && resource.groups.name ? resource.groups.name : getEffectiveGroupName(),
      title: resource.title,
      url: resource.url,
      desc: resource.description || '',
      isDefault: resource.is_default === true,
      defaultKey: resource.default_key || ''
    }));

    localStorage.setItem('evangelism_resources', JSON.stringify(mapped));
    return mapped;
  } catch (error) {
    console.warn('Unable to load resources from Supabase, using localStorage fallback.', error);
    return getStoredArray('evangelism_resources');
  }
}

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

document.getElementById('chat-progress').addEventListener('change', () => {
  syncLogCounters(false);
  updateChatProgressTrigger();
});
document.getElementById('edit-chat-progress').addEventListener('change', () => syncLogCounters(true));

function handlePhotoDelete(isEdit = false) {
  const photoInput = document.getElementById(isEdit ? 'edit-chat-photo' : 'chat-photo');
  const clearButton = document.getElementById(isEdit ? 'clear-edit-chat-photo' : 'clear-chat-photo');
  const deleteFlag = document.getElementById(isEdit ? 'edit-chat-photo-delete' : 'chat-photo-delete');
  const previewWrap = document.getElementById('edit-photo-preview-wrap');
  const previewImage = document.getElementById('edit-photo-preview');

  if (!photoInput || !clearButton || !deleteFlag) return;

  photoInput.value = '';
  deleteFlag.value = 'true';
  clearButton.style.display = 'none';

  if (previewWrap && previewImage) {
    previewWrap.style.display = 'none';
    previewImage.src = '';
  }

  if (isEdit) {
    const logId = String(document.getElementById('edit-log-id').value || '');
    if (logId) {
      const logs = getStoredArray('evangelism_logs');
      const index = logs.findIndex(log => String(log.id) === logId);
      if (index !== -1) {
        logs[index].photo = '';
        localStorage.setItem('evangelism_logs', JSON.stringify(logs));
      }
    }
  }
}

function bindPhotoControls() {
  const photoInput = document.getElementById('chat-photo');
  const clearButton = document.getElementById('clear-chat-photo');
  if (photoInput && clearButton) {
    photoInput.addEventListener('change', () => {
      const deleteFlag = document.getElementById('chat-photo-delete');
      if (deleteFlag) deleteFlag.value = 'false';
      clearButton.style.display = photoInput.files && photoInput.files[0] ? 'inline-flex' : 'none';
    });
    clearButton.addEventListener('click', () => handlePhotoDelete(false));
  }

  const editPhotoInput = document.getElementById('edit-chat-photo');
  const editClearButton = document.getElementById('clear-edit-chat-photo');
  if (editPhotoInput && editClearButton) {
    editPhotoInput.addEventListener('change', () => {
      const deleteFlag = document.getElementById('edit-chat-photo-delete');
      if (deleteFlag) deleteFlag.value = 'false';
      editClearButton.style.display = editPhotoInput.files && editPhotoInput.files[0] ? 'inline-flex' : 'none';
    });
    editClearButton.addEventListener('click', () => handlePhotoDelete(true));
  }
}

bindPhotoControls();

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

  return `
    <div class="chat-reactions" data-chat-id="${escapeHtml(chatId)}">
      <div class="chat-reaction-picker-wrap">
        <button type="button" class="chat-react-toggle" aria-haspopup="true" aria-expanded="false">
          <span aria-hidden="true">+</span> React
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
      ${activeReactions.some(option => option.count > 0) ? `
        <div class="chat-reaction-summary" role="group" aria-label="Current reactions">
          ${activeReactions.filter(option => option.count > 0).map(option => `
            <span class="chat-reaction-summary-item">
              <button type="button" class="chat-reaction-btn chat-reaction-summary-btn ${option.selected ? 'active' : ''}"
                data-chat-id="${escapeHtml(chatId)}" data-reaction="${option.name}"
                aria-label="${option.name}: ${option.count} reactions. Click to react; press and hold to see who reacted."
                aria-pressed="${option.selected}" title="Click to react; press and hold to see who reacted">
                <span aria-hidden="true">${option.emoji}</span><span class="chat-reaction-count">${option.count}</span>
              </button>
              <span class="chat-reaction-voters" role="status" hidden></span>
            </span>
          `).join('')}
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
  const button = document.getElementById(isEdit ? 'show-edit-additional-evangelists' : 'show-additional-evangelists');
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

  heardRow.style.display = showHeard ? 'block' : 'none';
  professedRow.style.display = showProfessed ? 'block' : 'none';

  if (showHeard && Number(heardInput.value || 0) < 1) {
    heardInput.value = 1;
  }

  if (showProfessed && Number(professedInput.value || 0) < 1) {
    professedInput.value = 1;
  }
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
  groupBadge.textContent = `${groupName} (Admin View)`;
  document.getElementById('rename-team-card').style.display = 'block';
  document.getElementById('team-name').value = groupName;
  const timezone = await getEffectiveGroupTimezone();
  populateTimezoneSelect('team-timezone', timezone);
  document.getElementById('team-timezone').disabled = false;
  await refreshChatDateDefault(true);
  switchTab('tab-home');
  renderEvangelistCheckboxes();
  await renderWitnessesToday();
  await renderWitnessesToday('yesterday');
  void renderChatCalendar();
  void renderTeamAchievements();
  await renderLogs();
  await renderCalendar();
  const pendingRsvpsSynced = await syncPendingEventRsvps();
  if (pendingRsvpsSynced) await renderCalendar();
  await renderResources();
  await renderTeam();
  renderSuperAdminPanel();
}

// --- DOM ELEMENTS ---
const authScreen = document.getElementById('auth-screen');
const dashboardScreen = document.getElementById('dashboard-screen');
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
const chatProgressSelect = document.getElementById('chat-progress');
const chatProgressTrigger = document.getElementById('chat-progress-trigger');
const chatProgressTriggerLabel = document.getElementById('chat-progress-trigger-label');
const chatProgressOptions = Array.from(document.querySelectorAll('[data-chat-progress-choice]'));
const chatDateTimePicker = document.getElementById('chat-date-time-picker');
const chatDateTimeEditorForm = document.getElementById('chat-date-time-editor-form');
const chatDateEditor = document.getElementById('chat-date-editor');
const chatTimeEditor = document.getElementById('chat-time-editor');
const chatDateTimeTrigger = document.getElementById('chat-date-time-trigger');
const chatDurationSelect = document.getElementById('chat-duration');
const chatDurationTrigger = document.getElementById('chat-duration-trigger');
const chatDurationLabel = document.getElementById('chat-duration-label');

// Keep dashboard summaries on Home, the personal goal on Account, and the full log on its own tab.
const homeDashboardContent = document.getElementById('home-dashboard-content');
['witnesses-today-disclosure', 'witnesses-yesterday-disclosure',
  'team-achievements-card', 'chat-calendar-card'].forEach(id => {
  const card = document.getElementById(id);
  if (card && homeDashboardContent) homeDashboardContent.append(card);
});
const personalGoal = document.querySelector('.personal-goal-card');
const accountPersonalGoalSlot = document.getElementById('account-personal-goal-slot');
if (personalGoal && accountPersonalGoalSlot) accountPersonalGoalSlot.append(personalGoal);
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
chatProgressTrigger.addEventListener('click', openChatProgressPicker);
document.getElementById('close-chat-progress-picker').addEventListener('click', () => chatProgressPicker.close());
chatProgressOptions.forEach(choice => {
  choice.addEventListener('click', () => {
    chatProgressSelect.value = choice.dataset.chatProgressChoice;
    chatProgressSelect.dispatchEvent(new Event('change', { bubbles: true }));
    chatProgressPicker.close();
    switchTab('tab-tracker');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    document.getElementById('chat-entry-title').focus({ preventScroll: true });
  });
});
chatDateTimeTrigger.addEventListener('click', () => {
  chatDateEditor.value = document.getElementById('chat-date').value;
  chatTimeEditor.value = document.getElementById('chat-time').value;
  chatDateTimePicker.showModal();
});
document.getElementById('close-chat-date-time-picker').addEventListener('click', () => chatDateTimePicker.close());
document.getElementById('cancel-chat-date-time').addEventListener('click', () => chatDateTimePicker.close());
chatDateTimeEditorForm.addEventListener('submit', event => {
  event.preventDefault();
  if (!chatDateTimeEditorForm.reportValidity()) return;

  document.getElementById('chat-date').value = chatDateEditor.value;
  document.getElementById('chat-time').value = chatTimeEditor.value;
  renderChatDateTime();
  autofillChatLocation();
  chatDateTimePicker.close();
  chatDateTimeTrigger.focus();
});
chatDurationTrigger.addEventListener('click', () => {
  const currentIndex = chatLengthOptions.findIndex(([value]) => value === chatDurationSelect.value);
  const next = chatLengthOptions[(currentIndex + 1) % chatLengthOptions.length];
  chatDurationSelect.value = next[0];
  renderChatDuration();
});
document.getElementById('choose-chat-photo').addEventListener('click', () => {
  document.getElementById('chat-photo').click();
});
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
      groupName: userRecord.groups ? userRecord.groups.name : null
    };

    if (currentUser.role === 'super_admin') {
      // Load all director groups for super admin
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
  currentUser = null;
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
      groupName: userRecord.groups ? userRecord.groups.name : null
    };

    if (currentUser.role === 'super_admin') {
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

restoreSavedSession();

async function showDashboard() {
  if (!currentUser) {
    return;
  }

  authScreen.classList.remove('active');
  dashboardScreen.classList.add('active');

  const effectiveGroup = getEffectiveGroupName();
  const team = await loadTeamDataFromSupabase();

  userDisplayName.textContent = currentUser.name;
  document.getElementById('home-welcome-subtitle').textContent = `Welcome back, ${currentUser.name}`;
  roleBadge.textContent = currentUser.role.replace('_', ' ');
  groupBadge.textContent = currentUser.role === 'super_admin'
    ? `${effectiveGroup || 'System'} (Admin View)`
    : (effectiveGroup || 'Global');

  const isSuper = currentUser.role === 'super_admin';
  const isDirector = currentUser.role === 'director';
  const isAdmin = currentUser.role === 'admin';
  const isLeader = isSuper || isDirector || isAdmin;
  const isDirectorView = isSuper && getStoredArray('evangelism_team').some(member => (
    member.role === 'director' && member.groupName === activeGroupName
  ));
  const canRenameTeam = isSuper || isDirector || isDirectorView;
  const canChangeTimezone = isSuper || isDirector;
  const groupTimezone = await getEffectiveGroupTimezone();

  // Nav Visibility
  navTeamTab.style.display = 'inline-block';
  navAdminTab.style.display = isSuper ? 'inline-block' : 'none';

  // Form Visibilities
  document.getElementById('open-event-form-layout').hidden = !isLeader;
  document.getElementById('add-resource-card').style.display = isLeader ? 'block' : 'none';
  document.getElementById('resource-default-row').style.display = isSuper ? 'inline-flex' : 'none';
  document.getElementById('edit-resource-default-row').style.display = isSuper ? 'inline-flex' : 'none';
  document.getElementById('add-member-card').style.display = isLeader ? 'block' : 'none';
  document.getElementById('rename-team-card').style.display = canRenameTeam ? 'block' : 'none';
  if (canRenameTeam) {
    document.getElementById('team-name').value = getEffectiveGroupName() || '';
    populateTimezoneSelect('team-timezone', groupTimezone);
  }
  document.getElementById('team-timezone').disabled = !canChangeTimezone;
  renderAccountTab();
  populateTimezoneSelect('new-group-timezone', getBrowserTimezone());
  const memberRoleSelect = document.getElementById('member-role');
  memberRoleSelect.disabled = isAdmin;
  memberRoleSelect.closest('.form-group').style.display = isAdmin ? 'none' : 'flex';
  if (isAdmin) memberRoleSelect.value = 'member';

  // Default dates
  await refreshChatDateDefault(true);
  autofillChatLocation();
  document.getElementById('heard-gospel-count').value = 1;
  document.getElementById('professed-count').value = 1;
  syncLogCounters(false);

  switchTab('tab-home');
  renderEvangelistCheckboxes();
  await renderLogs();
  await renderCalendar();
  const pendingRsvpsSynced = await syncPendingEventRsvps();
  if (pendingRsvpsSynced) await renderCalendar();
  await renderResources();
  await renderTeam(null, team);
  await renderWitnessesToday();
  await renderWitnessesToday('yesterday');
  void renderChatCalendar();
  void renderTeamAchievements();
  if (isSuper) await renderSuperAdminPanel();
  showReleaseNotesIfNeeded();
}

// --- TAB SWITCHING ---
tabBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    const tabId = btn.getAttribute('data-tab');
    if (tabId === 'tab-tracker') {
      if (moreMenu) moreMenu.hidden = true;
      moreMenuToggle?.setAttribute('aria-expanded', 'false');
      openChatProgressPicker();
      return;
    }
    switchTab(tabId);
    if (moreMenu) moreMenu.hidden = true;
    moreMenuToggle?.setAttribute('aria-expanded', 'false');
    if (tabId === 'tab-team' && currentUser) {
      renderTeam();
    }
  });
});

moreMenuToggle?.addEventListener('click', event => {
  event.stopPropagation();
  const open = moreMenu.hidden;
  moreMenu.hidden = !open;
  moreMenuToggle.setAttribute('aria-expanded', String(open));
});

document.addEventListener('click', event => {
  if (moreMenu && !moreMenu.hidden && !event.target.closest('.more-menu, #more-menu-toggle')) {
    moreMenu.hidden = true;
    moreMenuToggle?.setAttribute('aria-expanded', 'false');
  }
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
  tabBtns.forEach(b => b.classList.remove('active'));
  tabContents.forEach(c => c.classList.remove('active'));

  const activeBtn = document.querySelector(`[data-tab="${tabId}"]`);
  const activeContent = document.getElementById(tabId);

  if (activeBtn) activeBtn.classList.add('active');
  if (activeContent) activeContent.classList.add('active');
  window.scrollTo({ top: 0, behavior: 'instant' });
  if (tabId === 'tab-account') renderAccountTab();
}

const ACCOUNT_REMINDER_OPTIONS = [
  ['created', 'Created'],
  ['1d', '1 day before'],
  ['2h', '2 hours before'],
  ['30m', '30 min before']
];

function getSavedAccountReminders() {
  try {
    const raw = JSON.parse(localStorage.getItem('evangelism_account_email_reminders') || 'null');
    if (Array.isArray(raw)) return new Set(raw);
  } catch {}
  return new Set(['created', '1d']);
}

function renderAccountReminderOffsets() {
  const container = document.getElementById('email-offsets');
  if (!container) return;
  const selected = getSavedAccountReminders();
  container.replaceChildren(...ACCOUNT_REMINDER_OPTIONS.map(([key, label]) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.setAttribute('aria-pressed', String(selected.has(key)));
    button.addEventListener('click', () => {
      const next = getSavedAccountReminders();
      if (next.has(key)) next.delete(key);
      else next.add(key);
      localStorage.setItem('evangelism_account_email_reminders', JSON.stringify([...next]));
      renderAccountReminderOffsets();
    });
    return button;
  }));
}

function renderAccountTab() {
  if (!currentUser) return;
  const titleEl = document.getElementById('account-profile-title');
  const usernameEl = document.getElementById('account-username');
  const displayNameEl = document.getElementById('account-display-name');
  const memberSinceEl = document.getElementById('account-member-since');
  const summaryEl = document.getElementById('account-profile-summary');
  const teamListEl = document.getElementById('account-team-list');
  const chatsEl = document.getElementById('account-chats');

  if (titleEl) titleEl.textContent = currentUser.name || 'Account';
  if (usernameEl) usernameEl.textContent = currentUser.email || '—';
  if (displayNameEl) displayNameEl.textContent = currentUser.name || '—';
  if (memberSinceEl) {
    memberSinceEl.textContent = currentUser.createdAt
      ? new Date(currentUser.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })
      : '—';
  }
  if (summaryEl) {
    const groupLabel = getEffectiveGroupName() || currentUser.groupName || '';
    const roleLabel = currentUser.role ? currentUser.role.replace('_', ' ') : '';
    summaryEl.textContent = [groupLabel, roleLabel].filter(Boolean).join(' · ');
    summaryEl.hidden = !summaryEl.textContent;
  }

  if (teamListEl) {
    const groupName = getEffectiveGroupName() || currentUser.groupName || 'My Team';
    const members = getStoredArray('evangelism_team');
    const roleLabel = currentUser.role ? currentUser.role.replace('_', ' ') : 'member';
    const card = document.createElement('article');
    card.className = 'account-team';
    const header = document.createElement('div');
    header.className = 'account-team-header';
    const nameWrap = document.createElement('div');
    nameWrap.className = 'account-team-name';
    const heading = document.createElement('h3');
    heading.textContent = groupName;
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

(function initAccountTabControls() {
  const helpBtn = document.getElementById('notification-help-button');
  if (helpBtn) {
    helpBtn.addEventListener('click', () => {
      const expanded = helpBtn.getAttribute('aria-expanded') === 'true';
      helpBtn.setAttribute('aria-expanded', String(!expanded));
    });
  }

  const badgeToggle = document.getElementById('upcoming-event-badge-setting');
  if (badgeToggle) {
    const saved = localStorage.getItem('evangelism_upcoming_event_badge');
    if (saved !== null) badgeToggle.checked = saved === 'true';
    badgeToggle.addEventListener('change', () => {
      localStorage.setItem('evangelism_upcoming_event_badge', String(badgeToggle.checked));
    });
  }

  const addTeamBtn = document.getElementById('add-team');
  if (addTeamBtn) {
    addTeamBtn.addEventListener('click', () => switchTab('tab-team'));
  }

  const editProfileBtn = document.getElementById('edit-profile');
  if (editProfileBtn) {
    editProfileBtn.addEventListener('click', () => {
      if (typeof openEditUserModal === 'function' && currentUser) {
        openEditUserModal(currentUser.authUserId);
      } else {
        const status = document.getElementById('account-status');
        if (status) status.textContent = 'Profile editing is available from the Team tab.';
      }
    });
  }

  const openFeedbackHandler = () => {
    const feedbackDetails = document.getElementById('account-feedback');
    if (feedbackDetails) feedbackDetails.open = true;
    const status = document.getElementById('feedback-inbox-status');
    if (status) status.textContent = 'Feedback inbox is ready.';
  };
  document.getElementById('open-feedback')?.addEventListener('click', openFeedbackHandler);
  document.getElementById('open-account-feedback-inbox')?.addEventListener('click', openFeedbackHandler);

  document.getElementById('create-goal')?.addEventListener('click', () => {
    const slot = document.getElementById('account-personal-goal-slot');
    slot?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });

  const applyPrototypeTheme = (theme) => {
    const useSource = theme === 'source';
    if (useSource) {
      document.documentElement.dataset.theme = 'source';
    } else {
      delete document.documentElement.dataset.theme;
    }
    localStorage.setItem('evangelism_theme', useSource ? 'source' : 'prototype');

    const cycleBtn = document.getElementById('cycle-appearance');
    if (cycleBtn) {
      const label = useSource ? 'Switch to Prototype theme' : 'Switch to Source theme';
      cycleBtn.querySelector('use')?.setAttribute('href', useSource ? '#moon-icon' : '#sun-icon');
      cycleBtn.setAttribute('aria-label', label);
      cycleBtn.title = label;
    }

    const themeDesc = document.getElementById('account-theme-description');
    if (themeDesc) {
      themeDesc.textContent = useSource ? 'Current theme: Source (Light)' : 'Current theme: Prototype (Dark)';
    }
    const themeToggle = document.getElementById('account-theme-toggle');
    if (themeToggle) {
      themeToggle.textContent = useSource ? 'Switch to Prototype theme' : 'Switch to Source theme';
    }
  };

  applyPrototypeTheme(localStorage.getItem('evangelism_theme') || 'source');

  const toggleTheme = () => {
    const isSource = document.documentElement.dataset.theme === 'source';
    applyPrototypeTheme(isSource ? 'prototype' : 'source');
  };
  document.getElementById('cycle-appearance')?.addEventListener('click', toggleTheme);
  document.getElementById('account-theme-toggle')?.addEventListener('click', toggleTheme);
})();

function updateChatProgressTrigger() {
  const selectedChoice = chatProgressOptions.find(choice => (
    choice.dataset.chatProgressChoice === chatProgressSelect.value
  ));
  if (!selectedChoice) throw new Error(`Unknown chat progress value: ${chatProgressSelect.value}`);

  const icon = selectedChoice.querySelector('.chat-progress-option-icon').textContent;
  const label = selectedChoice.querySelector('.chat-progress-option-label').textContent;
  chatProgressTriggerLabel.textContent = `${chatProgressSelect.value} ${icon} ${label}`;
  chatProgressTrigger.setAttribute('aria-label', `Conversation progress: ${label}. Change progress`);
}

function formatChatTime(value) {
  const [hours, minutes] = String(value || '').split(':').map(Number);
  if (!Number.isInteger(hours) || !Number.isInteger(minutes)) return '';
  return new Date(2000, 0, 1, hours, minutes).toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit'
  });
}

function renderChatDateTime() {
  const date = document.getElementById('chat-date').value;
  const time = document.getElementById('chat-time').value;
  const dateLabel = date
    ? new Date(`${date}T12:00:00`).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })
    : 'Choose date';
  const timeLabel = formatChatTime(time) || 'Choose time';
  document.getElementById('chat-date-value').textContent = dateLabel;
  document.getElementById('chat-time-value').textContent = timeLabel;
  chatDateTimeTrigger.setAttribute('aria-label', `Chat date and time: ${dateLabel}, ${timeLabel}. Edit date and time`);
}

function renderChatDuration() {
  const label = chatLengthLabels.get(chatDurationSelect.value);
  if (!label) throw new Error(`Unknown chat length value: ${chatDurationSelect.value}`);
  chatDurationLabel.textContent = label;
  chatDurationTrigger.setAttribute('aria-label', `Chat length: ${label}. Show next length`);
}

function openChatProgressPicker() {
  chatProgressOptions.forEach(choice => {
    choice.setAttribute('aria-pressed', String(choice.dataset.chatProgressChoice === chatProgressSelect.value));
  });
  if (!chatProgressPicker.open) chatProgressPicker.showModal();
}

function getEventNameForDate(date) {
  if (!date) return '';

  const matchingEvent = getStoredArray('evangelism_events').find(event => (
    event.datetime && formatDateForTimezone(new Date(event.datetime), event.timezone || getBrowserTimezone()) === date
  ));
  return matchingEvent ? matchingEvent.title || '' : '';
}

async function refreshChatDateDefault(force = false) {
  const dateInput = document.getElementById('chat-date');
  const timeInput = document.getElementById('chat-time');
  if (!dateInput || !timeInput) return;

  const timezone = await getEffectiveGroupTimezone();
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

function autofillChatLocation(isEdit = false) {
  const dateInput = document.getElementById(isEdit ? 'edit-chat-date' : 'chat-date');
  const locationInput = document.getElementById(isEdit ? 'edit-chat-location' : 'chat-location');
  if (!dateInput || !locationInput) return;

  const eventName = getEventNameForDate(dateInput.value);
  if (eventName) locationInput.value = eventName;
}

let chatLocationSuggestions = [];
let chatLocationSuggestionsGroup = '';
let chatLocationSuggestionsPromise = null;

function closeChatLocationSuggestions(input) {
  const list = document.getElementById(input.dataset.suggestions);
  if (!list) return;

  list.hidden = true;
  list.classList.remove('is-open');
  input.setAttribute('aria-expanded', 'false');
  input.removeAttribute('aria-activedescendant');
  input.dataset.activeIndex = '-1';
}

function showChatLocationSuggestions(input) {
  const list = document.getElementById(input.dataset.suggestions);
  if (!list) return;

  const query = input.value.trim().toLowerCase();
  if (!query) {
    closeChatLocationSuggestions(input);
    return;
  }

  const matches = chatLocationSuggestions
    .filter(location => location.toLowerCase().includes(query))
    .slice(0, 8);

  const options = matches.map((location, index) => {
    const option = document.createElement('button');
    option.type = 'button';
    option.className = 'location-suggestion';
    option.id = `${list.id}-option-${index}`;
    option.setAttribute('role', 'option');
    option.setAttribute('aria-selected', 'false');
    option.dataset.location = location;
    option.textContent = location;
    return option;
  });
  list.replaceChildren(...options);

  const hasMatches = matches.length > 0;
  list.hidden = !hasMatches;
  list.classList.toggle('is-open', hasMatches);
  input.setAttribute('aria-expanded', String(hasMatches));
  input.removeAttribute('aria-activedescendant');
  input.dataset.activeIndex = '-1';
}

function renderChatLocationSuggestions(logs) {
  const locations = new Map();
  logs.forEach(log => {
    const location = String(log.location || '').trim();
    const key = location.toLowerCase();
    if (location && !locations.has(key)) locations.set(key, location);
  });

  chatLocationSuggestions = Array.from(locations.values())
    .sort((first, second) => first.localeCompare(second));
  document.querySelectorAll('.chat-location-input').forEach(input => {
    const list = document.getElementById(input.dataset.suggestions);
    if (document.activeElement === input && list && !list.hidden) {
      showChatLocationSuggestions(input);
    }
  });
}

async function refreshChatLocationSuggestions() {
  if (!currentUser) return;
  const targetGroup = getEffectiveGroupName();
  if (!targetGroup) return;
  if (chatLocationSuggestionsPromise && chatLocationSuggestionsGroup === targetGroup) {
    return chatLocationSuggestionsPromise;
  }

  chatLocationSuggestionsGroup = targetGroup;
  const cachedLogs = getStoredArray('evangelism_logs')
    .filter(log => log.groupName === targetGroup);
  renderChatLocationSuggestions(cachedLogs);

  chatLocationSuggestionsPromise = (async () => {
    try {
      const supabase = window.getSupabaseClient ? window.getSupabaseClient() : null;
      if (!supabase) return;

      const groupId = await getEffectiveGroupIdAsync();
      const { data, error } = await supabase
        .from('chat_logs')
        .select('location')
        .eq('group_id', groupId);
      if (error) throw new Error(error.message);
      if (getEffectiveGroupName() !== targetGroup) return;

      const combinedLocations = [
        ...cachedLogs.map(log => log.location),
        ...(data || []).map(log => log.location)
      ].map(location => ({ location }));
      renderChatLocationSuggestions(combinedLocations);
    } catch (error) {
      console.warn('Unable to refresh chat location suggestions:', error);
    } finally {
      if (chatLocationSuggestionsGroup === targetGroup) {
        chatLocationSuggestionsPromise = null;
      }
    }
  })();

  return chatLocationSuggestionsPromise;
}

document.addEventListener('input', event => {
  const input = event.target.closest('.chat-location-input');
  if (input) {
    showChatLocationSuggestions(input);
    if (!chatLocationSuggestions.length) refreshChatLocationSuggestions();
  }
});

document.addEventListener('focusin', event => {
  const input = event.target.closest('.chat-location-input');
  if (input) refreshChatLocationSuggestions();
});

document.addEventListener('keydown', event => {
  const input = event.target.closest('.chat-location-input');
  if (!input) return;

  const list = document.getElementById(input.dataset.suggestions);
  if (!list) return;
  const options = Array.from(list.querySelectorAll('.location-suggestion'));

  if (event.key === 'Escape') {
    closeChatLocationSuggestions(input);
  } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    if (!options.length) return;

    event.preventDefault();
    const previousIndex = Number(input.dataset.activeIndex || -1);
    const direction = event.key === 'ArrowDown' ? 1 : -1;
    const nextIndex = (previousIndex + direction + options.length) % options.length;
    input.dataset.activeIndex = String(nextIndex);
    options.forEach((option, index) => {
      const isActive = index === nextIndex;
      option.setAttribute('aria-selected', String(isActive));
      option.classList.toggle('is-active', isActive);
    });
    input.setAttribute('aria-activedescendant', options[nextIndex].id);
    options[nextIndex].scrollIntoView({ block: 'nearest' });
  } else if (event.key === 'Enter' && !list.hidden) {
    const activeIndex = Number(input.dataset.activeIndex || -1);
    if (activeIndex >= 0 && options[activeIndex]) {
      event.preventDefault();
      input.value = options[activeIndex].dataset.location;
      closeChatLocationSuggestions(input);
    }
  }
});

document.addEventListener('click', event => {
  const suggestion = event.target.closest('.location-suggestion');
  if (suggestion) {
    const wrapper = suggestion.closest('.location-autocomplete');
    const input = wrapper && wrapper.querySelector('.chat-location-input');
    if (input) {
      input.value = suggestion.dataset.location;
      input.focus();
      closeChatLocationSuggestions(input);
    }
    return;
  }

  if (!event.target.closest('.location-autocomplete')) {
    document.querySelectorAll('.chat-location-input').forEach(closeChatLocationSuggestions);
  }
});

document.getElementById('chat-date').addEventListener('change', () => autofillChatLocation());
document.getElementById('edit-chat-date').addEventListener('change', () => autofillChatLocation(true));
document.getElementById('show-additional-evangelists').addEventListener('click', () => {
  const input = document.getElementById('additional-evangelists');
  toggleAdditionalEvangelists(false, input.style.display === 'none');
});
document.getElementById('show-edit-additional-evangelists').addEventListener('click', () => {
  const input = document.getElementById('edit-additional-evangelists');
  toggleAdditionalEvangelists(true, input.style.display === 'none');
});

document.addEventListener('visibilitychange', () => {
  if (!document.hidden && currentUser) refreshChatDateDefault();
});

// --- EVANGELIST CHECKBOXES ---
function renderEvangelistCheckboxes(container = document.getElementById('evangelists-checkbox-group'), selected = []) {
  if (!ensureUserSession()) return;

  const addButtonId = container.id === 'edit-evangelists-checkbox-group'
    ? 'show-edit-additional-evangelists'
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
    const isChecked = selected.length > 0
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

document.getElementById('tracker-form').addEventListener('submit', async (e) => {
  e.preventDefault();

  await refreshChatDateDefault();

  const selectedEvangelists = Array.from(
    document.getElementById('evangelists-checkbox-group').querySelectorAll('input[type="checkbox"]:checked')
  ).map(cb => cb.value);
  const additionalEvangelists = getTypedEvangelistNames(document.getElementById('additional-evangelists').value);

  const photoInput = document.getElementById('chat-photo');
  let photoData = '';

  if (photoInput && photoInput.files && photoInput.files[0]) {
    photoData = await uploadPhotoToStorage(photoInput.files[0], 'chat_photos');
  }

  if (document.getElementById('chat-photo-delete').value === 'true') {
    photoData = '';
  }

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
    photo: photoData,
    notes: document.getElementById('chat-notes').value
  };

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
  renderChatLocationSuggestions(logs.filter(log => log.groupName === targetGroup));

  document.getElementById('tracker-form').reset();
  updateChatProgressTrigger();
  await refreshChatDateDefault(true);
  renderChatDuration();
  autofillChatLocation();
  document.getElementById('heard-gospel-count').value = 1;
  document.getElementById('professed-count').value = 1;
  document.getElementById('chat-photo-delete').value = 'false';
  document.getElementById('additional-evangelists').value = '';
  toggleAdditionalEvangelists(false, false);
  document.getElementById('clear-chat-photo').style.display = 'none';
  syncLogCounters(false);
  renderEvangelistCheckboxes();
  await renderLogs();
  await renderWitnessesToday();
});

async function renderLogs(useCachedLogs = false) {
  if (!ensureUserSession()) return;

  const teamLogDisclosure = document.getElementById('team-log-disclosure');
  if (!teamLogDisclosure.open) return;

  const renderVersion = ++logRenderVersion;
  const logList = document.getElementById('log-list');
  const loadMoreContainer = document.getElementById('log-load-more-container');
  logList.innerHTML = '<li class="empty-state">Loading team conversations...</li>';
  if (loadMoreContainer) loadMoreContainer.innerHTML = '';
  const logs = useCachedLogs
    ? getStoredArray('evangelism_logs')
    : await loadChatLogsFromSupabase();
  if (renderVersion !== logRenderVersion || !teamLogDisclosure.open) return;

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

  renderChatLocationSuggestions(relevantLogs);
  updateLogFilterOptions(relevantLogs);
  if (!useCachedLogs) await renderTeamStats(logs);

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
    const isAuthorized = ['super_admin', 'director', 'admin'].includes(currentUser.role) || log.authorId === currentUser.authUserId;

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
        <span class="log-item-title">${escapeHtml(log.name)}</span>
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

      ${isAuthorized ? `
        <div class="log-actions">
          <button class="btn-action edit" onclick="openEditModal('${escapeHtml(String(log.id))}')">Edit</button>
          <button class="btn-action delete" onclick="deleteLog('${escapeHtml(String(log.id))}')">Delete</button>
        </div>
      ` : ''}
    `;
    li.setAttribute('role', 'button');
    li.tabIndex = 0;
    li.setAttribute('aria-label', `View details for ${log.name}`);
    li.addEventListener('click', (event) => {
      if (event.target.closest('button, a, input, select, textarea')) return;
      openChatDetails(log.id);
    });
    li.addEventListener('keydown', (event) => {
      if (event.target.closest('button, a, input, select, textarea')) return;
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        openChatDetails(log.id);
      }
    });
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

window.openChatDetails = function(logId, logDetails = null) {
  const logs = getStoredArray('evangelism_logs');
  const log = logDetails || logs.find(item => String(item.id) === String(logId));
  if (!log) return;

  document.getElementById('chat-details-title').textContent = log.name || 'Conversation Details';
  document.getElementById('chat-details-date').textContent = log.date || 'Not provided';
  document.getElementById('chat-details-time').textContent = formatChatTime(log.chatTime) || 'Not recorded';
  document.getElementById('chat-details-length').textContent = chatLengthLabels.get(log.chatDuration) || 'Not recorded';
  document.getElementById('chat-details-location').textContent = log.location || 'Not provided';
  document.getElementById('chat-details-church').textContent = log.church || 'Not provided';
  document.getElementById('chat-details-progress').textContent = `${getProgressSymbol(log.progress)} ${getProgressLabel(log.progress)}`;
  document.getElementById('chat-details-author').textContent = getChatAuthorName(log) || 'Not provided';
  document.getElementById('chat-details-evangelists').innerHTML = (log.evangelists || []).length
    ? getEvangelistNames(log.evangelists).map(name => `<span class="tag">${escapeHtml(name)}</span>`).join('')
    : '<span class="detail-empty">None listed</span>';

  const counters = [];
  if (Number(log.progress || 0) >= 4 && Number(log.progress || 0) <= 7) {
    counters.push(`Heard the Gospel: ${Number(log.heardGospelCount || 0)}`);
  }
  if (Number(log.progress || 0) === 7) {
    counters.push(`Professed: ${Number(log.professedCount || 0)}`);
  }
  document.getElementById('chat-details-counters').textContent = counters.join(' | ');
  document.getElementById('chat-details-notes').textContent = log.notes || 'No notes added.';

  const photo = document.getElementById('chat-details-photo');
  const photoUrl = typeof log.photo === 'string' ? log.photo.trim() : '';
  if (photoUrl && !['null', 'undefined'].includes(photoUrl.toLowerCase())) {
    photo.src = photoUrl;
    photo.style.display = 'block';
  } else {
    photo.removeAttribute('src');
    photo.style.display = 'none';
  }

  document.getElementById('chat-details-modal').classList.add('active');
};

document.getElementById('close-chat-details-btn').addEventListener('click', () => {
  document.getElementById('chat-details-modal').classList.remove('active');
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

// Log Edit/Delete Modals
window.openEditModal = function(logId) {
  const logs = JSON.parse(localStorage.getItem('evangelism_logs') || '[]');
  const log = logs.find(l => String(l.id) === String(logId));
  if (!log) return;

  const previewWrap = document.getElementById('edit-photo-preview-wrap');
  const previewImage = document.getElementById('edit-photo-preview');
  const photoInput = document.getElementById('edit-chat-photo');
  const clearButton = document.getElementById('clear-edit-chat-photo');
  const deleteFlag = document.getElementById('edit-chat-photo-delete');

  document.getElementById('edit-log-id').value = log.id;
  document.getElementById('edit-person-name').value = log.name;
  document.getElementById('edit-chat-date').value = log.date;
  document.getElementById('edit-chat-time').value = log.chatTime || '';
  document.getElementById('edit-chat-duration').value = log.chatDuration || '';
  document.getElementById('edit-chat-location').value = log.location || '';
  document.getElementById('edit-chat-church').value = log.church || '';
  document.getElementById('edit-chat-progress').value = String(log.progress || 0);
  document.getElementById('edit-heard-gospel-count').value = Number(log.heardGospelCount || 1);
  document.getElementById('edit-professed-count').value = Number(log.professedCount || 1);
  document.getElementById('edit-chat-notes').value = log.notes;
  const teamIdentifiers = new Set(getStoredArray('evangelism_team').flatMap(member => [
    String(member.name || '').toLowerCase(),
    String(member.authUserId || '').toLowerCase()
  ]));
  const additionalEvangelists = (log.evangelists || [])
    .filter(participant => !teamIdentifiers.has(String(participant).toLowerCase()))
    .map(getEvangelistName)
    .join(', ');
  document.getElementById('edit-additional-evangelists').value = additionalEvangelists;
  toggleAdditionalEvangelists(true, Boolean(additionalEvangelists));
  if (photoInput) photoInput.value = '';
  if (deleteFlag) deleteFlag.value = 'false';

  if (previewWrap && previewImage) {
    if (log.photo) {
      previewImage.src = log.photo;
      previewWrap.style.display = 'block';
      if (clearButton) clearButton.style.display = 'inline-flex';
    } else {
      previewImage.src = '';
      previewWrap.style.display = 'none';
      if (clearButton) clearButton.style.display = 'none';
    }
  }

  if (deleteFlag) deleteFlag.value = 'false';

  renderEvangelistCheckboxes(document.getElementById('edit-evangelists-checkbox-group'), log.evangelists || []);
  syncLogCounters(true);
  document.getElementById('edit-modal').classList.add('active');
};

document.getElementById('close-modal-btn').addEventListener('click', () => {
  document.getElementById('edit-modal').classList.remove('active');
});

document.getElementById('edit-tracker-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const logId = String(document.getElementById('edit-log-id').value);
  const logs = JSON.parse(localStorage.getItem('evangelism_logs') || '[]');
  const index = logs.findIndex(l => String(l.id) === logId);

  if (index !== -1) {
    const checkboxes = document.getElementById('edit-evangelists-checkbox-group').querySelectorAll('input[type="checkbox"]:checked');
    const photoInput = document.getElementById('edit-chat-photo');
    const progressValue = Number(document.getElementById('edit-chat-progress').value || 0);
    const selectedEvangelists = Array.from(checkboxes).map(cb => cb.value);
    const additionalEvangelists = getTypedEvangelistNames(document.getElementById('edit-additional-evangelists').value);

    logs[index].name = document.getElementById('edit-person-name').value;
    logs[index].date = document.getElementById('edit-chat-date').value;
    logs[index].chatTime = document.getElementById('edit-chat-time').value;
    logs[index].chatDuration = document.getElementById('edit-chat-duration').value;
    logs[index].location = document.getElementById('edit-chat-location').value;
    logs[index].church = document.getElementById('edit-chat-church').value.trim();
    logs[index].notes = document.getElementById('edit-chat-notes').value;
    logs[index].evangelists = resolveEvangelistIds([...selectedEvangelists, ...additionalEvangelists]);
    logs[index].progress = String(progressValue);
    logs[index].heardGospelCount = progressValue >= 4 && progressValue <= 7 ? Number(document.getElementById('edit-heard-gospel-count').value || 1) : 0;
    logs[index].professedCount = progressValue === 7 ? Number(document.getElementById('edit-professed-count').value || 1) : 0;

    if (document.getElementById('edit-chat-photo-delete').value === 'true') {
      logs[index].photo = '';
    } else if (photoInput && photoInput.files && photoInput.files[0]) {
      logs[index].photo = await uploadPhotoToStorage(photoInput.files[0], 'chat_photos');
    }

    const supabase = window.getSupabaseClient ? window.getSupabaseClient() : null;
    if (supabase) {
      try {
        const { error: updateError } = await supabase
          .from('chat_logs')
          .update({
            person_name: logs[index].name,
            log_date: logs[index].date,
            chat_time: logs[index].chatTime || null,
            chat_duration: logs[index].chatDuration || null,
            notes: logs[index].notes,
            location: logs[index].location,
            church: logs[index].church,
            evangelists: logs[index].evangelists,
            progress: Number(logs[index].progress),
            heard_gospel_count: logs[index].heardGospelCount,
            professed_count: logs[index].professedCount,
            photo_url: logs[index].photo || null,
            updated_at: new Date().toISOString()
          })
          .eq('id', logId);

        if (updateError) {
          throw new Error(updateError.message);
        } else {
          console.log('Chat log updated in Supabase:', logId);
        }
      } catch (err) {
        alert(`Unable to update the chat log: ${err.message}`);
        return;
      }
    }

    localStorage.setItem('evangelism_logs', JSON.stringify(logs));
    document.getElementById('edit-modal').classList.remove('active');
    await renderLogs();
    await renderWitnessesToday();
  }
});

window.deleteLog = async function(logId) {
  if (confirm('Delete this chat entry?')) {
    const supabase = window.getSupabaseClient ? window.getSupabaseClient() : null;
    if (supabase) {
      try {
        const { error: deleteError } = await supabase
          .from('chat_logs')
          .delete()
          .eq('id', String(logId));

        if (deleteError) {
          throw new Error(deleteError.message);
        } else {
          console.log('Chat log deleted from Supabase:', logId);
        }
      } catch (err) {
        alert(`Unable to delete the chat log: ${err.message}`);
        return;
      }
    }

    let logs = JSON.parse(localStorage.getItem('evangelism_logs') || '[]');
    logs = logs.filter(l => String(l.id) !== String(logId));
    localStorage.setItem('evangelism_logs', JSON.stringify(logs));
    await renderLogs();
    await renderWitnessesToday();
  }
};

// --- CALENDAR MANAGEMENT ---
function getMapsUrl(location) {
  const query = encodeURIComponent(location.trim());
  const userAgent = navigator.userAgent || '';
  const isApplePlatform = /iPhone|iPad|iPod|Macintosh/i.test(userAgent)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  return isApplePlatform
    ? `https://maps.apple.com/?q=${query}`
    : `https://www.google.com/maps/search/?api=1&query=${query}`;
}

function displayEventLocation(location) {
  const coordinates = /^([+-]?\d{1,3}(?:\.\d+)?)\s*,\s*([+-]?\d{1,3}(?:\.\d+)?)$/.exec(location.trim());
  if (!coordinates) return location;
  const latitude = Number(coordinates[1]);
  const longitude = Number(coordinates[2]);
  if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return location;
  const degrees = (value, positive, negative) => `${Math.abs(value).toFixed(3)}° ${value < 0 ? negative : positive}`;
  return `${degrees(latitude, 'N', 'S')}, ${degrees(longitude, 'E', 'W')}`;
}

async function copyEventLocation(location, button) {
  if (!location) return;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(location);
    } else {
      const temporaryField = document.createElement('textarea');
      temporaryField.value = location;
      temporaryField.setAttribute('readonly', '');
      temporaryField.style.position = 'fixed';
      temporaryField.style.opacity = '0';
      document.body.appendChild(temporaryField);
      temporaryField.select();
      const copied = document.execCommand('copy');
      temporaryField.remove();
      if (!copied) throw new Error('Clipboard copy was not available.');
    }
    button.title = 'Location copied';
    button.setAttribute('aria-label', 'Location copied');
    window.setTimeout(() => {
      button.title = 'Copy full location';
      button.setAttribute('aria-label', 'Copy full location');
    }, 1600);
  } catch (error) {
    console.warn('Unable to copy event location:', error);
  }
}

document.getElementById('event-form').addEventListener('submit', async (e) => {
  e.preventDefault();

  const targetGroup = getEffectiveGroupName();
  const eventId = String(Date.now());
  const rawDatetime = document.getElementById('event-date').value;
  const eventTimezone = await getEffectiveGroupTimezone();

  if (!rawDatetime) {
    alert('Please pick a date and time for the event.');
    return;
  }

  const newEvent = {
    id: eventId,
    groupName: targetGroup,
    title: document.getElementById('event-title').value,
    datetime: localDateTimeToUTC(rawDatetime, eventTimezone),
    timezone: eventTimezone,
    status: document.getElementById('event-status').value,
    location: document.getElementById('event-location').value.trim(),
    description: document.getElementById('event-description').value,
    rsvps: {}
  };

  const supabase = window.getSupabaseClient ? window.getSupabaseClient() : null;
  if (supabase) {
    try {
      const groupId = await getEffectiveGroupIdAsync();

      const eventDatetimeUTC = localDateTimeToUTC(rawDatetime, eventTimezone);

      const { error: insertError } = await supabase
        .from('events')
        .insert([{
          id: eventId,
          group_id: groupId,
          title: newEvent.title,
          event_datetime: eventDatetimeUTC,
          event_timezone: eventTimezone,
          status: newEvent.status,
          location: newEvent.location,
          description: newEvent.description
        }]);

      if (insertError) {
        console.warn('Supabase event insert failed:', insertError.message);
        alert('Could not save event: ' + insertError.message);
        return;
      } else {
        console.log('Event saved to Supabase:', eventId);
        // Keep the local datetime string in localStorage so the
        // datetime-local inputs can round-trip correctly.
      }
    } catch (err) {
      console.warn('Supabase error during event insert:', err.message);
      alert('Could not save event: ' + err.message);
      return;
    }
  }

  const events = JSON.parse(localStorage.getItem('evangelism_events') || '[]');
  events.push(newEvent);
  localStorage.setItem('evangelism_events', JSON.stringify(events));

  document.getElementById('event-form').reset();
  document.getElementById('add-event-modal').classList.remove('active');
  await renderCalendar();
});

async function renderCalendar() {
  if (!ensureUserSession()) return;

  const events = await loadEventsFromSupabase();
  const team = getStoredArray('evangelism_team');
  const list = document.getElementById('calendar-event-list');
  list.innerHTML = '';

  const groupTimezone = await getEffectiveGroupTimezone();
  const todayKey = formatDateForTimezone(new Date(), groupTimezone);

  const targetGroup = getEffectiveGroupName();

  // Filter by group
  const groupEvents = events.filter(evt => {
    const belongsToGroup = currentUser.role === 'super_admin'
      ? evt.groupName === targetGroup
      : evt.groupName === currentUser.groupName;
    const eventTimezone = evt.timezone || groupTimezone;
    const eventDateKey = evt.datetime
      ? formatDateForTimezone(new Date(evt.datetime), eventTimezone)
      : '';

    return belongsToGroup;
  });

  // Sort by date ascending
  groupEvents.sort((a, b) => new Date(a.datetime) - new Date(b.datetime));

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
    const iconPath = viewButton.querySelector('svg path');
    if (iconPath) iconPath.setAttribute('d', isCalendarView
      ? 'M8 3v3m8-3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v14H4V6a1 1 0 0 1 1-1Z'
      : 'M4 7h16M4 12h16M4 17h16M2 7h.01M2 12h.01M2 17h.01');
  }
  if (isCalendarView) renderEventCalendarCopy(groupEvents);

  const upcomingEvents = isCalendarView
    ? groupEvents.filter(evt => evt.datetime && formatDateForTimezone(new Date(evt.datetime), evt.timezone || groupTimezone) === eventCalendarDate)
    : groupEvents.filter(evt => {
      const eventTimezone = evt.timezone || groupTimezone;
      const eventDateKey = evt.datetime
        ? formatDateForTimezone(new Date(evt.datetime), eventTimezone)
        : '';
      return eventDateKey >= todayKey;
    });

  const eventsHeading = document.getElementById('upcoming-events-title');
  if (eventsHeading) eventsHeading.textContent = isCalendarView
    ? (eventCalendarDate ? `Events on ${eventCalendarDate}` : 'Events')
    : 'Upcoming Local Outings';

  if (upcomingEvents.length === 0) {
    list.innerHTML = `<p class="empty-state">${isCalendarView ? 'No events on this day.' : 'No upcoming events scheduled for your group.'}</p>`;
    return;
  }

  const isLeader = ['super_admin', 'director', 'admin'].includes(currentUser.role);

  upcomingEvents.forEach(evt => {
    const eventTimezone = evt.timezone || groupTimezone;
    const formattedDate = new Date(evt.datetime).toLocaleString([], {
      timeZone: eventTimezone,
      weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
    });

    const currentRsvp = (evt.rsvps && evt.rsvps[currentUser.authUserId]) || '';
    const eventLocation = typeof evt.location === 'string' ? evt.location.trim() : '';
    const displayedLocation = eventLocation ? displayEventLocation(eventLocation) : 'Location not provided';
    const mapsLink = eventLocation
      ? `<a class="event-navigation-link" href="${escapeHtml(getMapsUrl(eventLocation))}" aria-label="Navigate to ${escapeHtml(eventLocation)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19 19 5M8 5h11v11"/></svg><span>Navigate</span></a>`
      : '';

    // Calculate attendee lists
    const goingNames = [];
    const maybeNames = [];
    const not_goingNames = [];
    if (evt.rsvps) {
      Object.entries(evt.rsvps).forEach(([uId, response]) => {
        const u = team.find(t => t.authUserId === uId);
        if (u) {
          if (response === 'going') goingNames.push(u.name);
          if (response === 'maybe') maybeNames.push(u.name);
          if (response === 'not_going') not_goingNames.push(u.name);
        }
      });
    }

    const card = document.createElement('div');
    card.className = 'event-card';
    const eventDateKey = evt.datetime
      ? formatDateForTimezone(new Date(evt.datetime), eventTimezone)
      : '';
    const isCompleted = Boolean(eventDateKey && eventDateKey < todayKey);
    const statusLabel = isCompleted ? 'Completed' : evt.status;
    const statusKey = String(statusLabel || '').toLowerCase().replace(/[^a-z]+/g, '-');
    const statusDescription = statusLabel === 'Tentative'
      ? 'This outing is planned but not finalized.'
      : statusLabel === 'Completed'
        ? 'The scheduled date for this outing has passed.'
        : 'This outing is scheduled and confirmed.';
    const statusIcon = statusLabel === 'Tentative'
      ? '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 0 0 18Z" fill="currentColor" stroke="none"/>'
      : '<circle cx="12" cy="12" r="9"/><path d="m8 12 2.5 2.5L16 9"/>';
    card.innerHTML = `
      <div class="event-header">
        <span class="event-title">${escapeHtml(evt.title)}</span>
        <button type="button" class="status-badge event-status-indicator ${escapeHtml(statusKey)}" aria-label="Event status: ${escapeHtml(statusLabel)}" aria-expanded="false" title="${escapeHtml(statusLabel)}">
          <svg viewBox="0 0 24 24" aria-hidden="true">${statusIcon}</svg>
          <span class="event-status-tooltip" role="tooltip">${escapeHtml(statusDescription)}</span>
        </button>
      </div>
      <div class="event-meta">
        <span>📅 ${escapeHtml(formattedDate)}</span>
        <div class="event-location-row">
          <span class="event-location-text">📍 ${escapeHtml(displayedLocation)}</span>
          ${eventLocation ? '<button type="button" class="event-copy-location" aria-label="Copy full location" title="Copy full location"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg></button>' : ''}
          ${mapsLink}
        </div>
      </div>
      <p class="event-desc">${escapeHtml(evt.description || 'No description provided.')}</p>
      <div class="event-calendar-actions">
        <button type="button" class="btn-text small" onclick="downloadEventCalendar('${escapeHtml(String(evt.id))}')">Add to calendar</button>
      </div>
      
      <!-- RSVP CONTROLS -->
      <div class="rsvp-section">
        <div class="rsvp-title">Your RSVP:</div>
        <div class="rsvp-buttons">
          <button type="button" class="rsvp-btn ${currentRsvp === 'going' ? 'active-going' : ''}" aria-label="Going" aria-pressed="${currentRsvp === 'going'}" title="Going" onclick="setRSVP('${escapeHtml(String(evt.id))}', 'going')"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg><span class="sr-only">Going</span></button>
          <button type="button" class="rsvp-btn ${currentRsvp === 'maybe' ? 'active-maybe' : ''}" aria-label="Maybe" aria-pressed="${currentRsvp === 'maybe'}" title="Maybe" onclick="setRSVP('${escapeHtml(String(evt.id))}', 'maybe')"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.2 7.7a3.8 3.8 0 1 1 7 2c-1.2 1.6-3.2 2.2-3.2 4.5" stroke-width="2.4"/><circle cx="12" cy="18.5" r="1.6" fill="currentColor" stroke="none"/></svg><span class="sr-only">Maybe</span></button>
          <button type="button" class="rsvp-btn ${currentRsvp === 'not_going' ? 'active-not_going' : ''}" aria-label="Not Going" aria-pressed="${currentRsvp === 'not_going'}" title="Not Going" onclick="setRSVP('${escapeHtml(String(evt.id))}', 'not_going')"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg><span class="sr-only">Not Going</span></button>
        </div>
        <div class="rsvp-attendees">
          <strong>Going (${goingNames.length}):</strong> ${goingNames.join(', ') || 'None yet'}<br>
          <strong>Maybe (${maybeNames.length}):</strong> ${maybeNames.join(', ') || 'None yet'}<br>
          <strong>Not Going (${not_goingNames.length}):</strong> ${not_goingNames.join(', ') || 'None yet'}
        </div>
      </div>

      ${isLeader ? `
        <div class="log-actions" style="margin-top:12px;">
          <button class="btn-action edit" onclick="openEditEventModal('${escapeHtml(String(evt.id))}')">Edit Event</button>
          <button class="btn-action delete" onclick="deleteEvent('${escapeHtml(String(evt.id))}')">Delete Event</button>
        </div>
      ` : ''}
    `;
    const copyLocationButton = card.querySelector('.event-copy-location');
    copyLocationButton?.addEventListener('click', () => copyEventLocation(eventLocation, copyLocationButton));
    list.appendChild(card);
  });
}

function renderEventCalendarCopy(events) {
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
    const count = events.filter(event => event.datetime && formatDateForTimezone(new Date(event.datetime), event.timezone || getBrowserTimezone()) === key).length;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'calendar-day';
    button.dataset.date = key;
    button.setAttribute('aria-label', `${date.toLocaleDateString(undefined, { dateStyle: 'full' })}, ${count} event${count === 1 ? '' : 's'}`);
    button.setAttribute('aria-pressed', String(key === eventCalendarDate));
    if (key === new Date().toISOString().slice(0, 10)) button.setAttribute('aria-current', 'date');
    if (count) button.classList.add('active');
    button.innerHTML = `<span class="calendar-day-number">${date.getDate()}</span>${count ? `<span class="calendar-day-mark">• ${count}</span>` : ''}`;
    button.addEventListener('click', () => {
      eventCalendarDate = key;
      void renderCalendar();
    });
    days.appendChild(button);
  }
}

document.addEventListener('click', event => {
  const target = event.target.closest('.event-status-indicator');
  document.querySelectorAll('.event-status-indicator.is-tooltip-open').forEach(button => {
    if (button === target) return;
    button.classList.remove('is-tooltip-open');
    button.setAttribute('aria-expanded', 'false');
  });
  if (!target) return;
  const open = target.classList.toggle('is-tooltip-open');
  target.setAttribute('aria-expanded', String(open));
  event.stopPropagation();
});

document.getElementById('cycle-event-view')?.addEventListener('click', () => {
  eventsView = eventsView === 'calendar' ? 'list' : 'calendar';
  void renderCalendar();
});
document.getElementById('previous-event-month')?.addEventListener('click', () => {
  eventCalendarMonth = new Date(eventCalendarMonth.getFullYear(), eventCalendarMonth.getMonth() - 1, 1);
  eventCalendarDate = '';
  void renderCalendar();
});
document.getElementById('next-event-month')?.addEventListener('click', () => {
  eventCalendarMonth = new Date(eventCalendarMonth.getFullYear(), eventCalendarMonth.getMonth() + 1, 1);
  eventCalendarDate = '';
  void renderCalendar();
});
document.getElementById('event-calendar-month')?.addEventListener('click', () => {
  const now = new Date();
  eventCalendarMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  eventCalendarDate = now.toISOString().slice(0, 10);
  void renderCalendar();
});
document.getElementById('open-event-form-layout')?.addEventListener('click', () => {
  const modal = document.getElementById('add-event-modal');
  if (!modal) return;
  modal.classList.add('active');
  document.getElementById('event-title')?.focus();
});
document.getElementById('close-add-event-modal')?.addEventListener('click', () => {
  document.getElementById('add-event-modal')?.classList.remove('active');
});
document.getElementById('add-event-modal')?.addEventListener('click', event => {
  if (event.target.id === 'add-event-modal') event.currentTarget.classList.remove('active');
});

function icalEscape(value) {
  return String(value || '').replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\r?\n/g, '\\n');
}

function icalDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

window.downloadEventCalendar = function(eventId) {
  const event = JSON.parse(localStorage.getItem('evangelism_events') || '[]')
    .find(item => String(item.id) === String(eventId));
  if (!event || !event.datetime) return;
  const start = icalDate(event.datetime);
  const end = icalDate(new Date(new Date(event.datetime).getTime() + 60 * 60 * 1000));
  const ics = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Tracking App//Events//EN',
    'BEGIN:VEVENT', `UID:tracking-${icalEscape(event.id)}@tracking-app`, `DTSTAMP:${icalDate(new Date())}`,
    `DTSTART:${start}`, `DTEND:${end}`, `SUMMARY:${icalEscape(event.title)}`,
    `LOCATION:${icalEscape(event.location)}`, `DESCRIPTION:${icalEscape(event.description)}`,
    'END:VEVENT', 'END:VCALENDAR'
  ].join('\r\n');
  const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `${String(event.title || 'event').toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'event'}.ics`;
  link.click();
  URL.revokeObjectURL(url);
};

window.setRSVP = async function(eventId, status) {
  if (!currentUser?.authUserId) return;
  const events = JSON.parse(localStorage.getItem('evangelism_events') || '[]');
  const evt = events.find(e => String(e.id) === String(eventId));
  if (evt) {
    if (!evt.rsvps) evt.rsvps = {};
    evt.rsvps[currentUser.authUserId] = status;
    localStorage.setItem('evangelism_events', JSON.stringify(events));
    queueEventRsvp(evt.id, currentUser.authUserId, status);
    await renderCalendar();
    const synced = await syncPendingEventRsvps();
    if (synced) await renderCalendar();
  }
};

window.openEditEventModal = function(eventId) {
  const events = JSON.parse(localStorage.getItem('evangelism_events') || '[]');
  const evt = events.find(e => String(e.id) === String(eventId));
  if (!evt) return;

  document.getElementById('edit-event-id').value = String(evt.id);
  document.getElementById('edit-event-title').value = evt.title;
  document.getElementById('edit-event-date').value = evt.timezone
    ? utcToTimezoneDateTimeInput(evt.datetime, evt.timezone)
    : toLocalDateTimeInput(evt.datetime);
  document.getElementById('edit-event-status').value = evt.status;
  document.getElementById('edit-event-location').value = evt.location || '';
  document.getElementById('edit-event-description').value = evt.description;

  document.getElementById('edit-event-modal').classList.add('active');
};

document.getElementById('close-event-modal-btn').addEventListener('click', () => {
  document.getElementById('edit-event-modal').classList.remove('active');
});

document.getElementById('edit-event-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = String(document.getElementById('edit-event-id').value);
  const events = JSON.parse(localStorage.getItem('evangelism_events') || '[]');
  const index = events.findIndex(e => String(e.id) === id);

  if (index !== -1) {
    const editedDatetime = document.getElementById('edit-event-date').value;
    const eventTimezone = events[index].timezone || await getEffectiveGroupTimezone();
    events[index].title = document.getElementById('edit-event-title').value;
    events[index].datetime = localDateTimeToUTC(editedDatetime, eventTimezone);
    events[index].timezone = eventTimezone;
    events[index].status = document.getElementById('edit-event-status').value;
    events[index].location = document.getElementById('edit-event-location').value.trim();
    events[index].description = document.getElementById('edit-event-description').value;

    const supabase = window.getSupabaseClient ? window.getSupabaseClient() : null;
    if (supabase) {
      try {
        const { error: updateError } = await supabase
          .from('events')
          .update({
            title: events[index].title,
            event_datetime: events[index].datetime,
            event_timezone: events[index].timezone,
            status: events[index].status,
            location: events[index].location,
            description: events[index].description,
            updated_at: new Date().toISOString()
          })
          .eq('id', id);

        if (updateError) {
          throw new Error(updateError.message);
        } else {
          console.log('Event updated in Supabase:', id);
        }
      } catch (err) {
        alert(`Unable to update the event: ${err.message}`);
        return;
      }
    }

    localStorage.setItem('evangelism_events', JSON.stringify(events));
    document.getElementById('edit-event-modal').classList.remove('active');
    await renderCalendar();
  }
});

window.deleteEvent = async function(eventId) {
  if (confirm('Delete this event outing?')) {
    const supabase = window.getSupabaseClient ? window.getSupabaseClient() : null;
    if (supabase) {
      try {
        const { error: deleteError } = await supabase
          .from('events')
          .delete()
          .eq('id', String(eventId));

        if (deleteError) {
          throw new Error(deleteError.message);
        } else {
          console.log('Event deleted from Supabase:', eventId);
        }
      } catch (err) {
        alert(`Unable to delete the event: ${err.message}`);
        return;
      }
    }

    let events = JSON.parse(localStorage.getItem('evangelism_events') || '[]');
    events = events.filter(e => String(e.id) !== String(eventId));
    localStorage.setItem('evangelism_events', JSON.stringify(events));
    await renderCalendar();
  }
};

// --- RESOURCES MANAGEMENT ---
async function seedDefaultResourcesForGroup(groupName, groupId, supabase) {
  const localResources = getStoredArray('evangelism_resources');
  const defaultResources = localResources.filter(resource => resource.isDefault === true && resource.defaultKey);

  defaultResources.forEach(resource => {
    const alreadyExists = localResources.some(existing => (
      existing.groupName === groupName && existing.defaultKey === resource.defaultKey
    ));
    if (!alreadyExists) {
      localResources.push({
        ...resource,
        id: `${resource.defaultKey}_${groupId}`,
        groupName
      });
    }
  });
  localStorage.setItem('evangelism_resources', JSON.stringify(localResources));

  if (!supabase || !groupId) return;

  const { data: existingDefaults, error: defaultsError } = await supabase
    .from('resources')
    .select('title, url, description, is_default, default_key')
    .eq('is_default', true)
    .not('default_key', 'is', null);
  if (defaultsError) throw new Error(defaultsError.message);

  const uniqueDefaults = new Map();
  (existingDefaults || []).forEach(resource => {
    if (!uniqueDefaults.has(resource.default_key)) uniqueDefaults.set(resource.default_key, resource);
  });

  const rows = Array.from(uniqueDefaults.values()).map(resource => ({
    id: `${resource.default_key}_${groupId}`,
    group_id: groupId,
    title: resource.title,
    url: resource.url,
    description: resource.description || '',
    is_default: true,
    default_key: resource.default_key
  }));
  if (!rows.length) return;

  const { error: upsertError } = await supabase
    .from('resources')
    .upsert(rows, { onConflict: 'id', ignoreDuplicates: true });
  if (upsertError) throw new Error(upsertError.message);
}

document.getElementById('resource-form').addEventListener('submit', async (e) => {
  e.preventDefault();

  const targetGroup = getEffectiveGroupName();
  const resourceId = 'res_' + Date.now();

  const newResource = {
    id: resourceId,
    groupName: targetGroup,
    title: document.getElementById('resource-title').value,
    url: document.getElementById('resource-url').value,
    desc: document.getElementById('resource-desc').value,
    isDefault: currentUser.role === 'super_admin' && document.getElementById('resource-is-default').checked,
    defaultKey: resourceId
  };

  const supabase = window.getSupabaseClient ? window.getSupabaseClient() : null;
  if (supabase) {
    try {
      const groupId = await getEffectiveGroupIdAsync();
      const resourceRows = [{
        id: resourceId,
        group_id: groupId,
        title: newResource.title,
        url: newResource.url,
        description: newResource.desc,
        is_default: newResource.isDefault,
        default_key: newResource.isDefault ? newResource.defaultKey : null
      }];

      if (newResource.isDefault) {
        const { data: groups, error: groupsError } = await supabase
          .from('groups')
          .select('id');
        if (groupsError) throw new Error(groupsError.message);
        groups.forEach(group => {
          if (String(group.id) !== String(groupId)) {
            resourceRows.push({
              ...resourceRows[0],
              id: `${resourceId}_${group.id}`,
              group_id: group.id
            });
          }
        });
      }

      const insertErrors = [];
      for (const resourceRow of resourceRows) {
        const { error: insertError } = await supabase
          .from('resources')
          .insert([resourceRow]);
        if (insertError) {
          insertErrors.push(`${resourceRow.group_id}: ${insertError.message}`);
        }
      }

      if (insertErrors.length) {
        console.warn('Some Supabase resource inserts failed:', insertErrors);
        alert(`The resource could not be added to every group. Run the resource ALTER TABLE statements in supabase-schema.sql and check Supabase row-level security policies. Details: ${insertErrors[0]}`);
        return;
      } else {
        console.log('Resource saved to Supabase:', resourceId);
      }
    } catch (err) {
      alert(`Unable to add the resource: ${err.message}`);
      return;
    }
  }

  const resources = JSON.parse(localStorage.getItem('evangelism_resources') || '[]');
  resources.push(newResource);
  localStorage.setItem('evangelism_resources', JSON.stringify(resources));

  document.getElementById('resource-form').reset();
  await renderResources();
});

async function renderResources() {
  if (!ensureUserSession()) return;

  const resources = await loadResourcesFromSupabase();
  const list = document.getElementById('resource-list');
  list.innerHTML = '';

  const targetGroup = getEffectiveGroupName();
  const localResources = resources.filter(r => currentUser.role === 'super_admin'
    ? r.groupName === targetGroup
    : r.groupName === currentUser.groupName);

  if (localResources.length === 0) {
    list.innerHTML = '<li class="empty-state">No resources added for this group.</li>';
    return;
  }

  const isLeader = ['super_admin', 'director', 'admin'].includes(currentUser.role);

  localResources.forEach(res => {
    const li = document.createElement('li');
    li.className = 'resource-item';
    li.innerHTML = `
      <div class="resource-info">
        <h4><a href="${escapeHtml(res.url)}" target="_blank" rel="noopener">📄 ${escapeHtml(res.title)}</a></h4>
        <p class="resource-desc">${escapeHtml(res.desc || 'Resource Link')}</p>
      </div>
      ${isLeader ? `
        <div class="log-actions" style="border:none; padding:0; margin:0;">
          <button class="btn-action edit" onclick="openEditResourceModal('${escapeHtml(String(res.id))}')">Edit</button>
          <button class="btn-action delete" onclick="deleteResource('${escapeHtml(String(res.id))}')">Delete</button>
        </div>
      ` : ''}
    `;
    list.appendChild(li);
  });
}

window.openEditResourceModal = function(id) {
  const resources = JSON.parse(localStorage.getItem('evangelism_resources') || '[]');
  const res = resources.find(r => String(r.id) === String(id));
  if (!res) return;

  document.getElementById('edit-resource-id').value = String(res.id);
  document.getElementById('edit-resource-title').value = res.title;
  document.getElementById('edit-resource-url').value = res.url;
  document.getElementById('edit-resource-desc').value = res.desc;
  document.getElementById('edit-resource-is-default').checked = res.isDefault === true;

  document.getElementById('edit-resource-modal').classList.add('active');
};

document.getElementById('close-resource-modal-btn').addEventListener('click', () => {
  document.getElementById('edit-resource-modal').classList.remove('active');
});

document.getElementById('edit-resource-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = String(document.getElementById('edit-resource-id').value);
  const resources = JSON.parse(localStorage.getItem('evangelism_resources') || '[]');
  const index = resources.findIndex(r => String(r.id) === id);

  if (index !== -1) {
    resources[index].title = document.getElementById('edit-resource-title').value;
    resources[index].url = document.getElementById('edit-resource-url').value;
    resources[index].desc = document.getElementById('edit-resource-desc').value;
    const isDefault = currentUser.role === 'super_admin' && document.getElementById('edit-resource-is-default').checked;
    const defaultKey = resources[index].defaultKey || `default-${id}`;
    resources[index].isDefault = isDefault;
    resources[index].defaultKey = isDefault ? defaultKey : '';

    const supabase = window.getSupabaseClient ? window.getSupabaseClient() : null;
    if (supabase) {
      try {
        const updateValues = {
          title: resources[index].title,
          url: resources[index].url,
          description: resources[index].desc,
          is_default: isDefault,
          default_key: isDefault ? defaultKey : null,
          updated_at: new Date().toISOString()
        };
        const { data: existingResource, error: resourceError } = await supabase
          .from('resources')
          .select('group_id, default_key')
          .eq('id', id)
          .single();
        if (resourceError) throw new Error(resourceError.message);

        const { error: updateError } = await supabase
          .from('resources')
          .update(updateValues)
          .eq('id', id);

        if (updateError) {
          throw new Error(updateError.message);
        } else {
          console.log('Resource updated in Supabase:', id);
        }

        if (isDefault) {
          const { error: sharedUpdateError } = await supabase
            .from('resources')
            .update(updateValues)
            .eq('default_key', defaultKey)
            .neq('id', id);
          if (sharedUpdateError) throw new Error(sharedUpdateError.message);

          const { data: groups, error: groupsError } = await supabase
            .from('groups')
            .select('id');
          if (groupsError) throw new Error(groupsError.message);
          const rows = groups
            .filter(group => String(group.id) !== String(existingResource.group_id))
            .map(group => ({
              id: `${defaultKey}_${group.id}`,
              group_id: group.id,
              ...updateValues,
              default_key: defaultKey
            }));
          if (rows.length) {
            const { error: upsertError } = await supabase
              .from('resources')
              .upsert(rows, { onConflict: 'id' });
            if (upsertError) throw new Error(upsertError.message);
          }
        } else if (existingResource.default_key) {
          const { error: removeDefaultError } = await supabase
            .from('resources')
            .update({ is_default: false, default_key: null, updated_at: new Date().toISOString() })
            .eq('default_key', existingResource.default_key)
            .neq('id', id);
          if (removeDefaultError) throw new Error(removeDefaultError.message);
        }
      } catch (err) {
        alert(`Unable to update the resource: ${err.message}`);
        return;
      }
    }

    localStorage.setItem('evangelism_resources', JSON.stringify(resources));
    document.getElementById('edit-resource-modal').classList.remove('active');
    await renderResources();
  }
});

window.deleteResource = async function(id) {
  if (confirm('Delete this resource?')) {
    const supabase = window.getSupabaseClient ? window.getSupabaseClient() : null;
    if (supabase) {
      try {
        const { error: deleteError } = await supabase
          .from('resources')
          .delete()
          .eq('id', String(id));

        if (deleteError) {
          throw new Error(deleteError.message);
        } else {
          console.log('Resource deleted from Supabase:', id);
        }
      } catch (err) {
        alert(`Unable to delete the resource: ${err.message}`);
        return;
      }
    }

    let resources = JSON.parse(localStorage.getItem('evangelism_resources') || '[]');
    resources = resources.filter(r => String(r.id) !== String(id));
    localStorage.setItem('evangelism_resources', JSON.stringify(resources));
    await renderResources();
  }
};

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

  ['evangelism_team', 'evangelism_logs', 'evangelism_events', 'evangelism_resources', 'evangelism_team_photos'].forEach(key => {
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
    actionLabel.textContent = 'Link Member';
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
    await renderWitnessesToday();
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
  await renderTeamStats(logs);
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
  renderPersonalGoal(groupLogs);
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
  const targetField = document.getElementById('personal-goal-target');
  const progress = document.getElementById('personal-goal-progress');
  if (!targetField || !progress || !currentUser) return;
  const key = `tracking-personal-goal-${currentUser.authUserId || currentUser.email || 'local'}`;
  const goal = JSON.parse(localStorage.getItem(key) || 'null');
  const target = Number(goal?.target || 0);
  targetField.value = target || '';
  const weekKey = currentGoalWeekKey();
  const start = new Date(`${weekKey}T00:00:00Z`);
  const count = logs.filter(log => log.authorId === currentUser.authUserId && new Date(`${String(log.date || '').slice(0, 10)}T00:00:00Z`) >= start).length;
  progress.textContent = target ? `${Math.min(count, target)} of ${target} this week` : 'Set a weekly target';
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
  setTimeout(() => { status.textContent = ''; }, 2500);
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

        await seedDefaultResourcesForGroup(groupName, resolvedGroupId, supabase);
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
      await seedDefaultResourcesForGroup(groupName, groupId, null);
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

  const events = getStoredArray('evangelism_events');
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

async function loadRecentWitnessLogs(startHours = 0, endHours = 24) {
  const now = Date.now();
  const cutoff = now - endHours * 60 * 60 * 1000;
  const start = now - startHours * 60 * 60 * 1000;
  const supabase = window.getSupabaseClient ? window.getSupabaseClient() : null;
  if (!supabase) {
    const groupCountries = JSON.parse(localStorage.getItem('evangelism_group_countries') || '{}');
    const recentLogs = getStoredArray('evangelism_logs').filter(log => {
      const createdAt = Date.parse(log.createdAt || '');
      return Number.isFinite(createdAt)
        && createdAt >= cutoff
        && createdAt < start
        && createdAt <= now;
    });

    const witnesses = new Map();
    recentLogs.forEach(log => {
      const names = normalizeWitnessNames(log.evangelists && log.evangelists.length
        ? getEvangelistNames(log.evangelists)
        : [getChatAuthorName(log)]);
      if (!names.length) return;
      const team = log.groupName || '';
      const teamKey = names.map(name => name.trim().toLowerCase()).join('|');
      const witnessKey = `${teamKey}|${team}`;
      const witness = witnesses.get(witnessKey) || {
        participants: names,
        group_name: team,
        country: groupCountries[team] || '',
        chat_count: 0,
        chat_ids: []
      };
      witness.chat_count++;
      witness.chat_ids.push(String(log.id));
      witnesses.set(witnessKey, witness);
    });
    return Array.from(witnesses.values());
  }

    const { data, error } = await supabase.rpc('recent_group_witness_activity_window', {
      p_start_hours: startHours, p_end_hours: endHours
    });
    if (error) {
      if (startHours === 0 && endHours === 24) {
        const fallback = await supabase.rpc('recent_group_witness_activity');
        if (!fallback.error) return fallback.data || [];
      }
      throw new Error(error.message);
    }

  return data || [];
}

function mapRecentWitnessChat(chat) {
  return {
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

async function loadWitnessChats(chatIds, startHours = 0, endHours = 24) {
  const now = Date.now();
  const cutoff = now - endHours * 60 * 60 * 1000;
  const start = now - startHours * 60 * 60 * 1000;
  const supabase = window.getSupabaseClient ? window.getSupabaseClient() : null;
  if (!supabase) {
    return getStoredArray('evangelism_logs')
      .filter(log => {
        const createdAt = Date.parse(log.createdAt || '');
        return chatIds.includes(String(log.id))
          && Number.isFinite(createdAt)
          && createdAt >= cutoff
          && createdAt < start
          && createdAt <= now;
      })
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  }

  const { data, error } = await supabase.rpc('recent_group_witness_chats_window', {
    p_chat_ids: chatIds, p_start_hours: startHours, p_end_hours: endHours
  });
  if (error) {
    if (startHours === 0 && endHours === 24) {
      const fallback = await supabase.rpc('recent_group_witness_chats', { p_chat_ids: chatIds });
      if (!fallback.error) return (fallback.data || []).map(mapRecentWitnessChat);
    }
    throw new Error(error.message);
  }
  return (data || []).map(mapRecentWitnessChat);
}

async function renderWitnessesToday(period = 'today') {
  const isToday = period === 'today';
  const startHours = isToday ? 0 : 24;
  const endHours = isToday ? 24 : 48;
  const suffix = isToday ? 'today' : 'yesterday';
  const title = isToday ? 'Who witnessed today' : 'Who witnessed yesterday';
  const summary = document.getElementById(`witnesses-${suffix}-summary`);
  const list = document.getElementById(`witnesses-${suffix}-list`);
  summary.textContent = `${title} (Loading...)`;
  list.innerHTML = '<li class="empty-state">Loading recent activity...</li>';

  try {
    const witnesses = await loadRecentWitnessLogs(startHours, endHours);
    const witnessCounts = new Map();
    witnesses.forEach(witness => {
      const participants = normalizeWitnessNames(witness.participants);
      if (!participants.length || !witness.group_name) return;
      const witnessKey = `${participants.map(name => name.toLowerCase()).join('|')}|${witness.group_name}`;
      const existing = witnessCounts.get(witnessKey);
      if (existing) {
        existing.chats += Number(witness.chat_count) || 0;
        existing.chatIds.push(...(witness.chat_ids || []).map(String));
        return;
      }
      witnessCounts.set(witnessKey, {
        participants,
        chats: Number(witness.chat_count) || 0,
        team: witness.group_name,
        country: witness.country || '',
        chatIds: (witness.chat_ids || []).map(String)
      });
    });

    const currentGroup = getEffectiveGroupName();
    const allWitnessGroups = Array.from(witnessCounts.values());
    const currentUserKeys = new Set([
      currentUser?.authUserId, currentUser?.name, currentUser?.fullName
    ].filter(Boolean).map(value => String(value).trim().toLowerCase()));
    const witnessList = allWitnessGroups
      .filter(witness => witnessTeamFilter === 'all-teams'
        || (witnessTeamFilter === 'my-team' && witness.team === currentGroup)
        || (witnessTeamFilter === 'me' && witness.participants.some(participant =>
          currentUserKeys.has(String(participant).trim().toLowerCase()))))
      .sort((a, b) => b.chats - a.chats
        || a.participants.join(', ').localeCompare(b.participants.join(', '), undefined, { sensitivity: 'base' }));
    const peopleCount = new Set(witnessList.flatMap(witness => witness.participants)
      .map(name => name.trim().toLowerCase())).size;
    summary.textContent = `${title} (${peopleCount} ${peopleCount === 1 ? 'person' : 'people'})`;
    list.innerHTML = '';

    if (!witnessList.length) {
      list.innerHTML = `<li class="empty-state">No chats have been logged in the ${isToday ? 'last 24 hours' : 'last 48-24 hours'}.</li>`;
      return;
    }

    witnessList.forEach(witness => {
      const item = document.createElement('li');
      item.className = 'witnesses-today-item';
      const disclosure = document.createElement('details');
      disclosure.className = 'witness-chats-disclosure';
      const title = document.createElement('summary');
      const chatLabel = witness.chats === 1 ? 'chat' : 'chats';
      title.textContent = `${witness.participants.join(', ')} - ${witness.chats} ${chatLabel} (${witness.country || 'Country not set'})`;
      const team = document.createElement('span');
      team.className = 'witnesses-today-team';
      team.textContent = `Team: ${witness.team}`;
      const chatList = document.createElement('ul');
      chatList.className = 'witness-chats-list';
      const loadingItem = document.createElement('li');
      loadingItem.className = 'empty-state';
      loadingItem.textContent = 'Expand to load chats from this witnessing group.';
      chatList.appendChild(loadingItem);
      disclosure.append(title, team, chatList);
      disclosure.addEventListener('toggle', async () => {
        if (!disclosure.open || disclosure.dataset.loaded === 'true') return;
        chatList.innerHTML = '<li class="empty-state">Loading chats...</li>';
        try {
          const chats = await loadWitnessChats(witness.chatIds, startHours, endHours);
          let reactions = [];
          let reactionsUnavailable = false;
          try {
            reactions = await loadChatReactions(chats.map(chat => chat.id));
          } catch (error) {
            console.warn('Unable to load recent chat reactions:', error);
            reactionsUnavailable = true;
          }
          chatList.innerHTML = '';
          if (!chats.length) {
            chatList.innerHTML = `<li class="empty-state">No chats found for this witnessing group in the ${isToday ? 'last 24 hours' : 'last 48-24 hours'}.</li>`;
          } else {
            chats.forEach(chat => {
              const chatItem = document.createElement('li');
              chatItem.className = 'log-item';
              const tagsHtml = (chat.evangelists || []).map(participant => {
                const name = getEvangelistName(participant);
                return `
                <span class="tag ${name === chat.authorName ? 'logged-by' : ''}">${escapeHtml(name)}</span>
              `;
              }).join('');
              const photoUrl = typeof chat.photo === 'string' ? chat.photo.trim() : '';
              const photoHtml = photoUrl && !['null', 'undefined'].includes(photoUrl.toLowerCase())
                ? `<img src="${escapeHtml(photoUrl)}" alt="Conversation photo" class="log-photo" />`
                : '';
              chatItem.innerHTML = `
                <div class="log-item-header">
                  <span class="log-item-title">${escapeHtml(chat.name || 'Conversation')}</span>
                  <span class="log-item-date">${escapeHtml(chat.date || '')}</span>
                </div>
                <div class="evangelist-tags">${tagsHtml}</div>
                ${chat.location ? `<div class="log-item-location">${escapeHtml(chat.location)}</div>` : ''}
                ${chat.church ? `<div class="log-item-location"><strong>Church:</strong> ${escapeHtml(chat.church)}</div>` : ''}
                <div class="log-progress">
                  <span class="progress-symbol" aria-hidden="true">${getProgressSymbol(chat.progress)}</span>
                  <span class="progress-value">${escapeHtml(getProgressLabel(chat.progress))}</span>
                </div>
                ${photoHtml}
                <p class="log-item-notes">${escapeHtml(chat.notes || 'No notes added.')}</p>
                ${renderChatReactionControls(chat, reactions, reactionsUnavailable)}
              `;
              chatItem.setAttribute('role', 'button');
              chatItem.tabIndex = 0;
              chatItem.setAttribute('aria-label', `View details for ${chat.name || 'conversation'}`);
              chatItem.addEventListener('click', event => {
                if (event.target.closest('button, a, input, select, textarea')) return;
                window.openChatDetails(chat.id, chat);
              });
              chatItem.addEventListener('keydown', event => {
                if (event.target.closest('button, a, input, select, textarea')) return;
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  window.openChatDetails(chat.id, chat);
                }
              });
              chatList.appendChild(chatItem);
            });
          }
          disclosure.dataset.loaded = 'true';
        } catch (error) {
          console.warn('Unable to load witness chats:', error);
          chatList.innerHTML = '<li class="empty-state">Chats are unavailable. Close and reopen to try again.</li>';
        }
      });
      item.appendChild(disclosure);
      list.appendChild(item);
    });
  } catch (error) {
    console.warn('Unable to load recent witness activity:', error);
    summary.textContent = `${title} (Unavailable)`;
    list.innerHTML = '<li class="empty-state">Recent witness activity is unavailable. Please try again.</li>';
  }
}

async function loadChatCalendarCounts() {
  const supabase = window.getSupabaseClient ? window.getSupabaseClient() : null;
  if (!supabase) {
    const counts = new Map();
    getStoredArray('evangelism_logs').forEach(log => {
      const date = String(log.createdAt || log.logDate || '').slice(0, 10);
      if (!date) return;
      const participants = normalizeWitnessNames(log.evangelists?.length
        ? getEvangelistNames(log.evangelists) : [getChatAuthorName(log)]);
      const matches = witnessTeamFilter === 'all-teams'
        || (witnessTeamFilter === 'my-team' && log.groupName === getEffectiveGroupName())
        || (witnessTeamFilter === 'me' && participants.some(name =>
          [currentUser?.name, currentUser?.fullName].filter(Boolean)
            .some(current => normalizeChatParticipant(current) === normalizeChatParticipant(name))));
      if (matches) counts.set(date, (counts.get(date) || 0) + 1);
    });
    return counts;
  }
  const { data, error } = await supabase.rpc('chat_calendar_activity');
  if (error) throw new Error(error.message);
  const counts = new Map();
  const currentGroup = getEffectiveGroupName();
  const currentKeys = new Set([currentUser?.authUserId, currentUser?.name, currentUser?.fullName]
    .filter(Boolean).map(value => String(value).trim().toLowerCase()));
  (data || []).forEach(row => {
    const participants = (row.evangelists || []).map(value => String(value).trim().toLowerCase());
    const matches = witnessTeamFilter === 'all-teams'
      || (witnessTeamFilter === 'my-team' && row.group_name === currentGroup)
      || (witnessTeamFilter === 'me' && (currentKeys.has(String(row.author_id || '').toLowerCase())
        || participants.some(value => currentKeys.has(value))));
    if (matches) {
      const date = String(row.chat_date);
      counts.set(date, (counts.get(date) || 0) + 1);
    }
  });
  return counts;
}

async function renderChatCalendar() {
  const monthButton = document.getElementById('chat-calendar-month');
  const days = document.getElementById('chat-calendar-days');
  if (!monthButton || !days) return;
  monthButton.textContent = chatCalendarMonth.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  days.innerHTML = '';
  for (let index = 0; index < chatCalendarMonth.getDay(); index += 1) days.appendChild(document.createElement('span'));
  let counts;
  try {
    counts = await loadChatCalendarCounts();
  } catch (error) {
    console.warn('Unable to load chat calendar:', error);
    counts = new Map();
  }
  const nextMonth = new Date(chatCalendarMonth.getFullYear(), chatCalendarMonth.getMonth() + 1, 1);
  for (let date = new Date(chatCalendarMonth); date < nextMonth; date.setDate(date.getDate() + 1)) {
    const key = formatDateForTimezone(date, getBrowserTimezone());
    const count = counts.get(key) || 0;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `calendar-day${count ? ' active' : ''}`;
    button.setAttribute('aria-label', `${date.toLocaleDateString(undefined, { dateStyle: 'full' })}, ${count} chat${count === 1 ? '' : 's'}`);
    button.innerHTML = `<span class="calendar-day-number">${date.getDate()}</span>${count ? `<span class="calendar-day-mark">• ${count}</span>` : ''}`;
    days.appendChild(button);
  }
}

document.getElementById('previous-chat-month')?.addEventListener('click', () => {
  chatCalendarMonth = new Date(chatCalendarMonth.getFullYear(), chatCalendarMonth.getMonth() - 1, 1);
  void renderChatCalendar();
});
document.getElementById('next-chat-month')?.addEventListener('click', () => {
  chatCalendarMonth = new Date(chatCalendarMonth.getFullYear(), chatCalendarMonth.getMonth() + 1, 1);
  void renderChatCalendar();
});
document.getElementById('chat-calendar-month')?.addEventListener('click', () => {
  const today = new Date();
  chatCalendarMonth = new Date(today.getFullYear(), today.getMonth(), 1);
  void renderChatCalendar();
});

async function renderTeamAchievements() {
  const list = document.getElementById('team-achievements-list');
  if (!list) return;
  try {
    const counts = await loadChatCalendarCounts();
    const total = [...counts.values()].reduce((sum, count) => sum + count, 0);
    list.innerHTML = total
      ? `<li class="log-item"><strong>${total} team chat${total === 1 ? '' : 's'}</strong><span class="subtitle">Recorded across all teams in the calendar</span></li>`
      : '<li class="empty-state">No team achievements recorded yet.</li>';
  } catch {
    list.innerHTML = '<li class="empty-state">Team achievements are unavailable right now.</li>';
  }
}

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

    let localEvents = getStoredArray('evangelism_events');
    localEvents = localEvents.filter(e => e.groupName !== groupName);
    localStorage.setItem('evangelism_events', JSON.stringify(localEvents));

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
    await renderWitnessesToday();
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

window.deleteUser = async function(userId, groupNameToDelete = null) {
  const confirmMsg = groupNameToDelete
    ? `Delete director account and group "${groupNameToDelete}"?`
    : 'Delete this user account?';

  if (!confirm(confirmMsg)) return;

  const team = await loadTeamDataFromSupabase();
  const targetUser = team.find(m => m.authUserId === userId);
  if (!targetUser || !canManageUser(targetUser)) {
    alert('You do not have permission to delete this account.');
    return;
  }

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

    if (groupNameToDelete) {
      localTeam = localTeam.filter(m => m.groupName !== groupNameToDelete);

      let localResources = getStoredArray('evangelism_resources');
      localResources = localResources.filter(r => r.groupName !== groupNameToDelete);
      localStorage.setItem('evangelism_resources', JSON.stringify(localResources));

      let localLogs = getStoredArray('evangelism_logs');
      localLogs = localLogs.filter(l => l.groupName !== groupNameToDelete);
      localStorage.setItem('evangelism_logs', JSON.stringify(localLogs));

      let localEvents = getStoredArray('evangelism_events');
      localEvents = localEvents.filter(e => e.groupName !== groupNameToDelete);
      localStorage.setItem('evangelism_events', JSON.stringify(localEvents));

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
  currentUser = null;
  dashboardScreen.classList.remove('active');
  authScreen.classList.add('active');
  document.getElementById('set-password-modal').classList.remove('active');
  alert('Your password has been saved. Please sign in with your new password.');
});

'use strict';

const outcomes = [
  ['⏳', 'No progress'],
  ['🌍', 'During God’s existence'],
  ['⚖️', 'During law'],
  ['🧭', 'During false ways'],
  ['✝️', 'During gospel'],
  ['💬', 'During checking questions'],
  ['✅', 'Complete (not professing)'],
  ['🙌', 'Complete (professed faith)'],
  ['😇', 'Already a believer'],
];

const stagingChatSave = location.hostname === '127.0.0.1'
  && new URLSearchParams(location.search).get('tracking-save') === '1';
const hostedTrackingHistory = typeof window.goWitnessStagingPublicKey === 'string'
  && (location.protocol === 'https:' || location.hostname === '127.0.0.1');
const rehearseLostStagingResponse = stagingChatSave
  && new URLSearchParams(location.search).get('tracking-retry-test') === '1';
const storageKey = stagingChatSave ? 'gowitness-tracking-stage-v1' : 'gowitness-prototype-v1';
const previewUsername = 'nick';
const displayNameLimit = 10;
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
const enteredTextSelector = 'input[name]:not([type]):not([name="code"]), input[name][type="text"], input[name][type="email"], textarea[name]';

function containsBlockedText(value) {
  const words = value.normalize('NFKD').toLowerCase().replace(/\p{M}/gu, '').match(/[\p{L}\p{N}]+/gu) ?? [];
  const text = words.join(' ');
  const joinedLetters = text.replace(/(?:^| )\p{L}(?: \p{L})+(?= |$)/gu, (run) =>
    (run.startsWith(' ') ? ' ' : '') + run.replaceAll(' ', ''));
  return blockedExpressions.some((expression) => expression.test(text) || expression.test(joinedLetters));
}

function cleanEnteredText(field) {
  let value = field.value;
  if (!field.matches(enteredTextSelector) || field.type === 'email' ||
      (field.form?.id === 'profile-form' && ['firstName', 'lastName', 'displayName'].includes(field.name))) return value;

  const chatPunctuation = field.form?.id === 'chat-form' && { person: "[’'-]", location: '[-]', notes: '[-]' }[field.name];
  const eventTitle = field.form?.id === 'event-form' && field.name === 'title';
  if (field.form?.id === 'event-form' && field.name === 'address') {
    const coordinates = eventCoordinates(value);
    if (coordinates) return coordinates;
    // Maps can search an intersection when its street names stay separated.
    value = value.replace(/\s*&\s*|\s+\/\s+/g, ' and ');
  }
  const allowed = new RegExp('[^\\p{L}\\p{M}\\p{N} ·' + (eventTitle ? '' : '.') +
    (field.matches('textarea') ? '\\r\\n' : '') + ']', 'gu');
  const exceptions = [];
  if (chatPunctuation) exceptions.push('(?<=\\p{L})' + chatPunctuation + '(?=\\p{L})');
  if (field.form?.id === 'chat-form' && field.name === 'notes') exceptions.push('\\bNew age / Spiritual\\b');
  if (!exceptions.length) return value.replace(allowed, '');

  const preserved = new RegExp('(' + exceptions.join('|') + ')', 'giu');
  return value.split(preserved).map((part, index) => index % 2 ? part : part.replace(allowed, '')).join('');
}

function enteredTextError(field, cleaned = cleanEnteredText(field)) {
  if (!field.matches(enteredTextSelector)) return '';
  const label = field.labels?.[0];
  const labelledBy = field.getAttribute('aria-labelledby');
  const name = (label?.querySelector('span') ?? label ?? (labelledBy && byId(labelledBy)))?.textContent?.trim()
    || field.getAttribute('aria-label') || 'This field';
  if (containsBlockedText(field.value) || containsBlockedText(cleaned) || containsBlockedText(cleaned.replace(/[’'-]/g, ''))) {
    return name + ': Remove the blocked word or phrase.';
  }
  return field.required && !cleaned.trim() ? name + ': Enter a value.' : '';
}
const sampleGroup = ['Nick', 'Alex', 'Jordan', 'Taylor', 'Casey', 'Morgan', 'Riley', 'Sam', 'Jamie', 'Avery'];
const sampleAccountIds = new Map(sampleGroup.slice(1).map((name) => [name, 'sample-account-' + name.toLowerCase()]));
const stagingWitnesses = new Set(['Alex', 'Jordan']);
const sampleProfiles = new Map([
  ['Alex', { lastName: 'Bennett', displayName: 'Alex Bennett', username: 'alexb', city: 'Royal Oak', goals: [{ title: 'Chat every day', value: 14, target: 30, unit: 'days' }] }],
  ['Jordan', { lastName: 'Kim', displayName: 'Jordan K', username: 'jordanwalks', city: 'Detroit', goals: [{ title: 'Witness on more days', value: 2, target: 3, unit: 'days this week' }] }],
  ['Taylor', { lastName: 'Reed', displayName: 'Taylor Reed', username: 'tayreed', city: 'Troy', goals: [] }],
  ['Casey', { lastName: 'Brooks', displayName: 'Casey in town', username: 'casey31', city: 'Ferndale', goals: [{ title: 'Chats in a set time', value: 20, target: 20, unit: 'chats', completed: true }] }],
  ['Morgan', { lastName: 'Ellis', displayName: 'Morgan Ellis', username: 'morganwitness', city: 'Southfield', goals: [{ title: 'Chat every day', value: 7, target: 7, unit: 'days', completed: true }] }],
  ['Riley', { lastName: 'Miller', displayName: 'Riley M', username: 'rileym', city: 'Ann Arbor', goals: [] }],
  ['Sam', { lastName: 'Rivera', displayName: 'Sam Rivera', username: 'samrivera', city: 'Dearborn', goals: [{ title: 'Chats per week', value: 4, target: 12, unit: 'weeks' }] }],
  ['Jamie', { lastName: 'Turner', displayName: 'Jamie Turner', username: 'jamiet', city: 'Livonia', goals: [] }],
  ['Avery', { lastName: 'King', displayName: 'Avery out and about', username: 'averyk', city: 'Pontiac', goals: [{ title: 'Chats in a set time', value: 8, target: 20, unit: 'chats' }, { title: 'Chat every day', value: 7, target: 7, unit: 'days', completed: true }] }],
]);
const durationOptions = [
  ['under-10m', '10 min', 10],
  ['10-20m', '20 min', 20],
  ['about-30m', '30 min', 30],
  ['about-45m', '45 min', 45],
  ['about-1h', '60 min', 60],
  ['about-1-5h', '90 min', 90],
  ['90m-plus', '90+ min', 90, { openEnded: true }],
];
const retiredDurationKeys = new Set(['about-2h', 'about-2-5h', '3h-plus', '2h-plus']);
const legacyDurationLabels = new Map([
  ['under10min', 'under-10m'], ['1020min', '10-20m'],
  ['about30min', 'about-30m'], ['about45min', 'about-45m'],
  ['about1hr', 'about-1h'], ['about15hr', 'about-1-5h'],
  ['about2hr', 'about-1-5h'], ['about25hr', 'about-1-5h'], ['2hr', 'about-1-5h'], ['3hr', 'about-1-5h'],
  ['2plushr', 'about-1-5h'], ['3plushr', 'about-1-5h'],
]);
const defaultDuration = durationOptions[0][0];
const durationLabels = new Map(durationOptions.map(([key, label]) => [key, label]));
const estimatedMinutesByDuration = new Map(durationOptions.map(([key, , minutes]) => [key, minutes]));

function updatedChatDuration(chat) {
  return retiredDurationKeys.has(chat?.duration) ? { ...chat, duration: 'about-1-5h' } : chat;
}
const dateFormatter = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });
const timeFormatter = new Intl.DateTimeFormat(undefined, { timeStyle: 'short' });
const monthFormatter = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' });
const calendarDateFormatter = new Intl.DateTimeFormat(undefined, { dateStyle: 'full' });
const eventDateFormatter = new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
const eventRangeFormatter = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' });
const byId = (id) => document.getElementById(id);
const form = byId('chat-form');
const fields = form.elements;
const chatCountLimits = { hearers: 200, professions: 100 };
const chatCountFields = Object.keys(chatCountLimits).map((name) => fields[name]);
for (const field of chatCountFields) {
  field.max = String(chatCountLimits[field.name]);
  field.addEventListener('focus', () => field.select());
  // A pointer click can place the caret after focus selects the text.
  field.addEventListener('click', () => field.select());
}
const picker = byId('outcome-picker');
const dateTimePicker = byId('date-time-picker');
const calendarDayPicker = byId('calendar-day-picker');
const eventPicker = byId('event-picker');
const moreSheet = byId('more-sheet');
const profileEditor = byId('profile-editor');
const teamEditor = byId('team-editor');
const birthdayPicker = byId('birthday-picker');
const goalEditor = byId('goal-editor');
const resourceEditor = byId('resource-editor');
const resourceForm = byId('resource-form');
const resourceDetails = byId('resource-details');
const resourceDeletion = byId('confirm-resource-deletion');
const achievementReactions = byId('achievement-reactions');
const chatEditDialog = byId('chat-edit-dialog');
const chatPhotoViewer = byId('chat-photo-viewer');
const mobileDevice = isMobileDevice(navigator);
const eventDirections = byId('event-directions');

document.addEventListener('pointerdown', (event) => {
  document.documentElement.toggleAttribute('data-touch-focus', event.pointerType === 'touch');
}, { capture: true, passive: true });
document.addEventListener('keydown', () => {
  document.documentElement.removeAttribute('data-touch-focus');
}, { capture: true });

if (mobileDevice && window.visualViewport) {
  const bottomNav = document.querySelector('.bottom-nav');
  function setKeyboardOpen(open) {
    document.documentElement.toggleAttribute('data-keyboard-open', open);
    bottomNav.hidden = open;
  }
  const viewport = window.visualViewport;
  const root = document.documentElement;
  const visibleHeight = () => viewport.height * viewport.scale;
  let fullHeight = visibleHeight();
  let layoutWidth = root.clientWidth;
  let keyboardReducedViewport = false;

  let fieldScrollFrame;

  function activeTypingField() {
    const field = document.activeElement;
    const editable = field?.matches('textarea, input:is([type="text"], [type="search"], [type="email"], [type="tel"], [type="url"], [type="password"], [type="number"], :not([type]))');
    return editable && !field.readOnly && field.inputMode !== 'none' ? field : null;
  }

  function keepFieldAboveKeyboard(field) {
    root.style.setProperty('--keyboard-viewport-top', viewport.offsetTop + 'px');
    root.style.setProperty('--keyboard-viewport-height', viewport.height + 'px');
    const obscuredHeight = Math.max(0, root.clientHeight - viewport.height);
    root.style.setProperty('--keyboard-scroll-clearance', obscuredHeight + 'px');
    cancelAnimationFrame(fieldScrollFrame);
    fieldScrollFrame = requestAnimationFrame(() => {
      if (field !== activeTypingField()) return;
      const top = viewport.offsetTop + 12;
      const dialog = field.closest('dialog:modal');
      const fieldTop = field.getBoundingClientRect().top;
      const availableTop = dialog ? Math.max(top, dialog.getBoundingClientRect().top + 12) : top;
      const distance = fieldTop - availableTop;
      if (Math.abs(distance) < 2) return;
      (dialog ?? window).scrollBy({ top: distance, behavior: 'instant' });
    });
  }

  function updateKeyboardVisibility() {
    const field = activeTypingField();
    if (layoutWidth !== root.clientWidth) {
      layoutWidth = root.clientWidth;
      fullHeight = visibleHeight();
      keyboardReducedViewport = false;
    }
    if (!field && !root.hasAttribute('data-keyboard-open')) fullHeight = visibleHeight();
    const reduced = Math.max(fullHeight, root.clientHeight) - visibleHeight() > 100;
    // Some iPhone browsers resize the viewport only after the keyboard animation.
    root.toggleAttribute('data-keyboard-viewport', Boolean(field && reduced));
    if (field && reduced) {
      keyboardReducedViewport = true;
      setKeyboardOpen(true);
      keepFieldAboveKeyboard(field);
    } else if (!reduced && (!field || keyboardReducedViewport)) {
      setKeyboardOpen(false);
      if (!field) keyboardReducedViewport = false;
    }
  }

  viewport.addEventListener('resize', updateKeyboardVisibility);
  window.addEventListener('resize', updateKeyboardVisibility);
  document.addEventListener('focusout', () => requestAnimationFrame(updateKeyboardVisibility));
  document.addEventListener('focusin', () => {
    if (activeTypingField()) {
      keyboardReducedViewport = false;
      setKeyboardOpen(true);
    }
    updateKeyboardVisibility();
  });
}

const reactionChoices = new Map([
  ['👍', 'Thumbs up'], ['❤️', 'Heart'], ['🙌', 'Raised hands'], ['🔥', 'Fire'], ['🙏', 'Prayer'],
]);
const hostedChatReactionChoices = new Map([...reactionChoices, ['😮', 'Wow']]);
const sampleAchievements = [
  { id: 'first-chat', actor: 'Jamie', title: 'Jamie logged their first conversation', detail: 'First chat · Today', reactions: { '🙌': ['Alex', 'Jordan'], '❤️': ['Avery'] } },
  { id: 'hundred-chats', actor: 'Morgan', title: 'Morgan reached 100 conversations', detail: 'Personal milestone · Today', reactions: { '👍': ['Sam'], '🔥': ['Riley', 'Taylor'] } },
  { id: 'team-milestone', title: 'The team reached 500 conversations', detail: 'Team milestone · Yesterday', reactions: { '🙌': ['Casey', 'Morgan', 'Jamie'], '🙏': ['Alex'] } },
  { id: 'team-record', title: 'The team set a new daily record', detail: '18 conversations · Yesterday', reactions: {} },
  { id: 'alex-streak', actor: 'Alex', title: 'Alex reached a 14-day streak', detail: 'Personal milestone · Yesterday', reactions: { '🙌': ['Sam'] } },
  { id: 'taylor-first', actor: 'Taylor', title: 'Taylor logged their first conversation', detail: 'First chat · 2 days ago', reactions: {} },
  { id: 'riley-milestone', actor: 'Riley', title: 'Riley reached 25 conversations', detail: 'Personal milestone · 2 days ago', reactions: { '👍': ['Morgan'] } },
];
const defaultAchievementCount = 5;
let visibleAchievements = defaultAchievementCount;
let eventCalendarMonth = firstDayOfMonth(new Date());
let eventCalendarDate = localDateTime().slice(0, 10);
const eventFilters = [
  { label: 'All Events', icon: '#layers-icon' },
  { label: 'Attending, Maybe', icon: '#checklist-icon', responses: ['Going', 'Maybe'] },
  { label: 'No response', icon: '#hourglass-icon', responses: [undefined] },
  { label: 'Declined', icon: '#cross-mark-icon', responses: ['Not Going'] },
];
// Set this to true to restore the original Events toolbar control.
const useLegacyEventFilter = false;
const eventPreviewParams = new URLSearchParams(location.search);
// The test deployment supplies these samples even when reopened from an iPhone home-screen shortcut.
const showAttendingSamples = location.hostname === 'gowitness-voice-test.pages.dev' ||
  eventPreviewParams.has('attending-event-samples');
const showEventUrgencySamples = showAttendingSamples || eventPreviewParams.has('event-urgency-samples');
const eventFilterTrigger = byId('open-event-filter');
let eventUrgencyTimer;
let urgencyCards = new Map();
let eventFilterIndex = 0;
let eventsView = 'list';
const eventForm = byId('event-form');
let state = loadState();
let chatDraft = null;
let chatLocalitySession = null;
let skippedChatLocality = false;
const chatLocalityPermission = byId('chat-locality-permission');
const chatLocalityPreferenceKey = 'gowitness-chat-locality-opt-in';
let selectedDashboardDate;
let calendarMonth = firstDayOfMonth(new Date());
let chatsByDate = new Map();
const initialTodayChatLimit = 6;
const dashboardChatBatch = 6;
let extraDashboardChats = 0;
let onDateTimeChosen;
let originalMinute;
let chosenPickerDate;
let chosenPickerEndDate;
let pickingDateRange = false;
let datePickerOnly = false;
let pickerRangeAnchor;
let pickerMonth;
let editedChat = null;
let editingOutcome = false;
let startingNewChat = false;
let chatSaved = false;
let editedEvent = null;
let pendingHostedEventId;
const sampleChats = makeCalendarSamples(new Date());
let sampleChatsByDate = new Map();
const sampleEvents = makeSampleEvents(new Date());

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(saved?.chats)) {
      const updates = saved.chats.map(updatedChatDuration);
      const sampleEdits = Object.entries(saved.sampleChatEdits ?? {});
      const updatedEdits = sampleEdits.map(([id, chat]) => [id, updatedChatDuration(chat)]);
      if (Object.hasOwn(saved, 'draft') || updates.some((chat, index) => chat !== saved.chats[index])
          || updatedEdits.some(([, chat], index) => chat !== sampleEdits[index][1])) {
        delete saved.draft;
        saved.chats = updates;
        if (saved.sampleChatEdits) saved.sampleChatEdits = Object.fromEntries(updatedEdits);
        try {
          localStorage.setItem(storageKey, JSON.stringify(saved));
        } catch (error) {
          console.warn('Could not update local chat records.', error);
        }
      }
      return saved;
    }
  } catch (error) {
    console.warn('Could not read local chats.', error);
  }
  return { chats: [] };
}

function persist(nextState, status = byId('form-status')) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(nextState));
    state = nextState;
    status.textContent = '';
    return true;
  } catch (error) {
    status.textContent = 'Local storage is unavailable. Your latest changes could not be saved.';
    return false;
  }
}

// Local date and time fields use the browser's time zone.
function localDateTime(date = new Date()) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

function shiftDays(date, days) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

function firstDayOfMonth(date, offset = 0) {
  return new Date(date.getFullYear(), date.getMonth() + offset, 1);
}

function showScreen(name, focus = true) {
  for (const screen of document.querySelectorAll('main')) screen.hidden = screen.id !== name;
  for (const link of document.querySelectorAll('.bottom-nav a')) {
    if (link.hash === '#' + name) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  const chatTab = byId('nav-chat');
  if (name === 'chat' || name === 'chat-saved') chatTab?.setAttribute('aria-current', 'page');
  else chatTab?.removeAttribute('aria-current');
  window.scrollTo(0, 0);
  updateBackToTop();
  if (focus) byId(name).querySelector('h1').focus({ preventScroll: true });
}

// Banner destinations are stable headings on screens available to the audience.
const announcementPages = new Map([
  ['home', ['Home', [
    ['today-activity-title', 'Who witnessed today'],
    ['progress-title', 'Team Achievements'],
    ['today-title', 'Today’s Chats'],
  ]]],
  ['stats', ['Stats', [
    ['stats-highlights-title', 'Top Days'],
    ['stats-trend-title', 'Trends'],
    ['stats-progress-title', 'Chat Progress'],
  ]]],
  ['events', ['Events', [['upcoming-events-title', 'Upcoming Events']]]],
  ['log', ['Chat Log', [['log-progress-title', 'Chat Progress'], ['history-title', 'Chat History']]]],
  ['account', ['Account', [['my-teams-title', 'My Teams'], ['account-goals-title', 'Personal Goals'], ['account-feedback-title', 'Feedback']]]],
  ['whats-new', ['Change Log', []]],
  ['donate', ['Donate', [
    ['donate-ministry-title', 'Give to NeedGod.net'],
  ]]],
]);

function route(focus = true, dashboardView) {
  let fragment = location.hash.slice(1);
  if (fragment === 'help') {
    fragment = 'account?section=account-feedback-title';
    history.replaceState(history.state, '', '#' + fragment);
  }
  const [page, query] = fragment.split('?');
  const sections = announcementPages.get(page)?.[1];
  const name = sections ? page : fragment;
  if (name !== 'events') refreshEventUrgency();
  if (name !== 'resources') clearResourceLinks();
  if (name !== 'chat') {
    chatSaved = false;
    if (Number.isInteger(chatDraft?.outcome)) chatDraft = null;
    chatLocalitySession = null;
    if (chatLocalityPermission.open) chatLocalityPermission.close();
  }
  const settled = settleGoals(state);
  if (settled !== state) persist(settled);
  if (name.startsWith('profile?')) {
    const profileRoute = new URLSearchParams(name.slice('profile?'.length));
    const from = profileRoute.get('from');
    byId('back-from-profile').href = ['stats', 'stats-member-directory'].includes(from) ? '#' + from : '#home';
    if (profileRoute.has('guest')) renderGuestChats(profileRoute.get('guest'));
    else renderMemberProfile(profileRoute.get('name'), profileRoute.get('chats') === 'open');
    showScreen('member-profile', focus);
  } else if (name === 'chat' && chatSaved) {
    showScreen('chat-saved', focus);
  } else if (name === 'chat' && Number.isInteger(chatDraft?.outcome)) {
    loadForm();
    showScreen('chat', focus);
    resizeAutoGrowTextareas(form);
    offerChatLocality();
    if (hostedTrackingClient?.signedIn()) void loadHostedEvents();
  } else {
    cancelChatPhotoUpload();
    const screens = ['home', 'account', 'events', 'log', 'whats-new', 'donate', 'stats', 'stats-chat-directory', 'stats-member-directory', 'team-photos'];
    if (previewIsAppOwner) screens.push('resources', 'owner-operations');
    const destination = screens.includes(name) ? name : 'home';
    if (destination === 'home') {
      extraDashboardChats = dashboardView?.extraChats ?? 0;
      if (dashboardView) visibleAchievements = dashboardView.achievementCount;
    }
    renderHome();
    if (destination === 'log') renderFullLog();
    if (destination === 'stats') renderTeamStats();
    if (hostedTrackingClient?.signedIn() && ['home', 'stats', 'log'].includes(destination)) {
      void loadHostedChatHistory();
    }
    if (destination === 'team-photos') openTeamPhotos();
    if (destination === 'stats-chat-directory') openStatsChatDirectory();
    if (destination === 'stats-member-directory') openStatsMemberDirectory();
    if (destination === 'owner-operations') renderOwnerOverview();
    if (hostedTrackingClient?.signedIn() && ['home', 'owner-operations'].includes(destination)) {
      void loadHostedDashboardBanners();
    }
    if (destination === 'events' && hostedTrackingHistory) {
      void loadHostedEvents(new URLSearchParams(query).get('event'));
    }
    if (destination === 'events' && !hostedTrackingHistory) {
      eventFilterIndex = 0;
      eventsView = 'list';
      const linkedId = new URLSearchParams(query).get('event');
      const linkedEvent = linkedId && eventsForCurrentAccount().find(({ id }) => id === linkedId);
      if (linkedEvent && !eventIsUpcoming(linkedEvent, new Date()) && eventStartDay(linkedEvent)) {
        eventsView = 'calendar';
        eventCalendarDate = eventStartDay(linkedEvent);
        eventCalendarMonth = firstDayOfMonth(new Date(linkedEvent.start));
      }
      renderEvents();
    }
    if (destination === 'account') {
      byId('account-feedback').open = new URLSearchParams(query).get('section') === 'account-feedback-title';
      byId('event-notification-defaults').open = false;
      byId('account-import-export').open = false;
      byId('account-chats').open = false;
      renderAccount();
    }
    showScreen(destination, focus && !dashboardView);
    if (destination === 'events' && query) {
      const id = new URLSearchParams(query).get('event');
      if (id) {
        const card = byId('event-card-' + id);
        card?.scrollIntoView({ block: 'center' });
        if (focus && card) card.querySelector('h3 button')?.focus({ preventScroll: true });
        updateBackToTop();
      }
    }
    if (destination === 'resources') renderResources();
    if (destination === 'home' && dashboardView) restoreDashboardView(dashboardView);
    if (query && destination === page) {
      const section = new URLSearchParams(query).get('section');
      const heading = sections?.some(([id]) => id === section) ? byId(section) : null;
      if (heading?.getClientRects().length) {
        heading.tabIndex = -1;
        if (focus) heading.focus({ preventScroll: true });
        heading.scrollIntoView({ block: 'start' });
        updateBackToTop();
      }
    }
  }
}

const updateVersions = {
  '2026-12-12': '0.4.0',
  '2026-12-11': '0.3.1',
  '2026-12-10': '0.2.1',
  '2026-12-09': '0.2.0',
  '2026-12-08': '0.1.0',
};

// Record shipped changes newest first. A new release on the same day can supply its own version.
const updateEntries = [
  ["2026-12-12", "Choose your primary team in My Teams and spot it by its star."],
  ["2026-12-12", "Manage team members with compact controls and evenly spaced rows."],
  ["2026-12-12", "See your own name in the dashboard greeting."],
  ["2026-12-12", "Find Home first in the bottom navigation."],
  ["2026-12-12", "See RSVP changes immediately and sync your last choice when you reconnect."],
  ["2026-12-12", "See shorter GPS coordinates on event cards and copy the exact location."],
  ["2026-12-12", "Find Add to calendar alongside the event attendance details."],
  ["2026-12-12", "Edit your staging profile and choose a username from Account."],
  ["2026-12-12", "Keep staging sessions active and resume queued chat saves after signing back in."],
  ["2026-12-12", "Send staging feedback and follow its status in the shared inbox."],
  ["2026-12-12", "Publish staging dashboard banners for everyone or a selected team."],
  ["2026-12-12", "Share team photos in the staging gallery and find them by caption, team, date, or uploader."],
  ["2026-12-12", "Attach photos to staging chats and view them on another signed-in device."],
  ["2026-12-12", "React to individual staging chats and see teammates’ reactions."],
  ["2026-12-12", "Cancel staging events and see their linked chat totals on the calendar."],
  ["2026-12-12", "Use team invite codes and manage eligible members from Account."],
  ["2026-12-12", "See your staging team and role on Account."],
  ["2026-12-12", "See saved staging chats and witness activity on Home and in Stats."],
  ["2026-12-12", "Save and edit staging chats from the GoWitness chat form."],
  ["2026-12-12", "Create and edit staging events, invite teams, and save your RSVP in GoWitness."],
  ["2026-12-11", "Events keeps the original card formatting when displaying staging outings."],
  ["2026-12-11", "View scheduled and past staging outings with their original event time zones."],
  ["2026-12-11", "Browse staging chat history after signing in, and sign out from Account."],
  ["2026-12-11", "Edit staging chat details while preserving the original author."],
  ["2026-12-11", "Browse saved staging chats in the default feed and their linked team feeds."],
  ["2026-12-11", "Verify in staging that a shared chat credits each witness and team once."],
  ["2026-12-11", "Test chat saves and retries against the staging database in a dedicated preview."],
  ["2026-12-11", "Preview how historical Tracking-App chats will appear in Browse Chats using sample records."],
  ["2026-12-11", "Made conversation counts easier to replace and keep in sync. Owner Operations flags unusual chat activity for review."],
  ["2026-12-11", "Celebrate geographic milestones with personal achievements and a combined feed card for teams that reach the same milestone."],
  ["2026-12-11", "Choose whether to save your nearest city or town with new chats using your browser’s location permission."],
  ["2026-12-11", "Choose which teams appear on Home and get confirmation when you hide or show one."],
  ["2026-12-11", "Made the conversation form more compact, clarified how to start a voice memo, and smoothed back navigation."],
  ["2026-12-11", "Keep focused text fields visible above the phone keyboard and simplify the Church field while typing."],
  ["2026-12-11", "New events default to your other teams when available and always keep an invited team."],
  ["2026-12-11", "Browse and send feedback from a single section in Account."],
  ["2026-12-11", "Add a copy of an event to your calendar and get directions using a place, street address, intersection, or coordinates."],
  ["2026-12-11", "Made declined events easier to spot and streamlined event editing."],
  ["2026-12-11", "Made resource previews easier to open, clarified missing-file errors, and added confirmation for deletion."],
  ["2026-12-11", "Simplified the Donate page to highlight NeedGod.net."],
  ["2026-12-11", "Made it easier to select additional witnesses and write notes when logging a chat."],
  ["2026-12-11", "Refined profile fields and limited Account data tools to the app owner."],
  ["2026-12-11", "Renamed the default team to GoWitness Community and made its roster searchable."],
  ["2026-12-10", "Keep logging and searching chats offline, and retry pending saves from Home.", "0.3.0"],
  ["2026-12-10", "Let team owners and admins edit chats shared with their teams.", "0.3.0"],
  ["2026-12-10", "Browse full-size team photos in Stats with looping photo navigation, thumbnails, and filters.", "0.3.0"],
  ["2026-12-10", "Browse chats and open member profiles or guest histories on dedicated Stats pages.", "0.3.0"],
  ["2026-12-10", "Reuse recent chat locations and recent event names, locations, or addresses.", "0.3.0"],
  ["2026-12-10", "Find conversations in Stats with search and filters, and see who reacted to a conversation or remove your own reaction.", "0.3.0"],
  ["2026-12-10", "Home banners can now take you straight to a GoWitness page or section.", "0.3.0"],
  ["2026-12-10", "Added Home announcements for timely updates from the app owner.", "0.3.0"],
  ["2026-12-10", "Made it easier to choose which teams can join an outing and recover canceled events.", "0.3.0"],
  ["2026-12-10", "Made team rosters and roles easier to view and manage.", "0.3.0"],
  ["2026-12-10", "Made upcoming outings easier to scan with countdowns, clearer status icons, and an optional navigation badge.", "0.3.0"],
  ["2026-12-10", "Made dashboard totals and calendars easier to read.", "0.3.0"],
  ["2026-12-10", "Improved mobile navigation while typing and smoothed temporary messages.", "0.3.0"],
  ["2026-12-10", "Clarified ways to support GoWitness and added monthly Venmo giving instructions."],
  ["2026-12-10", "Streamlined the mobile map chooser so it’s easier to copy an address or start directions."],
  ["2026-12-10", "Automatically formatted event addresses and cleaned up unsupported punctuation in text fields."],
  ["2026-12-10", "Simplified scheduling and date displays for multi-day outings and made meeting details easier to share."],
  ["2026-12-10", "Made repeat chats quicker to log with better location autofill and an option to reuse your last chat’s details."],
  ["2026-12-10", "Improved Voice Memos on iPhone, with clearer prompts, fewer accidental starts, and better form autofill."],
  ["2026-12-10", "Simplified the Home calendar and expanded the recent chat totals."],
  ["2026-12-10", "Refined the witnessing streak display on Home."],
  ["2026-12-10", "Improved phone navigation and made Stats easier to find."],
  ["2026-12-10", "Added a chat save confirmation and updated achievement celebrations."],
  ["2026-12-10", "Made photo attachments easier to add and upload errors easier to dismiss."],
  ["2026-12-10", "Made it easier to open Venmo from Donate on iPhone."],
  ["2026-12-10", "Made Notes and Church suggestions easier to use on phones."],
  ["2026-12-10", "Made the conversation form easier to read, fill in, and save."],
  ["2026-12-10", "Kept the Home chat list focused on your conversations and reduced accidental edits on phones."],
  ["2026-12-10", "Standardized how witnessing time is displayed across GoWitness."],
  ["2026-12-09", "Made field labels and entered values easier to distinguish while logging a chat."],
  ["2026-12-09", "Added a voice memo shortcut for filling in new chats on supported devices, with clearer feedback when transcription fails."],
  ["2026-12-09", "Made it easier to return to the top of long pages."],
  ["2026-12-09", "Refined the full chat log shortcut on Home."],
  ["2026-12-09", "Improved the readability of chat summaries across the app."],
  ["2026-12-09", "Made Today’s Chats collapsible on Home."],
  ["2026-12-09", "Refined the daily witnessing activity layout on Home."],
  ["2026-12-09", "Made daily witnessing activity easier to scan, collapse, and refresh on Home."],
  ["2026-12-09", "Credited shared chats to each witness and let participants edit them."],
  ["2026-12-09", "Made guest witnesses easier to find in Browse Chats."],
  ["2026-12-09", "Expanded guest suggestions and added personal hiding for guests."],
  ["2026-12-09", "Added guest chat lookup and recent guest suggestions."],
  ["2026-12-09", "Made it easy for co-witnesses to reuse guest witnesses."],
  ["2026-12-09", "Added recent team chat and witnessing-time totals to Home."],
  ["2026-12-09", "Added a member chat directory to Stats."],
  ["2026-12-09", "Made chat editing available to the person who submitted it."],
  ["2026-12-09", "Made recent profile chats easier to browse and filter."],
  ["2026-12-09", "Added chat history to Account and member profiles."],
  ["2026-12-09", "Added a permanent GoWitness team and expanded the team limit."],
  ["2026-12-09", "Added an owner overview for app activity and audit findings."],
  ["2026-12-09", "Put top witnessing days and trends first on Stats."],
  ["2026-12-09", "Added team trends over time to Stats."],
  ["2026-12-09", "Added a team Stats preview with filters and a progress breakdown."],
  ["2026-12-09", "Added numbered CSV rows to make import errors easier to find."],
  ["2026-12-09", "Added downloads for fixing skipped chat imports."],
  ["2026-12-09", "Kept the page in place while dialogs are open."],
  ["2026-12-09", "Made it easier to import CSV files with different column names."],
  ["2026-12-09", "Added a previewable CSV import for personal chats and photos."],
  ["2026-12-09", "Added an owner-only option to delete submitted chats."],
  ["2026-12-09", "Clarified who submitted and who joined a chat in CSV exports."],
  ["2026-12-09", "Added CSV downloads that identify who logged each chat."],
  ["2026-12-09", "Added an Import & Export section to Account."],
  ["2026-12-09", "Added a Donate page for supporting NeedGod.net and GoWitness."],
  ["2026-12-08", "Made it easier to browse more chats without crowding Home."],
  ["2026-12-08", "Streamlined chat logging and simplified the Home and Events defaults."],
  ["2026-12-08", "Made it easier to find conversations by progress and date."],
  ["2026-12-08", "Improved privacy for unfinished chats."],
  ["2026-12-08", "Simplified feedback review and added owner controls."],
  ["2026-12-08", "Added admin notes to help track feedback follow-ups."],
  ["2026-12-08", "Made it easier to find and triage feedback in the owner inbox."],
  ["2026-12-08", "Made it easier to send feedback and report issues."],
  ["2026-12-08", "Streamlined event record keeping."],
  ["2026-12-08", "Made upcoming events easier to scan."],
  ["2026-12-08", "Made navigation and dialogs easier to use."],
  ["2026-12-08", "Simplified adding and editing resources."],
  ["2026-12-08", "Updated streak and achievement logic."],
  ["2026-12-08", "Made it easier to log chats at an event."],
  ["2026-12-08", "Streamlined chat logging and editing."],
];

const [latestUpdateDate, , latestUpdateVersion] = updateEntries[0];
const currentVersion = latestUpdateVersion ?? updateVersions[latestUpdateDate];

function renderUpdateHistory() {
  const sessions = new Map();
  for (const [date, change, releaseVersion] of updateEntries) {
    const version = releaseVersion ?? updateVersions[date];
    const key = version ?? date;
    if (!sessions.has(key)) sessions.set(key, { date, version, changes: [] });
    sessions.get(key).changes.push(change);
  }

  const formatter = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });
  byId('update-history').replaceChildren(...[...sessions.values()].map(({ date, version, changes }, index) => {
    const section = document.createElement('details');
    section.open = index === 0;
    const summary = element('summary', '');
    summary.append(element('span', index === 0 ? 'Latest updates' : 'Past updates', 'update-summary-label'));
    const stamp = element('time', formatter.format(new Date(date + 'T12:00')), 'update-date');
    stamp.dateTime = date;
    if (version) summary.append(' ', element('span', 'v' + version + ' ·', 'update-version'));
    summary.append(' ', stamp);
    const list = document.createElement('ul');
    list.append(...changes.map((change) => element('li', change)));
    section.append(summary, list);
    return section;
  }));
}

function navigate(name) {
  if (location.hash === '#' + name) route();
  else location.hash = name;
}

// Team Stats uses fictional records until team chat visibility is backed by shared data.
const statsTeam = byId('stats-team');
const statsPeriod = byId('stats-period');
const statsRange = byId('stats-custom-range');
const statsTrendPeriod = byId('stats-trend-period');
const statsHighlightMetrics = byId('stats-highlight-metrics');
const statsTrendSeries = [
  ['chats', 'Chats'],
  ['hearers', 'Heard the gospel'],
  ['professions', 'Professed faith'],
  ['people', 'People witnessing'],
];
let statsMetric = 0;
let statsInterval = 'week';
let statsPerDay = false;
let customStatsRange = [];

function sampleTeamChats(teams, now) {
  const records = [
    [0, 7, 3, 2],
    [1, 4, 2, null],
    [2, 0, null, null],
    [4, 8, null, null],
    [10, 6, null, null],
    [18, 5, 1, null],
    [35, 2, null, null],
    [50, 1, null, null],
  ];
  for (let day = 0; day < 365 * 5; day += day < 14 ? 1 : day < 70 ? 3 : 23) {
    for (let chat = 0; chat < 1 + (day * 7 % 5); chat += 1) {
      const outcome = (day + chat) % 9;
      records.push([day, outcome, outcome >= 4 && outcome <= 7 ? 1 + (chat % 3) : null, outcome === 7 ? 1 : null]);
    }
  }
  return teams.flatMap((team, index) => records.map(([daysAgo, outcome, hearers, professions], row) => ({
    id: row === 0 ? 'stats-shared-chat' : 'stats-' + team.id + '-' + row,
    teamId: team.id,
    date: localDateTime(shiftDays(now, -daysAgo)).slice(0, 10),
    outcome, hearers, professions,
    duration: ['under-10m', '10-20m', 'about-30m'][row % 3],
    participantIds: row === 0 ? ['sample-witness-1', 'sample-witness-2']
      : ['sample-witness-' + (1 + (row + index) % 8), 'sample-witness-' + (1 + (row * 3 + index) % 8)],
  })).filter((_, row) => index === 0 || row % (index + 1) === 0));
}

function selectTeamStatsChats(records, teamIds, from, through) {
  const selected = new Set(teamIds);
  const unique = new Map();
  for (const record of records) {
    if ((record.teamIds ?? [record.teamId]).some((id) => selected.has(id))
      && (!from || (record.date >= from && record.date <= through))) {
      unique.set(record.id, record);
    }
  }
  return [...unique.values()];
}

function summarizeTeamChats(records) {
  const progress = outcomes.map(() => 0);
  let gospelChats = 0;
  let hearers = 0;
  let professions = 0;
  let knownHearerChats = 0;
  let knownProfessionChats = 0;
  const participants = new Set();
  for (const chat of records) {
    progress[chat.outcome] += 1;
    for (const id of chat.participantIds ?? []) participants.add(id);
    if (chat.outcome >= 4 && chat.outcome <= 7) {
      gospelChats += 1;
      if (Number.isFinite(chat.hearers)) {
        hearers += chat.hearers;
        knownHearerChats += 1;
      }
    }
    if (Number.isFinite(chat.professions)) {
      professions += chat.professions;
      if (chat.outcome === 7) knownProfessionChats += 1;
    }
  }
  return { total: records.length, progress, gospelChats, hearers, professions, knownHearerChats, knownProfessionChats, people: participants.size };
}

function statsTrendValues(summary) {
  const { total, progress, gospelChats, hearers, professions, knownHearerChats, knownProfessionChats } = summary;
  return [total, knownHearerChats || !gospelChats ? hearers : null,
    knownProfessionChats || !progress[7] ? professions : null, summary.people];
}

function statsTrendStart(date, period) {
  if (period === 'week') return goalWeekStart(date);
  if (period === 'month') return firstDayOfMonth(date);
  if (period === 'year') return new Date(date.getFullYear(), 0, 1);
  return date;
}

function moveStatsTrendPeriod(date, period, offset) {
  if (period === 'month') return firstDayOfMonth(date, offset);
  if (period === 'year') return new Date(date.getFullYear() + offset, 0, 1);
  return shiftDays(date, (period === 'week' ? 7 : 1) * offset);
}

function statsGroups(records, period) {
  const groups = new Map();
  for (const chat of records) {
    const date = statsTrendStart(new Date(chat.date + 'T12:00'), period);
    const key = localDateTime(date).slice(0, 10);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(chat);
  }
  return groups;
}

function statsMetricValue(records) {
  return statsTrendValues(summarizeTeamChats(records))[statsMetric];
}

function renderStatsTopDays(records, metricClass) {
  const days = [...statsGroups(records, 'day')].map(([date, chats]) => ({ date, value: statsMetricValue(chats) }))
    .filter(({ value }) => value > 0)
    .sort((first, second) => second.value - first.value || second.date.localeCompare(first.date))
    .slice(0, 10);
  byId('stats-top-days-empty').hidden = Boolean(days.length);
  let previousRank = 0;
  byId('stats-top-days').replaceChildren(...days.map(({ date, value }, index) => {
    const rank = value === days[index - 1]?.value ? previousRank : index + 1;
    previousRank = rank;
    const row = element('li', '', 'stats-ranked-day');
    const marker = element('span', String(rank), 'stats-day-rank');
    const track = element('span', '', 'stats-day-track');
    track.setAttribute('aria-hidden', 'true');
    const bar = element('span', '', metricClass);
    bar.style.inlineSize = (100 * value / days[0].value) + '%';
    track.append(bar);
    const day = element('time', dateFormatter.format(new Date(date + 'T12:00')));
    day.dateTime = date;
    row.append(marker, day, track,
      element('strong', value.toLocaleString()));
    return row;
  }));
}

function statsTrendBuckets(records, period, from, through, now) {
  const today = localDateTime(now).slice(0, 10);
  const end = through && through < today ? through : today;
  const groups = statsGroups(records, period);
  const buckets = [];
  let date = statsTrendStart(new Date(end + 'T12:00'), period);
  const limit = period === 'year' ? 6 : 10;
  for (let index = 0; index < limit; index += 1, date = moveStatsTrendPeriod(date, period, -1)) {
    const key = localDateTime(date).slice(0, 10);
    const lastDay = moveStatsTrendPeriod(moveStatsTrendPeriod(date, period, 1), 'day', -1);
    const last = localDateTime(lastDay).slice(0, 10);
    if (from && last < from) break;
    const chats = groups.get(key) ?? [];
    const startInScope = from && from > key ? from : key;
    const endInScope = last < end ? last : end;
    const days = (Date.parse(endInScope) - Date.parse(startInScope)) / 86400000 + 1;
    const canAverage = statsPerDay && period !== 'day';
    const dailyValues = canAverage ? [...statsGroups(chats, 'day').values()].map(statsMetricValue) : [];
    const summary = summarizeTeamChats(chats);
    const total = statsTrendValues(summary)[statsMetric];
    const value = canAverage && total !== null
      ? dailyValues.reduce((sum, count) => sum + (count ?? 0), 0) / days : total;
    const missing = (statsMetric === 1 && summary.knownHearerChats < summary.gospelChats)
      || (statsMetric === 2 && summary.knownProfessionChats < summary.progress[7]);
    buckets.unshift({ date, chats, value, days, missing, partial: startInScope !== key || endInScope !== last || last === today });
  }
  return buckets;
}

function renderStatsTrend(records, from, through, now, metricClass, metricLabel) {
  const period = statsInterval;
  const dayMode = statsPerDay && period !== 'day';
  const buckets = records.length ? statsTrendBuckets(records, period, from, through, now) : [];
  const chart = byId('stats-trend-chart');
  const detail = byId('stats-trend-detail');
  const summaries = byId('stats-trend-summary');
  byId('stats-trend-units').hidden = period === 'day';
  byId('stats-trend-total').textContent = 'Total per ' + period;
  byId('stats-trend-total').setAttribute('aria-pressed', String(!dayMode));
  byId('stats-trend-per-day').setAttribute('aria-pressed', String(dayMode));
  const window = 'Last ' + buckets.length + ' ' + period + (buckets.length === 1 ? '' : 's');
  byId('stats-trend-title').textContent = buckets.length ? window + ' · ' + metricLabel : 'Trends';
  if (!buckets.length) {
    chart.replaceChildren();
    summaries.replaceChildren();
    detail.textContent = 'No chats to chart for these filters.';
    return;
  }
  const known = buckets.filter((bucket) => bucket.value !== null);
  const complete = known.filter((bucket) => !bucket.partial);
  const best = known.length ? Math.max(...known.map(({ value }) => value)) : null;
  const highest = Math.max(1, best ?? 0);
  const total = statsMetricValue(buckets.flatMap((bucket) => bucket.chats));
  const weight = (bucket) => dayMode ? bucket.days : 1;
  const average = complete.length ? complete.reduce((sum, bucket) => sum + bucket.value * weight(bucket), 0)
    / complete.reduce((sum, bucket) => sum + weight(bucket), 0) : null;
  const number = new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 });
  function display(value) { return value === null ? 'Unknown' : number.format(value); }
  summaries.replaceChildren(...[
    ['Window total', total],
    [dayMode ? 'Average per day in full ' + period + 's' : 'Average per full ' + period, average],
    [dayMode ? 'Best daily pace' : 'Best ' + period + ' in view', best],
  ].map(([label, value]) => {
    const card = document.createElement('div');
    card.append(element('dt', label), element('dd', display(value)));
    return card;
  }));
  const labels = new Intl.DateTimeFormat(undefined, period === 'year' ? { year: 'numeric' }
    : period === 'month' ? { month: 'short', year: '2-digit' } : { month: 'short', day: 'numeric' });
  detail.textContent = 'Select a period for details.';
  const plot = element('div', '', 'stats-trend-plot');
  plot.style.setProperty('--stats-period-count', buckets.length);
  const segments = [[]];
  for (const [index, { date, value, missing, partial }] of buckets.entries()) {
    const button = element('button', '', 'stats-trend-period');
    button.type = 'button';
    button.setAttribute('aria-pressed', 'false');
    const dateLabel = period === 'year' ? String(date.getFullYear()) : period === 'month' ? monthFormatter.format(date)
      : period === 'week' ? 'Week of ' + dateFormatter.format(date) : dateFormatter.format(date);
    const description = dateLabel + ' · ' + metricLabel + ' ' + display(value)
      + (dayMode ? ' per day' : '') + (partial ? ' · Partial period' : '')
      + (missing ? ' · Some person counts were not recorded.' : '');
    button.title = description;
    button.setAttribute('aria-label', description);
    const bars = element('span', '', 'stats-trend-bars');
    bars.setAttribute('aria-hidden', 'true');
    const bar = element('span', '', metricClass);
    const height = 82 * (value ?? 0) / highest;
    bar.style.setProperty('--bar-height', height + '%');
    const label = element('span', display(value), 'stats-trend-number');
    label.style.bottom = height + '%';
    bars.append(bar, label);
    button.append(bars, element('span', labels.format(date)));
    button.addEventListener('click', () => {
      plot.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
      button.setAttribute('aria-pressed', 'true');
      detail.textContent = description;
    });
    plot.append(button);
    if (value === null) segments.push([]);
    else segments.at(-1).push([(index + .5) * 100, 100 - height]);
  }
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'stats-trend-line');
  svg.setAttribute('viewBox', '0 0 ' + (buckets.length * 100) + ' 100');
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('aria-hidden', 'true');
  for (const points of segments) {
    if (points.length < 2) continue;
    const line = document.createElementNS(svg.namespaceURI, 'polyline');
    line.setAttribute('points', points.map((point) => point.join(',')).join(' '));
    line.setAttribute('vector-effect', 'non-scaling-stroke');
    svg.append(line);
  }
  plot.append(svg);
  chart.replaceChildren(plot);
  chart.scrollLeft = chart.scrollWidth;
}

function statsDateBounds(now) {
  const period = statsPeriod.value;
  if (period === 'custom') return customStatsRange;
  const starts = { week: goalWeekStart(now), month: firstDayOfMonth(now), year: new Date(now.getFullYear(), 0, 1) };
  return starts[period] ? [localDateTime(starts[period]).slice(0, 10), localDateTime(now).slice(0, 10)] : [];
}

function teamStatsRecords(teams, now) {
  const chats = hostedTrackingHistory ? hostedHistoryChats : state.chats;
  const saved = selectChatRecords(chats).map((chat) => ({
    ...chat,
    date: chat.occurredAt.slice(0, 10),
    teamIds: chatTeamIds(chat),
    participantIds: [...new Set([chat.submittedById, ...(chat.partnerAccountIds ?? [])].filter(Boolean))],
    hearers: chat.hearers == null || chat.hearers === '' ? null : Number(chat.hearers),
    professions: chat.professions == null || chat.professions === '' ? null : Number(chat.professions),
  }));
  return hostedTrackingHistory ? saved : [...sampleTeamChats(teams, now), ...saved];
}

function renderTeamStats() {
  const teams = hostedTrackingHistory ? hostedFeedTeams : accountTeamMemberships();
  byId('stats-no-teams').hidden = Boolean(teams.length);
  byId('stats-content').hidden = !teams.length;
  if (!teams.length) return;
  const teamId = statsTeam.value;
  statsTeam.replaceChildren(new Option('All My Teams', ''), ...teams.map((team) => new Option(team.name, team.id)));
  statsTeam.value = teams.some((team) => team.id === teamId) ? teamId : '';
  const now = new Date();
  const [from, through] = statsDateBounds(now);
  byId('stats-highlights-title').textContent = from ? 'Top Days in This Date Range' : 'Top Days of All Time';
  const teamsSelected = statsTeam.value ? [statsTeam.value] : teams.map((team) => team.id);
  const records = selectTeamStatsChats(teamStatsRecords(teams, now), teamsSelected, from, through);
  const summary = summarizeTeamChats(records);
  const { total, progress, gospelChats, knownHearerChats, knownProfessionChats } = summary;
  const [, hearers, professions] = statsTrendValues(summary);
  const totals = [
    ['Conversations', total],
    ['Gospel shared', gospelChats],
    ['People who heard the gospel', hearers],
    ['Professions of faith', professions],
    ['Chats with existing believers', progress[8]],
  ];
  byId('stats-totals').replaceChildren(...totals.map(([label, value]) => {
    const card = document.createElement('div');
    const display = value === null ? 'Unknown' : value.toLocaleString();
    card.append(element('dt', label), element('dd', display));
    return card;
  }));
  const coverage = [];
  if (knownHearerChats < gospelChats) coverage.push('Gospel hearers recorded in ' + knownHearerChats + ' of ' + gospelChats + ' gospel-sharing chats.');
  if (knownProfessionChats < progress[7]) coverage.push('Profession counts recorded in ' + knownProfessionChats + ' of ' + progress[7] + ' professed-faith chats.');
  const countNote = byId('stats-count-note');
  countNote.hidden = !coverage.length;
  countNote.textContent = coverage.join(' ');
  byId('stats-empty').hidden = Boolean(total);
  const [key, metricLabel] = statsTrendSeries[statsMetric];
  const metricClass = 'stats-trend-' + key;
  renderStatsTopDays(records, metricClass);
  renderStatsTrend(records, from, through, now, metricClass, metricLabel);
  const percent = new Intl.NumberFormat(undefined, { style: 'percent', maximumFractionDigits: 1 });
  byId('stats-progress').replaceChildren(...outcomes.map(([icon, label], index) => {
    const row = document.createElement('tr');
    const cell = document.createElement('td');
    const content = element('span', '', 'progress-label');
    const emoji = element('span', icon, 'progress-emoji');
    emoji.setAttribute('aria-hidden', 'true');
    content.append(emoji, element('span', label));
    cell.append(content);
    row.append(cell, element('td', progress[index].toLocaleString()),
      element('td', total ? percent.format(progress[index] / total) : '—'));
    return row;
  }));
}

statsTeam.addEventListener('change', renderTeamStats);
function statsSegment(group, label, selected, action) {
  const button = element('button', label);
  button.type = 'button';
  button.setAttribute('aria-pressed', String(selected));
  button.addEventListener('click', () => {
    group.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
    button.setAttribute('aria-pressed', 'true');
    action();
    renderTeamStats();
  });
  group.append(button);
}
for (const [index, [key, label]] of statsTrendSeries.entries()) {
  statsSegment(statsHighlightMetrics, label, index === statsMetric, () => { statsMetric = index; });
  statsHighlightMetrics.lastElementChild.classList.add('stats-trend-' + key);
}
for (const [key, label] of [['day', 'Days'], ['week', 'Weeks'], ['month', 'Months'], ['year', 'Years']]) {
  statsSegment(statsTrendPeriod, label, key === statsInterval, () => { statsInterval = key; });
}
byId('stats-trend-total').addEventListener('click', () => {
  statsPerDay = false;
  renderTeamStats();
});
byId('stats-trend-per-day').addEventListener('click', () => {
  statsPerDay = true;
  renderTeamStats();
});
statsPeriod.addEventListener('change', () => {
  statsRange.hidden = statsPeriod.value !== 'custom';
  renderTeamStats();
});
statsRange.addEventListener('input', () => statsRange.elements.through.setCustomValidity(''));
statsRange.addEventListener('submit', (event) => {
  event.preventDefault();
  const { from, through } = statsRange.elements;
  if (from.value > through.value) {
    through.setCustomValidity('Choose an end date on or after the start date.');
    through.reportValidity();
    return;
  }
  customStatsRange = [from.value, through.value];
  renderTeamStats();
});

// Read-only Owner Operations preview. Hosted access will be checked on the server.
const ownerPeriod = byId('owner-period');
const ownerRange = byId('owner-custom-range');
let customOwnerRange = [];
let ownerGrowthMetric = 'registrations';

function sampleOwnerActivity(now) {
  const date = (daysAgo) => localDateTime(shiftDays(now, -daysAgo)).slice(0, 10);
  const users = Array.from({ length: 36 }, (_, index) => ({
    id: 'sample-user-' + index,
    registered: date(index * 3 + 2),
    lastSignIn: date(index),
  }));
  const teams = Array.from({ length: 9 }, (_, index) => ({ created: date(index * 10 + 3) }));
  const chats = Array.from({ length: 128 }, (_, index) => {
    const occurred = date(Math.floor(index * .7));
    const eligible = users.filter((user) => user.registered <= occurred);
    return {
      id: 'sample-owner-chat-' + index,
      author: eligible[index % eligible.length].id,
      date: occurred,
      professions: index % 13 === 0 ? 2 : 0,
    };
  });
  const findings = [
    [0, 'Team has no administrator', 'Oak Street Outreach'],
    [2, 'Team has no members', 'Harbor Outreach'],
    [5, 'Possible duplicate accounts', 'Two accounts need review'],
    [12, 'Team has one member after 30 days', 'Riverside Outreach'],
  ].map(([daysAgo, title, detail]) => ({ date: date(daysAgo), title, detail }));
  return { users, teams, chats: [...chats, chats[0]], findings };
}

function ownerDateBounds(now) {
  const period = ownerPeriod.value;
  if (period === 'all') return [];
  if (period === 'custom') return customOwnerRange;
  const start = period === 'year' ? new Date(now.getFullYear(), 0, 1) : shiftDays(now, 1 - Number(period));
  return [localDateTime(start).slice(0, 10), localDateTime(now).slice(0, 10)];
}

function chatReviewReasons(chat) {
  const countThreshold = 10;
  return [
    [Number(chat.hearers), 'heard the gospel'],
    [Number(chat.professions), 'professed faith'],
  ].filter(([count]) => Number.isFinite(count) && count > countThreshold)
    .map(([count, label]) => count.toLocaleString() + ' ' + label);
}

function rapidlyLoggedChats(chats) {
  const recentWindow = 5 * 60 * 1000;
  const bySubmitter = new Map();
  for (const chat of chats) {
    if (!chat.id || !chat.submittedById || chat.sample || chat.origin === 'imported') continue;
    const time = Date.parse(chat.loggedAt);
    if (!Number.isFinite(time)) continue;
    const entries = bySubmitter.get(chat.submittedById) ?? new Map();
    entries.set(chat.id, { id: chat.id, time });
    bySubmitter.set(chat.submittedById, entries);
  }
  const flagged = new Set();
  for (const entries of bySubmitter.values()) {
    const sorted = [...entries.values()].sort((first, second) => first.time - second.time);
    for (let index = 2; index < sorted.length; index += 1) {
      if (sorted[index].time - sorted[index - 2].time >= recentWindow) continue;
      for (const entry of sorted.slice(index - 2, index + 1)) flagged.add(entry.id);
    }
  }
  return flagged;
}

function renderOwnerChatReview(inRange) {
  if (!previewIsAppOwner) return;
  const rows = [];
  const rapid = rapidlyLoggedChats(state.chats);
  for (const chat of state.chats) {
    if (chat.sample || !chat.occurredAt) continue;
    const reasons = inRange(chat.occurredAt.slice(0, 10)) ? chatReviewReasons(chat) : [];
    const rapidlyLogged = rapid.has(chat.id) && inRange(localDateTime(new Date(chat.loggedAt)).slice(0, 10));
    if (rapidlyLogged) reasons.push('3 or more chats logged in under 5 minutes');
    if (!reasons.length) continue;
    const author = chatAccountProfile(chat.submittedById);
    const detail = element('details');
    detail.append(element('summary', reasons.join(' · ')));
    const context = [chat.person || 'Conversation', author && 'Logged by ' + accountDisplayName(author),
      chat.locality?.name, chat.location].filter(Boolean);
    detail.append(element('p', context.join(' · ')));
    if (chat.notes) detail.append(element('blockquote', chat.notes));
    const row = element('li');
    const date = rapidlyLogged ? chat.loggedAt : chat.occurredAt;
    row.append(element('strong', (rapidlyLogged ? 'Logged ' : '') + formatDateTime(date)), detail);
    rows.push({ row, time: Date.parse(date) });
  }
  rows.sort((first, second) => second.time - first.time);
  byId('owner-chat-review-list').replaceChildren(...rows.map(({ row }) => row));
  byId('owner-chat-review-empty').hidden = rows.length > 0;
}

function renderOwnerOverview() {
  if (!previewIsAppOwner) return;
  const now = new Date();
  renderOwnerAnnouncements(now.getTime());
  renderHomeAnnouncements(now.getTime());
  const [from, through] = ownerDateBounds(now);
  const inRange = (date) => !from || (date >= from && date <= through);
  renderOwnerChatReview(inRange);
  const { users, teams, chats, findings } = sampleOwnerActivity(now);
  const registrations = users.filter((user) => inRange(user.registered));
  const teamsCreated = teams.filter((team) => inRange(team.created));
  const conversations = [...new Map(chats.filter((chat) => inRange(chat.date)).map((chat) => [chat.id, chat])).values()];
  const activeUsers = new Set(users.filter((user) => inRange(user.lastSignIn)).map((user) => user.id));
  for (const chat of conversations) activeUsers.add(chat.author);
  const totals = [
    ['Registered users', registrations.length],
    ['Active users', activeUsers.size],
    ['Teams created', teamsCreated.length],
    ['Conversations', conversations.length],
    ['Professions of faith', conversations.reduce((sum, chat) => sum + chat.professions, 0)],
  ];
  byId('owner-totals').replaceChildren(...totals.map(([label, value]) => {
    const card = document.createElement('div');
    card.append(element('dt', label), element('dd', value.toLocaleString()));
    return card;
  }));

  const growth = new Map();
  const dates = {
    registrations: registrations.map((user) => user.registered),
    teams: teamsCreated.map((team) => team.created),
    chats: conversations.map((chat) => chat.date),
  };
  for (const date of dates[ownerGrowthMetric]) {
    const month = date.slice(0, 7);
    growth.set(month, (growth.get(month) ?? 0) + 1);
  }
  const peak = Math.max(1, ...growth.values());
  const growthRows = [...growth].sort(([first], [second]) => first.localeCompare(second)).map(([month, count]) => {
    const row = element('li', '', 'stats-ranked-day owner-growth-row');
    const track = element('span', '', 'stats-day-track');
    track.setAttribute('aria-hidden', 'true');
    const bar = element('span', '', 'stats-trend-chats');
    bar.style.inlineSize = (100 * count / peak) + '%';
    track.append(bar);
    row.append(element('span', monthFormatter.format(new Date(month + '-01T12:00'))), track,
      element('strong', count.toLocaleString()));
    return row;
  });
  byId('owner-growth').replaceChildren(...(growthRows.length ? growthRows : [element('li', 'No activity in this date range.', 'empty')]));
  const auditRows = findings.filter((finding) => inRange(finding.date)).map(({ date, title, detail }) => {
    const row = document.createElement('li');
    row.append(element('strong', title), element('small', detail + ' · ' + dateFormatter.format(new Date(date + 'T12:00'))));
    return row;
  });
  byId('owner-audit-findings').replaceChildren(...(auditRows.length ? auditRows : [element('li', 'No findings in this date range.', 'empty')]));
}

for (const [key, label] of [['registrations', 'Registrations'], ['teams', 'Teams created'], ['chats', 'Conversations']]) {
  const group = byId('owner-growth-metrics');
  const button = element('button', label);
  button.type = 'button';
  button.setAttribute('aria-pressed', String(key === ownerGrowthMetric));
  button.addEventListener('click', () => {
    group.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
    button.setAttribute('aria-pressed', 'true');
    ownerGrowthMetric = key;
    renderOwnerOverview();
  });
  group.append(button);
}
ownerPeriod.addEventListener('change', () => {
  ownerRange.hidden = ownerPeriod.value !== 'custom';
  renderOwnerOverview();
});
ownerRange.addEventListener('input', () => ownerRange.elements.through.setCustomValidity(''));
ownerRange.addEventListener('submit', (event) => {
  event.preventDefault();
  const { from, through } = ownerRange.elements;
  if (from.value > through.value) {
    through.setCustomValidity('Choose an end date on or after the start date.');
    through.reportValidity();
    return;
  }
  customOwnerRange = [from.value, through.value];
  renderOwnerOverview();
});

// Dashboard and history share the same conversation row.
function element(tag, text, className) {
  const item = document.createElement(tag);
  item.textContent = text;
  if (className) item.className = className;
  return item;
}

function memberProfileLink(name, className) {
  const link = element('a', name, className);
  link.href = '#profile?name=' + encodeURIComponent(name);
  link.addEventListener('click', (event) => {
    if (byId('home').hidden || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const container = link.closest('#today-activity, #yesterday-activity, #achievement-feed');
    if (!container) return;
    const dashboardView = {
      scrollTop: window.scrollY,
      extraChats: extraDashboardChats,
      achievementCount: visibleAchievements,
      focusContainer: container.id,
      focusLink: [...container.querySelectorAll('a')].indexOf(link),
    };
    event.preventDefault();
    history.replaceState({ ...history.state, dashboardView }, '');
    history.pushState({ dashboardProfile: true }, '', link.hash);
    route();
  });
  return link;
}

function restoreDashboardView(view) {
  byId(view.focusContainer)?.querySelectorAll('a')[view.focusLink]?.focus({ preventScroll: true });
  requestAnimationFrame(() => {
    if (!byId('home').hidden) window.scrollTo(0, view.scrollTop);
  });
}

byId('back-from-profile').addEventListener('click', (event) => {
  if (!history.state?.dashboardProfile || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  history.back();
});

function setupProfileChats(section, readChats) {
  const summary = section.querySelector('summary');
  section.replaceChildren(summary, byId('profile-chat-controls').content.cloneNode(true));
  const list = section.querySelector('.profile-chat-list');
  const filter = section.querySelector('select');
  const custom = section.querySelector('form');
  const more = section.querySelector('.profile-chat-more');
  const pageSize = 6;
  let limit = pageSize;
  let customRange = [];
  function render() {
    if (!section.open || section.hidden) return;
    const [from, through] = chatDateBounds(filter.value, customRange);
    const chats = readChats().filter((chat) => {
      const day = chat.occurredAt.slice(0, 10);
      return !from || (day >= from && day <= through);
    }).sort((first, second) => second.occurredAt.localeCompare(first.occurredAt));
    const grouped = new Map();
    for (const chat of chats.slice(0, limit)) {
      const day = chat.occurredAt.slice(0, 10);
      if (!grouped.has(day)) grouped.set(day, []);
      grouped.get(day).push(chat);
    }
    list.replaceChildren(...[...grouped].flatMap(([day, entries]) => [
      element('h3', dateFormatter.format(new Date(day + 'T12:00')), 'history-date'),
      ...entries.map((chat) => conversationRow(chat)),
    ]));
    if (!chats.length) list.append(element('p', from ? 'No chats in this date range.' : 'No chats logged yet.', 'empty'));
    more.hidden = chats.length <= limit;
  }
  section.ontoggle = () => {
    if (!section.open) limit = pageSize;
    render();
  };
  filter.addEventListener('change', () => {
    custom.hidden = filter.value !== 'custom';
    limit = pageSize;
    render();
  });
  custom.addEventListener('input', () => custom.elements.through.setCustomValidity(''));
  custom.addEventListener('submit', (event) => {
    event.preventDefault();
    const { from, through } = custom.elements;
    if (from.value > through.value) {
      through.setCustomValidity('Choose an end date on or after the start date.');
      through.reportValidity();
      return;
    }
    customRange = [from.value, through.value];
    limit = pageSize;
    render();
  });
  more.addEventListener('click', () => {
    limit += pageSize;
    render();
    if (more.hidden) filter.focus({ preventScroll: true });
  });
  render();
}

const statsChatDirectory = byId('stats-chat-directory');
const statsMemberSearch = byId('stats-member-search');
const statsMemberTeam = byId('stats-member-team');
const statsDirectoryType = byId('stats-directory-type');

const statsChatSearch = byId('stats-chat-search');
const statsChatWitness = byId('stats-chat-witness');
const statsChatProgress = byId('stats-chat-progress');
const statsChatSort = byId('stats-chat-sort');
const statsChatMore = byId('stats-chat-more');
const statsChatPageSize = 10;
let statsChatLimit = statsChatPageSize;
const showTrackingAppPreview = ['127.0.0.1', 'localhost'].includes(location.hostname)
  && new URLSearchParams(location.search).get('tracking-preview') === '1';
let trackingAppPreviewChats = showTrackingAppPreview ? [] : undefined;
const stagingFeedTeam = byId('staging-chat-feed-team');
const refreshStagingFeed = byId('refresh-staging-chat-feed');
let stagingFeedChats = [];
let hostedTrackingClient;
let hostedHistoryRequest;
let hostedHistoryChats = [];
let hostedChatReactions = new Map();
const pendingHostedChatReactions = new Set();
let hostedFeedTeams = [];
let hostedChatAccountId;
let hostedAccountProfile;
let hostedTeamManagementAvailable = false;
let hostedTeamMutationPending = false;
let hostedChatUsers = new Map();
let hostedEventsRequest;
let hostedEventRecords = [];
let hostedEventActivity = new Map();
let hostedEventTeams = [];
const hostedRsvpValues = { Going: 'going', Maybe: 'maybe', 'Not Going': 'not_going' };
let hostedRsvpQueue;
let hostedRsvpSyncRunning = false;
let hostedRsvpRetryTimer;
let hostedRsvpRevision = 0;
const stagingChatEditor = byId('staging-chat-editor');
const stagingChatEditForm = byId('staging-chat-edit-form');
let stagingChatBeingEdited;

if (stagingChatSave) {
  byId('staging-chat-feed-link').hidden = false;
  byId('staging-chat-feed-controls').hidden = false;
  stagingFeedTeam.addEventListener('change', () => {
    statsChatLimit = statsChatPageSize;
    renderStatsChatResults();
  });
  refreshStagingFeed.addEventListener('click', loadStagingChatFeed);
  stagingChatEditForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!stagingChatBeingEdited || !validateFormFields(stagingChatEditForm)) return;
    const status = byId('staging-chat-edit-status');
    const { sourceId: id, stagingVersion: version } = stagingChatBeingEdited;
    const payload = Object.fromEntries(new FormData(stagingChatEditForm));
    event.submitter.disabled = true;
    try {
      const response = await fetch('./staging-chat-edit', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...payload, id, version }), signal: AbortSignal.timeout(10_000),
      });
      if (response.status === 409) {
        status.textContent = 'This chat changed. Cancel and refresh the feed before trying again.';
        return;
      }
      if (response.status === 401 || response.status === 403) {
        status.textContent = 'Your staging account cannot edit this chat.';
        return;
      }
      if (!response.ok || (await response.json()).chat_id !== id) throw new Error('Staging edit failed.');
      stagingChatEditor.close();
      await loadStagingChatFeed();
      showAccountToast('Chat details saved', chatSaveToastDuration);
    } catch {
      status.textContent = 'Chat details could not be saved. Try again.';
    } finally {
      event.submitter.disabled = false;
    }
  });
}

function openStagingChatEditor(chat) {
  stagingChatBeingEdited = chat;
  clearFormFieldErrors(stagingChatEditForm);
  for (const name of ['person', 'location', 'church', 'notes']) {
    stagingChatEditForm.elements[name].value = chat[name];
  }
  byId('staging-chat-edit-status').textContent = '';
  stagingChatEditor.showModal();
  byId('staging-chat-editor-title').focus();
}

async function loadStagingChatFeed() {
  if (!stagingChatSave || refreshStagingFeed.disabled) return;
  const status = byId('tracking-app-preview-status');
  status.hidden = false;
  status.textContent = 'Loading staging chats…';
  refreshStagingFeed.disabled = true;
  try {
    const response = await fetch('./staging-chat-feed', {
      method: 'POST', body: '{}', headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) {
      stagingFeedChats = [];
      stagingFeedTeam.replaceChildren();
      renderStatsChatResults();
      status.textContent = response.status === 401 || response.status === 403
        ? 'Sign in from Home to load staging chats.' : 'Staging chats could not be loaded.';
      return;
    }
    const data = await response.json();
    const { mapTrackingAppFeed } = await import('./tracking-app-chats.mjs');
    stagingFeedChats = mapTrackingAppFeed(data, defaultGoWitnessTeam.id);
    const selected = stagingFeedTeam.value;
    stagingFeedTeam.replaceChildren(
      new Option(defaultGoWitnessTeam.name, defaultGoWitnessTeam.id),
      ...data.teams.filter(({ id }) => id !== defaultGoWitnessTeam.id).map(({ id, name }) => new Option(name, id)),
    );
    if ([...stagingFeedTeam.options].some(({ value }) => value === selected)) stagingFeedTeam.value = selected;
    status.textContent = 'Fictional chats from tracking-app-dev';
    renderStatsChatResults();
  } catch {
    stagingFeedChats = [];
    stagingFeedTeam.replaceChildren();
    renderStatsChatResults();
    status.textContent = 'Staging chats could not be loaded.';
  } finally {
    refreshStagingFeed.disabled = false;
  }
}

function browsableStatsChats() {
  if (hostedTrackingHistory) return hostedHistoryChats.filter((chat) => chat.teamIds.includes(stagingFeedTeam.value));
  if (stagingChatSave) return stagingFeedChats.filter((chat) => chat.teamIds.includes(stagingFeedTeam.value));
  if (trackingAppPreviewChats) return trackingAppPreviewChats;
  const teamId = statsTeam.value;
  const [from, through] = statsDateBounds(new Date());
  const today = localDateTime().slice(0, 10);
  const samples = [...groupSampleChats()].flatMap(([day, chats]) => day <= today ? chats : []);
  const saved = selectChatRecords(state.chats);
  return [...saved, ...samples].filter((chat) => {
    const day = chat.occurredAt.slice(0, 10);
    const inTeam = !teamId || chatTeamIds(chat).includes(teamId);
    return inTeam && (!from || (day >= from && day <= through));
  });
}

function statsChatWitnesses(chat) {
  if (chat.witnessLabels) {
    const witnesses = new Map(chat.witnessLabels.map((witness) => [witness.id, witness]));
    if (chat.submittedById) witnesses.set(chat.submittedById, { displayName: chat.submitterLabel || 'Witness' });
    return witnesses;
  }
  const witnesses = new Map();
  for (const name of partnerNames(chat.partners)) {
    witnesses.set(chatPartnerAccountId(name, state.accountId) ?? name, partnerProfile(name));
  }
  const submitter = chat.submittedById ?? state.accountId;
  for (const id of [submitter, ...(chat.partnerAccountIds ?? [])]) {
    const profile = chatAccountProfile(id);
    if (profile) witnesses.set(id, profile);
  }
  for (const guest of chat.guestWitnesses ?? []) {
    witnesses.set('guest:' + guest.id, { displayName: guest.name });
  }
  return witnesses;
}

function renderStatsChatResults() {
  const query = statsChatSearch.value.trim().toLocaleLowerCase().split(/\s+/);
  const scoped = browsableStatsChats().map((chat) => ({ chat, witnesses: statsChatWitnesses(chat) }));
  const selectedWitness = statsChatWitness.value;
  const witnessOptions = new Map(scoped.flatMap(({ witnesses }) => [...witnesses]));
  statsChatWitness.replaceChildren(new Option('All witnesses', ''), ...[...witnessOptions]
    .sort(([, first], [, second]) => first.displayName.localeCompare(second.displayName))
    .map(([id, profile]) => new Option(profile.displayName + (id.startsWith('guest:') ? ' (guest)' : ''), id)));
  statsChatWitness.value = witnessOptions.has(selectedWitness) ? selectedWitness : '';
  const outcome = statsChatProgress.value;
  const direction = statsChatSort.value === 'oldest' ? 1 : -1;
  const matches = scoped.filter(({ chat, witnesses }) => {
    if (statsChatWitness.value && !witnesses.has(statsChatWitness.value)) return false;
    if (outcome !== '' && chat.outcome !== Number(outcome)) return false;
    const keywords = [...witnesses.values()].flatMap(({ displayName, firstName, lastName, username }) =>
      [displayName, firstName, lastName, username && '@' + username]);
    const searchable = [chat.person, chat.notes, chat.location, ...keywords].filter(Boolean).join(' ').toLocaleLowerCase();
    return query.every((word) => searchable.includes(word));
  }).sort((first, second) => direction * first.chat.occurredAt.localeCompare(second.chat.occurredAt));
  const days = new Map();
  for (const { chat } of matches.slice(0, statsChatLimit)) {
    const day = chat.occurredAt.slice(0, 10);
    if (!days.has(day)) days.set(day, []);
    days.get(day).push(chat);
  }
  byId('stats-chat-results').replaceChildren(...[...days].flatMap(([day, chats]) => historyDay(day, chats)));
  byId('stats-chat-count').textContent = matches.length ? chatCountLabel(matches.length) : 'No chats match.';
  statsChatMore.hidden = matches.length <= statsChatLimit;
}

statsChatProgress.replaceChildren(new Option('All progress', ''), ...outcomes.map(([, label], index) => new Option(label, index)));
for (const control of [statsChatSearch, statsChatWitness, statsChatProgress, statsChatSort]) {
  control.addEventListener(control === statsChatSearch ? 'input' : 'change', () => {
    statsChatLimit = statsChatPageSize;
    renderStatsChatResults();
  });
}
statsChatMore.addEventListener('click', () => {
  statsChatLimit += statsChatPageSize;
  renderStatsChatResults();
  if (statsChatMore.hidden) statsChatSearch.focus({ preventScroll: true });
});

function renderStatsMemberDirectory() {
  const type = statsDirectoryType.value;
  statsMemberTeam.disabled = type === 'guests';
  const teamId = statsMemberTeam.value;
  const team = accountTeamMemberships().find(({ id }) => id === teamId);
  const query = statsMemberSearch.value.trim().replace(/^@/, '').toLocaleLowerCase();
  const members = type === 'guests' ? [] : sampleGroup.map((name) => ({ name, ...partnerProfile(name) }))
    .filter((member) => {
      if (!team || team.id === defaultGoWitnessTeam.id || member.name === sampleGroup[0]) return true;
      return (team.teammates ?? []).some(({ name }) => name === member.name || name === member.displayName);
    })
    .filter((member) => [member.name, member.displayName, member.username,
      [member.firstName, member.lastName].filter(Boolean).join(' ')]
      .some((value) => value?.toLocaleLowerCase().includes(query)))
    .sort((first, second) => first.displayName.localeCompare(second.displayName));
  const guests = type !== 'members' && (type === 'guests' || !team || team.id === defaultGoWitnessTeam.id)
    ? [...guestWitnessesForAccount(state.chats, state.accountId).values()]
      .filter((guest) => guest.name.toLocaleLowerCase().includes(query))
      .sort((first, second) => first.name.localeCompare(second.name))
    : [];
  const directoryLink = (name, tags, detail) => {
    const row = document.createElement('li');
    const link = element('a', name);
    const route = new URLSearchParams({ ...tags, chats: 'open', from: 'stats-member-directory' });
    link.href = '#profile?' + route;
    if (detail) link.append(element('small', detail));
    row.append(link);
    return row;
  };
  byId('stats-member-list').replaceChildren(
    ...members.map((member) => directoryLink(member.displayName, { name: member.name }, member.username && '@' + member.username)),
    ...guests.map((guest) => directoryLink(guest.name, { guest: guest.id }, 'Guest witness')),
  );
  const empty = byId('stats-member-empty');
  empty.textContent = type === 'guests' ? 'No guest witnesses match.' : type === 'members' ? 'No members match.' : 'No members or guests match.';
  empty.hidden = Boolean(members.length || guests.length);
}

function openStatsChatDirectory() {
  statsChatSearch.value = '';
  statsChatWitness.value = '';
  statsChatProgress.value = '';
  statsChatSort.value = 'newest';
  statsChatLimit = statsChatPageSize;
  byId('stats-chat-filters').open = false;
  renderStatsChatResults();
  if (stagingChatSave) void loadStagingChatFeed();
  if (hostedTrackingHistory) void loadHostedChatHistory();
}

function renderHostedAccount() {
  const signedIn = hostedTrackingClient?.signedIn() ?? false;
  byId('hosted-stage-sign-in').hidden = signedIn;
  byId('hosted-stage-sign-out').hidden = !signedIn;
  byId('hosted-stage-sign-in-link').hidden = signedIn;
}

function clearHostedHistory() {
  hostedHistoryRequest?.abort();
  hostedHistoryRequest = undefined;
  hostedHistoryChats = [];
  hostedChatReactions.clear();
  hostedFeedTeams = [];
  hostedChatUsers.clear();
  hostedChatAccountId = undefined;
  hostedAccountProfile = undefined;
  renderDashboardGreeting();
  hostedTeamManagementAvailable = false;
  hostedFeedbackRequest?.abort();
  hostedFeedback = [];
  hostedFeedbackAdmin = false;
  if (accountFeedback.open) renderFeedbackInbox();
  hostedBannerRequest?.abort();
  hostedDashboardBanners = [];
  hostedBannerTeams = [];
  hostedBannerAdmin = false;
  renderHomeAnnouncements(Date.now());
  renderOwnerAnnouncements(Date.now());
  if (!byId('account').hidden) renderAccount();
  teamPhotoRequest?.abort();
  storedTeamPhotos = [];
  if (!byId('team-photos').hidden) renderTeamPhotos();
  stagingFeedTeam.replaceChildren();
  byId('stats-chat-search').value = '';
  const status = byId('tracking-app-preview-status');
  status.hidden = false;
  status.textContent = 'Sign in from Account to view staging chats.';
  refreshStagingFeed.disabled = false;
  renderHostedChatViews();
  clearHostedEvents();
}

function clearHostedEvents() {
  hostedEventsRequest?.abort();
  hostedEventsRequest = undefined;
  hostedEventRecords = [];
  hostedEventActivity.clear();
  clearTimeout(hostedRsvpRetryTimer);
  hostedEventTeams = [];
  byId('open-event-form').disabled = true;
  byId('event-list').replaceChildren();
  byId('hosted-events-sign-in').hidden = false;
  byId('event-calendar').hidden = true;
  byId('event-status').textContent = 'Sign in from Account to view staging events.';
}

async function loadHostedEvents(linkedId) {
  if (!hostedTrackingClient?.signedIn()) {
    clearHostedEvents();
    renderHostedAccount();
    return;
  }
  hostedEventsRequest?.abort();
  const request = new AbortController();
  hostedEventsRequest = request;
  const rsvpRevision = hostedRsvpRevision;
  const status = byId('event-status');
  byId('hosted-events-sign-in').hidden = true;
  status.textContent = 'Loading staging events…';
  try {
    const { teams, events, activity } = await hostedTrackingClient.loadEvents(
      AbortSignal.any([request.signal, AbortSignal.timeout(15_000)]));
    if (hostedEventsRequest !== request) return;
    if (rsvpRevision !== hostedRsvpRevision) return loadHostedEvents(linkedId);
    hostedEventTeams = teams;
    hostedEventActivity = new Map(activity.map((row) => [row.event_id, {
      chats: Number(row.chats), hearers: Number(row.hearers), professions: Number(row.professions),
    }]));
    const createButton = byId('open-event-form');
    createButton.disabled = !teams.length;
    createButton.title = teams.length ? 'Create event' : 'A team leader can create events';
    hostedEventRecords = events.filter((event) => Number.isFinite(Date.parse(event.event_datetime))
      && !/^cancel(?:ed|led)$/i.test(event.status?.trim() ?? ''))
      .map((event) => ({
        ...event,
        start: event.event_datetime,
        endDate: event.end_date,
        eventTimeZone: event.event_timezone,
        confirmed: /^confirmed$/i.test(event.status?.trim() ?? ''),
        teamIds: event.team_ids,
        yourRsvp: Object.keys(hostedRsvpValues).find((choice) =>
          event.rsvps.some(({ mine, response }) => mine && response === hostedRsvpValues[choice])),
        responses: Object.fromEntries(Object.entries(hostedRsvpValues).map(([choice, value]) => [
          choice, event.rsvps.filter(({ response, mine }) => !mine && response === value)
            .map(({ name }) => name || 'Member'),
        ])),
      }));
    const linked = linkedId && hostedEventRecords.find(({ id }) => id === linkedId);
    if (linked) {
      eventsView = 'calendar';
      eventCalendarDate = eventStartDay(linked);
      eventCalendarMonth = firstDayOfMonth(new Date(eventCalendarDate + 'T12:00'));
    }
    renderEvents();
    if ((!byId('chat').hidden || chatEditDialog.open) && activeChatDraft()) {
      const draft = activeChatDraft();
      if (!editedChat && !draft.manualEventSelection) {
        applyChatEventDefault(draft);
        fields.location.value = draft.location;
      }
      renderChatEventChoice(draft);
    }
    status.textContent = hostedRsvpQueue?.next(hostedChatAccountId) ? 'Your latest RSVP is waiting to sync.' : '';
  } catch (error) {
    if (hostedEventsRequest !== request) return;
    status.textContent = error.status === 403 ? 'This staging account does not have permission to load events.'
      : 'Staging events could not be loaded. Reload to try again.';
  } finally {
    if (hostedEventsRequest === request) hostedEventsRequest = undefined;
  }
}

function renderHostedChatViews() {
  renderStatsChatResults();
  if (!byId('home').hidden) renderHome();
  if (!byId('stats').hidden) renderTeamStats();
  if (!byId('log').hidden) {
    renderHome();
    renderFullLog();
  }
}

async function loadHostedChatHistory() {
  if (!hostedTrackingClient) return false;
  if (!hostedTrackingClient.signedIn()) {
    clearHostedHistory();
    renderHostedAccount();
    return;
  }
  hostedHistoryRequest?.abort();
  const request = new AbortController();
  hostedHistoryRequest = request;
  const status = byId('tracking-app-preview-status');
  status.hidden = false;
  status.textContent = 'Loading staging chat history…';
  refreshStagingFeed.disabled = true;
  try {
    const [{ mapTrackingAppChats }, { chats, users, teams, reactions }] = await Promise.all([
      import('./tracking-app-chats.mjs'),
      hostedTrackingClient.loadHistory(AbortSignal.any([request.signal, AbortSignal.timeout(15_000)])),
    ]);
    if (hostedHistoryRequest !== request) return;
    hostedChatReactions = new Map();
    for (const reaction of reactions) {
      if (!hostedChatReactions.has(reaction.chat_id)) hostedChatReactions.set(reaction.chat_id, []);
      hostedChatReactions.get(reaction.chat_id).push(reaction);
    }
    hostedChatUsers = new Map(users.map(({ auth_user_id, full_name }) => [auth_user_id, full_name]));
    const details = new Map(chats.map(({ id, editDetails, eventId, photo }) => [id, { ...editDetails, eventId, photo }]));
    hostedHistoryChats = mapTrackingAppChats(chats, users, defaultGoWitnessTeam.id).map((chat) => {
      const metadata = details.get(chat.sourceId);
      return { ...chat, hostedVersion: metadata?.version, eventId: metadata?.eventId, photo: metadata?.photo, teamIds: [...new Set([...chat.teamIds, ...(metadata?.team_ids ?? [])])] };
    });
    const selected = stagingFeedTeam.value;
    hostedFeedTeams = [defaultGoWitnessTeam, ...teams.filter(({ id }) => id !== defaultGoWitnessTeam.id)];
    stagingFeedTeam.replaceChildren(...hostedFeedTeams.map(({ id, name }) => new Option(name, id)));
    if ([...stagingFeedTeam.options].some(({ value }) => value === selected)) stagingFeedTeam.value = selected;
    status.textContent = hostedHistoryChats.length
      ? 'Chat history from tracking-app-dev' : 'No staging chats are available to this account.';
    renderHostedChatViews();
    return true;
  } catch {
    if (hostedHistoryRequest !== request) return;
    status.textContent = 'Staging chat history could not be loaded.';
  } finally {
    if (hostedHistoryRequest === request) {
      hostedHistoryRequest = undefined;
      refreshStagingFeed.disabled = false;
    }
  }
}

async function loadHostedAccountProfile() {
  try {
    const profile = await hostedTrackingClient.chatProfile();
    if (!hostedTrackingClient.signedIn()) return;
    const memberships = profile?.id
      ? await hostedTrackingClient.myTeams().catch((error) => {
        if (error.status !== 404) throw error;
      }) : undefined;
    const teams = Array.isArray(memberships) ? await Promise.all(memberships.map(async (team) => {
      const roster = await hostedTrackingClient.teamRoster(team.id);
      return { ...team, teammates: roster.members, code: roster.code };
    })) : undefined;
    const roster = !teams && profile?.id
      ? await hostedTrackingClient.teamRoster(profile.team?.id ?? null).catch(() => undefined) : undefined;
    if (!hostedTrackingClient.signedIn()) return;
    hostedTeamManagementAvailable = Boolean(teams || roster);
    hostedAccountProfile = teams ? { ...profile, teams }
      : profile?.team && roster
        ? { ...profile, team: { ...profile.team, teammates: roster.members, code: roster.code } }
        : profile;
    hostedChatAccountId = profile?.id;
    renderDashboardGreeting();
    if (!byId('account').hidden) renderAccount();
  } catch (error) {
    if (!error.needsSignIn) {
      byId('hosted-stage-account-status').textContent = 'Could not load your staging profile. Refresh to try again.';
    }
  }
}

async function initializeHostedTrackingHistory() {
  byId('hosted-stage-account').hidden = false;
  const createEvent = byId('open-event-form');
  createEvent.disabled = true;
  createEvent.title = 'Sign in as a team leader to create events';
  byId('staging-chat-feed-controls').hidden = false;
  renderHostedAccount();
  const signIn = byId('hosted-stage-sign-in');
  const signOut = byId('hosted-stage-sign-out');
  const status = byId('hosted-stage-account-status');
  const { createHostedTrackingApp, createHostedRsvpQueue } = await import('./tracking-app-hosted.mjs');
  hostedRsvpQueue = createHostedRsvpQueue(localStorage);
  hostedTrackingClient = createHostedTrackingApp(window.goWitnessStagingPublicKey, sessionStorage, () => {
    clearHostedHistory();
    renderHostedAccount();
    status.textContent = 'Your staging session ended. Sign in again to continue.';
  });
  if (hostedTrackingClient.signedIn()) {
    hostedChatAccountId = hostedTrackingClient.profileId();
    if (navigator.onLine) await loadHostedAccountProfile();
    void syncHostedRsvps();
    void retryChatSync();
    if (byId('stats-chat-directory').hidden) void loadHostedChatHistory();
    void loadHostedDashboardBanners();
  }
  renderHostedAccount();
  renderChatSync();
  signIn.addEventListener('submit', async (event) => {
    event.preventDefault();
    event.submitter.disabled = true;
    const { email, password } = signIn.elements;
    status.textContent = 'Signing in…';
    try {
      await hostedTrackingClient.signIn(email.value.trim(), password.value);
      await loadHostedAccountProfile();
      void loadHostedDashboardBanners();
      void syncHostedRsvps();
      void retryChatSync();
      status.textContent = 'Signed in to staging.';
      renderHostedAccount();
      const returnTo = new URLSearchParams(location.hash.split('?')[1]).get('return');
      navigate(returnTo === 'events' ? 'events' : 'stats-chat-directory');
    } catch {
      status.textContent = 'Could not sign in. Check your tracking-app-dev account and password.';
    } finally {
      password.value = '';
      event.submitter.disabled = false;
    }
  });
  signOut.addEventListener('click', async () => {
    clearHostedHistory();
    const finishingSignOut = hostedTrackingClient.signOut();
    renderHostedAccount();
    signIn.elements.email.focus();
    try {
      await finishingSignOut;
      status.textContent = 'Signed out of staging.';
    } catch {
      status.textContent = 'Signed out on this device. Supabase could not confirm the session closed.';
    }
  });
  stagingFeedTeam.addEventListener('change', () => {
    statsChatLimit = statsChatPageSize;
    renderStatsChatResults();
  });
  refreshStagingFeed.addEventListener('click', loadHostedChatHistory);
  if (!byId('stats-chat-directory').hidden) void loadHostedChatHistory();
  if (!byId('events').hidden) void loadHostedEvents();
  if (!byId('team-photos').hidden) void openTeamPhotos();
  if (accountFeedback.open) void loadHostedFeedback();
}

function openStatsMemberDirectory() {
  statsMemberSearch.value = '';
  statsDirectoryType.value = 'all';
  statsMemberTeam.replaceChildren(new Option('All GoWitness users', ''), ...accountTeamMemberships()
    .map((team) => new Option(team.name, team.id)));
  renderStatsMemberDirectory();
}
statsMemberSearch.addEventListener('input', renderStatsMemberDirectory);
statsMemberTeam.addEventListener('change', renderStatsMemberDirectory);
statsDirectoryType.addEventListener('change', renderStatsMemberDirectory);

function renderGuestChats(guestId) {
  const guest = guestWitnessesForAccount(state.chats, state.accountId).get(guestId);
  byId('member-profile').querySelector('h1').textContent = guest?.name ?? 'Guest witness';
  byId('member-profile-username').textContent = '';
  byId('member-profile-meta').textContent = guest ? 'Guest witness' : 'Guest chats are unavailable.';
  byId('member-goals-section').hidden = true;
  const chats = byId('member-profile-chats');
  chats.hidden = !guest;
  chats.open = Boolean(guest);
  setupProfileChats(chats, () => selectChatRecords(state.chats, state.accountId)
    .filter((chat) => chat.guestWitnesses?.some(({ id }) => id === guestId)));
}

function renderMemberProfile(name, openChats = false) {
  const account = state.profile ?? {};
  const own = [sampleGroup[0], account.firstName, account.displayName].some((value) => value && value === name);
  const profile = own ? {
    displayName: accountDisplayName(account),
    username: previewUsername,
    city: account.city,
    goals: (state.goals ?? []).filter((goal) => !goal.finished || goal.finished.status === 'Completed').map((goal) => ({
      title: goalTypes.get(goal.type)[0],
      ...(goal.finished ?? personalGoalProgress(goal)),
      completed: goal.finished?.status === 'Completed',
    })),
  } : sampleProfiles.get(name);
  byId('member-profile').querySelector('h1').textContent = profile?.displayName ?? name ?? 'Profile';
  byId('member-profile-username').textContent = profile?.username ? '@' + profile.username.toLowerCase() : '';
  byId('member-profile-meta').textContent = profile
    ? [profile.city, !own && 'Sample profile'].filter(Boolean).join(' · ')
    : 'Profile details are not available in this preview.';
  byId('member-goals-section').hidden = !profile;
  const chats = byId('member-profile-chats');
  chats.open = Boolean(profile && openChats);
  chats.hidden = !profile;
  setupProfileChats(chats, () => {
    const accountId = own ? state.accountId : sampleAccountIds.get(name);
    if (!accountId) return [];
    const saved = selectChatRecords(state.chats, accountId);
    if (own) return saved;
    const today = localDateTime().slice(0, 10);
    const samples = [...groupSampleChats()].flatMap(([date, entries]) => date <= today
      ? entries.filter((chat) => partnerNames(chat.partners).includes(name)) : []);
    return [...saved, ...samples];
  });
  const goals = byId('member-goals');
  goals.replaceChildren();
  if (!profile?.goals.length) {
    goals.append(element('p', 'No goals yet.', 'empty'));
    return;
  }
  for (const goal of profile.goals) {
    const card = element('article', '', 'goal-row');
    const heading = element('div', '', 'account-team-header');
    heading.append(element('h3', goal.title));
    if (goal.completed) heading.append(element('span', 'Completed', 'event-badge goal-completed'));
    card.append(heading, goalProgressRow(goal.title, goal.value, goal.target, goal.unit ? ' ' + goal.unit : ''));
    goals.append(card);
  }
}

// Account settings and team memberships are local preview data.
const teamLimit = 5;
const defaultGoWitnessTeam = { id: 'gowitness-community', name: 'GoWitness Community' };
const defaultTeamSampleOwner = 'Taylor';
const defaultTeamSampleAdmins = new Set(['Alex', 'Jordan']);

function accountTeamMemberships() {
  if (hostedTrackingHistory) {
    const team = hostedAccountProfile?.team;
    if (!hostedChatAccountId) return [];
    if (hostedAccountProfile?.teams) return hostedAccountProfile.teams;
    return team ? [defaultGoWitnessTeam, { ...team, primary: true,
      hidden: state.hostedTeamVisibility?.[hostedChatAccountId]?.includes(team.id) }] : [defaultGoWitnessTeam];
  }
  return [defaultGoWitnessTeam, ...(state.teams ?? []).filter((team) => team.id !== defaultGoWitnessTeam.id)];
}
const showDesktopShareForTesting = true;
const sampleInviteRoster = sampleGroup.slice(1, 9).map((name, index) => ({
  id: sampleAccountIds.get(name),
  name: sampleProfiles.get(name)?.displayName ?? name,
  ...(index < 2 ? { adminSince: '2026-12-01T12:00:00' } : {}),
}));
const sampleInvitation = {
  id: 'riverside-team', name: 'Riverside Witnessing', code: 'RIVER1',
  ownerId: sampleInviteRoster[0].id, members: sampleInviteRoster.length, teammates: sampleInviteRoster,
};

function accountDisplayName(profile) {
  const customName = profile.displayName?.trim();
  if (customName && isValidDisplayName(customName)) return formatDisplayName(customName);
  const firstWord = (profile.firstName?.trim() || previewUsername).split(/\s+/, 1)[0];
  const fallback = firstWord.normalize('NFD').replace(/[^a-z0-9]/gi, '') || previewUsername;
  return formatDisplayName(fallback).slice(0, displayNameLimit);
}

function formatDisplayName(name) {
  return name.trim().replace(/\p{L}/u, (letter) => letter.toLocaleUpperCase());
}

function isValidDisplayName(name) {
  return /^[a-z0-9]*$/i.test(name) && name.length <= displayNameLimit;
}

function renderAccount() {
  const profile = hostedTrackingHistory ? hostedAccountProfile?.profile ?? {} : state.profile ?? {};
  const hostedName = hostedAccountProfile?.name;
  const first = profile.firstName || sampleGroup[0];
  const last = profile.lastName;
  byId('account-profile-title').textContent = hostedTrackingHistory ? hostedName || 'Profile' : [first, last].filter(Boolean).join(' ');
  byId('account-username').textContent = hostedTrackingHistory ? profile.username || '—' : previewUsername.toLowerCase();
  byId('account-display-name').textContent = hostedTrackingHistory ? profile.displayName || hostedName || '—' : accountDisplayName(profile);
  const birthday = formatBirthday(profile.birthMonth, profile.birthDay);
  byId('account-birthday').textContent = birthday;
  byId('account-birthday-row').hidden = !birthday;
  const joined = hostedTrackingHistory ? hostedAccountProfile?.created_at : state.accountCreatedAt;
  byId('account-member-since').textContent = joined ? dateFormatter.format(new Date(joined)) : '—';
  byId('edit-profile').disabled = hostedTrackingHistory && !hostedAccountProfile?.profile;
  const summary = byId('account-profile-summary');
  summary.textContent = [profile.city, profile.church].filter(Boolean).join(' · ');
  summary.hidden = !summary.textContent;
  setImagePreview(byId('account-photo'), profile.photo);
  byId('view-account-photo').hidden = !profile.photo;
  renderReminderPreferences();
  renderAccountTeams();
  setupProfileChats(byId('account-chats'), () => hostedTrackingHistory
    ? hostedChatAccountId ? selectChatRecords(hostedHistoryChats, hostedChatAccountId) : []
    : selectChatRecords(state.chats, state.accountId));
  renderPersonalGoals();
}

function applyAppearance() {
  document.documentElement.dataset.theme = state.darkMode ? 'dark' : 'light';
  const button = byId('cycle-appearance');
  const label = state.darkMode ? 'Switch to light mode' : 'Switch to dark mode';
  button.querySelector('use').setAttribute('href', state.darkMode ? '#sun-icon' : '#moon-icon');
  button.setAttribute('aria-label', label);
  button.title = label;
}
byId('cycle-appearance').addEventListener('click', () => {
  if (persist({ ...state, darkMode: !state.darkMode }, byId('account-status'))) applyAppearance();
});

const chatExportDialog = byId('chat-export');
const chatExportForm = byId('chat-export-form');
const chatExportDates = byId('chat-export-dates');
const chatExportStatus = byId('chat-export-status');
const exportFields = chatExportForm.elements;

function updateChatExportRange() {
  const custom = exportFields.range.value === 'custom';
  chatExportDates.hidden = !custom;
  exportFields.from.disabled = !custom;
  exportFields.through.disabled = !custom;
  setFormFieldError(exportFields.through, '');
  chatExportStatus.hidden = true;
}

// Stable column names allow a later importer to recognize GoWitness exports.
function selectChatRecords(chats, accountId) {
  const records = [];
  const seen = new Set();
  for (const chat of chats) {
    if (chat.sample) continue;
    if (accountId && !isChatParticipant(chat, accountId)) continue;
    if (chat.id && seen.has(chat.id)) continue;
    if (chat.id) seen.add(chat.id);
    records.push(chat);
  }
  return records;
}

function chatsToCsv(chats, accountId) {
  const columns = [
    ['submitted_by', (chat) => chatAccountProfile(chat.submittedById)?.displayName],
    ['submitted_by_username', (chat) => chatAccountProfile(chat.submittedById)?.username],
    ['submitted_by_user_id', (chat) => chat.submittedById],
    ['my_role', (chat) => accountId ? (chat.submittedById === accountId ? 'submitter' : 'witnessing_partner') : ''],
    ['conversation_id', (chat) => chat.id],
    ['source_conversation_id', (chat) => chat.sourceConversationId],
    ['occurred_at_local', (chat) => chat.occurredAt],
    ['logged_at', (chat) => chat.loggedAt],
    ['name', (chat) => chat.person],
    ['progress', (chat) => chat.outcome],
    ['duration', (chat) => chat.duration],
    ['location', (chat) => chat.location],
    ['gospel_hearers', (chat) => chat.hearers],
    ['professions_of_faith', (chat) => chat.professions],
    ['witnessing_partners', (chat) => JSON.stringify(partnerNames(chat.partners)
      .filter((name) => chatPartnerAccountId(name, state.accountId) !== chat.submittedById))],
    ['witnessing_partner_user_ids', (chat) => JSON.stringify(chat.partnerAccountIds ?? [])],
    ['church', (chat) => chat.church],
    ['notes', (chat) => chat.notes],
    ['event_id', (chat) => chat.eventId],
    ['origin', (chat) => chat.origin ?? 'native'],
    ['photo_data_url', (chat) => chat.photo],
  ];
  const rows = chats.map((chat, index) => [index + 2, ...columns.map(([, read]) => csvCell(read(chat)))].join(','));
  return [['row_number', ...columns.map(([name]) => name)].join(','), ...rows, ''].join('\r\n');
}

function csvCell(input) {
  const value = String(input ?? '');
  // A leading apostrophe prevents spreadsheet apps from evaluating formulas.
  const safe = /^[\t\r\n]|^\s*[=+@-]/u.test(value) ? "'" + value : value;
  return '"' + safe.replaceAll('"', '""') + '"';
}

function downloadChatCsv(csv, filename) {
  const file = new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

byId('open-chat-export').addEventListener('click', () => {
  if (!previewIsAppOwner) return;
  chatExportForm.reset();
  updateChatExportRange();
  chatExportDialog.showModal();
});
exportFields.range.addEventListener('change', updateChatExportRange);
chatExportDates.addEventListener('input', () => {
  setFormFieldError(exportFields.through, '');
  chatExportStatus.hidden = true;
});
chatExportForm.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!previewIsAppOwner) return;
  const custom = exportFields.range.value === 'custom';
  const from = exportFields.from.value;
  const through = exportFields.through.value;
  if (custom && from > through) {
    setFormFieldError(exportFields.through, 'Choose an end date on or after the start date.');
    exportFields.through.focus();
    return;
  }
  const chats = selectChatRecords(state.chats, state.accountId).filter((chat) => {
    const day = chat.occurredAt?.slice(0, 10);
    return !custom || (day >= from && day <= through);
  });
  if (!chats.length) {
    chatExportStatus.hidden = false;
    chatExportStatus.textContent = custom ? 'No saved chats in that date range.' : 'No saved chats to export.';
    return;
  }
  const filename = custom ? 'gowitness-chats-' + from + '-to-' + through + '.csv' : 'gowitness-chats.csv';
  downloadChatCsv(chatsToCsv(chats, state.accountId), filename);
  chatExportDialog.close();
});

const chatImportDialog = byId('chat-import');
const chatImportForm = byId('chat-import-form');
const chatImportFile = byId('chat-import-file');
const chatImportStatus = byId('chat-import-status');
const chatImportPreview = byId('chat-import-preview');
const commitChatImport = byId('commit-chat-import');
let chatImportRequest = 0;
let chatImportRecords = [];
let chatImportRows = [];
let chatImportHeaders = [];
let chatImportSkips = [];
const downloadChatImportSkips = byId('download-chat-import-skips');
const chatImportMatching = byId('chat-import-matching');
const chatImportColumns = byId('chat-import-columns');
const reviewChatImport = byId('review-chat-import');
const chatImportFields = [
  ['date', 'Conversation date or date and time', ['occurred_at_local', 'occurred_at', 'conversation_date', 'date', 'date_time']],
  ['time', 'Conversation time', ['conversation_time', 'time']],
  ['progress', 'Progress', ['progress', 'outcome', 'progress_level']],
  ['duration', 'Duration', ['duration', 'duration_range']],
  ['hearers', 'Gospel hearers', ['gospel_hearers', 'hearers', 'number_heard']],
  ['professions', 'Professions of faith', ['professions_of_faith', 'professions']],
  ['name', 'Name', ['name', 'person', 'first_name']],
  ['location', 'Location', ['location', 'approximate_location']],
  ['church', 'Church', ['church']],
  ['notes', 'Notes', ['notes', 'conversation_notes']],
  ['id', 'Conversation ID', ['conversation_id', 'id']],
  ['sourceId', 'Original conversation ID', ['source_conversation_id']],
  ['photo', 'Photo', ['photo_data_url', 'photo']],
];

function parseChatCsv(source) {
  const csv = source.replace(/^\ufeff/, '');
  const cell = /(?:"((?:[^"]|"")*)"|([^",\r\n]*))(,|\r\n|\r|\n|$)/y;
  const rows = [];
  let row = [];
  let offset = 0;
  do {
    cell.lastIndex = offset;
    const match = cell.exec(csv);
    if (!match) throw Error('The CSV contains an unclosed quote or an invalid field.');
    row.push(match[1] === undefined ? match[2] : match[1].replaceAll('""', '"'));
    offset = cell.lastIndex;
    if (match[3] === ',') continue;
    rows.push(row);
    row = [];
    if (!match[3]) break;
  } while (offset < csv.length || row.length);
  return rows;
}

function importColumnName(value) {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function readImportedChat(read) {
  const date = read('date');
  const time = read('time');
  const occurredAt = date.includes('T') ? date : date.replace(' ', 'T') + (date.length === 10 ? 'T' + time : '');
  if (!/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,3})?)?$/.test(occurredAt)
    || !Number.isFinite(Date.parse(occurredAt))
    || localDateTime(new Date(occurredAt)).slice(0, 10) !== occurredAt.slice(0, 10)) {
    throw Error('Use an ISO local date and time, such as 2026-11-21T14:35.');
  }
  const progress = read('progress');
  const outcome = /^[0-8]$/.test(progress)
    ? Number(progress)
    : outcomes.findIndex(([, label]) => importColumnName(label) === importColumnName(progress));
  if (outcome < 0) throw Error('Progress must be a number from 0 through 8 or a GoWitness progress label.');
  const durationValue = read('duration');
  const durationKey = (value) => importColumnName(value.toLowerCase()
    .replace(/^</, 'under ').replace(/^~/, 'about ').replace(/\+/g, 'plus')
    .replace(/minutes?\b/g, 'min').replace(/(?:hours?|hrs)\b/g, 'hr'));
  const normalizedDuration = durationKey(durationValue);
  const duration = retiredDurationKeys.has(durationValue.toLowerCase())
    ? 'about-1-5h' : legacyDurationLabels.get(normalizedDuration) ?? [...durationLabels].find(([key, label]) =>
      [key, label].some((value) => durationKey(value) === normalizedDuration))?.[0];
  if (durationValue && !duration) throw Error('Use a GoWitness duration range, or leave duration blank.');
  const hearers = read('hearers');
  const professions = read('professions');
  if ([hearers, professions].some((value) => value && !/^\d+$/.test(value))
    || (hearers && professions && Number(professions) > Number(hearers))) {
    throw Error('Use whole-number counts. Professions cannot exceed gospel hearers.');
  }
  if (Number(hearers) > chatCountLimits.hearers || Number(professions) > chatCountLimits.professions) {
    throw Error('Gospel hearers must be 200 or fewer and professions must be 100 or fewer.');
  }
  const person = read('name');
  const location = read('location');
  const church = read('church');
  const notes = read('notes');
  if ([person, location, church, notes].some(containsBlockedText)) throw Error('Remove a blocked word or phrase.');
  return {
    id: crypto.randomUUID(), sourceConversationId: read('sourceId') || read('id'),
    submittedById: state.accountId, partnerAccountIds: [], partners: [],
    occurredAt, loggedAt: new Date().toISOString(), outcome, duration, person, location, church, notes,
    hearers, professions, origin: 'imported',
  };
}

function chatImportFingerprint(chat) {
  const time = new Date(chat.occurredAt).getTime();
  return JSON.stringify([time, chat.outcome, chat.person, chat.location, chat.church, chat.notes,
    chat.duration, chat.hearers, chat.professions].map((value) => String(value ?? '').trim().toLowerCase()));
}

function chatImportDuplicates() {
  const ids = new Set();
  const fingerprints = new Set();
  return {
    add(chat) {
      for (const id of [chat.id, chat.sourceConversationId]) if (id) ids.add(id);
      fingerprints.add(chatImportFingerprint(chat));
    },
    has(chat) {
      return ids.has(chat.sourceConversationId) || fingerprints.has(chatImportFingerprint(chat));
    },
  };
}

async function prepareImportedChatPhoto(dataUrl) {
  const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(dataUrl);
  if (!match) throw Error('Use an embedded JPEG, PNG, or WebP photo.');
  try {
    const bytes = Uint8Array.from(atob(match[2]), (character) => character.charCodeAt(0));
    return await prepareImageUpload(new Blob([bytes], { type: match[1] }), dataUrl);
  } catch {
    throw Error('The embedded photo could not be read.');
  }
}

function resetChatImportReview() {
  chatImportRecords = [];
  chatImportSkips = [];
  downloadChatImportSkips.hidden = true;
  chatImportPreview.replaceChildren();
  commitChatImport.disabled = true;
}

function skippedChatsToCsv(headers, skipped) {
  const width = skipped.reduce((size, { row }) => Math.max(size, row.length), headers.length);
  const fields = Array.from({ length: width }, (_, index) => headers[index] ?? 'Extra CSV value ' + (index + 1));
  for (const title of ['GoWitness source row', 'GoWitness skip reason']) {
    let header = title;
    let suffix = 2;
    while (fields.some((field) => importColumnName(field) === importColumnName(header))) header = title + ' ' + suffix++;
    fields.push(header);
  }
  const rows = skipped.map(({ row, rowNumber, reason }) =>
    [...Array.from({ length: width }, (_, index) => row[index] ?? ''), rowNumber, reason]);
  return [fields, ...rows].map((row) => row.map(csvCell).join(',')).concat('').join('\r\n');
}

downloadChatImportSkips.addEventListener('click', () => {
  if (!chatImportSkips.length) return;
  downloadChatCsv(skippedChatsToCsv(chatImportHeaders, chatImportSkips), 'gowitness-skipped-chats.csv');
});

function validateChatImportColumns() {
  resetChatImportReview();
  const matches = [...chatImportColumns.querySelectorAll('select')].map((select) => select.value).filter(Boolean);
  const missing = chatImportFields.filter(([key]) => ['date', 'progress'].includes(key) && !matches.includes(key));
  const repeated = matches.length !== new Set(matches).size;
  reviewChatImport.disabled = Boolean(missing.length || repeated);
  const messages = [];
  if (missing.length) messages.push('Required: ' + missing.map(([, label]) => label).join(', ') + '.');
  if (repeated) messages.push('Match each GoWitness field to only one CSV column.');
  chatImportStatus.textContent = messages.join(' ');
}

function showChatImportColumns(headers) {
  const assigned = new Set();
  const labels = headers.map((header, index) => {
    const label = element('label', header.trim() || 'Column ' + (index + 1));
    const select = document.createElement('select');
    select.append(new Option('Ignore column', ''), ...chatImportFields.map(([key, title]) => new Option(title, key)));
    const match = chatImportFields.find(([, , aliases]) =>
      aliases.some((alias) => importColumnName(alias) === importColumnName(header)));
    if (match && !assigned.has(match[0])) {
      select.value = match[0];
      assigned.add(match[0]);
    }
    label.append(select);
    return label;
  });
  chatImportColumns.replaceChildren(...labels);
  chatImportMatching.hidden = false;
  validateChatImportColumns();
}

byId('open-chat-import').addEventListener('click', () => {
  if (!previewIsAppOwner) return;
  chatImportRequest += 1;
  chatImportRows = [];
  chatImportForm.reset();
  chatImportMatching.hidden = true;
  chatImportColumns.replaceChildren();
  resetChatImportReview();
  chatImportStatus.textContent = '';
  chatImportDialog.showModal();
});
chatImportDialog.addEventListener('close', () => {
  chatImportRequest += 1;
  chatImportRows = [];
  chatImportHeaders = [];
  chatImportSkips = [];
  chatImportRecords = [];
});
chatImportFile.addEventListener('change', async () => {
  const request = ++chatImportRequest;
  const file = chatImportFile.files[0];
  chatImportRows = [];
  chatImportMatching.hidden = true;
  resetChatImportReview();
  chatImportStatus.textContent = file ? 'Reading CSV…' : '';
  if (!file) return;
  try {
    if (file.size > 20_000_000) throw Error('Choose a CSV under 20 MB.');
    const [headers, ...rows] = parseChatCsv(await file.text());
    if (request !== chatImportRequest || !chatImportDialog.open) return;
    if (!headers.some((header) => header.trim())) throw Error('The CSV needs a header row.');
    chatImportHeaders = headers;
    chatImportRows = rows;
    showChatImportColumns(headers);
  } catch (error) {
    if (request === chatImportRequest && chatImportDialog.open) chatImportStatus.textContent = error.message;
  }
});
chatImportColumns.addEventListener('change', () => {
  chatImportRequest += 1;
  validateChatImportColumns();
});
reviewChatImport.addEventListener('click', async () => {
  const request = ++chatImportRequest;
  const columns = [...chatImportColumns.querySelectorAll('select')].map((select) => select.value);
  const exportNumberColumn = chatImportHeaders.findIndex((header) => importColumnName(header) === 'rownumber');
  resetChatImportReview();
  reviewChatImport.disabled = true;
  chatImportStatus.textContent = 'Reviewing rows…';
  try {
    const duplicates = chatImportDuplicates();
    state.chats.forEach((chat) => duplicates.add(chat));
    const ready = [];
    const skippedRows = [];
    for (const [index, row] of chatImportRows.entries()) {
      if (request !== chatImportRequest || !chatImportDialog.open) return;
      if (!row.some((value) => value.trim())) continue;
      const read = (key) => {
        const value = row[columns.indexOf(key)]?.trim() ?? '';
        return /^'[=+@-]/.test(value) ? value.slice(1) : value;
      };
      try {
        if (row.length !== columns.length) throw Error('The number of values does not match the header.');
        const chat = readImportedChat(read);
        if (duplicates.has(chat)) throw Error('Duplicate chat.');
        const photo = read('photo');
        if (photo) chat.photo = await prepareImportedChatPhoto(photo);
        duplicates.add(chat);
        ready.push(chat);
      } catch (error) {
        skippedRows.push({ row, rowNumber: index + 2, reason: error.message });
      }
    }
    if (request !== chatImportRequest || !chatImportDialog.open) return;
    chatImportRecords = ready;
    chatImportSkips = skippedRows;
    downloadChatImportSkips.hidden = !skippedRows.length;
    chatImportPreview.replaceChildren(...skippedRows.map(({ row, rowNumber, reason }) => {
      const exportNumber = row[exportNumberColumn]?.trim() ?? '';
      const reference = /^[1-9]\d*$/.test(exportNumber) && exportNumber !== String(rowNumber)
        ? ' (export #' + exportNumber + ')' : '';
      return element('li', 'Row ' + rowNumber + reference + ' · ' + reason);
    }));
    chatImportStatus.textContent = ready.length + ' ready to import as your chats · ' + skippedRows.length + ' skipped';
    commitChatImport.disabled = !ready.length;
  } catch (error) {
    if (request === chatImportRequest && chatImportDialog.open) chatImportStatus.textContent = error.message;
  } finally {
    if (request === chatImportRequest && chatImportDialog.open) reviewChatImport.disabled = false;
  }
});
chatImportForm.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!previewIsAppOwner) return;
  if (!chatImportDialog.open || !chatImportRecords.length) return;
  const duplicates = chatImportDuplicates();
  state.chats.forEach((chat) => duplicates.add(chat));
  const imported = chatImportRecords.filter((chat) => !duplicates.has(chat));
  if (!imported.length) {
    chatImportStatus.textContent = 'These chats are already in your log.';
    commitChatImport.disabled = true;
    return;
  }
  if (!persist({ ...state, chats: [...imported, ...state.chats] }, chatImportStatus)) return;
  chatImportRecords = [];
  chatImportDialog.close();
  renderHome();
  if (!byId('account').hidden) renderAccount();
  showAccountToast('Import successful. ' + imported.length + (imported.length === 1 ? ' chat imported.' : ' chats imported.'), 4000);
});

const chatDeletionDialog = byId('chat-deletion');
const chatDeletionForm = byId('chat-deletion-form');
const deletionFields = chatDeletionForm.elements;
const deletionStatus = byId('chat-deletion-status');
const confirmChatDeletion = byId('confirm-chat-deletion');
const confirmChatDeletionForm = byId('confirm-chat-deletion-form');
const confirmChatDeletionStatus = byId('confirm-chat-deletion-status');
const deletionSubmit = confirmChatDeletionForm.querySelector('[type="submit"]');
const deletionPhrase = 'DELETE ALL';
let chatsPendingDeletion = new Set();

function updateChatDeletionRange() {
  const custom = deletionFields.range.value === 'custom';
  byId('chat-deletion-dates').hidden = !custom;
  deletionFields.from.disabled = !custom;
  deletionFields.through.disabled = !custom;
  setFormFieldError(deletionFields.through, '');
  deletionStatus.hidden = true;
}

function selectChatsForDeletion(chats, accountId, from, through) {
  return chats.filter((chat) => {
    if (chat.sample || chat.submittedById !== accountId) return false;
    const day = chat.occurredAt?.slice(0, 10);
    return !from || (day >= from && day <= through);
  });
}

byId('open-chat-deletion').addEventListener('click', () => {
  if (!previewIsAppOwner) return;
  chatDeletionForm.reset();
  updateChatDeletionRange();
  chatDeletionDialog.showModal();
});
deletionFields.range.addEventListener('change', updateChatDeletionRange);
byId('chat-deletion-dates').addEventListener('input', () => {
  setFormFieldError(deletionFields.through, '');
  deletionStatus.hidden = true;
});
chatDeletionForm.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!previewIsAppOwner || !chatDeletionDialog.open) return;
  const custom = deletionFields.range.value === 'custom';
  const from = custom ? deletionFields.from.value : '';
  const through = custom ? deletionFields.through.value : '';
  if (custom && (!from || !through || from > through)) {
    setFormFieldError(deletionFields.through, 'Choose an end date on or after the start date.');
    deletionFields.through.focus();
    return;
  }
  chatsPendingDeletion = new Set(selectChatsForDeletion(state.chats, state.accountId, from, through));
  const count = chatsPendingDeletion.size;
  if (!count) {
    deletionStatus.textContent = 'No submitted chats to delete for this selection.';
    deletionStatus.hidden = false;
    return;
  }
  const scope = custom ? ' from ' + from + ' through ' + through : ' from all time';
  byId('confirm-chat-deletion-scope').textContent = count + (count === 1 ? ' chat' : ' chats') + scope
    + ' will be permanently deleted, including from partners’ logs if shared.';
  confirmChatDeletionForm.reset();
  confirmChatDeletionStatus.textContent = '';
  deletionSubmit.disabled = true;
  chatDeletionDialog.close();
  confirmChatDeletion.showModal();
});
confirmChatDeletionForm.elements.confirmation.addEventListener('input', (event) => {
  deletionSubmit.disabled = event.target.value !== deletionPhrase;
});
confirmChatDeletion.addEventListener('close', () => {
  chatsPendingDeletion.clear();
});
confirmChatDeletionForm.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!previewIsAppOwner || !confirmChatDeletion.open || confirmChatDeletionForm.elements.confirmation.value !== deletionPhrase
    || !chatsPendingDeletion.size) return;
  const chats = state.chats.filter((chat) => !chatsPendingDeletion.has(chat));
  const count = state.chats.length - chats.length;
  if (!persist({ ...state, chats }, confirmChatDeletionStatus)) return;
  confirmChatDeletion.close();
  renderHome();
  renderAccount();
  byId('open-chat-deletion').focus();
  showAccountToast(count === 1 ? '1 chat deleted.' : count + ' chats deleted.', 2500);
});

const feedbackEditor = byId('feedback-editor');
const feedbackDeletion = byId('confirm-feedback-deletion');
const feedbackForm = byId('feedback-form');
let feedbackToDelete;
let feedbackDraftId;
let hostedFeedback = [];
let hostedFeedbackAdmin = false;
let hostedFeedbackRequest;

function canManageFeedback() {
  return hostedTrackingHistory ? hostedFeedbackAdmin : previewIsAppOwner;
}

function feedbackSubmitter(report) {
  return hostedTrackingHistory ? report.username : '@' + report.username;
}

async function loadHostedFeedback() {
  if (!hostedTrackingClient?.signedIn()) return;
  hostedFeedbackRequest?.abort();
  const request = new AbortController();
  hostedFeedbackRequest = request;
  const notice = byId('feedback-inbox-status');
  notice.textContent = 'Loading feedback…';
  try {
    const { canManage, reports } = await hostedTrackingClient.loadFeedback(request.signal);
    if (hostedFeedbackRequest !== request || request.signal.aborted) return;
    hostedFeedbackAdmin = canManage;
    hostedFeedback = reports.map((row) => ({
      id: row.id, username: row.author_name, type: row.type, description: row.description,
      submittedAt: row.submitted_at, version: row.version, device: row.device, status: row.status,
      ...(canManage ? { note: row.note ?? '' } : {}),
    }));
    notice.textContent = '';
    renderFeedbackInbox();
  } catch {
    if (hostedFeedbackRequest === request && !request.signal.aborted) {
      notice.textContent = 'Could not load staging feedback.';
    }
  }
}

async function writeHostedFeedback(id, action, value, notice) {
  try {
    await hostedTrackingClient.manageFeedback(id, action, value);
    if (action === 'delete') hostedFeedback = hostedFeedback.filter((item) => item.id !== id);
    else hostedFeedback = hostedFeedback.map((item) => item.id === id ? { ...item, [action]: value } : item);
    notice.textContent = '';
    return true;
  } catch {
    notice.textContent = 'Could not update this report. Try again.';
    return false;
  }
}
const feedbackTypes = {
  bug: 'Bug report',
  suggestion: 'Feature suggestion',
  readability: 'Readability',
  usability: 'Ease of use',
  other: 'Other',
};
const feedbackStatuses = ['Unread', 'Planned', 'Complete', 'Declined'];
const sampleFeedback = [
  ['bug', 'The event calendar jumped to the wrong month after I edited an outing.', 'alex', 'Unread'],
  ['suggestion', 'Let me bookmark a resource so I can find it quickly before an outing.', 'jamie', 'Planned'],
  ['readability', 'The RSVP question mark was hard to see on my phone.', 'sam', 'Complete'],
  ['usability', 'I had to look around before I found the Account page.', 'jordan', 'Unread'],
  ['other', 'Could we automatically post every conversation to social media?', 'morgan', 'Declined'],
].map(([type, description, username, status], index) => ({
  id: 'sample-feedback-' + type, type, description, username, status,
  submittedAt: '2026-12-08T14:0' + index + ':00Z', device: 'Mobile',
}));
const inboxSubjectFilter = byId('filter-feedback-subject');
const inboxStatusFilter = byId('filter-feedback-status');
const inboxNotesFilter = byId('filter-feedback-notes');
inboxSubjectFilter.append(...Object.entries(feedbackTypes).map(([value, label]) => new Option(label, value)));
inboxStatusFilter.append(...feedbackStatuses.map((status) => new Option(status, status, status === 'Unread', status === 'Unread')));
for (const control of [inboxSubjectFilter, inboxStatusFilter, inboxNotesFilter]) {
  control.addEventListener('change', renderFeedbackInbox);
}
feedbackForm.elements.type.append(...Object.entries(feedbackTypes)
  .map(([value, label]) => new Option(label, value, value === 'bug')));

function openFeedback() {
  feedbackDraftId = crypto.randomUUID();
  feedbackForm.reset();
  clearFormFieldErrors(feedbackForm);
  byId('feedback-status').textContent = '';
  feedbackEditor.showModal();
}
byId('open-feedback').addEventListener('click', openFeedback);
byId('open-account-feedback-inbox').addEventListener('click', openFeedback);
const accountFeedback = byId('account-feedback');
accountFeedback.addEventListener('toggle', () => {
  if (!accountFeedback.open) return;
  inboxStatusFilter.value = 'Unread';
  renderFeedbackInbox();
  if (hostedTrackingHistory) void loadHostedFeedback();
});

feedbackForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!validateFormFields(feedbackForm)) return;
  const { type, description } = feedbackForm.elements;
  if (!Object.hasOwn(feedbackTypes, type.value)) {
    setFormFieldError(type, 'Choose a subject.');
    type.focus();
    return;
  }
  if (!description.value.trim()) {
    setFormFieldError(description, 'Enter a description.');
    description.focus();
    return;
  }
  const report = {
    id: feedbackDraftId,
    type: type.value,
    status: 'Unread',
    description: description.value.trim(),
    submittedAt: new Date().toISOString(),
    username: previewUsername,
    version: currentVersion,
    device: isMobileDevice(navigator) ? 'Mobile' : 'Desktop',
  };
  const notice = byId('feedback-status');
  if (hostedTrackingHistory) {
    if (!hostedTrackingClient?.signedIn()) {
      notice.textContent = 'Sign in from Account to submit feedback.';
      return;
    }
    const submit = feedbackForm.querySelector('[type="submit"]');
    if (submit.disabled) return;
    submit.disabled = true;
    try {
      await hostedTrackingClient.submitFeedback(report);
      if (accountFeedback.open) await loadHostedFeedback();
    } catch {
      notice.textContent = 'Could not submit this report. Try again.';
      return;
    } finally {
      submit.disabled = false;
    }
  } else {
    const feedback = [report, ...(state.feedback ?? [])];
    if (!persist({ ...state, feedback }, notice)) return;
    if (accountFeedback.open) renderFeedbackInbox();
  }
  feedbackEditor.close();
  showAccountToast(hostedTrackingHistory ? 'Feedback submitted' : 'Saved to the local feedback inbox', 2500);
});

function feedbackOwnerNote(report, subject) {
  const section = element('div', '', 'feedback-note-section');
  const savedNote = element('button', '', 'inline-edit-action feedback-note-text');
  savedNote.type = 'button';
  const savedText = document.createTextNode(report.note);
  savedNote.append(element('strong', 'Admin note: '), savedText);
  savedNote.hidden = !report.note;
  const panel = document.createElement('details');
  panel.className = 'feedback-owner-note';
  savedNote.addEventListener('click', () => { panel.open = true; });
  const summary = element('summary', '', 'icon-button action-icon');
  summary.append(actionIcon('feedback-icon'));
  summary.title = 'Add admin note';
  summary.setAttribute('aria-label', summary.title);
  summary.hidden = Boolean(report.note);
  const form = document.createElement('form');
  form.id = 'feedback-note-' + report.key;
  form.className = 'fields';
  const label = element('label', 'Admin note');
  const note = document.createElement('textarea');
  note.name = 'notes';
  note.rows = 3;
  note.maxLength = 2000;
  note.value = report.note;
  note.setAttribute('aria-label', 'Admin note for ' + subject + ' from ' + feedbackSubmitter(report));
  label.append(note);
  panel.addEventListener('toggle', () => {
    if (panel.open) note.focus();
  });
  const errors = element('ul', '', 'field-errors');
  errors.setAttribute('aria-live', 'polite');
  const save = element('button', '', 'button outline action-icon owner-note-save');
  save.type = 'submit';
  save.title = 'Save note';
  save.setAttribute('aria-label', save.title);
  save.append(actionIcon('save-icon'));
  const cancel = element('button', 'Cancel', 'button outline');
  cancel.type = 'button';
  cancel.addEventListener('click', () => {
    note.value = report.note;
    setFormFieldError(note, '');
    panel.open = false;
    (report.note ? savedNote : summary).focus();
  });
  const actions = element('div', '', 'form-actions');
  actions.append(save, cancel);
  note.addEventListener('input', () => setFormFieldError(note, ''));
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const error = enteredTextError(note);
    setFormFieldError(note, error);
    if (error) {
      note.focus();
      return;
    }
    const notice = byId('feedback-inbox-status');
    const ownerNote = cleanEnteredText(note).trim();
    if (hostedTrackingHistory) {
      if (save.disabled) return;
      save.disabled = true;
      try {
        if (!await writeHostedFeedback(report.key, 'note', ownerNote, notice)) return;
      } finally {
        save.disabled = false;
      }
    } else {
      const feedbackNotes = { ...state.feedbackNotes, [report.key]: ownerNote };
      if (!ownerNote) delete feedbackNotes[report.key];
      if (!persist({ ...state, feedbackNotes }, notice)) return;
    }
    report.note = ownerNote;
    note.value = ownerNote;
    savedText.data = ownerNote;
    savedNote.hidden = !ownerNote;
    summary.hidden = Boolean(ownerNote);
    panel.open = false;
    if ((inboxNotesFilter.value === 'with' && !ownerNote)
      || (inboxNotesFilter.value === 'without' && ownerNote)) {
      renderFeedbackInbox();
      inboxNotesFilter.focus();
    } else {
      (ownerNote ? savedNote : summary).focus();
    }
    showAccountToast(ownerNote ? 'Admin note saved.' : 'Admin note cleared.', 2500);
  });
  form.append(label, errors, actions);
  panel.append(summary, form);
  section.append(savedNote, panel);
  return section;
}

function feedbackStatusControl(report, subject, inboxStatus) {
  const status = document.createElement('select');
  status.setAttribute('aria-label', 'Status for ' + subject + ' from ' + feedbackSubmitter(report));
  status.append(...feedbackStatuses.map((choice) => new Option(choice, choice)));
  status.value = report.status;
  status.addEventListener('change', async () => {
    const notice = byId('feedback-inbox-status');
    notice.textContent = '';
    const chosen = status.value;
    let saved;
    if (hostedTrackingHistory) {
      status.disabled = true;
      try {
        saved = await writeHostedFeedback(report.key, 'status', chosen, notice);
      } finally {
        status.disabled = false;
      }
    } else {
      const updatedStatuses = { ...state.feedbackStatuses, [report.key]: chosen };
      saved = persist({ ...state, feedbackStatuses: updatedStatuses }, notice);
    }
    if (!saved) {
      status.value = report.status;
      return;
    }
    report.status = chosen;
    if (inboxStatus) {
      renderFeedbackInbox();
      inboxStatusFilter.focus();
    }
    showAccountToast('Feedback marked ' + status.value.toLowerCase() + '.', 2500);
  });
  return status;
}

function feedbackReportKey(report) {
  return report.id ?? report.username + ':' + report.submittedAt;
}

function confirmFeedbackDeletion(report, subject) {
  if (!canManageFeedback()) return;
  feedbackToDelete = report;
  byId('confirm-feedback-description').textContent = subject + ' from ' + feedbackSubmitter(report) + ' will be permanently deleted.';
  byId('feedback-delete-status').textContent = '';
  feedbackDeletion.showModal();
}

byId('delete-feedback').addEventListener('click', async (event) => {
  if (!canManageFeedback() || !feedbackToDelete || !feedbackDeletion.open) return;
  const { key } = feedbackToDelete;
  const notice = byId('feedback-delete-status');
  if (hostedTrackingHistory) {
    const button = event.currentTarget;
    button.disabled = true;
    try {
      if (!await writeHostedFeedback(key, 'delete', null, notice)) return;
    } finally {
      button.disabled = false;
    }
  } else {
    const feedback = (state.feedback ?? []).filter((report) => feedbackReportKey(report) !== key);
    const feedbackNotes = { ...state.feedbackNotes };
    const feedbackStatuses = { ...state.feedbackStatuses };
    delete feedbackNotes[key];
    delete feedbackStatuses[key];
    const deletedSampleFeedback = sampleFeedback.some((report) => report.id === key)
      ? [...(state.deletedSampleFeedback ?? []), key]
      : state.deletedSampleFeedback;
    if (!persist({ ...state, feedback, feedbackNotes, feedbackStatuses, deletedSampleFeedback }, notice)) return;
  }
  feedbackDeletion.close();
  renderFeedbackInbox();
  inboxSubjectFilter.focus();
  showAccountToast('Feedback deleted.', 2500);
});

function renderFeedbackInbox() {
  const inboxSubject = inboxSubjectFilter.value;
  const inboxStatus = inboxStatusFilter.value;
  inboxNotesFilter.hidden = !canManageFeedback();
  const notesFilter = canManageFeedback() ? inboxNotesFilter.value : '';
  const samples = sampleFeedback.filter((report) => !state.deletedSampleFeedback?.includes(report.id));
  const source = hostedTrackingHistory ? hostedFeedback : [...(state.feedback ?? []), ...samples];
  const reports = source.map((report) => {
    const key = feedbackReportKey(report);
    if (hostedTrackingHistory) return { ...report, key };
    const savedStatus = state.feedbackStatuses?.[key] ?? report.status;
    const status = savedStatus === 'Ignored' ? 'Declined' : savedStatus === 'New' ? 'Unread' : savedStatus ?? 'Unread';
    return { ...report, key, status, note: canManageFeedback() ? state.feedbackNotes?.[key] ?? '' : '' };
  }).filter((report) => (!inboxSubject || report.type === inboxSubject)
    && (!inboxStatus || report.status === inboxStatus)
    && (!notesFilter || Boolean(report.note) === (notesFilter === 'with')));
  reports.sort((first, second) => second.submittedAt.localeCompare(first.submittedAt));
  const rows = reports.map((report) => {
    const row = element('article', '', 'feedback-message');
    const submittedAt = new Date(report.submittedAt);
    const [year, month, day] = localDateTime(submittedAt).slice(0, 10).split('-');
    const date = [month, day, year.slice(-2)].join(', ');
    const metadata = [feedbackSubmitter(report), date + ' ' + timeFormatter.format(submittedAt)];
    if (report.version) metadata.push('v' + report.version);
    metadata.push(report.device);
    const heading = element('div', '', 'feedback-message-heading');
    const subject = feedbackTypes[report.type] ?? 'Other';
    const title = element('div', '', 'feedback-message-title');
    title.append(element('h3', 'Title: ' + subject));
    heading.append(title);
    if (canManageFeedback()) {
      heading.append(feedbackStatusControl(report, subject, inboxStatus));
    } else {
      heading.append(element('span', report.status));
    }
    const description = element('p', '');
    description.append(element('strong', 'Description: '), report.description);
    row.append(
      heading,
      description,
      element('small', metadata.join(' · ')),
    );
    if (canManageFeedback()) {
      const remove = actionIconButton('Delete ' + subject + ' from ' + feedbackSubmitter(report), 'trash-icon',
        () => confirmFeedbackDeletion(report, subject));
      remove.classList.add('feedback-delete-button');
      remove.setAttribute('aria-haspopup', 'dialog');
      title.append(remove);
      row.append(feedbackOwnerNote(report, subject));
    }
    return row;
  });
  byId('feedback-inbox').replaceChildren(...(rows.length ? rows : [element('p', 'No matching feedback.', 'empty')]));
}

const profileForm = byId('profile-form');
const profilePhotoViewer = byId('profile-photo-viewer');
let pendingProfilePhoto;
let profilePhotoChanged = false;
let profilePhotoRequest = 0;

function setImagePreview(image, source) {
  if (source) image.src = source;
  else image.removeAttribute('src');
  image.hidden = !source;
}

function renderProfilePhoto() {
  setImagePreview(byId('profile-photo-image'), pendingProfilePhoto);
  byId('profile-photo-preview').hidden = !pendingProfilePhoto;
}

function viewProfilePhoto(source, editing) {
  if (!source) return;
  byId('large-profile-photo').src = source;
  byId('remove-profile-photo').hidden = !editing;
  profilePhotoViewer.showModal();
}
byId('view-account-photo').addEventListener('click', () => {
  const photo = hostedTrackingHistory ? hostedAccountProfile?.profile?.photo : state.profile?.photo;
  viewProfilePhoto(photo, false);
});
byId('profile-photo-preview').addEventListener('click', () => viewProfilePhoto(pendingProfilePhoto, true));

// Use the same upload limits for all image inputs as they are added.
async function prepareImageUpload(file, originalDataUrl) {
  if (file.size > 200_000_000) throw Error('Choose an image under 200 MB.');
  if (!file.type.startsWith('image/') || file.type === 'image/svg+xml') throw Error('Choose a photo file.');
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const scale = Math.min(1, 1000 / Math.max(image.naturalWidth, image.naturalHeight));
    if (scale === 1 && originalDataUrl) return originalDataUrl;
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/webp', .82);
  } finally {
    URL.revokeObjectURL(url);
  }
}

byId('choose-profile-photo').addEventListener('click', () => byId('profile-photo-file').click());
byId('profile-photo-file').addEventListener('change', async (event) => {
  const file = event.target.files[0];
  if (!file) return;
  const request = ++profilePhotoRequest;
  const save = byId('save-profile');
  const status = byId('profile-form-status');
  save.disabled = true;
  status.textContent = '';
  try {
    const photo = await prepareImageUpload(file);
    if (request !== profilePhotoRequest) return;
    pendingProfilePhoto = photo;
    profilePhotoChanged = true;
    renderProfilePhoto();
    status.textContent = '';
  } catch (error) {
    if (request !== profilePhotoRequest) return;
    showAccountToast(photoUploadError(error), 2000, profileEditor);
  } finally {
    if (request === profilePhotoRequest) {
      save.disabled = false;
      event.target.value = '';
    }
  }
});
byId('remove-profile-photo').addEventListener('click', () => {
  profilePhotoRequest += 1;
  pendingProfilePhoto = undefined;
  profilePhotoChanged = true;
  byId('save-profile').disabled = false;
  byId('profile-form-status').textContent = '';
  renderProfilePhoto();
  profilePhotoViewer.close();
  byId('choose-profile-photo').focus();
});
const accountToast = byId('account-toast');
const accountToastHome = accountToast.parentElement;
let accountToastTimer;
const toastFadeDuration = 250;
function dismissAccountToast() {
  clearTimeout(accountToastTimer);
  accountToast.classList.remove('is-visible');
  accountToast.hidden = true;
  if (accountToast.parentElement !== accountToastHome) accountToastHome.append(accountToast);
  byId('announcement').textContent = '';
}
function showAccountToast(message, duration, dialog) {
  dismissAccountToast();
  if (dialog?.open) dialog.append(accountToast);
  const spokenMessage = /[.!?]$/.test(message) ? message : message + '.';
  accountToast.textContent = message;
  accountToast.setAttribute('aria-label', spokenMessage + ' Dismiss notification');
  accountToast.hidden = false;
  void accountToast.offsetWidth;
  accountToast.classList.add('is-visible');
  byId('announcement').textContent = spokenMessage;
  const fade = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : toastFadeDuration;
  accountToastTimer = setTimeout(() => {
    accountToast.classList.remove('is-visible');
    accountToastTimer = setTimeout(dismissAccountToast, fade);
  }, Math.max(0, duration - fade));
}
accountToast.addEventListener('click', dismissAccountToast);

function photoUploadError(error) {
  return error instanceof DOMException ? 'That image could not be opened.' : error.message || 'That photo could not be uploaded.';
}

let achievementConfettiTimer;
const chatSaveToastDuration = 2000;
const achievementCelebrationDuration = 4500;
const achievementConfettiDuration = 5000;

function playAchievementConfetti(onComplete) {
  const confetti = byId('achievement-confetti');
  clearTimeout(achievementConfettiTimer);
  confetti.hidden = true;
  confetti.replaceChildren();
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const colors = ['#75c49b', '#216348', '#ffc65c', '#ed8daa', '#80b6d6'];
    const count = 180;
    const pieces = Array.from({ length: count }, (_, index) => {
      const piece = document.createElement('span');
      const delay = Math.random() * 2.65;
      const fallTime = Math.min(2.05 + Math.random() * 2.2, achievementConfettiDuration / 1000 - delay - .05);
      piece.style.setProperty('--confetti-left', (index + Math.random()) / count * 100 + '%');
      piece.style.setProperty('--confetti-drift', (Math.random() * 120 - 60) + 'px');
      piece.style.setProperty('--confetti-size', (4 + Math.random() * 7) + 'px');
      piece.style.setProperty('--confetti-color', colors[index % colors.length]);
      piece.style.setProperty('--confetti-delay', delay + 's');
      piece.style.setProperty('--confetti-duration', fallTime + 's');
      piece.style.setProperty('--confetti-spin', (Math.random() * 1080 - 540) + 'deg');
      return piece;
    });
    confetti.replaceChildren(...pieces);
    confetti.hidden = false;
  }
  achievementConfettiTimer = setTimeout(() => {
    confetti.hidden = true;
    confetti.replaceChildren();
    onComplete?.();
  }, achievementConfettiDuration);
}

function celebrateAchievement(another, count = 1) {
  showAccountToast(count === 1 ? 'New Achievement!' : count + ' new achievements', achievementCelebrationDuration);
  playHaptic('achievement');
  playAchievementConfetti(() => {
    if (another && chatSaved && location.hash === '#chat' && chatDraft?.outcome === null) openPicker();
  });
}

byId('preview-confetti').addEventListener('click', () => celebrateAchievement(false));

byId('edit-profile').addEventListener('click', () => {
  const profile = hostedTrackingHistory ? hostedAccountProfile?.profile : { firstName: sampleGroup[0], ...state.profile };
  if (!profile) return;
  profilePhotoRequest += 1;
  profilePhotoChanged = false;
  pendingProfilePhoto = profile.photo;
  byId('profile-username-field').hidden = !hostedTrackingHistory;
  profileForm.elements.username.disabled = !hostedTrackingHistory;
  profileForm.elements.firstName.maxLength = 80;
  profileForm.elements.lastName.maxLength = 80;
  profileForm.elements.city.maxLength = 120;
  profileForm.elements.church.maxLength = 120;
  profileForm.elements.email.readOnly = hostedTrackingHistory;
  byId('profile-photo-file').value = '';
  byId('save-profile').disabled = false;
  for (const input of profileForm.querySelectorAll('input[name]')) input.value = profile[input.name] ?? '';
  renderProfilePhoto();
  renderBirthday();
  byId('profile-form-status').textContent = '';
  clearFormFieldErrors(profileForm);
  profileEditor.showModal();
});

const profileValidation = new Map([
  [profileForm.elements.firstName, (field) => field.validity.valueMissing ? 'Enter your first name.'
    : field.validity.patternMismatch ? 'Use only letters (A–Z) in your first name, with no spaces.' : ''],
  [profileForm.elements.lastName, (field) => field.validity.patternMismatch
    ? 'Use only letters (A–Z) in your last name, with no spaces.' : ''],
  [profileForm.elements.displayName, (field) => isValidDisplayName(field.value.replace(/\s+/gu, ''))
    ? '' : 'Use up to ' + displayNameLimit + ' letters (A–Z) or numbers (0–9) in your display name, with no spaces or symbols.'],
  [profileForm.elements.email, (field) => field.readOnly || field.validity.valid ? '' : 'Enter an email address like name@example.com.'],
  [profileForm.elements.username, (field) => field.disabled || !field.value.trim() || /^[a-z0-9]{3,30}$/i.test(field.value.trim())
    ? '' : 'Use 3 to 30 letters or numbers in your username.'],
  [byId('edit-birthday'), () => {
    const month = Number(profileForm.elements.birthMonth.value);
    const day = Number(profileForm.elements.birthDay.value);
    if (!month && !day) return '';
    return month >= 1 && month <= 12 && day >= 1 && day <= new Date(2000, month, 0).getDate()
      ? '' : 'Enter a valid birthday month and day, or leave both blank.';
  }],
]);

function setFormFieldError(field, message) {
  const id = field.form.id + '-error-' + (field.name || field.id);
  const existing = byId(id);
  if (!message) {
    if (!existing) return;
    field.removeAttribute('aria-invalid');
    field.removeAttribute('aria-describedby');
    existing?.remove();
    return;
  }
  field.setAttribute('aria-invalid', 'true');
  field.setAttribute('aria-describedby', id);
  if (existing) {
    if (existing.textContent !== message) existing.textContent = message;
    return;
  }
  const item = element('li', message);
  item.id = id;
  field.form.querySelector('.field-errors').append(item);
}

function clearFormFieldErrors(form) {
  for (const field of form.querySelectorAll('[aria-invalid="true"]')) setFormFieldError(field, '');
  form.querySelector('.field-errors').replaceChildren();
}

function fieldValidationMessage(field) {
  if (field.form === profileForm && (field.disabled || field.readOnly || (
    hostedTrackingHistory && ['firstName', 'lastName'].includes(field.name)
    && field.value === hostedAccountProfile?.profile?.[field.name]
  ))) return '';
  if (chatCountFields.includes(field) && !field.disabled) {
    const limit = chatCountLimits[field.name];
    if (field.validity.badInput || (field.value !== ''
      && (!Number.isInteger(Number(field.value)) || Number(field.value) < 0 || Number(field.value) > limit))) {
      return 'Enter a whole number from 0 to ' + limit + '.';
    }
  }
  if (field.form === resourceForm && field.name === 'title' && field.value === editingResource?.title && !containsBlockedText(field.value)) return '';
  if (field === fields.location && !containsBlockedText(field.value)) {
    const draft = activeChatDraft();
    const linkedEvent = availableEvents().find((event) => event.id === draft?.eventId);
    // Older saved locations and sample outings can contain punctuation.
    if ((!draft?.locationEdited && [linkedEvent?.title, linkedEvent?.location].includes(field.value))
      || recentChatLocations(field.value).includes(field.value)) return '';
  }
  return (field.form === profileForm && profileValidation.get(field)?.(field))
    || (field.form === resourceForm && resourceFieldError(field))
    || enteredTextError(field);
}

function validateFormFields(form, extraFields = []) {
  const fields = new Set([...form.querySelectorAll(enteredTextSelector), ...extraFields]);
  let firstInvalid;
  for (const field of fields) {
    const message = fieldValidationMessage(field);
    setFormFieldError(field, message);
    if (message) firstInvalid ??= field;
  }
  if (firstInvalid) {
    firstInvalid.focus();
    return false;
  }
  for (const field of fields) field.value = cleanEnteredText(field);
  return true;
}

for (const id of ['profile-form', 'goal-form', 'team-form', 'chat-form', 'event-form', 'feedback-form', 'resource-form', 'home-announcement-form', 'staging-chat-edit-form']) {
  byId(id).addEventListener('input', (event) => {
    const field = event.target;
    if (byId(id + '-error-' + (field.name || field.id))) setFormFieldError(field, fieldValidationMessage(field));
  });
}
function formatHomeCity(city) {
  return city
    .replace(/(^|[\s,(\-])(\p{L})/gu, (_, separator, letter) => separator + letter.toLocaleUpperCase())
    .replace(/(^|[\s,(])([a-z]{2})(?=\)?$)/i, (_, separator, initials) => separator + initials.toUpperCase())
    .replace(/\b([a-z])\.([a-z])(?=\.?(?:\s|,|\)|$))/gi, (initials) => initials.toUpperCase());
}

profileForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const status = byId('profile-form-status');
  status.textContent = '';
  if (!validateFormFields(profileForm, profileValidation.keys())) return;
  const profile = Object.fromEntries([...new FormData(profileForm)].map(([field, value]) => [field, value.trim()]));
  profile.city = formatHomeCity(profile.city);
  if (pendingProfilePhoto) profile.photo = pendingProfilePhoto;
  profile.displayName = formatDisplayName(profile.displayName.replace(/\s+/gu, ''));
  if (hostedTrackingHistory) {
    const submit = byId('save-profile');
    if (submit.disabled) return;
    submit.disabled = true;
    try {
      const { email, photo, ...details } = profile;
      await hostedTrackingClient.saveProfile({
        ...details, username: details.username.toLowerCase(), photoChanged: profilePhotoChanged, photo,
      });
      await loadHostedAccountProfile();
    } catch (error) {
      if (error.status === 409) {
        setFormFieldError(profileForm.elements.username, 'That username is already in use.');
        profileForm.elements.username.focus();
      } else {
        status.textContent = 'Could not save your profile. Try again.';
      }
      return;
    } finally {
      submit.disabled = false;
    }
  } else if (!persist({ ...state, profile }, status)) return;
  profileEditor.close();
  renderAccount();
  showAccountToast('Profile saved', 4000);
});

const birthdayMonth = byId('birthday-month');
const birthdayFormatter = new Intl.DateTimeFormat(undefined, { month: 'long', day: 'numeric' });
const birthdayMonthFormatter = new Intl.DateTimeFormat(undefined, { month: 'long' });
for (let month = 1; month <= 12; month += 1) {
  birthdayMonth.add(new Option(birthdayMonthFormatter.format(new Date(2000, month - 1, 1)), month));
}
function formatBirthday(month, day) {
  return Number(month) && Number(day) ? birthdayFormatter.format(new Date(2000, Number(month) - 1, Number(day))) : '';
}
function renderBirthday() {
  const { birthMonth, birthDay } = profileForm.elements;
  const label = formatBirthday(birthMonth.value, birthDay.value);
  byId('birthday-value').textContent = label || 'Optional';
  byId('birthday-value').classList.toggle('field-placeholder', !label);
}
function setBirthday(month, day) {
  profileForm.elements.birthMonth.value = month;
  profileForm.elements.birthDay.value = day;
  renderBirthday();
  const field = byId('edit-birthday');
  if (field.hasAttribute('aria-invalid')) setFormFieldError(field, '');
  birthdayPicker.close();
}
function renderBirthdayDays() {
  const month = Number(birthdayMonth.value);
  const grid = byId('birthday-days');
  grid.replaceChildren();
  for (let day = 1; day <= new Date(2000, month, 0).getDate(); day += 1) {
    const button = element('button', day, 'calendar-day');
    button.type = 'button';
    button.setAttribute('aria-label', birthdayFormatter.format(new Date(2000, month - 1, day)));
    button.setAttribute('aria-pressed', String(Number(profileForm.elements.birthMonth.value) === month && Number(profileForm.elements.birthDay.value) === day));
    button.addEventListener('click', () => setBirthday(month, day));
    grid.append(button);
  }
}
byId('edit-birthday').addEventListener('click', () => {
  birthdayMonth.value = profileForm.elements.birthMonth.value || String(new Date().getMonth() + 1);
  renderBirthdayDays();
  birthdayPicker.showModal();
});
birthdayMonth.addEventListener('change', renderBirthdayDays);
byId('clear-birthday').addEventListener('click', () => setBirthday('', ''));

const reminderOptions = [
  ['created', 'Created', 'When the event is created'],
  ['2h', '2 hrs', '2 hours before'],
  ['4h', '4 hrs', '4 hours before'],
  ['1d', '1 day', '1 day before'],
  ['2d', '2 days', '2 days before'],
  ['3d', '3 days', '3 days before'],
  ['7d', '7 days', '7 days before'],
];

function selectedReminderOptions(channel) {
  const preferences = state.eventPreferences ?? {};
  if (preferences[channel] === false) return [];
  const selected = preferences[channel + 'Schedule'] ?? (preferences[channel + 'Days'] ?? []).map((day) => day + 'd');
  return selected.filter((value) => reminderOptions.some(([id]) => id === value));
}

// Push scheduling stays available for a future native delivery service.
const showPushReminderControls = false;
byId('push-reminder-controls').hidden = !showPushReminderControls;
byId('push-coming-soon').hidden = showPushReminderControls;

const upcomingBadgeSwitch = byId('upcoming-event-badge-setting');
upcomingBadgeSwitch.addEventListener('change', () => {
  const eventPreferences = { ...state.eventPreferences, upcomingBadge: upcomingBadgeSwitch.checked };
  persist({ ...state, eventPreferences }, byId('account-status'));
  renderReminderPreferences();
  refreshEventUrgency();
});

function renderReminderPreferences() {
  upcomingBadgeSwitch.checked = state.eventPreferences?.upcomingBadge !== false;
  for (const channel of ['email', 'push']) {
    const selected = selectedReminderOptions(channel);
    for (const option of byId(channel + '-offsets').children) {
      option.setAttribute('aria-pressed', String(selected.includes(option.dataset.schedule)));
    }
  }
}
for (const channel of ['email', 'push']) {
  for (const [id, label, description] of reminderOptions) {
    const option = element('button', label, 'button outline');
    option.type = 'button';
    option.dataset.schedule = id;
    option.setAttribute('aria-label', description);
    option.addEventListener('click', () => {
      const key = channel + 'Schedule';
      const current = selectedReminderOptions(channel);
      const offsets = current.includes(id) ? current.filter((value) => value !== id) : [...current, id];
      const eventPreferences = { ...state.eventPreferences, [key]: offsets };
      delete eventPreferences[channel];
      delete eventPreferences[channel + 'Days'];
      persist({ ...state, eventPreferences }, byId('account-status'));
      renderReminderPreferences();
    });
    byId(channel + '-offsets').append(option);
  }
}

const notificationHelp = byId('notification-help-button');
function setNotificationHelp(open) {
  notificationHelp.setAttribute('aria-expanded', String(open));
}
notificationHelp.addEventListener('click', () => {
  setNotificationHelp(notificationHelp.getAttribute('aria-expanded') !== 'true');
});
const notificationHelpArea = notificationHelp.parentElement;
notificationHelpArea.addEventListener('pointerenter', (event) => {
  if (event.pointerType === 'mouse') setNotificationHelp(true);
});
notificationHelpArea.addEventListener('pointerleave', (event) => {
  if (event.pointerType === 'mouse') setNotificationHelp(false);
});
notificationHelp.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') setNotificationHelp(false);
});
document.addEventListener('click', (event) => {
  if (!notificationHelpArea.contains(event.target)) setNotificationHelp(false);
});

const goalForm = byId('goal-form');
let goalIndex = null;
let editingSampleGoal = null;
const sampleGoalCompletion = { status: 'Completed', at: new Date().toISOString(), value: 7, target: 7 };
const sampleGoals = [
  { sampleId: 'frequency-example', type: 'frequency', target: 3, sampleProgress: 2 },
  { sampleId: 'timeframe-example', type: 'custom', target: 20, length: 30, sampleProgress: 8 },
  { sampleId: 'completed-example', type: 'streak', target: 7, sampleProgress: 7, finished: sampleGoalCompletion },
];
const goalTypes = new Map([
  ['recurring', ['Recurring chat count', 'Chats']],
  ['streak', ['Chat every day', 'Consecutive days']],
  ['lifetime', ['Lifetime chat count', 'Chats']],
  ['consistency', ['Chats per week', 'Chats per week', 'Consecutive weeks']],
  ['frequency', ['Witness on more days', 'Witnessing days per week']],
  ['custom', ['Chats in a set time', 'Chats', 'Days']],
]);
for (const [type, [label]] of goalTypes) {
  if (type !== 'lifetime') byId('goal-type').add(new Option(label, type));
}

function updateGoalFields() {
  const type = goalForm.elements.type.value;
  const [, targetLabel, lengthLabel] = goalTypes.get(type);
  byId('goal-target-label').textContent = targetLabel;
  if (type === 'frequency') goalForm.elements.target.max = 7;
  else goalForm.elements.target.removeAttribute('max');
  byId('goal-period-field').hidden = type !== 'recurring';
  byId('goal-length-field').hidden = !lengthLabel;
  const length = goalForm.elements.namedItem('length');
  length.required = Boolean(lengthLabel);
  length.disabled = !lengthLabel;
  byId('goal-unit-field').hidden = type !== 'consistency';
  const months = goalForm.elements.unit.value === 'months';
  byId('goal-length-label').textContent = type === 'consistency' && months ? 'Months' : lengthLabel ?? '';
  renderGoalStatement();
}
byId('goal-type').addEventListener('change', updateGoalFields);
goalForm.elements.unit.addEventListener('change', updateGoalFields);
goalForm.addEventListener('input', renderGoalStatement);
function goalRunWeeks(length, unit) {
  return unit === 'months' ? Math.max(1, Math.round(length * 52 / 12)) : length;
}
function renderGoalStatement() {
  const type = goalForm.elements.type.value;
  const target = Number(goalForm.elements.target.value);
  const length = Number(goalForm.elements.namedItem('length').value);
  const unit = goalForm.elements.unit.value;
  let statement = '';
  if (type === 'streak' && target) statement = 'Log a chat every day for ' + target + ' days in a row.';
  if (type === 'frequency' && target) {
    statement = 'Log at least one chat on ' + target + (target === 1 ? ' day' : ' different days') + ' each week.';
  }
  if (type === 'custom' && target && length) {
    statement = 'Log ' + chatCountLabel(target) + ' in the next ' + length + (length === 1 ? ' day.' : ' days.');
  }
  if (type === 'consistency' && target && length) {
    statement = 'Log ' + chatCountLabel(target) + ' each week for ' + length + ' ' + unit
      + (unit === 'months' ? ' (' + goalRunWeeks(length, unit) + ' weeks)' : '')
      + '. Miss a week and the run restarts.';
  }
  byId('goal-statement').textContent = statement;
}

function openGoalEditor(index = null, sample = null) {
  clearFormFieldErrors(goalForm);
  goalIndex = index;
  editingSampleGoal = sample;
  const goal = sample ?? (index === null ? undefined : state.goals[index]);
  const goalType = byId('goal-type');
  goalType.querySelector('[value="lifetime"]')?.remove();
  if (goal?.type === 'lifetime') goalType.add(new Option(goalTypes.get('lifetime')[0], 'lifetime'));
  goalForm.reset();
  for (const name of ['type', 'title', 'target', 'period', 'length', 'unit']) {
    if (goal?.[name] !== undefined) goalForm.elements.namedItem(name).value = goal[name];
  }
  byId('goal-editor-title').textContent = goal ? 'Edit personal goal' : 'Create a personal goal';
  byId('submit-goal').textContent = goal ? 'Save changes' : 'Create goal';
  byId('back-goal-type').hidden = Boolean(goal);
  byId('delete-goal').hidden = !goal;
  byId('delete-goal').textContent = 'Delete goal';
  byId('goal-form-status').textContent = '';
  byId('goal-presets').hidden = Boolean(goal);
  goalForm.hidden = !goal;
  byId('goal-type-field').hidden = false;
  updateGoalFields();
  goalEditor.showModal();
}
byId('create-goal').addEventListener('click', () => openGoalEditor());
let lastGoalChoice;
function showGoalForm(choice, type, target, length) {
  lastGoalChoice = choice;
  goalForm.reset();
  byId('goal-presets').hidden = true;
  goalForm.hidden = false;
  byId('goal-type-field').hidden = Boolean(type);
  if (type) {
    goalForm.elements.type.value = type;
    goalForm.elements.target.value = target;
    if (length) {
      goalForm.elements.namedItem('length').value = length;
      if (type === 'consistency') goalForm.elements.unit.value = 'months';
    }
  }
  updateGoalFields();
  (type ? goalForm.elements.target : goalForm.elements.type).focus();
}
byId('daily-goal-preset').addEventListener('click', (event) => showGoalForm(event.currentTarget, 'streak', 100));
byId('weekly-goal-preset').addEventListener('click', (event) => showGoalForm(event.currentTarget, 'consistency', 10, 6));
byId('frequency-goal-preset').addEventListener('click', (event) => showGoalForm(event.currentTarget, 'frequency', 3));
byId('timeframe-goal-preset').addEventListener('click', (event) => showGoalForm(event.currentTarget, 'custom', 20, 30));
byId('other-goal-types').addEventListener('click', (event) => showGoalForm(event.currentTarget));
byId('back-goal-type').addEventListener('click', () => {
  goalForm.hidden = true;
  byId('goal-presets').hidden = false;
  lastGoalChoice?.focus();
});
byId('delete-goal').addEventListener('click', (event) => {
  if (goalIndex === null && !editingSampleGoal) return;
  if (event.currentTarget.textContent === 'Delete goal') {
    event.currentTarget.textContent = 'Confirm delete';
    byId('goal-form-status').textContent = 'Delete this goal? Your chats will stay in your log.';
    return;
  }
  const updated = editingSampleGoal
    ? { sampleGoalEdits: { ...state.sampleGoalEdits, [editingSampleGoal.sampleId]: null } }
    : { goals: state.goals.filter((_, index) => index !== goalIndex) };
  if (!persist({ ...state, ...updated }, byId('goal-form-status'))) return;
  goalEditor.close();
  renderPersonalGoals();
});
goalForm.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!validateFormFields(goalForm)) return;
  const values = new FormData(goalForm);
  const type = values.get('type');
  const previous = goalIndex === null ? undefined : state.goals[goalIndex];
  const goal = {
    ...previous,
    id: previous?.id ?? crypto.randomUUID(),
    type,
    title: values.get('title').trim(),
    target: Number(values.get('target')),
    period: type === 'recurring' ? values.get('period') : undefined,
    length: goalTypes.get(type)[2] ? Number(values.get('length')) : undefined,
    unit: type === 'consistency' ? values.get('unit') : undefined,
    startedAt: previous?.startedAt ?? new Date().toISOString(),
  };
  const goals = [...(state.goals ?? [])];
  if (goalIndex === null) goals.push(goal);
  else goals[goalIndex] = goal;
  const updated = editingSampleGoal
    ? { sampleGoalEdits: { ...state.sampleGoalEdits, [editingSampleGoal.sampleId]: {
      ...editingSampleGoal, ...goal,
      sampleProgress: type === editingSampleGoal.type ? editingSampleGoal.sampleProgress : 0,
    } } }
    : { goals };
  const nextState = { ...state, ...updated };
  if (!persist(editingSampleGoal ? nextState : settleGoals(nextState, new Date(), false), byId('goal-form-status'))) return;
  goalEditor.close();
  renderPersonalGoals();
});

function goalWeekStart(date) {
  return shiftDays(date, -((date.getDay() + 6) % 7));
}

function personalGoalProgress(goal, now = new Date(), chats = state.chats) {
  const start = new Date(goal.startedAt);
  const dayKey = (date) => localDateTime(date).slice(0, 10);
  const firstDay = dayKey(start);
  const today = dayKey(now);
  const saved = chats.filter((chat) => chat.origin !== 'imported' && chat.occurredAt.slice(0, 10) <= today);
  if (goal.type === 'lifetime') return { value: saved.length, target: goal.target };

  const eligible = saved.filter((chat) =>
    chat.occurredAt.slice(0, 10) >= firstDay && new Date(chat.loggedAt ?? chat.occurredAt) >= start);
  const from = (date) => eligible.filter((chat) => chat.occurredAt.slice(0, 10) >= dayKey(date));
  const distinctDays = (chats) => new Set(chats.map((chat) => chat.occurredAt.slice(0, 10)));
  switch (goal.type) {
    case 'recurring': {
      const periodStart = {
        day: now,
        week: goalWeekStart(now),
        month: firstDayOfMonth(now),
        year: new Date(now.getFullYear(), 0, 1),
      };
      return { value: from(periodStart[goal.period]).length, target: goal.target };
    }
    case 'frequency':
      return { value: distinctDays(from(goalWeekStart(now))).size, target: goal.target };
    case 'custom': {
      const deadline = dayKey(shiftDays(start, goal.length));
      return { value: eligible.filter((chat) => chat.occurredAt.slice(0, 10) < deadline).length, target: goal.target };
    }
    case 'streak': {
      const days = distinctDays(eligible);
      let date = days.has(today) ? now : shiftDays(now, -1);
      let value = 0;
      while (days.has(dayKey(date))) {
        value += 1;
        date = shiftDays(date, -1);
      }
      return { value, target: goal.target };
    }
    case 'consistency': {
      let week = goalWeekStart(now);
      let value = 0;
      const weeklyChats = (startOfWeek) => {
        const fromDate = dayKey(startOfWeek);
        const until = dayKey(shiftDays(startOfWeek, 7));
        return eligible.filter((chat) => {
          const date = chat.occurredAt.slice(0, 10);
          return date >= fromDate && date < until;
        }).length;
      };
      const thisWeek = weeklyChats(week);
      if (thisWeek < goal.target) week = shiftDays(week, -7);
      while (dayKey(shiftDays(week, 7)) > firstDay && weeklyChats(week) >= goal.target) {
        value += 1;
        week = shiftDays(week, -7);
      }
      return { value, target: goalRunWeeks(goal.length, goal.unit), thisWeek };
    }
  }
}

function goalCycleKey(goal, now) {
  const period = goal.type === 'frequency' ? 'week' : goal.type === 'recurring' ? goal.period : null;
  if (!period) return '';
  const start = {
    day: now,
    week: goalWeekStart(now),
    month: firstDayOfMonth(now),
    year: new Date(now.getFullYear(), 0, 1),
  }[period];
  return goal.type + ':' + period + ':' + localDateTime(start).slice(0, 10);
}

function settleGoals(snapshot, now = new Date(), announce = true) {
  let changed = false;
  const announcements = [...(snapshot.goalAnnouncements ?? [])];
  const goals = (snapshot.goals ?? []).map((saved) => {
    const goal = saved.id ? saved : { ...saved, id: crypto.randomUUID() };
    if (goal !== saved) changed = true;
    if (goal.finished) return goal;
    const cycle = goalCycleKey(goal, now);
    if (cycle && goal.cycles?.[cycle]) return goal;
    const { value, target } = personalGoalProgress(goal, now, snapshot.chats);
    const deadline = goal.type === 'custom' ? shiftDays(new Date(goal.startedAt), goal.length) : null;
    if (deadline) deadline.setHours(0, 0, 0, 0);
    const completed = value >= target;
    if (!completed && !(deadline && now >= deadline)) return goal;
    changed = true;
    const outcome = { status: completed ? 'Completed' : 'Ended', at: (completed ? now : deadline).toISOString(), value, target };
    if (completed && announce) {
      const profile = snapshot.profile ?? {};
      const name = accountDisplayName(profile);
      announcements.unshift({
        id: 'goal-' + goal.id + (cycle ? '-' + cycle : ''),
        actor: name,
        title: name + ' completed a goal: ' + goalTypes.get(goal.type)[0],
        at: outcome.at,
        reactions: {},
      });
    }
    if (cycle) return { ...goal, cycles: { ...goal.cycles, [cycle]: outcome } };
    return { ...goal, finished: outcome };
  });
  return changed ? { ...snapshot, goals, goalAnnouncements: announcements } : snapshot;
}

function goalCompletionVisible(outcome, now) {
  return outcome.status === 'Completed' && now < shiftDays(new Date(outcome.at), 5);
}

function goalProgressRow(title, value, target, unit) {
  const progress = document.createElement('progress');
  progress.className = 'visually-hidden';
  progress.max = target;
  progress.value = Math.min(value, target);
  progress.setAttribute('aria-label', title + ' progress');
  const segments = element('div', '', 'goal-progress-segments');
  segments.setAttribute('aria-hidden', 'true');
  const segmentCount = 5;
  const filledSegments = progress.value / progress.max * segmentCount;
  for (let index = 0; index < segmentCount; index += 1) {
    const segment = document.createElement('span');
    const fill = Math.min(1, Math.max(0, filledSegments - index));
    segment.style.setProperty('--segment-fill', String(fill * 100) + '%');
    segments.append(segment);
  }
  const row = element('div', '', 'goal-progress-row');
  row.append(progress, segments, element('p', value + ' of ' + target + unit));
  return row;
}

function personalGoalTitle(goal) {
  return goal.title || goalTypes.get(goal.type)[0];
}

function renderGoalHistory(goals, now) {
  const rows = [];
  for (const goal of goals) {
    const title = personalGoalTitle(goal);
    if (goal.finished && !goalCompletionVisible(goal.finished, now)) {
      const { status, at, value, target } = goal.finished;
      rows.push(element('li', title + ' · ' + status + ' ' + dateFormatter.format(new Date(at)) + ' · ' + value + ' of ' + target));
    }
    const pastCycles = Object.values(goal.cycles ?? {}).filter((cycle) => !goalCompletionVisible(cycle, now));
    if (pastCycles.length) {
      rows.push(element('li', title + ' · ' + pastCycles.length + (pastCycles.length === 1 ? ' period completed' : ' periods completed')));
    }
  }
  byId('goal-history-list').replaceChildren(...rows);
  byId('goal-history').hidden = !rows.length;
}

function renderPersonalGoals() {
  const now = new Date();
  const goals = state.goals ?? [];
  const edits = state.sampleGoalEdits ?? {};
  const samples = sampleGoals.map((sample) => Object.hasOwn(edits, sample.sampleId) ? edits[sample.sampleId] : sample).filter(Boolean);
  const list = byId('personal-goal-list');
  list.replaceChildren();
  for (const [index, goal] of [...goals, ...samples].entries()) {
    if (goal.finished && !goalCompletionVisible(goal.finished, now)) continue;
    const sample = goal.sampleProgress !== undefined;
    const title = personalGoalTitle(goal);
    const [, targetLabel, lengthLabel] = goalTypes.get(goal.type);
    const lengthText = goal.type === 'consistency' && goal.unit === 'months' ? 'months' : lengthLabel?.toLowerCase();
    const suffix = goal.period ? ' per ' + goal.period : goal.length ? ' · ' + goal.length + ' ' + lengthText : '';
    const row = element('article', '', 'goal-row');
    const heading = element('div', '', 'account-team-header');
    const name = element('div', '', 'account-team-name');
    name.append(element('h3', title));
    if (!goal.finished) name.append(editButton('Edit goal: ' + title, () => {
      if (sample) openGoalEditor(null, goal);
      else openGoalEditor(index);
    }));
    heading.append(name);
    if (sample) heading.append(element('span', 'Sample', 'event-badge'));
    if (goal.finished) heading.append(element('span', 'Completed', 'event-badge goal-completed'));
    const { value, target, thisWeek } = sample
      ? { value: goal.sampleProgress, target: goal.type === 'consistency' ? goalRunWeeks(goal.length, goal.unit) : goal.target }
      : goal.finished ?? personalGoalProgress(goal, now);
    const unit = ['streak', 'frequency'].includes(goal.type) ? ' days' : goal.type === 'consistency' ? ' weeks' : '';
    row.append(heading, element('p', goal.target + ' ' + targetLabel.toLowerCase() + suffix), goalProgressRow(title, value, target, unit));
    if (thisWeek !== undefined) row.append(element('p', thisWeek + ' of ' + goal.target + ' chats this week'));
    const recentCycle = Object.values(goal.cycles ?? {}).at(-1);
    if (recentCycle && goalCompletionVisible(recentCycle, now)) {
      row.append(element('p', 'Period completed ' + dateFormatter.format(new Date(recentCycle.at))));
    }
    list.append(row);
  }
  renderGoalHistory(goals, now);
}

// Home visibility is a viewing preference. It never changes team membership or chat sharing.
function homeTeamIds() {
  const hidden = hostedTrackingHistory ? state.hostedTeamVisibility?.[hostedChatAccountId] ?? [] : [];
  const visible = accountTeamMemberships().filter((team) => hostedTrackingHistory ? !hidden.includes(team.id)
    : team.id === defaultGoWitnessTeam.id ? !state.hideCommunityOnHome : !team.hidden);
  return new Set(visible.length ? visible.map(({ id }) => id) : [defaultGoWitnessTeam.id]);
}

function homeTeamVisibilityButton(team, visibleTeams) {
  const shown = visibleTeams.has(team.id);
  const button = actionIconButton((shown ? 'Hide on Home: ' : 'Show on Home: ') + team.name,
    shown ? 'eye-off-icon' : 'eye-icon', () => {
      const current = homeTeamIds();
      const wasShown = current.has(team.id);
      if (wasShown && current.size === 1) return;
      if (hostedTrackingHistory) {
        const hidden = new Set(state.hostedTeamVisibility?.[hostedChatAccountId] ?? []);
        if (wasShown) hidden.add(team.id);
        else hidden.delete(team.id);
        if (persist({ ...state, hostedTeamVisibility: { ...state.hostedTeamVisibility, [hostedChatAccountId]: [...hidden] } },
          byId('account-status'))) {
          renderAccountTeams();
          renderHome();
        }
        return;
      }
      const teams = (state.teams ?? []).map((item) => item.id === team.id ? { ...item, hidden: wasShown } : item);
      const hideCommunityOnHome = team.id === defaultGoWitnessTeam.id ? wasShown : !current.has(defaultGoWitnessTeam.id);
      if (persist({ ...state, teams, hideCommunityOnHome }, byId('account-status'))) {
        renderAccountTeams();
        renderHome();
        const label = (wasShown ? 'Show on Home: ' : 'Hide on Home: ') + team.name;
        [...byId('account-team-list').querySelectorAll('button')].find((item) => item.getAttribute('aria-label') === label)?.focus();
        showAccountToast(team.name + (wasShown ? ' is now hidden' : ' is now visible'), 2000);
      }
    });
  button.classList.add('team-home-visibility');
  button.disabled = shown && visibleTeams.size === 1;
  return button;
}

function showsOnHome(record, visibleTeams) {
  return chatTeamIds(record).some((id) => visibleTeams.has(id));
}

function accountTeamRole(team) {
  if (!hostedTrackingHistory) return team.owner ? 'Owner' : team.admin ? 'Admin' : 'Member';
  return { admin: 'Admin', director: 'Director', super_admin: 'Super Admin', member: 'Member' }[team.role] ?? 'Member';
}

function renderAccountTeams() {
  const memberships = accountTeamMemberships();
  const visibleTeams = homeTeamIds();
  byId('add-team').disabled = hostedTrackingHistory
    ? !hostedTeamManagementAvailable || hostedTeamMutationPending
      || (hostedAccountProfile?.teams ? memberships.length >= teamLimit : Boolean(hostedAccountProfile?.team))
    : memberships.length >= teamLimit;
  const list = byId('account-team-list');
  list.replaceChildren();
  for (const team of memberships) {
    const card = element('article', '', 'account-team');
    const heading = element('div', '', 'account-team-header');
    const name = element('div', '', 'account-team-name');
    const title = element('h3', '');
    const details = element('button', team.name, 'inline-edit-action');
    details.type = 'button';
    details.setAttribute('aria-haspopup', 'dialog');
    details.addEventListener('click', () => openTeamDetails(team.id));
    title.append(details);
    name.append(title);
    if (team.primary) {
      const star = actionIcon('primary-team-star');
      star.classList.add('primary-team-star');
      name.append(star);
    }
    const controls = element('div', '', 'account-team-controls');
    controls.append(homeTeamVisibilityButton(team, visibleTeams));
    heading.append(name, controls);
    if (team.id === defaultGoWitnessTeam.id) {
      controls.append(element('span', 'All Users', 'event-badge'));
      const description = 'Every GoWitness user is a member of this team.';
      card.append(heading, element('p', visibleTeams.has(team.id) ? description : description + ' Hidden on Home.'));
      list.append(card);
      continue;
    }
    if (!hostedTrackingHistory || hostedAccountProfile?.teams) {
      name.append(editButton((team.owner ? 'Edit team: ' : 'Team options: ') + team.name, () => openTeamEditor(true, team)));
    }
    const role = accountTeamRole(team);
    controls.append(element('span', role, 'event-badge'));
    card.append(heading);
    if (team.description) card.append(element('p', team.description));
    card.append(element('p', [team.members + (team.members === 1 ? ' member' : ' members'), team.primary && 'Primary team', !visibleTeams.has(team.id) && 'Hidden on Home'].filter(Boolean).join(' · ')));
    const actions = element('div', '', 'form-actions');
    if (team.code) {
      card.append(element('p', 'Invite code: ' + team.code));
      const copy = actionIconButton('Copy Code', 'copy-icon', () => copyTeamInvite(team.code, 'Invite code copied'));
      actions.append(copy);
      if (showDesktopShareForTesting || isMobileDevice(navigator)) {
        actions.append(actionIconButton('Share Code', 'share-icon', () => shareTeamCode(team)));
      }
    }
    if (hostedTrackingHistory && hostedTeamManagementAvailable && !team.code
      && ['admin', 'director', 'super_admin'].includes(team.role)) {
      const invite = element('button', 'Create invite code', 'button outline');
      invite.type = 'button';
      invite.disabled = hostedTeamMutationPending;
      invite.addEventListener('click', () => createHostedTeamInvite(team));
      actions.append(invite);
    }
    if (actions.childElementCount) card.append(actions);
    list.append(card);
  }
}

async function createHostedTeamInvite(team) {
  if (hostedTeamMutationPending) return;
  hostedTeamMutationPending = true;
  renderAccountTeams();
  try {
    await hostedTrackingClient.teamInvite(team.id);
    await loadHostedAccountProfile();
    showAccountToast('Team invite code ready', 2000);
  } catch {
    byId('account-status').textContent = 'Could not create an invite code.';
  } finally {
    hostedTeamMutationPending = false;
    renderAccountTeams();
  }
}

async function copyTeamInvite(text, message) {
  try {
    await navigator.clipboard.writeText(text);
    showAccountToast(message, 2000);
  } catch {
    byId('account-status').textContent = 'Copy unavailable. The code is shown on the team card.';
  }
}

async function shareTeamCode(team) {
  const text = 'Join ' + team.name + ' on GoWitness with invite code ' + team.code + '.';
  if (typeof navigator.share !== 'function') {
    await copyTeamInvite(text, 'Invite message copied');
    return;
  }
  try {
    await navigator.share({
      title: 'GoWitness team invitation',
      text,
    });
  } catch (error) {
    if (error?.name !== 'AbortError') {
      byId('account-status').textContent = 'Sharing is unavailable. Use Copy Code instead.';
    }
  }
}

const teamDetails = byId('team-details');
let viewedTeamId;
const teamRemoval = byId('team-removal');
const confirmTeamRemoval = byId('confirm-team-removal');
const teamSuccessorField = byId('team-successor-field');
const teamSuccessorSelect = byId('team-removal-successor');
const teamConfirmationField = byId('team-confirmation-field');
const teamConfirmation = byId('team-removal-confirmation');
let pendingTeamAction;

function teamRole(team, member) {
  if (hostedTrackingHistory) return accountTeamRole(member);
  if (member.id === team.ownerId) return 'Owner';
  return member.adminSince ? 'Admin' : 'Member';
}

function canChangeTeamMember(team, member, action) {
  if (!team || team.id === defaultGoWitnessTeam.id || !member) return false;
  if (hostedTrackingHistory) {
    if (!hostedTeamManagementAvailable || member.id === hostedChatAccountId) return false;
    const director = ['director', 'super_admin'].includes(team.role);
    return (director && action === 'promote' && member.role === 'member')
      || (director && action === 'demote' && member.role === 'admin')
      || (action === 'remove' && ((director && ['admin', 'member'].includes(member.role))
        || (team.role === 'admin' && member.role === 'member')));
  }
  if (!(team.owner || team.admin)) return false;
  const role = teamRole(team, member);
  if (action === 'promote') return role === 'Member';
  if (action === 'demote') return team.owner && role === 'Admin';
  return action === 'remove' && (role === 'Member' || (team.owner && role === 'Admin'));
}

function showTeamAction(team, mode, target) {
  if (team.id === defaultGoWitnessTeam.id) return;
  const transfer = mode === 'transfer' || (mode === 'leave' && team.owner && team.members > 1);
  const phrase = mode === 'delete' ? 'delete team' : transfer ? 'TRANSFER OWNERSHIP' : '';
  const label = { delete: 'Delete team', leave: 'Leave team', transfer: 'Transfer ownership', remove: 'Remove member' }[mode];
  pendingTeamAction = { id: team.id, mode, transfer, phrase, owner: Boolean(team.owner), targetId: target?.id };
  byId('team-removal-title').textContent = label + '?';
  if (mode === 'delete') {
    byId('team-removal-description').textContent = 'Delete “' + team.name + '”? Personal chats stay in their logs.';
  } else if (transfer) {
    byId('team-removal-description').textContent = mode === 'leave'
      ? 'Choose who will own “' + team.name + '” after you leave.'
      : 'Choose who will own “' + team.name + '”. You’ll stay on as an admin.';
  } else {
    byId('team-removal-description').textContent = mode === 'remove'
      ? 'Remove ' + target.name + ' from “' + team.name + '”?'
      : 'You’ll leave “' + team.name + '”. Your personal chats will stay.';
  }
  teamSuccessorField.hidden = !transfer;
  teamSuccessorSelect.replaceChildren(new Option('Choose a member', ''),
    ...(transfer ? (team.teammates ?? []).map((member) => new Option(member.name, member.id)) : []));
  teamConfirmationField.hidden = !phrase;
  byId('team-confirmation-label').textContent = 'Type ' + phrase + ' to confirm';
  teamConfirmation.value = '';
  byId('team-removal-status').textContent = '';
  confirmTeamRemoval.textContent = label;
  updateTeamActionButton();
  teamRemoval.showModal();
}

function updateTeamActionButton() {
  if (!pendingTeamAction) return;
  const { transfer, phrase } = pendingTeamAction;
  confirmTeamRemoval.disabled = (transfer && !teamSuccessorSelect.value) ||
    Boolean(phrase && teamConfirmation.value !== phrase);
}

teamConfirmation.addEventListener('input', updateTeamActionButton);
teamSuccessorSelect.addEventListener('change', () => {
  teamConfirmation.value = '';
  updateTeamActionButton();
});

async function changeHostedTeamMember(teamId, memberId, action) {
  const team = accountTeamMemberships().find(({ id }) => id === teamId);
  const member = team?.teammates?.find(({ id }) => id === memberId);
  if (hostedTeamMutationPending || !canChangeTeamMember(team, member, action)) return;
  const status = byId(action === 'remove' ? 'team-removal-status' : 'team-details-status');
  hostedTeamMutationPending = true;
  confirmTeamRemoval.disabled = true;
  try {
    await hostedTrackingClient.manageTeamMember(teamId, memberId, action);
    await openHostedTeamRoster();
    if (teamRemoval.open) teamRemoval.close();
    byId('team-details-status').textContent = member.name + (
      action === 'remove' ? ' was removed from the team.' : action === 'promote' ? ' is now an admin.' : ' is now a member.');
    byId('team-details-roster').querySelector('h3')?.focus();
  } catch {
    status.textContent = 'Could not update this member. Check your team permissions and try again.';
  } finally {
    hostedTeamMutationPending = false;
    updateTeamActionButton();
    renderAccountTeams();
  }
}

async function openHostedTeamRoster() {
  await loadHostedAccountProfile();
  const team = accountTeamMemberships().find(({ id }) => id === viewedTeamId);
  if (teamDetails.open && team) renderTeamDetails(team);
}

function changeTeamMember(teamId, memberId, action) {
  if (hostedTrackingHistory) {
    void changeHostedTeamMember(teamId, memberId, action);
    return;
  }
  const teams = state.teams ?? [];
  const team = teams.find(({ id }) => id === teamId);
  const member = team?.teammates?.find(({ id }) => id === memberId);
  if (!canChangeTeamMember(team, member, action)) return false;
  const teammates = action === 'remove' ? team.teammates.filter(({ id }) => id !== memberId)
    : team.teammates.map((item) => item.id === memberId
      ? { ...item, adminSince: action === 'promote' ? new Date().toISOString() : undefined } : item);
  const updated = { ...team, teammates, members: team.members - Number(action === 'remove') };
  const status = byId(action === 'remove' ? 'team-removal-status' : 'team-details-status');
  if (!persist({ ...state, teams: teams.map((item) => item.id === teamId ? updated : item) }, status)) return false;
  if (teamRemoval.open) teamRemoval.close();
  renderTeamDetails(updated);
  renderAccountTeams();
  byId('team-details-status').textContent = member.name + (
    action === 'remove' ? ' was removed from the team.' : action === 'promote' ? ' is now an admin.' : ' is now a member.');
  byId('team-details-roster').querySelector('h3').focus();
  return true;
}

function openTeamDetails(teamId) {
  const team = accountTeamMemberships().find(({ id }) => id === teamId);
  if (!team) return;
  viewedTeamId = teamId;
  byId('team-details-status').textContent = '';
  renderTeamDetails(team);
  teamDetails.showModal();
  if (hostedTrackingHistory && teamId !== defaultGoWitnessTeam.id) void openHostedTeamRoster();
}

function renderTeamDetails(team) {
  const isDefault = team.id === defaultGoWitnessTeam.id;
  const teammates = team.teammates ?? (team.id === sampleInvitation.id ? sampleInviteRoster : []);
  const rosterTeam = team.id === sampleInvitation.id && !team.ownerId
    ? { ...team, ownerId: sampleInvitation.ownerId } : team;
  const count = isDefault ? sampleGroup.length : team.members ?? teammates.length + 1;
  byId('team-details-title').textContent = team.name;
  byId('team-details-count').textContent = hostedTrackingHistory && isDefault ? ''
    : count + (count === 1 ? ' member' : ' members') + (isDefault ? ' in this preview' : '');
  byId('team-details-description').textContent = isDefault
    ? 'Every GoWitness user belongs to this team.' + (hostedTrackingHistory ? '' : ' Its roster here uses sample members.')
    : team.description ?? '';
  byId('team-details-transfer').hidden = !team.owner || !teammates.length;
  const history = byId('team-geographic-achievements');
  const awards = (state.geographicAchievements ?? []).filter(({ teamId }) => teamId === team.id);
  history.hidden = awards.length === 0;
  history.open = false;
  history.querySelector('ul').replaceChildren(...awards.reverse().map(({ title, at }) =>
    element('li', title + ' · ' + dateFormatter.format(new Date(at)))));

  const roster = byId('team-details-roster');
  roster.replaceChildren();
  if (isDefault && !hostedTrackingHistory) {
    renderCommunityRoster(roster);
    return;
  }
  const heading = element('h3', hostedTrackingHistory && (isDefault || !hostedTeamManagementAvailable) ? 'Your membership' : 'Team members');
  heading.tabIndex = -1;
  const list = element('ul', '', 'team-roster');
  const ownRole = accountTeamRole(team);
  for (const [member, role] of [
    [{ name: (hostedTrackingHistory ? hostedAccountProfile?.name || 'You' : accountDisplayName(state.profile ?? {})) + ' (you)' }, ownRole],
    ...teammates.map((item) => [item, teamRole(rosterTeam, item)]),
  ]) {
    const row = element('li', '', 'team-roster-row');
    const label = element('div', '', 'account-team-name');
    label.append(element('span', member.name), element('span', role, 'event-badge'));
    row.append(label);
    if (member.id) {
      const actions = element('div', '', 'team-roster-actions');
      for (const [action, label, icon] of [
        ['promote', 'Make admin', 'team-promote-icon'],
        ['demote', 'Remove admin role', 'team-demote-icon'],
        ['remove', 'Remove from team', 'team-remove-icon'],
      ]) {
        if (!canChangeTeamMember(team, member, action)) continue;
        const button = actionIconButton(label + ': ' + member.name, icon, () => {
          if (action === 'remove') showTeamAction(team, action, member);
          else changeTeamMember(team.id, member.id, action);
        });
        if (action === 'remove') button.classList.add('team-removal-action');
        actions.append(button);
      }
      if (actions.childElementCount) row.append(actions);
    }
    list.append(row);
  }
  roster.append(heading, list);
}

function renderCommunityRoster(roster) {
  const heading = element('h3', 'Team leadership');
  const leaders = element('ul', '', 'team-roster');
  for (const [name, role] of [
    [defaultTeamSampleOwner, 'Owner'],
    ...[...defaultTeamSampleAdmins].map((admin) => [admin, 'Admin']),
  ]) {
    const row = element('li', '', 'team-roster-row');
    const label = element('div', '', 'account-team-name');
    label.append(element('span', sampleProfiles.get(name).displayName), element('span', role, 'event-badge'));
    row.append(label);
    leaders.append(row);
  }

  const members = [
    { displayName: accountDisplayName(state.profile ?? {}) + ' (you)', username: previewUsername },
    ...sampleGroup.slice(1)
      .filter((name) => name !== defaultTeamSampleOwner && !defaultTeamSampleAdmins.has(name))
      .map((name) => sampleProfiles.get(name)),
  ].sort((first, second) => first.displayName.localeCompare(second.displayName));
  const disclosure = element('details', '', 'community-member-disclosure');
  const summary = element('summary', 'Members (' + members.length + ')');
  const label = element('label', 'Search members');
  const search = element('input', '');
  search.type = 'search';
  search.autocomplete = 'off';
  label.append(search);
  const list = element('ul', '', 'team-roster community-member-list');
  list.tabIndex = 0;
  list.setAttribute('aria-label', 'Community members');
  const empty = element('p', 'No members match your search.', 'empty');
  empty.setAttribute('role', 'status');

  function renderMembers() {
    const query = search.value.trim().replace(/^@/, '').toLocaleLowerCase();
    const matches = members.filter(({ displayName, username }) =>
      displayName.toLocaleLowerCase().includes(query) || username.toLocaleLowerCase().includes(query));
    list.replaceChildren(...matches.map(({ displayName, username }) => {
      const row = element('li', '', 'team-roster-row');
      row.append(element('span', displayName), element('small', '@' + username, 'empty'));
      return row;
    }));
    list.scrollTop = 0;
    list.hidden = !matches.length;
    empty.hidden = Boolean(matches.length);
  }

  disclosure.addEventListener('toggle', () => {
    if (disclosure.open) renderMembers();
  });
  search.addEventListener('input', renderMembers);
  empty.hidden = true;
  disclosure.append(summary, label, list, empty);
  roster.append(heading, leaders, disclosure);
}

byId('team-details-transfer').addEventListener('click', () => {
  const team = state.teams?.find(({ id }) => id === viewedTeamId);
  if (team?.owner && team.teammates?.length) showTeamAction(team, 'transfer');
});

confirmTeamRemoval.addEventListener('click', () => {
  if (hostedTrackingHistory) {
    if (pendingTeamAction?.mode === 'remove' && !confirmTeamRemoval.disabled) {
      void changeHostedTeamMember(pendingTeamAction.id, pendingTeamAction.targetId, 'remove');
    }
    return;
  }
  const teams = state.teams ?? [];
  const team = teams.find(({ id }) => id === pendingTeamAction?.id);
  if (!team || confirmTeamRemoval.disabled || Boolean(team.owner) !== pendingTeamAction.owner) return;
  const { mode, transfer, phrase, targetId } = pendingTeamAction;
  if (phrase && teamConfirmation.value !== phrase) return;
  if (mode === 'remove') {
    changeTeamMember(team.id, targetId, mode);
    return;
  }
  if ((mode === 'delete' || transfer) && !team.owner) return;
  const status = byId('team-removal-status');
  if (mode === 'leave' && team.owner && team.members > 1 && !transfer) return;
  const successor = transfer ? team.teammates?.find(({ id }) => id === teamSuccessorSelect.value) : undefined;
  if (transfer && !successor) {
    status.textContent = 'Choose a current team member.';
    return;
  }

  const transferredTeams = { ...state.transferredTeams };
  let updatedTeam;
  if (successor) {
    const teammates = team.teammates.map((member) => member.id === successor.id
      ? { ...member, adminSince: member.adminSince ?? new Date().toISOString() } : member);
    const transferred = {
      id: team.id, name: team.name, description: team.description, code: team.code,
      members: team.members - 1, ownerId: successor.id, teammates,
    };
    transferredTeams[team.id] = transferred;
    if (mode === 'transfer') updatedTeam = {
      ...team, owner: false, admin: true, teammates, ownerId: successor.id,
    };
  } else if (mode === 'delete' || team.members <= 1) {
    delete transferredTeams[team.id];
  } else if (team.ownerId) {
    transferredTeams[team.id] = {
      id: team.id, name: team.name, description: team.description, code: team.code,
      ownerId: team.ownerId, teammates: team.teammates, members: team.members - 1,
    };
  }

  let remaining = updatedTeam
    ? teams.map((item) => item.id === team.id ? updatedTeam : item)
    : teams.filter(({ id }) => id !== team.id);
  if (!updatedTeam && remaining.length && team.primary) {
    const primary = remaining.find((item) => !item.hidden) ?? remaining[0];
    remaining = remaining.map((item) => ({ ...item, primary: item.id === primary.id }));
  }
  if (!persist({ ...state, transferredTeams, teams: remaining }, status)) return;
  teamRemoval.close();
  teamEditor.close();
  renderAccountTeams();
  byId('account-status').textContent = '';
  if (teamDetails.open && viewedTeamId === team.id) {
    if (updatedTeam) {
      renderTeamDetails(updatedTeam);
      byId('team-details-roster').querySelector('h3').focus();
    } else teamDetails.close();
  }
  if (!teamDetails.open) byId('add-team').focus();
  showAccountToast({ delete: 'Team deleted', leave: 'Team left', transfer: 'Ownership transferred' }[mode], 2000, teamDetails);
});

const teamForm = byId('team-form');
let creatingTeam;
let editedTeam;

function normalizeInviteCode(value) {
  return value.replace(/[^a-z0-9]/gi, '').toUpperCase().slice(0, 6);
}

function openTeamEditor(create, team = null) {
  if (hostedTrackingHistory && (!hostedTeamManagementAvailable
    || (!hostedAccountProfile?.teams && (create || team || hostedAccountProfile?.team)))) return;
  if (team?.id === defaultGoWitnessTeam.id || (!team && accountTeamMemberships().length >= teamLimit)) return;
  clearFormFieldErrors(teamForm);
  creatingTeam = create;
  editedTeam = team;
  const memberOnly = Boolean(team && (hostedTrackingHistory || !team.owner));
  byId('team-editor-title').textContent = team ? (memberOnly ? 'Team options' : 'Edit team') : create ? 'Create a Team' : 'Join a Team';
  const submit = byId('team-submit');
  submit.hidden = memberOnly;
  submit.disabled = !create;
  submit.textContent = team ? 'Save changes' : create ? 'Create team' : 'Join Team';
  byId('back-from-team-editor').textContent = create ? 'Cancel' : 'Back';
  const switchMode = byId('switch-team-mode');
  switchMode.hidden = Boolean(team) || (hostedTrackingHistory && !hostedAccountProfile?.teams);
  switchMode.textContent = create ? 'Join a Team' : 'Create a Team';
  byId('team-form-status').textContent = '';
  const fields = byId('team-editor-fields');
  fields.replaceChildren();
  const removals = byId('team-editor-removals');
  removals.replaceChildren();
  removals.hidden = !team;
  if (team && hostedTrackingHistory) {
    if (team.primary) fields.append(element('p', 'Primary team', 'empty'));
    else {
      const makePrimary = element('button', 'Make primary team', 'button outline');
      makePrimary.type = 'button';
      makePrimary.addEventListener('click', async () => {
        makePrimary.disabled = true;
        try {
          await hostedTrackingClient.makePrimaryTeam(team.id);
          await loadHostedAccountProfile();
          if (!hostedAccountProfile?.teams?.some((item) => item.id === team.id && item.primary)) {
            throw new Error('Primary team could not be confirmed');
          }
          teamEditor.close();
          renderHome();
          showAccountToast(team.name + ' is now your primary team', 2000);
        } catch {
          byId('team-form-status').textContent = 'Could not confirm the primary team. Try again.';
        } finally {
          makePrimary.disabled = false;
        }
      });
      removals.append(makePrimary);
    }
  } else if (team) {
    const actions = [['leave', 'Leave team']];
    if (team.owner) {
      if (team.members > 1) actions.unshift(['transfer', 'Transfer ownership']);
      actions.push(['delete', 'Delete team']);
    }
    for (const [mode, label] of actions) {
      const remove = element('button', label, 'text-button team-removal-action');
      remove.type = 'button';
      remove.addEventListener('click', () => showTeamAction(state.teams.find(({ id }) => id === team.id), mode));
      removals.append(remove);
    }
  }
  if (memberOnly) {
    fields.append(element('p', team.name));
    teamEditor.showModal();
    return;
  }
  const label = element('label', create ? 'Team name' : 'Invite code');
  const input = document.createElement('input');
  input.name = create ? 'name' : 'code';
  input.required = true;
  if (create) input.placeholder = 'Michigan Team';
  if (team) input.value = team.name;
  if (!create) {
    input.autocapitalize = 'characters';
    input.spellcheck = false;
    input.setAttribute('aria-describedby', 'team-form-status');
    input.addEventListener('input', () => {
      const code = normalizeInviteCode(input.value);
      if (code !== input.value) {
        const cursor = normalizeInviteCode(input.value.slice(0, input.selectionStart)).length;
        input.value = code;
        input.setSelectionRange(cursor, cursor);
      }
      submit.disabled = code.length !== 6;
      input.removeAttribute('aria-invalid');
      byId('team-form-status').textContent = '';
    });
  }
  label.append(input);
  fields.append(label);
  if (create) {
    const description = element('label', 'Description');
    const textarea = document.createElement('textarea');
    textarea.name = 'description';
    textarea.rows = 3;
    textarea.placeholder = 'Southeastern Michigan Group';
    if (team) textarea.value = team.description ?? '';
    description.append(textarea);
    fields.append(description);
    if (!team && !hostedTrackingHistory) {
      const sample = element('label', '', 'team-sample-option');
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.name = 'sampleTeammates';
      sample.append(checkbox, 'Add sample teammates');
      fields.append(sample);
    }
  } else if (!hostedTrackingHistory) {
    fields.append(element('p', 'Test invite code: ' + sampleInvitation.code, 'empty'));
  }
  if (!teamEditor.open) teamEditor.showModal();
  input.focus();
}

byId('add-team').addEventListener('click', () => openTeamEditor(false));
byId('switch-team-mode').addEventListener('click', () => openTeamEditor(!creatingTeam));
byId('back-from-team-editor').addEventListener('click', () => teamEditor.close());
teamForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (editedTeam && !editedTeam.owner) return;
  if (!validateFormFields(teamForm)) return;
  const teams = state.teams ?? [];
  const values = new FormData(teamForm);
  const status = byId('team-form-status');
  if (hostedTrackingHistory) {
    if (editedTeam || hostedTeamMutationPending || !hostedTeamManagementAvailable) return;
    const submit = byId('team-submit');
    hostedTeamMutationPending = true;
    submit.disabled = true;
    try {
      const result = creatingTeam
        ? (await hostedTrackingClient.createTeam(values.get('name').trim(), values.get('description').trim()), 'created')
        : await hostedTrackingClient.joinTeam(normalizeInviteCode(values.get('code')));
      if (result === 'joined' || result === 'created') {
        await loadHostedAccountProfile();
        teamEditor.close();
        showAccountToast(result === 'created' ? 'Team created' : 'Successfully joined team', 2000);
        void loadHostedChatHistory();
      } else {
        status.textContent = {
          invalid: 'This team invite code is invalid or has expired.',
          already_assigned: 'You already belong to this team.',
          rate_limited: 'Too many attempts. Try again in 15 minutes.',
        }[result] ?? 'Could not join this team.';
      }
    } catch {
      status.textContent = creatingTeam ? 'Could not create this team. Try again.' : 'Could not join this team. Try again.';
    } finally {
      hostedTeamMutationPending = false;
      submit.disabled = false;
      renderAccountTeams();
    }
    return;
  }
  if (!editedTeam && accountTeamMemberships().length >= teamLimit) {
    status.textContent = 'You have reached the five-team limit.';
    return;
  }
  let team;
  if (creatingTeam) {
    const name = values.get('name').trim();
    if (!name) {
      status.textContent = 'Enter a team name.';
      return;
    }
    if (editedTeam) {
      const updated = teams.map((item) => item.id === editedTeam.id && item.owner
        ? { ...item, name, description: values.get('description').trim() }
        : item);
      if (!persist({ ...state, teams: updated }, status)) return;
      teamEditor.close();
      renderAccountTeams();
      showAccountToast('Team updated', 2000);
      return;
    }
    const id = crypto.randomUUID();
    let code = id.slice(0, 6).toUpperCase();
    const usedCodes = new Set([sampleInvitation, ...teams, ...Object.values(state.transferredTeams ?? {})].map((item) => item.code));
    while (usedCodes.has(code)) code = crypto.randomUUID().slice(0, 6).toUpperCase();
    const teammates = values.has('sampleTeammates') ? [
      { id: 'alex', name: 'Alex Bennett', joinedAt: shiftDays(new Date(), -10).toISOString() },
      { id: 'jamie', name: 'Jamie Turner', joinedAt: shiftDays(new Date(), -8).toISOString(), adminSince: shiftDays(new Date(), -6).toISOString() },
      { id: 'taylor', name: 'Taylor Reed', joinedAt: shiftDays(new Date(), -9).toISOString(), adminSince: shiftDays(new Date(), -3).toISOString() },
    ] : [];
    team = { id, code, name, description: values.get('description').trim(), members: teammates.length + 1, owner: true, admin: true, teammates };
  } else {
    const input = teamForm.elements.code;
    const code = normalizeInviteCode(input.value);
    if (code.length !== 6) return;
    const invitation = [sampleInvitation, ...Object.values(state.transferredTeams ?? {})].find((item) => item.code === code);
    if (!invitation || teams.some((item) => item.id === invitation.id)) {
      status.textContent = (invitation ? 'You’re already a member of this team.' : 'That invite code doesn’t match a team.')
        + ' Edit the code or go back.';
      input.setAttribute('aria-invalid', 'true');
      input.focus();
      input.select();
      return;
    }
    team = { ...invitation, members: invitation.members + 1, owner: false };
  }
  team.primary = !teams.length;
  if (!persist({ ...state, teams: [...teams, team] }, status)) return;
  teamEditor.close();
  renderAccountTeams();
  byId('account-status').textContent = creatingTeam ? 'Team created.' : '';
  if (!creatingTeam) showAccountToast('Successfully joined team', 2000);
});

for (const button of document.querySelectorAll('[data-close-account-dialog]')) {
  button.addEventListener('click', () => button.closest('dialog').close());
}

function editButton(label, edit) {
  return actionIconButton(label, 'edit-icon', edit);
}

function actionIconButton(label, symbol, action) {
  const button = element('button', '', 'icon-button action-icon');
  button.type = 'button';
  button.setAttribute('aria-label', label);
  button.title = label;
  button.append(actionIcon(symbol));
  button.addEventListener('click', action);
  return button;
}

function actionIcon(symbol) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('aria-hidden', 'true');
  const icon = document.createElementNS(svg.namespaceURI, 'use');
  icon.setAttribute('href', '#' + symbol);
  svg.append(icon);
  return svg;
}

// Sample outings and local RSVP choices
function makeSampleEvents(now) {
  const daysUntilSaturday = (6 - now.getDay() + 7) % 7 || 7;
  const first = shiftDays(now, daysUntilSaturday);
  first.setHours(10, 0, 0, 0);
  const second = shiftDays(first, 7);
  second.setHours(14, 30, 0, 0);
  return [
    {
      id: 'market-square',
      title: 'Market Square outreach',
      start: first,
      location: 'Market Square · Main entrance',
      organizer: 'Alex',
      confirmed: true,
      description: 'Meet at the main entrance to pair up before heading out.',
      responses: { Going: ['Alex', 'Casey'], Maybe: ['Morgan'], 'Not Going': ['Sam'] },
    },
    {
      id: 'riverside-park',
      title: 'Riverside Park outreach',
      start: second,
      location: 'Riverside Park · Picnic shelter',
      organizer: 'Jordan',
      confirmed: false,
      description: 'Meet at the picnic shelter. We’ll confirm the plan closer to the date.',
      responses: { Going: ['Jordan', 'Jamie'], Maybe: ['Riley', 'Taylor'], 'Not Going': [] },
    },
  ];
}

function invitedEventTeams(event) {
  return event?.teamIds ?? [defaultGoWitnessTeam.id];
}

function storedEvents() {
  return [
    ...sampleEvents.map((event) => Object.hasOwn(state.sampleEventEdits ?? {}, event.id) ? state.sampleEventEdits[event.id] : event).filter(Boolean),
    ...(state.events ?? []),
  ];
}

function audienceEvents() {
  const membershipIds = new Set(accountTeamMemberships().map(({ id }) => id));
  return storedEvents().filter((event) => invitedEventTeams(event).some((id) => membershipIds.has(id)));
}

function availableEvents() {
  return audienceEvents().filter((event) => !event.cancellation);
}

function eventStartDay(event) {
  if (event.eventTimeZone) {
    try {
      const parts = new Intl.DateTimeFormat('en', { timeZone: event.eventTimeZone,
        year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(event.start));
      const value = (type) => parts.find((part) => part.type === type).value;
      return [value('year'), value('month'), value('day')].join('-');
    } catch {
      return new Date(event.start).toISOString().slice(0, 10);
    }
  }
  return localDateTime(new Date(event.start)).slice(0, 10);
}

function eventOccursOn(event, day) {
  const startDay = eventStartDay(event);
  return startDay <= day && day <= (event.endDate || startDay);
}

function eventEndBoundary(event) {
  const finalDay = event.endDate || eventStartDay(event);
  // Midnight is exclusive, so the full 11:59 PM minute still counts.
  return new Date(finalDay + 'T24:00').getTime();
}

function eventIsUpcoming(event, now) {
  return now.getTime() < eventEndBoundary(event);
}

function eventCoordinates(value) {
  const match = /^([+-]?\d{1,3}(?:\.\d+)?)\s*,\s*([+-]?\d{1,3}(?:\.\d+)?)$/.exec(value.trim());
  if (!match || Math.abs(Number(match[1])) > 90 || Math.abs(Number(match[2])) > 180) return '';
  return match[1] + ',' + match[2];
}

function displayEventLocation(value) {
  const coordinates = eventCoordinates(value);
  if (!coordinates) return value;
  const [latitude, longitude] = coordinates.split(',').map(Number);
  const degrees = (number, positive, negative) =>
    Math.abs(number).toFixed(3) + '° ' + (number < 0 ? negative : positive);
  return degrees(latitude, 'N', 'S') + ', ' + degrees(longitude, 'E', 'W');
}

function formatEventAddress(address) {
  const coordinates = eventCoordinates(address);
  if (coordinates) return coordinates;
  const formatted = address.trim().replace(/\p{L}+/gu, (word) => {
    if (/^(?:NE|NW|SE|SW|PO)$/i.test(word)) return word.toUpperCase();
    const rest = word.slice(1);
    return word[0].toLocaleUpperCase() + (word === word.toUpperCase() ? rest.toLocaleLowerCase() : rest);
  });
  // Recognize postal codes in the state position so "St." remains a street suffix.
  return formatted.replace(/([ ·])((?:AL|AK|AZ|AR|CA|CO|CT|DE|DC|FL|GA|HI|ID|IL|IN|IA|KS|KY|LA|ME|MD|MA|MI|MN|MS|MO|MT|NE|NV|NH|NJ|NM|NY|NC|ND|OH|OK|OR|PA|RI|SC|SD|TN|TX|UT|VT|VA|WA|WV|WI|WY))(?=\.?\s*(?:\d{5})?\.?$)/i,
    (_, separator, stateCode) => separator + stateCode.toUpperCase());
}

function formatEventDateRange(start, endDate) {
  const end = new Date(endDate + 'T12:00');
  const weekday = eventDateFormatter.formatToParts(start).find(({ type }) => type === 'weekday').value;
  const formatter = start.getFullYear() === end.getFullYear() ? eventRangeFormatter : dateFormatter;
  const range = formatter.formatRange(start, end).replace(/\s*[–—]\s*/u, '-');
  return { weekday, range };
}

// Calendar providers receive a snapshot of the scheduled start as a UTC instant.
function eventCalendarSnapshot(event, rsvp, baseUrl) {
  if (!event.start) return null;
  const start = new Date(event.start);
  if (!Number.isFinite(start.getTime())) return null;
  const url = new URL(baseUrl);
  url.hash = 'events?' + new URLSearchParams({ event: event.id });
  const end = new Date(start.getTime() + 3 * 60 * 60 * 1000);
  const location = event.location?.trim();
  const organizer = event.organizer && partnerProfile(event.organizer).displayName;
  const notes = [
    location && 'Location: ' + location,
    organizer && 'Organized by: ' + organizer,
    rsvp && 'Your RSVP: ' + rsvp,
    event.description?.trim(),
    event.instructions?.trim() && 'Instructions: ' + event.instructions.trim(),
    'GoWitness event: ' + url.href,
  ].filter(Boolean).join('\n');
  return { title: event.title, start, end, location: event.address?.trim() || location || '', notes, url };
}

function calendarUtc(date) {
  return date.toISOString().replace(/[-:]|\.\d+/g, '');
}

function icalText(value) {
  return value.replaceAll('\\', '\\\\').replace(/\r\n|\r|\n/g, '\\n').replace(/[,;]/g, '\\$&');
}

function foldCalendarLine(line) {
  const encoder = new TextEncoder();
  let result = '';
  let length = 0;
  for (const character of line) {
    const size = encoder.encode(character).length;
    if (length + size > 75) {
      result += '\r\n ';
      length = 1;
    }
    result += character;
    length += size;
  }
  return result;
}

function calendarFile(snapshot, stamp = new Date()) {
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//GoWitness//Event Export//EN',
    'BEGIN:VEVENT', 'UID:' + snapshot.url.href, 'DTSTAMP:' + calendarUtc(stamp),
    'DTSTART:' + calendarUtc(snapshot.start), 'DTEND:' + calendarUtc(snapshot.end),
    'SUMMARY:' + icalText(snapshot.title), snapshot.location && 'LOCATION:' + icalText(snapshot.location),
    'DESCRIPTION:' + icalText(snapshot.notes), 'URL:' + snapshot.url.href,
    'END:VEVENT', 'END:VCALENDAR',
  ].filter(Boolean).map(foldCalendarLine).join('\r\n') + '\r\n';
}

const eventCalendarExport = byId('event-calendar-export');
let calendarDownloadUrl;
function openEventCalendarExport(event) {
  const snapshot = eventCalendarSnapshot(event, eventRsvp(event), location.href);
  byId('event-calendar-export-status').textContent = snapshot ? '' : 'This event has no scheduled date and time.';
  const options = byId('event-calendar-export-options');
  options.hidden = !snapshot;
  if (snapshot) {
    calendarDownloadUrl = URL.createObjectURL(new Blob([calendarFile(snapshot)], { type: 'text/calendar;charset=utf-8' }));
    for (const link of options.querySelectorAll('[download]')) link.href = calendarDownloadUrl;
    const google = new URL('https://calendar.google.com/calendar/render');
    google.search = new URLSearchParams({
      action: 'TEMPLATE', text: snapshot.title, dates: calendarUtc(snapshot.start) + '/' + calendarUtc(snapshot.end),
      location: snapshot.location, details: snapshot.notes,
    });
    byId('event-calendar-google').href = google.href;
  }
  eventCalendarExport.showModal();
}
eventCalendarExport.addEventListener('close', () => {
  if (calendarDownloadUrl) URL.revokeObjectURL(calendarDownloadUrl);
  calendarDownloadUrl = undefined;
});

function eventLocationText(location, address) {
  return [location.trim(), address?.trim()].filter(Boolean).join('\n');
}

async function copyEventMeetingDetails(text, label, dialog) {
  if (!text.trim()) return;
  try {
    await navigator.clipboard.writeText(text);
    showAccountToast(label + ' copied', 2000, dialog);
  } catch {
    showAccountToast('Could not copy the ' + label.toLowerCase(), 2000, dialog);
  }
}

async function openEventDirections(address) {
  const coordinates = eventCoordinates(address);
  const destination = encodeURIComponent(coordinates || address);
  const iosVersion = /(?:CPU (?:iPhone )?OS|iPhone OS) (\d+)[_.](\d+)/i.exec(navigator.userAgent);
  const olderIOS = iosVersion && (Number(iosVersion[1]) < 18 ||
    (Number(iosVersion[1]) === 18 && Number(iosVersion[2]) < 4));
  const appleDirections = olderIOS
    ? 'https://maps.apple.com/?dirflg=d&daddr=' + destination
    : 'https://maps.apple.com/directions?mode=driving&start=0&destination=' + destination;
  const maps = [
    ['apple', 'Apple Maps', appleDirections],
    ['google', 'Google Maps', 'https://www.google.com/maps/dir/?api=1&dir_action=navigate&destination=' + destination],
    ['waze', 'Waze', 'https://www.waze.com/ul?navigate=yes&' + (coordinates ? 'll=' : 'q=') + destination],
  ];
  const nativeMaps = window.webkit?.messageHandlers?.goWitnessMaps;
  let installed;
  try {
    installed = await nativeMaps?.postMessage({ action: 'list' });
  } catch {
    // Browser links remain available if the native host cannot answer.
  }
  const options = byId('event-directions-options');
  options.replaceChildren();
  for (const [id, label, url] of maps) {
    if (Array.isArray(installed) ? !installed.includes(id) : id === 'apple' && /Android/i.test(navigator.userAgent)) continue;
    const link = element('a', label, 'button outline');
    link.href = url;
    link.addEventListener('click', (event) => {
      eventDirections.close();
      if (!Array.isArray(installed)) return;
      event.preventDefault();
      nativeMaps.postMessage({ action: 'open', id, address: coordinates || address, isCoordinates: Boolean(coordinates) }).then((opened) => {
        if (!opened) window.location.assign(url);
      }).catch(() => window.location.assign(url));
    });
    options.append(link);
  }
  if (!options.childElementCount) options.append(element('p', 'No supported map apps are installed.'));
  const copyAddress = byId('event-directions-address');
  const label = coordinates ? 'Coordinates' : 'Address';
  const displayed = displayEventLocation(address);
  copyAddress.textContent = displayed;
  copyAddress.title = 'Copy ' + label.toLowerCase();
  copyAddress.setAttribute('aria-label', copyAddress.title + ': ' + displayed);
  copyAddress.onclick = () => copyEventMeetingDetails(address, label, eventDirections);
  if (!eventDirections.open) eventDirections.showModal();
}

const eventHour = 60 * 60 * 1000;
const upcomingEventWindow = 48 * eventHour;

function eventUrgencyBounds(event) {
  const start = new Date(event.start).getTime();
  return { start, begins: start - upcomingEventWindow, ends: eventEndBoundary(event) };
}

function eventCountdown(remaining) {
  if (remaining <= 0) return { label: 'Happening now', refreshIn: Infinity };
  const hours = Math.floor(remaining / eventHour);
  if (!hours) return { label: 'In less than an hour', refreshIn: remaining };
  return {
    label: 'In ' + hours + (hours === 1 ? ' hour' : ' hours'),
    refreshIn: remaining % eventHour + 1,
  };
}

function urgencyReviewEvents(now) {
  if (!showEventUrgencySamples) return [];
  const today = new Date(now);
  const lastMoment = new Date(now);
  lastMoment.setHours(23, 59, 59, 999);
  today.setTime(Math.min(now.getTime() + 60 * 60 * 1000, lastMoment.getTime()));
  const tomorrow = shiftDays(now, 1);
  const samples = [
    [today, 'Today', 'Going', true],
    [tomorrow, 'Tomorrow', showAttendingSamples ? 'Going' : 'Maybe', true],
  ];
  if (showAttendingSamples) {
    samples.push(
      [new Date(now.getTime() + 6 * eventHour), 'Downtown', 'Not Going', false],
      [new Date(now.getTime() + 18 * eventHour), 'Library Plaza', 'Maybe', false],
      [new Date(now.getTime() + 60 * eventHour), 'Riverside', 'Not Going', true],
    );
  }
  return samples.map(([start, label, rsvp, confirmed]) => ({
    id: 'urgency-preview-' + label.toLowerCase().replaceAll(' ', '-'),
    title: 'Sample · ' + label + ' outreach',
    start,
    endDate: localDateTime(start).slice(0, 10),
    location: 'Market Square · Main entrance',
    organizer: 'Alex',
    confirmed,
    reviewRsvp: rsvp,
  }));
}

function canceledReviewEvents(now) {
  if (!new URLSearchParams(location.search).has('canceled-event-samples')) return [];
  return [
    ['Market Square outreach', 'Market Square', 'Alex', -3, 2],
    ['Riverside park outreach', 'Riverside Park', 'Jordan', -2, 4],
    ['Library Plaza outreach', 'Library Plaza', 'Morgan', -1, 6],
    ['Downtown weekend outreach', 'Station Square', 'Taylor', 0, 8],
  ].map(([title, location, organizer, canceledDays, startDays], index) => {
    const start = shiftDays(now, startDays);
    start.setHours(10, 0, 0, 0);
    const at = shiftDays(now, canceledDays);
    return {
      id: 'canceled-review-' + index,
      title: 'Sample · ' + title,
      location,
      organizer,
      start: start.toISOString(),
      endDate: index === 3 ? localDateTime(shiftDays(start, 2)).slice(0, 10) : undefined,
      confirmed: true,
      cancellation: { byName: organizer, at: at.toISOString() },
    };
  });
}

const reviewEvents = [...urgencyReviewEvents(new Date()), ...canceledReviewEvents(new Date())];

function eventsForCurrentAccount() {
  if (hostedTrackingHistory) return hostedEventRecords;
  const membershipIds = new Set(accountTeamMemberships().map(({ id }) => id));
  return [...availableEvents(), ...reviewEvents.filter((event) =>
    !event.cancellation && invitedEventTeams(event).some((id) => membershipIds.has(id)))];
}

async function syncHostedRsvps() {
  const account = hostedChatAccountId;
  if (!hostedTrackingClient?.signedIn() || !account || !navigator.onLine || hostedRsvpSyncRunning) return;
  clearTimeout(hostedRsvpRetryTimer);
  hostedRsvpRetryTimer = undefined;
  hostedRsvpSyncRunning = true;
  const status = byId('event-status');
  async function drain() {
    while (account === hostedChatAccountId && navigator.onLine) {
      const command = hostedRsvpQueue.next(account);
      if (!command) return;
      try {
        await hostedTrackingClient.saveRsvp(command.eventId, hostedRsvpValues[command.choice]);
      } catch (error) {
        if (account !== hostedChatAccountId || error.needsSignIn) return;
        if (!(error.status >= 400 && error.status < 500) || [401, 408, 429].includes(error.status)) {
          status.textContent = 'RSVP saved on this device. GoWitness will retry.';
          hostedRsvpRetryTimer = setTimeout(syncHostedRsvps, 30_000);
          return;
        }
        if (hostedRsvpQueue.complete(account, command)) {
          status.textContent = 'That RSVP could not be saved. Your previous response is unchanged.';
          if (!byId('events').hidden) renderEvents();
        }
        continue;
      }

      if (account !== hostedChatAccountId) return;
      hostedRsvpQueue.complete(account, command);
      hostedRsvpRevision += 1;
      const current = hostedEventRecords.find(({ id }) => id === command.eventId);
      if (current) current.yourRsvp = command.choice;
      const waiting = status.textContent === 'Your latest RSVP is waiting to sync.'
        || status.textContent.startsWith('RSVP saved on this device');
      if (waiting && !hostedRsvpQueue.next(account)) status.textContent = 'RSVP saved.';
    }
  }
  try {
    // A second tab on this device should send the saved choices in the same order.
    if (navigator.locks) await navigator.locks.request('gowitness-rsvp:' + account, drain);
    else await drain();
  } catch {
    status.textContent = 'Could not sync the saved RSVP. GoWitness will retry.';
    hostedRsvpRetryTimer = setTimeout(syncHostedRsvps, 30_000);
  } finally {
    hostedRsvpSyncRunning = false;
    if (account !== hostedChatAccountId && hostedChatAccountId) void syncHostedRsvps();
  }
}

window.addEventListener('online', () => void syncHostedRsvps());
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) void syncHostedRsvps();
});

function eventRsvp(event) {
  if (hostedTrackingHistory) return hostedRsvpQueue?.read(hostedChatAccountId, event.id)?.choice ?? event.yourRsvp;
  return event.reviewRsvp ?? state.eventRsvps?.[event.id];
}

const canceledEventRetentionDays = 28;

function canceledEventExpiration(event) {
  const boundary = new Date(eventEndBoundary(event));
  return shiftDays(boundary, canceledEventRetentionDays).getTime();
}

function saveEventRecord(outing, status) {
  const reviewIndex = reviewEvents.findIndex(({ id }) => id === outing.id);
  if (reviewIndex >= 0) {
    reviewEvents[reviewIndex] = outing;
    return true;
  }
  const events = state.events ?? [];
  const nextState = sampleEvents.some(({ id }) => id === outing.id)
    ? { ...state, sampleEventEdits: { ...state.sampleEventEdits, [outing.id]: outing } }
    : { ...state, events: events.some(({ id }) => id === outing.id)
      ? events.map((event) => event.id === outing.id ? outing : event) : [...events, outing] };
  return persist(nextState, status);
}

function purgeExpiredCanceledEvents(now) {
  const expired = (event) => event?.cancellation && canceledEventExpiration(event) <= now;
  const sampleEventEdits = { ...state.sampleEventEdits };
  const events = state.events ?? [];
  const expiredIds = new Set(events.filter(expired).map(({ id }) => id));
  for (const [id, event] of Object.entries(sampleEventEdits)) {
    if (!expired(event)) continue;
    sampleEventEdits[id] = null;
    expiredIds.add(id);
  }
  if (!expiredIds.size) return;
  const eventRsvps = { ...state.eventRsvps };
  for (const id of expiredIds) delete eventRsvps[id];
  persist({ ...state, events: events.filter(({ id }) => !expiredIds.has(id)), sampleEventEdits, eventRsvps }, byId('event-status'));
}

function renderCanceledEvents(canceled) {
  const list = byId('canceled-event-list');
  if (!previewIsAppOwner) {
    list.replaceChildren();
    return;
  }
  list.replaceChildren(...canceled.map((event) => {
    const row = element('div', '', 'canceled-event-row');
    const { byName, at } = event.cancellation;
    const lastDay = event.endDate || eventStartDay(event);
    row.append(
      element('h3', event.title),
      element('p', 'Scheduled for ' + formatDateTime(event.start) +
        (lastDay === eventStartDay(event) ? '' : ' through ' + dateFormatter.format(new Date(lastDay + 'T12:00')))),
      element('p', 'Canceled by ' + byName + ' · ' + formatDateTime(at)),
      element('p', 'Scheduled for deletion ' + dateFormatter.format(new Date(canceledEventExpiration(event)))),
    );
    const restore = element('button', 'Restore event', 'button outline');
    restore.type = 'button';
    restore.addEventListener('click', () => {
      if (!previewIsAppOwner) return;
      const current = [...storedEvents(), ...reviewEvents].find(({ id }) => id === event.id);
      if (!current?.cancellation || canceledEventExpiration(current) <= Date.now()) {
        refreshEventUrgency();
        return;
      }
      const { cancellation, ...restored } = current;
      if (!saveEventRecord(restored, byId('canceled-events-status'))) return;
      renderEvents();
      byId('canceled-events-heading').focus({ preventScroll: true });
      showAccountToast('Event restored', 2000);
    });
    row.append(restore);
    return row;
  }));
  if (!canceled.length) list.append(element('p', 'No canceled events.', 'empty'));
}

function refreshEventUrgency() {
  clearTimeout(eventUrgencyTimer);
  const now = Date.now();
  purgeExpiredCanceledEvents(now);
  const canceled = [...storedEvents(), ...reviewEvents]
    .filter((event) => event.cancellation && canceledEventExpiration(event) > now);
  renderCanceledEvents(canceled);
  let next = Math.min(Infinity, ...canceled.map(canceledEventExpiration));
  let hasUpcomingRsvp = false;
  for (const event of eventsForCurrentAccount()) {
    const { start, begins, ends } = eventUrgencyBounds(event);
    const urgent = begins <= now && now < ends;
    const urgentRsvp = urgent && ['Going', 'Maybe'].includes(eventRsvp(event));
    const rendered = urgencyCards.get(event.id);
    if (rendered) {
      const { card, status, statusLabel } = rendered;
      card.classList.toggle('is-urgent', urgent);
      card.classList.toggle('is-urgent-rsvp', urgentRsvp);
      status.hidden = !urgentRsvp;
      if (urgentRsvp) {
        const { label, refreshIn } = eventCountdown(start - now);
        if (statusLabel.textContent !== label) statusLabel.textContent = label;
        next = Math.min(next, now + refreshIn);
      }
    }
    hasUpcomingRsvp ||= urgentRsvp;
    if (begins > now) next = Math.min(next, begins);
    else if (ends > now) next = Math.min(next, ends);
  }
  const badge = byId('upcoming-event-badge');
  badge.hidden = !hasUpcomingRsvp || state.eventPreferences?.upcomingBadge === false;
  const link = badge.closest('a');
  if (badge.hidden) link.removeAttribute('aria-label');
  else link.setAttribute('aria-label', 'Events, upcoming outing');
  if (Number.isFinite(next)) eventUrgencyTimer = setTimeout(refreshEventUrgency, Math.min(next - now, 2147483647));
}

document.addEventListener('visibilitychange', () => {
  if (!document.hidden) refreshEventUrgency();
});

function cycleEventFilter() {
  eventFilterIndex = (eventFilterIndex + 1) % eventFilters.length;
  renderEvents();
}

byId('cycle-event-filter').hidden = !useLegacyEventFilter;
eventFilterTrigger.addEventListener('click', cycleEventFilter);

function renderEvents() {
  const readOnly = hostedTrackingHistory;
  const choiceIcons = { Going: 'check-icon', Maybe: 'question-mark-icon', 'Not Going': 'cross-mark-icon' };
  const choices = Object.keys(choiceIcons);
  const filter = eventFilters[eventFilterIndex];
  const filterButton = byId('cycle-event-filter');
  filterButton.querySelector('use').setAttribute('href', filter.icon);
  filterButton.setAttribute('aria-label', 'RSVP filter: ' + filter.label + '. Show next filter');
  filterButton.title = filter.label;
  const events = eventsForCurrentAccount()
    .filter((event) => !filter.responses || filter.responses.includes(eventRsvp(event)))
    .sort((first, second) => new Date(first.start) - new Date(second.start));
  const calendar = eventsView === 'calendar';
  byId('event-calendar').hidden = !calendar;
  const viewButton = byId('cycle-event-view');
  const nextViewLabel = calendar ? 'Switch to list view' : 'Switch to calendar view';
  viewButton.querySelector('use').setAttribute('href', calendar ? '#calendar-icon' : '#bulleted-list-icon');
  viewButton.setAttribute('aria-label', (calendar ? 'Calendar view. ' : 'List view. ') + nextViewLabel);
  viewButton.title = nextViewLabel;
  const title = byId('upcoming-events-title');
  const now = new Date();
  const selectedEvents = calendar
    ? events.filter((event) => eventCalendarDate && eventOccursOn(event, eventCalendarDate))
    : events.filter((event) => eventIsUpcoming(event, now));
  if (calendar) renderEventCalendar(events);
  const dateLabel = calendar && (eventCalendarDate ? calendarDateFormatter.format(new Date(eventCalendarDate + 'T12:00')) : 'Select a date');
  const defaultHeading = dateLabel || 'Upcoming outings';
  const headingLabel = useLegacyEventFilter ? defaultHeading
    : dateLabel ? filter.label + ' · ' + dateLabel : filter.label;
  byId('event-filter-label').textContent = headingLabel;
  eventFilterTrigger.disabled = useLegacyEventFilter;
  eventFilterTrigger.title = useLegacyEventFilter ? '' : 'Show next RSVP filter';
  title.setAttribute('aria-label', headingLabel);
  urgencyCards = new Map();
  const list = byId('event-list');
  const linkedActivity = hostedTrackingHistory ? hostedEventActivity : new Map();
  for (const chat of hostedTrackingHistory ? [] : selectChatRecords(state.chats)) {
    if (!chat.eventId) continue;
    const totals = linkedActivity.get(chat.eventId) ?? { chats: 0, hearers: 0, professions: 0 };
    totals.chats += 1;
    totals.hearers += Number(chat.hearers) || 0;
    totals.professions += Number(chat.professions) || 0;
    linkedActivity.set(chat.eventId, totals);
  }
  list.replaceChildren(...selectedEvents.map((event) => {
    const card = document.createElement('article');
    card.className = 'event-card';
    card.id = 'event-card-' + event.id;
    const header = element('div', '', 'event-card-heading');
    // This local preview represents the system owner.
    const title = element('h3', '');
    const editField = (field, label) => {
      if ((readOnly && !event.can_edit) || (mobileDevice && field !== 'title')) return document.createTextNode(event[field] ?? '');
      const button = element('button', event[field], 'inline-edit-action');
      button.type = 'button';
      button.setAttribute('aria-label', label + ': ' + event[field]);
      button.setAttribute('aria-haspopup', 'dialog');
      button.addEventListener('click', () => openEventForm(event, mobileDevice ? null : field));
      return button;
    };
    title.append(editField('title', 'Edit event'));
    const eventStatus = element('span', '', 'action-icon event-status-icon');
    const statusLabelText = event.confirmed ? 'Confirmed' : 'Tentative';
    eventStatus.setAttribute('role', 'img');
    eventStatus.setAttribute('aria-label', statusLabelText);
    eventStatus.title = statusLabelText;
    eventStatus.append(actionIcon(event.confirmed ? 'circle-check-icon' : 'tentative-event-icon'));
    header.append(title, eventStatus);
    const start = new Date(event.start);
    const scheduled = Boolean(event.start) && Number.isFinite(start.getTime());
    const status = element('p', '', 'event-countdown');
    status.hidden = true;
    const mark = element('span', '!', 'event-countdown-mark');
    mark.setAttribute('aria-hidden', 'true');
    const statusLabel = element('span', '');
    status.append(mark, statusLabel);
    urgencyCards.set(event.id, { card, status, statusLabel });
    const { chats, hearers, professions } = linkedActivity.get(event.id) ?? {
      chats: 0, hearers: 0, professions: 0,
    };
    const time = element('time', '', 'event-time');
    let dateFormatter = eventDateFormatter;
    let eventTimeFormatter = timeFormatter;
    if (scheduled && event.eventTimeZone) {
      try {
        dateFormatter = new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric', timeZone: event.eventTimeZone });
        eventTimeFormatter = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit', timeZoneName: 'short', timeZone: event.eventTimeZone });
      } catch {
        // Legacy rows may contain an unrecognized time zone. Display those in device time.
      }
    }
    const dateText = element('span', '', 'event-date');
    if (!scheduled) {
      time.textContent = 'Date and time not set';
    } else if (event.endDate && event.endDate !== eventStartDay(event)) {
      const { weekday, range } = formatEventDateRange(start, event.endDate);
      dateText.append(weekday + ', ', element('strong', range));
    } else {
      for (const { type, value } of dateFormatter.formatToParts(start)) {
        dateText.append(type === 'month' || type === 'day' ? element('strong', value) : value);
      }
    }
    if (scheduled) {
      time.append(dateText, ' · ' + eventTimeFormatter.format(start));
      time.dateTime = start.toISOString();
    }
    const rsvp = element('div', '', 'event-rsvp');
    rsvp.setAttribute('role', 'group');
    rsvp.setAttribute('aria-label', 'RSVP for ' + event.title);
    const response = element('p', '', 'event-response');
    response.setAttribute('aria-live', 'polite');
    const attendance = element('dl', '', 'event-attendance');
    const exportButton = actionIconButton('Add to calendar: ' + event.title, 'calendar-plus-icon',
      () => openEventCalendarExport(event));
    exportButton.classList.add('event-calendar-export-button');
    exportButton.setAttribute('aria-haspopup', 'dialog');
    const updateAttendance = () => {
      const selected = eventRsvp(event);
      card.classList.toggle('event-not-going', selected === 'Not Going');
      response.textContent = selected ? 'Your RSVP: ' + selected : 'Your RSVP: No response yet';
      attendance.replaceChildren(...choices.map((choice) => {
        const members = [...(event.responses?.[choice] ?? [])];
        if (selected === choice) {
          const yourName = readOnly ? hostedAccountProfile?.name || event.rsvps?.find(({ mine }) => mine)?.name || 'You'
            : sampleGroup[0];
          members.push(yourName === 'You' ? yourName : yourName + ' (you)');
        }
        const row = document.createElement('div');
        const names = element('dd', members.join(', ') || '—');
        if (choice === 'Not Going') {
          row.classList.add('event-attendance-with-calendar');
          names.replaceChildren(element('span', names.textContent), exportButton);
        }
        row.append(element('dt', choice), names);
        return row;
      }));
    };
    for (const choice of choices) {
      const button = actionIconButton(choice, choiceIcons[choice], () => {
        if (readOnly) {
          if (!event.can_rsvp || !hostedChatAccountId || eventRsvp(event) === choice) return;
          const status = byId('event-status');
          try {
            hostedRsvpQueue.replace(hostedChatAccountId, event.id, choice);
          } catch {
            status.textContent = 'Could not save your RSVP on this device. Try again.';
            return;
          }
          status.textContent = navigator.onLine ? 'Your latest RSVP is waiting to sync.'
            : 'RSVP saved on this device. It will sync when you’re back online.';
          if (filter.responses && !filter.responses.includes(choice)) {
            renderEvents();
            (useLegacyEventFilter ? filterButton : eventFilterTrigger).focus({ preventScroll: true });
          } else {
            for (const item of rsvp.children) item.setAttribute('aria-pressed', String(item === button));
            updateAttendance();
            refreshEventUrgency();
          }
          void syncHostedRsvps();
          return;
        }
        if (event.reviewRsvp) {
          event.reviewRsvp = choice;
        } else {
          const eventRsvps = { ...state.eventRsvps, [event.id]: choice };
          if (!persist({ ...state, eventRsvps }, byId('event-status'))) return;
        }
        if (filter.responses && !filter.responses.includes(choice)) {
          renderEvents();
          (useLegacyEventFilter ? filterButton : eventFilterTrigger).focus({ preventScroll: true });
          return;
        }
        for (const item of rsvp.children) item.setAttribute('aria-pressed', String(item === button));
        updateAttendance();
        refreshEventUrgency();
      });
      button.classList.replace('icon-button', 'button');
      button.classList.add('outline');
      button.disabled = readOnly && (!event.can_rsvp || !hostedChatAccountId);
      button.setAttribute('aria-pressed', String(eventRsvp(event) === choice));
      rsvp.append(button);
    }
    card.append(header, time, status);
    for (const [label, value, copyText] of [
      ['Location', event.location, eventLocationText(event.location ?? '', event.address)],
      ['Address', event.address, event.address],
    ]) {
      if (!value) continue;
      const coordinateLocation = Boolean(eventCoordinates(value));
      const displayed = coordinateLocation ? displayEventLocation(value) : value;
      const copyLabel = coordinateLocation ? 'Coordinates' : label;
      const copyButton = element('button', displayed, 'inline-edit-action');
      copyButton.type = 'button';
      copyButton.title = 'Copy ' + copyLabel.toLowerCase();
      copyButton.setAttribute('aria-label', copyButton.title + ': ' + displayed);
      copyButton.addEventListener('click', () => copyEventMeetingDetails(coordinateLocation ? value : copyText, copyLabel));
      const detail = element('p', '', 'event-location');
      detail.append(copyButton);
      if (label === 'Address' || !event.address) {
        const pin = actionIconButton('Get directions to ' + displayed, 'map-pin-icon', () => openEventDirections(value));
        pin.classList.add('event-directions-pin');
        pin.classList.toggle('event-coordinate-pin', coordinateLocation);
        pin.classList.toggle('mobile-device', mobileDevice);
        pin.setAttribute('aria-haspopup', 'dialog');
        detail.classList.add('event-address');
        detail.append(pin);
      }
      card.append(detail);
    }
    if (readOnly ? event.teamName : event.organizer) {
      card.append(element('p', readOnly ? 'Team: ' + event.teamName : 'Organized by ' + event.organizer, 'event-organizer'));
    }
    if (calendar) {
      card.append(element('p', [
        chats + (chats === 1 ? ' linked chat' : ' linked chats'),
        hearers + ' heard the gospel',
        professions + ' professed faith',
      ].join(' · '), 'event-linked-chats'));
    }
    if (event.description) card.append(element('p', event.description, 'event-description'));
    if (event.instructions) {
      const text = element('p', '', 'event-description');
      text.append(editField('instructions', 'Edit instructions'));
      card.append(text);
    }
    updateAttendance();
    card.append(rsvp, response, attendance);
    return card;
  }));
  refreshEventUrgency();
  if (!selectedEvents.length && (!calendar || eventCalendarDate)) {
    const message = filter.responses
      ? (calendar ? 'No matching events on this day.' : 'No upcoming outings match this filter.')
      : (calendar ? 'No events on this day.' : 'No upcoming outings.');
    list.append(element('p', message, 'empty'));
  }
}

byId('cycle-event-filter').addEventListener('click', cycleEventFilter);

function renderEventCalendar(events) {
  const monthButton = byId('event-calendar-month');
  monthButton.textContent = monthFormatter.format(eventCalendarMonth);
  monthButton.setAttribute('aria-label', monthButton.textContent + ', return to today');
  const days = byId('event-calendar-days');
  days.replaceChildren();
  for (let index = 0; index < eventCalendarMonth.getDay(); index += 1) days.append(document.createElement('span'));
  const nextMonth = firstDayOfMonth(eventCalendarMonth, 1);
  const today = localDateTime().slice(0, 10);
  for (let date = eventCalendarMonth; date < nextMonth; date = shiftDays(date, 1)) {
    const key = localDateTime(date).slice(0, 10);
    const count = events.filter((event) => eventOccursOn(event, key)).length;
    const button = element('button', '', 'calendar-day');
    button.append(element('span', date.getDate(), 'calendar-day-number'));
    button.type = 'button';
    button.dataset.date = key;
    button.setAttribute('aria-label', calendarDateFormatter.format(date) + ', ' + count + (count === 1 ? ' event' : ' events'));
    button.setAttribute('aria-pressed', String(key === eventCalendarDate));
    if (key === today) button.setAttribute('aria-current', 'date');
    if (count) {
      button.classList.add('active');
      const marker = element('span', '• ' + count, 'calendar-day-mark');
      marker.setAttribute('aria-hidden', 'true');
      button.append(marker);
    }
    button.addEventListener('click', () => {
      eventCalendarDate = key;
      renderEvents();
      days.querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true });
    });
    days.append(button);
  }
}

byId('cycle-event-view').addEventListener('click', () => {
  eventsView = eventsView === 'calendar' ? 'list' : 'calendar';
  renderEvents();
});
for (const [id, offset] of [['previous-event-month', -1], ['next-event-month', 1]]) {
  byId(id).addEventListener('click', () => {
    eventCalendarMonth = firstDayOfMonth(eventCalendarMonth, offset);
    eventCalendarDate = null;
    renderEvents();
  });
}
byId('event-calendar-month').addEventListener('click', () => {
  const now = new Date();
  eventCalendarMonth = firstDayOfMonth(now);
  eventCalendarDate = localDateTime(now).slice(0, 10);
  renderEvents();
});

const eventAudience = byId('event-audience');
const eventAudienceTrigger = byId('event-audience-trigger');
eventAudienceTrigger.addEventListener('click', () => eventAudience.showModal());
const eventAudienceTeams = byId('event-audience-teams');

function updateEventAudienceSummary() {
  const selected = [...eventAudienceTeams.querySelectorAll('input:checked')];
  const audience = selected.some(({ value }) => value === defaultGoWitnessTeam.id)
    ? defaultGoWitnessTeam.name
    : selected.length === 1 ? selected[0].labels[0].textContent.trim()
      : selected.length + ' teams';
  eventAudienceTrigger.setAttribute('aria-label', 'Invited teams: ' + audience);
  eventAudienceTrigger.title = 'Invited teams: ' + audience;
}

function renderEventAudience(outing) {
  const teams = hostedTrackingHistory ? hostedEventTeams : accountTeamMemberships();
  const otherTeams = teams.filter(({ id }) => id !== defaultGoWitnessTeam.id);
  const selected = outing ? invitedEventTeams(outing)
    : (hostedTrackingHistory ? teams.filter(({ is_home }) => is_home) : otherTeams.length ? otherTeams : teams).map(({ id }) => id);
  const options = teams.map(({ id, name }) => {
    const label = element('label', '', 'event-audience-option');
    const option = document.createElement('input');
    option.type = 'checkbox';
    option.name = 'invitedTeam';
    option.setAttribute('form', eventForm.id);
    option.value = id;
    option.checked = selected.includes(id);
    option.disabled = hostedTrackingHistory && outing?.group_id === id;
    label.append(option, name);
    return label;
  });
  eventAudienceTeams.querySelectorAll('label').forEach((option) => option.remove());
  eventAudienceTeams.append(...options);
  updateEventAudienceSummary();
}

eventAudienceTeams.addEventListener('change', (event) => {
  const checkbox = event.target;
  if (checkbox.name === 'invitedTeam' && !eventAudienceTeams.querySelector('input:checked')) {
    checkbox.checked = true;
    return;
  }
  updateEventAudienceSummary();
});

function openEventForm(outing = null, focusField = 'title') {
  clearFormFieldErrors(eventForm);
  editedEvent = outing;
  pendingHostedEventId = undefined;
  byId('open-event-deletion').hidden = !outing || (hostedTrackingHistory && !outing.can_edit);
  eventForm.reset();
  renderEventAudience(outing);
  byId('event-form-status').textContent = '';
  const heading = byId('event-form-title');
  heading.textContent = outing ? 'Edit event' : 'Create an event';
  heading.classList.toggle('visually-hidden', Boolean(outing));
  heading.toggleAttribute('autofocus', !focusField);
  const submit = byId('submit-event');
  byId('create-event-label').hidden = Boolean(outing);
  byId('save-event-icon').toggleAttribute('hidden', !outing);
  submit.title = outing ? 'Save changes' : 'Create event';
  submit.setAttribute('aria-label', submit.title);
  const tomorrow = shiftDays(new Date(), 1);
  tomorrow.setHours(10, 0, 0, 0);
  setEventStart(localDateTime(outing ? new Date(outing.start) : tomorrow), outing?.endDate);
  if (outing) {
    for (const field of ['title', 'location', 'address', 'description', 'instructions']) {
      const input = eventForm.elements.namedItem(field);
      if (input) input.value = outing[field] ?? '';
    }
    eventForm.elements.status.value = outing.confirmed ? 'Confirmed' : 'Tentative';
  }
  renderEventStatusControl();
  eventPicker.showModal();
  resizeAutoGrowTextareas(eventForm);
  if (focusField) eventForm.elements.namedItem(focusField).focus();
  else heading.focus();
}

function renderEventStatusControl() {
  const status = eventForm.elements.status.value;
  const button = byId('cycle-event-status');
  button.querySelector('use').setAttribute('href', status === 'Confirmed' ? '#circle-check-icon' : '#tentative-event-icon');
  button.setAttribute('aria-label', 'Status: ' + status + '. Tap to change');
  button.title = status;
}

byId('cycle-event-status').addEventListener('click', () => {
  const status = eventForm.elements.status;
  status.value = status.value === 'Confirmed' ? 'Tentative' : 'Confirmed';
  renderEventStatusControl();
});

byId('open-event-form').addEventListener('click', () => openEventForm());
byId('copy-event-location').addEventListener('click', () => {
  const { location, address } = eventForm.elements;
  copyEventMeetingDetails(eventLocationText(location.value, address?.value), 'Location', eventPicker);
});
byId('copy-event-address')?.addEventListener('click', () => {
  copyEventMeetingDetails(eventForm.elements.address.value.trim(), 'Address', eventPicker);
});
byId('edit-event-date-time').addEventListener('click', () => {
  openDateTimePicker(eventForm.elements.start.value, setEventStart, { endDate: eventForm.elements.endDate.value });
});
byId('cancel-event-form').addEventListener('click', () => eventPicker.close());
eventForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!validateFormFields(eventForm)) return;
  const values = new FormData(eventForm);
  const title = values.get('title').trim();
  const location = values.get('location').trim();
  const start = new Date(values.get('start'));
  const endDate = values.get('endDate');
  const now = new Date();
  const status = byId('event-form-status');
  if (!title || !Number.isFinite(start.getTime()) ||
      (!(start > now) && !(editedEvent && eventIsUpcoming({ start, endDate }, now)))) {
    status.textContent = 'Enter a name and a future date and time.';
    return;
  }
  const teams = hostedTrackingHistory ? hostedEventTeams : accountTeamMemberships();
  const membershipIds = new Set(teams.map(({ id }) => id));
  const teamIds = [...new Set(values.getAll('invitedTeam'))].filter((id) => membershipIds.has(id));
  // Saving other details must preserve invitations the editor cannot see in this picker.
  if (hostedTrackingHistory && editedEvent) teamIds.push(editedEvent.group_id);
  if (!hostedTrackingHistory && editedEvent) teamIds.push(...invitedEventTeams(editedEvent).filter((id) => !membershipIds.has(id)));
  if (!teamIds.length) {
    renderEventAudience(null);
    eventAudience.showModal();
    return;
  }
  const outing = {
    ...editedEvent,
    id: editedEvent?.id ?? (hostedTrackingHistory ? pendingHostedEventId ??= crypto.randomUUID() : crypto.randomUUID()),
    title,
    start: start.toISOString(),
    endDate: endDate || undefined,
    teamIds,
    location,
    address: formatEventAddress(values.get('address') ?? editedEvent?.address ?? ''),
    organizer: editedEvent?.organizer ?? sampleGroup[0],
    confirmed: values.get('status') === 'Confirmed',
    description: values.get('description').trim(),
    instructions: values.get('instructions').trim(),
  };
  const editing = Boolean(editedEvent);
  if (hostedTrackingHistory) {
    const submit = byId('submit-event');
    if (submit.disabled) return;
    submit.disabled = true;
    status.textContent = 'Saving event…';
    try {
      await hostedTrackingClient.saveEvent({
        id: outing.id,
        title: outing.title,
        event_datetime: outing.start,
        event_timezone: Date.parse(outing.start) === Date.parse(editedEvent?.start) ? editedEvent.eventTimeZone
          : Intl.DateTimeFormat().resolvedOptions().timeZone,
        status: outing.confirmed ? 'Confirmed' : 'Tentative',
        end_date: outing.endDate ?? null,
        location: outing.location,
        address: outing.address,
        description: outing.description,
        instructions: outing.instructions,
      }, [...new Set(teamIds)]);
    } catch (error) {
      status.textContent = error.status === 403 ? 'Your account cannot save this event for the selected teams.'
        : 'Could not save this event. Try again.';
      return;
    } finally {
      submit.disabled = false;
    }
  } else if (!saveEventRecord(outing, status)) return;
  eventPicker.close();
  if (eventsView === 'calendar') {
    eventCalendarMonth = firstDayOfMonth(start);
    eventCalendarDate = localDateTime(start).slice(0, 10);
  }
  if (hostedTrackingHistory) await loadHostedEvents();
  else renderEvents();
  byId('announcement').textContent = editing ? 'Event updated.' : 'Event created.';
});

const eventDeletion = byId('event-deletion');
const eventDeletionForm = byId('event-deletion-form');
const eventDeletionConfirmation = byId('event-deletion-confirmation');
const eventDeletionSubmit = eventDeletionForm.querySelector('[type="submit"]');
let eventIdToDelete;

byId('open-event-deletion').addEventListener('click', () => {
  if (!editedEvent) return;
  eventIdToDelete = editedEvent.id;
  eventDeletionForm.reset();
  eventDeletionSubmit.disabled = true;
  byId('event-deletion-status').textContent = '';
  const restoration = hostedTrackingHistory ? '' : ' It can be restored from Owner Operations until four weeks after its final day.';
  byId('event-deletion-description').textContent = 'Cancel “' + editedEvent.title + '”?' + restoration + ' Logged chats stay in the log.';
  eventDeletion.showModal();
});

eventDeletionConfirmation.addEventListener('input', () => {
  eventDeletionSubmit.disabled = eventDeletionConfirmation.value !== 'cancel';
});

eventDeletionForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (eventDeletionSubmit.disabled || eventDeletionConfirmation.value !== 'cancel') return;
  const id = eventIdToDelete;
  if (!eventPicker.open || editedEvent?.id !== id || !eventsForCurrentAccount().some((outing) => outing.id === id)) {
    byId('event-deletion-status').textContent = 'This event is no longer available.';
    return;
  }

  const cancellation = {
    byId: state.accountId,
    byName: accountDisplayName(state.profile ?? {}),
    at: new Date().toISOString(),
  };
  if (hostedTrackingHistory) {
    eventDeletionSubmit.disabled = true;
    try {
      await hostedTrackingClient.cancelEvent(id);
    } catch {
      byId('event-deletion-status').textContent = 'Could not cancel the event. Try again.';
      return;
    } finally {
      eventDeletionSubmit.disabled = false;
    }
  } else if (!saveEventRecord({ ...editedEvent, cancellation }, byId('event-deletion-status'))) return;
  eventDeletion.close();
  eventPicker.close();
  editedEvent = null;
  if (hostedTrackingHistory) await loadHostedEvents();
  else renderEvents();
  byId('open-event-form').focus({ preventScroll: true });
  showAccountToast('Event canceled', 2000);
});

function chatTeamIds(chat) {
  return chat.teamIds ?? [defaultGoWitnessTeam.id];
}

function snapshotChatTeams(chat) {
  const witnesses = new Set([chat.submittedById, ...(chat.partnerAccountIds ?? [])]);
  return [defaultGoWitnessTeam.id, ...(state.teams ?? [])
    .filter((team) => team.id !== defaultGoWitnessTeam.id && (witnesses.has(state.accountId)
      || team.teammates?.some(({ id }) => witnesses.has(id))))
    .map(({ id }) => id)];
}

function canEditChat(chat) {
  if (stagingChatSave) return false;
  if (chat?.sourceId && hostedTrackingHistory) return Boolean(chat.hostedVersion);
  if (hostedTrackingHistory) return false;
  if (!chat?.id || chat.sample || chat.witnessLabels) return false;
  return isChatParticipant(chat, state.accountId) || (state.teams ?? []).some((team) =>
    team.id !== defaultGoWitnessTeam.id && (team.owner || team.admin) && chatTeamIds(chat).includes(team.id));
}

function isChatParticipant(chat, accountId) {
  return Boolean(accountId && (chat.submittedById === accountId || chat.partnerAccountIds?.includes(accountId)));
}

function renderReactionPicker(label, selected, save) {
  if (achievementReactions.open) return;
  achievementReactions.setAttribute('aria-label', label);
  const status = byId('reaction-save-status');
  status.textContent = '';
  byId('achievement-reaction-options').replaceChildren(...[...reactionChoices].map(([emoji, name]) => {
    const button = element('button', emoji, 'reaction-button');
    button.type = 'button';
    button.setAttribute('aria-label', name);
    button.setAttribute('aria-pressed', String(selected().includes(emoji)));
    button.addEventListener('click', async () => {
      const active = !selected().includes(emoji);
      button.disabled = true;
      try {
        if (await save(emoji, active, status)) button.setAttribute('aria-pressed', String(active));
      } finally {
        button.disabled = false;
      }
    });
    return button;
  }));
  achievementReactions.showModal();
}

function bindReactionCard(card, openReactions) {
  const isControl = (event) => event.target.closest('button:not(.achievement-trigger), a, input, select, textarea, summary');
  card.addEventListener('click', (event) => {
    if (!isControl(event) && !window.getSelection()?.toString()) openReactions();
  });
  let press;
  function cancelPress() {
    clearTimeout(press?.timer);
    press = undefined;
  }
  card.addEventListener('pointerdown', (event) => {
    if (event.pointerType !== 'touch' || !event.isPrimary || isControl(event)) return;
    press = { x: event.clientX, y: event.clientY, timer: setTimeout(openReactions, 450) };
  });
  card.addEventListener('pointermove', (event) => {
    if (press && Math.hypot(event.clientX - press.x, event.clientY - press.y) > 10) cancelPress();
  });
  for (const type of ['pointerup', 'pointercancel', 'pointerleave']) card.addEventListener(type, cancelPress);
  card.addEventListener('contextmenu', (event) => {
    if (event.pointerType === 'touch' && !isControl(event)) event.preventDefault();
  });
}

function showReactionView(title, initialEmoji, reactorsFor, choices = reactionChoices) {
  if (achievementReactions.open) return;
  achievementReactions.setAttribute('aria-label', 'Reactions to: ' + title);
  const viewer = element('div', '', 'reaction-viewer');
  const filters = element('div', '', 'reaction-filters');
  filters.setAttribute('role', 'group');
  filters.setAttribute('aria-label', 'Reaction types');
  const results = element('div', '', 'reaction-results');
  byId('reaction-save-status').textContent = '';
  function selectFilter(emoji) {
    for (const button of filters.children) button.setAttribute('aria-pressed', String(button.dataset.emoji === emoji));
    for (const list of results.children) list.setAttribute('aria-hidden', String(list.dataset.emoji !== emoji));
    results.scrollTop = 0;
  }
  for (const [emoji, label] of choices) {
    const names = reactorsFor(emoji);
    const count = names.length;
    if (!count) continue;
    const button = element('button', emoji + ' ×' + count, 'reaction-button');
    button.type = 'button';
    button.dataset.emoji = emoji;
    button.setAttribute('aria-label', label + ': ' + count + (count === 1 ? ' reaction' : ' reactions'));
    button.addEventListener('click', () => selectFilter(emoji));
    filters.append(button);
    const list = element('ul', '', 'reaction-names');
    list.dataset.emoji = emoji;
    list.setAttribute('aria-label', 'People who reacted with ' + label);
    list.append(...names.map((name) => element('li', name)));
    results.append(list);
  }
  selectFilter(initialEmoji);
  viewer.append(filters, results);
  byId('achievement-reaction-options').replaceChildren(viewer);
  achievementReactions.showModal();
}
function reactionChip(button, names, tooltipId) {
  const wrapper = element('span', '', 'reaction-chip');
  const tooltip = element('span', names.join(', '), 'reaction-tooltip');
  tooltip.id = tooltipId;
  tooltip.setAttribute('role', 'tooltip');
  button.setAttribute('aria-describedby', tooltipId);
  wrapper.addEventListener('pointerleave', () => wrapper.classList.remove('tooltip-dismissed'));
  button.addEventListener('blur', () => wrapper.classList.remove('tooltip-dismissed'));
  button.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !matchMedia('(hover: hover)').matches) return;
    if (!wrapper.classList.contains('tooltip-dismissed')) {
      event.preventDefault();
      event.stopPropagation();
      wrapper.classList.add('tooltip-dismissed');
    }
  });
  wrapper.append(button, tooltip);
  return wrapper;
}

// The dashboard and conversation chips share tap-to-remove and hold-to-view.
function bindReactionChip(button, chips, emoji, label, count, reacted, showReactors, saveReaction, focusFallback) {
  button.type = 'button';
  button.dataset.emoji = emoji;
  button.classList.toggle('reacted', reacted);
  const countLabel = label + ': ' + count + (count === 1 ? ' reaction' : ' reactions');
  button.setAttribute('aria-label', reacted ? countLabel + '. Remove your reaction' : countLabel);
  if (reacted) bindHoldAction(button, showReactors);
  else button.setAttribute('aria-haspopup', 'dialog');
  button.addEventListener('click', async (event) => {
    event.stopPropagation();
    if (!reacted) {
      showReactors();
      return;
    }
    const keepFocus = document.activeElement === button;
    const announcement = byId('announcement');
    if (!await saveReaction(emoji, false, announcement)) {
      showAccountToast('Could not remove your reaction', 2000);
      return;
    }
    announcement.textContent = 'Reaction removed.';
    if (keepFocus) {
      const remaining = [...chips.querySelectorAll('button')].find((chip) => chip.dataset.emoji === emoji);
      (remaining ?? focusFallback).focus({ preventScroll: true });
    }
  });
}

let chatReactionViewCount = 0;
function bindChatReactions(chat, row) {
  const hosted = hostedTrackingHistory && Boolean(chat.sourceId);
  const accountId = hosted ? hostedChatAccountId : state.accountId;
  const canReact = Boolean(accountId && chat.submittedById !== accountId);
  const choices = hosted ? hostedChatReactionChoices : reactionChoices;
  const title = chat.person || 'Conversation';
  const chips = element('div', '', 'reaction-chips chat-reaction-chips');
  const viewId = ++chatReactionViewCount;
  chips.dataset.chatId = chat.id;
  row.append(chips);
  const selected = () => hosted
    ? [...choices].filter(([, label]) => hostedChatReactions.get(chat.sourceId)?.some((reaction) =>
      reaction.emoji === label && reaction.mine)).map(([emoji]) => emoji)
    : state.chatReactions?.[state.accountId]?.[chat.id] ?? [];
  function reactorsFor(emoji) {
    if (hosted) {
      return (hostedChatReactions.get(chat.sourceId) ?? []).filter(({ emoji: label }) => label === choices.get(emoji))
        .map(({ name, mine }) => (name || 'Witness') + (mine ? ' (you)' : ''));
    }
    const names = (chat.sampleReactions?.[emoji] ?? []).map((name) => partnerProfile(name).displayName + ' (sample)');
    for (const [accountId, chats] of Object.entries(state.chatReactions ?? {})) {
      if (!Object.hasOwn(chats, chat.id) || !chats[chat.id].includes(emoji)) continue;
      const profile = chatAccountProfile(accountId);
      if (profile) names.push(profile.displayName + (accountId === state.accountId ? ' (you)' : ''));
    }
    return names;
  }
  function renderChips() {
    chips.replaceChildren();
    let index = 0;
    for (const [emoji, label] of choices) {
      const names = reactorsFor(emoji);
      if (!names.length) continue;
      const button = element('button', emoji + ' ' + names.length, 'reaction-button');
      bindReactionChip(button, chips, emoji, label, names.length, selected().includes(emoji),
        () => showReactionView(title, emoji, reactorsFor, choices), saveReaction, row);
      chips.append(reactionChip(button, names, 'chat-reactors-' + viewId + '-' + index++));
    }
  }
  chips.addEventListener('reactionchange', renderChips);
  renderChips();
  row.tabIndex = canReact ? 0 : -1;
  if (!canReact) return;
  row.classList.add('reactable-chat');
  row.setAttribute('aria-haspopup', 'dialog');
  row.setAttribute('aria-label', 'React to conversation with ' + (chat.person || 'an unnamed person'));
  function refreshChips() {
    for (const badge of document.querySelectorAll('.chat-reaction-chips')) {
      if (badge.dataset.chatId === chat.id) badge.dispatchEvent(new Event('reactionchange'));
    }
  }
  async function saveReaction(emoji, active, status) {
    if (!row.isConnected) {
      status.textContent = 'This conversation is no longer available.';
      return false;
    }
    if (hosted) {
      if (pendingHostedChatReactions.has(chat.sourceId)) return false;
      pendingHostedChatReactions.add(chat.sourceId);
      try {
        const result = await hostedTrackingClient.setChatReaction(chat.sourceId, choices.get(emoji), active);
        if (hostedChatAccountId !== accountId) return false;
        hostedChatReactions.set(chat.sourceId, result);
        refreshChips();
        status.textContent = '';
        return true;
      } catch {
        status.textContent = 'Could not save your reaction. Try again.';
        return false;
      } finally {
        pendingHostedChatReactions.delete(chat.sourceId);
      }
    }
    const reactions = active ? [...selected(), emoji] : selected().filter((choice) => choice !== emoji);
    const accountReactions = { ...state.chatReactions?.[state.accountId] };
    if (reactions.length) accountReactions[chat.id] = reactions;
    else delete accountReactions[chat.id];
    const chatReactions = { ...state.chatReactions, [state.accountId]: accountReactions };
    if (!persist({ ...state, chatReactions }, status)) return false;
    refreshChips();
    return true;
  }
  function openReactions() {
    if (!row.isConnected) return;
    if (!achievementReactions.open) row.focus({ preventScroll: true });
    renderReactionPicker('React to conversation', selected, saveReaction);
  }
  bindReactionCard(row, openReactions);
  row.addEventListener('keydown', (event) => {
    if (event.target !== row || !['Enter', ' '].includes(event.key)) return;
    event.preventDefault();
    openReactions();
  });
}

function conversationRow(chat) {
  const row = element('article', '', 'chat-row');
  const [icon, outcome] = outcomes[chat.outcome];
  const date = new Date(chat.occurredAt);
  const counts = [
    chat.hearers === '' ? '' : chat.hearers + ' heard the gospel',
    chat.professions === '' ? '' : chat.professions + ' professed faith',
  ].filter(Boolean);
  const person = element('h3', (chat.person || 'Conversation') + (chat.sample ? ' (sample)' : ''), 'chat-person');
  const progress = element('p', icon + ' ' + outcome, 'chat-outcome');
  const durationLabel = durationLabels.get(chat.duration);
  const recordedTime = chat.occurredAt.includes('T') ? timeFormatter.format(date) : '';
  const meta = element('p', [recordedTime, chat.location, durationLabel].filter(Boolean).join(' · '), 'chat-meta');
  const canEdit = canEditChat(chat);
  function makeDetailEditable(detail, label, action = () => openChatEdit(chat)) {
    if (canEdit && (!mobileDevice || detail === progress)) {
      const button = element('button', detail.textContent, 'inline-edit-action');
      button.type = 'button';
      button.setAttribute('aria-label', label + ': ' + detail.textContent);
      button.setAttribute('aria-haspopup', 'dialog');
      button.addEventListener('click', action);
      detail.replaceChildren(button);
    }
    return detail;
  }

  makeDetailEditable(person, 'Edit chat', () => openChatEdit(chat, fields.person));
  makeDetailEditable(progress, 'Edit conversation');
  makeDetailEditable(meta, 'Edit chat details');
  const titleLines = [progress, person];
  if (chat.photo) {
    const heading = element('div', '', 'chat-row-heading');
    const summary = document.createElement('div');
    summary.append(...titleLines, meta);
    if (canEdit) heading.classList.add('chat-row-heading-inline');
    const actions = element('div', '', 'chat-row-actions');
    if (chat.photo) {
      const thumbnail = element('button', '', 'chat-photo-thumbnail');
      thumbnail.type = 'button';
      thumbnail.setAttribute('aria-label', 'View chat photo');
      thumbnail.setAttribute('aria-haspopup', 'dialog');
      const image = document.createElement('img');
      image.loading = 'lazy';
      image.src = chat.photo;
      image.alt = '';
      thumbnail.append(image);
      thumbnail.addEventListener('click', () => openChatPhoto(chat.photo));
      actions.append(thumbnail);
    }
    heading.append(summary, actions);
    row.append(heading);
  } else {
    row.append(...titleLines, meta);
  }
  if (chat.origin === 'imported') row.append(element('span', 'Imported', 'event-badge imported-chat-badge'));
  if (counts.length) row.append(makeDetailEditable(element('p', counts.join(' · ')), 'Edit chat counts'));
  const partners = chat.witnessLabels?.map(({ displayName }) => displayName)
    ?? partnerNames(chat.partners).map((name) => partnerProfile(name).displayName);
  if (isChatParticipant(chat, state.accountId)) {
    partners.push(...(chat.guestWitnesses ?? []).map((guest) => guest.name + ' (guest)'));
  }
  if (partners.length) row.append(makeDetailEditable(element('p', 'With ' + partners.join(', ')), 'Edit chat witnesses'));
  if (chat.church) {
    row.append(makeDetailEditable(element('p', 'Church: ' + chat.church), 'Edit church', () => openChatEdit(chat, fields.church)));
  }
  if (chat.notes) {
    const notes = element('blockquote', chat.notes);
    if (canEdit && !mobileDevice) notes.classList.add('editable-chat-notes');
    row.append(makeDetailEditable(notes, 'Edit notes', () => openChatEdit(chat, fields.notes)));
  }
  if (hostedTrackingHistory ? chat.sourceId && hostedChatAccountId : chat.id && state.accountId && !chat.witnessLabels) {
    bindChatReactions(chat, row);
  }
  if (stagingChatSave && chat.stagingVersion) {
    const edit = element('button', 'Edit details', 'button outline');
    edit.type = 'button';
    edit.setAttribute('aria-haspopup', 'dialog');
    edit.setAttribute('aria-label', 'Edit details: ' + (chat.person || 'Conversation'));
    edit.addEventListener('click', () => openStagingChatEditor(chat));
    row.append(edit);
  }
  return row;
}

// Replay credited local dates independently of editable chat history.
function witnessingStreak(creditedDates, now) {
  const today = localDateTime(now).slice(0, 10);
  const dates = new Set(creditedDates);
  const first = [...dates].filter((date) => date <= today).sort()[0];
  let streak = 0;
  let skipDays = 0;
  let daysTowardSkip = 0;
  let skipsEarned = 0;

  for (let date = first; date && date <= today;) {
    if (dates.has(date)) {
      streak += 1;
      if (skipDays < 10) {
        daysTowardSkip += 1;
        const daysNeeded = 7 * Math.min(skipsEarned + 1, 3);
        if (daysTowardSkip === daysNeeded) {
          skipDays += 1;
          skipsEarned += 1;
          daysTowardSkip = 0;
        }
      }
    } else if (date < today) {
      if (skipDays > 0) skipDays -= 1;
      else {
        streak = 0;
        daysTowardSkip = 0;
      }
    }
    date = localDateTime(shiftDays(new Date(date + 'T12:00'), 1)).slice(0, 10);
  }
  return { streak, skipDays };
}

function renderDashboardGreeting() {
  const profile = hostedAccountProfile?.profile;
  const name = hostedTrackingHistory
    ? profile?.displayName || profile?.firstName || hostedAccountProfile?.name?.trim().split(/\s+/, 1)[0]
    : accountDisplayName(state.profile ?? {});
  byId('preview-confetti').textContent = name ? 'Welcome back, ' + name : 'Welcome back';
}

function renderHome() {
  renderDashboardGreeting();
  const now = new Date();
  renderChatSync();
  renderHomeAnnouncements(now.getTime());
  const today = localDateTime(now).slice(0, 10);
  const yesterday = localDateTime(shiftDays(now, -1)).slice(0, 10);
  const groups = new Map();
  const ordered = (hostedTrackingHistory ? selectChatRecords(hostedHistoryChats)
    : selectChatRecords(state.chats, state.accountId))
    .sort((first, second) => second.occurredAt.localeCompare(first.occurredAt)
      || (second.loggedAt ?? '').localeCompare(first.loggedAt ?? ''));
  for (const chat of ordered) {
    const day = chat.occurredAt.slice(0, 10);
    if (!groups.has(day)) groups.set(day, []);
    groups.get(day).push(chat);
  }
  chatsByDate = groups;
  sampleChatsByDate = hostedTrackingHistory ? new Map() : groupSampleChats();

  renderAchievements();

  renderWitnessingActivity('today', today);
  renderWitnessingActivity('yesterday', yesterday);

  const creditedDates = hostedTrackingHistory
    ? (hostedChatAccountId ? selectChatRecords(hostedHistoryChats, hostedChatAccountId) : [])
      .map((chat) => chat.occurredAt.slice(0, 10))
    : state.witnessingDays;
  const { streak, skipDays } = witnessingStreak(creditedDates, now);
  byId('streak-banner').hidden = streak === 0;
  byId('streak-value').textContent = streak + (streak === 1 ? ' day' : ' days');
  const balance = byId('skip-day-balance');
  balance.replaceChildren(element('strong', String(skipDays)),
    skipDays === 1 ? ' skip day available' : ' skip days available');

  renderEarlierChats();
  renderCalendar();
  renderRecentChatTotals(now);
}

function renderRecentChatTotals(now) {
  const today = localDateTime(now).slice(0, 10);
  const periods = [14, 60].map((days) => ({
    days, firstDay: localDateTime(shiftDays(now, 1 - days)).slice(0, 10),
  }));
  const visibleTeams = homeTeamIds();
  const history = displayedHistory();
  function totalLine(subject, chats, days) {
    const summary = document.createElement('li');
    summary.append(
      subject + ' · ',
      element('strong', chatCountLabel(chats.length)),
      ' / ' + days + 'd · ',
      element('span', estimatedWitnessingTime(chats, true) || 'Time not recorded', 'activity-minutes'),
    );
    return summary;
  }
  byId('recent-chat-totals').replaceChildren(...periods.map(({ days, firstDay }) => {
    const chats = history.filter(([date]) => date >= firstDay && date <= today).flatMap(([, entries]) => entries).filter((chat) => showsOnHome(chat, visibleTeams));
    return totalLine('You', chats, days);
  }));
  const teams = hostedTrackingHistory ? hostedFeedTeams : accountTeamMemberships();
  const records = hostedTrackingHistory ? teamStatsRecords(teams, now) : sampleTeamChats(teams, now);
  byId('home-team-totals').setAttribute('aria-label', hostedTrackingHistory ? 'Recent team chats' : 'Recent team chats, sample data');
  byId('home-team-totals').replaceChildren(...teams.filter(({ id }) => visibleTeams.has(id)).flatMap((team) => periods.map(({ days, firstDay }) =>
    totalLine(team.name, selectTeamStatsChats(records, [team.id], firstDay, today), days))));
}

function estimatedWitnessingTime(chats, compact = false) {
  if (!chats.length) return compact ? '0m' : '0 min';
  const estimates = chats.map((chat) => estimatedMinutesByDuration.get(chat.duration));
  const minutes = estimates.reduce((sum, value) => sum + (value ?? 0), 0);
  if (!minutes) return '';
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  const time = [
    hours ? hours + (compact ? 'h' : hours === 1 ? ' hour' : ' hours') : '',
    remainder ? remainder + (compact ? 'm' : remainder === 1 ? ' min' : ' mins') : '',
  ].filter(Boolean).join(' ');
  return estimates.includes(undefined) ? time + ' recorded' : time;
}

function renderWitnessingActivity(period, date) {
  const members = new Map();
  const teamChats = [];
  const samples = sampleChatsByDate.get(date) ?? [];
  const todaysRecords = selectChatRecords(hostedTrackingHistory ? hostedHistoryChats : state.chats)
    .filter((chat) => chat.occurredAt.slice(0, 10) === date);
  const visibleTeams = homeTeamIds();
  for (const chat of [...todaysRecords, ...samples].filter((item) => showsOnHome(item, visibleTeams)).sort((first, second) => second.occurredAt.localeCompare(first.occurredAt))) {
    const witnesses = hostedTrackingHistory ? statsChatWitnesses(chat)
      : new Map(partnerNames(chat.partners).map((name) => [name, { displayName: name }]));
    if (hostedTrackingHistory || witnesses.size) teamChats.push(chat);
    for (const [id, { displayName }] of witnesses) {
      if (!members.has(id)) members.set(id, { name: displayName, chats: [] });
      members.get(id).chats.push(chat);
    }
  }
  byId(period + '-activity-count').textContent = '(' + members.size + (members.size === 1 ? ' person)' : ' people)');
  const content = byId(period + '-activity');
  const toggle = document.querySelector(`.dashboard-section-toggle[aria-controls="${content.id}"]`);
  const footer = element('button', 'Team total ' + period + ' · ', 'activity-total');
  footer.type = 'button';
  footer.addEventListener('click', () => {
    toggle.click();
    toggle.focus();
  });
  footer.append(
    element('span', estimatedWitnessingTime(teamChats) || 'Time not recorded', 'activity-minutes'),
    document.createTextNode(' · ' + chatCountLabel(teamChats.length)),
  );
  content.replaceChildren();
  if (!members.size) {
    content.append(element('p', 'No witnessing activity logged.', 'empty'), footer);
    return;
  }
  const dateLabel = calendarDateFormatter.format(new Date(date + 'T12:00'));
  const list = element('ul', '', 'activity-members');
  for (const { name, chats } of [...members.values()].sort((first, second) => first.name.localeCompare(second.name))) {
    const item = element('li', '', 'activity-member');
    const profile = memberProfileLink(name, 'activity-profile');
    const time = estimatedWitnessingTime(chats);
    const button = element('button', '(' + chatCountLabel(chats.length) + ')', 'activity-chat-count');
    button.type = 'button';
    button.setAttribute('aria-haspopup', 'dialog');
    button.setAttribute('aria-label', 'View ' + chatCountLabel(chats.length) + ' for ' + name);
    button.addEventListener('click', () => showDayChats(dateLabel, chats, name));
    const metrics = element('div', '', 'activity-member-meta');
    if (time) metrics.append(element('span', time, 'activity-minutes'));
    metrics.append(button);
    item.append(profile, metrics);
    list.append(item);
  }
  content.append(list, footer);
}

for (const toggle of document.querySelectorAll('.dashboard-section-toggle')) {
  toggle.addEventListener('click', () => {
    const expanded = toggle.getAttribute('aria-expanded') === 'true';
    toggle.setAttribute('aria-expanded', String(!expanded));
    byId(toggle.getAttribute('aria-controls')).hidden = expanded;
  });
}

let activityRefreshTimeout;
byId('refresh-activity').addEventListener('click', async () => {
  const status = byId('activity-updated');
  if (!hostedTrackingHistory) renderHome();
  const refreshed = !hostedTrackingHistory || await loadHostedChatHistory();
  status.textContent = refreshed ? 'Updated at ' + timeFormatter.format(new Date()) : 'Could not refresh activity.';
  clearTimeout(activityRefreshTimeout);
  activityRefreshTimeout = setTimeout(() => {
    status.textContent = '';
  }, 5000);
});

function bindHoldAction(chip, action, allowRightClick = false) {
  let press;
  let suppressTap = false;
  chip.setAttribute('aria-keyshortcuts', 'Shift+Enter');
  chip.addEventListener('pointerdown', (event) => {
    suppressTap = false;
    if (event.pointerType !== 'touch' || !event.isPrimary) return;
    press = { id: event.pointerId, x: event.clientX, y: event.clientY, startedAt: event.timeStamp };
  });
  const movedTooFar = (event) => Math.hypot(event.clientX - press.x, event.clientY - press.y) > 10;
  chip.addEventListener('pointermove', (event) => {
    if (press?.id === event.pointerId && movedTooFar(event)) press = undefined;
  });
  chip.addEventListener('pointercancel', (event) => {
    if (press?.id === event.pointerId) press = undefined;
  });
  chip.addEventListener('pointerup', (event) => {
    if (press?.id !== event.pointerId) return;
    const held = !movedTooFar(event) && event.timeStamp - press.startedAt >= 450;
    press = undefined;
    if (!held) return;
    suppressTap = true;
    // Let the release finish before opening a dialog under the same pointer.
    setTimeout(() => { if (chip.isConnected) action(); }, 0);
  });
  chip.addEventListener('click', (event) => {
    if (!suppressTap || event.detail === 0) return;
    suppressTap = false;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);
  chip.addEventListener('contextmenu', (event) => {
    if (press || suppressTap || event.pointerType === 'touch') {
      event.preventDefault();
    } else if (allowRightClick) {
      event.preventDefault();
      action();
    }
  });
  chip.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' || !event.shiftKey) return;
    event.preventDefault();
    action();
  });
}

// Keep individual and team awards durable. Group team awards for each viewer
// when rendering, since team memberships and Home visibility can change.
function geographicMilestone(count) {
  return count === 25 || (count >= 50 && count % 50 === 0);
}

function awardGeographicAchievements(snapshot, chat) {
  if (!chat.locality || chat.sample || chat.origin === 'imported') return snapshot;
  const { id: cityId, name: city, country } = chat.locality;
  const awards = snapshot.geographicAchievements ?? [];
  const earnedIds = new Set(awards.map(({ id }) => id));
  const newAwards = [];
  const at = chat.loggedAt;
  const cityChats = [];
  const countryChats = [];
  const seen = new Set([chat.id]);
  for (const saved of snapshot.chats) {
    if (!saved.locality || saved.sample || saved.origin === 'imported' || seen.has(saved.id)) continue;
    seen.add(saved.id);
    if (saved.locality.id === cityId) cityChats.push(saved);
    if (saved.locality.country === country) countryChats.push(saved);
  }
  function award(key, title, scope) {
    const id = 'geography-' + key;
    if (earnedIds.has(id)) return;
    earnedIds.add(id);
    newAwards.push({ id, title, at, ...scope });
  }
  const countryName = new Intl.DisplayNames(['en'], { type: 'region' }).of(country);
  const cityLabel = new Intl.NumberFormat('en');
  for (const accountId of new Set([chat.submittedById, ...(chat.partnerAccountIds ?? [])])) {
    if (!accountId) continue;
    const scope = { accountId };
    const count = cityChats.filter((saved) => isChatParticipant(saved, accountId)).length + 1;
    if (count === 1) award('city-' + cityId + '-' + accountId, 'First chat in ' + city, scope);
    if (!countryChats.some((saved) => isChatParticipant(saved, accountId))) {
      award('country-' + country + '-' + accountId, 'First chat in ' + countryName, scope);
    }
    if (geographicMilestone(count)) {
      award('personal-' + cityId + '-' + count + '-' + accountId, cityLabel.format(count) + ' chats in ' + city, scope);
    }
  }
  for (const teamId of new Set(chatTeamIds(chat))) {
    const count = cityChats.filter((saved) => chatTeamIds(saved).includes(teamId)).length + 1;
    if (!geographicMilestone(count)) continue;
    const groupId = 'team-city-' + cityId + '-' + count;
    award(groupId + '-' + teamId, cityLabel.format(count) + ' chats in ' + city, { teamId, groupId });
  }
  return newAwards.length ? { ...snapshot, geographicAchievements: [...awards, ...newAwards] } : snapshot;
}

function geographicFeed(snapshot, teams) {
  const groups = new Map();
  for (const award of snapshot.geographicAchievements ?? []) {
    if (award.accountId === snapshot.accountId && award.accountId) {
      groups.set(award.id, { ...award, detail: 'Personal achievement', reactions: {} });
    }
    if (teams.has(award.teamId)) {
      const group = groups.get(award.groupId);
      if (group) group.teamNames.push(teams.get(award.teamId));
      else groups.set(award.groupId, {
        ...award, id: award.groupId, teamNames: [teams.get(award.teamId)], reactions: {},
      });
    }
  }
  return [...groups.values()].map((award) => award.teamNames
    ? { ...award, detail: award.teamNames.join(' · ') } : award);
}

function newGeographicAchievementCount(previous, next) {
  const memberships = new Map(accountTeamMemberships().map(({ id, name }) => [id, name]));
  const oldIds = new Set(geographicFeed(previous, memberships).map(({ id }) => id));
  const visible = homeTeamIds();
  const visibleMemberships = new Map([...memberships].filter(([id]) => visible.has(id)));
  return geographicFeed(next, visibleMemberships).filter(({ id }) => !oldIds.has(id)).length;
}

function renderAchievements() {
  const completedGoalExample = {
    id: 'sample-completed-goal',
    actor: 'Nick',
    title: 'Nick completed a goal: Chat every day for 7 days',
    detail: 'Sample goal completion · Today',
    reactions: { '🙌': ['Alex', 'Jordan'] },
  };
  const visibleTeams = homeTeamIds();
  const teams = new Map(accountTeamMemberships().filter(({ id }) => visibleTeams.has(id))
    .map(({ id, name }) => [id, name]));
  const recent = [
    ...(state.goalAnnouncements ?? []).filter((achievement) => showsOnHome(achievement, visibleTeams)),
    ...geographicFeed(state, teams),
  ].sort((first, second) => (second.at ?? '').localeCompare(first.at ?? ''));
  const samples = [completedGoalExample, ...sampleAchievements]
    .filter((achievement) => showsOnHome(achievement, visibleTeams));
  const feed = [...recent, ...samples];
  byId('more-achievements').hidden = feed.length <= visibleAchievements;
  byId('fewer-achievements').hidden = visibleAchievements <= defaultAchievementCount || feed.length <= defaultAchievementCount;
  byId('achievement-feed').replaceChildren(...feed.slice(0, visibleAchievements).map((achievement) => {
    const card = element('article', '', 'achievement');
    const chips = element('div', '', 'reaction-chips');
    const title = document.createElement('h3');
    const actor = achievement.actor ?? achievement.title.match(/^(.*?) completed a goal:/)?.[1];
    const trigger = element('button', actor ? achievement.title.slice(actor.length).trimStart() : achievement.title, 'achievement-trigger');
    trigger.type = 'button';
    trigger.setAttribute('aria-label', 'React to: ' + achievement.title);
    trigger.setAttribute('aria-haspopup', 'dialog');
    if (actor) {
      const link = memberProfileLink(actor, 'achievement-name');
      title.append(link, document.createTextNode(' '));
    }
    title.append(trigger);
    const summary = element('div', '', 'achievement-summary');
    const detail = achievement.at
      ? (achievement.detail ?? 'Goal completed') + ' · ' + dateFormatter.format(new Date(achievement.at))
      : achievement.detail;
    summary.append(title, element('p', detail));

    const selected = () => state.achievementReactions?.[achievement.id] ?? [];
    function reactorsFor(emoji) {
      const names = [...(achievement.reactions[emoji] ?? [])];
      if (selected().includes(emoji)) names.push(sampleGroup[0]);
      return names;
    }
    function saveReaction(emoji, active, status) {
      const current = selected();
      const next = active ? [...current, emoji] : current.filter((value) => value !== emoji);
      const reactions = { ...state.achievementReactions, [achievement.id]: next };
      if (!persist({ ...state, achievementReactions: reactions }, status)) return false;
      renderChips();
      return true;
    }
    function showReactors(initialEmoji) {
      showReactionView(achievement.title, initialEmoji, (emoji) =>
        reactorsFor(emoji).map((name) => name === sampleGroup[0] ? name + ' (you)' : name));
    }
    function renderChips() {
      chips.replaceChildren();
      for (const [emoji, label] of reactionChoices) {
        const names = reactorsFor(emoji);
        const reacted = selected().includes(emoji);
        if (!names.length) continue;
        const chip = element('button', emoji + ' ' + names.length, 'reaction-button');
        bindReactionChip(chip, chips, emoji, label, names.length, reacted,
          () => showReactors(emoji), saveReaction, trigger);
        const namesWithYou = names.map((name) => name === sampleGroup[0] ? name + ' (you)' : name);
        chips.append(reactionChip(chip, namesWithYou, 'reactors-' + achievement.id + '-' + [...reactionChoices.keys()].indexOf(emoji)));
      }
    }
    function openReactions() {
      renderReactionPicker('React to achievement', selected, saveReaction);
    }
    bindReactionCard(card, openReactions);
    renderChips();
    card.append(summary, chips);
    return card;
  }));
}

byId('more-achievements').addEventListener('click', () => {
  visibleAchievements += 10;
  renderAchievements();
  if (byId('more-achievements').hidden) byId('fewer-achievements').focus({ preventScroll: true });
});
byId('fewer-achievements').addEventListener('click', () => {
  visibleAchievements = defaultAchievementCount;
  renderAchievements();
  byId('more-achievements').focus();
});

function historyDay(date, chats) {
  const label = dateFormatter.format(new Date(date + 'T12:00'));
  return [element('h3', label, 'history-date'), ...chats.map((chat) => conversationRow(chat))];
}

function displayedChats(date) {
  const saved = chatsByDate.get(date) ?? [];
  if (hostedTrackingHistory) return hostedChatAccountId ? selectChatRecords(saved, hostedChatAccountId) : [];
  const samples = sampleChatsByDate.get(date) ?? [];
  return [...saved, ...samples].sort((first, second) => second.occurredAt.localeCompare(first.occurredAt));
}

function displayedHistory() {
  const today = localDateTime().slice(0, 10);
  const dates = new Set(chatsByDate.keys());
  for (const date of sampleChatsByDate.keys()) {
    if (date <= today) dates.add(date);
  }
  return [...dates].sort().reverse().map((date) => [date, displayedChats(date)]);
}

function renderEarlierChats() {
  const todayDate = localDateTime().slice(0, 10);
  const visibleTeams = homeTeamIds();
  const today = (chatsByDate.get(todayDate) ?? []).filter((chat) => showsOnHome(chat, visibleTeams));
  const limit = initialTodayChatLimit + extraDashboardChats;
  byId('today-count').textContent = '(' + today.length + ')';
  byId('today-list').replaceChildren(...(today.length
    ? today.slice(0, limit).map((chat) => conversationRow(chat))
    : [element('p', 'No chats logged today.', 'empty')]));

  let remaining = Math.max(0, limit - Math.max(today.length, initialTodayChatLimit));
  const earlier = [...chatsByDate].filter(([date]) => date < todayDate)
    .map(([date, chats]) => [date, chats.filter((chat) => showsOnHome(chat, visibleTeams))])
    .filter(([, chats]) => chats.length);
  const shown = [];
  for (const [date, chats] of earlier) {
    if (!remaining) break;
    const batch = chats.slice(0, remaining);
    shown.push(...historyDay(date, batch));
    remaining -= batch.length;
  }
  byId('earlier-chats').replaceChildren(...shown);
  const hiddenToday = Math.max(0, today.length - initialTodayChatLimit);
  const available = earlier.reduce((count, [, chats]) => count + chats.length, hiddenToday);
  byId('more-chats').disabled = extraDashboardChats >= available;
  byId('collapse-dashboard-chats').hidden = extraDashboardChats === 0;
}

byId('more-chats').addEventListener('click', () => {
  extraDashboardChats += dashboardChatBatch;
  renderEarlierChats();
  if (byId('more-chats').disabled) byId('collapse-dashboard-chats').focus({ preventScroll: true });
});

byId('collapse-dashboard-chats').addEventListener('click', () => {
  extraDashboardChats = 0;
  renderEarlierChats();
  byId('more-chats').focus();
});

const logDateFilter = byId('log-date-filter');
const backToTop = byId('back-to-top');

function updateBackToTop() {
  const visible = window.scrollY > 320;
  backToTop.classList.toggle('is-visible', visible);
  backToTop.tabIndex = visible ? 0 : -1;
}

window.addEventListener('scroll', updateBackToTop, { passive: true });
backToTop.addEventListener('click', () => {
  document.querySelector('main:not([hidden]) h1')?.focus({ preventScroll: true });
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({ top: 0, behavior: reducedMotion ? 'instant' : 'smooth' });
});
const logCustomRange = byId('log-custom-range');
const clearLogFilters = byId('clear-log-filters');
let logOutcome = null;
let customLogRange = [];

function chatDateBounds(preset, customRange, now = new Date()) {
  const year = now.getFullYear();
  const today = localDateTime(now).slice(0, 10);
  if (preset === 'this-year') return [year + '-01-01', today];
  if (preset === 'last-year') return [(year - 1) + '-01-01', (year - 1) + '-12-31'];
  if (preset === 'custom') return customRange;
  if (preset === '30-days') return [localDateTime(shiftDays(now, -29)).slice(0, 10), today];
  if (preset === '6-months' || preset === '12-months') {
    const month = now.getMonth() - (preset === '6-months' ? 6 : 12);
    const lastDay = new Date(year, month + 1, 0).getDate();
    const start = new Date(year, month, Math.min(now.getDate(), lastDay), 12);
    return [localDateTime(start).slice(0, 10), today];
  }
  return [];
}

logDateFilter.addEventListener('change', () => {
  logCustomRange.hidden = logDateFilter.value !== 'custom';
  renderFullLog();
});
logCustomRange.addEventListener('input', () => logCustomRange.elements.through.setCustomValidity(''));
logCustomRange.addEventListener('submit', (event) => {
  event.preventDefault();
  const { from, through } = logCustomRange.elements;
  if (from.value > through.value) {
    through.setCustomValidity('Choose an end date on or after the start date.');
    through.reportValidity();
    return;
  }
  customLogRange = [from.value, through.value];
  renderFullLog();
});
clearLogFilters.addEventListener('click', () => {
  logOutcome = null;
  customLogRange = [];
  logCustomRange.reset();
  logCustomRange.elements.through.setCustomValidity('');
  logCustomRange.hidden = true;
  logDateFilter.value = 'all';
  renderFullLog();
  logDateFilter.focus();
});

function renderFullLog() {
  const historyDays = displayedHistory();
  const [from, through] = chatDateBounds(logDateFilter.value, customLogRange);
  const days = historyDays.filter(([date]) => !from || (date >= from && date <= through));
  const totals = outcomes.map(() => 0);
  const totalChats = historyDays.reduce((total, [, chats]) => total + chats.length, 0);
  for (const [, chats] of days) {
    for (const chat of chats) totals[chat.outcome] += 1;
  }
  clearLogFilters.hidden = logOutcome === null && logDateFilter.value === 'all';
  byId('log-chat-count').textContent = totalChats.toLocaleString();
  byId('log-count-label').textContent = totalChats === 1 ? 'chat logged' : 'chats logged';
  byId('progress-grid').replaceChildren(...outcomes.map(([icon, label], index) => {
    const row = document.createElement('tr');
    const progress = document.createElement('td');
    const content = element('button', '', 'progress-label progress-filter');
    content.type = 'button';
    content.setAttribute('aria-pressed', String(logOutcome === index));
    content.setAttribute('aria-controls', 'history-list');
    content.addEventListener('click', () => {
      logOutcome = logOutcome === index ? null : index;
      renderFullLog();
      byId('progress-grid').rows[index].querySelector('button').focus({ preventScroll: true });
    });
    const emoji = element('span', icon, 'progress-emoji');
    emoji.setAttribute('aria-hidden', 'true');
    content.append(emoji, element('span', label));
    progress.append(content);
    row.append(progress, element('td', totals[index]));
    return row;
  }));

  const history = byId('history-list');
  const matches = days.map(([date, chats]) => [date, chats.filter((chat) => logOutcome === null || chat.outcome === logOutcome)]);
  const count = matches.reduce((total, [, chats]) => total + chats.length, 0);
  const filtered = Boolean(from) || logOutcome !== null;
  byId('history-title').textContent = filtered ? 'Matching chats (' + count.toLocaleString() + ')' : 'All chats';
  history.replaceChildren(...matches.flatMap(([date, chats]) => chats.length ? historyDay(date, chats) : []));
  if (!history.children.length) history.append(element('p', filtered ? 'No chats match these filters.' : 'No chats logged yet.', 'empty'));
}

// Personal calendar uses the same local dates and rows as Home and history.
function makeCalendarSamples(now) {
  const conversations = [
    { person: 'Avery', location: 'Market Square', notes: 'Asked if we could continue the conversation another day.', outcome: 4 },
    { person: 'Jamie', location: 'Riverside Park', notes: 'Had time to work through the checking questions together.', outcome: 5 },
    { person: 'Morgan', location: 'Library Plaza', notes: 'Already a believer. We talked about how to encourage one another.', outcome: 8 },
    { person: 'Casey', location: 'Station Square', notes: 'Listened through the whole conversation and had a few questions.', outcome: 6 },
    { person: 'Riley', location: 'Oak Street', notes: 'We talked briefly about God before they had to leave.', outcome: 1 },
    { person: 'Taylor', location: 'Elm Park', notes: 'Professed faith after we finished talking.', outcome: 7 },
  ];
  const samples = new Map();
  const teammates = sampleGroup.slice(1);
  const dates = Array.from(
    { length: new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() },
    (_, index) => new Date(now.getFullYear(), now.getMonth(), index + 1, 12),
  );
  for (const day of [2, 5, 9, 14, 16, 21, 23, 27, 30]) {
    dates.push(new Date(now.getFullYear(), 10, day, 12));
  }
  for (const date of dates) {
    const key = localDateTime(date).slice(0, 10);
    const day = date.getDate();
    const count = ((day * day * 7 + day * 17 + date.getMonth() * 13) % 11) % 3 + 1;
    samples.set(key, Array.from({ length: count }, (_, index) => {
      const example = conversations[(day + index * 5) % conversations.length];
      const teammateCount = ((day * 5 + index + date.getMonth()) % 3) + 1;
      const partners = Array.from({ length: teammateCount }, (_, offset) => {
        return teammates[(day * 7 + date.getMonth() + index * 2 + offset * 4) % teammates.length];
      });
      return {
        ...example,
        id: 'sample-' + key + '-' + index,
        sample: true,
        sampleReactions: index === 0 ? { '🙌': [partners[0]] } : undefined,
        duration: ['under-10m', '10-20m', 'about-30m', 'about-45m'][(day + index) % 4],
        occurredAt: key + ['T17:15', 'T14:30', 'T10:00'][index],
        partners,
        hearers: example.outcome >= 4 && example.outcome <= 7 ? '1' : '',
        professions: example.outcome === 7 ? '1' : '',
      };
    }));
  }
  const photos = [
    '472155628_10170403605870430_6780642950285398556_n.jpg',
    '472202963_10170462759410430_1182468402409916949_n.jpg',
    '472326348_10170457704825430_4592633812576428749_n.jpg',
    '498310109_10171648181510430_3724203805135543269_n.jpg',
  ];
  const today = localDateTime(now).slice(0, 10);
  const recentDates = [...samples.keys()].filter((date) => date <= today).sort().reverse();
  const recentChats = recentDates.flatMap((date) => samples.get(date))
    .filter((chat) => !state.sampleChatEdits?.[chat.id]);
  photos.forEach((file, index) => {
    if (recentChats[index]) recentChats[index].photo = '/example-photos/' + file;
  });
  return [...samples.values()].flat();
}

function groupSampleChats() {
  const edits = state.sampleChatEdits ?? {};
  const chats = [...sampleChats.filter((chat) => !edits[chat.id]), ...Object.values(edits)];
  const grouped = new Map();
  for (const chat of chats) {
    const date = chat.occurredAt.slice(0, 10);
    if (!grouped.has(date)) grouped.set(date, []);
    grouped.get(date).push(chat);
  }
  return grouped;
}

function chatCountLabel(count) {
  return count + (count === 1 ? ' chat' : ' chats');
}

function renderCalendar() {
  const monthLabel = monthFormatter.format(calendarMonth);
  const monthButton = byId('calendar-month');
  monthButton.textContent = monthLabel;
  monthButton.setAttribute('aria-label', monthLabel + ', return to current month');

  const today = localDateTime().slice(0, 10);
  const days = byId('calendar-days');
  days.replaceChildren();
  for (let index = 0; index < calendarMonth.getDay(); index += 1) {
    const blank = document.createElement('span');
    blank.setAttribute('aria-hidden', 'true');
    days.append(blank);
  }

  const visibleTeams = homeTeamIds();
  let activeDays = 0;
  let totalChats = 0;
  const nextMonth = firstDayOfMonth(calendarMonth, 1);
  for (let date = calendarMonth; date < nextMonth; date = shiftDays(date, 1)) {
    const key = localDateTime(date).slice(0, 10);
    const chats = displayedChats(key).filter((chat) => showsOnHome(chat, visibleTeams));
    const count = chats.length;
    const button = element('button', '', 'calendar-day');
    button.append(element('span', date.getDate(), 'calendar-day-number'));
    button.type = 'button';
    const dateLabel = calendarDateFormatter.format(date);
    button.setAttribute('aria-label', dateLabel + ', ' + chatCountLabel(count));
    button.dataset.date = key;
    button.setAttribute('aria-pressed', String(key === selectedDashboardDate));
    if (key === today) button.setAttribute('aria-current', 'date');
    if (count) {
      activeDays += 1;
      totalChats += count;
      button.classList.add('active');
      const mark = element('span', '✓ ' + count, 'calendar-day-mark');
      mark.setAttribute('aria-hidden', 'true');
      button.append(mark);
    }
    if (count) {
      button.addEventListener('click', () => {
        selectedDashboardDate = key;
        days.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
        button.setAttribute('aria-pressed', 'true');
        showDayChats(dateLabel, chats);
      });
    } else {
      button.setAttribute('aria-disabled', 'true');
      button.tabIndex = -1;
    }
    days.append(button);
  }
  const totals = byId('calendar-totals');
  totals.textContent = activeDays + (activeDays === 1 ? ' active day' : ' active days') + ' · ' + chatCountLabel(totalChats);
}

function refreshCalendarToday() {
  const today = localDateTime().slice(0, 10);
  for (const day of document.querySelectorAll(':is(#calendar-days, #event-calendar-days) [data-date]')) {
    if (day.dataset.date === today) day.setAttribute('aria-current', 'date');
    else day.removeAttribute('aria-current');
  }
}

let calendarTodayTimer;
function scheduleCalendarTodayRefresh() {
  clearTimeout(calendarTodayTimer);
  refreshCalendarToday();
  const midnight = new Date();
  midnight.setHours(24, 0, 0, 0);
  calendarTodayTimer = setTimeout(scheduleCalendarTodayRefresh, midnight - Date.now());
}
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) scheduleCalendarTodayRefresh();
});
scheduleCalendarTodayRefresh();

function showDayChats(dateLabel, chats, member) {
  const caption = !member || member === sampleGroup[0] ? 'Your witnessing log' : member + '’s witnessing log';
  byId('calendar-day-caption').textContent = caption;
  byId('calendar-day-title').textContent = dateLabel;
  byId('calendar-day-total').textContent = chatCountLabel(chats.length);
  byId('calendar-day-chats').replaceChildren(...(chats.length
    ? chats.map((chat) => conversationRow(chat))
    : [element('p', 'No chats logged on this day.', 'empty')]));
  calendarDayPicker.showModal();
}

function moveCalendar(offset) {
  calendarMonth = firstDayOfMonth(calendarMonth, offset);
  renderCalendar();
}

byId('previous-month').addEventListener('click', () => moveCalendar(-1));
byId('next-month').addEventListener('click', () => moveCalendar(1));
byId('calendar-month').addEventListener('click', () => {
  calendarMonth = firstDayOfMonth(new Date());
  renderCalendar();
});
byId('close-calendar-day').addEventListener('click', () => calendarDayPicker.close());

let calendarSwipeStart;
byId('calendar-days').addEventListener('touchstart', (event) => {
  calendarSwipeStart = event.touches.length === 1 ? event.touches[0] : undefined;
}, { passive: true });
byId('calendar-days').addEventListener('touchend', (event) => {
  if (!calendarSwipeStart) return;
  const end = event.changedTouches[0];
  const distance = end.clientX - calendarSwipeStart.clientX;
  const height = end.clientY - calendarSwipeStart.clientY;
  calendarSwipeStart = undefined;
  if (Math.abs(distance) < 50 || Math.abs(distance) < Math.abs(height)) return;
  moveCalendar(distance < 0 ? 1 : -1);
}, { passive: true });

// Outcome selection, in-memory form state, and saving
function partnerNames(value) {
  // Earlier prototype drafts and logs stored partners as plain text.
  if (Array.isArray(value)) return value;
  return (value ?? '').split(',').map((name) => name.trim()).filter(Boolean);
}

function lastChatLocation(previous, now = new Date()) {
  const latestTime = now.getTime();
  const cutoff = latestTime - 12 * 60 * 60 * 1000;
  const chats = previous ? [previous, ...state.chats] : state.chats;
  let mostRecent = cutoff;
  let location = '';
  for (const chat of selectChatRecords(chats, state.accountId)) {
    const occurredAt = Date.parse(chat.occurredAt);
    if (chat.location?.trim() && occurredAt > mostRecent && occurredAt <= latestTime) {
      mostRecent = occurredAt;
      location = chat.location;
    }
  }
  return location;
}

function recentMatches(values, query = '') {
  const search = query.trim().toLocaleLowerCase();
  const matches = new Map();
  for (const value of values) {
    const label = value?.trim();
    if (!label) continue;
    const key = label.toLocaleLowerCase();
    if (key.includes(search) && !matches.has(key)) matches.set(key, label);
    if (matches.size === 5) break;
  }
  return [...matches.values()];
}

function recentChatLocations(query = '') {
  return recentMatches(selectChatRecords(state.chats, state.accountId).map((chat) => chat.location), query);
}

function bindRecentSuggestions(field, suggestions, getMatches, { onFocus, showOnFocus = true } = {}) {
  const wrapper = suggestions.parentElement;
  field.setAttribute('autocomplete', 'off');
  field.setAttribute('aria-controls', suggestions.id);
  function render(query) {
    const options = getMatches(query).map((value) => {
      const button = element('button', value);
      button.type = 'button';
      return button;
    });
    suggestions.replaceChildren(...options);
    suggestions.hidden = !options.length;
  }
  function showRecent() {
    render('');
    onFocus?.();
  }
  if (showOnFocus) field.addEventListener('focus', showRecent);
  field.addEventListener('click', showRecent);
  field.addEventListener('input', () => {
    if (document.activeElement === field) render(field.value);
  });
  suggestions.addEventListener('pointerdown', (event) => {
    if (event.target.closest('button')) event.preventDefault();
  });
  suggestions.addEventListener('click', (event) => {
    const option = event.target.closest('button');
    if (!option) return;
    field.value = option.textContent;
    field.dispatchEvent(new Event('input', { bubbles: true }));
    field.focus();
    suggestions.hidden = true;
  });
  wrapper.addEventListener('focusout', (event) => {
    if (!wrapper.contains(event.relatedTarget)) suggestions.hidden = true;
  });
  wrapper.addEventListener('keydown', (event) => {
    if (suggestions.hidden) return;
    if (event.key === 'ArrowDown' && event.target === field) {
      event.preventDefault();
      suggestions.querySelector('button')?.focus();
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      field.focus();
      suggestions.hidden = true;
    }
  });
}

const locationSuggestions = byId('chat-location-options');
bindRecentSuggestions(fields.location, locationSuggestions, recentChatLocations, {
  onFocus() {
    if (!editedChat && activeChatDraft() && !activeChatDraft().locationEdited && fields.location.value) {
      fields.location.select();
    }
  },
});

const eventSuggestionFields = ['title', 'location', 'address'];
for (const field of eventSuggestionFields) {
  bindRecentSuggestions(byId('event-' + field + '-input'), byId('event-' + field + '-options'), (query) => {
    const events = availableEvents().filter((event) => event.id !== editedEvent?.id)
      .sort((first, second) => new Date(second.start) - new Date(first.start));
    return recentMatches(events.map((event) => event[field]), query);
  }, { showOnFocus: field !== 'title' });
}
eventPicker.addEventListener('close', () => {
  for (const field of eventSuggestionFields) byId('event-' + field + '-options').hidden = true;
});

function chatSelectableEvents() {
  return hostedTrackingHistory ? hostedEventRecords : availableEvents();
}

function sameDayEventsForChat(occurredAt) {
  const timestamp = occurredAt || newChatDateTime();
  const date = timestamp.slice(0, 10);
  const chatTime = new Date(timestamp).getTime();
  return chatSelectableEvents().filter((event) => eventOccursOn(event, date))
    .sort((first, second) => {
      const distance = (event) => eventStartDay(event) === date ? Math.abs(new Date(event.start) - chatTime) : Infinity;
      return distance(first) - distance(second) || new Date(first.start) - new Date(second.start);
    });
}

function applyChatEventDefault(draft, previous) {
  const options = sameDayEventsForChat(draft.occurredAt);
  const chosen = options.find((event) => event.id === draft.eventId);
  if (draft.manualEventSelection && draft.eventId && !chosen) draft.manualEventSelection = false;
  const lastLocation = lastChatLocation(previous);
  draft.locationEdited ??= Boolean(draft.location && draft.location !== lastLocation);
  const event = draft.manualEventSelection && !draft.eventId ? undefined
    : draft.manualEventSelection && chosen ? chosen
      : options.find((option) => (hostedTrackingHistory ? eventRsvp(option) : state.eventRsvps?.[option.id]) === 'Going');
  draft.eventId = event?.id ?? '';
  if (!draft.locationEdited) draft.location = event?.title || lastLocation;
  return draft;
}

function renderChatEventChoice(draft) {
  const select = byId('chat-event-choice');
  const options = sameDayEventsForChat(draft.occurredAt);
  if (draft.eventId && !options.some((event) => event.id === draft.eventId)) {
    const linked = chatSelectableEvents().find((event) => event.id === draft.eventId);
    if (linked) options.push(linked);
  }
  const retainedEventId = hostedTrackingHistory && editedChat?.eventId === draft.eventId
    && !options.some(({ id }) => id === draft.eventId) ? draft.eventId : '';
  byId('chat-event-field').hidden = !options.length && !retainedEventId;
  select.replaceChildren(new Option('No event', ''), ...options.map((event) =>
    new Option(event.title + ' · ' + (event.endDate && eventStartDay(event) !== (draft.occurredAt ?? '').slice(0, 10)
      ? 'Multi-day event' : timeFormatter.format(new Date(event.start))), event.id)));
  if (retainedEventId) select.add(new Option('Previously linked event', retainedEventId));
  select.value = retainedEventId || (options.some((event) => event.id === draft.eventId) ? draft.eventId : '');
}

byId('chat-event-choice').addEventListener('change', (event) => {
  const eventId = event.target.value;
  const selected = chatSelectableEvents().find((item) => item.id === eventId);
  const draft = { ...activeChatDraft(), eventId, manualEventSelection: true };
  if (!editedChat && !draft.locationEdited) {
    draft.location = selected?.title || lastChatLocation();
    fields.location.value = draft.location;
  }
  updateChatDraft(draft);
});

function freshDraft(outcome, previous) {
  return applyChatEventDefault({
    outcome,
    occurredAt: newChatDateTime(),
    person: '',
    location: '',
    locationEdited: false,
    partners: [...new Set([sampleGroup[0], ...partnerNames(previous?.partners)])],
    guestWitnesses: previous?.guestWitnesses ?? [],
    duration: defaultDuration,
    church: '',
    notes: '',
    hearers: '1',
    professions: '1',
  }, previous);
}

function newChatDateTime(now = new Date()) {
  const minute = Math.floor(now.getMinutes() / 15) * 15;
  return localDateTime(now).slice(0, 14) + String(minute).padStart(2, '0');
}

function formatDateTime(timestamp) {
  const date = new Date(timestamp);
  return dateFormatter.format(date) + ' · ' + timeFormatter.format(date);
}

function setEventStart(timestamp, endDate = '') {
  eventForm.elements.start.value = timestamp;
  eventForm.elements.endDate.value = endDate;
  const start = new Date(timestamp);
  const display = byId('event-date-time-value');
  if (endDate) {
    const { weekday, range } = formatEventDateRange(start, endDate);
    display.textContent = weekday + ', ' + range + ' · ' + timeFormatter.format(start);
  } else {
    display.textContent = formatDateTime(timestamp);
  }
}

function renderDateTime() {
  const timestamp = activeChatDraft().occurredAt || localDateTime();
  const date = new Date(timestamp);
  const dateLabel = dateFormatter.format(date);
  const timeLabel = timeFormatter.format(date);
  byId('chat-date-value').textContent = dateLabel;
  byId('chat-time-value').textContent = timeLabel;
  byId('edit-date-time').setAttribute('aria-label', 'Edit date and time: ' + [dateLabel, timeLabel].join(', '));
}

function renderChatDuration() {
  const button = byId('cycle-chat-duration');
  const label = durationLabels.get(chatDuration()) ?? 'Not recorded';
  button.textContent = label;
  button.setAttribute('aria-label', 'Duration: ' + label + '. Show next duration');
}

function activeChatDraft() {
  return editedChat ?? chatDraft;
}

function chatDuration() {
  return activeChatDraft().duration ?? (editedChat ? undefined : defaultDuration);
}

function updateChatDraft(draft) {
  if (editedChat) {
    editedChat = draft;
    byId('form-status').textContent = '';
    return;
  }
  chatDraft = draft;
}

function openDateTimePicker(timestamp, onConfirm, range) {
  onDateTimeChosen = onConfirm;
  pickingDateRange = Boolean(range);
  datePickerOnly = Boolean(range?.dateOnly);
  byId('date-time-title').textContent = datePickerOnly ? 'Date range' : 'Date and time';
  byId('date-picker-time-fields').hidden = datePickerOnly;
  byId('date-range-presets').hidden = !datePickerOnly;
  chosenPickerEndDate = range?.endDate || '';
  pickerRangeAnchor = null;
  byId('event-range-hint').hidden = !pickingDateRange;
  const hour = Number(timestamp.slice(11, 13));
  const minute = timestamp.slice(14, 16);
  const minutes = byId('chat-minute');
  originalMinute = minute;
  minutes.value = minute;
  const originalTime = byId('original-chat-time');
  originalTime.hidden = minutes.value !== '';
  originalTime.textContent = originalTime.hidden ? '' : 'Original time: ' + timeFormatter.format(new Date(timestamp));
  chosenPickerDate = datePickerOnly ? range.startDate : timestamp.slice(0, 10);
  pickerMonth = firstDayOfMonth(new Date((chosenPickerDate || timestamp.slice(0, 10)) + 'T12:00'));
  renderDatePickerDays();
  byId('chat-hour').value = String(hour % 12 || 12);
  setPickerPeriod(hour >= 12 ? 'PM' : 'AM');
  for (const menu of desktopTimeMenus) menu.update();
  dateTimePicker.showModal();
}

function renderDatePickerDays() {
  const month = byId('date-picker-month');
  month.textContent = monthFormatter.format(pickerMonth);
  month.setAttribute('aria-label', month.textContent + ', return to today');
  const days = byId('date-picker-days');
  days.replaceChildren();
  for (let index = 0; index < pickerMonth.getDay(); index += 1) {
    days.append(document.createElement('span'));
  }
  const today = localDateTime().slice(0, 10);
  const nextMonth = firstDayOfMonth(pickerMonth, 1);
  for (let date = pickerMonth; date < nextMonth; date = shiftDays(date, 1)) {
    const key = localDateTime(date).slice(0, 10);
    const button = element('button', date.getDate(), 'calendar-day');
    button.type = 'button';
    button.dataset.date = key;
    const inRange = chosenPickerEndDate && key > chosenPickerDate && key < chosenPickerEndDate;
    button.classList.toggle('in-event-range', Boolean(inRange));
    const boundary = key === chosenPickerDate || key === chosenPickerEndDate;
    button.setAttribute('aria-label', calendarDateFormatter.format(date) + (inRange ? ', in selected range' : ''));
    button.setAttribute('aria-pressed', String(boundary));
    if (key === today) button.setAttribute('aria-current', 'date');
    button.addEventListener('click', () => {
      if (pickingDateRange) {
        if (pickerRangeAnchor && key > pickerRangeAnchor) {
          chosenPickerEndDate = key;
          pickerRangeAnchor = null;
        } else {
          chosenPickerDate = key;
          chosenPickerEndDate = '';
          pickerRangeAnchor = key;
        }
        renderDatePickerDays();
        days.querySelector('[data-date="' + key + '"]')?.focus({ preventScroll: true });
        return;
      }
      chosenPickerDate = key;
      days.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
      button.setAttribute('aria-pressed', 'true');
    });
    days.append(button);
  }
}

byId('date-picker-month').addEventListener('click', () => {
  const today = new Date();
  if (!pickingDateRange) chosenPickerDate = localDateTime(today).slice(0, 10);
  pickerMonth = firstDayOfMonth(today);
  renderDatePickerDays();
});

for (const [id, offset] of [['previous-picker-month', -1], ['next-picker-month', 1]]) {
  byId(id).addEventListener('click', () => {
    pickerMonth = firstDayOfMonth(pickerMonth, offset);
    renderDatePickerDays();
  });
}

function resizeAutoGrowTextareas(container) {
  for (const field of container.querySelectorAll('textarea.auto-grow')) {
    if (!field.getClientRects().length) continue;
    field.style.height = 'auto';
    field.style.height = field.scrollHeight + field.offsetHeight - field.clientHeight + 'px';
  }
}

for (const field of document.querySelectorAll('textarea.auto-grow')) {
  field.addEventListener('input', () => resizeAutoGrowTextareas(field.form));
}

function capChatCount(name, value) {
  const limit = chatCountLimits[name];
  return typeof limit === 'number' && Number(value) > limit ? String(limit) : value;
}

function loadForm() {
  clearFormFieldErrors(form);
  let draft = activeChatDraft();
  // Drafts saved before the logger default may be missing the selection.
  if (!editedChat && !partnerNames(draft.partners).includes(sampleGroup[0])) {
    draft = { ...draft, partners: [sampleGroup[0], ...partnerNames(draft.partners)] };
    updateChatDraft(draft);
  }
  byId('save-another').hidden = Boolean(editedChat);
  for (const input of form.querySelectorAll('input[name], textarea')) input.value = capChatCount(input.name, draft[input.name]);
  resizeAutoGrowTextareas(form);
  renderDateTime();
  renderChatDuration();
  renderChatEventChoice(draft);
  renderDraftChatPhoto();
  renderSelectedPartners();
  updateReuseDetailsControl();
  const [icon, label] = outcomes[draft.outcome];
  byId('outcome-label').textContent = draft.outcome + ' ' + icon + ' ' + label;
  const showHearers = draft.outcome >= 4 && draft.outcome <= 7;
  byId('chat-counts').hidden = !showHearers;
  fields.hearers.disabled = !showHearers;
  byId('professions-field').hidden = draft.outcome !== 7;
  fields.professions.disabled = draft.outcome !== 7;
  locationSuggestions.hidden = true;
}

function partnerProfile(name) {
  if (hostedTrackingHistory) {
    const displayName = hostedChatUsers.get(name) || (name === sampleGroup[0] ? hostedChatUsers.get(hostedChatAccountId) : name) || name;
    return { firstName: displayName, displayName };
  }
  if (name === sampleGroup[0]) {
    const profile = state.profile ?? {};
    return {
      firstName: profile.firstName || name,
      lastName: profile.lastName,
      displayName: accountDisplayName(profile),
      username: previewUsername,
    };
  }
  return { firstName: name, displayName: name, ...sampleProfiles.get(name) };
}

function chatPartnerAccountId(name, accountId) {
  if (name === sampleGroup[0]) return accountId;
  if (sampleAccountIds.has(name)) return sampleAccountIds.get(name);
  const matches = [...sampleProfiles].filter(([, profile]) => name === profile.displayName || name === profile.username);
  return matches.length === 1 ? sampleAccountIds.get(matches[0][0]) : undefined;
}

function chatAccountProfile(accountId) {
  if (accountId === state.accountId) return partnerProfile(sampleGroup[0]);
  const member = [...sampleAccountIds].find(([, id]) => id === accountId);
  return member && partnerProfile(member[0]);
}

function withChatAttribution(chat, accountId) {
  const submittedById = chat.submittedById ?? accountId;
  if (chat.origin === 'imported') return { ...chat, submittedById, partnerAccountIds: [] };
  const partnerAccountIds = [...new Set(partnerNames(chat.partners)
    .map((name) => chatPartnerAccountId(name, accountId))
    .filter((id) => id && id !== submittedById))];
  return { ...chat, submittedById, partnerAccountIds };
}

function renderSelectedPartners() {
  const draft = activeChatDraft();
  const ownName = sampleGroup[0];
  const chips = partnerNames(draft.partners).filter((name) => name !== ownName).map((name) => {
    const profile = partnerProfile(name);
    return [profile.displayName || profile.username?.replace(/^@/, '') || name, false];
  });
  chips.push(...(draft.guestWitnesses ?? []).map(({ name }) => [name, true]));
  if (!chips.length) chips.push(['+', false]);
  byId('partner-options').replaceChildren(...chips.map(([label, guest]) => {
    const chip = element('button', label, 'selected-partner');
    chip.type = 'button';
    chip.classList.toggle('guest-witness', guest);
    chip.setAttribute('aria-label', label === '+' ? 'Add witnesses' : 'Edit witnesses: ' + label + (guest ? ' (guest)' : ''));
    chip.setAttribute('aria-haspopup', 'dialog');
    chip.disabled = Boolean(editedChat?.hostedVersion);
    chip.addEventListener('click', openPartnerPicker);
    return chip;
  }));
}

const partnerPicker = byId('partner-picker');
const partnerSearch = byId('partner-search');
const openGuestWitness = byId('open-guest-witness');
const guestWitnessForm = byId('guest-witness-form');
const guestWitnessName = guestWitnessForm.elements.guestName;
const recentGuestWitnesses = byId('recent-guest-witnesses');
const showHiddenGuests = byId('show-hidden-guests');
const guestVisibilityDialog = byId('guest-visibility-dialog');
const guestVisibilityAction = byId('change-guest-visibility');
let pendingPartners;
let availableGuestWitnesses;
let orderedPartners;
let guestVisibilityTarget;

function guestWitnessesForAccount(chats, accountId) {
  const guests = new Map();
  for (const chat of chats) {
    if (chat.sample || !isChatParticipant(chat, accountId)) continue;
    for (const guest of chat.guestWitnesses ?? []) guests.set(guest.id, guest);
  }
  return guests;
}

function setGuestWitnessFormOpen(open) {
  guestWitnessForm.hidden = !open;
  openGuestWitness.setAttribute('aria-expanded', String(open));
  if (open) guestWitnessName.focus();
}

function recentGuestDirectory(chats) {
  const guests = new Map();
  for (const chat of chats) {
    if (chat.sample) continue;
    for (const guest of chat.guestWitnesses ?? []) {
      const date = guest.createdAt ?? chat.loggedAt ?? chat.occurredAt ?? '';
      const previous = guests.get(guest.id);
      if (!previous || date > previous.date) guests.set(guest.id, { guest, date });
    }
  }
  return [...guests.values()].sort((first, second) => second.date.localeCompare(first.date)).map(({ guest }) => guest);
}

function hiddenGuestIds() {
  return new Set(state.hiddenGuestWitnessIds?.[state.accountId] ?? []);
}

function openGuestVisibility(guest) {
  if (!partnerPicker.open || guestVisibilityDialog.open) return;
  guestVisibilityTarget = guest;
  const action = hiddenGuestIds().has(guest.id) ? 'Unhide guest' : 'Hide guest';
  byId('guest-visibility-title').textContent = guest.name;
  byId('guest-visibility-status').textContent = '';
  guestVisibilityAction.textContent = action;
  guestVisibilityDialog.showModal();
}

guestVisibilityAction.addEventListener('click', () => {
  if (!guestVisibilityDialog.open || !guestVisibilityTarget) return;
  const hidden = hiddenGuestIds();
  if (hidden.has(guestVisibilityTarget.id)) hidden.delete(guestVisibilityTarget.id);
  else hidden.add(guestVisibilityTarget.id);
  const hiddenGuestWitnessIds = { ...state.hiddenGuestWitnessIds, [state.accountId]: [...hidden] };
  if (!persist({ ...state, hiddenGuestWitnessIds }, byId('guest-visibility-status'))) return;
  guestVisibilityDialog.close();
  renderPartnerRoster();
  renderRecentGuestWitnesses();
  (guestWitnessForm.hidden ? partnerSearch : guestWitnessName).focus();
});
showHiddenGuests.addEventListener('change', renderRecentGuestWitnesses);

function renderRecentGuestWitnesses() {
  const query = guestWitnessName.value.trim().toLocaleLowerCase();
  const hidden = hiddenGuestIds();
  byId('show-hidden-guests-label').hidden = hidden.size === 0;
  if (!hidden.size) showHiddenGuests.checked = false;
  const matches = recentGuestDirectory(state.chats)
    .filter((guest) => hidden.has(guest.id) === showHiddenGuests.checked && guest.name.toLocaleLowerCase().includes(query))
    .slice(0, 6);
  recentGuestWitnesses.hidden = !matches.length;
  recentGuestWitnesses.replaceChildren(...matches.map((guest) => {
    const reuse = element('button', guest.name, 'button outline guest-witness');
    reuse.type = 'button';
    bindHoldAction(reuse, () => openGuestVisibility(guest), true);
    reuse.addEventListener('click', () => {
      if (hidden.has(guest.id)) {
        openGuestVisibility(guest);
        return;
      }
      availableGuestWitnesses.set(guest.id, guest);
      pendingPartners.add(guest.id);
      orderedPartners = hostedTrackingHistory ? [sampleGroup[0], ...Array.from(hostedChatUsers.keys())
    .filter((id) => id !== hostedChatAccountId)] : orderPartners(pendingPartners);
      guestWitnessName.value = '';
      setGuestWitnessFormOpen(false);
      partnerSearch.value = '';
      renderPartnerRoster();
      openGuestWitness.focus();
    });
    return reuse;
  }));
}

function orderPartners(selected) {
  const ownName = sampleGroup[0];
  const latestChat = new Map();
  const now = localDateTime();
  for (const chat of state.chats) {
    const occurredAt = chat.occurredAt;
    if (!occurredAt || occurredAt > now) continue;
    for (const name of partnerNames(chat.partners)) {
      if (name !== ownName && occurredAt > (latestChat.get(name) ?? '')) latestChat.set(name, occurredAt);
    }
    if (isChatParticipant(chat, state.accountId)) {
      for (const guest of chat.guestWitnesses ?? []) {
        if (occurredAt > (latestChat.get(guest.id) ?? '')) latestChat.set(guest.id, occurredAt);
      }
    }
  }
  const teammates = [...new Set([...sampleGroup.slice(1), ...selected, ...availableGuestWitnesses.keys()])]
    .filter((name) => name !== ownName);
  const displayName = (name) => availableGuestWitnesses.get(name)?.name ?? partnerProfile(name).displayName;
  teammates.sort((first, second) =>
    (latestChat.get(second) ?? '').localeCompare(latestChat.get(first) ?? '') || displayName(first).localeCompare(displayName(second)));
  return [ownName, ...teammates];
}

function renderPartnerRoster() {
  const search = partnerSearch.value.trim().replace(/^@/, '');
  const nameQuery = search.toLocaleLowerCase();
  const usernameQuery = search.toLowerCase();
  const options = [];
  const hidden = hiddenGuestIds();
  for (const name of orderedPartners) {
    if (stagingChatSave && name !== sampleGroup[0] && !stagingWitnesses.has(name)) continue;
    const guest = availableGuestWitnesses.get(name);
    if (guest && hidden.has(name) && !pendingPartners.has(name)) continue;
    const { firstName, lastName, displayName, username } = guest ? { firstName: guest.name, displayName: guest.name } : partnerProfile(name);
    const fullName = [firstName, lastName].filter(Boolean).join(' ');
    const matchesName = [displayName, fullName].some((value) => value.toLocaleLowerCase().includes(nameQuery));
    if (!matchesName && !username?.toLowerCase().includes(usernameQuery)) continue;
    const button = element('button', displayName + (guest ? ' (guest)' : ''), 'button outline');
    if (guest) {
      button.classList.add('guest-witness');
      bindHoldAction(button, () => openGuestVisibility(guest), true);
    }
    button.type = 'button';
    button.setAttribute('aria-pressed', String(pendingPartners.has(name)));
    button.disabled = name === sampleGroup[0];
    button.addEventListener('click', () => {
      if (pendingPartners.has(name)) pendingPartners.delete(name);
      else pendingPartners.add(name);
      button.setAttribute('aria-pressed', String(pendingPartners.has(name)));
      if (guest && hidden.has(name) && !pendingPartners.has(name)) renderPartnerRoster();
    });
    options.push(button);
  }
  byId('partner-roster').replaceChildren(...(options.length ? options : [element('p', 'No matching witnesses.')]));
}

function openPartnerPicker() {
  const draft = activeChatDraft();
  if (stagingChatSave || hostedTrackingHistory) openGuestWitness.hidden = true;
  availableGuestWitnesses = guestWitnessesForAccount(state.chats, state.accountId);
  for (const guest of draft.guestWitnesses ?? []) availableGuestWitnesses.set(guest.id, guest);
  pendingPartners = new Set([sampleGroup[0], ...partnerNames(draft.partners), ...(draft.guestWitnesses ?? []).map((guest) => guest.id)]);
  orderedPartners = hostedTrackingHistory ? [sampleGroup[0], ...Array.from(hostedChatUsers.keys())
    .filter((id) => id !== hostedChatAccountId)] : orderPartners(pendingPartners);
  partnerSearch.value = '';
  guestWitnessForm.reset();
  clearFormFieldErrors(guestWitnessForm);
  setGuestWitnessFormOpen(false);
  renderPartnerRoster();
  partnerPicker.showModal();
  // Leave the search keyboard closed until the user chooses to type.
}
partnerSearch.addEventListener('input', renderPartnerRoster);
openGuestWitness.addEventListener('click', () => {
  const opening = guestWitnessForm.hidden;
  if (opening) guestWitnessName.value = partnerSearch.value.trim();
  setGuestWitnessFormOpen(opening);
});
guestWitnessName.addEventListener('focus', renderRecentGuestWitnesses);
guestWitnessName.addEventListener('input', () => {
  setFormFieldError(guestWitnessName, '');
  renderRecentGuestWitnesses();
});
guestWitnessForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const name = guestWitnessForm.hidden ? '' : cleanEnteredText(guestWitnessName).trim().replace(/ +/g, ' ');
  const error = name ? enteredTextError(guestWitnessName) : '';
  setFormFieldError(guestWitnessName, error);
  if (error) {
    guestWitnessName.focus();
    return;
  }
  if (name) {
    const guest = { id: 'guest-' + crypto.randomUUID(), name, createdById: state.accountId, createdAt: new Date().toISOString() };
    availableGuestWitnesses.set(guest.id, guest);
    pendingPartners.add(guest.id);
  }
  const selected = [...pendingPartners];
  const draft = { ...activeChatDraft(), partners: selected.filter((name) => !availableGuestWitnesses.has(name)),
    guestWitnesses: selected.map((name) => availableGuestWitnesses.get(name)).filter(Boolean) };
  if (!editedChat) markVoiceManual(draft, 'partners');
  updateChatDraft(draft);
  renderSelectedPartners();
  partnerPicker.close();
});
byId('cancel-partners').addEventListener('click', () => partnerPicker.close());

function openChatEdit(chat, focusField) {
  const saved = (hostedTrackingHistory ? hostedHistoryChats : state.chats).find(({ id }) => id === chat.id);
  if (!canEditChat(chat) || !canEditChat(saved)) return false;
  cancelChatPhotoUpload();
  editedChat = { ...saved };
  if (saved.hostedVersion) {
    editedChat.partners = saved.partnerAccountIds;
    if (!editedChat.occurredAt.includes('T')) editedChat.occurredAt += 'T12:00';
  }
  if (calendarDayPicker.open) calendarDayPicker.close();
  chatEditDialog.append(form);
  byId('form-status').textContent = '';
  loadForm();
  chatEditDialog.showModal();
  resizeAutoGrowTextareas(form);
  if (focusField) {
    focusField.focus();
    const end = focusField.value.length;
    focusField.setSelectionRange(end, end);
  } else {
    byId('chat-edit-title').focus();
  }
  return true;
}

function restoreChatForm() {
  if (chatEditDialog.open) return;
  cancelChatPhotoUpload();
  editedChat = null;
  byId('chat').append(form);
}

let chatPhotoRequest = 0;
let chatPhotoProcessing = false;

function setChatPhotoProcessing(processing) {
  chatPhotoProcessing = processing;
  for (const button of form.querySelectorAll('button[type="submit"]')) button.disabled = processing;
}

function cancelChatPhotoUpload() {
  chatPhotoRequest += 1;
  setChatPhotoProcessing(false);
}

function renderDraftChatPhoto() {
  const preview = byId('draft-chat-photo');
  const photo = activeChatDraft()?.photo;
  setImagePreview(preview.querySelector('img'), photo);
  preview.hidden = !photo;
}

function openChatPhoto(photo, canRemove = false) {
  if (!photo) return;
  byId('large-chat-photo').src = photo;
  byId('remove-chat-photo').hidden = !canRemove;
  chatPhotoViewer.showModal();
}

byId('draft-chat-photo').addEventListener('click', () => openChatPhoto(activeChatDraft()?.photo, true));
byId('remove-chat-photo').addEventListener('click', () => {
  cancelChatPhotoUpload();
  const { photo, ...draft } = activeChatDraft();
  updateChatDraft({ ...draft, ...(hostedTrackingHistory ? { photoChanged: true } : {}) });
  renderDraftChatPhoto();
  chatPhotoViewer.close();
  byId('choose-chat-photo').focus();
});

function isMobileDevice({ userAgent, maxTouchPoints, userAgentData }) {
  return Boolean(userAgentData?.mobile)
    || /Android|iPhone|iPad|iPod/i.test(userAgent)
    // iPadOS can identify itself as a Mac when requesting desktop sites.
    || (/Macintosh/i.test(userAgent) && maxTouchPoints > 1);
}

const chatPhotoInput = byId('chat-photo-gallery');
byId('choose-chat-photo').addEventListener('click', () => chatPhotoInput.click());
const chatPhotoField = chatPhotoInput.closest('.chat-photo-field');
const compactChatLayout = window.matchMedia('(pointer: coarse), (max-width: 480px)');
const desktopChatNameExample = fields.person.placeholder;
const personHeading = byId('chat-person-heading');
const personSuggestions = byId('chat-person-options');

function previousOwnChat() {
  return state.chats.find((chat) => !chat.sample && chat.submittedById === state.accountId);
}

function showPersonSuggestions(show) {
  personSuggestions.hidden = !show;
  personHeading.setAttribute('aria-expanded', String(show));
}

function updateReuseDetailsControl() {
  personHeading.hidden = !compactChatLayout.matches || Boolean(editedChat) || !previousOwnChat();
  byId('chat-person-label').hidden = !personHeading.hidden;
  showPersonSuggestions(false);
}

function updateChatFieldLayout() {
  const compact = compactChatLayout.matches;
  const row = compact ? '.chat-name-field' : '.chat-church-field';
  const target = form.querySelector(row);
  if (chatPhotoField.parentElement !== target) target.append(chatPhotoField);
  fields.person.placeholder = compact ? 'Shadrach' : desktopChatNameExample;
  updateReuseDetailsControl();
}

compactChatLayout.addEventListener('change', updateChatFieldLayout);
updateChatFieldLayout();

const churchSuggestions = form.querySelector('.chat-church-options');
const churchField = churchSuggestions.parentElement;
const churchHeading = byId('chat-church-heading');
// Restore the Notes menu by enabling this flag.
const notesSuggestionsEnabled = false;
const notesHeading = byId('chat-notes-heading');
notesHeading.hidden = !notesSuggestionsEnabled;
byId('chat-notes-label').hidden = notesSuggestionsEnabled;
fields.notes.setAttribute('aria-labelledby', notesSuggestionsEnabled ? notesHeading.id : 'chat-notes-label');
const notesSuggestions = byId('chat-notes-options');

function showNotesSuggestions(show) {
  notesSuggestions.hidden = !show;
  notesHeading.setAttribute('aria-expanded', String(show));
}

function showChurchSuggestions(show) {
  churchSuggestions.hidden = !show;
  churchHeading.setAttribute('aria-expanded', String(show));
}

function playHaptic(cue) {
  const nativeHaptics = window.webkit?.messageHandlers?.goWitnessHaptic;
  if (nativeHaptics) nativeHaptics.postMessage(cue);
  else {
    const durations = { selection: 8, confirmation: 14, achievement: [35, 65, 35, 65, 35] };
    navigator.vibrate?.(durations[cue]);
  }
}

function bindSuggestionDrag(heading, menu, show) {
  heading.classList.add('hold-suggestion-label');
  let press;
  let touchClick = false;
  let selected;

  function updateChoice(event, vibrate = true) {
    press.slid ||= Math.hypot(event.clientX - press.x, event.clientY - press.y) >= 6;
    if (!press.slid) return;
    const option = document.elementFromPoint(event.clientX, event.clientY)?.closest('button');
    const next = menu.contains(option) ? option : null;
    if (selected === next) return;
    selected?.removeAttribute('data-drag-choice');
    selected = next;
    selected?.setAttribute('data-drag-choice', '');
    if (selected && vibrate) playHaptic('selection');
  }

  function finish(event) {
    if (press?.id !== event.pointerId) return;
    clearTimeout(press.timer);
    if (press.open) {
      if (event.type === 'pointerup') updateChoice(event, false);
      const option = event.type === 'pointerup' ? selected : null;
      selected?.removeAttribute('data-drag-choice');
      selected = null;
      menu.classList.remove('is-dragging');
      menu.style.removeProperty('--suggestions-top');
      show(false);
      if (option) {
        playHaptic('confirmation');
        option.click();
      }
    }
    press = null;
  }

  heading.addEventListener('pointerdown', (event) => {
    touchClick = event.pointerType === 'touch';
    if (!touchClick || !event.isPrimary) return;
    event.preventDefault();
    heading.setPointerCapture(event.pointerId);
    const timer = setTimeout(() => {
      press.open = true;
      menu.classList.add('is-dragging');
      show(true);
      const viewportTop = window.visualViewport?.offsetTop ?? 0;
      const viewportHeight = window.visualViewport?.height ?? window.innerHeight;
      const height = menu.offsetHeight;
      const top = Math.max(viewportTop + 8, Math.min(press.y - height / 2, viewportTop + viewportHeight - height - 8));
      const fieldTop = menu.parentElement.getBoundingClientRect().top;
      menu.style.setProperty('--suggestions-top', (top - fieldTop) + 'px');
    }, 450);
    press = { id: event.pointerId, x: event.clientX, y: event.clientY, timer, open: false };
  });
  heading.addEventListener('pointermove', (event) => {
    if (press?.id !== event.pointerId) return;
    if (press.open) updateChoice(event);
    else if (Math.hypot(event.clientX - press.x, event.clientY - press.y) > 10) finish(event);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) heading.addEventListener(type, finish);
  heading.addEventListener('contextmenu', (event) => {
    if (touchClick) event.preventDefault();
  });
  heading.addEventListener('click', (event) => {
    if (!touchClick || event.detail === 0) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);
}

if (mobileDevice) {
  if (notesSuggestionsEnabled) bindSuggestionDrag(notesHeading, notesSuggestions, showNotesSuggestions);
  bindSuggestionDrag(churchHeading, churchSuggestions, showChurchSuggestions);
}
bindSuggestionDrag(personHeading, personSuggestions, showPersonSuggestions);
personHeading.addEventListener('click', () => showPersonSuggestions(personSuggestions.hidden));
byId('reuse-chat-details').addEventListener('click', () => {
  const previous = previousOwnChat();
  if (!previous || !chatDraft || editedChat) return;
  const {
    outcome, occurredAt, duration, photo,
    person = '', location = '', church = '', notes = '', hearers = '', professions = '', eventId = '',
  } = previous;
  const draft = {
    outcome, occurredAt, duration, person, location, church, notes, hearers, professions, photo, eventId,
    partners: [...partnerNames(previous.partners)],
    guestWitnesses: [...(previous.guestWitnesses ?? [])],
    customChatTime: true,
    locationEdited: true,
    manualEventSelection: true,
    voiceManual: ['person', 'location', 'church', 'duration', 'hearers', 'professions', 'partners'],
  };
  cancelChatPhotoUpload();
  updateChatDraft(draft);
  loadForm();
  byId('chat-title').focus({ preventScroll: true });
});
if (notesSuggestionsEnabled) notesHeading.addEventListener('click', () => showNotesSuggestions(notesSuggestions.hidden));
churchHeading.addEventListener('click', () => showChurchSuggestions(churchSuggestions.hidden));
notesSuggestions.addEventListener('click', (event) => {
  const option = event.target.closest('button');
  if (!option) return;
  const notes = fields.notes;
  const previous = notes.value.trimEnd();
  const separator = !previous ? '' : /[.!?]$/.test(previous) ? ' ' : '. ';
  notes.setRangeText(separator + option.textContent + '.', previous.length, notes.value.length, 'end');
  notes.dispatchEvent(new Event('input', { bubbles: true }));
});
notesHeading.closest('.chat-notes-field').addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || notesSuggestions.hidden) return;
  event.preventDefault();
  showNotesSuggestions(false);
  notesHeading.focus();
});

if (!mobileDevice) {
  fields.church.addEventListener('focus', () => showChurchSuggestions(true));
  fields.church.addEventListener('click', () => showChurchSuggestions(true));
}
churchField.addEventListener('focusout', (event) => {
  if (event.relatedTarget && churchField.contains(event.relatedTarget)) return;
  // On touch browsers, tapping a suggestion can briefly leave focus unset.
  if (event.relatedTarget) showChurchSuggestions(false);
});
document.addEventListener('click', (event) => {
  if (!personHeading.contains(event.target) && !personSuggestions.contains(event.target)) showPersonSuggestions(false);
  if (!churchField.contains(event.target)) showChurchSuggestions(false);
  if (!notesHeading.contains(event.target) && !notesSuggestions.contains(event.target)) showNotesSuggestions(false);
});
personSuggestions.parentElement.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || personSuggestions.hidden) return;
  event.preventDefault();
  showPersonSuggestions(false);
  personHeading.focus();
});
churchField.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || churchSuggestions.hidden) return;
  event.preventDefault();
  churchHeading.focus();
  showChurchSuggestions(false);
});
for (const button of churchSuggestions.querySelectorAll('button')) {
  button.addEventListener('click', () => {
    fields.church.value = button.textContent;
    fields.church.dispatchEvent(new Event('input', { bubbles: true }));
    if (!mobileDevice) fields.church.focus();
    showChurchSuggestions(false);
  });
}

chatPhotoInput.addEventListener('change', async () => {
  const file = chatPhotoInput.files[0];
  chatPhotoInput.value = '';
  if (!file || !activeChatDraft()) return;
  const request = ++chatPhotoRequest;
  const status = byId('form-status');
  setChatPhotoProcessing(true);
  status.textContent = '';
  try {
    const photo = await prepareImageUpload(file);
    if (request !== chatPhotoRequest) return;
    updateChatDraft({ ...activeChatDraft(), photo, ...(hostedTrackingHistory ? { photoChanged: true } : {}) });
    renderDraftChatPhoto();
  } catch (error) {
    if (request === chatPhotoRequest) showAccountToast(photoUploadError(error), 2000, chatEditDialog);
  } finally {
    if (request === chatPhotoRequest) setChatPhotoProcessing(false);
  }
});

chatEditDialog.addEventListener('close', () => {
  restoreChatForm();
  if (!statsChatDirectory.hidden) renderStatsChatResults();
});
byId('close-chat-edit').addEventListener('click', () => chatEditDialog.close());

// Voice memo extraction uses bounded phrases and existing form options.
const voiceNumbers = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const voiceTens = 'twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
const voiceNumberPattern = '(?:\\d+(?:\\.\\d+)?|(?:' + voiceTens.join('|') + ')(?:[ -](?:'
  + voiceNumbers.slice(1, 10).join('|') + '))?|' + voiceNumbers.join('|') + ')';

function spokenNumber(value) {
  if (/^\d/.test(value)) return Number(value);
  const [first, second] = value.toLowerCase().split(/[ -]/);
  const tens = voiceTens.indexOf(first);
  return tens < 0 ? voiceNumbers.indexOf(first) : (tens + 2) * 10 + (second ? voiceNumbers.indexOf(second) : 0);
}

function voiceText(value, field = '') {
  const punctuation = { notes: /[^\p{L}\p{M}\p{N} .\n-]/gu, person: /[^\p{L}\p{M}\p{N} ’'-]/gu, location: /[^\p{L}\p{M}\p{N} -]/gu };
  const cleaned = value?.replace(punctuation[field] ?? /[^\p{L}\p{M}\p{N} ]/gu, '')
    .replace(/\.(?=\S)/g, '. ').trim();
  return cleaned && !containsBlockedText(cleaned) && !containsBlockedText(cleaned.replace(/[’'-]/g, '')) ? cleaned : '';
}

function voiceDuration(text) {
  const pattern = new RegExp('\\b(' + voiceNumberPattern + '|an?)\\s*(?:\\+|\\bplus\\b)?\\s*[- ]?\\s*(hours?|minutes?)\\b', 'gi');
  const matches = [...text.matchAll(pattern)];
  const last = matches.at(-1);
  let minutes;
  const fractional = [...text.matchAll(new RegExp('\\b(' + voiceNumberPattern + '|an?)\\s+and\\s+(?:a\\s+)?half\\s+hours?\\b', 'gi'))].at(-1);
  if (fractional && (!last || fractional.index > last.index)) {
    minutes = ((/^an?$/i.test(fractional[1]) ? 1 : spokenNumber(fractional[1])) + .5) * 60;
  } else if (last) {
    minutes = (/^an?$/i.test(last[1]) ? 1 : spokenNumber(last[1])) * (/^hour/i.test(last[2]) ? 60 : 1);
    if (/^hours?$/i.test(last[2])) {
      if (/\bhalf\s*$/i.test(text.slice(0, last.index))) minutes /= 2;
      else if (/^\s+and\s+a\s+half\b/i.test(text.slice(last.index + last[0].length))) minutes += 30;
    }
    const previous = matches.at(-2);
    if (previous && /^hour/i.test(previous[2]) && /^minute/i.test(last[2])
        && /^\s+(?:and\s+)?$/i.test(text.slice(previous.index + previous[0].length, last.index))) {
      minutes += (/^an?$/i.test(previous[1]) ? 1 : spokenNumber(previous[1])) * 60;
    }
  } else if (/\blong (?:chat|conversation)\b/i.test(text)) minutes = 60;
  else if (/\bquick (?:chat|conversation)\b|\ba few minutes\b/i.test(text)) minutes = 5;
  if (!Number.isFinite(minutes)) return undefined;

  // The same definitions drive the button, estimates, and voice selection.
  const openEnded = durationOptions.find(([, , lowerBound, options]) => options?.openEnded && minutes > lowerBound);
  if (openEnded) return openEnded[0];
  return durationOptions.filter(([, , , options]) => !options?.openEnded).reduce((closest, option) =>
    Math.abs(option[2] - minutes) <= Math.abs(closest[2] - minutes) ? option : closest
  )[0];
}

const voiceHourPattern = '1[0-2]|0?[1-9]|' + voiceNumbers.slice(1, 13).join('|');
const voiceMeridiem = '([ap])\\.?\\s*m\\.?\\b';
const voiceClockPattern = new RegExp('(?<!:)\\b(' + voiceHourPattern
  + ')(?::([0-5]\\d)|\\s+((?:(?:oh|o)\\s+)?' + voiceNumberPattern + '))?\\s*' + voiceMeridiem, 'gi');
const voicePastClock = new RegExp('\\b(quarter past|quarter to|half past) (' + voiceHourPattern + ')\\s*' + voiceMeridiem, 'gi');
const voice24HourClock = /\b(?:time|when):\s*([01]?\d|2[0-3]):([0-5]\d)(?![\d:]|\s*[ap]m\b)/gi;
const voiceMonths = 'january february march april may june july august september october november december'.split(' ');
const voiceWeekdays = 'sunday monday tuesday wednesday thursday friday saturday'.split(' ');
const voiceOrdinals = 'first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth thirteenth fourteenth fifteenth sixteenth seventeenth eighteenth nineteenth twentieth'.split(' ');
const voiceDayPattern = '(?:[1-9]|[12]\\d|3[01])(?:st|nd|rd|th)?|(?:twenty|thirty)[ -](?:'
  + voiceOrdinals.slice(0, 9).join('|') + ')|' + voiceOrdinals.join('|') + '|thirtieth';
const voiceYearPattern = '\\d{4}|(?:nineteen|twenty)[ -]' + voiceNumberPattern;
const voiceMonthDatePattern = new RegExp('\\b(' + voiceMonths.join('|') + ')\\s+(?:the\\s+)?('
  + voiceDayPattern + ')(?:\\s*,?\\s+(' + voiceYearPattern + '))?\\b', 'gi');
const voiceDayFirstPattern = new RegExp('\\b(?:the\\s+)?(' + voiceDayPattern + ')\\s+of\\s+('
  + voiceMonths.join('|') + ')(?:\\s*,?\\s+(' + voiceYearPattern + '))?\\b', 'gi');
const voiceLastWeekday = new RegExp('\\blast (' + voiceWeekdays.join('|') + ')\\b', 'gi');
const voiceRelativeDay = new RegExp('\\b(' + voiceNumberPattern + '|a|the)\\s+days?\\s+(before|after|prior to)\\s+(yesterday|today|tomorrow|last (?:'
  + voiceWeekdays.join('|') + '))\\b', 'gi');
const voiceDayPartClock = new RegExp('\\b(?:(this|yesterday)\\s+)?(morning|afternoon|evening)\\s+(?:at|around|about)\\s+('
  + voiceHourPattern + ')(?::([0-5]\\d)|\\s+((?:(?:oh|o)\\s+)?' + voiceNumberPattern + '))?\\b(?!\\s*[ap]\\.?m\\b)', 'gi');
const voiceRelativeTime = new RegExp('\\b(?:(half)\\s+(?:an?|one)\\s+(hour|day)|('
  + voiceNumberPattern + '|an?)\\s+(minutes?|hours?|days?)(?:\\s+and\\s+('
  + voiceNumberPattern + ')\\s+minutes?)?)\\s+ago\\b', 'gi');

function voiceClock(text) {
  const standard = [...text.matchAll(voiceClockPattern)].map(([phrase, hour, digits, words, period]) => ({
    phrase, hour: spokenNumber(hour) % 12 + (period.toLowerCase() === 'p' ? 12 : 0),
    minute: spokenNumber((digits ?? words ?? '0').replace(/^(?:oh|o)\s+/i, '')),
  }));
  const past = [...text.matchAll(voicePastClock)].map(([phrase, fraction, hour, period]) => ({
    phrase, hour: (spokenNumber(hour) % 12 + (period.toLowerCase() === 'p' ? 12 : 0) - Number(/ to$/i.test(fraction)) + 24) % 24,
    minute: /^half/i.test(fraction) ? 30 : / to$/i.test(fraction) ? 45 : 15,
  }));
  const explicit = [...text.matchAll(voice24HourClock)].map(([phrase, hour, minute]) => ({
    phrase, hour: Number(hour), minute: Number(minute),
  }));
  const noon = [...text.matchAll(/\b(?:time:|when:|at)\s*(noon|midnight)\b/gi)].map(([phrase, value]) => ({
    phrase, hour: value.toLowerCase() === 'noon' ? 12 : 0, minute: 0,
  }));
  const dayPart = [...text.matchAll(voiceDayPartClock)].map(([phrase, , period, hour, digits, words]) => ({
    phrase, hour: spokenNumber(hour) % 12 + (period.toLowerCase() === 'morning' ? 0 : 12),
    minute: spokenNumber((digits ?? words ?? '0').replace(/^(?:oh|o)\s+/i, '')),
  }));
  return [...standard, ...past, ...explicit, ...noon, ...dayPart].filter(({ minute }) => Number.isInteger(minute) && minute >= 0 && minute < 60)
    .sort((first, second) => {
      const end = (clock) => text.lastIndexOf(clock.phrase) + clock.phrase.length;
      return end(first) - end(second) || first.phrase.length - second.phrase.length;
    }).at(-1);
}

function voiceTimestamp(text, current, relativeTime, now) {
  if (relativeTime) {
    const [, half, halfUnit, quantity, unitWord, extraMinutes] = relativeTime;
    const amount = half ? .5 : /^an?$/i.test(quantity) ? 1 : spokenNumber(quantity);
    const unit = (halfUnit ?? unitWord).toLowerCase();
    const days = unit.startsWith('day') ? amount : 0;
    const minutes = (days ? (days % 1) * 1440 : amount * (unit.startsWith('hour') ? 60 : 1))
      + (extraMinutes ? spokenNumber(extraMinutes) : 0);
    const day = shiftDays(now, -Math.floor(days));
    const date = new Date(day.getTime() - minutes * 60_000);
    if (days && !minutes) {
      const clock = voiceClock(text);
      if (clock) date.setHours(clock.hour, clock.minute, 0, 0);
    }
    if (Number.isFinite(date.getTime())) return localDateTime(date).slice(0, 16);
  }

  const dateMatch = [...text.matchAll(/\b(yesterday|today|\d{4}-\d{2}-\d{2})\b/gi)].at(-1);
  const monthDate = [
    ...[...text.matchAll(voiceMonthDatePattern)].map((match) => ({ index: match.index, month: match[1], day: match[2], year: match[3] })),
    ...[...text.matchAll(voiceDayFirstPattern)].map((match) => ({ index: match.index, month: match[2], day: match[1], year: match[3] })),
  ].sort((first, second) => first.index - second.index).at(-1);
  const weekday = [...text.matchAll(voiceLastWeekday)].at(-1);
  const relativeDay = [...text.matchAll(voiceRelativeDay)].at(-1);
  const clock = voiceClock(text);
  let date = current.slice(0, 10);
  let recognizedDate = false;
  if (relativeDay && relativeDay.index + relativeDay[0].length >= Math.max(dateMatch?.index ?? -1, monthDate?.index ?? -1, weekday?.index ?? -1)) {
    const [, quantity, direction, anchor] = relativeDay;
    const anchorLabel = anchor.toLowerCase();
    const weekdayIndex = voiceWeekdays.indexOf(anchorLabel.replace(/^last /, ''));
    const offset = weekdayIndex < 0 ? { yesterday: -1, today: 0, tomorrow: 1 }[anchorLabel]
      : -((new Date(current).getDay() - weekdayIndex + 7) % 7 || 7);
    const days = offset + (/^(?:a|the)$/i.test(quantity) ? 1 : spokenNumber(quantity)) * (/^after$/i.test(direction) ? 1 : -1);
    const relativeDate = shiftDays(new Date(current), days);
    if (Number.isFinite(relativeDate.getTime())) {
      date = localDateTime(relativeDate).slice(0, 10);
      recognizedDate = true;
    }
  } else if (weekday && weekday.index > Math.max(dateMatch?.index ?? -1, monthDate?.index ?? -1)) {
    const today = new Date(current);
    const day = voiceWeekdays.indexOf(weekday[1].toLowerCase());
    const distance = (today.getDay() - day + 7) % 7 || 7;
    date = localDateTime(shiftDays(today, -distance)).slice(0, 10);
    recognizedDate = true;
  } else if (monthDate && (!dateMatch || monthDate.index > dateMatch.index)) {
    const { month, day: spokenDay, year: explicitYear } = monthDate;
    const words = spokenDay.toLowerCase().split(/[ -]/);
    const day = /^\d/.test(spokenDay) ? Number.parseInt(spokenDay, 10)
      : words.length === 2 ? (words[0] === 'twenty' ? 20 : 30) + voiceOrdinals.indexOf(words[1]) + 1
        : words[0] === 'thirtieth' ? 30 : voiceOrdinals.indexOf(words[0]) + 1;
    const monthNumber = voiceMonths.indexOf(month.toLowerCase()) + 1;
    const monthDay = [monthNumber, day].map((value) => String(value).padStart(2, '0')).join('-');
    const spokenYear = explicitYear?.match(/^(nineteen|twenty)[ -](.+)$/i);
    const year = (spokenYear ? String(spokenNumber(spokenYear[1]) * 100 + spokenNumber(spokenYear[2])) : explicitYear) ?? String(Number(date.slice(0, 4)) - Number(monthDay > date.slice(5)));
    const candidate = year + '-' + monthDay;
    const parsed = new Date(candidate + 'T12:00');
    recognizedDate = Number.isFinite(parsed.getTime()) && localDateTime(parsed).startsWith(candidate);
    if (recognizedDate) date = candidate;
  } else if (dateMatch) {
    const spokenDate = dateMatch[1].toLowerCase();
    if (spokenDate === 'yesterday') {
      date = localDateTime(shiftDays(new Date(current), -1)).slice(0, 10);
      recognizedDate = true;
    } else if (spokenDate === 'today') {
      // A casual “today” keeps the regular default unless a clock time is given.
      recognizedDate = Boolean(clock);
    } else {
      const parsed = new Date(spokenDate + 'T12:00');
      recognizedDate = Number.isFinite(parsed.getTime()) && localDateTime(parsed).startsWith(spokenDate);
      if (recognizedDate) date = spokenDate;
    }
  }
  if (!recognizedDate && !clock) return undefined;

  const time = clock ? [clock.hour, clock.minute].map((value) => String(value).padStart(2, '0')).join(':')
    : current.slice(11, 16);
  return date + 'T' + time;
}

function voiceConversationNames(text, witnessNames, location, church) {
  const blocked = new Set([...voiceNumbers, ...voiceTens, ...'i he she they we you someone somebody anyone everyone nobody man woman guy girl kid person people at in near with named called today yesterday tomorrow this that the a an it then and after before about downtown church gospel bible god jesus christian catholic orthodox baptist pentecostal mormon hello hi thanks done'.split(' ')]);
  const labelOnly = new RegExp('^(?:' + spokenFieldLabels + ')$', 'i');
  const normalize = (value) => value.trim().toLowerCase().replace(/^@/, '').replace(/[’']/g, '');
  const otherNames = new Set(witnessNames.flatMap((name) => [normalize(name), ...normalize(name).split(/\s+/)]));
  const otherDetails = new Set([location, church].filter(Boolean).flatMap((value) => normalize(value).split(/\s+/)));
  const nameWord = "[\\p{L}\\p{M}]+(?:[’'-][\\p{L}\\p{M}]+)*";
  const nameGroup = nameWord + '(?:[ \\t]+' + nameWord + '){0,2}?';
  const candidates = (pattern) => [...text.matchAll(pattern)].flatMap((match) => match[1].split(/\s+and\s+/i));
  const clean = (names, inferred = false) => [...new Set(names.map((name) => {
    const words = name.trim().split(/\s+/);
    if (!words[0] || words.length > 3 || words.some((word) => blocked.has(normalize(word)) || labelOnly.test(word))) return '';
    if (otherNames.has(normalize(name)) || (inferred && words.some((word) =>
      otherNames.has(normalize(word)) || otherDetails.has(normalize(word))))) return '';
    return voiceText(words.map((word) => word[0].toUpperCase() + word.slice(1)).join(' '), 'person');
  }).filter(Boolean))];
  const boundary = '(?=\\s+(?:' + spokenFieldLabels + '|and (?:he|she|they|we|i|then)|at|in|near|outside|beside|across from|on|for|who|which|but|today|yesterday|was|is|said|heard|professed|asked)\\b|\\s*[,.;!?]|\\s*$)';
  const names = '(' + nameGroup + '(?:\\s+and\\s+' + nameGroup + ')*?)' + boundary;
  const labeledNameGroup = nameWord + '(?:[ \\t]+' + nameWord + ')*?';
  const labeledNames = [...text.matchAll(new RegExp('\\b(names?):\\s*((?:' + labeledNameGroup
    + ')(?:\\s*,\\s*(?:and\\s+)?' + nameGroup + '|\\s+and\\s+' + nameGroup + ')*)' + boundary, 'giu'))]
    .flatMap(([, label, names]) => {
      const parts = names.split(/\s*,\s*(?:and\s+)?|\s+and\s+/i);
      return label.toLowerCase() === 'names' && parts.length === 1 ? names.split(/\s+/) : parts;
    });
  const listed = clean(labeledNames);
  if (listed.length) return listed.join(' and ');

  const explicit = clean(candidates(new RegExp(
    '\\b(?:(?:his|her|their|the person.s) name (?:is|was)|(?:he|she|they) (?:goes? by|was named)|(?:someone|somebody|guy|girl|man|woman|person|student|kid) (?:named|called)|(?:name|names)\\s*:)\\s+' + names, 'giu')));
  if (explicit.length) return explicit.join(' and ');

  const conversation = clean(candidates(new RegExp(
    '\\b(?:(?:talked|spoke|chatted|met up) (?:with|to)|ran into|(?:chat|conversation|discussion) with|(?:shared|explained|presented) the gospel (?:with|to)|witnessed to|met)\\s+' + names, 'giu')));
  if (conversation.length) return conversation.join(' and ');

  const subject = clean(candidates(new RegExp(
    '(?:^|[.!?]\\s+|,\\s+)(' + nameGroup + ')\\s+(?:(?:is|was) (?:a )?(?:catholic|orthodox|baptist|pentecostal|mormon)|professed faith|heard (?:the gospel|me out)|was (?:really |very )?(?:receptive|unreceptive|combative)|asked (?:me|about|to)|said (?:he|she|they))\\b', 'giu')), true);
  if (subject.length) return subject[0];

  // Browser transcripts can capitalize ordinary sentence starts as well as names.
  const titleWord = "\\p{Lu}[\\p{Ll}\\p{M}]+(?:[’'-][\\p{L}\\p{M}]+)*";
  const properNames = new RegExp('(?<![\\p{L}\\p{M}])' + titleWord + '(?:[ \\t]+' + titleWord + ')?', 'gu');
  const fallback = [...text.matchAll(properNames)].filter((match) => {
    if (text.trim().replace(/[.!?]$/, '') === match[0]) return true;
    const prefix = text.slice(0, match.index).split(/[.!?]/).at(-1);
    return /[\p{L}]/u.test(prefix) &&
      !/\b(?:at|in|near|outside|from)\s*$/i.test(prefix) &&
      !/\b(?:notes?:|(?:her|his|their) (?:sister|brother|friend|mother|father)|invited|asked|told|gave)\b/i.test(prefix) &&
      !/^\s*(?:heard|professed)\b/i.test(text.slice(match.index + match[0].length));
  });
  return clean(fallback.map((match) => match[0]), true)[0] ?? '';
}

const spokenFieldLabels = 'names?|location|date|time|when|duration|progress|notes?|witnessers?|church';
const voiceHesitations = /\b(?:u+m+|u+h+|e+r+m*|e+h+m*)\b\s*,?/gi;
const jehovahsWitnessChurch = 'jehovah[’\']?s\\s+witness(?:es)?(?:\\s+church)?';

function voiceMemoNotes(text, fields, progressMatches) {
  const explicit = /^(?:(?:please )?add (?:(?:this|that) )?to (?:the |my )?notes?|(?:for (?:the |my )?)?notes?|note to self)\b\s*[:,-]?\s*(?:that\s+)?/i;
  const structured = /^(?:(?:at|in|near|outside|beside)\s+[^,.!?;]+?\s+(?:i|we)\s+(?:talked|spoke|chatted|met)\s+(?:with|to)\b|(?:his|her|their|the person.s) name (?:is|was)|(?:name|names)\s*:|(?:i|we)\s+(?:(?:just|also)\s+)?(?:had\b.*\b(?:chat|conversation|discussion) with|(?:talked|spoke|chatted) (?:with|to)|met\b|(?:were|was|are) (?:with|at|in)|witness(?:ed|ing) with)|(?:the )?(?:chat|conversation|location|duration|progress) (?:was|is|lasted)|my witnessers? (?:was|were)|(?:he|she|they)\s+(?:attends?|go(?:es)? to))\b/i;
  const timeOnly = new RegExp('^(?:(?:it|that|this) (?:was|lasted) |(?:we|i) (?:finished|started|talked|spoke|chatted)(?: up)? |(?:for|about|around|roughly|at|a|an) )*(?:just now|today|yesterday|(?:' + voiceNumberPattern + '|an?|half an?)\\s*[- ]?\\s*(?:hours?|minutes?|days?)(?: ago)?|\\d{1,2}(?::\\d{2})?\\s*[ap]m)\\s*(?:long|ago|(?:chat|conversation))?$', 'i');
  const chatOpening = /^(?:(?:at|in|near|outside)\s+[^,.!?;]+?\s+(?=i |we ))?(?:(?:i|we)\s+)?(?:just\s+)?had\b[^.!?;]*\b(?:chat|conversation|discussion)(?:\s+with\b|$)/i;
  const durationAndPlace = new RegExp('^(?:' + voiceNumberPattern + '|an?)\\s+(?:hours?|minutes?)(?:\\s+long)?\\s+(?:at|in)\\s+(.+)$', 'i');
  const countOnly = new RegExp('^(?:(?:he|she|they) )?(?:' + voiceNumberPattern + '\\s+)?(?:people\\s+|persons?\\s+)?(?:heard (?:the )?gospel|professed (?:their |his |her )?faith|made (?:a )?profession of faith)$', 'i');
  const filler = /^(?:um+|uh+|yeah|okay|ok|all right|that.s it|done|thanks|thank you|end recording)$/i;
  const churchDetail = new RegExp('^(?:(?:he|she|they)\\s+)?(?:(?:is|was|were|are)\\s+)?(?:a\\s+|an\\s+)?'
    + '(?:roman catholic|catholic|orthodox|baptist|pentecostal|mormon|' + jehovahsWitnessChurch
    + '|(?:already\\s+)?(?:a believer|christian))\\b', 'i');
  const detailStart = /\b(?:he|she|they|we|i)\s+(?:had|asked|said|want(?:ed|s)?|seemed|felt|thought|was|were|has|have|told|shared|talked|spoke|discussed|mentioned|agreed|did|didn.t|would|plans?|needs?|hoped|opened|understood|struggled|walks?|wait(?:ed|s)?)\b/i;
  const observation = /\b(?:questions?|receptive|unreceptive|thankful|combative|curious|interested|spiritual|felixed|new age|follow[ -]?up|understand(?:ing)?|asked|said|want(?:ed|s)?|discussed|mentioned|agreed|(?:talked|spoke) about|had to leave|read|prayed|prayer|walks?|wait(?:ed|s)?|shared|offered|gave|struggled|felt|seemed|thought|believed|listened|responded)\b/i;
  const normalize = (value) => value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const correctionKey = (value) => normalize(value)
    .replace(/^(?:he|she|they)\s+/, '').replace(/^(?:was|were)\s+/, '')
    .replace(/\b(?:really|very)\s+/g, '');
  const fieldLabel = new RegExp('^(?:' + spokenFieldLabels + ')\\s*(?::|$)', 'i');
  const fieldValues = new Set([fields.person, fields.location, fields.church, ...fields.witnessNames]
    .filter(Boolean).map(normalize));
  const progressValues = new Set(progressMatches.map(({ phrase }) => normalize(phrase)));
  const notes = new Map();

  // Split clear clause boundaries so a descriptive tail can survive a structured opening.
  const clauses = text.split(/(?<!\d)[.!?;]+|[.!?;]+(?!\d)|,\s*|\s+(?:(?:or|and|but)\s+|(?:i mean|actually)\s+)(?=(?:i|we|he|she|they|it|also|notes?|add)\b|(?:really |very )?(?:receptive|unreceptive|thankful|curious)\b)|\s+(?=(?:who|he|she|they)\s+(?:had|asked|said|wanted|seemed|felt|thought|was|were)\b)/i);
  for (const raw of clauses) {
    const clause = raw.trim().replace(/^(?:(?:also|and|but|or|so|actually|i mean)\b\s*)+/i, '').trim();
    const isExplicit = explicit.test(clause);
    if (!isExplicit && fieldLabel.test(clause)) continue;
    let detail = clause.replace(explicit, '').replace(/^who\s+/i, '').trim();
    if (!isExplicit) detail = detail.replace(new RegExp('^(?:(?:about|around)\\s+)?(?:' + voiceNumberPattern
      + '|an?)\\s+(?:minutes?|hours?|days?)\\s+ago\\s+', 'i'), '');
    if (!isExplicit) {
      // A browser may return an entire memo without punctuation.
      const metadataOpening = chatOpening.test(detail) || structured.test(detail) || churchDetail.test(detail)
        || /^(?:name|location|duration|church|date|time|progress)\s+(?:is\s+|was\s+)?/i.test(detail);
      if (metadataOpening) {
        const tail = [...detail.matchAll(new RegExp(detailStart.source, 'gi'))].find((match) => match.index > 0);
        if (!tail) continue;
        detail = detail.slice(tail.index);
      }
      const churchSuffix = detail.match(/\s+(?:and |but )?(?:(?:he|she|they)\s+)?(?:is|was|were|are)\s+(?:a |an )?(?:catholic|orthodox|baptist|pentecostal|mormon)\b\s*$/i);
      if (churchSuffix) detail = detail.slice(0, churchSuffix.index);
    }
    const key = normalize(detail);
    const placeAfterDuration = detail.match(durationAndPlace)?.[1];
    if (!key || filler.test(detail)) continue;
    if (fieldValues.has(key) || progressValues.has(key.replace(/^(?:we|i|he|she|they)\s+/, ''))
        || timeOnly.test(detail) || countOnly.test(detail)) continue;
    if (!isExplicit && (chatOpening.test(detail) || structured.test(detail)
        || (placeAfterDuration && normalize(placeAfterDuration) === normalize(fields.location ?? ''))
        || churchDetail.test(detail) || (!detailStart.test(detail) && !observation.test(detail)))) continue;
    if (!isExplicit) {
      // Keep why a chat ended, without copying the progress label into Notes.
      for (const { phrase } of progressMatches) {
        if (/^during\b/i.test(phrase) && detail.toLowerCase().endsWith(phrase.toLowerCase())) {
          detail = detail.slice(0, -phrase.length).trimEnd();
        }
      }
    }
    detail = voiceText(detail, 'notes');
    if (!detail) continue;
    const corrected = correctionKey(detail);
    // An immediate pronoun correction can also extend the original sentence.
    const previous = [...notes.keys()].at(-1);
    if (previous && corrected.startsWith(previous + ' and ')) notes.delete(previous);
    notes.delete(corrected);
    notes.set(corrected, detail[0].toUpperCase() + detail.slice(1).replace(/\.+$/, '') + '.');
  }
  return [...notes.values()];
}

function separateSpokenFieldLabels(text) {
  const introduced = new RegExp('\\b(?:and|also)\\s+(' + spokenFieldLabels + ')\\s+(?:is|was)\\s+', 'gi');
  const labeled = new RegExp('(^|[,.;!?]\\s*|\\s+)(?<label>' + spokenFieldLabels
    + ')\\b(?<separator>\\s*[:,?]\\s*|\\s+(?:(?:is|was)\\s+)?)(?=\\S)', 'gi');
  return text.replace(introduced, '. $1: ').replace(labeled, (match, leading, label, separator, offset, source) => {
    const boundary = !leading || /[,.;!?]/.test(leading);
    const explicit = /[:,?]/.test(separator);
    const following = source.slice(offset + match.length);
    const churchCue = /^church$/i.test(label) && ((/^\p{Lu}/u.test(following) && !new RegExp('^(?:' + spokenFieldLabels + ')\\b', 'i').test(following))
      || /^(?:is|was)\b/i.test(separator));
    const correction = /\b(?:actually|correction|i mean)\s*[:,]?\s*$/i.test(source.slice(0, offset));
    const clockCue = /^(?:time|when)$/i.test(label) &&
      /^(?:\d|today\b|yesterday\b|just now\b|this (?:morning|afternoon|evening)\b)/i.test(source.slice(offset + match.length));
    if (!boundary && !explicit && !clockCue && !churchCue && !correction && !/^(?:location|duration|progress)$/i.test(label)) return match;
    return (boundary ? leading : ', ') + label + ': ';
  });
}

function extractVoiceMemo(text, timestamp, now = new Date(timestamp)) {
  text = separateSpokenFieldLabels(text.replace(voiceHesitations, ' ').replace(/[ \t]+/g, ' ')
    .replace(/\bname\s+(?:slash\s+s|s in brackets)\b/gi, 'names')
    .replace(/\b(?:[Mm]r|[Mm]rs|[Mm]s|[Mm]iss|[Dd]r)\.?\s+(?=\p{Lu})/gu, '')
    .replace(/\b(St|Mt)\.\s+(?=\p{Lu})/gu, '$1 '));
  const clause = '([^,.!?;]+?)(?=\\s+(?:and|but|who|which|we|he|she|they|for)\\b|[,.!?;]|$)';
  const extract = (prefix) => [...text.matchAll(new RegExp(prefix + clause, 'gi'))].at(-1)?.[1];
  const churchBoundary = '(?=\\s+(?:' + spokenFieldLabels.replace('|church', '|church(?=\\s*:)') + '|who|but|(?:and )?(?:he|she|they|we))\\b|[,.!?;]|$)';
  const labeledChurch = [...text.matchAll(new RegExp('\\bchurch:\\s*(?:(?:is|was)\\s+)?([^,.!?;]+?)' + churchBoundary, 'gi'))]
    .at(-1)?.[1].replace(/^the\s+/i, '');
  const attendedChurch = extract('\\b(?:attends|goes to)\\s+');
  const namedChurch = text.match(/(?<![\p{L}\p{M}])((?:\p{Lu}[\p{L}\p{M}’'-]*\s+){1,4}Church)\b/u)?.[1]
    ?? text.match(/(?:^|[.!?;,]\s*)((?!(?:the|a|an|at|in|to|go|want|wanted|attend|he|she|they|i|we|notes?)\b)(?:[\p{L}][\p{L}\p{M}’'-]*\s+){1,4}church)\s*(?=[.!?;,]|$)/iu)?.[1]
      ?.replace(/\b\p{L}/gu, (letter) => letter.toUpperCase());
  const churchCandidate = labeledChurch ?? attendedChurch ?? namedChurch;
  const denomination = [
    [/\bdoesn.t attend (?:a )?church\b/i, 'Doesnt attend a church'],
    [/\blooking for (?:a )?church\b/i, 'Looking for a church'],
    [/\b(?:roman )?catholic\b/i, 'Catholic Church'],
    [/\borthodox\b/i, 'Orthodox Church'],
    [/\bbaptist\b/i, 'Baptist Church'],
    [/\bpentecostal\b/i, 'Pentecostal'],
    [/\bmormon\b/i, 'Mormon'],
    [new RegExp('\\b' + jehovahsWitnessChurch + '\\b', 'i'), 'Jehovahs Witnesses'],
  ].find(([pattern]) => pattern.test(churchCandidate ?? text))?.[1];
  const church = churchCandidate && !new RegExp('^' + jehovahsWitnessChurch + '$', 'i').test(churchCandidate)
    ? churchCandidate : denomination;
  const progressRules = [
    [0, /\bno progress\b/gi],
    [1, /\b(?:during\s+(?:the\s+)?|stopped\s+(?:at|during)\s+|(?:got|made it)\s+to\s+)?(?:god[’']?s existence|existence of god)\b/gi],
    [2, /\b(?:during|stopped at|progress:|reached|got to|made it to) (?:the )?law\b/gi],
    [3, /\b(?:(?:during|stopped at|got to)\s+(?:the\s+)?)?false wa(?:y|ve)s\b/gi],
    [4, /\b(?:during|stopped at|progress:|reached|got to|made it to) (?:the )?gospel\b/gi],
    [5, /\b(?:during|stopped at|progress:|reached|got to|made it to) (?:the )?checking questions\b/gi],
    [6, /\b(?:not professing|(?:did not|didn.t|never) (?:profess(?:ed)? faith|(?:make (?:a )?)?profession of faith)|completed (?:the )?(?:chat|conversation))\b/gi],
    [7, /\b(?:professed (?:their |his |her )?faith|made (?:a )?profession of faith)\b/gi],
    [8, /\balready (?:a believer|christian)\b/gi],
  ];
  const progressMatches = progressRules.flatMap(([value, pattern]) => [...text.matchAll(pattern)]
    .filter((match) => value !== 7 || !/\b(?:nobody|no one|never|not|didn.t)\s*$/i.test(text.slice(0, match.index)))
    .map((match) => ({ value, index: match.index, phrase: match[0] }))).sort((a, b) => a.index - b.index);
  let outcome = progressMatches.at(-1)?.value;
  const relativeTime = [...text.matchAll(voiceRelativeTime)].at(-1);
  const withoutRelativeTime = text.replace(voiceRelativeTime, ' ');
  const locationText = progressMatches.reduce((remaining, { phrase }) =>
    remaining.replaceAll(phrase, ', '), withoutRelativeTime)
    .replace(new RegExp('(?:\\b(?:at|around|about)\\s+)?(?:' + voiceClockPattern.source + '|' + voicePastClock.source + '|' + voice24HourClock.source + ')', 'gi'), ', ')
    .replace(voiceDayPartClock, ', ').replace(voiceRelativeDay, ', ')
    .replace(voiceMonthDatePattern, ', ').replace(voiceDayFirstPattern, ', ').replace(voiceLastWeekday, ', ').replace(/\b(?:today|yesterday|just now)\b/gi, ', ');
  const locationPrefix = '\\b(?:(?:location (?:is|was)|(?:we (?:were|are)|chat was|conversation was|talked|spoke|met) (?:at|in|near|outside)|(?:'
    + voiceNumberPattern + '|an?)\\s+(?:hours?|minutes?)(?:\\s+long)?\\s+(?:at|in))\\s+|(?:at|in)\\s+(?=downtown\\b))';
  const locationBoundary = '(?=\\s+(?:' + spokenFieldLabels + '|and (?:we|he|she|they|i|then)|but|who|which|we|he|she|they|i (?:had|met|talked|spoke)|for|where|about|it was)\\b|[,.!?;]|$)';
  // A comma within a labeled city and region is part of the place.
  const locationInput = locationText.replace(/(\b[Ll]ocation:\s*[^,.;!?]+)((?:,\s*\p{Lu}[\p{L}\p{M}-]*(?:[ \t]+\p{Lu}[\p{L}\p{M}-]*){0,2}(?=\s*[,.;!?]|\s*$))+)/gu,
    (_, first, rest) => first + rest.replace(/,\s*/g, ' '));
  const labeledLocation = [...locationInput.matchAll(new RegExp('\\blocation:\\s*([^:,.!?;]+?)' + locationBoundary, 'giu'))]
    .map((match) => match[1].trim())
    .filter((value) => !new RegExp('^(?:' + spokenFieldLabels + '|at|in|around|about)$', 'i').test(value)).at(-1);
  const place = '([^:,.!?;]+?)' + locationBoundary;
  const contextualPlace = (clauseText) => {
    if (!/\b(?:chat|conversation|discussion|met|talked|spoke|chatted|ran into|witnessed|shared the gospel)\b/i.test(clauseText)) return undefined;
    return [...clauseText.matchAll(new RegExp('\\b(?:at|in|near|outside|beside|across from)\\s+' + place, 'giu'))].at(-1)?.[1];
  };
  const correctedPlace = [...locationText.matchAll(new RegExp('\\b(?:actually|i mean|correction)\\s*[:,]?\\s+(?:at|in|near|outside)\\s+' + place, 'giu'))].at(-1)?.[1]
    ?? locationText.match(/\b[Ll]ocation:\s*[^.!?;]+?,\s*(?:actually|i mean|correction)\s*[:,]?\s+([\p{Lu}][^,.!?;:]*)/u)?.[1];
  const location = correctedPlace ?? labeledLocation ?? [...locationText.matchAll(new RegExp(locationPrefix + place, 'giu'))]
    .map((match) => match[1].trim())
    .filter((value) => !/^(?:during\b|progress\b|the (?:gospel|law)\b)/i.test(value)).at(-1)
    ?? locationText.split(/[,.!?;]+/).map(contextualPlace).filter(Boolean).at(-1);
  const count = (verb) => {
    const pattern = new RegExp('\\b(' + voiceNumberPattern + ')\\s+(?:people\\s+|persons?\\s+)?' + verb, 'gi');
    const matches = [...text.matchAll(pattern)];
    const values = [...new Set(matches.map((match) => spokenNumber(match[1])))];
    if (values.length > 1 && !/\b(?:actually|i mean|correction)\b/i.test(text)) return '';
    const last = matches.at(-1);
    return last ? String(spokenNumber(last[1])) : undefined;
  };
  let hearers = count('heard(?: the gospel)?\\b');
  let professions = count('(?:professed(?: faith)?|made (?:a )?profession of faith)\\b');
  if (outcome === 7 && professions === '0') outcome = 6;
  if (hearers && professions && Number(hearers) < Number(professions)) hearers = professions = '';
  if (outcome === 7) {
    hearers ??= professions || '1';
    professions ??= '1';
  }

  const witnessNames = [...text.matchAll(/\b(?:witnessers?:|i was with|we were with|witness(?:ed|ing) with|my witnessers? (?:was|were)|alongside)\s+([^,.!?;]+?)(?=[,.!?;]|\s+(?:who|at|in|when|while|we)\b|$)/gi)]
    .flatMap((match) => match[1].split(/\s+and\s+/i));
  const witnesses = witnessNames
    .map((name) => {
      const query = name.trim().toLowerCase().replace(/^@/, '');
      const matches = sampleGroup.slice(1).filter((member) => {
        const profile = partnerProfile(member);
        return [profile.firstName, profile.lastName, profile.displayName, profile.username,
          [profile.firstName, profile.lastName].join(' ').trim()]
          .some((value) => value?.toLowerCase() === query);
      });
      return matches.length === 1 ? matches[0] : undefined;
    }).filter(Boolean);
  const durationClauses = withoutRelativeTime.split(/(?<!\d)[.!?;]+|[.!?;]+(?!\d)|,\s*/)
    .map((clause) => clause.split(/\bnotes?:/i)[0])
    .filter((clause) => !/\b(?:drives?|reads?|works?|walks?|travels?|commutes?|runs?|prays?|wait(?:ed|s)?|usually)\s+(?:for\s+)?(?:\w+[ -]){0,4}(?:hours?|minutes?)\b/i.test(clause));
  const lengthStatements = durationClauses.filter((clause) => /\bduration:|\b(?:chat|conversation) (?:lasted|was|took)\b|\b(?:talked|spoke|chatted)(?:\s+(?:with|to)\s+[^,.!?;]{1,60})?\s+for\b/i.test(clause));
  const duration = voiceDuration((lengthStatements.length ? lengthStatements : durationClauses).join('. '));
  const occurredAt = voiceTimestamp(text, timestamp, relativeTime, now);
  const person = voiceConversationNames(text, witnessNames, location, church);
  const notes = voiceMemoNotes(text, { person, location, church, witnessNames }, progressMatches);
  return { person, location: voiceText(location, 'location'), church: voiceText(church), duration,
    occurredAt, outcome, hearers, professions, witnesses, notes };
}

const voiceMemo = byId('voice-memo');
const voiceMemoStatus = byId('voice-memo-status');
const voiceMemoClock = byId('voice-memo-clock');
const voiceMemoCountdown = byId('voice-memo-countdown');
const voiceMemoFields = byId('voice-memo-fields');
const finishVoiceMemo = byId('finish-voice-memo');
const installVoiceMemo = byId('install-voice-memo');
const cancelVoiceMemo = byId('cancel-voice-memo');
const voiceMemoLimit = 90_000;
byId('voice-memo-limit').textContent = formatVoiceElapsed(voiceMemoLimit);
let voiceSession;

function formatVoiceElapsed(milliseconds) {
  const seconds = Math.floor(milliseconds / 1000);
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
}

function showVoiceMemoState(title, message = '', action = 'Cancel') {
  byId('voice-memo-title').textContent = title;
  voiceMemoStatus.textContent = message;
  cancelVoiceMemo.textContent = action;
  voiceMemoClock.hidden = true;
  voiceMemoCountdown.hidden = true;
  voiceMemoFields.hidden = true;
  finishVoiceMemo.hidden = true;
  installVoiceMemo.hidden = true;
}

function releaseVoiceSession(session) {
  clearInterval(session.clock);
  clearTimeout(session.timeout);
  session.parts.clear();
  session.localRecording?.cancel();
  session.localRecording = null;
  const recognition = session.recognition;
  if (recognition) {
    recognition.onstart = recognition.onresult = recognition.onerror = recognition.onend = null;
    if (session.phase !== 'ended') recognition.abort();
    session.recognition = null;
  }
}

function voiceSessionActive(session) {
  return voiceSession === session && voiceMemo.open;
}

function failVoiceMemo(session, title = 'Voice transcription failed', message = '') {
  if (!voiceSessionActive(session)) return;
  releaseVoiceSession(session);
  session.phase = 'failed';
  showVoiceMemoState(title, message, 'Dismiss');
  cancelVoiceMemo.focus();
}

function markVoiceManual(draft, field) {
  draft.voiceManual = [...new Set([...(draft.voiceManual ?? []), field])];
}

function applyVoiceMemo(result) {
  const draft = { ...chatDraft };
  const filled = new Set(draft.voiceFilled);
  const manual = new Set(draft.voiceManual);
  if (result.outcome !== undefined) draft.outcome = result.outcome;
  if (result.occurredAt && !draft.customChatTime && !filled.has('occurredAt')) {
    draft.occurredAt = result.occurredAt;
    draft.customChatTime = true;
    if (!draft.eventId) applyChatEventDefault(draft);
    filled.add('occurredAt');
  }
  for (const field of ['person', 'church', 'location', 'duration', 'hearers', 'professions']) {
    const defaultValue = field === 'location' ? !draft.locationEdited
      : field === 'duration' ? draft.duration === defaultDuration
        : ['hearers', 'professions'].includes(field) ? draft[field] === '1' : false;
    if (result[field] === undefined || (result[field] === '' && !['hearers', 'professions'].includes(field))
        || filled.has(field) || manual.has(field) || (draft[field] && !defaultValue)) continue;
    draft[field] = result[field];
    if (field === 'location') draft.locationEdited = true;
    filled.add(field);
  }
  if (result.witnesses.length && !manual.has('partners') && !filled.has('partners')) {
    draft.partners = [...new Set([...partnerNames(draft.partners), ...result.witnesses])];
    filled.add('partners');
  }
  if (result.notes.length) {
    const previous = draft.notes?.trimEnd() ?? '';
    const noteKey = (sentence) => sentence.replace(/\.+$/, '').trim().toLowerCase();
    const known = new Set(previous.split(/[.\n]+/).map(noteKey));
    const additions = result.notes.filter((note) => {
      const key = noteKey(note);
      if (known.has(key)) return false;
      known.add(key);
      return true;
    });
    if (additions.length) {
      const separator = !previous ? '' : previous.endsWith('.') ? ' ' : '. ';
      draft.notes = previous + separator + additions.join(' ');
    }
  }
  draft.voiceFilled = [...filled];
  chatDraft = draft;
  voiceMemo.close();
  loadForm();
}

function completeVoiceTranscript(session, text) {
  if (!voiceSessionActive(session)) return;
  if (!text) {
    failVoiceMemo(session, 'Voice transcription failed', 'The browser returned no words. Wait for the recording timer before speaking.');
    return;
  }
  const now = new Date();
  const result = extractVoiceMemo(text, newChatDateTime(now), now);
  if (!Object.values(result).some((value) => Array.isArray(value) ? value.length : value !== '' && value !== undefined)) {
    failVoiceMemo(session, 'Voice transcription failed', 'Speech was recognized, but it did not match a chat detail. Try “I spoke with Dave for thirty minutes.”');
    return;
  }
  applyVoiceMemo(result);
}

function finishVoiceRecording(session) {
  if (!voiceSessionActive(session) || session.phase !== 'recording') return;
  session.phase = 'processing';
  clearInterval(session.clock);
  clearTimeout(session.timeout);
  showVoiceMemoState('Filling in your chat…');
  cancelVoiceMemo.focus();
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
  showVoiceMemoState('Voice memo');
  voiceMemoFields.hidden = false;
  voiceMemoCountdown.hidden = false;
  const secondsLabel = byId('voice-memo-countdown-seconds');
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
  showVoiceMemoState('Recording voice memo');
  byId('voice-memo-elapsed').textContent = '0:00';
  voiceMemoClock.hidden = false;
  voiceMemoFields.hidden = false;
  finishVoiceMemo.hidden = false;
  const startedAt = performance.now();
  session.clock = setInterval(() => {
    const elapsed = Math.min(voiceMemoLimit, performance.now() - startedAt);
    byId('voice-memo-elapsed').textContent = formatVoiceElapsed(elapsed);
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
  showVoiceMemoState('Voice memo', 'Waiting for microphone access…');
  cancelVoiceMemo.focus();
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

async function openVoiceMemo() {
  if (editedChat || voiceMemo.open || !chatDraft) return;
  const engine = window.SpeechRecognition ?? window.webkitSpeechRecognition;
  const lang = 'en-US';
  if (voiceSession) releaseVoiceSession(voiceSession);
  const session = { engine, lang, parts: new Map() };
  voiceSession = session;
  showVoiceMemoState('Voice memo', 'Checking on-device speech recognition…');
  voiceMemo.showModal();
  try {
    if (!engine?.available || !('processLocally' in engine.prototype)) {
      if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder || !window.OfflineAudioContext || !window.Worker) throw new Error();
      session.useLocalRecorder = true;
      prepareVoiceRecording(session);
      return;
    }
    const availability = await engine.available({ langs: [lang], processLocally: true });
    if (!voiceSessionActive(session)) return;
    if (availability === 'available') prepareVoiceRecording(session);
    else if (availability === 'downloadable' && engine.install) {
      showVoiceMemoState('Speech download needed', 'Download the English speech pack to use voice memos on this device.');
      installVoiceMemo.hidden = false;
    } else if (availability === 'downloading') {
      failVoiceMemo(session, 'Speech pack is downloading', 'Try again after the download finishes.');
    } else throw new Error();
  } catch {
    failVoiceMemo(session, 'Voice memo unavailable', 'This browser does not currently support on-device speech recognition. You can still fill in the chat manually.');
  }
}

installVoiceMemo.addEventListener('click', async () => {
  const session = voiceSession;
  showVoiceMemoState('Downloading speech pack…');
  try {
    const installed = await session.engine.install({ langs: [session.lang], processLocally: true });
    if (!voiceSessionActive(session)) return;
    if (installed) prepareVoiceRecording(session);
    else failVoiceMemo(session, 'Speech pack unavailable', 'You can still fill in the chat manually.');
  } catch {
    failVoiceMemo(session, 'Speech pack unavailable', 'You can still fill in the chat manually.');
  }
});
byId('voice-from-progress').addEventListener('click', () => chooseOutcome(chatDraft?.outcome ?? 0, true));

// Retain the original heading shortcut for the reversible chat layout.
const chatVoiceHeading = byId('voice-from-chat');
const chatVoiceTitle = chatVoiceHeading.textContent.trim();
const [chatVoiceWord, ...chatVoiceRest] = chatVoiceTitle.split(/\s+/);
chatVoiceHeading.textContent = chatVoiceWord;
chatVoiceHeading.setAttribute('aria-label', chatVoiceWord + '. Record a voice memo');
chatVoiceHeading.parentElement.setAttribute('aria-label', chatVoiceTitle);
if (chatVoiceRest.length) chatVoiceHeading.after(document.createTextNode(' ' + chatVoiceRest.join(' ')));
chatVoiceHeading.addEventListener('click', openVoiceMemo);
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

// Track the new chat separately because form edits replace the draft object.
function offerChatLocality() {
  const session = chatLocalitySession;
  if (!session || session.started || skippedChatLocality || !window.isSecureContext || !navigator.geolocation) return;
  if (localStorage.getItem(chatLocalityPreferenceKey) === 'yes') {
    void captureChatLocality(session);
    return;
  }
  if (session.waitForVoice || chatLocalityPermission.open) return;
  chatLocalityPermission.returnValue = '';
  chatLocalityPermission.showModal();
}

async function captureChatLocality(session) {
  session.started = true;
  try {
    const { resolveChatLocality } = await import('./chat-locality.mjs');
    const locality = await resolveChatLocality(() => session === chatLocalitySession);
    if (session === chatLocalitySession) session.locality = locality;
  } catch (error) {
    // Denial, unavailable data, and timeout leave locality unset.
    if (error?.code === 1) skippedChatLocality = true;
  }
}

chatLocalityPermission.addEventListener('close', () => {
  const session = chatLocalitySession;
  if (!session || location.hash !== '#chat') return;
  if (chatLocalityPermission.returnValue === 'continue') {
    localStorage.setItem(chatLocalityPreferenceKey, 'yes');
    void captureChatLocality(session);
  } else {
    skippedChatLocality = true;
  }
});

voiceMemo.addEventListener('close', () => {
  if (voiceMemo.open || !chatLocalitySession) return;
  chatLocalitySession.waitForVoice = false;
  if (location.hash === '#chat') offerChatLocality();
});

function openPicker(selectedOutcome = null, forEdit = false) {
  editingOutcome = forEdit;
  startingNewChat = selectedOutcome === null && !forEdit;
  for (const button of byId('outcome-options').children) {
    if (selectedOutcome === null) button.removeAttribute('aria-pressed');
    else button.setAttribute('aria-pressed', String(Number(button.dataset.outcome) === selectedOutcome));
  }
  byId('voice-from-progress').disabled = !startingNewChat;
  if (!picker.open) picker.showModal();
}

function chooseOutcome(outcome, recordVoice = false) {
  if (editingOutcome && editedChat) {
    const previous = editedChat.outcome;
    const draft = { ...editedChat, outcome };
    if (outcome >= 4 && outcome <= 7 && (previous < 4 || previous > 7)) draft.hearers = '1';
    if (outcome === 7 && previous !== 7) draft.professions = '1';
    updateChatDraft(draft);
    if (picker.open) picker.close();
    loadForm();
    return;
  }
  const draft = chatDraft ? { ...chatDraft, outcome } : freshDraft(outcome);
  if (chatDraft && startingNewChat) {
    if (!draft.customChatTime) draft.occurredAt = newChatDateTime();
    applyChatEventDefault(draft);
  }
  chatDraft = draft;
  if (startingNewChat) chatLocalitySession = { waitForVoice: recordVoice };
  picker.close();
  chatSaved = false;
  if (recordVoice) {
    // Render the form synchronously before opening the modal from this click.
    if (location.hash !== '#chat') history.pushState(null, '', '#chat');
    route();
    openVoiceMemo();
    return;
  }
  if (location.hash === '#chat') {
    navigate('chat');
    return;
  }
  const sourceUrl = location.href;
  // Give the browser a frame to paint the closed dialog before it snapshots
  // the outgoing page for the swipe-back transition.
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if (location.href === sourceUrl && chatDraft === draft && !picker.open) navigate('chat');
  }));
}

for (const [outcome, [icon, label]] of outcomes.entries()) {
  const button = element('button', '', 'outcome-option');
  button.type = 'button';
  button.dataset.outcome = outcome;
  button.append(element('span', outcome + ' ' + icon), document.createTextNode(label));
  button.addEventListener('click', () => chooseOutcome(outcome));
  byId('outcome-options').append(button);
  // Hidden labels share one grid cell so the progress box stays the same width.
  const sizingLabel = element('span', outcome + ' ' + icon + ' ' + label);
  sizingLabel.setAttribute('aria-hidden', 'true');
  byId('change-outcome').append(sizingLabel);
}

for (const button of document.querySelectorAll('[data-new-chat]')) {
  button.addEventListener('click', () => openPicker());
}
byId('change-outcome').addEventListener('click', () => openPicker(activeChatDraft().outcome, Boolean(editedChat)));
byId('close-picker').addEventListener('click', () => picker.close());
byId('record-chat-memo').addEventListener('click', openVoiceMemo);
for (const id of ['cancel-new-chat', 'cancel-compact-chat']) {
  byId(id).addEventListener('click', () => navigate('home'));
}
byId('open-more').addEventListener('click', () => moreSheet.showModal());
for (const link of moreSheet.querySelectorAll('a')) {
  link.addEventListener('click', (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    moreSheet.close();
    navigate(link.hash.slice(1));
  });
}
window.addEventListener('hashchange', () => {
  if (voiceMemo.open) voiceMemo.close();
  if (moreSheet.open) moreSheet.close();
  if (partnerPicker.open) partnerPicker.close();
  if (chatEditDialog.open) {
    chatEditDialog.close();
    restoreChatForm();
  }
});

const venmoMonthlyHelp = byId('venmo-monthly-help');
byId('open-venmo-monthly-help')?.addEventListener('click', () => venmoMonthlyHelp.showModal());

// The same editor and banner renderer serve the local prototype and staging.
const sampleAnnouncement = {
  id: 'sample-welcome', revision: 'sample',
  message: 'Sample announcement. Thanks for being part of GoWitness.',
  audience: 'everyone', style: 'encouragement', dismissible: true,
};
const homeAnnouncementEditor = byId('home-announcement-editor');
const homeAnnouncementDelete = byId('home-announcement-delete');
let announcementToDelete;
let reactivatingAnnouncement = false;
const homeAnnouncementForm = byId('home-announcement-form');
const homeAnnouncementFields = homeAnnouncementForm.elements;
const announcementLinkPage = homeAnnouncementFields.linkPage;
const announcementLinkSection = homeAnnouncementFields.linkSection;
announcementLinkPage.replaceChildren(new Option('No link', ''), ...Array.from(announcementPages,
  ([value, [label]]) => new Option(label, value)), new Option('Web address', 'external'));
let editingAnnouncement;
let announcementTimer;
let hostedDashboardBanners = [];
let hostedBannerTeams = [];
let hostedBannerAdmin = false;
let hostedBannerRequest;
let pendingAnnouncementId;
let hostedBannerRefreshTimer;
if (hostedTrackingHistory) byId('owner-announcements').hidden = true;

function canManageAnnouncements() {
  return hostedTrackingHistory ? hostedBannerAdmin : previewIsAppOwner;
}

async function loadHostedDashboardBanners() {
  if (!hostedTrackingClient?.signedIn()) return false;
  hostedBannerRequest?.abort();
  clearTimeout(hostedBannerRefreshTimer);
  const request = new AbortController();
  hostedBannerRequest = request;
  try {
    const { can_manage, teams, banners } = await hostedTrackingClient.loadDashboardBanners(request.signal);
    if (hostedBannerRequest !== request || request.signal.aborted) return false;
    hostedBannerAdmin = can_manage;
    hostedBannerTeams = teams;
    hostedDashboardBanners = banners.map((row) => ({
      id: row.id, revision: row.revision, message: row.message, audience: row.audience, teamIds: row.team_ids,
      style: row.style, startsAt: row.starts_at, expiresAt: row.expires_at, link: row.link,
      linkPage: row.link_page, linkSection: row.link_section, dismissible: row.dismissible,
      withdrawn: row.withdrawn, updatedAt: row.updated_at,
    }));
    renderHomeAnnouncements(Date.now());
    renderOwnerAnnouncements(Date.now());
    return true;
  } catch {
    if (hostedBannerRequest === request && !request.signal.aborted) {
      byId('owner-announcement-status').textContent = 'Could not load staging banners.';
    }
    return false;
  } finally {
    if (hostedBannerRequest === request && !request.signal.aborted && !byId('home').hidden) {
      hostedBannerRefreshTimer = setTimeout(() => {
        if (!byId('home').hidden && !document.hidden) void loadHostedDashboardBanners();
      }, 30000);
    }
  }
}

document.addEventListener('visibilitychange', () => {
  if (hostedTrackingHistory && !document.hidden && !byId('home').hidden) void loadHostedDashboardBanners();
});

async function writeHostedDashboardBanner(action, record, status) {
  try {
    await hostedTrackingClient.writeDashboardBanner(action, {
      id: record.id, updated_at: record.updatedAt, revision: record.revision, message: record.message,
      audience: record.audience, team_ids: record.teamIds ?? [], style: record.style,
      starts_at: record.startsAt ? new Date(record.startsAt).toISOString() : null,
      expires_at: record.expiresAt ? new Date(record.expiresAt).toISOString() : null,
      link: record.link, link_page: record.linkPage, link_section: record.linkSection,
      dismissible: record.dismissible, withdrawn: record.withdrawn,
    });
    await loadHostedDashboardBanners();
    status.textContent = '';
    return true;
  } catch (error) {
    status.textContent = error.status === 409 ? 'This banner changed. Refresh before trying again.'
      : 'The banner could not be saved. Try again.';
    return false;
  }
}

function announcements() {
  return hostedTrackingHistory ? hostedDashboardBanners : state.announcements ?? [sampleAnnouncement];
}

function announcementStatus(record, now) {
  if (record.withdrawn) return 'Taken down';
  if (record.expiresAt && Date.parse(record.expiresAt) <= now) return 'Expired';
  if (record.startsAt && Date.parse(record.startsAt) > now) return 'Scheduled';
  return 'Live';
}

function announcementBanner(record, dismiss) {
  const banner = element('div', '', 'home-announcement-banner');
  banner.dataset.style = record.style;
  banner.append(element('p', record.message));
  const page = announcementPages.get(record.linkPage);
  if (page || /^https?:\/\//i.test(record.link ?? '')) {
    const link = element('a', 'Learn more');
    if (page) {
      const section = page[1].some(([id]) => id === record.linkSection) ? record.linkSection : '';
      const destination = record.linkPage + (section ? '?section=' + encodeURIComponent(section) : '');
      link.href = '#' + destination;
      link.addEventListener('click', (event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        if (homeAnnouncementEditor.open) homeAnnouncementEditor.close();
        navigate(destination);
      });
    } else {
      link.href = record.link;
    }
    banner.append(link);
  }
  if (dismiss) {
    const button = actionIconButton('Dismiss announcement', 'cross-mark-icon', dismiss);
    banner.append(button);
  }
  return banner;
}

function announcementDismissal(record) {
  return record.id + ':' + record.revision;
}

function renderHomeAnnouncements(now) {
  clearTimeout(announcementTimer);
  const container = byId('home-announcements');
  const memberships = new Set(accountTeamMemberships().map(({ id }) => id));
  const account = hostedTrackingHistory ? 'staging:' + hostedChatAccountId : state.accountId;
  const dismissed = state.announcementDismissals?.[account] ?? [];
  const records = announcements();
  const current = records.find((record) => announcementStatus(record, now) === 'Live'
    && (record.audience === 'everyone' || record.teamIds?.some((id) => memberships.has(id))));
  const visible = current && (!current.dismissible || !dismissed.includes(announcementDismissal(current)));
  container.replaceChildren();
  if (visible) container.append(announcementBanner(current, current.dismissible ? () => {
    const previous = state.announcementDismissals?.[account] ?? [];
    const announcementDismissals = {
      ...state.announcementDismissals,
      [account]: [...new Set([...previous, announcementDismissal(current)])],
    };
    if (persist({ ...state, announcementDismissals }, byId('announcement'))) renderHomeAnnouncements(Date.now());
  } : null));
  container.hidden = !visible;
  const next = Math.min(Infinity, ...records.filter((record) => !record.withdrawn)
    .flatMap((record) => [record.startsAt, record.expiresAt].map(Date.parse)).filter((time) => time > now));
  if (Number.isFinite(next)) announcementTimer = setTimeout(() => {
    const current = Date.now();
    renderHomeAnnouncements(current);
    if (!byId('owner-operations').hidden) renderOwnerAnnouncements(current);
  }, Math.min(next - now, 2147483647));
}

function renderOwnerAnnouncements(now) {
  if (hostedTrackingHistory) byId('owner-announcements').hidden = !canManageAnnouncements();
  const container = byId('owner-announcement-list');
  const teamNames = new Map((hostedTrackingHistory ? hostedBannerTeams : accountTeamMemberships()).map(({ id, name }) => [id, name]));
  const past = byId('owner-past-announcement-list');
  container.replaceChildren();
  past.replaceChildren();
  if (!canManageAnnouncements()) return;
  for (const record of announcements()) {
    const status = announcementStatus(record, now);
    const archived = status === 'Taken down' || status === 'Expired';
    const row = element('article', '', 'owner-announcement-row');
    const audience = record.audience === 'everyone' ? 'Everyone'
      : record.audience === 'owner-teams' ? 'All my custom teams'
        : teamNames.get(record.audience) ?? 'Selected team';
    const message = element('button', record.message, 'inline-edit-action owner-announcement-message');
    message.type = 'button';
    message.setAttribute('aria-haspopup', 'dialog');
    message.addEventListener('click', () => openAnnouncementEditor(record));
    row.append(message, element('p', [
      announcementStatus(record, now), audience,
      record.startsAt && 'Starts ' + formatDateTime(record.startsAt),
      record.expiresAt ? 'Expires ' + formatDateTime(record.expiresAt) : 'No expiration',
    ].filter(Boolean).join(' · '), 'empty'));
    const actions = element('div', '', 'form-actions');
    actions.append(actionIconButton('Duplicate banner', 'copy-icon', () => openAnnouncementEditor(record, 'duplicate')));
    if (archived) {
      const reactivate = element('button', 'Reactivate', 'button outline');
      reactivate.type = 'button';
      reactivate.addEventListener('click', () => openAnnouncementEditor(record, 'reactivate'));
      const remove = element('button', 'Delete banner', 'button outline team-removal-action');
      remove.type = 'button';
      remove.addEventListener('click', () => {
        if (!canManageAnnouncements()) return;
        announcementToDelete = record.id;
        byId('home-announcement-delete-message').textContent = record.message;
        byId('home-announcement-delete-status').textContent = '';
        homeAnnouncementDelete.showModal();
      });
      actions.append(reactivate, remove);
    } else {
      const withdraw = actionIconButton('Hide banner', 'eye-off-icon', async () => {
        if (!canManageAnnouncements()) return;
        const status = byId('owner-announcement-status');
        if (hostedTrackingHistory) {
          withdraw.disabled = true;
          if (!await writeHostedDashboardBanner('hide', record, status)) {
            withdraw.disabled = false;
            return;
          }
        } else if (!persist({ ...state, announcements: announcements().map((item) =>
          item.id === record.id ? { ...item, withdrawn: true } : item) }, status)) return;
        renderHomeAnnouncements(Date.now());
        renderOwnerAnnouncements(Date.now());
        byId('create-home-announcement').focus();
      });
      actions.append(withdraw);
    }
    row.append(actions);
    (archived ? past : container).append(row);
  }
  if (!container.childElementCount) container.append(element('p', 'No active or scheduled banners.', 'empty'));
  if (!past.childElementCount) past.append(element('p', 'No past banners.', 'empty'));
}

byId('confirm-home-announcement-delete').addEventListener('click', async (event) => {
  if (!canManageAnnouncements() || !homeAnnouncementDelete.open) return;
  const current = announcements().find(({ id }) => id === announcementToDelete);
  if (!current || !['Taken down', 'Expired'].includes(announcementStatus(current, Date.now()))) return;
  const status = byId('home-announcement-delete-status');
  if (hostedTrackingHistory) {
    const button = event.currentTarget;
    button.disabled = true;
    try {
      if (!await writeHostedDashboardBanner('delete', current, status)) return;
    } finally {
      button.disabled = false;
    }
  } else if (!persist({ ...state, announcements: announcements().filter(({ id }) => id !== current.id) }, status)) return;
  homeAnnouncementDelete.close();
  renderOwnerAnnouncements(Date.now());
  byId('create-home-announcement').focus();
  showAccountToast('Banner deleted', 2000);
});

function updateAnnouncementLinkFields(section = '') {
  const sections = announcementPages.get(announcementLinkPage.value)?.[1] ?? [];
  const external = announcementLinkPage.value === 'external';
  byId('home-announcement-url').hidden = !external;
  homeAnnouncementFields.link.disabled = !external;
  homeAnnouncementFields.link.required = external;
  if (!external) setFormFieldError(homeAnnouncementFields.link, '');
  byId('home-announcement-section').hidden = !sections.length;
  announcementLinkSection.disabled = !sections.length;
  announcementLinkSection.replaceChildren(new Option('Top of page', ''),
    ...sections.map(([value, label]) => new Option(label, value)));
  if (sections.some(([id]) => id === section)) announcementLinkSection.value = section;
}

announcementLinkPage.addEventListener('change', () => updateAnnouncementLinkFields());

function openAnnouncementEditor(record, mode = 'edit') {
  if (!canManageAnnouncements()) return;
  editingAnnouncement = mode === 'duplicate' ? undefined : record;
  pendingAnnouncementId = editingAnnouncement?.id ?? crypto.randomUUID();
  reactivatingAnnouncement = mode === 'reactivate';
  homeAnnouncementForm.reset();
  clearFormFieldErrors(homeAnnouncementForm);
  byId('home-announcement-status').textContent = '';
  byId('home-announcement-preview').hidden = true;
  byId('home-announcement-title').textContent = mode === 'duplicate' ? 'Duplicate banner'
    : reactivatingAnnouncement ? 'Reactivate banner' : record ? 'Edit banner' : 'New banner';
  byId('save-home-announcement').textContent = reactivatingAnnouncement ? 'Republish'
    : editingAnnouncement ? 'Save changes' : 'Publish';
  const teams = accountTeamMemberships().filter(({ id }) => id !== defaultGoWitnessTeam.id);
  const options = [new Option('Everyone', 'everyone')];
  if (teams.length) options.push(new Option('All my custom teams', 'owner-teams'));
  options.push(...(hostedTrackingHistory ? hostedBannerTeams : teams).map(({ name, id }) => new Option(name, id)));
  if (record && !options.some((option) => option.value === record.audience)) {
    options.push(new Option('Previously selected audience', record.audience));
  }
  homeAnnouncementFields.audience.replaceChildren(...options);
  for (const name of ['message', 'audience', 'style', 'startsAt', 'expiresAt', 'link']) {
    if ((mode === 'duplicate' || reactivatingAnnouncement) && ['startsAt', 'expiresAt'].includes(name)) continue;
    if (record?.[name]) homeAnnouncementFields[name].value = hostedTrackingHistory && ['startsAt', 'expiresAt'].includes(name)
      ? localDateTime(new Date(record[name])) : record[name];
  }
  announcementLinkPage.value = announcementPages.has(record?.linkPage) ? record.linkPage : record?.link ? 'external' : '';
  updateAnnouncementLinkFields(record?.linkSection);
  homeAnnouncementFields.dismissible.checked = record?.dismissible ?? true;
  homeAnnouncementEditor.showModal();
}

function readAnnouncementForm() {
  if (!homeAnnouncementForm.reportValidity() || !validateFormFields(homeAnnouncementForm)) return;
  const { message, audience, style, startsAt, expiresAt, link, dismissible } = homeAnnouncementFields;
  const status = byId('home-announcement-status');
  status.textContent = '';
  if (startsAt.value && expiresAt.value && Date.parse(expiresAt.value) <= Date.parse(startsAt.value)) {
    setFormFieldError(expiresAt, 'Expiration must be after the start.');
    expiresAt.focus();
    return;
  }
  if (!link.disabled && !/^https?:\/\//i.test(link.value)) {
    setFormFieldError(link, 'Enter a link that starts with https:// or http://.');
    link.focus();
    return;
  }
  const selected = audience.value;
  const teamIds = selected === 'everyone' ? undefined
    : selected === editingAnnouncement?.audience ? editingAnnouncement.teamIds
      : selected === 'owner-teams' ? accountTeamMemberships().filter(({ id }) => id !== defaultGoWitnessTeam.id).map(({ id }) => id)
        : [selected];
  return {
    message: message.value.trim(), audience: selected, style: style.value,
    startsAt: startsAt.value, expiresAt: expiresAt.value, link: link.disabled ? '' : link.value.trim(),
    linkPage: announcementPages.has(announcementLinkPage.value) ? announcementLinkPage.value : '',
    linkSection: announcementLinkSection.value,
    dismissible: dismissible.checked, teamIds,
  };
}

byId('create-home-announcement').addEventListener('click', () => openAnnouncementEditor());
byId('preview-home-announcement').addEventListener('click', () => {
  if (!canManageAnnouncements()) return;
  const record = readAnnouncementForm();
  if (!record) return;
  const preview = byId('home-announcement-preview');
  preview.replaceChildren(announcementBanner(record, record.dismissible ? () => { preview.hidden = true; } : null));
  preview.hidden = false;
});
homeAnnouncementForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!canManageAnnouncements()) return;
  const values = readAnnouncementForm();
  if (!values) return;
  const record = {
    ...values, id: pendingAnnouncementId, updatedAt: editingAnnouncement?.updatedAt,
    revision: editingAnnouncement && !reactivatingAnnouncement ? editingAnnouncement.revision : crypto.randomUUID(),
    withdrawn: reactivatingAnnouncement ? false : editingAnnouncement?.withdrawn,
  };
  const records = editingAnnouncement && !reactivatingAnnouncement
    ? announcements().map((item) => item.id === record.id ? record : item)
    : [record, ...announcements().filter((item) => item.id !== record.id)];
  const status = byId('home-announcement-status');
  if (hostedTrackingHistory) {
    event.submitter.disabled = true;
    try {
      if (!await writeHostedDashboardBanner('save', record, status)) return;
    } finally {
      event.submitter.disabled = false;
    }
  } else if (!persist({ ...state, announcements: records }, status)) return;
  homeAnnouncementEditor.close();
  byId('owner-announcements').open = true;
  renderHomeAnnouncements(Date.now());
  renderOwnerAnnouncements(Date.now());
  byId('create-home-announcement').focus();
  showAccountToast(editingAnnouncement ? 'Banner saved' : 'Banner published', 2000);
});

for (const dialog of [chatLocalityPermission, homeAnnouncementDelete, homeAnnouncementEditor, eventDeletion, eventAudience, venmoMonthlyHelp, picker, voiceMemo, dateTimePicker, partnerPicker, guestVisibilityDialog, calendarDayPicker, eventPicker, eventDirections, byId('event-calendar-export'), moreSheet, byId('team-photo-upload'), byId('team-photo-removal'), achievementReactions, chatEditDialog, stagingChatEditor, chatPhotoViewer, profileEditor, profilePhotoViewer, teamEditor, teamDetails, teamRemoval, birthdayPicker, goalEditor, chatExportDialog, chatImportDialog, chatDeletionDialog, confirmChatDeletion, feedbackEditor, feedbackDeletion, resourceEditor, resourceDetails, resourceDeletion]) {
  dialog?.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });
}

for (let hour = 1; hour <= 12; hour += 1) {
  byId('chat-hour').add(new Option(String(hour)));
}

// Keep native selects on phones and use upward-opening menus on desktop.
const desktopTimeMenus = mobileDevice ? [] : ['chat-hour', 'chat-minute'].map((id) => {
  const select = byId(id);
  const label = select.getAttribute('aria-label');
  const menu = element('div', '', 'desktop-time-menu');
  const trigger = element('button', '', 'button outline');
  const options = element('div', '', 'desktop-time-options');
  trigger.type = 'button';
  options.id = id + '-options';
  trigger.setAttribute('aria-controls', options.id);
  options.setAttribute('role', 'group');
  options.setAttribute('aria-label', 'Choose ' + label.toLowerCase());
  menu.append(trigger, options);
  select.after(menu);
  select.hidden = true;

  function close() {
    options.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
  }

  function update() {
    const value = select.value || originalMinute;
    trigger.textContent = value;
    trigger.setAttribute('aria-label', label + ': ' + value);
    for (const option of options.children) option.setAttribute('aria-pressed', String(option.value === value));
  }

  options.replaceChildren(...[...select.options].map(({ value }) => {
    const option = element('button', value);
    option.type = 'button';
    option.value = value;
    option.addEventListener('click', () => {
      select.value = value;
      select.dispatchEvent(new Event('change'));
      close();
      trigger.focus();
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
    (options.querySelector('[aria-pressed="true"]') ?? options.firstElementChild).focus();
  });
  dateTimePicker.addEventListener('click', (event) => {
    if (!menu.contains(event.target)) close();
  });
  dateTimePicker.addEventListener('close', close);
  menu.addEventListener('focusout', (event) => {
    if (!menu.contains(event.relatedTarget)) close();
  });
  menu.addEventListener('keydown', (event) => {
    if (options.hidden || event.key !== 'Escape') return;
    event.preventDefault();
    close();
    trigger.focus();
  });
  return { update };
});

byId('edit-date-time').addEventListener('click', () => {
  const timestamp = activeChatDraft().occurredAt || newChatDateTime();
  openDateTimePicker(timestamp, (occurredAt) => {
    const draft = { ...activeChatDraft(), occurredAt };
    if (!editedChat && occurredAt !== timestamp) {
      draft.customChatTime = true;
      applyChatEventDefault(draft);
      fields.location.value = draft.location;
    }
    updateChatDraft(draft);
    renderDateTime();
    renderChatEventChoice(draft);
  });
});
byId('cancel-date-time').addEventListener('click', () => dateTimePicker.close());
byId('date-range-presets').addEventListener('click', (event) => {
  const button = event.target.closest('button[data-months]');
  if (!button || !datePickerOnly) return;
  const months = Number(button.dataset.months);
  const today = new Date();
  const start = firstDayOfMonth(today, -months);
  const lastDay = shiftDays(firstDayOfMonth(start, 1), -1).getDate();
  start.setDate(Math.min(today.getDate(), lastDay));
  onDateTimeChosen(
    months ? localDateTime(start).slice(0, 10) : '',
    months ? localDateTime(today).slice(0, 10) : '',
    button.textContent,
  );
  dateTimePicker.close();
});
function setPickerPeriod(value) {
  const button = byId('chat-period');
  button.value = value;
  button.textContent = value;
  button.setAttribute('aria-label', value + '. Switch to ' + (value === 'AM' ? 'PM' : 'AM'));
}

byId('chat-period').addEventListener('click', (event) => {
  const button = event.currentTarget;
  setPickerPeriod(button.value === 'AM' ? 'PM' : 'AM');
  button.dispatchEvent(new Event('change'));
});

for (const id of ['chat-hour', 'chat-minute', 'chat-period']) {
  byId(id).addEventListener('change', () => {
    const minutes = byId('chat-minute');
    if (!minutes.value) {
      minutes.value = String(Math.floor(Number(originalMinute) / 15) * 15).padStart(2, '0');
    }
    byId('original-chat-time').hidden = true;
    for (const menu of desktopTimeMenus) menu.update();
  });
}

byId('date-time-form').addEventListener('submit', (event) => {
  event.preventDefault();
  if (datePickerOnly) {
    onDateTimeChosen(chosenPickerDate, chosenPickerEndDate);
    dateTimePicker.close();
    return;
  }
  const hour = Number(byId('chat-hour').value) % 12 + (byId('chat-period').value === 'PM' ? 12 : 0);
  const minute = byId('chat-minute').value || originalMinute;
  const timestamp = chosenPickerDate + 'T' + String(hour).padStart(2, '0') + ':' + minute;
  onDateTimeChosen(timestamp, chosenPickerEndDate);
  dateTimePicker.close();
});

const chatDurationOptions = [...durationLabels.keys()];
byId('cycle-chat-duration').addEventListener('click', () => {
  const index = chatDurationOptions.indexOf(chatDuration());
  const duration = chatDurationOptions[(index + 1) % chatDurationOptions.length];
  const draft = { ...activeChatDraft(), duration };
  if (!editedChat) markVoiceManual(draft, 'duration');
  updateChatDraft(draft);
  renderChatDuration();
});

for (const button of byId('chat-counts').querySelectorAll('[data-step]')) {
  button.addEventListener('click', () => {
    const input = button.parentElement.querySelector('input');
    if (button.dataset.step === 'up') input.stepUp();
    else input.stepDown();
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

form.addEventListener('input', (event) => {
  const field = event.target;
  const { name } = field;
  if (!name) return;
  const value = capChatCount(name, field.value);
  if (value !== field.value) field.value = value;
  const draft = { ...activeChatDraft(), [name]: value };
  if (name === 'location') draft.locationEdited = true;
  if (!editedChat && ['person', 'church', 'location', 'hearers', 'professions'].includes(name)) markVoiceManual(draft, name);
  if (value !== '' && Number.isInteger(Number(value)) && Number(value) >= 0) {
    const linkedCount = name === 'professions' && Number(value) > Number(fields.hearers.value) ? fields.hearers
      : name === 'hearers' && !fields.professions.disabled && Number(value) < Number(fields.professions.value)
        ? fields.professions : null;
    if (linkedCount) {
      linkedCount.value = value;
      draft[linkedCount.name] = value;
      if (!editedChat) markVoiceManual(draft, linkedCount.name);
      if (byId(form.id + '-error-' + linkedCount.name)) {
        setFormFieldError(linkedCount, fieldValidationMessage(linkedCount));
      }
    }
  }
  updateChatDraft(draft);
});

form.addEventListener('keydown', (event) => {
  if (event.key !== 'Enter' || event.target.getAttribute('enterkeyhint') !== 'next') return;
  const editable = [...form.querySelectorAll('.fields input:not(:disabled), .fields textarea')];
  const next = editable[editable.indexOf(event.target) + 1];
  if (!next) return;
  event.preventDefault();
  next.focus();
});

// The normal preview uses a connectivity check. Opt-in staging only clears a
// queued chat after its database save has returned the same chat ID.
const chatSyncStatus = byId('chat-sync-status');
const chatSyncButton = byId('retry-chat-sync');
const chatRetryInterval = 30_000;
let chatRetryDelay = chatRetryInterval;
let chatRetryTimer;
let chatSyncRunning = false;
let chatSyncNeedsAccount = false;
const stagingSignInForm = byId('staging-chat-sign-in');
if (stagingChatSave) {
  stagingSignInForm.hidden = false;
  stagingSignInForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const status = stagingSignInForm.querySelector('[role="status"]');
    const password = stagingSignInForm.elements.password;
    const button = event.submitter;
    button.disabled = true;
    status.textContent = 'Signing in to staging…';
    try {
      const response = await fetch('./staging-chat-sign-in', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: password.value }), signal: AbortSignal.timeout(10_000),
      });
      if (!response.ok) throw new Error('Staging sign-in failed.');
      stagingSignInForm.hidden = true;
      await retryChatSync();
    } catch {
      status.textContent = 'Could not sign in. Check the staging test account and password.';
    } finally {
      password.value = '';
      button.disabled = false;
    }
  });
}

function pendingChatSaves() {
  return state.chats.filter((chat) => chat.pendingSync && (hostedTrackingHistory
    ? Boolean(hostedChatAccountId && chat.hostedAccountId === hostedChatAccountId) : !chat.hostedAccountId));
}

function renderChatSync() {
  const count = pendingChatSaves().length;
  const signInRequired = hostedTrackingHistory && !hostedTrackingClient?.signedIn()
    && state.chats.some((chat) => chat.pendingSync && chat.hostedAccountId);
  byId('chat-sync').hidden = !count && !signInRequired;
  const label = count + (count === 1 ? ' chat' : ' chats');
  const message = signInRequired ? 'Queued chats are saved on this device. Sign in from Account to sync.'
    : !count ? '' : chatSyncRunning ? 'Checking ' + label + ' waiting to sync…'
      : !navigator.onLine ? label + ' saved on this device · Will sync when online'
        : label + (chatSyncNeedsAccount ? ' waiting for the staging test account' : ' waiting to sync');
  if (chatSyncStatus.textContent !== message) chatSyncStatus.textContent = message;
  chatSyncButton.disabled = signInRequired || !navigator.onLine || chatSyncRunning;
}

function hostedChatPayload(chat) {
  const { sourceId, id, hostedVersion, occurredAt, outcome, person, location, notes, church,
    hearers, professions, partners, eventId, photo, photoChanged } = chat;
  return {
    id: sourceId ?? id, eventId, photoChanged: photoChanged || (!sourceId && Boolean(photo)), photo, ...(hostedVersion ? { version: hostedVersion } : {}),
    occurred_at: occurredAt, outcome, person, location, notes, church, hearers, professions,
    witness_ids: partnerNames(partners).filter((name) => name !== sampleGroup[0]),
  };
}

async function retryChatSync() {
  clearTimeout(chatRetryTimer);
  chatRetryTimer = undefined;
  const pending = pendingChatSaves();
  if (!pending.length || !navigator.onLine || chatSyncRunning) {
    renderChatSync();
    return;
  }
  chatSyncRunning = true;
  chatSyncNeedsAccount = false;
  renderChatSync();
  try {
    const acknowledged = new Map();
    if (hostedTrackingHistory) {
      for (const chat of pending) {
        if (hostedChatAccountId !== chat.hostedAccountId) break;
        const saved = await hostedTrackingClient.writeChat(hostedChatPayload(chat));
        if (saved.chat_id !== chat.id) throw new Error('Chat save was not acknowledged.');
        acknowledged.set(chat.id, chat.pendingSync);
      }
      if (acknowledged.size) void loadHostedChatHistory();
    } else if (stagingChatSave) {
      for (const chat of pending) {
        const { id, occurredAt, outcome, person, location, notes, church, hearers, professions } = chat;
        const witnessKeys = partnerNames(chat.partners).filter((name) => stagingWitnesses.has(name))
          .map((name) => sampleAccountIds.get(name));
      const response = await fetch('./staging-chat-save', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id, occurredAt, outcome, person, location, notes, church, hearers, professions, witnessKeys }),
          signal: AbortSignal.timeout(10_000),
        });
        if (response.status === 401 || response.status === 403 || response.status === 503) {
          chatSyncNeedsAccount = true;
          stagingSignInForm.hidden = false;
          throw new Error('Staging test account unavailable.');
        }
        if (!response.ok) throw new Error('Staging save failed.');
        const saved = await response.json();
        if (saved.chat_id !== id) throw new Error('Staging save was not acknowledged.');
        // In the isolated rehearsal, only an acknowledgement for an already
        // saved chat clears the queue. This reproduces a lost first response.
        if (rehearseLostStagingResponse && saved.created === true) throw new Error('Rehearsed lost response.');
        acknowledged.set(id, chat.pendingSync);
      }
    } else {
      const response = await fetch('./', { method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout(10_000) });
      if (!response.ok) throw new Error('Preview is unavailable.');
      for (const { id, pendingSync } of pending) acknowledged.set(id, pendingSync);
    }
    const chats = state.chats.map((chat) => {
      if (!chat.pendingSync || acknowledged.get(chat.id) !== chat.pendingSync) return chat;
      const { pendingSync, ...saved } = chat;
      if (hostedTrackingHistory) {
        delete saved.photo;
        delete saved.photoChanged;
      }
      return saved;
    });
    if (!persist({ ...state, chats }, byId('announcement'))) throw new Error('Unable to update sync status.');
    chatRetryDelay = chatRetryInterval;
  } catch (error) {
    if (!error.needsSignIn) {
      chatRetryTimer = setTimeout(retryChatSync, chatRetryDelay);
      chatRetryDelay = Math.min(chatRetryDelay * 2, 5 * 60_000);
    }
  } finally {
    chatSyncRunning = false;
    renderChatSync();
  }
  if (!chatRetryTimer && pendingChatSaves().length) void retryChatSync();
}

chatSyncButton.addEventListener('click', () => void retryChatSync());
window.addEventListener('online', async () => {
  if (hostedTrackingClient?.signedIn() && !hostedChatAccountId) await loadHostedAccountProfile();
  void retryChatSync();
});
window.addEventListener('offline', renderChatSync);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) void retryChatSync();
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (chatPhotoProcessing) return;
  if (!validateFormFields(form, chatCountFields)) return;
  const draft = activeChatDraft();
  if (!draft || !outcomes[draft.outcome]) return;
  if (stagingChatSave && (draft.photo || draft.guestWitnesses?.length
    || partnerNames(draft.partners).some((name) => name !== sampleGroup[0] && !stagingWitnesses.has(name)))) {
    byId('form-status').textContent = 'Use the fictional staging witnesses and remove any guest names or photos to continue.';
    return;
  }
  if (hostedTrackingHistory && !hostedChatAccountId) {
    byId('form-status').textContent = 'Sign in from Account to save chats.';
    return;
  }
  if (hostedTrackingHistory && draft.guestWitnesses?.length) {
    byId('form-status').textContent = 'Remove the guest names before saving to staging.';
    return;
  }
  const original = editedChat && (hostedTrackingHistory ? hostedHistoryChats : state.chats).find(({ id }) => id === editedChat.id);
  if (editedChat && !canEditChat(original)) {
    byId('form-status').textContent = 'Only the submitter, listed witnesses, or eligible team leaders can edit this chat.';
    return;
  }

  const { ownPartnerDeselected, customChatTime, locationEdited, manualEventSelection, voiceFilled, voiceManual, ...details } = draft;
  const record = {
    ...details,
    id: editedChat?.id ?? crypto.randomUUID(),
    submittedById: original?.submittedById ?? state.accountId,
    loggedAt: editedChat ? details.loggedAt : new Date().toISOString(),
    occurredAt: draft.occurredAt || localDateTime(),
    duration: chatDuration(),
    person: fields.person.value,
    location: fields.location.value.trim(),
    ...(!editedChat && chatLocalitySession?.locality ? { locality: chatLocalitySession.locality } : {}),
    notes: fields.notes.value,
    church: fields.church.value,
    hearers: fields.hearers.disabled ? '' : fields.hearers.value,
    professions: fields.professions.disabled ? '' : fields.professions.value,
  };
  const samePartners = original && JSON.stringify(partnerNames(record.partners)) === JSON.stringify(partnerNames(original.partners));
  const attributed = samePartners ? { ...record, partnerAccountIds: original.partnerAccountIds }
    : withChatAttribution(record, state.accountId);
  const chat = { ...attributed, pendingSync: crypto.randomUUID(),
    teamIds: original ? chatTeamIds(original) : snapshotChatTeams(attributed),
    ...(hostedTrackingHistory ? { hostedAccountId: hostedChatAccountId } : {}) };
  if (chat.hearers !== '' && chat.professions !== '' && Number(chat.professions) > Number(chat.hearers)) {
    byId('form-status').textContent = 'Professions cannot exceed the number who heard the gospel.';
    fields.professions.focus();
    return;
  }
  if (original?.hostedVersion) {
    if (event.submitter.disabled) return;
    event.submitter.disabled = true;
    try {
      const saved = await hostedTrackingClient.writeChat(hostedChatPayload({ ...chat, ...{
        sourceId: original.sourceId, hostedVersion: editedChat.hostedVersion,
      } }));
      if (saved.chat_id !== original.sourceId) throw new Error('Chat edit was not acknowledged.');
      chatEditDialog.close();
      restoreChatForm();
      await loadHostedChatHistory();
      showAccountToast('Chat saved', chatSaveToastDuration);
    } catch (error) {
      byId('form-status').textContent = error.status === 409
        ? 'This chat changed. Close it and reopen from the chat list.'
        : 'Could not save this chat edit. Try again.';
    } finally {
      event.submitter.disabled = false;
    }
    return;
  }
  if (editedChat) {
    const nextState = { ...state, chats: state.chats.map((saved) => saved.id === chat.id ? chat : saved) };
    if (!persist(settleGoals(nextState))) return;
    void retryChatSync();
    chatEditDialog.close();
    restoreChatForm();
    renderHome();
    if (location.hash === '#log') renderFullLog();
    if (location.hash === '#account') byId('account-chats').ontoggle?.();
    if (location.hash.startsWith('#profile?')) byId('member-profile-chats').ontoggle?.();
    if (location.hash.startsWith('#stats-chat-directory')) renderStatsChatResults();
    showAccountToast('Chat saved', chatSaveToastDuration);
    return;
  }
  const another = event.submitter?.value === 'another';
  const nextDraft = another ? freshDraft(null, chat) : null;
  const today = localDateTime(new Date(chat.loggedAt)).slice(0, 10);
  const witnessingDays = chat.occurredAt.slice(0, 10) === today && !state.witnessingDays.includes(today)
    ? [...state.witnessingDays, today]
    : state.witnessingDays;
  const saved = { ...state, chats: [chat, ...state.chats], witnessingDays };
  const nextState = settleGoals(awardGeographicAchievements(saved, chat));
  const achievementCount = (nextState.goalAnnouncements?.length ?? 0) - (state.goalAnnouncements?.length ?? 0)
    + newGeographicAchievementCount(state, nextState);
  if (!persist(nextState)) return;
  void retryChatSync();
  chatDraft = nextDraft;
  chatLocalitySession = null;
  if (achievementCount > 0) {
    chatSaved = true;
    navigate('chat');
    showAccountToast('Chat saved', chatSaveToastDuration);
    setTimeout(() => {
      if (chatSaved && location.hash === '#chat') celebrateAchievement(another, achievementCount);
    }, chatSaveToastDuration);
    return;
  }
  navigate('home');
  if (another) openPicker();
  showAccountToast(hostedTrackingHistory ? 'Chat queued for sync' : navigator.onLine ? 'Chat saved' : 'Chat saved on this device',
    chatSaveToastDuration, another ? picker : undefined);
});

for (const link of document.querySelectorAll('a[href="#home"]')) {
  link.addEventListener('click', (event) => {
    if (location.hash !== '#home' || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    route();
  });
}
window.addEventListener('hashchange', (event) => {
  const fromProfile = new URL(event.oldURL).hash.startsWith('#profile?');
  const onHome = !location.hash || location.hash === '#home';
  route(true, fromProfile && onHome ? history.state?.dashboardView : undefined);
});

if (!state.accountCreatedAt || !Array.isArray(state.witnessingDays) || !state.accountId
  || state.chats.some((chat) => !chat.submittedById || !Array.isArray(chat.partnerAccountIds))) {
  const today = localDateTime().slice(0, 10);
  const accountId = state.accountId ?? crypto.randomUUID();
  state = {
    ...state,
    accountId,
    chats: state.chats.map((chat) => chat.submittedById && Array.isArray(chat.partnerAccountIds)
      ? chat : withChatAttribution(chat, accountId)),
    accountCreatedAt: state.accountCreatedAt || new Date().toISOString(),
    witnessingDays: state.witnessingDays ?? [...new Set(state.chats
      .map((chat) => chat.occurredAt.slice(0, 10))
      .filter((date) => date <= today))],
  };
  persist(state, byId('account-status'));
}

// This single-account preview represents the app owner. Hosted access must authorize on the server.
const previewIsAppOwner = true;
byId('resources-nav-link').hidden = !previewIsAppOwner;
byId('owner-operations-nav').hidden = !previewIsAppOwner;
byId('account-import-export').hidden = !previewIsAppOwner;
byId('open-chat-deletion').hidden = !previewIsAppOwner;
const resourceLinks = [];
const sampleResources = [
  { id: 'reference-dashboard', title: 'Dashboard reference', url: '/resources/dashboard.pdf', description: 'Reference layout for the Home dashboard' },
  { id: 'reference-dashboard-2', title: 'Dashboard 2 reference', url: '/resources/dashboard-2.pdf', description: 'Reference for today and yesterday activity' },
  { id: 'reference-chat-log', title: 'Chat log reference', url: '/resources/chat-log.pdf', description: 'Reference layout for the witnessing log' },
].map((resource) => ({ ...resource, sample: true, visibility: 'app-wide', uploadedBy: 'GoWitness preview' }));
let resourceDatabase;
let resourceRenderId = 0;
let resourceSaving = false;
let editingResource;
let pendingResourceFiles = [];
const resourceDetailLinks = [];

function openResourceDatabase() {
  if (resourceDatabase) return resourceDatabase;
  resourceDatabase = new Promise((resolve, reject) => {
    const request = indexedDB.open('gowitness-resources', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('resources', { keyPath: 'id' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  }).catch((error) => {
    resourceDatabase = undefined;
    throw error;
  });
  return resourceDatabase;
}

async function resourceTransaction(action = 'getAll', value) {
  const database = await openResourceDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction('resources', action === 'getAll' ? 'readonly' : 'readwrite');
    const store = transaction.objectStore('resources');
    const request = action === 'getAll' ? store.getAll() : store[action](value);
    transaction.oncomplete = () => resolve(request.result);
    transaction.onabort = () => reject(transaction.error ?? request.error);
  });
}

function clearResourceLinks() {
  for (const url of resourceLinks.splice(0)) URL.revokeObjectURL(url);
}

resourceDetails.addEventListener('close', () => {
  for (const url of resourceDetailLinks.splice(0)) URL.revokeObjectURL(url);
});

function resourceUrl(value) {
  const text = value?.trim();
  if (!text) return;
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(text) ? text : 'https://' + text);
    if (['https:', 'http:'].includes(url.protocol) && !url.username && !url.password) return url;
  } catch {
    return;
  }
}

function isReferencePdf(resource) {
  return Boolean(resource?.sample && sampleResources.some((sample) => sample.url === resource.url));
}

function resourceLink(resource) {
  if (isReferencePdf(resource)) return new URL(resource.url, location.origin).href;
  return resourceUrl(resource?.url)?.href;
}

function resourceAttachments(resource) {
  return resource?.attachments ?? (resource?.file ? [{ file: resource.file, name: resource.fileName }] : []);
}

function chosenResourceTeams() {
  const teams = state.teams ?? [];
  if (resourceForm.elements.visibility.value === 'all-teams') return teams;
  const checked = new Set(new FormData(resourceForm).getAll('resourceTeam'));
  return teams.filter((team) => checked.has(team.id));
}

function resourceFieldError(field) {
  if (field.disabled) return '';
  if (field.name === 'url' && field.value.trim() && !resourceUrl(field.value)) return 'Enter a valid web link.';
  if (field.name === 'resourceUploads') {
    if (!pendingResourceFiles.length && !resourceForm.elements.url.value.trim()) return 'Add a link or upload a file.';
    if (pendingResourceFiles.some(({ file }) => !file.size)) return 'Remove any empty files.';
    if (pendingResourceFiles.some(({ file }) => file.size > 200_000_000)) return 'Each file must be no larger than 200 MB.';
    if (pendingResourceFiles.some(({ name }) => containsBlockedText(name))) return 'Rename any files that contain a blocked word or phrase.';
  }
  if (field.name === 'visibility') {
    if (field.value === 'app-wide' && previewIsAppOwner) return '';
    if (!['teams', 'all-teams'].includes(field.value)) return 'Choose who can see this resource.';
    if (!chosenResourceTeams().length) return 'Select at least one team.';
  }
  return '';
}

function updateResourceFields() {
  const fields = resourceForm.elements;
  byId('resource-teams-field').hidden = fields.visibility.value !== 'teams';
  for (const field of [fields.resourceUploads, fields.url, fields.visibility]) {
    if (field.hasAttribute('aria-invalid')) setFormFieldError(field, resourceFieldError(field));
  }
}

function renderResourceAttachments() {
  const items = pendingResourceFiles.map((attachment, index) => {
    const item = element('li', '');
    const remove = actionIconButton('Remove attachment: ' + attachment.name, 'trash-icon', () => {
      if (resourceSaving) return;
      pendingResourceFiles.splice(index, 1);
      renderResourceAttachments();
      updateResourceFields();
      byId('choose-resource-files').focus();
    });
    item.append(element('span', attachment.name), remove);
    return item;
  });
  byId('resource-attachment-list').replaceChildren(...items);
}

byId('choose-resource-files').addEventListener('click', () => {
  if (!resourceSaving) byId('resource-file-input').click();
});
byId('resource-file-input').addEventListener('change', (event) => {
  if (resourceSaving) return;
  const files = [...event.target.files];
  pendingResourceFiles.push(...files.map((file) => ({ file, name: file.name, prepare: true })));
  event.target.value = '';
  renderResourceAttachments();
  updateResourceFields();
});
resourceForm.elements.url.addEventListener('input', updateResourceFields);

function openResourceEditor(resource = null, focusDescription = false) {
  if (!previewIsAppOwner || resourceSaving) return;
  editingResource = resource;
  pendingResourceFiles = [...resourceAttachments(resource)];
  resourceForm.reset();
  clearFormFieldErrors(resourceForm);
  byId('resource-form-status').textContent = '';
  const heading = byId('resource-editor-title');
  const focusHeading = mobileDevice && Boolean(resource);
  heading.textContent = resource ? 'Edit resource' : 'Add resource';
  heading.toggleAttribute('autofocus', focusHeading);
  const save = byId('save-resource');
  save.title = resource ? 'Save changes' : 'Save resource';
  save.setAttribute('aria-label', save.title);
  byId('delete-resource').hidden = !resource;
  const fields = resourceForm.elements;
  if (resource) {
    fields.title.value = resource.title;
    fields.description.value = resource.description ?? '';
    fields.notes.value = resource.notes ?? '';
    fields.url.value = resourceLink(resource) ?? '';
  }
  const teams = state.teams ?? [];
  const visibility = fields.visibility;
  visibility.replaceChildren(new Option('Everyone in GoWitness', 'app-wide'));
  if (teams.length) {
    visibility.add(new Option('Selected teams', 'teams'));
    visibility.add(new Option('All my teams', 'all-teams'));
  }
  if ([...visibility.options].some((option) => option.value === resource?.visibility)) visibility.value = resource.visibility;
  const defaultTeam = teams.find((team) => team.primary) ?? teams[0];
  byId('resource-team-choices').replaceChildren(...teams.map((team) => {
    const label = element('label', '');
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.name = 'resourceTeam';
    box.value = team.id;
    box.checked = resource ? Boolean(resource.teamIds?.includes(team.id)) : team === defaultTeam;
    label.append(box, document.createTextNode(team.name));
    return label;
  }));
  updateResourceFields();
  renderResourceAttachments();
  resourceEditor.showModal();
  if (focusHeading) heading.focus();
  else if (focusDescription) {
    fields.description.focus();
    const end = fields.description.value.length;
    fields.description.setSelectionRange(end, end);
  }
}

byId('add-resource').addEventListener('click', () => openResourceEditor());
const resourceDeleteConfirmation = byId('resource-delete-confirmation');
const resourceDeleteButton = byId('confirm-delete-resource');
function resourceDeleteConfirmed() {
  return resourceDeleteConfirmation.value.trim().toLowerCase() === 'delete';
}
resourceDeleteConfirmation.addEventListener('input', () => {
  resourceDeleteButton.disabled = resourceSaving || !resourceDeleteConfirmed();
});

byId('delete-resource').addEventListener('click', () => {
  if (!previewIsAppOwner || resourceSaving || !editingResource) return;
  resourceDeleteConfirmation.value = '';
  resourceDeleteButton.disabled = true;
  byId('confirm-resource-deletion-name').textContent = editingResource.title;
  byId('resource-delete-status').textContent = '';
  resourceDeletion.showModal();
});
byId('confirm-delete-resource').addEventListener('click', async (event) => {
  if (!previewIsAppOwner || resourceSaving || !resourceDeletion.open || !editingResource || !resourceDeleteConfirmed()) return;
  const confirm = event.currentTarget;
  const resource = editingResource;
  resourceSaving = confirm.disabled = true;
  try {
    if (resource.sample) await resourceTransaction('put', { id: resource.id, deleted: true });
    else await resourceTransaction('delete', resource.id);
    resourceDeletion.close();
    resourceEditor.close();
    if (location.hash === '#resources') renderResources();
    showAccountToast('Resource deleted', 2000);
  } catch {
    byId('resource-delete-status').textContent = 'Could not delete the resource. Try again.';
  } finally {
    resourceSaving = false;
    confirm.disabled = !resourceDeleteConfirmed();
  }
});
resourceForm.addEventListener('change', updateResourceFields);
resourceForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!previewIsAppOwner || resourceSaving) return;
  const fields = resourceForm.elements;
  if (!validateFormFields(resourceForm, [fields.url, fields.resourceUploads, fields.visibility])) return;
  const previous = editingResource;
  const attachments = [...pendingResourceFiles];
  const url = resourceUrl(fields.url.value);
  const existingReference = url?.href === resourceLink(previous) && isReferencePdf(previous);
  const status = byId('resource-form-status');
  const record = {
    id: previous?.id ?? crypto.randomUUID(),
    title: fields.title.value.trim() || attachments[0]?.name || url?.hostname,
    description: fields.description.value.trim(),
    notes: fields.notes.value.trim(),
    uploadedBy: previous?.uploadedBy ?? accountDisplayName(state.profile ?? {}),
    username: previous?.username ?? previewUsername,
    createdAt: previous?.createdAt ?? new Date().toISOString(),
    sample: Boolean(previous?.sample),
    url: existingReference ? previous.url : url?.href,
    visibility: fields.visibility.value,
    teamIds: fields.visibility.value === 'app-wide' ? [] : chosenResourceTeams().map((team) => team.id),
  };
  resourceSaving = true;
  byId('save-resource').disabled = true;
  status.textContent = 'Saving resource…';
  try {
    record.attachments = [];
    for (const attachment of attachments) {
      const { file, name, prepare } = attachment;
      if (prepare && file.type.startsWith('image/')) {
        const photo = await (await fetch(await prepareImageUpload(file))).blob();
        record.attachments.push({ file: photo, name: name.replace(/\.[^.]+$/, '') + '.webp' });
      } else {
        record.attachments.push({ file, name });
      }
    }
    if (!resourceEditor.open) return;
    await resourceTransaction(previous ? 'put' : 'add', record);
    resourceEditor.close();
    if (location.hash === '#resources') renderResources();
    showAccountToast(previous ? 'Resource updated' : 'Resource added', 2000);
  } catch {
    status.textContent = 'Could not save the resource. Check your files and browser storage, then try again.';
  } finally {
    resourceSaving = false;
    byId('save-resource').disabled = false;
  }
});

function viewResourceDetails(resource, metadata) {
  if (!previewIsAppOwner) return;
  byId('resource-details-title').textContent = resource.title;
  byId('resource-details-meta').textContent = metadata;
  const description = element('dd', resource.description || '—');
  if (!mobileDevice) {
    const editDescription = element('button', resource.description || 'Add a description', 'inline-edit-action');
    editDescription.type = 'button';
    editDescription.setAttribute('aria-label', 'Edit description: ' + resource.title);
    editDescription.setAttribute('aria-haspopup', 'dialog');
    editDescription.addEventListener('click', () => {
      resourceDetails.close();
      openResourceEditor(resource, true);
    });
    description.replaceChildren(editDescription);
  }
  const details = [element('dt', 'Description'), description];
  if (resource.notes) details.push(element('dt', 'Notes'), element('dd', resource.notes));
  const files = resourceAttachments(resource);
  if (files.length) {
    const list = element('ul', '', 'resource-downloads');
    for (const attachment of files) {
      const item = element('li', '');
      const link = element('a', attachment.name);
      setResourceDownload(link, attachment, resourceDetailLinks);
      item.append(link);
      list.append(item);
    }
    const attachments = element('dd', '');
    attachments.append(list);
    details.push(element('dt', 'Attachments'), attachments);
  }
  byId('resource-details-content').replaceChildren(...details);
  resourceDetails.showModal();
}

function setResourceDownload(link, attachment, objectUrls) {
  link.href = URL.createObjectURL(new Blob([attachment.file], { type: 'application/octet-stream' }));
  link.download = attachment.name;
  objectUrls.push(link.href);
}

function canCopyResourceFile(attachment) {
  return Boolean(attachment && navigator.clipboard?.write
    && typeof ClipboardItem !== 'undefined' && ClipboardItem.supports?.(attachment.file.type));
}

async function getResourceShareFiles(resource) {
  const files = resourceAttachments(resource).map(({ file, name }) => new File([file], name, { type: file.type }));
  if (isReferencePdf(resource)) {
    const response = await fetch(resource.url);
    if (!response.ok) throw Error('Could not load the reference');
    files.unshift(new File([await response.blob()], resource.url.split('/').at(-1), { type: 'application/pdf' }));
  }
  return files;
}

async function copyResource(resource) {
  if (!previewIsAppOwner) return;
  const status = byId('resources-status');
  status.textContent = '';
  const url = resourceLink(resource);
  const files = resourceAttachments(resource);
  try {
    if (!url && files.length === 1 && canCopyResourceFile(files[0])) {
      const file = files[0].file;
      await navigator.clipboard.write([new ClipboardItem({ [file.type]: file })]);
      showAccountToast('Resource file copied', 2000);
    } else {
      await navigator.clipboard.writeText(url || files.map(({ name }) => name).join('\n'));
      showAccountToast(url ? 'Resource link copied' : files.length === 1 ? 'File name copied' : 'File names copied', 2000);
    }
  } catch {
    status.textContent = 'Could not copy this resource in this browser.';
  }
}

async function shareResource(resource) {
  if (!previewIsAppOwner) return;
  const status = byId('resources-status');
  status.textContent = '';
  const hasFiles = resourceAttachments(resource).length > 0 || isReferencePdf(resource);
  const unavailable = hasFiles ? 'File sharing is unavailable. Open or download the files to share them.'
    : 'Sharing is unavailable. Use Copy link instead.';
  if (typeof navigator.share !== 'function') {
    if (hasFiles) status.textContent = unavailable;
    else await copyResource(resource);
    return;
  }
  try {
    const payload = { title: resource.title };
    if (hasFiles) payload.files = await getResourceShareFiles(resource);
    if (!isReferencePdf(resource)) {
      const url = resourceLink(resource);
      if (url) payload.url = url;
    }
    if (navigator.canShare && !navigator.canShare(payload)) {
      status.textContent = unavailable;
      return;
    }
    await navigator.share(payload);
  } catch (error) {
    if (error?.name !== 'AbortError') status.textContent = unavailable;
  }
}

// A missing PDF can return the app shell with a successful HTTP status.
function enableResourcePdf(link, url) {
  const available = fetch(url, { method: 'HEAD', cache: 'no-cache' }).then((response) => {
    const type = response.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
    return response.ok && type === 'application/pdf';
  }).catch(() => false);

  async function reportUnavailable() {
    if (!await available) showAccountToast('File not found', 2000);
  }

  link.setAttribute('role', 'button');
  link.tabIndex = 0;
  link.addEventListener('click', reportUnavailable);
  function activate(event) {
    if (!['Enter', ' '].includes(event.key)) return;
    event.preventDefault();
    reportUnavailable();
  }
  link.addEventListener('keydown', activate);

  available.then((found) => {
    if (!found) return;
    link.href = url;
    link.removeAttribute('role');
    link.removeAttribute('tabindex');
    link.removeEventListener('click', reportUnavailable);
    link.removeEventListener('keydown', activate);
  });
}

function resourceCard(resource) {
  const item = element('article', '', 'resource-card');
  const teams = (state.teams ?? []).filter((team) => resource.teamIds?.includes(team.id)).map((team) => team.name);
  const audience = resource.sample ? 'Sample resource' : resource.visibility === 'app-wide' ? 'Everyone in GoWitness' : teams.join(', ');
  const metadata = ['Uploaded by ' + resource.uploadedBy, audience].filter(Boolean).join(' · ');
  const heading = element('div', '', 'resource-card-heading');
  const actions = element('div', '', 'resource-card-actions');
  const url = resourceLink(resource);
  const files = resourceAttachments(resource);
  if (url || files.length === 1) {
    const link = element('a', '', 'icon-button action-icon');
    const actionLabel = url ? (isReferencePdf(resource) ? 'Open PDF' : 'Open link') : 'Download file';
    link.title = actionLabel;
    link.setAttribute('aria-label', actionLabel + ': ' + resource.title);
    link.append(actionIcon(url ? 'external-link-icon' : 'download-icon'));
    if (url) {
      if (isReferencePdf(resource)) enableResourcePdf(link, url);
      else link.href = url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
    } else setResourceDownload(link, files[0], resourceLinks);
    actions.append(link);
  } else if (files.length > 1) {
    const openFiles = actionIconButton('View attachments: ' + resource.title, 'download-icon', () => viewResourceDetails(resource, metadata));
    openFiles.setAttribute('aria-haspopup', 'dialog');
    actions.append(openFiles);
  }
  if (url || files.length) {
    const copyLabel = url ? 'Copy link' : files.length === 1 && canCopyResourceFile(files[0]) ? 'Copy file' : files.length === 1 ? 'Copy file name' : 'Copy file names';
    actions.append(
      actionIconButton(copyLabel + ': ' + resource.title, 'copy-icon', () => copyResource(resource)),
      actionIconButton('Share resource: ' + resource.title, 'share-icon', () => shareResource(resource)),
    );
  }
  const title = element('h2', '');
  const editTitle = element('button', resource.title, 'inline-edit-action');
  editTitle.type = 'button';
  editTitle.setAttribute('aria-label', 'Edit resource: ' + resource.title);
  editTitle.setAttribute('aria-haspopup', 'dialog');
  editTitle.addEventListener('click', () => openResourceEditor(resource));
  title.append(editTitle);
  heading.append(title, actions);
  item.append(heading);
  const description = element('button', resource.description || 'View details', 'inline-edit-action resource-description');
  description.type = 'button';
  description.setAttribute('aria-label', 'View details: ' + resource.title);
  description.setAttribute('aria-haspopup', 'dialog');
  description.addEventListener('click', () => viewResourceDetails(resource, metadata));
  item.append(description);
  if (resource.notes) {
    item.append(element('p', resource.notes, 'resource-notes'));
  }
  if (audience && !resource.sample) item.append(element('p', audience, 'resource-meta'));
  return item;
}

async function renderResources() {
  if (!previewIsAppOwner) return;
  const id = ++resourceRenderId;
  const list = byId('resource-list');
  const status = byId('resources-status');
  let records = [];
  status.textContent = '';
  try {
    records = await resourceTransaction();
  } catch {
    if (id === resourceRenderId) status.textContent = 'Saved resources are unavailable in this browser.';
  }
  if (id !== resourceRenderId || location.hash !== '#resources') return;
  clearResourceLinks();
  const teamIds = new Set((state.teams ?? []).map((team) => team.id));
  const accessible = records.filter((resource) => !resource.deleted
    && (resource.visibility === 'app-wide' || resource.teamIds.some((id) => teamIds.has(id))));
  accessible.sort((first, second) => second.createdAt.localeCompare(first.createdAt));
  const overrides = new Set(records.map((resource) => resource.id));
  const samples = sampleResources.filter((resource) => !overrides.has(resource.id));
  list.replaceChildren(...[...accessible, ...samples].map(resourceCard));
}

applyAppearance();
renderUpdateHistory();
// Team Photos uses browser storage in the preview. Each record owns its image
// and metadata so a failed insert or removal cannot leave an orphan photo.
const teamPhotoTeam = byId('team-photo-team');
const teamPhotoUploader = byId('team-photo-uploader');
const teamPhotoSearch = byId('team-photo-search');
let teamPhotoDates = [];
const teamPhotoStatus = byId('team-photo-status');
const teamPhotoUpload = byId('team-photo-upload');
const teamPhotoForm = byId('team-photo-form');
const teamPhotoViewer = byId('team-photo-viewer');
const teamPhotoStrip = byId('team-photo-strip');
const teamPhotoRemoval = byId('team-photo-removal');
const sampleTeamPhotos = [
  ['472155628_10170403605870430_6780642950285398556_n.jpg', 'Out at Market Square', 'Alex'],
  ['472202963_10170462759410430_1182468402409916949_n.jpg', 'Team outreach', 'Jordan'],
  ['472326348_10170457704825430_4592633812576428749_n.jpg', 'Conversations at the park', 'Alex'],
  ['498310109_10171648181510430_3724203805135543269_n.jpg', 'Afternoon outreach', 'Taylor'],
].map(([file, caption, uploader], index) => ({
  id: 'sample-team-photo-' + index,
  src: '/example-photos/' + file,
  caption,
  teamId: defaultGoWitnessTeam.id,
  uploaderId: sampleAccountIds.get(uploader),
  uploadedAt: localDateTime(shiftDays(new Date(), -index * 2)),
  sample: true,
}));
let teamPhotoDatabase;
let storedTeamPhotos = [];
let matchingTeamPhotos = [];
let viewedTeamPhotoIndex = 0;
let teamPhotoUploadSession = 0;
let teamPhotoRequest;
let pendingTeamPhoto;

async function teamPhotoTransaction(action, value) {
  teamPhotoDatabase ??= new Promise((resolve, reject) => {
    const request = indexedDB.open('gowitness-team-photos', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('photos', { keyPath: 'id' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  }).catch((error) => {
    teamPhotoDatabase = undefined;
    throw error;
  });
  const database = await teamPhotoDatabase;
  return new Promise((resolve, reject) => {
    const read = action === 'getAll';
    const transaction = database.transaction('photos', read ? 'readonly' : 'readwrite');
    const store = transaction.objectStore('photos');
    const request = read ? store.getAll() : store[action](value);
    transaction.oncomplete = () => resolve(request.result);
    transaction.onabort = () => reject(transaction.error ?? request.error);
  });
}

function teamPhotoDate(photo) {
  return photo.photoDate || photo.uploadedAt.slice(0, 10);
}

function teamPhotoUploaderName(photo) {
  return (hostedTrackingHistory ? photo.uploaderName : chatAccountProfile(photo.uploaderId)?.displayName ?? photo.uploaderName) ?? 'Unknown uploader';
}

function canRemoveTeamPhoto(photo) {
  if (hostedTrackingHistory) return Boolean(hostedChatAccountId && photo.canRemove);
  const team = accountTeamMemberships().find(({ id }) => id === photo.teamId);
  return Boolean(team && !photo.sample && (photo.uploaderId === state.accountId || team.owner || team.admin || team.ownerId === state.accountId));
}

function teamPhotoThumbnail(photo, label) {
  const button = element('button', '', 'team-photo-tile');
  button.type = 'button';
  button.setAttribute('aria-label', label);
  const image = element('img', '');
  image.src = photo.src;
  image.alt = '';
  image.loading = 'lazy';
  button.append(image);
  return button;
}

function galleryTeamChoices() {
  if (!hostedTrackingHistory) return accountTeamMemberships();
  const teams = new Map(accountTeamMemberships().filter(({ id }) => id !== defaultGoWitnessTeam.id)
    .map(({ id, name }) => [id, { id, name }]));
  for (const photo of storedTeamPhotos) teams.set(photo.teamId, { id: photo.teamId, name: photo.teamName });
  return [...teams.values()].sort((first, second) => first.name.localeCompare(second.name));
}

function setGalleryTeamFilter(selected) {
  const teams = galleryTeamChoices();
  teamPhotoTeam.replaceChildren(new Option('All my teams', ''), ...teams.map(({ id, name }) => new Option(name, id)));
  teamPhotoTeam.value = teams.some(({ id }) => id === selected) ? selected : '';
}

function renderTeamPhotos() {
  const records = hostedTrackingHistory ? storedTeamPhotos : [...storedTeamPhotos, ...sampleTeamPhotos];
  const teamIds = new Set(galleryTeamChoices().map(({ id }) => id));
  const scoped = records.filter((photo) =>
    teamIds.has(photo.teamId) && (!teamPhotoTeam.value || photo.teamId === teamPhotoTeam.value));
  const currentUploader = teamPhotoUploader.value;
  const uploaders = new Map(scoped.map((photo) => [photo.uploaderId, teamPhotoUploaderName(photo)]));
  teamPhotoUploader.replaceChildren(new Option('All uploaders', ''), ...[...uploaders]
    .sort(([, first], [, second]) => first.localeCompare(second))
    .map(([id, name]) => new Option(name, id)));
  teamPhotoUploader.value = uploaders.has(currentUploader) ? currentUploader : '';
  const query = teamPhotoSearch.value.trim().toLocaleLowerCase();
  const [from, through = from] = teamPhotoDates;
  const currentPhotoId = matchingTeamPhotos[viewedTeamPhotoIndex]?.id;
  matchingTeamPhotos = scoped.filter((photo) => {
    const date = teamPhotoDate(photo);
    return (!from || date >= from) && (!through || date <= through)
      && (!teamPhotoUploader.value || photo.uploaderId === teamPhotoUploader.value)
      && (photo.caption ?? '').toLocaleLowerCase().includes(query);
  }).sort((first, second) => teamPhotoDate(second).localeCompare(teamPhotoDate(first))
    || second.uploadedAt.localeCompare(first.uploadedAt));
  const count = matchingTeamPhotos.length;
  teamPhotoStatus.textContent = hostedTrackingHistory && !hostedTrackingClient?.signedIn()
    ? 'Sign in from Account to view team photos.' : count ? '' : 'No photos match these filters.';
  byId('add-team-photo').disabled = hostedTrackingHistory && !hostedAccountProfile?.team;
  teamPhotoViewer.hidden = !count;
  if (!count) byId('team-photo-image').removeAttribute('src');
  teamPhotoStrip.replaceChildren(...matchingTeamPhotos.map((photo, position) => {
    const button = teamPhotoThumbnail(photo, 'View photo ' + (position + 1));
    button.addEventListener('click', () => showTeamPhoto(position));
    return button;
  }));
  const currentIndex = matchingTeamPhotos.findIndex(({ id }) => id === currentPhotoId);
  showTeamPhoto(Math.max(0, currentIndex));
}

async function refreshHostedTeamPhotos(selected = teamPhotoTeam.value) {
  if (!hostedTrackingClient?.signedIn()) return;
  teamPhotoRequest?.abort();
  const request = new AbortController();
  teamPhotoRequest = request;
  teamPhotoStatus.textContent = 'Loading team photos…';
  try {
    const photos = await hostedTrackingClient.loadTeamPhotos(AbortSignal.any([request.signal, AbortSignal.timeout(15_000)]));
    if (teamPhotoRequest !== request || request.signal.aborted) return;
    storedTeamPhotos = photos;
    setGalleryTeamFilter(selected);
    renderTeamPhotos();
  } catch {
    if (teamPhotoRequest === request && !request.signal.aborted) {
      teamPhotoStatus.textContent = 'Saved team photos could not be loaded.';
    }
  }
}

async function openTeamPhotos() {
  const selected = statsTeam.value || (hostedTrackingHistory ? '' : defaultGoWitnessTeam.id);
  setGalleryTeamFilter(selected);
  renderTeamPhotos();
  if (hostedTrackingHistory) {
    await refreshHostedTeamPhotos(selected);
    return;
  }
  try {
    storedTeamPhotos = await teamPhotoTransaction('getAll');
    renderTeamPhotos();
  } catch {
    teamPhotoStatus.textContent = 'Saved team photos could not be loaded.';
  }
}

byId('team-photo-date-range').addEventListener('click', () => {
  const [startDate = '', endDate = ''] = teamPhotoDates;
  openDateTimePicker(localDateTime(), (start, end, presetLabel) => {
    teamPhotoDates = start ? (end ? [start, end] : [start]) : [];
    const first = new Date(start + 'T12:00');
    byId('team-photo-date-value').textContent = presetLabel || (!start ? 'All dates'
      : end ? dateFormatter.formatRange(first, new Date(end + 'T12:00')) : dateFormatter.format(first));
    renderTeamPhotos();
  }, { dateOnly: true, startDate, endDate });
});
for (const field of [teamPhotoTeam, teamPhotoUploader, teamPhotoSearch]) {
  field.addEventListener('input', renderTeamPhotos);
}

function showTeamPhoto(requestedIndex) {
  const count = matchingTeamPhotos.length;
  if (!count) return;
  const index = (requestedIndex + count) % count;
  const photo = matchingTeamPhotos[index];
  viewedTeamPhotoIndex = index;
  const image = byId('team-photo-image');
  image.src = photo.src;
  image.alt = photo.caption || 'Team photo by ' + teamPhotoUploaderName(photo);
  byId('team-photo-caption').textContent = photo.caption ?? '';
  const team = galleryTeamChoices().find(({ id }) => id === photo.teamId);
  byId('team-photo-meta').textContent = [
    team?.name,
    dateFormatter.format(new Date(teamPhotoDate(photo) + 'T12:00')),
    teamPhotoUploaderName(photo),
    photo.sample ? 'Sample photo' : '',
  ].filter(Boolean).join(' · ');
  const previous = byId('previous-team-photo');
  const next = byId('next-team-photo');
  byId('team-photo-position').textContent = (index + 1) + ' of ' + count;
  previous.hidden = next.hidden = count < 2;
  byId('remove-team-photo').hidden = !canRemoveTeamPhoto(photo);
  for (const [position, button] of [...teamPhotoStrip.children].entries()) {
    if (position === index) button.setAttribute('aria-current', 'true');
    else button.removeAttribute('aria-current');
  }
  const bounds = teamPhotoStrip.children[index]?.getBoundingClientRect();
  const viewport = teamPhotoStrip.getBoundingClientRect();
  if (bounds?.width && bounds.left < viewport.left) teamPhotoStrip.scrollLeft += bounds.left - viewport.left - 4;
  if (bounds?.width && bounds.right > viewport.right) teamPhotoStrip.scrollLeft += bounds.right - viewport.right + 4;
}

byId('previous-team-photo').addEventListener('click', () => showTeamPhoto(viewedTeamPhotoIndex - 1));
byId('next-team-photo').addEventListener('click', () => showTeamPhoto(viewedTeamPhotoIndex + 1));
teamPhotoViewer.addEventListener('keydown', (event) => {
  if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
  event.preventDefault();
  showTeamPhoto(viewedTeamPhotoIndex + (event.key === 'ArrowLeft' ? -1 : 1));
});

byId('add-team-photo').addEventListener('click', () => {
  if (hostedTrackingHistory && !hostedAccountProfile?.team) return;
  pendingTeamPhoto = undefined;
  teamPhotoForm.reset();
  clearFormFieldErrors(teamPhotoForm);
  const team = teamPhotoForm.elements.team;
  const uploadTeams = hostedTrackingHistory ? [hostedAccountProfile.team] : accountTeamMemberships();
  team.replaceChildren(...uploadTeams.map(({ id, name }) => new Option(name, id)));
  team.value = hostedTrackingHistory ? uploadTeams[0].id : teamPhotoTeam.value || defaultGoWitnessTeam.id;
  byId('team-photo-upload-status').textContent = '';
  teamPhotoForm.querySelector('[type="submit"]').disabled = false;
  teamPhotoUpload.showModal();
});
byId('cancel-team-photo-upload').addEventListener('click', () => teamPhotoUpload.close());
teamPhotoUpload.addEventListener('close', () => { teamPhotoUploadSession += 1; });
teamPhotoForm.elements.caption.addEventListener('input', () => {
  if (teamPhotoForm.elements.caption.hasAttribute('aria-invalid')) {
    setFormFieldError(teamPhotoForm.elements.caption, enteredTextError(teamPhotoForm.elements.caption));
  }
});
teamPhotoForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const { photo, team, photoDate, caption } = teamPhotoForm.elements;
  if (!validateFormFields(teamPhotoForm)) return;
  const selectedTeam = team.value;
  const record = {
    id: crypto.randomUUID(),
    teamId: selectedTeam,
    uploaderId: state.accountId,
    uploaderName: accountDisplayName(state.profile ?? {}),
    photoDate: photoDate.value || (hostedTrackingHistory ? localDateTime().slice(0, 10) : ''),
    uploadedAt: localDateTime(),
    caption: cleanEnteredText(caption).trim(),
  };
  const submit = teamPhotoForm.querySelector('[type="submit"]');
  if (submit.disabled) return;
  const session = ++teamPhotoUploadSession;
  const status = byId('team-photo-upload-status');
  submit.disabled = true;
  status.textContent = '';
  try {
    record.src = await prepareImageUpload(photo.files[0]);
  } catch (error) {
    if (session === teamPhotoUploadSession) {
      status.textContent = photoUploadError(error);
      submit.disabled = false;
    }
    return;
  }
  if (!teamPhotoUpload.open || session !== teamPhotoUploadSession) return;
  if (!accountTeamMemberships().some(({ id }) => id === selectedTeam)) {
    status.textContent = 'Choose a team you belong to.';
    submit.disabled = false;
    return;
  }
  try {
    if (hostedTrackingHistory) {
      const previous = pendingTeamPhoto;
      if (previous && previous.teamId === record.teamId && previous.photoDate === record.photoDate
        && previous.caption === record.caption && previous.src === record.src) record.id = previous.id;
      pendingTeamPhoto = record;
      await hostedTrackingClient.saveTeamPhoto(record);
      await refreshHostedTeamPhotos();
    } else {
      await teamPhotoTransaction('put', record);
      storedTeamPhotos = [record, ...storedTeamPhotos.filter(({ id }) => id !== record.id)];
      renderTeamPhotos();
    }
    if (session === teamPhotoUploadSession) teamPhotoUpload.close();
    showAccountToast('Photo added', 2000);
  } catch {
    if (session === teamPhotoUploadSession) status.textContent = 'The photo could not be saved. Try again.';
  } finally {
    if (session === teamPhotoUploadSession) submit.disabled = false;
  }
});

byId('remove-team-photo').addEventListener('click', () => {
  const photo = matchingTeamPhotos[viewedTeamPhotoIndex];
  if (!photo || !canRemoveTeamPhoto(photo)) return;
  byId('team-photo-removal-status').textContent = '';
  teamPhotoRemoval.showModal();
});
byId('cancel-team-photo-removal').addEventListener('click', () => teamPhotoRemoval.close());
byId('confirm-team-photo-removal').addEventListener('click', async (event) => {
  const photo = matchingTeamPhotos[viewedTeamPhotoIndex];
  if (!photo || !canRemoveTeamPhoto(photo)) return;
  const button = event.currentTarget;
  button.disabled = true;
  try {
    if (hostedTrackingHistory) await hostedTrackingClient.removeTeamPhoto(photo.id);
    else await teamPhotoTransaction('delete', photo.id);
    storedTeamPhotos = storedTeamPhotos.filter(({ id }) => id !== photo.id);
    teamPhotoRemoval.close();
    renderTeamPhotos();
    byId('add-team-photo').focus({ preventScroll: true });
    showAccountToast('Photo removed', 2000);
  } catch {
    byId('team-photo-removal-status').textContent = 'The photo could not be removed. Try again.';
  } finally {
    button.disabled = false;
  }
});

route(false);
if (hostedTrackingHistory) void initializeHostedTrackingHistory();
if (showTrackingAppPreview) {
  const status = byId('tracking-app-preview-status');
  status.hidden = false;
  status.textContent = 'Loading fictional Tracking-App chats…';
  Promise.all([import('./tracking-app-chats.mjs'), import('./tracking-app-fixture.mjs')])
    .then(([{ mapTrackingAppChats }, { chats, users }]) => {
      trackingAppPreviewChats = mapTrackingAppChats(chats, users, defaultGoWitnessTeam.id);
      status.textContent = 'Tracking-App preview · Fictional chats';
      if (!byId('stats-chat-directory').hidden) renderStatsChatResults();
    })
    .catch(() => {
      status.textContent = 'The Tracking-App preview could not be loaded.';
    });
}
void retryChatSync();
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./offline.js').catch(() => {
    console.warn('The GoWitness offline preview could not be cached.');
  });
}
if (!location.hash) openPicker();

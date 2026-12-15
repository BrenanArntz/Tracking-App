// Spoken chat fields from the December 13 backup.
import { containsBlockedText } from "./text-validation.mjs";

function localDateTime(date = new Date()) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

function shiftDays(date, days) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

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

const numberedProgressPattern = new RegExp('\\b(?:'
  + String.raw`((?:(?:set|change|update)\s+(?:the\s+)?)?progress)\b[\s,:-]*`
  + String.raw`(?:(?:level|option|step)\s+)?(?:(?:is|was|to|at)\s+)?(?:(?:at|a)\s+)?(?:number\s*)?#?\s*|`
  + '((?:(?:he|she|they|it|who)\\s+(?:is|was|are|were)\\s+(?:a\\s+)?|(?:got|made it)\\s+to\\s+))?number\\s*#?\\s*)'
  + '([0-8]|' + voiceNumbers.slice(0, 9).join('|') + ')\\b(?![.:/\\-]\\d)', 'gi');

function readNumberedVoiceProgress(transcript) {
  let outcome;
  const text = transcript.replace(numberedProgressPattern, (phrase, label, subject, number, index) => {
    const before = transcript.slice(0, index);
    const after = transcript.slice(index + phrase.length);
    if (/\b(?:not|never|wasn['’]t|isn['’]t)(?:\s+a)?\s*$/i.test(before)) return phrase;
    if (/^\s+(?:minutes?|hours?|days?|people|persons?)\b/i.test(after)) return phrase;
    if (!label && !subject && /\b(?:address|apartment|booth|bus|exit|gate|house|phone|question|room|route|seat|table|unit)\s*$/i.test(before)) return phrase;
    outcome = spokenNumber(number);
    return ', ';
  });
  return { text, outcome };
}

function voiceText(value, field = '') {
  const punctuation = { notes: /[^\p{L}\p{M}\p{N} .·\n-]/gu, person: /[^\p{L}\p{M}\p{N} .·’'-]/gu, location: /[^\p{L}\p{M}\p{N} .·-]/gu };
  const cleaned = value?.replace(punctuation[field] ?? /[^\p{L}\p{M}\p{N} .·]/gu, '')
    .replace(/\.(?=\S)/g, '. ').trim();
  return cleaned && !containsBlockedText(cleaned) && !containsBlockedText(cleaned.replace(/[’'-]/g, '')) ? cleaned : '';
}

function voiceDuration(text, durationOptions) {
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
  return voiceDurationOption(minutes, durationOptions);
}

function voiceDurationOption(minutes, durationOptions) {
  if (!Number.isFinite(minutes) || minutes < 1 || minutes > 1440) return undefined;
  // The same definitions drive the button, estimates, and voice selection.
  const openEnded = durationOptions.find(([, , lowerBound, options]) => options?.openEnded && minutes > lowerBound);
  if (openEnded) return openEnded[0];
  return durationOptions.filter(([, , , options]) => !options?.openEnded).reduce((closest, option) =>
    Math.abs(option[2] - minutes) <= Math.abs(closest[2] - minutes) ? option : closest
  )[0];
}

export function normalizeGeminiVoiceMemo(fields, durationOptions, transcript = '', reference = localDateTime()) {
  if (!fields || typeof fields !== 'object' || Array.isArray(fields)) return null;

  const text = (value, field) => typeof value === 'string' ? voiceText(value, field) : '';
  const date = typeof fields.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(fields.date)
    && new Date(fields.date + 'T00:00Z').toJSON()?.slice(0, 10) === fields.date ? fields.date : '';
  const clock = typeof fields.time === 'string' && /^([01]\d|2[0-3]):([0-5]\d)$/.exec(fields.time);
  const time = clock ? clock[1] + ':' + String(Math.floor(Number(clock[2]) / 15) * 15).padStart(2, '0') : '';
  const count = value => Number.isInteger(value) && value >= 0 && value <= 100 ? value : undefined;
  let hearers = count(fields.hearers);
  let professions = count(fields.professions);
  if (hearers !== undefined && professions !== undefined && hearers < professions) hearers = professions = undefined;
  const durationMinutes = fields.durationMinutes >= 1 && fields.durationMinutes <= 1440 ? fields.durationMinutes : undefined;
  const modelOutcome = Number.isInteger(fields.outcome) && fields.outcome >= 0 && fields.outcome <= 8 ? fields.outcome : undefined;

  // Recover only fields explicitly announced by the speaker. Leave free-form
  // interpretation to the model and retain valid model values.
  const labeled = separateSpokenFieldLabels(transcript);
  const labels = new Set([...labeled.matchAll(new RegExp('\\b(' + spokenFieldLabels + '):', 'gi'))]
    .map(match => match[1].toLowerCase()));
  const has = (...keys) => keys.some(key => labels.has(key));
  const local = labels.size ? extractVoiceMemo(transcript, reference, durationOptions) : {};
  const [spokenDate, spokenTime] = (local.occurredAt || '').split('T');
  const day = date || (has('date', 'when') && spokenDate) || '';
  const clockTime = time || (has('time', 'when') && spokenTime) || '';
  const witnesses = Array.isArray(fields.witnessNames) ? fields.witnessNames.slice(0, 20).map(name => text(name, 'person')).filter(Boolean) : [];
  let notes = Array.isArray(fields.notes) ? fields.notes.slice(0, 15).map(note => text(note, 'notes')).filter(Boolean) : [];
  if (labels.size) {
    // Strip only label/value pairs actually present in the transcript, keeping
    // any separate observations the model returned in the same note.
    const segments = labeled.split(new RegExp('\\b(' + spokenFieldLabels + '):\\s*', 'gi'));
    for (let i = 1; i < segments.length; i += 2) {
      const key = segments[i].toLowerCase();
      if (/^notes?$/.test(key)) continue;
      const value = text(segments[i+1].split(/[.!?;]/)[0], 'notes');
      if (!value) continue;
      const alias = key === 'duration' ? '(?:duration|(?:chat|conversation) (?:length|duration))'
        : /^witness/.test(key) ? '(?:additional )?witness(?:es|ers?)?' : key;
      const pattern = new RegExp('\\b' + alias + '\\s+(?:(?:is|was|were)\\s+)?'
        + value.replace(/[.-]/g, '\\$&').replace(/\s+/g, '\\s+') + '(?=[\\s.]|$)[.\\s]*', 'iu');
      notes = notes.map(note => note.replace(pattern, '').trim()).filter(Boolean);
    }
    if (has('notes','note')) {
      notes = notes.map(note => note.replace(/^notes?\b[.\s]*/i, '')).filter(Boolean);
      if (!notes.length) notes = local.notes;
    }
  }

  return {
    person: text(fields.person, 'person') || (has('name','names') ? local.person : ''),
    location: text(fields.location, 'location') || (has('location') ? local.location : ''),
    church: text(fields.church) || (has('church') ? local.church : ''),
    duration: voiceDurationOption(durationMinutes, durationOptions) ?? (has('duration') ? local.duration : undefined),
    occurredAt: day || clockTime ? day + 'T' + clockTime : undefined,
    outcome: readNumberedVoiceProgress(transcript).outcome ?? modelOutcome ?? (has('progress') ? local.outcome : undefined),
    hearers,
    professions,
    witnessNames: witnesses.length || !has('witnesser','witnessers') ? witnesses : local.witnessNames,
    notes
  };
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
      if (!clock && Number.isFinite(date.getTime())) return localDateTime(date).slice(0, 10) + 'T';
      if (clock) date.setHours(clock.hour, clock.minute, 0, 0);
    }
    date.setMinutes(Math.floor(date.getMinutes() / 15) * 15);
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
      recognizedDate = true;
    } else {
      const parsed = new Date(spokenDate + 'T12:00');
      recognizedDate = Number.isFinite(parsed.getTime()) && localDateTime(parsed).startsWith(spokenDate);
      if (recognizedDate) date = spokenDate;
    }
  }
  if (!recognizedDate && !clock) return undefined;

  // An unspoken component must leave the corresponding form field alone.
  const time = clock ? [clock.hour, Math.floor(clock.minute / 15) * 15]
    .map(value => String(value).padStart(2, '0')).join(':') : '';
  return (recognizedDate ? date : '') + 'T' + time;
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

// Recognize the recorder prompts even when speech recognition omits pauses.
function separateSpokenFieldLabels(text) {
  text = text.replace(/\b(?:chat|conversation)\s+(?:length|duration)\b/gi, 'duration')
    .replace(/\b(?:additional\s+)?witness(?:es)?\b(?!\s+(?:to|with|for|at|of)\b)/gi, 'witnessers');
  let previous = '';
  const introduced = new RegExp('\\b(?:and|also)\\s+(' + spokenFieldLabels + ')\\s+(?:is|was)\\s+', 'gi');
  const labeled = new RegExp('(^|[,.;!?]\\s*|(?<=\\s))(?<label>' + spokenFieldLabels
    + ')\\b(?<separator>\\s*[:,?]\\s*|\\s+(?:(?:is|was)\\s+)?)(?=\\S)', 'gi');
  return text.replace(introduced, '. $1: ').replace(labeled, (match, leading, label, separator, offset, source) => {
    const boundary = offset === 0 || /[,.;!?]/.test(leading);
    const explicit = /[:,?]/.test(separator);
    const following = source.slice(offset + match.length);
    const churchCue = /^church$/i.test(label) && ((/^\p{Lu}/u.test(following) && !new RegExp('^(?:' + spokenFieldLabels + ')\\b', 'i').test(following))
      || /^(?:is|was)\b/i.test(separator));
    const correction = /\b(?:actually|correction|i mean)\s*[:,]?\s*$/i.test(source.slice(0, offset));
    const clockCue = /^(?:time|when)$/i.test(label) &&
      /^(?:\d|today\b|yesterday\b|just now\b|this (?:morning|afternoon|evening)\b)/i.test(source.slice(offset + match.length));
    const key = label.toLowerCase();
    const before = source.slice(0, offset);
    const prompt = /^(?:names?|notes?|witnessers?|church|date)$/.test(key);
    const prose = /\b(?:a|an|the|his|her|their|my|our|your|this|that|at|to|in|about|from|attend|attends|take|taking|took|read|shared)\s*$/i.test(before);
    const nextLabel = new RegExp('^(?:' + spokenFieldLabels + ')\\b', 'i').test(following);
    if (!explicit && !boundary && !correction) {
      if (prose && !clockCue) return match;
      if (key === 'church' && (nextLabel || previous === 'church' || /^(?:and|but|was|is|on|with|every|today|this|again|regularly)\b/i.test(following))) return match;
      if (!clockCue && !churchCue && !(prompt && previous) && !/^(?:location|duration|progress|witnessers?)$/.test(key)) return match;
    }
    previous = key;
    return (boundary ? leading : ', ') + label + ': ';
  });
}

export function extractVoiceMemo(text, timestamp, durationOptions, now = new Date(timestamp)) {
  const numberedProgress = readNumberedVoiceProgress(text.replace(voiceHesitations, ' '));
  text = separateSpokenFieldLabels(numberedProgress.text.replace(/[ \t]+/g, ' ')
    .replace(/\bname\s+(?:slash\s+s|s in brackets)\b/gi, 'names')
    .replace(/\b(?:[Mm]r|[Mm]rs|[Mm]s|[Mm]iss|[Dd]r)\.?\s+(?=\p{Lu})/gu, '')
    .replace(/\b(St|Mt)\.\s+(?=\p{Lu})/gu, '$1 '));
  // Keep explicit notes out of metadata inference (e.g. “goes to church”).
  const noteText = text;
  text = text.replace(new RegExp('\\bnotes?:[\\s\\S]*?(?=,\\s*(?:' + spokenFieldLabels + '):|[.!?;]\\s*(?:' + spokenFieldLabels + '):|$)', 'gi'), ', ');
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
  let outcome = numberedProgress.outcome ?? progressMatches.at(-1)?.value;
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
  if (numberedProgress.outcome === undefined && outcome === 7 && professions === '0') outcome = 6;
  if (hearers && professions && Number(hearers) < Number(professions)) hearers = professions = '';

  const witnessNames = [...text.matchAll(/\b(?:witnessers?:|i was with|we were with|witness(?:ed|ing) with|my witnessers? (?:was|were)|alongside)\s+([^,.!?;]+?)(?=[,.!?;]|\s+(?:who|at|in|when|while|we)\b|$)/gi)]
    .flatMap((match) => match[1].split(/\s+and\s+/i));
  const durationClauses = withoutRelativeTime.split(/(?<!\d)[.!?;]+|[.!?;]+(?!\d)|,\s*/)
    .map((clause) => clause.split(/\bnotes?:/i)[0])
    .filter((clause) => !/\b(?:drives?|reads?|works?|walks?|travels?|commutes?|runs?|prays?|wait(?:ed|s)?|usually)\s+(?:for\s+)?(?:\w+[ -]){0,4}(?:hours?|minutes?)\b/i.test(clause));
  const lengthStatements = durationClauses.filter((clause) => /\bduration:|\b(?:chat|conversation) (?:lasted|was|took)\b|\b(?:talked|spoke|chatted)(?:\s+(?:with|to)\s+[^,.!?;]{1,60})?\s+for\b/i.test(clause));
  const duration = voiceDuration((lengthStatements.length ? lengthStatements : durationClauses).join('. '), durationOptions);
  const occurredAt = voiceTimestamp(text, timestamp, relativeTime, now);
  const person = voiceConversationNames(text, witnessNames, location, church);
  const notes = voiceMemoNotes(noteText, { person, location, church, witnessNames }, progressMatches);
  return { person, location: voiceText(location, 'location'), church: voiceText(church), duration,
    occurredAt, outcome, hearers, professions, witnessNames, notes };
}


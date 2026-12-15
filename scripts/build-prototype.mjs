import { copyFile, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';

const source = new URL('../', import.meta.url);
const output = new URL('dist/', source);
const sourceIndex = new URL('index.html', source);
const args = process.argv.slice(2);
const stampSource = args.length === 1 && args[0] === '--stamp-source';
if (args.length && !stampSource) {
  throw new Error('Usage: node scripts/build-prototype.mjs [--stamp-source]');
}

const releaseTime = new Date();
const instant = releaseTime.toISOString();
const date = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'America/Detroit',
}).formatToParts(releaseTime).map(({ type, value }) => {
  if (type === 'dayPeriod') return value.toLowerCase().split('').join('.') + '.';
  return value;
}).join('').trim();

const original = await readFile(sourceIndex, 'utf8');
const marker = /(<time id="home-release-time" datetime=")[^"]*(">)[^<]*(<\/time>)/g;
if (Array.from(original.matchAll(marker)).length !== 1) {
  throw new Error('Expected exactly one Home release timestamp in index.html.');
}
const stamped = original.replace(marker, (_, opening, labelStart, closing) =>
  opening + instant + labelStart + date + closing);

if (stampSource) {
  await writeFile(sourceIndex, stamped);
  process.stdout.write(`Stamped index.html for the staging release (${instant}).\n`);
} else {
  // Only publish browser assets. The source tree also contains database and development files.
  const appFiles = [
    'app.js', 'weekly-goals.js', 'config.js', 'form-fields.js', 'manifest.json', 'release-history.js', 'release-notes.js',
    'signup.html', 'signup.js', 'style.css', 'supabase.js', 'sw.js',
    'text-validation.mjs', 'voice-memo-fields.mjs', 'voice-transcription-worker.js',
    'voice-transcription.js', 'chat-locality.mjs', 'cities500.json',
  ];
  const icons = ['favicon-32.png', 'gowitness-mark.svg', 'gowitness-wordmark.png', 'gowitness-wordmark.svg', 'gowitness-x02-192.png', 'gowitness-x02-512.png', 'gowitness-x02-180.png'];
  const outputIcons = new URL('icons/', output);
  await mkdir(outputIcons, { recursive: true });

  // Reject unexpected files so an earlier or unrelated build can't add files to this upload.
  for (const [directory, allowed] of [
    [output, [...appFiles, 'index.html', 'icons']],
    [outputIcons, icons],
  ]) {
    const unexpected = (await readdir(directory)).filter(name => !allowed.includes(name));
    if (unexpected.length) throw new Error('Remove unexpected files from dist before building the prototype.');
  }
  await Promise.all([
    ...appFiles.map(file => copyFile(new URL(file, source), new URL(file, output))),
    ...icons.map(file => copyFile(new URL('icons/' + file, source), new URL(file, outputIcons))),
  ]);
  await writeFile(new URL('index.html', output), stamped);
  process.stdout.write(`Prepared the prototype in dist (${instant}).\n`);
}

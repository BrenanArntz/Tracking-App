import { createServer } from 'node:http';
import { readdir, readFile } from 'node:fs/promises';
import { saveStagingChat } from './tracking-app-stage.mjs';

const port = Number(process.env.GOWITNESS_PORT || 4173);
const stagingPublicKey = process.env.GOWITNESS_STAGING_PUBLIC_KEY;
if (stagingPublicKey && !/^sb_publishable_[A-Za-z0-9_-]+$/.test(stagingPublicKey)) {
  throw new Error('The local staging preview requires a Supabase publishable key.');
}
const files = new Map([
  ['/', ['index.html', 'text/html']],
  ['/app.js', ['app.js', 'text/javascript']],
  ['/tracking-app-host-config.js', ['tracking-app-host-config.js', 'text/javascript']],
  ['/tracking-app-hosted.mjs', ['tracking-app-hosted.mjs', 'text/javascript']],
  ['/tracking-app-chats.mjs', ['tracking-app-chats.mjs', 'text/javascript']],
  ['/tracking-app-fixture.mjs', ['tracking-app-fixture.mjs', 'text/javascript']],
  ['/chat-locality.mjs', ['chat-locality.mjs', 'text/javascript']],
  ['/data/cities500.json', ['data/cities500.json', 'application/json']],
  ['/offline.js', ['offline.js', 'text/javascript']],
  ['/voice-transcription.js', ['voice-transcription.js', 'text/javascript']],
  ['/voice-transcription-worker.js', ['voice-transcription-worker.js', 'text/javascript']],
  ['/styles.css', ['styles.css', 'text/css']],
  ['/resources/dashboard.pdf', ['../references/NeedGod.net Dashboard.pdf', 'application/pdf']],
  ['/resources/dashboard-2.pdf', ['../references/NeedGod.net Dashboard2.pdf', 'application/pdf']],
  ['/resources/chat-log.pdf', ['../references/NeedGod.net Chat Log.pdf', 'application/pdf']],
]);

const examplePhotos = new URL('../example-photos/', import.meta.url);
for (const file of await readdir(examplePhotos, { withFileTypes: true })) {
  if (file.isFile() && /^[a-z0-9_]+\.jpg$/i.test(file.name)) {
    files.set('/example-photos/' + file.name, ['../example-photos/' + file.name, 'image/jpeg']);
  }
}

createServer(async (request, response) => {
  const path = new URL(request.url, 'http://127.0.0.1').pathname;
  if (path === '/tracking-app-host-config.js' && stagingPublicKey) {
    response.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-store' });
    response.end('window.goWitnessStagingPublicKey = ' + JSON.stringify(stagingPublicKey) + ';');
    return;
  }
  if (['/staging-chat-save', '/staging-chat-sign-in', '/staging-chat-feed', '/staging-chat-edit'].includes(path)) {
    await saveStagingChat(request, response, port);
    return;
  }
  const file = files.get(path);
  if (!file) {
    response.writeHead(404).end();
    return;
  }
  const [filename, mime] = file;
  try {
    const content = await readFile(new URL(filename, import.meta.url));
    response.writeHead(200, { 'Content-Type': mime.startsWith('text/') ? mime + '; charset=utf-8' : mime }).end(content);
  } catch (error) {
    console.error(error);
    response.writeHead(500).end();
  }
}).listen(port, '127.0.0.1', () => console.log('GoWitness is running on http://127.0.0.1:' + port));

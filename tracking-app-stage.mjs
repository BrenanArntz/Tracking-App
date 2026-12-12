import { randomUUID } from 'node:crypto';

const stagingOrigin = 'https://umdpwjxbmjvtsdqyjegj.supabase.co';
const fictionalEmail = 'gowitness.qa@example.test';
const stagingSessions = new Map();
const sessionCookie = 'gowitness_stage_session';

export async function saveStagingChat(request, response, port) {
  const finish = (status, data = {}, extraHeaders = {}) => response.writeHead(status, {
    'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...extraHeaders,
  }).end(JSON.stringify(data));
  if (request.method !== 'POST' || request.headers.origin !== 'http://127.0.0.1:' + port) {
    finish(403);
    return;
  }

  const key = process.env.GOWITNESS_STAGE_PUBLIC_KEY;
  if (!key) {
    finish(503);
    return;
  }

  let body = '';
  try {
    for await (const chunk of request) {
      body += chunk;
      if (Buffer.byteLength(body) > 8192) {
        finish(413);
        return;
      }
    }
  } catch {
    finish(400);
    return;
  }
  let chat;
  try {
    chat = JSON.parse(body);
  } catch {
    finish(400);
    return;
  }
  if (request.url === '/staging-chat-sign-in') {
    if (typeof chat?.password !== 'string' || !chat.password || chat.password.length > 256) {
      finish(400);
      return;
    }
    try {
      const result = await fetch(stagingOrigin + '/auth/v1/token?grant_type=password', {
        method: 'POST', redirect: 'error',
        headers: { apikey: key, 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: fictionalEmail, password: chat.password }),
        signal: AbortSignal.timeout(8_000),
      });
      if (!result.ok) {
        finish(result.status);
        return;
      }
      const { access_token: token, expires_in: expiresIn, user } = await result.json();
      if (!token || user?.email !== fictionalEmail || !Number.isSafeInteger(expiresIn) || expiresIn < 1) {
        finish(502);
        return;
      }
      const now = Date.now();
      for (const [id, session] of stagingSessions) {
        if (session.expiresAt <= now) stagingSessions.delete(id);
      }
      const id = randomUUID();
      stagingSessions.set(id, { token, expiresAt: now + expiresIn * 1000 });
      finish(200, {}, { 'Set-Cookie': sessionCookie + '=' + id
        + '; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=' + expiresIn });
    } catch {
      finish(502);
    }
    return;
  }

  const id = request.headers.cookie?.split(/;\s*/).find((cookie) => cookie.startsWith(sessionCookie + '='))
    ?.slice(sessionCookie.length + 1);
  const session = stagingSessions.get(id);
  const token = session?.expiresAt > Date.now() ? session.token : process.env.GOWITNESS_STAGE_ACCESS_TOKEN;
  if (!token) {
    finish(401);
    return;
  }
  try {
    const loadFeed = request.url === '/staging-chat-feed';
    const editChat = request.url === '/staging-chat-edit';
    const rpc = loadFeed ? 'gowitness_stage_chat_feed'
      : editChat ? 'gowitness_stage_edit_chat' : 'gowitness_stage_save_chat';
    const result = await fetch(stagingOrigin + '/rest/v1/rpc/' + rpc, {
      method: 'POST', redirect: 'error',
      headers: { apikey: key, Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify(loadFeed ? {} : { chat }),
      signal: AbortSignal.timeout(8_000),
    });
    if (!result.ok) {
      const error = editChat ? await result.json().catch(() => ({})) : {};
      finish(error.code === '40001' ? 409 : result.status);
      return;
    }
    const payload = await result.json();
    if (loadFeed) {
      finish(200, payload);
      return;
    }
    const saved = editChat ? payload : payload[0];
    if (saved?.chat_id !== chat?.id) {
      finish(502);
      return;
    }
    finish(200, saved);
  } catch {
    finish(502);
  }
}

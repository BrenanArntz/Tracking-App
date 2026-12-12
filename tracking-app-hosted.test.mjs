import assert from 'node:assert/strict';
import test from 'node:test';
import { createHostedRsvpQueue, createHostedTrackingApp } from './tracking-app-hosted.mjs';

const storageKey = 'gowitness-hosted-staging-session';

function browserStorage(session) {
  const data = new Map(session ? [[storageKey, JSON.stringify(session)]] : []);
  return {
    get length() { return data.size; },
    key: (index) => [...data.keys()][index] ?? null,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
    removeItem: (key) => data.delete(key),
  };
}

function sessionResponse(accessToken, refreshToken) {
  return Response.json({ access_token: accessToken, refresh_token: refreshToken, expires_in: 3600 });
}

function authError(code, status) {
  return Response.json({ error_code: code }, { status });
}

const queuedChat = {
  id: 'b07b2c28-bcb0-40af-882b-842c601c3d07',
  occurred_at: '2026-12-12T10:00',
  outcome: 0,
};

test('an expired session renews once for parallel requests and survives reload', async (t) => {
  const storage = browserStorage({
    accessToken: 'expired', refreshToken: 'refresh-1', profileId: 'qa', expiresAt: Date.now() - 1000,
  });
  let refreshes = 0;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (url.includes('grant_type=refresh_token')) {
      refreshes += 1;
      assert.deepEqual(JSON.parse(options.body), { refresh_token: 'refresh-1' });
      return sessionResponse('fresh', 'refresh-2');
    }
    assert.equal(options.headers.Authorization, 'Bearer fresh');
    return Response.json({ id: 'qa' });
  });

  const client = createHostedTrackingApp('fake-key', storage);
  assert.equal(client.profileId(), 'qa');
  await Promise.all([client.chatProfile(), client.loadDashboardBanners()]);
  assert.equal(refreshes, 1);
  assert.equal(JSON.parse(storage.getItem(storageKey)).refreshToken, 'refresh-2');
  const reloaded = createHostedTrackingApp('fake-key', storage);
  assert.equal((await reloaded.chatProfile()).id, 'qa');
  assert.equal(refreshes, 1);
});

test('a network failure during renewal keeps the session and retries the original queued chat ID', async (t) => {
  const storage = browserStorage({
    accessToken: 'expired', refreshToken: 'refresh-1', profileId: 'qa', expiresAt: Date.now() - 1000,
  });
  let online = false;
  let acknowledged = false;
  const chatIds = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (url.includes('grant_type=refresh_token')) {
      if (!online) throw new TypeError('Offline');
      return sessionResponse('fresh', 'refresh-2');
    }
    chatIds.push(JSON.parse(options.body).details.id);
    if (!acknowledged) {
      acknowledged = true;
      throw new TypeError('The save response was lost');
    }
    return Response.json({ chat_id: queuedChat.id, created: false });
  });

  const client = createHostedTrackingApp('fake-key', storage);
  await assert.rejects(client.writeChat(queuedChat), /Offline/);
  assert.equal(client.signedIn(), true);
  assert.equal(client.profileId(), 'qa');
  assert.deepEqual(chatIds, []);
  online = true;
  await assert.rejects(client.writeChat(queuedChat), /save response was lost/);
  assert.deepEqual(await client.writeChat(queuedChat), { chat_id: queuedChat.id, created: false });
  assert.deepEqual(chatIds, [queuedChat.id, queuedChat.id]);
});

test('a revoked refresh requires sign-in before any queued write can reach the server', async (t) => {
  const storage = browserStorage({
    accessToken: 'expired', refreshToken: 'revoked', profileId: 'qa', expiresAt: Date.now() - 1000,
  });
  let expiredSessions = 0;
  const chatIds = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (url.includes('grant_type=refresh_token')) return authError('refresh_token_not_found', 400);
    if (url.includes('grant_type=password')) return sessionResponse('signed-back-in', 'new-refresh');
    assert.equal(options.headers.Authorization, 'Bearer signed-back-in');
    chatIds.push(JSON.parse(options.body).details.id);
    return Response.json({ chat_id: queuedChat.id, created: true });
  });

  const client = createHostedTrackingApp('fake-key', storage, () => { expiredSessions += 1; });
  await assert.rejects(client.writeChat(queuedChat), { needsSignIn: true });
  assert.equal(storage.getItem(storageKey), null);
  assert.equal(expiredSessions, 1);
  assert.deepEqual(chatIds, []);
  await client.signIn('qa@example.test', 'example-password');
  assert.equal((await client.writeChat(queuedChat)).chat_id, queuedChat.id);
  assert.deepEqual(chatIds, [queuedChat.id]);
});

test('a server-rejected access token renews automatically and retries once', async (t) => {
  const storage = browserStorage({
    accessToken: 'rejected', refreshToken: 'refresh-1', expiresAt: Date.now() + 3600000,
  });
  const authorizations = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (url.includes('grant_type=refresh_token')) return sessionResponse('fresh', 'refresh-2');
    authorizations.push(options.headers.Authorization);
    return options.headers.Authorization === 'Bearer rejected'
      ? authError('bad_jwt', 401) : Response.json({ chat_id: queuedChat.id, created: true });
  });

  const client = createHostedTrackingApp('fake-key', storage);
  assert.equal((await client.writeChat(queuedChat)).chat_id, queuedChat.id);
  assert.deepEqual(authorizations, ['Bearer rejected', 'Bearer fresh']);
});

test('a sign-out during renewal cannot restore the session or send a queued write', async (t) => {
  const storage = browserStorage({
    accessToken: 'expired', refreshToken: 'refresh-1', expiresAt: Date.now() - 1000,
  });
  let finishRefresh;
  let writes = 0;
  t.mock.method(globalThis, 'fetch', async (url) => {
    if (url.includes('grant_type=refresh_token')) {
      return new Promise((resolve) => { finishRefresh = resolve; });
    }
    if (url.includes('/logout')) return new Response(null, { status: 204 });
    writes += 1;
    return Response.json({ chat_id: queuedChat.id });
  });

  const client = createHostedTrackingApp('fake-key', storage);
  const saving = client.writeChat(queuedChat);
  const rejected = assert.rejects(saving, { needsSignIn: true });
  await client.signOut();
  finishRefresh(sessionResponse('fresh', 'refresh-2'));
  await rejected;
  assert.equal(storage.getItem(storageKey), null);
  assert.equal(writes, 0);
});

test('only the latest queued RSVP survives a reload for each account and event', () => {
  const storage = browserStorage();
  let queue = createHostedRsvpQueue(storage);
  queue.replace('qa', 'event-a', 'Going');
  queue.replace('qa', 'event-a', 'Maybe');
  queue.replace('another-qa', 'event-a', 'Not Going');

  queue = createHostedRsvpQueue(storage);
  const pending = queue.next('qa');
  assert.equal(pending.eventId, 'event-a');
  assert.equal(pending.choice, 'Maybe');
  assert.equal(queue.next('another-qa').choice, 'Not Going');
  assert.equal(queue.complete('another-qa', pending), false);
  assert.equal(queue.complete('qa', pending), true);
  assert.equal(queue.next('qa'), undefined);
  assert.equal(queue.next('another-qa').choice, 'Not Going');
});

test('acknowledging an in-flight RSVP cannot clear a newer choice', () => {
  const queue = createHostedRsvpQueue(browserStorage());
  queue.replace('qa', 'event-a', 'Going');
  const sending = queue.next('qa');
  queue.replace('qa', 'event-a', 'Not Going');
  assert.equal(queue.complete('qa', sending), false);
  const latest = queue.next('qa');
  assert.equal(latest.choice, 'Not Going');
  assert.equal(queue.complete('qa', latest), true);
  assert.equal(queue.next('qa'), undefined);
});

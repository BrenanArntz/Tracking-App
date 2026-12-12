const origin = 'https://umdpwjxbmjvtsdqyjegj.supabase.co';
const sessionKey = 'gowitness-hosted-staging-session';
const pageSize = 100;
const chatPhotoBucket = 'gowitness-chat-photos';
const teamPhotoBucket = 'gowitness-team-photos';
const profilePhotoBucket = 'gowitness-profile-photos';

const refreshMargin = 60_000;
const endedSessionCodes = new Set([
  'refresh_token_not_found', 'refresh_token_already_used', 'session_not_found',
  'session_expired', 'user_not_found', 'user_banned',
]);

export function createHostedRsvpQueue(storage) {
  const prefix = (accountId) => 'gowitness-rsvp:' + encodeURIComponent(accountId) + ':';
  const key = (accountId, eventId) => prefix(accountId) + encodeURIComponent(eventId);

  function read(accountId, eventId) {
    if (!accountId) return undefined;
    try {
      const command = JSON.parse(storage.getItem(key(accountId, eventId)));
      if (command?.id && ['Going', 'Maybe', 'Not Going'].includes(command.choice)) return command;
    } catch {
      // Invalid or inaccessible browser storage has no readable queued response.
    }
    return undefined;
  }

  return {
    read,
    replace(accountId, eventId, choice) {
      storage.setItem(key(accountId, eventId), JSON.stringify({ id: crypto.randomUUID(), choice }));
    },
    next(accountId) {
      const start = prefix(accountId);
      for (let index = 0; index < storage.length; index += 1) {
        const entry = storage.key(index);
        if (!entry?.startsWith(start)) continue;
        const eventId = decodeURIComponent(entry.slice(start.length));
        const command = read(accountId, eventId);
        if (command) return { ...command, eventId };
      }
      return undefined;
    },
    complete(accountId, command) {
      if (read(accountId, command.eventId)?.id !== command.id) return false;
      storage.removeItem(key(accountId, command.eventId));
      return true;
    },
  };
}

export function createHostedTrackingApp(publicKey, storage = sessionStorage, onSessionExpired = () => {}) {
  let session;
  try {
    const saved = JSON.parse(storage.getItem(sessionKey));
    if (saved && typeof saved.accessToken === 'string' && Number.isFinite(saved.expiresAt)) session = saved;
  } catch {
    // An unavailable or invalid stored session starts signed out.
  }
  let sessionGeneration = 0;
  let refreshing;

  function saveSession(next) {
    session = next;
    try {
      if (session) storage.setItem(sessionKey, JSON.stringify(session));
      else storage.removeItem(sessionKey);
    } catch {
      // The current page can still use the session if browser storage is unavailable.
    }
  }

  function unpackSession(result, profileId) {
    const { access_token: accessToken, refresh_token: refreshToken, expires_in: expiresIn } = result;
    if (!accessToken || typeof accessToken !== 'string' || !Number.isFinite(expiresIn) || expiresIn <= 0) {
      throw new Error('Invalid staging session.');
    }
    return { accessToken, refreshToken, expiresAt: Date.now() + expiresIn * 1000, profileId };
  }

  function reauthenticationRequired() {
    return Object.assign(new Error('Sign in to staging.'), { status: 401, needsSignIn: true });
  }

  function expireSession(generation) {
    if (generation !== sessionGeneration || !session) return;
    sessionGeneration += 1;
    saveSession(undefined);
    onSessionExpired();
  }

  async function request(path, accessToken = '', options = {}) {
    const headers = { apikey: publicKey, ...options.headers };
    if (accessToken) headers.Authorization = 'Bearer ' + accessToken;
    const response = await fetch(origin + path, {
      ...options, headers, redirect: 'error', cache: 'no-store',
      signal: options.signal ?? AbortSignal.timeout(10_000),
    });
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw Object.assign(new Error('Staging request failed.'), {
        status: response.status, code: error?.error_code ?? error?.code,
      });
    }
    return response.status === 204 ? null : response.json();
  }

  function tokenGrant(grant, payload) {
    return request('/auth/v1/token?grant_type=' + grant, '', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
    });
  }

  async function getAccessToken(generation, rejectedToken) {
    if (!session || generation !== sessionGeneration) throw reauthenticationRequired();
    const { accessToken, refreshToken, expiresAt, profileId } = session;
    const rejected = accessToken === rejectedToken;
    if (!rejected && expiresAt > Date.now() + (refreshToken ? refreshMargin : 0)) return accessToken;
    if (!refreshToken) {
      expireSession(generation);
      throw reauthenticationRequired();
    }

    if (refreshing?.generation !== generation) {
      const attempt = { generation };
      refreshing = attempt;
      // Shared refreshes are independent of any single page request's cancellation.
      attempt.promise = tokenGrant('refresh_token', { refresh_token: refreshToken })
        .then((result) => {
          if (generation !== sessionGeneration) throw reauthenticationRequired();
          const next = unpackSession(result, session.profileId ?? profileId);
          if (typeof next.refreshToken !== 'string' || !next.refreshToken) throw new Error('Invalid staging refresh.');
          saveSession(next);
          return next.accessToken;
        }).catch((error) => {
          if (generation !== sessionGeneration) throw reauthenticationRequired();
          if (endedSessionCodes.has(error.code) || error.status === 401) {
            expireSession(generation);
            throw reauthenticationRequired();
          }
          throw error;
        }).finally(() => {
          if (refreshing === attempt) refreshing = undefined;
        });
    }

    try {
      return await refreshing.promise;
    } catch (error) {
      if (generation === sessionGeneration && !rejected && expiresAt > Date.now()) return accessToken;
      throw error;
    }
  }

  async function withSession(action, signal) {
    const generation = sessionGeneration;
    const run = async (accessToken) => {
      signal?.throwIfAborted();
      if (generation !== sessionGeneration) throw reauthenticationRequired();
      const result = await action(accessToken);
      if (generation !== sessionGeneration) throw reauthenticationRequired();
      return result;
    };
    signal?.throwIfAborted();
    const accessToken = await getAccessToken(generation);
    try {
      return await run(accessToken);
    } catch (error) {
      if (error.needsSignIn || error.status !== 401) throw error;
    }
    const refreshed = await getAccessToken(generation, accessToken);
    try {
      return await run(refreshed);
    } catch (error) {
      if (error.status === 401 && !error.needsSignIn) expireSession(generation);
      throw error.status === 401 ? reauthenticationRequired() : error;
    }
  }

  function signedRequest(path, options = {}) {
    return withSession((accessToken) => request(path, accessToken, options), options.signal);
  }

  function rpc(name, body, signal) {
    return signedRequest('/rest/v1/rpc/' + name, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal,
    });
  }

  async function uploadPhoto(bucket, photo) {
    return withSession((accessToken) => uploadAuthenticatedPhoto(bucket, photo, accessToken));
  }

  async function uploadAuthenticatedPhoto(bucket, photo, accessToken) {
    const claim = accessToken.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const account = JSON.parse(atob(claim)).sub;
    if (!/^[0-9a-f-]{36}$/.test(account) || !photo.startsWith('data:image/webp;base64,')) {
      throw new Error('Choose a WebP photo and sign in.');
    }
    const bytes = Uint8Array.from(atob(photo.slice(photo.indexOf(',') + 1)), (character) => character.charCodeAt(0));
    if (!bytes.length || bytes.length > 1048576) throw new Error('The prepared photo is too large.');
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
    const hash = [...digest].map((byte) => byte.toString(16).padStart(2, '0')).join('');
    const path = account + '/' + hash + '.webp';
    const response = await fetch(origin + '/storage/v1/object/' + bucket + '/' + path, {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(15000),
      headers: { apikey: publicKey, Authorization: 'Bearer ' + accessToken,
        'Content-Type': 'image/webp', 'x-upsert': 'false' },
      body: bytes,
    });
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      if (!(response.status === 409 || [error.status, error.statusCode].includes('409')
        || error.error === 'Duplicate' || error.code === 'ResourceAlreadyExists')) {
        throw Object.assign(new Error('Could not upload the photo.'), { status: response.status });
      }
    }
    return path;
  }

  async function signPhotos(bucket, paths, signal) {
    if (!paths.length) return new Map();
    const rows = await signedRequest('/storage/v1/object/sign/' + bucket, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ expiresIn: 600, paths: [...new Set(paths)] }), signal,
    });
    return new Map(rows.filter(({ signedURL }) => signedURL?.startsWith('/object/sign/' + bucket + '/'))
      .map(({ path, signedURL }) => [path, origin + '/storage/v1' + signedURL]));
  }

  return {
    signedIn: () => Boolean(session && (session.refreshToken || session.expiresAt > Date.now())),
    profileId: () => session?.profileId,
    async signIn(email, password) {
      const generation = ++sessionGeneration;
      const result = await tokenGrant('password', { email, password });
      if (generation !== sessionGeneration) throw reauthenticationRequired();
      saveSession(unpackSession(result));
    },
    async signOut() {
      const accessToken = session?.accessToken;
      sessionGeneration += 1;
      saveSession(undefined);
      if (accessToken) await request('/auth/v1/logout?scope=local', accessToken, { method: 'POST' });
    },
    async loadEvents(signal) {
      const [catalog, activity] = await Promise.all([
        rpc('gowitness_event_catalog', {}, signal), rpc('gowitness_event_activity', {}, signal),
      ]);
      return { ...catalog, activity };
    },
    cancelEvent: (eventId) => rpc('gowitness_cancel_event', { p_event_id: eventId }),
    saveEvent: (event, teams) => rpc('gowitness_save_event', { p_event: event, p_teams: teams }),
    saveRsvp: (eventId, response) => rpc('gowitness_event_rsvp', { p_event_id: eventId, p_response: response }),
    loadDashboardBanners: (signal) => rpc('gowitness_dashboard_banner_catalog', {}, signal),
    writeDashboardBanner: (action, record) => rpc('gowitness_write_dashboard_banner', {
      p_action: action, p_record: record,
    }),
    async loadFeedback(signal) {
      const reports = [];
      let after = null;
      while (true) {
        const page = await rpc('gowitness_feedback_catalog', { p_after: after }, signal);
        reports.push(...page.reports);
        if (page.reports.length < pageSize) return { canManage: page.can_manage, reports };
        after = page.reports.at(-1).id;
      }
    },
    submitFeedback: ({ id, type, description, version, device }) => rpc('gowitness_submit_feedback', {
      p_id: id, p_type: type, p_description: description, p_version: version, p_device: device,
    }),
    manageFeedback: (id, action, value = null) => rpc('gowitness_manage_feedback', {
      p_id: id, p_action: action, p_value: value,
    }),
    async chatProfile() {
      const generation = sessionGeneration;
      const profile = await rpc('gowitness_chat_profile', {});
      if (generation !== sessionGeneration || !session) throw reauthenticationRequired();
      saveSession({ ...session, profileId: profile?.id });
      if (profile?.profile?.photoPath) {
        const urls = await signPhotos(profilePhotoBucket, [profile.profile.photoPath]).catch(() => new Map());
        if (generation !== sessionGeneration) throw reauthenticationRequired();
        profile.profile.photo = urls.get(profile.profile.photoPath);
      }
      return profile;
    },
    async saveProfile({ photoChanged, photo, ...profile }) {
      const generation = sessionGeneration;
      const path = photoChanged && photo ? await uploadPhoto(profilePhotoBucket, photo) : null;
      if (generation !== sessionGeneration) throw reauthenticationRequired();
      return rpc('gowitness_save_my_profile', {
        p_profile: profile, p_photo_changed: Boolean(photoChanged), p_photo_path: path,
      });
    },
    myTeams: () => rpc('gowitness_my_teams', {}),
    createTeam: (name, description) => rpc('gowitness_create_team', { p_name: name, p_description: description }),
    makePrimaryTeam: (id) => rpc('gowitness_set_primary_team', { p_team: id }),
    leaveTeam: (id) => rpc('gowitness_leave_team', { p_team: id }),
    teamRoster: (teamId) => rpc('gowitness_team_roster', { p_team: teamId }),
    teamInvite: (teamId) => rpc('gowitness_team_invite', { p_team: teamId }),
    joinTeam: (code) => rpc('gowitness_join_team', { p_code: code }),
    manageTeamMember: (teamId, memberId, action) => rpc('gowitness_manage_team_member', {
      p_team: teamId, p_member: memberId, p_action: action,
    }),
    async writeChat({ eventId, photoChanged, photo, ...details }) {
      const generation = sessionGeneration;
      const photoPath = photoChanged && photo ? await uploadPhoto(chatPhotoBucket, photo) : null;
      if (generation !== sessionGeneration) throw reauthenticationRequired();
      return rpc('gowitness_write_chat_photo', {
        details, p_event_id: eventId || null, p_photo_changed: Boolean(photoChanged), p_photo_path: photoPath,
      });
    },
    setChatReaction: (chatId, emoji, active) => rpc('gowitness_set_chat_reaction', {
      p_chat_id: chatId, p_emoji: emoji, p_active: active,
    }),
    async loadTeamPhotos(signal) {
      const photos = [];
      let after = null;
      while (true) {
        const page = await rpc('gowitness_team_photos', { p_after: after }, signal);
        const paths = page.map(({ object_path }) => object_path).filter(Boolean);
        const urls = await signPhotos(teamPhotoBucket, paths, signal);
        for (const row of page) {
          const src = row.object_path ? urls.get(row.object_path) : row.legacy_url;
          if (!src || !/^(?:https:\/\/|data:image\/(?:jpeg|png|webp);base64,)/i.test(src)) continue;
          photos.push({
            id: row.id, teamId: row.team_id, teamName: row.team_name, uploaderId: row.uploader_id,
            uploaderName: row.uploader_name, photoDate: row.photo_date, uploadedAt: row.uploaded_at ?? '',
            caption: row.caption, src, canRemove: row.can_remove,
          });
        }
        if (page.length < pageSize) return photos;
        after = page.at(-1).id;
      }
    },
    async saveTeamPhoto({ id, teamId, photoDate, caption, src }) {
      const generation = sessionGeneration;
      const path = await uploadPhoto(teamPhotoBucket, src);
      if (generation !== sessionGeneration) throw reauthenticationRequired();
      return rpc('gowitness_save_team_photo', {
        p_id: id, p_team: teamId, p_path: path, p_date: photoDate, p_caption: caption,
      });
    },
    removeTeamPhoto: (id) => rpc('gowitness_remove_team_photo', { p_id: id }),
    async loadHistory(signal) {
      const fields = 'id,group_id,author_id,person_name,log_date,evangelists,progress,heard_gospel_count,professed_count,notes,location,church,created_at';
      const [teams, initialUsers] = await Promise.all([
        signedRequest('/rest/v1/groups?select=id,name&order=name.asc', { signal }),
        signedRequest('/rest/v1/users?select=auth_user_id,full_name', { signal }),
      ]);
      const users = new Map(initialUsers.map((row) => [row.auth_user_id, row]));
      const chats = [];
      const reactions = [];
      let lastChatId;
      while (true) {
        const query = new URLSearchParams({ select: fields, order: 'id.asc', limit: String(pageSize) });
        if (lastChatId) query.set('id', 'gt.' + lastChatId);
        const page = await signedRequest('/rest/v1/chat_logs?' + query, { signal });
        if (page.length) {
          const ids = page.map(({ id }) => id);
          const [details, links, pageReactions, attachments, people] = await Promise.all([
            rpc('gowitness_chat_details', { chat_ids: ids }, signal),
            rpc('gowitness_my_visible_event_links', { p_chat_ids: ids }, signal),
            rpc('gowitness_chat_reactions', { p_chat_ids: ids }, signal),
            rpc('gowitness_visible_chat_photos', { p_chat_ids: ids }, signal),
            rpc('gowitness_feed_chat_people', { p_chat_ids: ids }, signal).catch((error) => {
              if (error.status === 404) return [];
              throw error;
            }),
          ]);
          for (const row of people) if (!users.has(row.auth_user_id)) users.set(row.auth_user_id, row);
          reactions.push(...pageReactions);
          const byId = new Map(details.map((chat) => [chat.id, chat]));
          const byChat = new Map(links.map(({ chat_id, event_id }) => [chat_id, event_id]));
          const photoPaths = new Map(attachments.map(({ chat_id, object_path }) => [chat_id, object_path]));
          const photoUrls = await signPhotos(chatPhotoBucket, [...photoPaths.values()], signal).catch(() => new Map());
          chats.push(...page.map((row) => ({ ...row, editDetails: byId.get(row.id), eventId: byChat.get(row.id),
            photo: photoUrls.get(photoPaths.get(row.id)) })));
        }
        if (page.length < pageSize) break;
        lastChatId = page.at(-1).id;
      }
      return { chats, teams, users: [...users.values()], directoryUsers: initialUsers, reactions };
    },
  };
}

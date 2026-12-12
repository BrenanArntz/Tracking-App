function isChatDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T00:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function isChatProgress(value) {
  return Number.isInteger(value) && value >= 0 && value <= 8;
}

// Map historical Tracking-App rows without changing their original group or date.
export function mapTrackingAppChats(rows, users, defaultTeamId) {
  const accounts = new Map(users.map(({ auth_user_id, full_name }) => [auth_user_id, full_name]));
  const chats = new Map();
  for (const row of rows) {
    if (typeof row.id !== 'string' || !row.id || typeof row.group_id !== 'string' || !row.group_id) {
      throw new Error('Tracking-App chat is missing its ID or group.');
    }
    if (chats.has(row.id)) throw new Error('Tracking-App chat IDs must be unique.');

    if (!isChatDate(row.log_date)) {
      throw new Error('Tracking-App chat has an invalid date.');
    }
    if (!isChatProgress(row.progress)) {
      throw new Error('Tracking-App chat has an unknown progress value.');
    }

    const witnesses = [...new Set((row.evangelists ?? []).filter(Boolean))];
    const partnerAccountIds = witnesses.filter((id) => accounts.has(id) && id !== row.author_id);
    const witnessLabels = witnesses.filter((id) => id !== row.author_id).map((id) => ({
      id: accounts.has(id) ? id : 'guest:' + id,
      displayName: accounts.get(id) ?? id,
    }));
    const count = (value) => Number.isInteger(value) && value >= 0 ? String(value) : '';
    chats.set(row.id, {
      id: 'tracking-app:' + row.id,
      sourceId: row.id,
      sourceGroupId: row.group_id,
      teamIds: [...new Set([defaultTeamId, row.group_id])],
      submittedById: row.author_id ?? null,
      submitterLabel: accounts.get(row.author_id),
      partnerAccountIds,
      witnessLabels,
      occurredAt: row.log_date,
      loggedAt: row.created_at ?? null,
      outcome: row.progress,
      person: row.person_name ?? '',
      location: row.location ?? '',
      church: row.church ?? '',
      notes: row.notes ?? '',
      sourcePhotoUrl: row.photo_url ?? null,
      hearers: count(row.heard_gospel_count),
      professions: count(row.professed_count),
      origin: 'imported',
    });
  }
  return [...chats.values()];
}

export function mapTrackingAppFeed({ chats, users, teamLinks }, defaultTeamId) {
  const versions = new Map(chats.map(({ id, updated_at }) => [id, updated_at]));
  const linksByChat = new Map();
  for (const { chatId, teamId } of teamLinks) {
    if (!linksByChat.has(chatId)) linksByChat.set(chatId, new Set([defaultTeamId]));
    linksByChat.get(chatId).add(teamId);
  }
  return mapTrackingAppChats(chats, users, defaultTeamId).map((chat) => ({
    ...chat, origin: undefined, stagingVersion: versions.get(chat.sourceId),
    teamIds: [...(linksByChat.get(chat.sourceId) ?? [defaultTeamId])],
  }));
}

// Legacy group_id keeps Brennan's original single-team screen working. The
// team and witness links represent GoWitness visibility and credit separately.
export function planTrackingAppChatSave(chat, { submitterId, legacyGroupId, defaultTeamId, membershipsByAccount }) {
  if (typeof chat.id !== 'string' || !chat.id || !submitterId || !defaultTeamId) {
    throw new Error('A chat ID, submitter and default team are required.');
  }
  const localDate = chat.occurredAt?.slice(0, 10);
  if (!isChatDate(localDate) || !isChatProgress(chat.outcome)) {
    throw new Error('A valid conversation date and progress value are required.');
  }

  const witnessIds = [...new Set([submitterId, ...(chat.partnerAccountIds ?? []).filter(Boolean)])];
  const guestNames = [...new Set((chat.guestWitnesses ?? []).map(({ name }) => name?.trim()).filter(Boolean))];
  const teamIds = [...new Set([defaultTeamId, ...witnessIds.flatMap((id) => membershipsByAccount.get(id) ?? [])])];
  const optionalCount = (value) => {
    if (value == null || value === '') return null;
    const count = typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : value;
    if (!Number.isSafeInteger(count) || count < 0 || count > 2_147_483_647) {
      throw new Error('Chat counts must be nonnegative whole numbers within the database limit.');
    }
    return count;
  };
  const heard = optionalCount(chat.hearers);
  const professed = optionalCount(chat.professions);
  if (heard !== null && professed !== null && professed > heard) {
    throw new Error('Professions cannot exceed the number who heard the gospel.');
  }

  return {
    legacyChat: {
      id: chat.id, author_id: submitterId, group_id: legacyGroupId || defaultTeamId,
      person_name: chat.person ?? '', log_date: localDate,
      evangelists: [...new Set([...witnessIds, ...guestNames])], progress: chat.outcome,
      // The legacy columns are non-null. The separate counts preserve unknown values.
      heard_gospel_count: heard ?? 0, professed_count: professed ?? 0,
      notes: chat.notes ?? '', location: chat.location ?? '', church: chat.church ?? '',
    },
    counts: { heard, professed },
    witnessLinks: witnessIds.map((accountId) => ({ chatId: chat.id, accountId })),
    teamLinks: teamIds.map((teamId) => ({ chatId: chat.id, teamId })),
  };
}

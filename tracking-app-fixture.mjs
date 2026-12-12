// Fictional rows matching the local Tracking-App schema. No production connection.
export const users = [
  { auth_user_id: 'fixture-arin', full_name: 'Arin Cedar' },
  { auth_user_id: 'fixture-jules', full_name: 'Jules Fern' },
];

export const chats = [
  {
    id: 'fixture-001', group_id: 'fixture-michigan', author_id: 'fixture-arin',
    person_name: 'Cedar Market Conversation', log_date: '2026-12-10',
    created_at: '2026-12-11T00:10:00.000Z', evangelists: ['fixture-arin', 'fixture-jules', 'River Guest'],
    progress: 7, heard_gospel_count: 3, professed_count: 1,
    location: 'Cedar Market', notes: 'Fictional record for the local merge preview.',
  },
  {
    id: 'fixture-002', group_id: 'fixture-river', author_id: null,
    person_name: 'River Park Conversation', log_date: '2026-12-09',
    evangelists: ['fixture-jules'], progress: 3, heard_gospel_count: 0, professed_count: 0,
    location: 'River Park',
  },
];

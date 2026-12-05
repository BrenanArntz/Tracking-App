# Outreach Tracker

This app tracks outreach conversations, local groups, events, and shared resources.

## Current state
- Vanilla HTML/CSS/JS app
- Role-based local group logic
- Chat logs with progress counters and optional photos
- Supabase authentication and persistence with localStorage fallback

## Supabase setup

1. Create a Supabase project.
2. Add your project URL and anon key to `supabase.js`.
3. Run the SQL in `supabase-schema.sql` in the Supabase SQL editor.

For existing projects, run the updated `supabase-schema.sql` in the SQL editor to enable role-restricted account setup status in team rosters, the private NeedGod.net group category, country information for groups, cross-group witness activity and chat details, and chat reactions. The category is only readable and editable by system admins. Group countries can be set on creation or changed by a system admin. All signed-in users can view rolling 24-hour witness activity and recent chats across groups. Chat reactions (Heart, Fire, Prayer, and Wow) are available for their own team's chats and recent chats from other teams. Use the React button to choose a reaction; click a displayed reaction to toggle it, or press and hold (right-click on desktop) to see who reacted. Accounts whose last sign-in and creation match to the second are marked as not set up.

To enable removal of a user's Supabase Auth account along with their profile, deploy the Edge Function:

```bash
supabase functions deploy delete-user
```

Public director sign-up is available at `/signup.html`. Deploy its Edge Function to enable sign-up:

```bash
supabase functions deploy public-director-signup
```

The function uses the Supabase service role key available in the Edge Function environment to create the director and group, and sends the existing password-setup email flow. Configure the app URL in Supabase Auth's allowed redirect URLs so `https://brenanarntz.github.io/Tracking-App/` is allowed.

The app uses localStorage as a fallback when Supabase is unavailable.

## Optional update changelog

Edit `release-notes.js` when preparing a release that should show an announcement. Set `version` to a new unique value and put each included change in the `changes` array; all entries appear together in one dialog the next time each signed-in account opens the app. The dialog is shown once per account for that version. For example:

```js
window.TRACKING_APP_CHANGELOG = {
  version: '2026-12-05-1',
  releaseDate: '12/5/2025',
  title: "What's new",
  changes: ['Added chat reactions.', 'Improved the team log.']
};
```

The dialog requires a version, a valid `releaseDate` in `M/D/YYYY` format, and at least one nonblank change; a version by itself never triggers it. Accounts whose profile was created on or after the release date (UTC calendar date) will not see the announcement. Leave `releaseDate` empty until the release date is known; an empty or invalid date disables the announcement. For updates that should not show a changelog, leave `version` empty and `changes` empty. Clear the previous entries when preparing a non-announced update so new accounts do not see old notes.

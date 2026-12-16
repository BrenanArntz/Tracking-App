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

For existing projects, back up the database, then run the updated `supabase-schema.sql` in the SQL editor before deploying the matching app and Edge Functions. This migration replaces `users.id` with `auth_user_id` and migrates chat authors, reactions, team-photo authors, and event RSVPs to Auth IDs. Team-photo identity uses `author_id`; its stored author name is display-only and is resolved from the profile when available. It links profiles to Auth accounts by email when needed and stops with an error if any profile remains unlinked or if Auth IDs are duplicated; resolve those profiles and rerun the script. Existing chat participant names are converted when they uniquely match a registered user's full name; a unique match within that chat's group is preferred when names are duplicated across groups. Unmatched or ambiguous names are preserved. The app also converts a typed participant name to an Auth ID when it uniquely matches a registered member in the active group. The schema also enables role-restricted account setup status in team rosters, the private NeedGod.net group category, country information for groups, cross-group witness activity and chat details, and chat reactions. Chat logs include nullable `chat_time` and `chat_duration` fields for recording the time and length of a conversation; existing records remain valid without these values. Registered chat participants are stored by `auth_user_id`; the frontend resolves those IDs to names from the `users` table. Names entered for people who are not registered remain as names. The category is only readable and editable by system admins. Group countries can be set on creation or changed by a system admin. All signed-in users can view rolling 24-hour witness activity and recent chats across groups. Chat reactions (Heart, Fire, Prayer, and Wow) are available for their own team's chats and recent chats from other teams. Use the React button to choose a reaction; click a displayed reaction to toggle it, or press and hold (right-click on desktop) to see who reacted. Accounts whose last sign-in and creation match to the second are marked as not set up.

If profile saves fail with `PGRST204` because `users.profile` is missing, run `supabase/migrations/20261214184500_user_profile_settings.sql` in the Supabase SQL editor. It adds the profile JSON column and asks PostgREST to refresh its schema cache.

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

Apply [the chat editor actions migration](supabase/migrations/20261214160000_chat_editor_actions.sql) after the base schema and any hosted team migrations. It enables editing for listed witnesses and eligible team managers, and scopes single-chat deletion to the original submitter, authorized team managers, and super admins.
Apply [the Super Admin permissions migration](supabase/migrations/20261214162500_super_admin_chat_management.sql) after the chat editor migration to enable chat editing across teams for Super Admins.

Apply [the event audience migration](supabase/migrations/20261214161000_event_audiences.sql) after the base schema and any hosted team and event migrations. Organizers start with their primary team selected. Super Admins start with the team they are viewing and can edit the audience of events hosted by any team. Members can invite current teams. Organizers leading the host team and Super Admins can invite any team or make the event visible to every team, including teams created later. The hosted catalog and RSVP functions enforce the event audience.

Apply [the event host team attendance migration](supabase/migrations/20261214192000_event_host_team_attendance.sql) after the event audience migration. It ensures every role on the hosting team can see and RSVP to its events even when the host team is not selected among the invited teams.

Apply [the event membership fallback migration](supabase/migrations/20261214193000_event_membership_fallback.sql) after the event audience migration. It includes a user's profile team in event access when a linked-team membership record is missing.

Apply [the invited team names migration](supabase/migrations/20261214194500_event_invited_team_names.sql) after the event audience migration. It includes host and invited team names in the event catalog so attendees can see the complete audience.

Apply [the event organizer names migration](supabase/migrations/20261214200000_event_organizer_names.sql) after the event audience migration. It attributes new events to the signed-in creator for every role and fills in names for existing events that have an organizer ID.

Apply [the dashboard team catalog migration](supabase/migrations/20261214190000_dashboard_team_catalog.sql) to let every signed-in role see all team names in the Home team filter. It exposes only team IDs and names to the authenticated app.

Weekly goals run Wednesday through Tuesday, with a fresh start at creation. The first partial week earns credit only when completed. Target edits apply immediately. Reactions are scoped to the current primary team and week. This replaces the unreleased daily preview without importing its sample settings.

Apply [the weekly goals migration](supabase/migrations/20261215010000_weekly_goals.sql) before serving the matching build. It installs the authenticated goal RPC, private target history, celebration receipts and a server timestamp for newly logged chats. Profile group membership determines the primary roster and reset zone. No historical chat backfill is required. If linked witness tables are added later, rerun the migration to include them. To roll back the UI, serve the previous build and retain the private tables and timestamp trigger. The old weekly Account section is hidden and its browser data is preserved.

On localhost only, a missing goal RPC enables a clearly labeled personal preview. Its settings stay on that device and are never shared or imported automatically. Reload after installing the migration. Run `node tests/weekly-goals.mjs` with PGlite installed (or set `PGLITE_PATH` to its module entry) to exercise a disposable database with fictional profiles.

Apply [the resource audiences migration](supabase/migrations/20261214210000_resource_audiences.sql) after the event audience and event membership fallback migrations, as part of deploying the matching app. It preserves team-only links, shows each legacy app-wide default once, and retains its previous copies for recovery. Resource filters and team selections use the signed-in account's memberships. App owners and Super Admins can manage any resource and change its visibility to Everyone in GoWitness. All My Teams uses the account's memberships when that audience is first saved. Editing the resource keeps that audience.

Apply [the RSVP cutoff migration](supabase/migrations/20261214171000_close_ended_event_rsvps.sql) after the event audience migration. The database closes RSVPs five hours after single-day outings start and at the end of the final local day for multi-day outings. Saved responses stay available in the event catalog.

## Voice memo autofill

GoWitness transcribes its own audio recordings on-device. Users can also dictate into the fallback transcript box using their keyboard's privacy settings. Choose **Faster** to fill the form using the built-in parser, or **Better** to send the transcript and its local reference time to Gemini 3.5 Flash-Lite through `parse-chat-transcript`. Better is the default and falls back to the built-in parser if Gemini is unavailable. GoWitness remembers the choice per account in that browser.

Store `LOG_CHAT_AUTOFILL` as a Supabase Edge Function secret. Use a billing-enabled Gemini API project for transcripts that contain personal details and use fictional memos for development checks. [Supabase secrets](https://supabase.com/docs/guides/functions/secrets) · [Gemini data terms](https://ai.google.dev/gemini-api/terms#paid-services)

After setting the secret in the target Supabase project, deploy the function with `supabase functions deploy parse-chat-transcript`. For local Supabase, load the secret from an untracked file with `supabase functions serve parse-chat-transcript --env-file /path/to/private.env`.

## Build the prototype

Run `node scripts/build-prototype.mjs` to prepare the publishable site in `dist/`. Publish that directory for the GoWitness test build. The script writes the build time into the Home footer in America/Detroit time. Refreshing an already published build keeps its timestamp.

For a staging push that serves the tracked HTML directly, run `node scripts/build-prototype.mjs --stamp-source` immediately before committing the release. This writes the release preparation time to `index.html` and requires no manual date edit.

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

### Optional chat city capture

Apply [the chat localities migration](supabase/migrations/20261215180000_chat_localities.sql) before enabling the new build. New chats save first. Continue remembers consent for this account on this device. Not now skips both GPS and event lookup until reload. With browser location permission on HTTPS or localhost, the device then looks up the nearest city at logging time. This may differ from where a backdated chat happened. The directory downloads on first use. Closing the page before the lookup finishes may leave the chat unmapped.

Apply [the deleted chat author migration](supabase/migrations/20261215190000_preserve_deleted_chat_authors.sql) before deploying the matching `delete-user` Edge Function. When an account is deleted, the function first replaces that user's chat author ID with their full name. Chat logs can therefore store either an Auth ID or a name; the dashboard resolves IDs through the profile and displays names directly.

Only the author can read the separate city record through the app. It contains the chat ID, GeoNames ID, city name, region code and country code. Deleting a chat removes its city record. If device location fails, including when permission is declined, the only fallback is a single non-canceled Going event on the active team whose title matches the saved location and whose actual time window includes the logged chat time. Its Location or Address must contain a valid decimal coordinate pair. The source is recorded as device or event. No profile city, text geocoding or default pins are used. The map helper groups recognized records at public city centers. It skips missing or unknown IDs. GPS accuracy worse than 10 km or a nearest settlement over 50 km away leaves the chat unmapped.

City data from [GeoNames cities500](https://download.geonames.org/export/dump/), December 11, 2026, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Selected columns, rounded city centers, excluded former settlements and subdivisions. Run `node --test tests/chat-locality.mjs` to check the lookup and map filtering.

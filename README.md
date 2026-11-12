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

For existing projects, run the updated `supabase-schema.sql` in the SQL editor to enable role-restricted account setup status in team rosters, the private NeedGod.net group category, country information for groups, and the cross-group witness summary and chat-detail RPCs. The category is only readable and editable by system admins. Group countries can be set on creation or changed by a system admin. All signed-in users can view the rolling 24-hour witness names, group countries, chat counts, and individual chats across groups. Accounts whose last sign-in and creation match to the second are marked as not set up.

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

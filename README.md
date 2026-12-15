# Meridian Kanban

Single shared board with email-link access. Verified visitors can view the board; the account registered in `board_owners` can edit it. Board visits are logged by verified user and time.

# Supabase setup

1. Add the project URL and publishable key to `frontend/.env.local` as `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
2. The current Supabase project already has the board tables and policies. For a new project only, run `supabase/migrations/202612120001_initial_board.sql` once in the Supabase SQL Editor. Alternatively, `npm run db:migrate` uses a private `NEXT_CONNECTION_STRING` from `.env.local`.
3. In Supabase Authentication URL Configuration, set the production Site URL and add its `/auth/callback` URL to Redirect URLs. For local development, allow `http://localhost:3000/auth/callback` and `http://127.0.0.1:3000/auth/callback`. Request and open each sign-in link from the same browser origin.
4. Add the owner account's Auth user ID to `board_owners` using Supabase SQL Editor:

   ```sql
   insert into public.board_owners (user_id)
   values ('YOUR_AUTH_USER_ID')
   on conflict do nothing;
   ```

The sign-in screen limits requests to 7 per email per browser in a rolling hour. Supabase's built-in email sender has a separate project-wide limit of 2 emails per hour and only sends to organization members. Custom SMTP is configured in Supabase Authentication settings; see [Supabase custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp). Set the project email quota to 7 per hour if desired; this is a project-wide quota.

The database connection string and any secret key must never use a `NEXT_PUBLIC_` variable. Supabase row-level security enforces read-only visitor access.

## Run

```bash
npm install
npm run dev
```

## Client handoff

The app is not deployed publicly yet. On the hosting provider, set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, then set Supabase's Site URL to the deployed site origin and add `<site-origin>/auth/callback` to Redirect URLs. Keep the database connection string and provider API keys out of `NEXT_PUBLIC_` variables.

Confirm the client's owner account is present in `public.board_owners`. To add it, copy the account ID from Supabase Authentication > Users and run the owner insert above in SQL Editor. The client can then use the deployed site URL.

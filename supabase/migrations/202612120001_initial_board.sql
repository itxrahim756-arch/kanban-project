create table public.board_columns (
  id text primary key,
  title text not null check (char_length(trim(title)) between 1 and 40),
  position integer not null unique
);

create table public.board_cards (
  id text primary key,
  column_id text not null references public.board_columns (id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 160),
  details text not null default '',
  assignee text not null check (char_length(trim(assignee)) between 1 and 100),
  position integer not null
);

create index board_cards_column_position_idx
  on public.board_cards (column_id, position);

create table public.board_owners (
  user_id uuid primary key references auth.users (id) on delete cascade
);

create table public.board_views (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  email text not null,
  session_id uuid not null,
  viewed_at timestamptz not null default now(),
  unique (user_id, session_id)
);

alter table public.board_columns enable row level security;
alter table public.board_cards enable row level security;
alter table public.board_owners enable row level security;
alter table public.board_views enable row level security;

revoke all on public.board_columns, public.board_cards, public.board_owners, public.board_views from anon;
revoke all on public.board_columns, public.board_cards, public.board_owners, public.board_views from authenticated;
grant select on public.board_columns, public.board_cards, public.board_views to authenticated;
grant update (title) on public.board_columns to authenticated;
grant insert, update, delete on public.board_cards to authenticated;
grant insert on public.board_views to authenticated;

create function public.is_board_owner()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.board_owners where user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_board_owner() from public, anon;
grant execute on function public.is_board_owner() to authenticated;

create policy "Authenticated users can view columns"
  on public.board_columns for select to authenticated using (true);
create policy "Owners can rename columns"
  on public.board_columns for update to authenticated
  using ((select public.is_board_owner()))
  with check ((select public.is_board_owner()));

create policy "Authenticated users can view cards"
  on public.board_cards for select to authenticated using (true);
create policy "Owners can manage cards"
  on public.board_cards for all to authenticated
  using ((select public.is_board_owner()))
  with check ((select public.is_board_owner()));

create policy "Users can log their own board views"
  on public.board_views for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and email = (select auth.jwt() ->> 'email')
  );
create policy "Owners can review board views"
  on public.board_views for select to authenticated
  using ((select public.is_board_owner()));
create policy "Users can review their own board views"
  on public.board_views for select to authenticated
  using (user_id = (select auth.uid()));

insert into public.board_columns (id, title, position) values
  ('col-backlog', 'Backlog', 0),
  ('col-planned', 'Planned', 1),
  ('col-in-progress', 'In Progress', 2),
  ('col-in-review', 'In Review', 3),
  ('col-done', 'Done', 4);

insert into public.board_cards (id, column_id, title, details, assignee, position) values
  ('card-1', 'col-backlog', 'Audit customer onboarding drop-off', 'Review week-one funnel telemetry and pinpoint the top two friction steps.', 'Maya Lin', 0),
  ('card-2', 'col-backlog', 'Draft Q4 API rate-limit policy', 'Define tier thresholds and burst allowances for enterprise workspaces.', 'Daniel Park', 1),
  ('card-3', 'col-planned', 'Redesign workspace billing summary', 'Clarify seat counts, upcoming renewal dates, and invoice download links.', 'Sofia Alvarez', 0),
  ('card-4', 'col-planned', 'Consolidate notification preferences', 'Group email and in-app alerts into a single clean settings matrix.', 'Liam O''Connor', 1),
  ('card-5', 'col-in-progress', 'Migrate reporting queries to read replica', 'Shift heavy dashboard aggregations off the primary database cluster.', 'Priya Nair', 0),
  ('card-6', 'col-in-progress', 'Build role-based export permissions', 'Restrict CSV and audit log downloads to workspace administrators.', 'Daniel Park', 1),
  ('card-7', 'col-in-review', 'Refine keyboard navigation on data tables', 'Verify focus rings and arrow-key row traversal across major browsers.', 'Maya Lin', 0),
  ('card-8', 'col-in-review', 'Standardize empty-state illustrations', 'Apply unified monochrome line artwork and concise helper copy.', 'Sofia Alvarez', 1),
  ('card-9', 'col-done', 'Publish design system spacing tokens', 'Roll out updated 4px scale and surface elevation variables across apps.', 'Liam O''Connor', 0);

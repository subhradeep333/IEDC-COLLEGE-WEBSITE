-- =============================================================================
-- IEDC Hardware Lab — Supabase PostgreSQL Schema & Row Level Security (RLS)
-- Run this script once in: Supabase Dashboard -> SQL Editor -> New Query
-- =============================================================================

-- 1. Tables
create table if not exists public.users (
  uid uuid primary key references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 100),
  email text not null check (char_length(email) between 3 and 160),
  department text not null default 'ECE' check (char_length(department) between 1 and 120),
  batch_year integer not null default 2027 check (batch_year between 2020 and 2040),
  role text not null default 'Student Builder' check (char_length(role) between 1 and 80),
  account_type text not null default 'student' check (account_type in ('student', 'faculty')),
  faculty_approved boolean not null default false,
  focus text not null default '',
  github_url text not null default '',
  linkedin_url text not null default '',
  avatar_url text not null default '',
  college_id_number text not null default '',
  id_card_image text not null default '',
  id_verification_status text not null default 'Not Submitted'
    check (id_verification_status in ('Not Submitted', 'Pending Review', 'Verified', 'Rejected')),
  id_verification_note text not null default '',
  clearance_level text not null default 'Orientation Pending',
  saved_slugs jsonb not null default '[]'::jsonb,
  saved_notes jsonb not null default '{}'::jsonb,
  joined_at text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.member_directory (
  uid uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  department text not null default 'ECE',
  batch_year integer not null default 2027,
  role text not null default 'Student Builder',
  account_type text not null default 'student',
  faculty_approved boolean not null default false,
  github_url text not null default '',
  avatar_url text not null default '',
  clearance_level text not null default 'Orientation Pending',
  id_verification_status text not null default 'Not Submitted',
  updated_at timestamptz not null default now()
);

create table if not exists public.projects (
  slug text primary key check (slug ~ '^[a-z0-9-]+$' and char_length(slug) between 1 and 160),
  tracking_id text not null check (char_length(tracking_id) between 1 and 60),
  tracking_status text not null default 'Pending Review'
    check (tracking_status in ('Pending Review', 'Approved', 'Rejected', 'Published')),
  project_type text not null default 'normal' check (project_type in ('normal', 'commercial')),
  title text not null check (char_length(title) between 1 and 140),
  tagline text not null check (char_length(tagline) between 1 and 240),
  domain text not null check (char_length(domain) between 1 and 60),
  year integer not null default 2026 check (year between 2020 and 2040),
  semester text not null default 'S6 · IEDC' check (char_length(semester) between 1 and 40),
  status text not null default 'Prototype' check (status in ('Prototype', 'Deployed', 'Award Winner')),
  primary_platform text not null check (char_length(primary_platform) between 1 and 120),
  cover_image text not null,
  gallery_images jsonb not null default '[]'::jsonb,
  problem_statement text not null check (char_length(problem_statement) between 1 and 2000),
  architecture_summary text not null check (char_length(architecture_summary) between 1 and 2000),
  lessons_learned text not null default '',
  key_specs jsonb not null default '[]'::jsonb,
  bom jsonb not null default '[]'::jsonb,
  team jsonb not null default '[]'::jsonb,
  tagged_member_uids jsonb not null default '[]'::jsonb,
  mentor text not null default 'IEDC Bench Review Queue',
  links jsonb not null default '{}'::jsonb,
  author_uid uuid not null references auth.users(id) on delete cascade,
  author_name text not null check (char_length(author_name) between 1 and 100),
  product jsonb,
  academic_review jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.site_settings (
  id text primary key,
  banner jsonb not null default '{"enabled":false,"tone":"info","message":"","ctaLabel":"","href":""}'::jsonb,
  featured_slug text not null default '',
  selected_slugs jsonb not null default '[]'::jsonb,
  hidden_builtin_slugs jsonb not null default '[]'::jsonb,
  project_overrides jsonb not null default '{}'::jsonb,
  lab_bay_statuses jsonb not null default '{}'::jsonb,
  submissions_open boolean not null default true,
  bookings_open boolean not null default true,
  updated_by text not null default '',
  updated_at timestamptz not null default now()
);

insert into public.site_settings (id)
values ('global')
on conflict (id) do nothing;

create table if not exists public.product_orders (
  id text primary key,
  slug text not null,
  sku text not null default '',
  product_title text not null,
  buyer_uid uuid not null references auth.users(id) on delete cascade,
  buyer_name text not null,
  buyer_email text not null,
  quantity integer not null default 1 check (quantity >= 1),
  unit_price_inr numeric not null default 0,
  total_inr numeric not null default 0,
  shipping_note text not null default '',
  status text not null default 'Pending' check (status in ('Pending', 'Confirmed', 'Dispatched', 'Cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.faculty_allowlist (
  email text primary key,
  created_at timestamptz not null default now()
);

create table if not exists public.admin_allowlist (
  email text primary key,
  created_at timestamptz not null default now()
);

insert into public.admin_allowlist (email)
values ('subradeeproychowdhury@gmail.com')
on conflict (email) do nothing;

-- 2. Security Helper Functions
create or replace function public.is_developer_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    lower(auth.jwt() ->> 'email') = 'subradeeproychowdhury@gmail.com'
    or exists (
      select 1 from public.admin_allowlist a
      where lower(a.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
    ),
    false
  );
$$;

create or replace function public.is_approved_faculty()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.users u
    where u.uid = auth.uid()
      and u.account_type = 'faculty'
      and u.faculty_approved = true
  );
$$;

-- 3. Enable Row Level Security
alter table public.users enable row level security;
alter table public.member_directory enable row level security;
alter table public.projects enable row level security;
alter table public.site_settings enable row level security;
alter table public.product_orders enable row level security;
alter table public.faculty_allowlist enable row level security;
alter table public.admin_allowlist enable row level security;

-- 4. RLS Policies: users
drop policy if exists "users_select" on public.users;
create policy "users_select" on public.users
  for select using (
    auth.uid() = uid or public.is_approved_faculty() or public.is_developer_admin()
  );

drop policy if exists "users_insert" on public.users;
create policy "users_insert" on public.users
  for insert with check (
    auth.uid() = uid or public.is_developer_admin()
  );

drop policy if exists "users_update" on public.users;
create policy "users_update" on public.users
  for update
  to authenticated
  using (
    (select auth.uid()) = uid
    or public.is_approved_faculty()
    or public.is_developer_admin()
  )
  with check (
    public.is_developer_admin()
    or public.is_approved_faculty()
    or (
      (select auth.uid()) = uid
      and faculty_approved = false
      and id_verification_status in ('Not Submitted', 'Pending Review')
    )
  );

drop policy if exists "users_delete" on public.users;
create policy "users_delete" on public.users
  for delete using (public.is_developer_admin());

-- 5. RLS Policies: member_directory (publicly readable)
drop policy if exists "member_directory_select" on public.member_directory;
create policy "member_directory_select" on public.member_directory
  for select using (true);

drop policy if exists "member_directory_upsert" on public.member_directory;
create policy "member_directory_upsert" on public.member_directory
  for all using (
    auth.uid() = uid or public.is_approved_faculty() or public.is_developer_admin()
  )
  with check (
    auth.uid() = uid or public.is_approved_faculty() or public.is_developer_admin()
  );

-- 6. RLS Policies: projects (publicly readable, registered students create, author/admin update/delete)
drop policy if exists "projects_select" on public.projects;
create policy "projects_select" on public.projects
  for select using (true);

drop policy if exists "projects_insert" on public.projects;
create policy "projects_insert" on public.projects
  for insert with check (
    auth.uid() = author_uid
    and (
      public.is_developer_admin()
      or (
        not exists (
          select 1 from public.users u
          where u.uid = auth.uid() and u.account_type = 'faculty'
        )
        and tracking_status = 'Pending Review'
      )
    )
  );

drop policy if exists "projects_update" on public.projects;
create policy "projects_update" on public.projects
  for update
  to authenticated
  using (
    public.is_developer_admin()
    or public.is_approved_faculty()
    or (select auth.uid()) = author_uid
  )
  with check (
    public.is_developer_admin()
    or public.is_approved_faculty()
    or (
      (select auth.uid()) = author_uid
      and tracking_status = 'Pending Review'
    )
  );

drop policy if exists "projects_delete" on public.projects;
create policy "projects_delete" on public.projects
  for delete using (
    public.is_developer_admin() or auth.uid() = author_uid
  );

-- 7. RLS Policies: site_settings
drop policy if exists "site_settings_select" on public.site_settings;
create policy "site_settings_select" on public.site_settings
  for select using (true);

drop policy if exists "site_settings_write" on public.site_settings;
create policy "site_settings_write" on public.site_settings
  for all using (
    public.is_developer_admin() or public.is_approved_faculty()
  )
  with check (
    public.is_developer_admin() or public.is_approved_faculty()
  );

-- 8. RLS Policies: product_orders
drop policy if exists "product_orders_select" on public.product_orders;
create policy "product_orders_select" on public.product_orders
  for select using (
    auth.uid() = buyer_uid or public.is_approved_faculty() or public.is_developer_admin()
  );

drop policy if exists "product_orders_insert" on public.product_orders;
create policy "product_orders_insert" on public.product_orders
  for insert with check (auth.uid() = buyer_uid);

drop policy if exists "product_orders_update" on public.product_orders;
create policy "product_orders_update" on public.product_orders
  for update using (
    auth.uid() = buyer_uid or public.is_approved_faculty() or public.is_developer_admin()
  );

drop policy if exists "product_orders_delete" on public.product_orders;
create policy "product_orders_delete" on public.product_orders
  for delete using (
    auth.uid() = buyer_uid or public.is_developer_admin()
  );

-- 9. RLS Policies: allowlists
drop policy if exists "faculty_allowlist_read" on public.faculty_allowlist;
create policy "faculty_allowlist_read" on public.faculty_allowlist
  for select using (auth.uid() is not null);

drop policy if exists "faculty_allowlist_write" on public.faculty_allowlist;
create policy "faculty_allowlist_write" on public.faculty_allowlist
  for all using (public.is_developer_admin())
  with check (public.is_developer_admin());

drop policy if exists "admin_allowlist_read" on public.admin_allowlist;
create policy "admin_allowlist_read" on public.admin_allowlist
  for select using (auth.uid() is not null);

drop policy if exists "admin_allowlist_write" on public.admin_allowlist;
create policy "admin_allowlist_write" on public.admin_allowlist
  for all using (public.is_developer_admin())
  with check (public.is_developer_admin());

-- 10. Enable Realtime
alter publication supabase_realtime add table public.projects;
alter publication supabase_realtime add table public.site_settings;
alter publication supabase_realtime add table public.member_directory;
alter publication supabase_realtime add table public.users;
alter publication supabase_realtime add table public.product_orders;

-- 11. Auto-create public.users & public.member_directory on auth.users signup
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_email text := lower(coalesce(new.email, ''));
  v_name text := left(coalesce(nullif(trim(v_meta->>'full_name'), ''), nullif(trim(v_meta->>'name'), ''), split_part(v_email, '@', 1), 'Lab Member'), 100);
  v_account_type text := case when v_meta->>'accountType' = 'faculty' then 'faculty' else 'student' end;
  v_dept text := left(coalesce(nullif(trim(v_meta->>'department'), ''), 'Electronics & Communication Engineering (ECE)'), 120);
  v_role text := left(coalesce(nullif(trim(v_meta->>'role'), ''), case when v_account_type = 'faculty' then 'Faculty Mentor' else 'Student Builder' end), 80);
  v_batch integer := coalesce(nullif(v_meta->>'batchYear', '')::integer, case when v_account_type = 'faculty' then 2024 else 2027 end);
  v_avatar text := coalesce(nullif(trim(v_meta->>'avatar_url'), ''), nullif(trim(v_meta->>'picture'), ''), '');
  v_college_id text := left(coalesce(nullif(trim(v_meta->>'collegeIdNumber'), ''), ''), 40);
  v_now timestamptz := now();
begin
  if v_batch < 2020 or v_batch > 2040 then
    v_batch := 2027;
  end if;

  insert into public.users (
    uid, name, email, department, batch_year, role, account_type, faculty_approved,
    avatar_url, college_id_number, id_verification_status, clearance_level, joined_at, created_at, updated_at
  )
  values (
    new.id, v_name, v_email, v_dept, v_batch, v_role, v_account_type, false,
    v_avatar, v_college_id, 'Not Submitted', 'Orientation Pending', to_char(v_now, 'YYYY-MM-DD'), v_now, v_now
  )
  on conflict (uid) do nothing;

  insert into public.member_directory (
    uid, name, department, batch_year, role, account_type, faculty_approved,
    avatar_url, clearance_level, id_verification_status, updated_at
  )
  values (
    new.id, v_name, v_dept, v_batch, v_role, v_account_type, false,
    v_avatar, 'Orientation Pending', 'Not Submitted', v_now
  )
  on conflict (uid) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

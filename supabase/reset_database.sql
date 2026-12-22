-- =============================================================================
-- IEDC Hardware Lab — Full Database Reset
-- Run this in: Supabase Dashboard -> SQL Editor -> New Query
-- Deletes all user, project, order, directory, and auth data, and resets site_settings.
-- =============================================================================

truncate table
  public.product_orders,
  public.projects,
  public.member_directory,
  public.users,
  public.faculty_allowlist
restart identity cascade;

-- Reset site_settings to clean defaults
truncate table public.site_settings restart identity;
insert into public.site_settings (id) values ('global');

-- Reset admin_allowlist to default developer admin
truncate table public.admin_allowlist restart identity;
insert into public.admin_allowlist (email)
values ('subradeeproychowdhury@gmail.com')
on conflict (email) do nothing;

-- Remove all registered Supabase Auth accounts
delete from auth.users;

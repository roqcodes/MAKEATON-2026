-- AgriGrid Supabase Cleanup Script
-- Run this in Supabase Dashboard → SQL Editor.
--
-- Section A is safe to run immediately.
-- Section B checks whether anything still uses legacy columns / unused tables.
-- Section C is commented out so you never accidentally drop data before checking.

-- =============================================================================
-- SECTION A: Remove unwanted bulk fallback Unsplash URLs (safe immediately)
-- =============================================================================
update public.assets
set image_url = null
where image_url in (
  'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1416879595882-3373a0480b5b?auto=format&fit=crop&w=800&q=80'
);

-- =============================================================================
-- SECTION B: Verify counts before dropping legacy columns or unused tables
-- =============================================================================
select 'assets.image_data_url' as target, count(*) as rows_with_data
  from public.assets where image_data_url is not null and image_data_url <> ''
union all
select 'customers.photo_data_url', count(*)
  from public.customers where photo_data_url is not null and photo_data_url <> ''
union all
select 'employees.avatar_data_url', count(*)
  from public.employees where avatar_data_url is not null and avatar_data_url <> ''
union all
select 'public.operator_compensation', count(*)
  from public.operator_compensation
union all
select 'public.external_capacity_providers', count(*)
  from public.external_capacity_providers
union all
select 'public.price_quote_lines', count(*)
  from public.price_quote_lines;

-- =============================================================================
-- SECTION C: Drop unused tables & legacy base64 columns
-- Only uncomment and run AFTER Section B returns 0 rows for each target!
-- =============================================================================

-- 1. Drop superseded / unused tables:
-- drop table if exists public.operator_compensation;
-- drop table if exists public.external_capacity_providers;
-- drop table if exists public.price_quote_lines;

-- 2. Drop legacy base64 image columns (also update list_mobile_fleet RPC first):
-- alter table public.customers drop column if exists photo_data_url;
-- alter table public.employees drop column if exists avatar_data_url;
-- alter table public.assets drop column if exists image_data_url;

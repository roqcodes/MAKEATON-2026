-- Move base64 image columns (*_data_url) to Supabase Storage URLs/paths.
-- Existing *_data_url columns are kept temporarily for backwards-compatible
-- reads until all rows are migrated and columns are dropped.

alter table public.customers
  add column if not exists photo_url text;

alter table public.employees
  add column if not exists avatar_url text;

comment on column public.customers.photo_url is 'Public Supabase Storage URL (customer-photos bucket); replaces photo_data_url';
comment on column public.employees.avatar_url is 'Optional Storage URL for employee avatar alongside avatar_storage_path; replaces avatar_data_url';

-- Public bucket for fleet & tool images (read by both ERP and farmer mobile app).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'asset-images',
  'asset-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do nothing;

-- Public bucket for customer / farmer profile photos.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'customer-photos',
  'customer-photos',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do nothing;

-- Org-scoped write/update/delete policies (paths start with {organization_id}/...).
create policy asset_images_insert on storage.objects for insert to authenticated
with check (
  bucket_id = 'asset-images'
  and (storage.foldername(name))[1]::uuid in (select public.user_org_ids())
);

create policy asset_images_update on storage.objects for update to authenticated
using (
  bucket_id = 'asset-images'
  and (storage.foldername(name))[1]::uuid in (select public.user_org_ids())
);

create policy asset_images_delete on storage.objects for delete to authenticated
using (
  bucket_id = 'asset-images'
  and (storage.foldername(name))[1]::uuid in (select public.user_org_ids())
);

create policy customer_photos_insert on storage.objects for insert to authenticated
with check (
  bucket_id = 'customer-photos'
  and (storage.foldername(name))[1]::uuid in (select public.user_org_ids())
);

create policy customer_photos_update on storage.objects for update to authenticated
using (
  bucket_id = 'customer-photos'
  and (storage.foldername(name))[1]::uuid in (select public.user_org_ids())
);

create policy customer_photos_delete on storage.objects for delete to authenticated
using (
  bucket_id = 'customer-photos'
  and (storage.foldername(name))[1]::uuid in (select public.user_org_ids())
);

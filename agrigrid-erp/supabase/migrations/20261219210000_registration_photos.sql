-- Optional registration photos (data URLs until dedicated object storage URLs are wired)

alter table public.customers
  add column if not exists photo_data_url text;

alter table public.assets
  add column if not exists image_data_url text;
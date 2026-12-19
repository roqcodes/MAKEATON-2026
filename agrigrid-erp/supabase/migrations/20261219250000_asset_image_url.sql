alter table public.assets
  add column if not exists image_url text;

comment on column public.assets.image_url is 'Public https image for ERP + mobile; prefer over image_data_url';
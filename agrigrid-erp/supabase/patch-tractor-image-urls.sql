-- Optional: give existing tractors a normal https photo (mobile ignores base64 paste blobs).

alter table public.assets
  add column if not exists image_url text;

update public.assets
set image_url = 'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?auto=format&fit=crop&w=800&q=80'
where kind in ('tractor', 'harvester')
  and (image_url is null or image_url = '')
  and coalesce(image_data_url, '') like 'data:image/%';

update public.assets
set image_url = 'https://images.unsplash.com/photo-1416879595882-3373a0480b5b?auto=format&fit=crop&w=800&q=80'
where kind = 'tool'
  and (image_url is null or image_url = '')
  and coalesce(image_data_url, '') like 'data:image/%';
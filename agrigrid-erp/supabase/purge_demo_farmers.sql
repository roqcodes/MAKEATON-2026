-- Wipe fictional Dharti seed *people and their activity*.
-- Keeps the organization, service catalogue, and fleet so the yard can still take bookings.
-- Do not re-run agrigrid-erp/supabase/seed.sql after this.
-- Paste into the Supabase SQL editor.

begin;

-- Child rows that reference the demo farmers (Rajesh, Meena, Vijay).
delete from public.invoice_items
where invoice_id in (
  select id from public.invoices
  where customer_id in (
    select id from public.customers
    where email in ('rajesh@agrigrid.dev', 'meena@agrigrid.dev', 'vijay@agrigrid.dev')
       or id in (
         'f1000001-0000-4000-8000-000000000001',
         'f1000001-0000-4000-8000-000000000002',
         'f1000001-0000-4000-8000-000000000003'
       )
  )
);

delete from public.invoices
where customer_id in (
  select id from public.customers
  where email in ('rajesh@agrigrid.dev', 'meena@agrigrid.dev', 'vijay@agrigrid.dev')
     or id in (
       'f1000001-0000-4000-8000-000000000001',
       'f1000001-0000-4000-8000-000000000002',
       'f1000001-0000-4000-8000-000000000003'
     )
);

delete from public.work_orders
where booking_id in (
  select id from public.bookings
  where customer_id in (
    select id from public.customers
    where email in ('rajesh@agrigrid.dev', 'meena@agrigrid.dev', 'vijay@agrigrid.dev')
       or id in (
         'f1000001-0000-4000-8000-000000000001',
         'f1000001-0000-4000-8000-000000000002',
         'f1000001-0000-4000-8000-000000000003'
       )
  )
);

delete from public.payments
where customer_id in (
  select id from public.customers
  where email in ('rajesh@agrigrid.dev', 'meena@agrigrid.dev', 'vijay@agrigrid.dev')
     or id in (
       'f1000001-0000-4000-8000-000000000001',
       'f1000001-0000-4000-8000-000000000002',
       'f1000001-0000-4000-8000-000000000003'
     )
);

delete from public.bookings
where customer_id in (
  select id from public.customers
  where email in ('rajesh@agrigrid.dev', 'meena@agrigrid.dev', 'vijay@agrigrid.dev')
     or id in (
       'f1000001-0000-4000-8000-000000000001',
       'f1000001-0000-4000-8000-000000000002',
       'f1000001-0000-4000-8000-000000000003'
     )
)
or id in (
  'b1000001-0000-4000-8000-000000000101',
  'b1000001-0000-4000-8000-000000000102'
);

delete from public.fields
where customer_id in (
  select id from public.customers
  where email in ('rajesh@agrigrid.dev', 'meena@agrigrid.dev', 'vijay@agrigrid.dev')
     or id in (
       'f1000001-0000-4000-8000-000000000001',
       'f1000001-0000-4000-8000-000000000002',
       'f1000001-0000-4000-8000-000000000003'
     )
)
or id in (
  'fd100001-0000-4000-8000-000000000001',
  'fd100001-0000-4000-8000-000000000002'
);

delete from public.enquiries
where customer_id in (
  select id from public.customers
  where email in ('rajesh@agrigrid.dev', 'meena@agrigrid.dev', 'vijay@agrigrid.dev')
     or id in (
       'f1000001-0000-4000-8000-000000000001',
       'f1000001-0000-4000-8000-000000000002',
       'f1000001-0000-4000-8000-000000000003'
     )
);

delete from public.customers
where email in ('rajesh@agrigrid.dev', 'meena@agrigrid.dev', 'vijay@agrigrid.dev')
   or id in (
     'f1000001-0000-4000-8000-000000000001',
     'f1000001-0000-4000-8000-000000000002',
     'f1000001-0000-4000-8000-000000000003'
   );

commit;

-- Also clear the app's local cache: sign out, then uninstall or clear AgriGrid storage
-- (old bookings/fields were saved on the phone).

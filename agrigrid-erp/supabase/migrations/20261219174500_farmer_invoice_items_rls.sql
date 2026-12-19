-- Farmer mobile: read invoice line items for owned invoices.

alter table public.invoice_items enable row level security;

create policy farmer_invoice_items_select on public.invoice_items
  for select to authenticated
  using (
    invoice_id in (
      select id from public.invoices
      where customer_id in (select public.current_farmer_customer_ids())
    )
  );

create policy org_invoice_items_member on public.invoice_items
  for all to authenticated
  using (organization_id in (select public.user_org_ids()))
  with check (organization_id in (select public.user_org_ids()));
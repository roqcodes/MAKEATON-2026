-- organization_members.members_read required user_org_ids(), which queries the same
-- table under RLS — so new members could not see their row until this policy exists.

create policy members_read_own on public.organization_members
  for select to authenticated
  using (user_id = (select auth.uid()));
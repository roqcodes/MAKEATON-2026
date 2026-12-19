import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function OrgAccessRequired({ email }: { email?: string | null }) {
  const emailFilter = email?.trim() ? `'${email.trim().replace(/'/g, "''")}'` : "'your-email@example.com'";

  return (
    <div className="mx-auto max-w-2xl p-6">
      <Card>
        <CardHeader>
          <CardTitle>Organization access required</CardTitle>
          <CardDescription>
            You are signed in, but this account is not linked to Dharti Agri Rentals yet.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            In the Supabase SQL editor, run the membership script using the same email you sign in with.
          </p>
          <pre className="overflow-x-auto rounded-xl bg-muted p-4 text-xs leading-relaxed">
{`drop policy if exists members_read_own on public.organization_members;
create policy members_read_own on public.organization_members
  for select to authenticated
  using (user_id = (select auth.uid()));

insert into public.organization_members (organization_id, user_id, role, is_active)
select
  'a1111111-1111-4111-8111-111111111111',
  id,
  'owner',
  true
from auth.users
where email = ${emailFilter}
on conflict (organization_id, user_id) do update
set role = excluded.role, is_active = true;`}
          </pre>
          <div className="flex flex-wrap gap-3">
            <Button variant="harvest" nativeButton={false} render={<Link href="/overview" />}>
              Try again
            </Button>
            <Button variant="outline" nativeButton={false} render={<Link href="/login" />}>
              Back to sign in
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
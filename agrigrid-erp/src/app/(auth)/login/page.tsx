import Link from "next/link";

import { PageHeader } from "@/components/erp/page-header";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
export default function LoginPage() {
  const configured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );

  return (
    <div className="flex min-h-svh flex-col bg-canvas">
      <PageHeader
        title="Sign in"
        description="Authenticate with Supabase Auth. Until credentials are configured, continue with demo navigation from the ERP shell."
        crumbs={[{ label: "Auth" }, { label: "Sign in" }]}
      />
      <div className="flex flex-1 items-start justify-center p-6">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>Organization access</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {!configured ? (
              <Alert>
                <AlertTitle>Supabase not configured</AlertTitle>
                <AlertDescription>
                  Copy <code className="text-xs">.env.example</code> to <code className="text-xs">.env.local</code>{" "}
                  and set <code className="text-xs">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
                  <code className="text-xs">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>. Wire the form to{" "}
                  <code className="text-xs">signInWithPassword</code> in Phase 07.
                </AlertDescription>
              </Alert>
            ) : null}
            <form className="flex flex-col gap-3" action="#">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="email">Email</Label>
                <Input id="email" name="email" type="email" placeholder="manager@dharti.demo" disabled />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="password">Password</Label>
                <Input id="password" name="password" type="password" disabled />
              </div>
              <Button type="submit" disabled className="w-full">
                Sign in (Phase 07)
              </Button>
            </form>
            <Button variant="outline" render={<Link href="/overview" />}>
              Continue to demo ERP
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
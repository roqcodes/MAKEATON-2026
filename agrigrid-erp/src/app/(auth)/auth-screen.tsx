"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Tractor } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { siteConfig } from "@/config/site";
import { canAccessPath, homeForRole, usesOperatorApp } from "@/lib/auth/rbac";
import type { OrgRole } from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

type Mode = "sign-in" | "register";

const POINTS = [
  "Farmers, fields, and bookings in one record",
  "Machines and operators scheduled without conflicts",
  "Jobs, invoices, and balances that stay after refresh",
];

function safeNext(value: string | null): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return "/overview";
  return value;
}

export function AuthScreen({ initialMode = "sign-in" }: { initialMode?: Mode }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = safeNext(searchParams.get("next"));
  const configured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );

  const [mode, setMode] = React.useState<Mode>(initialMode);
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [confirm, setConfirm] = React.useState("");
  const [formKey, setFormKey] = React.useState(0);
  const [showPassword, setShowPassword] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  const register = mode === "register";

  function switchMode(next: Mode) {
    setMode(next);
    setError(null);
    setNotice(null);
    setConfirm("");
    setFormKey((key) => key + 1);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!configured || submitting) return;
    setError(null);
    setNotice(null);

    const form = e.currentTarget;
    const data = new FormData(form);
    const emailValue = String(data.get("email") ?? email).trim();
    const passwordValue = String(data.get("password") ?? password);
    const nameValue = String(data.get("name") ?? name).trim();
    const confirmValue = String(data.get("confirm") ?? confirm);

    if (!emailValue) {
      setError("Enter your email address.");
      return;
    }
    if (!passwordValue) {
      setError("Enter your password.");
      return;
    }

    if (register) {
      if (nameValue.length < 2) {
        setError("Enter the name your team should see.");
        return;
      }
      if (passwordValue.length < 8) {
        setError("Use at least 8 characters for the password.");
        return;
      }
      if (passwordValue !== confirmValue) {
        setError("The passwords do not match.");
        return;
      }
    }

    setSubmitting(true);
    try {
      const supabase = createClient();
      if (register) {
        const { data, error: authErr } = await supabase.auth.signUp({
          email: emailValue,
          password: passwordValue,
          options: { data: { full_name: nameValue } },
        });
        if (authErr) {
          setError(authErr.message);
          return;
        }
        if (!data.session) {
          setNotice("Account created. Confirm the email, then sign in.");
          setMode("sign-in");
          setPassword("");
          setConfirm("");
          setFormKey((key) => key + 1);
          return;
        }
      } else {
        const { error: authErr } = await supabase.auth.signInWithPassword({
          email: emailValue,
          password: passwordValue,
        });
        if (authErr) {
          setEmail(emailValue);
          setFormKey((key) => key + 1);
          setError(authErr.message);
          return;
        }
      }

      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        const { data: membershipRow } = await supabase
          .from("organization_members")
          .select("organization_id, role")
          .eq("user_id", user.id)
          .eq("is_active", true)
          .maybeSingle();
        const membership = membershipRow as { organization_id: string; role: string } | null;
        if (!membership) {
          setEmail(emailValue);
          setFormKey((key) => key + 1);
          setError(
            "Signed in, but this account is not linked to an organization yet. Run supabase/link_staff_user.sql in the Supabase SQL editor, then sign in again.",
          );
          return;
        }
        const role = String(membership.role) as OrgRole;
        const destination =
          canAccessPath(role, nextPath) ? nextPath : homeForRole(role);
        router.push(usesOperatorApp(role) && !nextPath.startsWith("/ops") ? homeForRole(role) : destination);
        router.refresh();
        return;
      }

      router.push(nextPath);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to continue.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid min-h-svh bg-background lg:grid-cols-[minmax(0,1.05fr)_minmax(22rem,32rem)]">
      <section className="relative hidden flex-col justify-between overflow-hidden px-10 py-12 text-primary-foreground lg:flex xl:px-16">
        <div className="absolute inset-0 bg-primary" aria-hidden />
        <div className="relative flex items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-2xl bg-primary-foreground/15">
            <Tractor className="size-6" aria-hidden />
          </span>
          <div>
            <p className="font-display text-lg font-semibold tracking-tight">{siteConfig.name}</p>
            <p className="text-sm text-primary-foreground/80">Equipment rental operations</p>
          </div>
        </div>
        <div className="relative max-w-lg">
          <h1 className="font-display text-4xl font-semibold leading-tight tracking-tight xl:text-5xl">
            Run the yard from the first enquiry to the last payment.
          </h1>
          <ul className="mt-8 space-y-3 text-sm text-primary-foreground/85">
            {POINTS.map((point) => (
              <li key={point} className="flex gap-3">
                <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-harvest" aria-hidden />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-primary-foreground/70">
          Staff accounts stay inside your organization.
        </p>
      </section>

      <main className="flex items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <span className="flex size-10 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
              <Tractor className="size-5" aria-hidden />
            </span>
            <div>
              <p className="font-display text-lg font-semibold tracking-tight">{siteConfig.name}</p>
              <p className="text-sm text-muted-foreground">Equipment rental operations</p>
            </div>
          </div>

          <div className="rounded-2xl border border-border/70 bg-canvas p-6 shadow-soft sm:p-8">
            <div
              className="grid grid-cols-2 rounded-xl bg-muted p-1"
              role="tablist"
              aria-label="Account"
            >
              {(
                [
                  ["sign-in", "Sign in"],
                  ["register", "Create account"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  role="tab"
                  aria-selected={mode === value}
                  className={cn(
                    "h-9 rounded-lg text-sm font-medium transition-colors",
                    mode === value
                      ? "bg-canvas text-foreground shadow-soft"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                  onClick={() => switchMode(value)}
                >
                  {label}
                </button>
              ))}
            </div>

            <h2 className="mt-6 font-display text-2xl font-semibold tracking-tight">
              {register ? "Create your account" : "Welcome back"}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {register
                ? "Use the email your organization will recognize."
                : "Sign in to continue with your organization."}
            </p>

            {!configured ? (
              <Alert variant="destructive" className="mt-5">
                <AlertTitle>Sign-in is unavailable</AlertTitle>
                <AlertDescription>
                  The application is missing its Supabase connection settings.
                </AlertDescription>
              </Alert>
            ) : null}

            {error ? (
              <Alert variant="destructive" className="mt-5" id="auth-error">
                <AlertTitle>{register ? "Could not create the account" : "Could not sign in"}</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            ) : null}

            {notice ? (
              <Alert className="mt-5">
                <AlertTitle>Check your email</AlertTitle>
                <AlertDescription>{notice}</AlertDescription>
              </Alert>
            ) : null}

            <form key={formKey} className="mt-6 space-y-4" onSubmit={handleSubmit}>
              {register ? (
                <div className="space-y-1.5">
                  <Label htmlFor="name">Full name</Label>
                  <Input
                    id="name"
                    name="name"
                    autoComplete="name"
                    className="h-11"
                    defaultValue={name}
                    disabled={!configured || submitting}
                    required
                  />
                </div>
              ) : null}

              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  className="h-11"
                  placeholder="you@dharti.example"
                  defaultValue={email}
                  disabled={!configured || submitting}
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? "auth-error" : undefined}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <Input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete={register ? "new-password" : "current-password"}
                    className="h-11 pr-11"
                    defaultValue={password}
                    disabled={!configured || submitting}
                    aria-invalid={Boolean(error)}
                    required
                    minLength={register ? 8 : undefined}
                  />
                  <button
                    type="button"
                    className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-muted-foreground hover:text-foreground"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    onClick={() => setShowPassword((value) => !value)}
                  >
                    {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </div>

              {register ? (
                <div className="space-y-1.5">
                  <Label htmlFor="confirm">Confirm password</Label>
                  <Input
                    id="confirm"
                    name="confirm"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    className="h-11"
                    defaultValue={confirm}
                    disabled={!configured || submitting}
                    required
                    minLength={8}
                  />
                </div>
              ) : null}

              <Button
                type="submit"
                variant="harvest"
                className="h-11 w-full"
                disabled={!configured || submitting}
              >
                {submitting ? "Please wait…" : register ? "Create account" : "Sign in"}
              </Button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}

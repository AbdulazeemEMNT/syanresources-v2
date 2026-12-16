import { useCallback, useEffect, useState } from "react";
import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import syanMark from "@/assets/syan-logo-mark-dark.png";

export const Route = createFileRoute("/auth")({
  ssr: false,
  validateSearch: (
    s: Record<string, unknown>,
  ): { next?: string | undefined; mode?: "reset" | undefined } => ({
    next:
      typeof s["next"] === "string" && s["next"].startsWith("/") && !s["next"].startsWith("//")
        ? s["next"]
        : undefined,
    mode: s["mode"] === "reset" ? "reset" : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Staff Sign In — SYAN Media" },
      {
        name: "description",
        content:
          "Secure sign-in for SYAN Media staff to access the SYAN Media CMS.",
      },
      { property: "og:title", content: "Staff Sign In — SYAN Media" },
      {
        property: "og:description",
        content: "Secure sign-in for the SYAN Media CMS.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const { next, mode } = Route.useSearch();
  const go = useCallback(() => {
    if (next) window.location.assign(next);
    else
      void supabase.rpc("my_permissions").then(({ data }) =>
        navigate({ to: (data ?? []).length ? "/admin" : "/intelligence/overview", replace: true }),
      );
  }, [navigate, next]);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [recoverySent, setRecoverySent] = useState(false);

  useEffect(() => {
    if (mode === "reset") return;
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) go();
    });
  }, [go, mode]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      const { data } = await supabase.auth.getSession();
      if (data.session) go();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Authentication failed";
      toast.error(
        message.toLowerCase().includes("security purposes")
          ? "Too many attempts in a row. Please wait a minute, then try again."
          : message,
      );
    } finally {
      setBusy(false);
    }
  }

  async function sendPasswordReset() {
    if (busy) return;
    if (!email.trim()) {
      toast.error("Enter your work email first.");
      return;
    }

    setBusy(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth?mode=reset`,
      });
      if (error) throw error;
      setRecoverySent(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not send a password reset email.");
    } finally {
      setBusy(false);
    }
  }

  async function updatePassword(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (newPassword !== confirmPassword) {
      toast.error("The passwords do not match.");
      return;
    }

    setBusy(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      toast.success("Password updated.");
      go();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update your password.");
    } finally {
      setBusy(false);
    }
  }

  async function onGoogle() {
    try {
      const result = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: next ? window.location.origin + next : window.location.origin,
        extraParams: { prompt: "select_account" },
      });

      if (result.error) {
        toast.error(result.error.message || "Google sign-in failed");
        return;
      }

      if (result.redirected) return;

      const { data } = await supabase.auth.getSession();
      if (data.session) go();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Google sign-in failed");
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-secondary/50 px-5 py-16">
      <div className="w-full max-w-md rounded-[2rem] border border-hairline bg-card p-10">
        <Link to="/" aria-label="SYAN Media — home">
          <img src={syanMark} alt="SYAN Media" className="h-7 w-auto" />
        </Link>
        {mode === "reset" ? (
          <>
            <h1 className="display-lg mt-4 text-3xl">Set a new password</h1>
            <p className="mt-3 text-sm text-muted-foreground">
              Choose a password with at least 8 characters for your staff account.
            </p>
            <form onSubmit={updatePassword} className="mt-8 space-y-4">
              <div>
                <Label htmlFor="new-password">New password</Label>
                <Input
                  id="new-password"
                  type="password"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="mt-2 rounded-full"
                  minLength={8}
                  required
                />
              </div>
              <div>
                <Label htmlFor="confirm-password">Confirm new password</Label>
                <Input
                  id="confirm-password"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="mt-2 rounded-full"
                  minLength={8}
                  required
                />
              </div>
              <Button type="submit" disabled={busy} className="w-full rounded-full">
                {busy ? "Please wait…" : "Update password"}
              </Button>
            </form>
          </>
        ) : (
          <>
            <h1 className="display-lg mt-4 text-3xl">Staff sign in</h1>
            <p className="mt-3 text-sm text-muted-foreground">For invited SYAN Media staff only.</p>

            <form onSubmit={onSubmit} className="mt-8 space-y-4">
              <div>
                <Label htmlFor="email">Work email</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setRecoverySent(false);
                  }}
                  className="mt-2 rounded-full"
                  required
                />
              </div>
              <div>
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-2 rounded-full"
                  minLength={8}
                  required
                />
              </div>
              <Button type="submit" disabled={busy} className="w-full rounded-full">
                {busy ? "Please wait…" : "Sign in"}
              </Button>
              <Button
                type="button"
                variant="link"
                disabled={busy || recoverySent}
                onClick={sendPasswordReset}
                className="w-full"
              >
                {recoverySent ? "Check your email for a reset link" : "Forgot password?"}
              </Button>
            </form>

            <Button variant="outline" onClick={onGoogle} className="mt-3 w-full rounded-full">
              Continue with Google
            </Button>
          </>
        )}
      </div>
    </div>
  );
}

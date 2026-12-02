"use client";

import { Eye, EyeOff, KeyRound, ShieldAlert, TriangleAlert, Wand2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { Badge, Button, Field, IconButton, Input } from "@/components/ui";
import { apiFetch } from "@/lib/client/api";

export interface LoginFormProps {
  /** Already sanitised on the server (`sanitizeNextPath`). */
  next: string;
  /** `false` when production has no ADMIN_PASSWORD: the form is replaced by a setup notice. */
  loginEnabled: boolean;
  /** The development password, only ever provided while the dev fallback is active. */
  devPassword: string | null;
}

const MESSAGES: Record<string, string> = {
  invalid_credentials: "That password is not correct. Please check it and try again.",
  rate_limited:
    "Too many attempts. Please wait about ten minutes before trying again.",
  admin_password_missing:
    "Admin login is not set up on this server yet. Set ADMIN_PASSWORD and redeploy.",
};

export function LoginForm({ next, loginEnabled, devPassword }: LoginFormProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [setupMissing, setSetupMissing] = useState(false);

  if (!loginEnabled || setupMissing) return <SetupNotice />;

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    if (!password) {
      setError("Enter the admin password to continue.");
      inputRef.current?.focus();
      return;
    }
    setSubmitting(true);
    setError(null);
    const result = await apiFetch<{ authenticated: boolean }>("/api/admin/login", {
      method: "POST",
      json: { password },
    });
    if (result.ok) {
      router.replace(next);
      router.refresh();
      return;
    }
    setSubmitting(false);
    if (result.error.code === "admin_password_missing") {
      setSetupMissing(true);
      return;
    }
    setError(MESSAGES[result.error.code] ?? result.error.message);
    inputRef.current?.focus();
    inputRef.current?.select();
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <Field
        label={
          <>
            Password <span className="font-normal text-ink-500">· পাসওয়ার্ড</span>
          </>
        }
        error={error}
      >
        <Input
          ref={inputRef}
          name="password"
          type={visible ? "text" : "password"}
          autoComplete="current-password"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          autoFocus
          placeholder="Enter admin password"
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            if (error) setError(null);
          }}
          leading={<KeyRound />}
          trailing={
            <IconButton
              aria-label={visible ? "Hide password" : "Show password"}
              aria-pressed={visible}
              size="sm"
              variant="ghost"
              icon={visible ? <EyeOff /> : <Eye />}
              onClick={() => setVisible((value) => !value)}
            />
          }
        />
      </Field>

      <div aria-live="assertive" className="sr-only">
        {error}
      </div>

      <Button type="submit" size="lg" fullWidth loading={submitting} loadingText="Signing in…">
        Sign in · প্রবেশ করুন
      </Button>

      {devPassword ? (
        <div className="rounded-2xl border border-dashed border-amber-600/50 bg-amber-50 p-4">
          <div className="flex items-center gap-2">
            <Badge tone="warning" icon={<TriangleAlert />}>
              DEV ONLY
            </Badge>
            <span className="text-[15px] font-medium text-amber-900">
              Development helper
            </span>
          </div>
          <p className="mt-2 text-[15px] leading-[1.7] text-amber-900">
            No <code className="font-mono text-sm">ADMIN_PASSWORD</code> is set, so{" "}
            <code className="rounded bg-amber-100 px-1 font-mono text-sm">{devPassword}</code>{" "}
            works while running <code className="font-mono text-sm">next dev</code>. It is
            rejected in production.
          </p>
          <Button
            variant="secondary"
            size="sm"
            className="mt-3"
            leftIcon={<Wand2 />}
            onClick={() => {
              setPassword(devPassword);
              setError(null);
              inputRef.current?.focus();
            }}
          >
            Fill dev password
          </Button>
        </div>
      ) : null}
    </form>
  );
}

function SetupNotice() {
  return (
    <div role="alert" className="rounded-2xl border border-amber-600/40 bg-amber-50 p-5">
      <div className="flex items-start gap-3">
        <ShieldAlert aria-hidden="true" className="mt-1 size-5 shrink-0 text-amber-800" />
        <div className="min-w-0">
          <p className="font-serif text-lg leading-[1.5] font-semibold text-amber-950">
            Admin login is not set up yet
          </p>
          <p className="mt-1.5 text-base leading-[1.75] text-amber-950">
            This server has no admin password, so sign-in is switched off to keep your
            invitations safe.
          </p>
          <ol className="mt-3 list-decimal space-y-1.5 ps-5 text-base leading-[1.75] text-amber-950">
            <li>
              Set <code className="rounded bg-amber-100 px-1 font-mono text-sm">ADMIN_PASSWORD</code>{" "}
              in <code className="font-mono text-sm">.env.local</code> (local) or in your
              hosting provider&apos;s environment variables.
            </li>
            <li>Redeploy or restart the server, then reload this page.</li>
          </ol>
          <p className="mt-3 text-[15px] leading-[1.7] text-amber-900">
            অ্যাডমিন পাসওয়ার্ড সেট করা নেই। ADMIN_PASSWORD সেট করে আবার ডেপ্লয় করুন।
          </p>
        </div>
      </div>
    </div>
  );
}

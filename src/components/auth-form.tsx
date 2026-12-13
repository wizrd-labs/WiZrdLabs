"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { createAuthHref } from "@/lib/auth-routes";
import { createClient } from "@/lib/supabase/client";
import { getSupabasePublicConfig } from "@/lib/supabase/config";

type AuthFormProps = {
  mode: "login" | "signup";
  returnTo: string;
};

export function AuthForm({ mode, returnTo }: AuthFormProps) {
  const router = useRouter();
  const isSignup = mode === "signup";
  const isConfigured = Boolean(getSupabasePublicConfig());
  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    if (isSignup && password !== passwordConfirmation) {
      setErrorMessage("The passwords do not match.");
      return;
    }

    const normalizedName = displayName.trim();
    if (isSignup && Array.from(normalizedName).length > 80) {
      setErrorMessage("Your display name must be 80 characters or fewer.");
      return;
    }

    const supabase = createClient();
    if (!supabase) {
      setErrorMessage(
        "Supabase is not configured. Add the public URL and publishable key to .env.local, then restart the app.",
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const result = isSignup
        ? await supabase.auth.signUp({
            email: email.trim(),
            password,
            options: {
              data: normalizedName
                ? { display_name: normalizedName }
                : {},
            },
          })
        : await supabase.auth.signInWithPassword({
            email: email.trim(),
            password,
          });

      if (result.error) {
        setErrorMessage(result.error.message);
        return;
      }

      if (!result.data.session) {
        setErrorMessage(
          "Supabase did not create an authenticated session. Email confirmation is expected to be disabled; check the Auth settings before trying again.",
        );
        return;
      }

      router.replace(returnTo);
      router.refresh();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Authentication could not be completed. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  const alternateRoute = isSignup ? "/login" : "/signup";
  const alternateLabel = isSignup
    ? "Already have an account? Sign in"
    : "New to WiZrd Labs? Create an account";

  return (
    <section className="auth-screen" aria-labelledby="auth-title">
      <p className="screen-eyebrow">
        CUSTOMER ACCOUNT / {isSignup ? "CREATE ACCOUNT" : "SIGN IN"}
      </p>
      <h1 id="auth-title">
        {isSignup ? "Create your account." : "Welcome back."}
      </h1>
      <p className="auth-screen__intro">
        {isSignup
          ? "Use your email and password to create a WiZrd Labs customer account."
          : "Sign in to manage your customer profile."}
      </p>

      {!isConfigured && (
        <p className="auth-message auth-message--error" role="status">
          Supabase is not configured yet. Add
          {" NEXT_PUBLIC_SUPABASE_URL "}and
          {" NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY "}to the root .env.local file.
        </p>
      )}

      <form className="auth-form" onSubmit={handleSubmit}>
        {isSignup && (
          <label>
            <span>Display name <small>(optional)</small></span>
            <input
              autoComplete="name"
              onChange={(event) => setDisplayName(event.target.value)}
              type="text"
              value={displayName}
            />
          </label>
        )}
        <label>
          <span>Email address</span>
          <input
            autoComplete="email"
            autoCapitalize="none"
            onChange={(event) => setEmail(event.target.value)}
            required
            type="email"
            value={email}
          />
        </label>
        <label>
          <span>Password</span>
          <input
            autoComplete={isSignup ? "new-password" : "current-password"}
            onChange={(event) => setPassword(event.target.value)}
            required
            type="password"
            value={password}
          />
        </label>
        {isSignup && (
          <label>
            <span>Confirm password</span>
            <input
              autoComplete="new-password"
              onChange={(event) => setPasswordConfirmation(event.target.value)}
              required
              type="password"
              value={passwordConfirmation}
            />
          </label>
        )}

        {errorMessage && (
          <p className="auth-message auth-message--error" role="alert">
            {errorMessage}
          </p>
        )}

        <button
          className="portal-button portal-button--primary auth-form__submit"
          disabled={!isConfigured || isSubmitting}
          type="submit"
        >
          {isSubmitting
            ? isSignup
              ? "Creating account…"
              : "Signing in…"
            : isSignup
              ? "Create account"
              : "Sign in"}
        </button>
      </form>

      <Link
        className="auth-screen__alternate"
        href={createAuthHref(alternateRoute, returnTo)}
      >
        {alternateLabel}
      </Link>
      <p className="auth-screen__note">
        Service browsing remains available without signing in. Consultations
        and project intake are not yet connected to a persistent service.
      </p>
    </section>
  );
}

"use client";

import { useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/database.types";

type Profile = Database["public"]["Tables"]["profiles"]["Row"];

type AccountProfileProps = {
  email: string;
  errorMessage: string | null;
  profile: Profile | null;
};

export function AccountProfile({
  email,
  errorMessage,
  profile: initialProfile,
}: AccountProfileProps) {
  const [profile, setProfile] = useState(initialProfile);
  const [displayName, setDisplayName] = useState(
    initialProfile?.display_name ?? "",
  );
  const [message, setMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);

    if (!profile) {
      setMessage("No profile record is available to update.");
      return;
    }

    const normalizedName = displayName.trim();
    if (Array.from(normalizedName).length > 80) {
      setMessage("Your display name must be 80 characters or fewer.");
      return;
    }

    const supabase = createClient();
    if (!supabase) {
      setMessage("Supabase is not configured. Check the app environment.");
      return;
    }

    setIsSaving(true);
    try {
      const { data, error } = await supabase
        .from("profiles")
        .update({ display_name: normalizedName || null })
        .eq("id", profile.id)
        .select("id, display_name, created_at")
        .maybeSingle();

      if (error) {
        setMessage("Your display name could not be saved. Please try again.");
        return;
      }
      if (!data) {
        setMessage(
          "No matching profile was updated. Your profile record may be unavailable.",
        );
        return;
      }

      setProfile(data);
      setDisplayName(data.display_name ?? "");
      setMessage("Display name updated.");
    } catch {
      setMessage("Your display name could not be saved. Please try again.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section className="account-screen" aria-labelledby="account-title">
      <p className="screen-eyebrow">CUSTOMER ACCOUNT / PROFILE</p>
      <h1 id="account-title">Your profile.</h1>
      <p className="account-screen__email">
        Signed in as <strong>{email || "Email unavailable"}</strong>
      </p>

      {errorMessage ? (
        <p className="auth-message auth-message--error" role="alert">
          {errorMessage}
        </p>
      ) : profile ? (
        <form className="auth-form" onSubmit={handleSubmit}>
          <label>
            <span>Display name</span>
            <input
              autoComplete="name"
              onChange={(event) => setDisplayName(event.target.value)}
              type="text"
              value={displayName}
            />
          </label>
          <p className="account-screen__note">
            Leave this blank to remove your display name. Maximum 80 characters.
          </p>
          {message && (
            <p
              className={`auth-message${message === "Display name updated." ? "" : " auth-message--error"}`}
              role="status"
            >
              {message}
            </p>
          )}
          <button
            className="portal-button portal-button--primary auth-form__submit"
            disabled={isSaving}
            type="submit"
          >
            {isSaving ? "Saving…" : "Save display name"}
          </button>
        </form>
      ) : (
        <p className="auth-message auth-message--error" role="status">
          Your profile record is missing. No profile was created or changed.
          Please contact support.
        </p>
      )}
    </section>
  );
}

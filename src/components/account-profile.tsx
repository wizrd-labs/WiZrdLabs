"use client";

import Image from "next/image";
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type ReactNode,
} from "react";
import { ReviewComposer } from "@/components/review-composer";
import { createClient } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/database.types";

type Profile = Database["public"]["Tables"]["profiles"]["Row"];

type AccountProfileProps = {
  avatarAvailable: boolean;
  avatarErrorMessage: string | null;
  avatarUrl: string | null;
  email: string;
  errorMessage: string | null;
  profile: Profile | null;
  projectHistory: ReactNode;
};

const avatarFileTypes = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
} as const;
const maxAvatarBytes = 5 * 1024 * 1024;
const avatarBucket = "profile-avatars";

export function AccountProfile({
  avatarAvailable,
  avatarErrorMessage: initialAvatarErrorMessage,
  avatarUrl: initialAvatarUrl,
  email,
  errorMessage,
  profile: initialProfile,
  projectHistory,
}: AccountProfileProps) {
  const [profile, setProfile] = useState(initialProfile);
  const [avatarUrl, setAvatarUrl] = useState(initialAvatarUrl);
  const [displayName, setDisplayName] = useState(
    initialProfile?.display_name ?? "",
  );
  const [nameDraft, setNameDraft] = useState(
    initialProfile?.display_name ?? "",
  );
  const [isNameDialogOpen, setIsNameDialogOpen] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [avatarMessage, setAvatarMessage] = useState(
    initialAvatarErrorMessage,
  );
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const editNameButtonRef = useRef<HTMLButtonElement>(null);
  const nameDialogRef = useRef<HTMLDialogElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const profileName =
    displayName.trim() || email.split("@")[0] || "Your profile";

  useEffect(() => {
    const dialog = nameDialogRef.current;
    if (!dialog) {
      return;
    }

    if (isNameDialogOpen && !dialog.open) {
      dialog.showModal();
      nameInputRef.current?.focus();
    } else if (!isNameDialogOpen && dialog.open) {
      dialog.close();
      editNameButtonRef.current?.focus();
    }
  }, [isNameDialogOpen]);

  function openNameDialog() {
    setNameDraft(displayName);
    setMessage(null);
    setIsNameDialogOpen(true);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);

    if (!profile) {
      setMessage("No profile record is available to update.");
      return;
    }

    const normalizedName = nameDraft.trim();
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

      setProfile({ ...profile, ...data });
      setDisplayName(data.display_name ?? "");
      setNameDraft(data.display_name ?? "");
      setMessage("Display name updated.");
      setIsNameDialogOpen(false);
    } catch {
      setMessage("Your display name could not be saved. Please try again.");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleAvatarChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) {
      return;
    }

    setAvatarMessage(null);
    if (!avatarAvailable) {
      setAvatarMessage(
        "Profile-picture settings are unavailable. Please try again later.",
      );
      input.value = "";
      return;
    }
    if (!profile) {
      setAvatarMessage("Your profile record is unavailable.");
      input.value = "";
      return;
    }
    if (!Object.hasOwn(avatarFileTypes, file.type)) {
      setAvatarMessage("Choose a JPG, PNG, or WebP image.");
      input.value = "";
      return;
    }
    if (file.size > maxAvatarBytes) {
      setAvatarMessage("Your profile picture must be 5 MB or smaller.");
      input.value = "";
      return;
    }

    const supabase = createClient();
    if (!supabase) {
      setAvatarMessage("Supabase is not configured. Check the app environment.");
      input.value = "";
      return;
    }

    const extension = avatarFileTypes[file.type as keyof typeof avatarFileTypes];
    const newAvatarPath = `${profile.id}/${crypto.randomUUID()}.${extension}`;
    setIsUploadingAvatar(true);
    let profilePictureSaved = false;

    try {
      const { error: uploadError } = await supabase.storage
        .from(avatarBucket)
        .upload(newAvatarPath, file, {
          cacheControl: "3600",
          contentType: file.type,
          upsert: false,
        });

      if (uploadError) {
        setAvatarMessage(
          "Your profile picture could not be uploaded. Please try again.",
        );
        return;
      }

      const { data: signedImage, error: signedImageError } = await supabase
        .storage
        .from(avatarBucket)
        .createSignedUrl(newAvatarPath, 60 * 60);
      if (signedImageError) {
        const { error: cleanupError } = await supabase.storage
          .from(avatarBucket)
          .remove([newAvatarPath]);
        if (cleanupError) {
          console.error(
            "The uploaded profile picture could not be removed after signing failed.",
            cleanupError.message,
          );
        }
        setAvatarMessage(
          "Your picture was uploaded but could not be prepared for display. Please try again.",
        );
        return;
      }

      const { data, error: profileUpdateError } = await supabase
        .from("profiles")
        .update({ avatar_path: newAvatarPath })
        .eq("id", profile.id)
        .select("id, display_name, avatar_path, created_at")
        .maybeSingle();

      if (profileUpdateError || !data) {
        const { error: cleanupError } = await supabase.storage
          .from(avatarBucket)
          .remove([newAvatarPath]);
        if (cleanupError) {
          console.error(
            "The uploaded profile picture could not be removed after the profile update failed.",
            cleanupError.message,
          );
        }
        setAvatarMessage(
          "Your picture could not be saved to your profile. Please try again.",
        );
        return;
      }

      setProfile(data);
      setAvatarUrl(signedImage.signedUrl);
      setAvatarMessage("Profile picture updated.");
      profilePictureSaved = true;

      if (profile.avatar_path) {
        const { error: oldAvatarError } = await supabase.storage
          .from(avatarBucket)
          .remove([profile.avatar_path]);
        if (oldAvatarError) {
          console.error(
            "The previous profile picture could not be removed.",
            oldAvatarError.message,
          );
          setAvatarMessage(
            "Your profile picture was updated, but the previous image could not be removed.",
          );
        }
      }
    } catch {
      setAvatarMessage(profilePictureSaved
        ? "Your profile picture was updated, but cleanup did not finish."
        : "Your profile picture could not be updated. Please try again.");
    } finally {
      setIsUploadingAvatar(false);
      input.value = "";
    }
  }

  return (
    <section className="account-screen" aria-labelledby="account-title">
      <div className="account-screen__heading">
        <div>
          <p className="screen-eyebrow">CUSTOMER ACCOUNT / PROFILE</p>
          <h1 id="account-title">Your profile</h1>
        </div>
        <ReviewComposer authorName={profileName} />
      </div>

      <header className="account-profile-header">
        <button
          aria-label={
            isUploadingAvatar
              ? "Uploading profile picture"
              : "Change profile picture"
          }
          className="account-profile-avatar"
          disabled={!profile || !avatarAvailable || isUploadingAvatar}
          onClick={() => avatarInputRef.current?.click()}
          type="button"
        >
          {avatarUrl ? (
            <Image
              alt={`${profileName}'s profile`}
              className="account-profile-avatar__image"
              height={240}
              src={avatarUrl}
              unoptimized
              width={240}
            />
          ) : (
            <span className="account-profile-avatar__initial" aria-hidden="true">
              {Array.from(profileName)[0]?.toUpperCase() ?? "W"}
            </span>
          )}
          <span className="account-profile-avatar__action">
            {isUploadingAvatar ? "Uploading…" : "Change photo"}
          </span>
        </button>
        <input
          accept="image/jpeg,image/png,image/webp"
          aria-label="Choose profile picture"
          className="visually-hidden"
          onChange={handleAvatarChange}
          ref={avatarInputRef}
          tabIndex={-1}
          type="file"
        />
        <div className="account-profile-header__name-row">
          <h2 className="account-profile-header__name">{profileName}</h2>
          <button
            aria-expanded={isNameDialogOpen}
            aria-haspopup="dialog"
            aria-label="Edit display name"
            className="account-profile-name-edit"
            disabled={!profile}
            onClick={openNameDialog}
            ref={editNameButtonRef}
            type="button"
          >
            <svg
              aria-hidden="true"
              fill="none"
              height="17"
              viewBox="0 0 24 24"
              width="17"
            >
              <path
                d="m14 5 5 5M4 20l4.2-.9L19 8.3a2.1 2.1 0 0 0-3-3L5.2 16.1 4 20Z"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.7"
              />
            </svg>
          </button>
        </div>
        <p className="account-profile-header__email">
          {email || "Email unavailable"}
        </p>
        {message && !isNameDialogOpen ? (
          <p className="account-profile__message" role="status">
            {message}
          </p>
        ) : null}
        {avatarMessage ? (
          <p
            className={`account-profile__message${avatarMessage.includes("updated") ? "" : " account-profile__message--error"}`}
            role="status"
          >
            {avatarMessage}
          </p>
        ) : null}
      </header>

      {errorMessage ? (
        <p className="auth-message auth-message--error" role="alert">
          {errorMessage}
        </p>
      ) : !profile ? (
        <p className="auth-message auth-message--error" role="status">
          Your profile record is missing. No profile was created or changed.
          Please contact support.
        </p>
      ) : null}
      <dialog
        aria-labelledby="account-name-dialog-title"
        className="account-name-dialog"
        onCancel={() => setIsNameDialogOpen(false)}
        onClose={() => setIsNameDialogOpen(false)}
        onClick={(event) => {
          if (event.target === nameDialogRef.current) {
            setIsNameDialogOpen(false);
          }
        }}
        ref={nameDialogRef}
      >
        <form className="account-name-dialog__form" onSubmit={handleSubmit}>
          <header className="account-name-dialog__header">
            <h2 id="account-name-dialog-title">Edit your name</h2>
            <button
              aria-label="Close name editor"
              className="account-name-dialog__close"
              onClick={() => setIsNameDialogOpen(false)}
              type="button"
            >
              <span aria-hidden="true">×</span>
            </button>
          </header>
          <label
            className="account-name-dialog__field"
            htmlFor="account-display-name"
          >
            <span>Display name</span>
            <input
              autoComplete="name"
              id="account-display-name"
              maxLength={80}
              onChange={(event) => setNameDraft(event.target.value)}
              ref={nameInputRef}
              type="text"
              value={nameDraft}
            />
          </label>
          {message ? (
            <p
              className={`account-profile__message${message === "Display name updated." ? "" : " account-profile__message--error"}`}
              role="status"
            >
              {message}
            </p>
          ) : null}
          <div className="account-name-dialog__actions">
            <button
              className="portal-button portal-button--quiet"
              onClick={() => setIsNameDialogOpen(false)}
              type="button"
            >
              Cancel
            </button>
            <button
              className="portal-button portal-button--primary"
              disabled={isSaving}
              type="submit"
            >
              {isSaving ? "Saving…" : "Save name"}
            </button>
          </div>
        </form>
      </dialog>
      {projectHistory}
    </section>
  );
}

"use client";

import {
  ArrowRight,
  ArrowLeft,
  CalendarDays,
  Check,
  Clock3,
  FileText,
  LayoutDashboard,
  Menu,
  PenLine,
  Share2,
  Settings,
  Sparkles,
  UsersRound,
  X,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { createAuthHref } from "@/lib/auth-routes";
import { createClient } from "@/lib/supabase/client";
import type { Tables } from "@/lib/supabase/database.types";

type SocialAccount = Pick<
  Tables<"social_accounts">,
  "id" | "platform" | "account_name" | "status"
>;

type Feedback = {
  tone: "error" | "success";
  message: string;
};

type SpellcastAccountsProps = {
  initialFeedback: Feedback | null;
};

function getAuthorizationUrl(data: unknown): string | null {
  const value =
    typeof data === "string"
      ? data
      : data &&
          typeof data === "object" &&
          "url" in data &&
          typeof data.url === "string"
        ? data.url
        : null;
  if (!value) {
    return null;
  }

  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:"
      ? url.toString()
      : null;
  } catch {
    return null;
  }
}

function formatPlatform(platform: string): string {
  switch (platform.toLowerCase()) {
    case "facebook":
      return "Facebook";
    case "instagram":
      return "Instagram";
    default:
      return platform;
  }
}

function isActiveStatus(status: string): boolean {
  return ["active", "connected"].includes(status.toLowerCase());
}

function getStatusTone(status: string): string {
  switch (status.toLowerCase()) {
    case "active":
    case "connected":
      return "active";
    case "pending":
      return "pending";
    case "expired":
    case "error":
    case "disconnected":
      return "inactive";
    default:
      return "neutral";
  }
}

function PlatformIcon({ platform }: { platform: string }) {
  switch (platform.toLowerCase()) {
    case "facebook":
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path d="M14 8h3V4h-3c-3 0-5 2-5 5v2H6v4h3v5h4v-5h3l1-4h-4V9c0-.7.3-1 1-1Z" />
        </svg>
      );
    case "instagram":
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.5" cy="6.5" r=".7" />
        </svg>
      );
    default:
      return <Share2 aria-hidden="true" size={20} strokeWidth={1.8} />;
  }
}

type WorkspaceView =
  | "overview"
  | "connect"
  | "accounts"
  | "compose"
  | "calendar"
  | "history"
  | "drafts"
  | "settings";

const sidebarItems: {
  id: WorkspaceView;
  label: string;
  icon: typeof LayoutDashboard;
  comingSoon?: boolean;
}[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "connect", label: "Connect", icon: Share2 },
  { id: "accounts", label: "Accounts", icon: UsersRound },
  { id: "compose", label: "Compose", icon: PenLine, comingSoon: true },
  { id: "calendar", label: "Calendar", icon: CalendarDays, comingSoon: true },
  { id: "history", label: "History", icon: Clock3, comingSoon: true },
  { id: "drafts", label: "Drafts", icon: FileText, comingSoon: true },
  { id: "settings", label: "Settings", icon: Settings },
];

const platformCards = [
  { name: "Facebook", available: true },
  { name: "Instagram", available: true },
  { name: "TikTok", available: false },
  { name: "X", available: false },
  { name: "LinkedIn", available: false },
  { name: "YouTube", available: false },
  { name: "Pinterest", available: false },
];

const viewTitles: Record<WorkspaceView, string> = {
  overview: "Overview",
  connect: "Connect",
  accounts: "Accounts",
  compose: "Compose",
  calendar: "Calendar",
  history: "History",
  drafts: "Drafts",
  settings: "Settings",
};

const viewDescriptions: Record<WorkspaceView, string> = {
  overview: "Welcome back — your social presence, all in one place.",
  connect: "Bring your social channels together in Spellcast.",
  accounts: "Manage the profiles connected to your workspace.",
  compose: "Create and prepare posts for your connected channels.",
  calendar: "Plan your upcoming social posts.",
  history: "Review your published posts and activity.",
  drafts: "Keep unfinished posts ready for later.",
  settings: "Manage your Spellcast workspace preferences.",
};

export function SpellcastAccounts({
  initialFeedback,
}: SpellcastAccountsProps) {
  const [accounts, setAccounts] = useState<SocialAccount[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [hasLoadError, setHasLoadError] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [disconnectingId, setDisconnectingId] = useState<string | null>(null);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(initialFeedback);
  const [activeView, setActiveView] = useState<WorkspaceView>("overview");
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadAccounts() {
      const supabase = createClient();
      if (!supabase) {
        if (active) {
          setHasLoadError(true);
          setFeedback({
            tone: "error",
            message: "Social accounts are unavailable because Supabase is not configured.",
          });
          setIsLoading(false);
        }
        return;
      }

      try {
        const { data, error } = await supabase
          .from("social_accounts")
          .select("id, platform, account_name, status");

        if (error) {
          throw error;
        }
        if (active) {
          setAccounts(data ?? []);
        }
      } catch {
        if (active) {
          setHasLoadError(true);
          setFeedback({
            tone: "error",
            message: "Connected accounts could not be loaded. Please try again.",
          });
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void loadAccounts();
    return () => {
      active = false;
    };
  }, [loadAttempt]);

  async function connectAccounts() {
    setFeedback(null);
    const supabase = createClient();
    if (!supabase) {
      setFeedback({
        tone: "error",
        message: "Supabase is not configured. Please try again later.",
      });
      return;
    }

    setIsConnecting(true);
    try {
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();
      if (sessionError) {
        throw sessionError;
      }
      if (!session) {
        window.location.assign(createAuthHref("/login", "/spellcast"));
        return;
      }

      const { data, error } = await supabase.functions.invoke(
        "facebook-connect-start",
        {
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
        },
      );
      if (error) {
        throw error;
      }

      const authorizationUrl = getAuthorizationUrl(data);
      if (!authorizationUrl) {
        throw new Error("The connection service did not return a valid authorization URL.");
      }

      window.location.assign(authorizationUrl);
    } catch {
      setFeedback({
        tone: "error",
        message: "Facebook and Instagram could not be connected. Please try again.",
      });
      setIsConnecting(false);
    }
  }

  async function disconnectAccount(account: SocialAccount) {
    const supabase = createClient();
    if (!supabase) {
      setFeedback({
        tone: "error",
        message: "Supabase is not configured. Please try again later.",
      });
      return;
    }

    setFeedback(null);
    setDisconnectingId(account.id);
    try {
      const { data, error } = await supabase
        .from("social_accounts")
        .delete()
        .eq("id", account.id)
        .select("id")
        .maybeSingle();
      if (error) {
        throw error;
      }
      if (!data) {
        throw new Error("This account could not be disconnected.");
      }
      setAccounts((current) =>
        current.filter((entry) => entry.id !== account.id),
      );
      setConfirmingId(null);
      setFeedback({
        tone: "success",
        message: `${formatPlatform(account.platform)} account disconnected.`,
      });
    } catch {
      setFeedback({
        tone: "error",
        message: "This account could not be disconnected. Please try again.",
      });
    } finally {
      setDisconnectingId(null);
    }
  }

  const activeCount = accounts.filter((account) =>
    isActiveStatus(account.status),
  ).length;

  function navigateToView(view: WorkspaceView) {
    setActiveView(view);
    setIsMenuOpen(false);
  }

  function retryAccountLoad() {
    setFeedback(null);
    setHasLoadError(false);
    setIsLoading(true);
    setLoadAttempt((attempt) => attempt + 1);
  }

  const summaryCards = (
    <div className="spellcast-summary" aria-label="Account summary">
      <article className="spellcast-summary-card">
        <span className="spellcast-summary-card__label">
          Connected accounts
        </span>
        {isLoading ? (
          <span aria-label="Loading" className="spellcast-skeleton" />
        ) : (
          <strong>{hasLoadError ? "—" : accounts.length}</strong>
        )}
        <span className="spellcast-summary-card__note">
          Across your social channels
        </span>
      </article>
      <article className="spellcast-summary-card spellcast-summary-card--active">
        <span className="spellcast-summary-card__label">Active accounts</span>
        {isLoading ? (
          <span aria-label="Loading" className="spellcast-skeleton" />
        ) : (
          <strong>{hasLoadError ? "—" : activeCount}</strong>
        )}
        <span className="spellcast-summary-card__note">Ready to use</span>
      </article>
    </div>
  );

  const accountList = isLoading ? (
    <div
      aria-label="Loading connected accounts"
      className="spellcast-account-skeletons"
      role="status"
    >
      {[0, 1].map((item) => (
        <div
          aria-hidden="true"
          className="spellcast-account-skeleton"
          key={item}
        >
          <span className="spellcast-skeleton spellcast-skeleton--icon" />
          <span className="spellcast-account-skeleton__lines">
            <span className="spellcast-skeleton" />
            <span className="spellcast-skeleton spellcast-skeleton--short" />
          </span>
          <span className="spellcast-skeleton spellcast-skeleton--button" />
        </div>
      ))}
    </div>
  ) : hasLoadError ? null : accounts.length > 0 ? (
    <ul className="spellcast-account-list">
      {accounts.map((account) => {
        const isConfirming = confirmingId === account.id;
        const isDisconnecting = disconnectingId === account.id;

        return (
          <li className="spellcast-account-card" key={account.id}>
            <span
              aria-hidden="true"
              className={`spellcast-account-card__icon spellcast-account-card__icon--${account.platform.toLowerCase()}`}
            >
              <PlatformIcon platform={account.platform} />
            </span>
            <div className="spellcast-account-card__identity">
              <span className="spellcast-account-card__platform">
                {formatPlatform(account.platform)}
              </span>
              <span className="spellcast-account-card__name">
                {account.account_name}
              </span>
            </div>
            <span
              className={`spellcast-status spellcast-status--${getStatusTone(account.status)}`}
            >
              <span aria-hidden="true" className="spellcast-status__dot" />
              {account.status}
            </span>
            {isConfirming ? (
              <div
                aria-label={`Confirm disconnect ${account.account_name}`}
                className="spellcast-confirm"
                role="group"
              >
                <span>Disconnect this account?</span>
                <button
                  className="spellcast-confirm__cancel"
                  disabled={isDisconnecting}
                  onClick={() => setConfirmingId(null)}
                  type="button"
                >
                  Cancel
                </button>
                <button
                  className="spellcast-confirm__accept"
                  disabled={isDisconnecting}
                  onClick={() => void disconnectAccount(account)}
                  type="button"
                >
                  {isDisconnecting ? "Disconnecting…" : "Confirm"}
                </button>
              </div>
            ) : (
              <button
                className="spellcast-account-card__disconnect"
                disabled={disconnectingId !== null || isConnecting}
                onClick={() => setConfirmingId(account.id)}
                type="button"
              >
                Disconnect
              </button>
            )}
          </li>
        );
      })}
    </ul>
  ) : (
    <div className="spellcast-empty-state">
      <span aria-hidden="true" className="spellcast-empty-state__icon">
        <Sparkles size={24} strokeWidth={1.5} />
      </span>
      <h3>Your social orbit starts here</h3>
      <p>
        Connect Facebook or Instagram to see your accounts gathered in one
        place.
      </p>
      <button
        className="portal-button portal-button--primary spellcast-connect"
        onClick={() => navigateToView("connect")}
        type="button"
      >
        Explore platforms
        <ArrowRight aria-hidden="true" size={17} />
      </button>
    </div>
  );

  return (
    <section className="spellcast-dashboard" aria-labelledby="spellcast-title">
      <div className="spellcast-dashboard__layout">
        <aside
          className={`spellcast-sidebar${isMenuOpen ? " spellcast-sidebar--open" : ""}`}
          id="spellcast-navigation"
        >
          <button
            onClick={() => navigateToView("overview")}
            type="button"
            aria-label="Spellcast overview"
            className="spellcast-sidebar__brand"
          >
            <span className="spellcast-sidebar__brand-icon">
              <Sparkles aria-hidden="true" size={21} />
            </span>
            <span>Spellcast</span>
          </button>
          <nav aria-label="Spellcast sections">
            <ul className="spellcast-sidebar__items">
              {sidebarItems.map(({ id, label, icon: Icon, comingSoon }) => (
                <li key={id}>
                  <button
                    aria-current={activeView === id ? "page" : undefined}
                    className={`spellcast-sidebar__item${activeView === id ? " spellcast-sidebar__item--active" : ""}`}
                    onClick={() => navigateToView(id)}
                    type="button"
                  >
                    <Icon aria-hidden="true" size={19} />
                    <span>{label}</span>
                    {comingSoon ? (
                      <span className="spellcast-sidebar__badge">
                        Coming soon
                      </span>
                    ) : null}
                  </button>
                </li>
              ))}
            </ul>
          </nav>
          <p className="spellcast-sidebar__footer">SOCIAL WORKSPACE</p>
        </aside>

        <div className="spellcast-dashboard__main">
          <header className="spellcast-dashboard__header">
            <button
              aria-controls="spellcast-navigation"
              aria-expanded={isMenuOpen}
              aria-label={isMenuOpen ? "Close Spellcast menu" : "Open Spellcast menu"}
              className="spellcast-dashboard__menu-toggle"
              onClick={() => setIsMenuOpen((isOpen) => !isOpen)}
              type="button"
            >
              {isMenuOpen ? (
                <X aria-hidden="true" size={21} />
              ) : (
                <Menu aria-hidden="true" size={21} />
              )}
            </button>
            <div className="spellcast-dashboard__welcome">
              <p className="screen-eyebrow">SOCIAL WORKSPACE</p>
              <h1 id="spellcast-title">{viewTitles[activeView]}</h1>
              <p>{viewDescriptions[activeView]}</p>
            </div>
            <Link className="portal-back spellcast-dashboard__back" href="/">
              <ArrowLeft aria-hidden="true" size={16} />
              <span>Back to service hub</span>
            </Link>
          </header>

          {feedback ? (
          <div
              className={`spellcast-feedback spellcast-feedback--${feedback.tone}`}
              role={feedback.tone === "error" ? "alert" : "status"}
            >
              {feedback.tone === "success" ? (
                <Check aria-hidden="true" size={17} />
              ) : null}
            <span>{feedback.message}</span>
            {hasLoadError ? (
              <button
                className="spellcast-feedback__retry"
                disabled={isLoading}
                onClick={retryAccountLoad}
                type="button"
              >
                {isLoading ? "Retrying…" : "Retry"}
              </button>
            ) : null}
          </div>
          ) : null}

          <div className="spellcast-dashboard__content">
            {activeView === "overview" ? (
              <div className="spellcast-overview">
                <div className="spellcast-overview__top">
                  <div>
                    <p className="screen-eyebrow">READY WHEN YOU ARE</p>
                    <h2>Share something new</h2>
                    <p>Your next post starts with an idea.</p>
                  </div>
                  <button
                    className="portal-button portal-button--primary spellcast-compose-cta"
                    onClick={() => navigateToView("compose")}
                    type="button"
                  >
                    <PenLine aria-hidden="true" size={19} />
                    Compose
                  </button>
                </div>
                {summaryCards}
                <section
                  aria-labelledby="spellcast-quick-actions-title"
                  className="spellcast-accounts-panel spellcast-quick-actions"
                >
                  <div className="spellcast-accounts-panel__header">
                    <div>
                      <p className="screen-eyebrow">GET STARTED</p>
                      <h2 id="spellcast-quick-actions-title">Quick actions</h2>
                      <p>Pick up where you need to.</p>
                    </div>
                  </div>
                  <div className="spellcast-quick-actions__grid">
                    <button
                      className="spellcast-quick-action"
                      onClick={() => navigateToView("connect")}
                      type="button"
                    >
                      <span className="spellcast-quick-action__icon">
                        <Share2 aria-hidden="true" size={21} />
                      </span>
                      <span>
                        <strong>Connect a platform</strong>
                        <small>Bring a social channel into Spellcast</small>
                      </span>
                      <ArrowRight aria-hidden="true" size={19} />
                    </button>
                    <button
                      className="spellcast-quick-action"
                      onClick={() => navigateToView("accounts")}
                      type="button"
                    >
                      <span className="spellcast-quick-action__icon">
                        <UsersRound aria-hidden="true" size={21} />
                      </span>
                      <span>
                        <strong>Manage accounts</strong>
                        <small>Review your connected profiles</small>
                      </span>
                      <ArrowRight aria-hidden="true" size={19} />
                    </button>
                  </div>
                </section>
              </div>
            ) : null}

            {activeView === "connect" ? (
              <section
                aria-labelledby="spellcast-platforms-title"
                className="spellcast-accounts-panel"
              >
                <div className="spellcast-accounts-panel__header">
                  <div>
                    <p className="screen-eyebrow">CHANNELS</p>
                    <h2 id="spellcast-platforms-title">Connect a platform</h2>
                    <p>Connect Facebook or Instagram. More platforms are on the way.</p>
                  </div>
                </div>
                <div className="spellcast-platform-grid">
                  {platformCards.map(({ name, available }) => {
                    const connectedCount = accounts.filter(
                      (account) =>
                        account.platform.toLowerCase() === name.toLowerCase(),
                    ).length;

                    return (
                      <article
                        className={`spellcast-platform-card${available ? "" : " spellcast-platform-card--soon"}`}
                        key={name}
                      >
                        <span
                          aria-hidden="true"
                          className={`spellcast-platform-card__icon spellcast-account-card__icon--${name.toLowerCase()}`}
                        >
                          <PlatformIcon platform={name} />
                        </span>
                        <div className="spellcast-platform-card__details">
                          <h3>{name}</h3>
                          <p>
                            {available
                              ? connectedCount > 0
                                ? `${connectedCount} account${connectedCount === 1 ? "" : "s"} connected`
                                : "Connect your account to get started."
                              : "This platform is not available yet."}
                          </p>
                        </div>
                        {available ? (
                          <button
                            className="portal-button portal-button--primary spellcast-platform-card__action"
                            disabled={isConnecting || disconnectingId !== null}
                            onClick={connectAccounts}
                            type="button"
                          >
                            {isConnecting ? "Connecting…" : "Connect"}
                          </button>
                        ) : (
                          <span className="spellcast-platform-card__badge">
                            Coming soon
                          </span>
                        )}
                      </article>
                    );
                  })}
                </div>
              </section>
            ) : null}

            {activeView === "accounts" ? (
              <section
                aria-labelledby="spellcast-accounts-title"
                className="spellcast-accounts-panel"
              >
                <div className="spellcast-accounts-panel__header">
                  <div>
                    <p className="screen-eyebrow">YOUR CHANNELS</p>
                    <h2 id="spellcast-accounts-title">Connected accounts</h2>
                    <p>Review status or disconnect a social profile.</p>
                  </div>
                  <button
                    className="portal-button portal-button--primary spellcast-connect"
                    disabled={isConnecting || disconnectingId !== null}
                    onClick={() => navigateToView("connect")}
                    type="button"
                  >
                    <Sparkles aria-hidden="true" size={17} />
                    Connect a platform
                  </button>
                </div>
                {accountList}
              </section>
            ) : null}

            {["compose", "calendar", "history", "drafts", "settings"].includes(activeView) ? (
              <section
                aria-labelledby="spellcast-coming-soon-title"
                className="spellcast-accounts-panel spellcast-coming-soon"
              >
                <span className="spellcast-empty-state__icon">
                  {activeView === "compose" ? (
                    <PenLine aria-hidden="true" size={24} />
                  ) : activeView === "calendar" ? (
                    <CalendarDays aria-hidden="true" size={24} />
                  ) : activeView === "history" ? (
                    <Clock3 aria-hidden="true" size={24} />
                  ) : activeView === "drafts" ? (
                    <FileText aria-hidden="true" size={24} />
                  ) : (
                    <Settings aria-hidden="true" size={24} />
                  )}
                </span>
                <span className="spellcast-platform-card__badge">
                  Coming soon
                </span>
                <h2 id="spellcast-coming-soon-title">{viewTitles[activeView]}</h2>
                <p>
                  {activeView === "settings"
                    ? "Workspace settings are on the way. Your connected account data remains available in Accounts."
                    : `${viewDescriptions[activeView]} This section is coming soon.`}
                </p>
              </section>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { createAuthHref } from "@/lib/auth-routes";
import { createClient } from "@/lib/supabase/client";

const unavailableLinks = ["Contact / support"] as const;
const socialPlatforms = ["WhatsApp", "Facebook", "Instagram", "TikTok", "X"] as const;

export function PortalMenu() {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [authMessage, setAuthMessage] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const supabase = createClient();
    if (!supabase) {
      return;
    }

    let active = true;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) {
        setIsAuthenticated(Boolean(session?.user));
      }
    });

    void supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (active) {
          if (error) {
            setAuthMessage("Your sign-in status could not be checked.");
            return;
          }
          setIsAuthenticated(Boolean(data.session?.user));
        }
      })
      .catch(() => {
        if (active) {
          setAuthMessage("Your sign-in status could not be checked.");
        }
      });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    function handlePointerDown(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !menuRef.current?.contains(event.target)
      ) {
        setIsOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  function closeMenu() {
    setIsOpen(false);
  }

  function handleAuthNavigation(
    event: MouseEvent<HTMLAnchorElement>,
    route: "/login" | "/signup",
  ) {
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }

    event.preventDefault();
    const currentDestination = `${window.location.pathname}${window.location.search}`;
    router.push(createAuthHref(route, currentDestination));
    closeMenu();
  }

  async function handleSignOut() {
    const supabase = createClient();
    if (!supabase) {
      setAuthMessage("Supabase is not configured.");
      return;
    }

    setIsSigningOut(true);
    setAuthMessage(null);
    try {
      const { error } = await supabase.auth.signOut();
      if (error) {
        setAuthMessage("You could not be signed out. Please try again.");
        return;
      }

      setIsAuthenticated(false);
      closeMenu();
      router.refresh();
    } catch {
      setAuthMessage("You could not be signed out. Please try again.");
    } finally {
      setIsSigningOut(false);
    }
  }

  return (
    <div className="portal-menu" ref={menuRef}>
      <button
        aria-controls="portal-menu-panel"
        aria-expanded={isOpen}
        aria-label={isOpen ? "Close menu" : "Open menu"}
        className="portal-button portal-menu__trigger"
        onClick={() => setIsOpen((open) => !open)}
        ref={triggerRef}
        type="button"
      >
        <svg aria-hidden="true" className="portal-menu__icon" viewBox="0 0 20 20">
          <path d="M3 5.5h14M3 10h14M3 14.5h14" />
        </svg>
        <span>Menu</span>
      </button>

      {isOpen && (
        <div
          aria-hidden="true"
          className="portal-menu__backdrop"
          onClick={closeMenu}
        />
      )}

      <nav
        aria-label="Quick links and social channels"
        className="portal-menu__panel"
        id="portal-menu-panel"
        hidden={!isOpen}
      >
        <p className="portal-menu__eyebrow">Explore WiZrd Labs</p>
        <ul className="portal-menu__links">
          {isAuthenticated ? (
            <>
              <li>
                <Link
                  className="portal-menu__link portal-menu__link--available"
                  href="/account"
                  onClick={closeMenu}
                >
                  <span>My profile</span>
                  <span aria-hidden="true" className="portal-menu__arrow">
                    ↗
                  </span>
                </Link>
              </li>
              <li>
                <button
                  className="portal-menu__link portal-menu__link--available"
                  disabled={isSigningOut}
                  onClick={handleSignOut}
                  type="button"
                >
                  <span>{isSigningOut ? "Signing out…" : "Sign out"}</span>
                </button>
              </li>
            </>
          ) : (
            <>
              <li>
                <Link
                  className="portal-menu__link portal-menu__link--available"
                  href="/login"
                  onClick={(event) => handleAuthNavigation(event, "/login")}
                >
                  <span>Sign in</span>
                  <span aria-hidden="true" className="portal-menu__arrow">
                    ↗
                  </span>
                </Link>
              </li>
              <li>
                <Link
                  className="portal-menu__link portal-menu__link--available"
                  href="/signup"
                  onClick={(event) => handleAuthNavigation(event, "/signup")}
                >
                  <span>Create account</span>
                  <span aria-hidden="true" className="portal-menu__arrow">
                    ↗
                  </span>
                </Link>
              </li>
            </>
          )}
          <li>
            <Link
              className="portal-menu__link portal-menu__link--available"
              href="/reviews"
              onClick={closeMenu}
            >
              <span>Reviews</span>
              <span aria-hidden="true" className="portal-menu__arrow">
                ↗
              </span>
            </Link>
          </li>
          {unavailableLinks.map((label) => (
            <li key={label}>
              <button
                className="portal-menu__link"
                disabled
                title={`${label} is coming soon`}
                type="button"
              >
                <span>{label}</span>
                <span className="portal-menu__status">Coming soon</span>
              </button>
            </li>
          ))}
          {authMessage && (
            <li>
              <p className="portal-menu__error" role="status">
                {authMessage}
              </p>
            </li>
          )}
          <li>
            <Link
              className="portal-menu__link portal-menu__link--available"
              href="/#about"
              onClick={closeMenu}
            >
              <span>How we work</span>
              <span aria-hidden="true" className="portal-menu__arrow">
                ↗
              </span>
            </Link>
          </li>
        </ul>

        <div className="portal-menu__social">
          <p className="portal-menu__eyebrow">Follow us on</p>
          <ul className="portal-menu__social-list">
            {socialPlatforms.map((platform) => (
              <li className="portal-menu__social-item" key={platform}>
                {platform}
              </li>
            ))}
          </ul>
          <p className="portal-menu__note">
            Official social links are not connected yet.
          </p>
        </div>
      </nav>
    </div>
  );
}

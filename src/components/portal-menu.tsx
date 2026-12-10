"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

const unavailableLinks = ["Sign in", "Reviews", "Contact / support"] as const;
const socialPlatforms = ["WhatsApp", "Facebook", "Instagram", "TikTok", "X"] as const;

export function PortalMenu() {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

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

      <nav
        aria-label="Quick links and social channels"
        className="portal-menu__panel"
        id="portal-menu-panel"
        hidden={!isOpen}
      >
        <p className="portal-menu__eyebrow">Explore WiZrd Labs</p>
        <ul className="portal-menu__links">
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
          <li>
            <Link
              className="portal-menu__link portal-menu__link--available"
              href="/#about"
              onClick={closeMenu}
            >
              <span>About</span>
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

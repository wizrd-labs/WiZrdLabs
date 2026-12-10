"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

const reducedMotionQuery = "(prefers-reduced-motion: reduce)";
const headlines = [
  "A digital presence, built to move you forward.",
  "Build your next big idea into something real.",
  "Make your business easier to find and trust.",
  "Thoughtful digital solutions, designed around your goals.",
  "Turn your vision into a polished digital experience.",
  "Bring your website, brand, and workflows together.",
  "Create a clearer path from idea to launch.",
  "Modern tools for the business you are building.",
  "Build customer experiences that feel simple and seamless.",
  "A stronger digital foundation for what comes next.",
  "Shape the next chapter of your business online.",
  "Make your next move with clarity and confidence.",
] as const;

function subscribeToReducedMotion(onChange: () => void) {
  const mediaQuery = window.matchMedia(reducedMotionQuery);
  mediaQuery.addEventListener("change", onChange);

  return () => mediaQuery.removeEventListener("change", onChange);
}

function getReducedMotionPreference() {
  return window.matchMedia(reducedMotionQuery).matches;
}

function getServerReducedMotionPreference() {
  return true;
}

export function RotatingHeadline() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const prefersReducedMotion = useSyncExternalStore(
    subscribeToReducedMotion,
    getReducedMotionPreference,
    getServerReducedMotionPreference,
  );

  useEffect(() => {
    if (isPaused || prefersReducedMotion) {
      return;
    }

    const intervalId = window.setInterval(() => {
      setActiveIndex((index) => (index + 1) % headlines.length);
    }, 3000);

    return () => window.clearInterval(intervalId);
  }, [isPaused, prefersReducedMotion]);

  return (
    <>
      <div className="hub-intro__eyebrow">
        <p className="screen-eyebrow">WiZrd Labs / Digital Services</p>
        {!prefersReducedMotion ? (
          <button
            aria-label={
              isPaused ? "Resume rotating headlines" : "Pause rotating headlines"
            }
            className="hub-intro__rotation-toggle"
            data-state={isPaused ? "paused" : "playing"}
            onClick={() => setIsPaused((paused) => !paused)}
            type="button"
          >
            <svg aria-hidden="true" viewBox="0 0 20 20">
              {isPaused ? (
                <path d="M7 4.5v11l9-5.5-9-5.5Z" />
              ) : (
                <path d="M6.5 5v10M13.5 5v10" />
              )}
            </svg>
          </button>
        ) : null}
      </div>
      <h1 aria-live="off" id="hub-title">
        <span className="hub-intro__headline-copy" key={activeIndex}>
          {headlines[activeIndex]}
        </span>
      </h1>
    </>
  );
}

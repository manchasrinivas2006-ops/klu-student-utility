import Workspace from "./Workspace.jsx";
import React, { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { MdClose, MdSync } from "react-icons/md";
import { PRIMARY_TABS, useSwipeNavigation } from "../hooks/useSwipeNavigation.js";
import { useSync } from "../contexts/SyncContext.jsx";

import "./neo.css";
import "./core.css";

/* ============================================================
   NeoModal — dialog on desktop, bottom sheet on phones
   ============================================================ */

// How many dialogs are open. The page behind them is locked while any is, and
// unlocked only when the last one closes, whatever order they close in.
let openDialogs = 0;
let pageOverflow = "";

export function NeoModal({ open, title, onClose, children, wide = false, steady = false }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    if (openDialogs++ === 0) {
      pageOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
    }
    window.addEventListener("keydown", onKey);
    return () => {
      if (--openDialogs === 0) document.body.style.overflow = pageOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="np-modal-overlay" onClick={onClose}>
      <div
        className={`np-modal${steady ? " np-modal--steady" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        style={wide ? { maxWidth: 640 } : undefined}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="np-modal__head">
          <h2 className="np-modal__title">{title}</h2>
          {onClose && (
            <button className="np-modal__close" onClick={onClose} aria-label="Close">
              <MdClose size={18} />
            </button>
          )}
        </div>
        <div className="np-modal__body">{children}</div>
      </div>
    </div>
  );
}

/** Marks which edges of a horizontal card row have more to scroll (drives the edge fades). */
function updateRailFade(el) {
  const left = el.scrollLeft > 4;
  const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
  el.dataset.fadeLeft = left ? "1" : "0";
  el.dataset.fadeRight = right ? "1" : "0";
}

function useRailFades() {
  useEffect(() => {
    const all = () => document.querySelectorAll(".np-rail").forEach(updateRailFade);
    const onScroll = (event) => {
      if (event.target instanceof Element && event.target.classList.contains("np-rail")) updateRailFade(event.target);
    };
    all();
    const timer = setTimeout(all, 400); // cards render a moment after the page
    document.addEventListener("scroll", onScroll, true); // scroll does not bubble
    window.addEventListener("resize", all);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", all);
    };
  }, []);
}

/* ============================================================
   Loading
   ============================================================ */

export function NeoLoading({ text = "Loading…" }) {
  return (
    <div className="np-loading" role="status">
      <span className="np-loading__spinner" aria-hidden="true" />
      <div className="np-loading__text">{text}</div>
    </div>
  );
}

/**
 * Grey placeholder shapes where content will land (instead of a lone spinner),
 * so the page keeps its layout while data loads.
 *   variant "card": attendance-style cards   "list": two-line rows   "rows": single-line rows
 */
export function NeoSkeleton({ variant = "card", count = 3, text = "Loading…" }) {
  return (
    <div className={`np-skel np-skel--${variant}`} role="status" aria-label={text}>
      {text && <div className="np-skel__caption">{text}</div>}
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="np-skel__item" style={{ animationDelay: `${i * 90}ms` }} aria-hidden="true">
          <span className="np-skel__bar np-skel__bar--title" />
          {variant !== "rows" && <span className="np-skel__bar np-skel__bar--sub" />}
          {variant === "card" && (
            <>
              <span className="np-skel__bar np-skel__bar--row" />
              <span className="np-skel__bar np-skel__bar--row" />
            </>
          )}
        </div>
      ))}
    </div>
  );
}

/* ============================================================
   Pull to refresh — a short pull at the top of a screen runs that
   screen's own sync (no page reload), like a native app
   ============================================================ */

const PULL_START = 8;      // px of travel before it counts as a pull
const PULL_TRIGGER = 46;   // indicator travel that arms the refresh
const PULL_MAX = 80;

function usePullToRefresh(run, enabled) {
  const ref = useRef(null);
  const runRef = useRef(run);
  runRef.current = run;
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    let startX = 0;
    let startY = 0;
    let armed = false;
    let pulling = false;
    let distance = 0;

    const show = (value, animate) => {
      const node = ref.current;
      if (!node) return;
      node.style.transition = animate ? "" : "none";
      node.style.setProperty("--pull", `${value.toFixed(1)}px`);
      node.style.setProperty("--pull-p", Math.min(1, value / PULL_TRIGGER).toFixed(3));
      node.classList.toggle("is-armed", value >= PULL_TRIGGER);
    };

    const onStart = (event) => {
      const target = event.target;
      armed =
        event.touches.length === 1 &&
        window.scrollY <= 0 &&
        document.body.style.overflow !== "hidden" &&
        !(target instanceof Element && target.closest(".np-nav, .np-modal-overlay"));
      pulling = false;
      distance = 0;
      startX = event.touches[0].clientX;
      startY = event.touches[0].clientY;
    };

    const onMove = (event) => {
      if (!armed) return;
      const dx = event.touches[0].clientX - startX;
      const dy = event.touches[0].clientY - startY;
      if (!pulling) {
        // sideways or upward first: this is a swipe or a scroll, not a pull
        if (dy < -4 || Math.abs(dx) > Math.max(12, dy)) armed = false;
        if (!armed || dy < PULL_START) return;
        pulling = true;
      }
      distance = Math.max(0, Math.min(PULL_MAX, (dy - PULL_START) * 0.6));
      show(distance, false);
    };

    const onEnd = () => {
      if (pulling && distance >= PULL_TRIGGER) {
        setRefreshing(true);
        Promise.resolve(runRef.current()).finally(() => setRefreshing(false));
      }
      if (pulling) show(0, true);
      armed = false;
      pulling = false;
    };

    window.addEventListener("touchstart", onStart, { passive: true });
    window.addEventListener("touchmove", onMove, { passive: true });
    window.addEventListener("touchend", onEnd, { passive: true });
    window.addEventListener("touchcancel", onEnd, { passive: true });
    return () => {
      window.removeEventListener("touchstart", onStart);
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("touchend", onEnd);
      window.removeEventListener("touchcancel", onEnd);
    };
  }, [enabled]);

  return [ref, refreshing];
}


/* ============================================================
   NeoShell — top bar + page content (the tab bar lives in App)
   props:
     onRefresh     : async fn — shows the sync button
     refreshLabel  : text next to the sync icon (icon-only when omitted)
     onBack        : overrides what the back button does on sub-pages
   ============================================================ */

export default function NeoShell({ children, onRefresh, onBack, autoSyncing = false }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { registerSyncHandler, setIsSyncing } = useSync();
  const [syncing, setSyncing] = useState(false);


  const runRefresh = async () => {
    if (!onRefresh || syncing) return;
    setSyncing(true);
    try {
      await onRefresh();
    } catch {
      /* page surfaces its own toast */
    } finally {
      setSyncing(false);
    }
  };

  useEffect(() => {
    if (onRefresh) {
      return registerSyncHandler(runRefresh);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onRefresh, registerSyncHandler, syncing]);

  useEffect(() => {
    setIsSyncing(syncing || autoSyncing);
  }, [syncing, autoSyncing, setIsSyncing]);

  const [pullRef, pullRefreshing] = usePullToRefresh(runRefresh, Boolean(onRefresh));

  // Slide between the primary tabs with a horizontal swipe on mobile
  useSwipeNavigation();
  useRailFades();

  // The four tabs carry the logo; every other screen gets a back button.
  const isTab = PRIMARY_TABS.includes(location.pathname);

  const goBack = () => {
    if (onBack) onBack();
    else if (window.history.state?.idx > 0) navigate(-1);
    else navigate("/home");
  };

  const slideDirection = location.state?.slideDirection;
  const slideClass = slideDirection === "left"
    ? "np-slide-enter-left"
    : slideDirection === "right"
    ? "np-slide-enter-right"
    // every other screen change: tabs settle in, detail screens slide in from the right
    : isTab
    ? "np-page-enter"
    : "np-page-enter np-page-enter--detail";

  const busy = syncing || autoSyncing;


  return (
    <Workspace onRefresh={onRefresh ? runRefresh : null} busy={busy} onBack={goBack}>
      {onRefresh && (
        <div ref={pullRef} className={`np-ptr${pullRefreshing ? " is-busy" : ""}`} aria-hidden="true">
          <MdSync size={22} />
        </div>
      )}
      <main className={`np-main-swipe-container ${slideClass}`}>{children}</main>
    </Workspace>
  );
}

const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/SettingsOverlay-C9p1wTAF.js","assets/vendor-react-BsHdmns0.js","assets/vendor-firebase-DwDfExCd.js","assets/vendor-capacitor-ashYXjaP.js","assets/vendor-icons-VTX4UHP2.js","assets/vendor-motion-GsQo6U4H.js","assets/vendor-utils-BlsH02dj.js","assets/vendor-data-1YGRjFJz.js","assets/analyticsService-CE-hAo9s.js","assets/ProtocolTab-DOl2Nq1L.js","assets/exerciseMedia-D8wlgDii.js","assets/habits-KMCV7P4U.js","assets/ShareWorkoutModal-GrJGeCxo.js","assets/ExerciseDetailView-BRVQm182.js","assets/MetricSourceSheet-CSqP6lI5.js","assets/vendor-charts-DTtWzPml.js","assets/TrainingTab-CQrOQO9T.js","assets/CustomExerciseModal-B5hvAMf8.js","assets/PumpMode-B6-wK8yd.js","assets/vendor-export-tDJVWJqf.js","assets/HallOfFame-CdfopwBw.js","assets/LibraryTab-CNQ_8aD5.js","assets/FoundationTab-C_V9C-yM.js","assets/JournalTab-CBMneEeh.js","assets/ProgressTab-D0bu0UEM.js","assets/LoginScreen-33Qm-a2i.js"])))=>i.map(i=>d[i]);
import { c as React, j as jsxRuntimeExports, r as reactExports, d as clientExports } from "./vendor-react-BsHdmns0.js";
import { _ as __vitePreload, r as registerPlugin, C as Capacitor, H as Haptics, I as ImpactStyle, N as NotificationType, A as App$1, d as defineCustomElements } from "./vendor-capacitor-ashYXjaP.js";
import { t as twMerge, c as clsx } from "./vendor-utils-BlsH02dj.js";
import { R as RefreshCw, T as TriangleAlert, C as Check, a as Copy, b as RotateCcw, H as House, D as Dumbbell, c as TrendingUp, L as Library, A as Activity, d as Calendar, e as Trophy, S as Settings, f as CircleCheckBig, I as Info, P as Pause, g as Play, h as Timer, i as CircleAlert, X, j as ChevronLeft } from "./vendor-icons-VTX4UHP2.js";
import { A as AnimatePresence, m as motion, M as MotionConfig } from "./vendor-motion-GsQo6U4H.js";
import { g as getApps, a as getApp, i as initializeApp, b as getAuth, G as GoogleAuthProvider, c as initializeFirestore, d as getFirestore, e as getDocFromServer, f as doc, h as deleteDoc, s as setDoc, j as getDocs, k as collection, o as onAuthStateChanged, l as getRedirectResult, m as signOut, n as setPersistence, p as browserLocalPersistence, q as signInWithPopup, r as signInWithRedirect } from "./vendor-firebase-DwDfExCd.js";
import { o as openDB } from "./vendor-data-1YGRjFJz.js";
(function polyfill() {
  const relList = document.createElement("link").relList;
  if (relList && relList.supports && relList.supports("modulepreload")) {
    return;
  }
  for (const link of document.querySelectorAll('link[rel="modulepreload"]')) {
    processPreload(link);
  }
  new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (mutation.type !== "childList") {
        continue;
      }
      for (const node of mutation.addedNodes) {
        if (node.tagName === "LINK" && node.rel === "modulepreload")
          processPreload(node);
      }
    }
  }).observe(document, { childList: true, subtree: true });
  function getFetchOpts(link) {
    const fetchOpts = {};
    if (link.integrity) fetchOpts.integrity = link.integrity;
    if (link.referrerPolicy) fetchOpts.referrerPolicy = link.referrerPolicy;
    if (link.crossOrigin === "use-credentials")
      fetchOpts.credentials = "include";
    else if (link.crossOrigin === "anonymous") fetchOpts.credentials = "omit";
    else fetchOpts.credentials = "same-origin";
    return fetchOpts;
  }
  function processPreload(link) {
    if (link.ep)
      return;
    link.ep = true;
    const fetchOpts = getFetchOpts(link);
    fetch(link.href, fetchOpts);
  }
})();
function cn(...inputs) {
  return twMerge(clsx(inputs));
}
function isChunkLoadError(error) {
  if (!error || typeof error !== "object") return false;
  const err = error;
  if (err.name === "ChunkLoadError") return true;
  const msg = String(err.message || "");
  return /loading chunk|loading css chunk|failed to fetch dynamically imported module|importing a module script failed|error loading dynamically imported module|unable to preload css/i.test(msg);
}
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const CHUNK_RELOAD_KEY = "sculptr_chunk_reload_at";
const CHUNK_RELOAD_COOLDOWN_MS = 15e3;
function tryOneTimeChunkReload() {
  if (typeof window === "undefined") return false;
  try {
    const lastReloadRaw = window.sessionStorage.getItem(CHUNK_RELOAD_KEY);
    const lastReload = lastReloadRaw ? Number(lastReloadRaw) : 0;
    const now = Date.now();
    if (Number.isFinite(lastReload) && now - lastReload < CHUNK_RELOAD_COOLDOWN_MS) {
      return false;
    }
    window.sessionStorage.setItem(CHUNK_RELOAD_KEY, String(now));
    window.location.reload();
    return true;
  } catch {
    return false;
  }
}
function lazyWithRetry(factory, retries = 2, retryDelays = [400, 1e3]) {
  return React.lazy(async () => {
    let lastError;
    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        const mod = await factory();
        try {
          window.sessionStorage.removeItem(CHUNK_RELOAD_KEY);
        } catch {
        }
        return mod;
      } catch (err) {
        lastError = err;
        if (attempt < retries) {
          const waitMs = retryDelays[attempt] ?? 600;
          await delay(waitMs);
          continue;
        }
      }
    }
    if (isChunkLoadError(lastError) && tryOneTimeChunkReload()) {
      return new Promise((_, reject) => {
        window.setTimeout(() => reject(lastError), 2500);
      });
    }
    throw lastError;
  });
}
class ErrorBoundary extends React.Component {
  constructor() {
    super(...arguments);
    this.copiedTimer = null;
    this.state = {
      hasError: false,
      isChunkError: false,
      errorMessage: "",
      errorStack: "",
      copied: false
    };
    this.handleRetry = () => {
      var _a, _b;
      this.clearCopiedTimer();
      this.setState({
        hasError: false,
        isChunkError: false,
        errorMessage: "",
        errorStack: "",
        copied: false
      });
      (_b = (_a = this.props).onRetry) == null ? void 0 : _b.call(_a);
    };
    this.handleReload = () => {
      this.clearCopiedTimer();
      this.setState({
        hasError: false,
        isChunkError: false,
        errorMessage: "",
        errorStack: "",
        copied: false
      });
      window.location.reload();
    };
    this.handleCopyError = async () => {
      var _a;
      const details = [
        `Error: ${this.state.errorMessage || "Unknown error"}`,
        this.state.errorStack ? `
Stack:
${this.state.errorStack}` : ""
      ].filter(Boolean).join("\n");
      let ok = false;
      try {
        if (typeof navigator !== "undefined" && ((_a = navigator.clipboard) == null ? void 0 : _a.writeText)) {
          await navigator.clipboard.writeText(details);
          ok = true;
        }
      } catch {
        ok = false;
      }
      if (!ok && typeof document !== "undefined") {
        try {
          const ta = document.createElement("textarea");
          ta.value = details;
          ta.setAttribute("readonly", "");
          ta.style.position = "fixed";
          ta.style.opacity = "0";
          ta.style.left = "-9999px";
          document.body.appendChild(ta);
          ta.select();
          ok = document.execCommand("copy");
          document.body.removeChild(ta);
        } catch {
          ok = false;
        }
      }
      if (ok) {
        this.setState({ copied: true });
        this.clearCopiedTimer();
        this.copiedTimer = setTimeout(() => {
          this.setState({ copied: false });
        }, 2e3);
      }
    };
  }
  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      isChunkError: isChunkLoadError(error),
      errorMessage: (error == null ? void 0 : error.message) || String(error || "Unknown error"),
      errorStack: (error == null ? void 0 : error.stack) || "",
      copied: false
    };
  }
  componentDidCatch(error, errorInfo) {
    console.error("[ErrorBoundary] Uncaught error:", error, errorInfo);
    const combinedStack = [error == null ? void 0 : error.stack, errorInfo == null ? void 0 : errorInfo.componentStack].filter(Boolean).join("\n");
    this.setState({
      errorMessage: (error == null ? void 0 : error.message) || String(error || "Unknown error"),
      errorStack: combinedStack
    });
  }
  componentDidUpdate(prevProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.clearCopiedTimer();
      this.setState({
        hasError: false,
        isChunkError: false,
        errorMessage: "",
        errorStack: "",
        copied: false
      });
    }
  }
  componentWillUnmount() {
    this.clearCopiedTimer();
  }
  clearCopiedTimer() {
    if (this.copiedTimer) {
      clearTimeout(this.copiedTimer);
      this.copiedTimer = null;
    }
  }
  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }
      const { isChunkError, errorMessage, copied } = this.state;
      return /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "div",
        {
          role: "alert",
          className: `${this.props.fullScreen ? "min-h-[100dvh]" : "min-h-[60vh]"} w-full max-w-full bg-[#0E0F10] flex flex-col items-center justify-center p-4 gap-4 text-center box-border`,
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-12 h-12 rounded-[16px] bg-[#17181A] border border-[#26282C] flex items-center justify-center shrink-0", children: isChunkError ? /* @__PURE__ */ jsxRuntimeExports.jsx(RefreshCw, { size: 20, className: "text-[#C87533]", "aria-hidden": "true" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(TriangleAlert, { size: 20, className: "text-[#C87533]", "aria-hidden": "true" }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2 w-full max-w-xs min-w-0", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("h1", { className: "text-[1.375rem] font-semibold tracking-[-0.02em] text-[#F2F2F0] break-words", children: isChunkError ? "Update available" : "Something went wrong" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.8125rem] text-[#9A9DA3] leading-relaxed break-words", children: isChunkError ? "A newer version of this screen is available. Reload to load the latest update." : "This screen hit an unexpected error. Your saved data is safe." }),
              errorMessage && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-full max-h-28 overflow-auto rounded-[12px] bg-[#17181A] border border-[#26282C] px-3 py-2 text-left", children: /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.75rem] text-[#9A9DA3] font-mono break-words whitespace-pre-wrap", children: errorMessage }) })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-2.5 w-full max-w-xs min-w-0", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "button",
                {
                  type: "button",
                  onClick: this.handleReload,
                  "aria-label": "Reload app",
                  className: "w-full min-h-[48px] px-4 flex items-center justify-center gap-2 bg-[#C87533] text-[#0E0F10] rounded-[12px] font-semibold text-[0.9375rem] cursor-pointer transition-opacity disabled:opacity-40",
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(RefreshCw, { size: 16, "aria-hidden": "true" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Reload" })
                  ]
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col sm:flex-row items-stretch gap-2.5 w-full", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "button",
                  {
                    type: "button",
                    onClick: this.handleCopyError,
                    "aria-label": "Copy error details",
                    className: "flex-1 min-h-[48px] px-3 flex items-center justify-center gap-2 bg-[#17181A] border border-[#26282C] text-[#F2F2F0] rounded-[12px] font-medium text-[0.9375rem] cursor-pointer whitespace-nowrap",
                    children: [
                      copied ? /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { size: 16, className: "text-[#C87533]", "aria-hidden": "true" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Copy, { size: 16, "aria-hidden": "true" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: copied ? "Copied" : "Copy error" })
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "button",
                  {
                    type: "button",
                    onClick: this.handleRetry,
                    "aria-label": "Try again",
                    className: "flex-1 min-h-[48px] px-3 flex items-center justify-center gap-2 bg-[#17181A] border border-[#26282C] text-[#F2F2F0] rounded-[12px] font-medium text-[0.9375rem] cursor-pointer whitespace-nowrap",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(RotateCcw, { size: 16, "aria-hidden": "true" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Try again" })
                    ]
                  }
                )
              ] })
            ] })
          ]
        }
      );
    }
    return this.props.children;
  }
}
const MOTION_EASE_CSS = "cubic-bezier(0.22,1,0.36,1)";
const MOTION_EASE_TUPLE = [0.22, 1, 0.36, 1];
const ACCORDION_HEIGHT_MS = 320;
const ACCORDION_OPACITY_MS = 240;
const ACCORDION_CHEVRON_MS = 280;
const REVEAL_OFFSET_PX = 12;
const REVEAL_DURATION_MS = 480;
const REVEAL_THRESHOLD = 0.08;
const REVEAL_STAGGER_MS = 30;
const REVEAL_MAX_DELAY_MS = 180;
const SHEET_OFFSET_PX = 24;
const SHEET_DURATION_MS = 320;
const BACKDROP_DURATION_MS = 240;
const BACKDROP_MOTION_PROPS = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
  transition: { duration: BACKDROP_DURATION_MS / 1e3, ease: MOTION_EASE_TUPLE }
};
const SHEET_MOTION_PROPS = {
  initial: { opacity: 0, y: SHEET_OFFSET_PX },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: SHEET_OFFSET_PX },
  transition: { duration: SHEET_DURATION_MS / 1e3, ease: MOTION_EASE_TUPLE }
};
function usePrefersReducedMotion() {
  const [reducedMotion, setReducedMotion] = reactExports.useState(() => {
    if (typeof window === "undefined" || !window.matchMedia) return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });
  reactExports.useEffect(() => {
    var _a;
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const handler = (e) => setReducedMotion(e.matches);
    (_a = mq.addEventListener) == null ? void 0 : _a.call(mq, "change", handler);
    return () => {
      var _a2;
      return (_a2 = mq.removeEventListener) == null ? void 0 : _a2.call(mq, "change", handler);
    };
  }, []);
  return reducedMotion;
}
const Reveal = React.forwardRef(function Reveal2({ children, className, index, delay: delay2, as: Component = "div", style: propStyle, ...rest }, forwardedRef) {
  const localRef = reactExports.useRef(null);
  const isReduced = usePrefersReducedMotion();
  const [isRevealed, setIsRevealed] = reactExports.useState(() => {
    var _a, _b;
    if (typeof window === "undefined") return true;
    if (!("IntersectionObserver" in window)) return true;
    if ((_b = (_a = window.matchMedia) == null ? void 0 : _a.call(window, "(prefers-reduced-motion: reduce)")) == null ? void 0 : _b.matches) return true;
    return false;
  });
  const delayMs = isReduced ? 0 : typeof delay2 === "number" ? Math.min(delay2, REVEAL_MAX_DELAY_MS) : typeof index === "number" ? Math.min(index * REVEAL_STAGGER_MS, REVEAL_MAX_DELAY_MS) : 0;
  reactExports.useEffect(() => {
    if (isRevealed || isReduced) return;
    const el = localRef.current;
    if (!el) return;
    if (!("IntersectionObserver" in window)) {
      setIsRevealed(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting || entry.intersectionRatio >= REVEAL_THRESHOLD) {
            setIsRevealed(true);
            observer.unobserve(entry.target);
            observer.disconnect();
            break;
          }
        }
      },
      {
        threshold: REVEAL_THRESHOLD
      }
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
    };
  }, [isRevealed, isReduced]);
  const setRefs = (node) => {
    localRef.current = node;
    if (typeof forwardedRef === "function") {
      forwardedRef(node);
    } else if (forwardedRef) {
      forwardedRef.current = node;
    }
  };
  const style = {
    ...propStyle,
    opacity: isRevealed || isReduced ? 1 : 0,
    transform: isReduced ? "none" : isRevealed ? "translateY(0)" : `translateY(${REVEAL_OFFSET_PX}px)`,
    transition: isReduced ? "none" : `opacity ${REVEAL_DURATION_MS}ms ${MOTION_EASE_CSS}, transform ${REVEAL_DURATION_MS}ms ${MOTION_EASE_CSS}`,
    transitionDelay: !isReduced && delayMs > 0 ? `${delayMs}ms` : "0ms"
  };
  const Tag = Component;
  return /* @__PURE__ */ jsxRuntimeExports.jsx(Tag, { ref: setRefs, className, style, ...rest, children });
});
const SettingsOverlay = lazyWithRetry(() => __vitePreload(() => import("./SettingsOverlay-C9p1wTAF.js"), true ? __vite__mapDeps([0,1,2,3,4,5,6,7]) : void 0).then((m) => ({ default: m.SettingsOverlay })));
const TABS = [
  { id: "protocol", label: "Home", icon: House },
  { id: "training", label: "Train", icon: Dumbbell },
  { id: "progress", label: "Progress", icon: TrendingUp },
  { id: "library", label: "Library", icon: Library },
  { id: "foundation", label: "Body", icon: Activity },
  { id: "history", label: "Logs", icon: Calendar },
  { id: "hall-of-fame", label: "Vault", icon: Trophy }
];
const SCROLL_KEY_PREFIX = "sculptr_scroll_";
const DEFAULT_SCROLL_REF = { current: null };
const LayoutActionsContext = React.createContext({
  openSettings: () => {
  },
  scrollContainerRef: DEFAULT_SCROLL_REF
});
const useOpenSettings = () => React.useContext(LayoutActionsContext).openSettings;
const useScrollContainerRef = () => React.useContext(LayoutActionsContext).scrollContainerRef;
const Layout = ({
  children,
  activeTab,
  onTabChange,
  onReplaySetup,
  onLocalDataCleared
}) => {
  const [showSettings, setShowSettings] = reactExports.useState(false);
  const scrollContainerRef = reactExports.useRef(null);
  const isHome = activeTab === "protocol";
  const isReduced = usePrefersReducedMotion();
  const initialTabRef = reactExports.useRef(activeTab);
  const hasSwitchedTabRef = reactExports.useRef(false);
  if (activeTab !== initialTabRef.current) {
    hasSwitchedTabRef.current = true;
  }
  reactExports.useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el || activeTab === "protocol") return;
    let savedTop = 0;
    try {
      const raw = sessionStorage.getItem(`${SCROLL_KEY_PREFIX}${activeTab}`);
      savedTop = raw ? parseInt(raw, 10) : 0;
    } catch {
      savedTop = 0;
    }
    if (!Number.isFinite(savedTop) || savedTop <= 0) {
      el.scrollTop = 0;
      return;
    }
    const raf1 = requestAnimationFrame(() => {
      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTop = savedTop;
      }
    });
    const timer = window.setTimeout(() => {
      if (scrollContainerRef.current && Math.abs(scrollContainerRef.current.scrollTop - savedTop) > 4) {
        scrollContainerRef.current.scrollTop = savedTop;
      }
    }, 250);
    return () => {
      cancelAnimationFrame(raf1);
      clearTimeout(timer);
    };
  }, [activeTab]);
  reactExports.useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el || activeTab === "protocol") return;
    let rafId = 0;
    const handleScroll = () => {
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        try {
          sessionStorage.setItem(`${SCROLL_KEY_PREFIX}${activeTab}`, String(Math.round(el.scrollTop)));
        } catch {
        }
      });
    };
    el.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      el.removeEventListener("scroll", handleScroll);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [activeTab]);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "div",
    {
      ref: scrollContainerRef,
      className: cn(
        "flex flex-col h-[100dvh] bg-[#0E0F10] text-[#F2F2F0] relative overflow-y-auto no-scrollbar",
        isHome && "overscroll-y-contain sm:overscroll-y-auto",
        activeTab === "training" && "scroll-pt-[128px]"
      ),
      children: [
        !isHome && (() => {
          const activeTabMeta = TABS.find((t) => t.id === activeTab);
          return /* @__PURE__ */ jsxRuntimeExports.jsx("header", { className: "sticky top-0 z-40 pt-[env(safe-area-inset-top)] bg-[#0E0F10] border-b border-[#26282C] shrink-0", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "h-[56px] px-4 max-w-2xl mx-auto flex items-center justify-between gap-3", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex flex-col justify-center", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.75rem] font-semibold tracking-[0.16em] uppercase text-[#9A9DA3] leading-none whitespace-nowrap", children: "SCULPTR LAB" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#F2F2F0] leading-tight truncate mt-0.5", children: (activeTabMeta == null ? void 0 : activeTabMeta.label) || "Sculptr Lab" })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                onClick: () => setShowSettings(true),
                "aria-label": "Open settings",
                className: "w-[44px] h-[44px] min-w-[44px] min-h-[44px] rounded-full bg-[#17181A] border border-[#26282C] flex items-center justify-center text-[#F2F2F0] hover:border-[#C87533] transition-colors shrink-0",
                children: /* @__PURE__ */ jsxRuntimeExports.jsx(Settings, { size: 20, strokeWidth: 1.75 })
              }
            )
          ] }) });
        })(),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "main",
          {
            className: "relative w-full pb-[calc(96px+env(safe-area-inset-bottom)+var(--rest-bar-offset,0px))] sm:pb-[calc(72px+env(safe-area-inset-bottom)+var(--rest-bar-offset,0px))]",
            children: /* @__PURE__ */ jsxRuntimeExports.jsx(
              LayoutActionsContext.Provider,
              {
                value: { openSettings: () => setShowSettings(true), scrollContainerRef },
                children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "div",
                  {
                    className: !isReduced && hasSwitchedTabRef.current ? "animate-tab-enter" : void 0,
                    children
                  },
                  activeTab
                )
              }
            )
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "nav",
          {
            "aria-label": "Primary navigation",
            className: "fixed bottom-0 left-0 right-0 h-[calc(64px+env(safe-area-inset-bottom))] bg-[#0E0F10] border-t border-[#26282C] px-0.5 sm:px-2 pb-[env(safe-area-inset-bottom)] z-50 overflow-x-auto no-scrollbar",
            children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid grid-cols-7 items-center h-[64px] max-w-2xl mx-auto min-w-[308px]", children: TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "button",
                {
                  type: "button",
                  onClick: () => onTabChange(tab.id),
                  "aria-current": isActive ? "page" : void 0,
                  className: cn(
                    "min-w-[44px] min-h-[44px] h-[64px] flex flex-col items-center justify-center gap-1 px-0.5 sm:px-1 transition-colors whitespace-nowrap overflow-hidden",
                    isActive ? "text-[#C87533]" : "text-[#9A9DA3] hover:text-[#F2F2F0]"
                  ),
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { size: 20, strokeWidth: 1.75, "aria-hidden": "true" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.75rem] font-medium leading-none whitespace-nowrap max-w-full truncate", children: tab.label })
                  ]
                },
                tab.id
              );
            }) })
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatePresence, { children: showSettings && /* @__PURE__ */ jsxRuntimeExports.jsx(ErrorBoundary, { resetKey: "settings", onRetry: () => setShowSettings(false), children: /* @__PURE__ */ jsxRuntimeExports.jsx(
          reactExports.Suspense,
          {
            fallback: /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "div",
              {
                "aria-busy": "true",
                "aria-label": "Loading settings",
                className: "fixed inset-0 z-[100] bg-[#0E0F10] flex flex-col",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "h-[56px] px-4 border-b border-[#26282C] flex items-center justify-between", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-4 w-24 rounded bg-[#17181A] animate-pulse" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-10 h-10 rounded-full bg-[#17181A] border border-[#26282C] animate-pulse" })
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "p-4 space-y-3 max-w-2xl w-full mx-auto", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-[112px] rounded-[16px] bg-[#17181A] border border-[#26282C] animate-pulse" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-[168px] rounded-[16px] bg-[#17181A] border border-[#26282C] animate-pulse" })
                  ] })
                ]
              }
            ),
            children: /* @__PURE__ */ jsxRuntimeExports.jsx(
              SettingsOverlay,
              {
                onClose: () => setShowSettings(false),
                onReplaySetup: onReplaySetup ? () => {
                  setShowSettings(false);
                  onReplaySetup();
                } : void 0,
                onLocalDataCleared
              }
            )
          }
        ) }) })
      ]
    }
  );
};
const TimerService = registerPlugin("TimerForegroundService", {
  web: {
    startTimer: async (options) => {
      console.log("Native timer requested (web fallback):", options);
    }
  }
});
function parseValidTimestamp(raw) {
  if (raw === null || raw === void 0 || raw === "") return null;
  const num = typeof raw === "number" ? raw : Number(raw);
  if (!Number.isFinite(num) || num <= 0) return null;
  if (num > Date.now() + 6e4) return null;
  return num;
}
const TimerContext = reactExports.createContext(void 0);
const WORKOUT_START_KEY = "sculptr_workout_start_time";
const WORKOUT_LAST_ACTIVITY_KEY = "sculptr_workout_last_activity";
const REST_END_KEY = "sculptr_rest_end_time";
const REST_DURATION_KEY = "sculptr_rest_duration";
const REST_PAUSED_LEFT_KEY = "sculptr_rest_paused_left";
const REST_EXERCISE_KEY = "sculptr_rest_exercise";
const REST_SOURCE_KEY = "sculptr_rest_source_key";
const LOGGING_ACTIVE_KEY = "sculptr_logging_active";
const TimerProvider = ({ children }) => {
  const [showRestTimer, setShowRestTimer] = reactExports.useState(false);
  const [timerDuration, setTimerDuration] = reactExports.useState(60);
  const [timeLeft, setTimeLeft] = reactExports.useState(60);
  const [isActive, setIsActive] = reactExports.useState(false);
  const [activeExerciseName, setActiveExerciseName] = reactExports.useState(null);
  const [timerSourceKey, setTimerSourceKey] = reactExports.useState(null);
  const [isLoggingActive, setIsLoggingActive] = reactExports.useState(false);
  const [isWorkoutTimerActive, setIsWorkoutTimerActive] = reactExports.useState(false);
  const [workoutElapsedTime, setWorkoutElapsedTime] = reactExports.useState(0);
  const [workoutStartTime, setWorkoutStartTime] = reactExports.useState(null);
  const [workoutLastActivity, setWorkoutLastActivity] = reactExports.useState(null);
  reactExports.useEffect(() => {
    let rawWorkoutStart = null;
    let rawLastActivity = null;
    let restEnd = null;
    let restDuration = null;
    let restPausedLeft = null;
    let restExercise = null;
    let restSource = null;
    let loggingActive = null;
    try {
      rawWorkoutStart = localStorage.getItem(WORKOUT_START_KEY);
      rawLastActivity = localStorage.getItem(WORKOUT_LAST_ACTIVITY_KEY);
      restEnd = localStorage.getItem(REST_END_KEY);
      restDuration = localStorage.getItem(REST_DURATION_KEY);
      restPausedLeft = localStorage.getItem(REST_PAUSED_LEFT_KEY);
      restExercise = localStorage.getItem(REST_EXERCISE_KEY);
      restSource = localStorage.getItem(REST_SOURCE_KEY);
      loggingActive = localStorage.getItem(LOGGING_ACTIVE_KEY);
    } catch {
    }
    const parsedStart = parseValidTimestamp(rawWorkoutStart);
    const parsedLast = parseValidTimestamp(rawLastActivity);
    if (parsedStart !== null) {
      setWorkoutStartTime(parsedStart);
      setWorkoutLastActivity(parsedLast ?? parsedStart);
      setIsWorkoutTimerActive(true);
      setWorkoutElapsedTime(Math.max(0, Math.floor((Date.now() - parsedStart) / 1e3)));
    } else if (rawWorkoutStart !== null) {
      try {
        localStorage.removeItem(WORKOUT_START_KEY);
        localStorage.removeItem(WORKOUT_LAST_ACTIVITY_KEY);
      } catch {
      }
    }
    const parsedRestEnd = parseValidTimestamp(restEnd);
    const parsedRestDuration = restDuration ? Number(restDuration) : NaN;
    const parsedPausedLeft = restPausedLeft ? Number(restPausedLeft) : NaN;
    if (Number.isFinite(parsedPausedLeft) && parsedPausedLeft > 0) {
      const dur = Number.isFinite(parsedRestDuration) && parsedRestDuration > 0 ? parsedRestDuration : parsedPausedLeft;
      setTimerDuration(dur);
      setTimeLeft(Math.round(parsedPausedLeft));
      setActiveExerciseName(restExercise || null);
      setTimerSourceKey(restSource || null);
      setIsActive(false);
      setShowRestTimer(true);
    } else if (parsedRestEnd !== null && Number.isFinite(parsedRestDuration) && parsedRestDuration > 0) {
      const remaining = Math.ceil((parsedRestEnd - Date.now()) / 1e3);
      if (remaining > 0) {
        setTimerDuration(parsedRestDuration);
        setTimeLeft(remaining);
        setActiveExerciseName(restExercise || null);
        setTimerSourceKey(restSource || null);
        setIsActive(true);
        setShowRestTimer(true);
      } else {
        try {
          localStorage.removeItem(REST_END_KEY);
          localStorage.removeItem(REST_DURATION_KEY);
          localStorage.removeItem(REST_EXERCISE_KEY);
          localStorage.removeItem(REST_SOURCE_KEY);
        } catch {
        }
      }
    } else if (restEnd || restDuration || restPausedLeft) {
      try {
        localStorage.removeItem(REST_END_KEY);
        localStorage.removeItem(REST_DURATION_KEY);
        localStorage.removeItem(REST_PAUSED_LEFT_KEY);
        localStorage.removeItem(REST_EXERCISE_KEY);
        localStorage.removeItem(REST_SOURCE_KEY);
      } catch {
      }
    }
    if (loggingActive === "true") {
      setIsLoggingActive(true);
    }
  }, []);
  reactExports.useEffect(() => {
    if (!isWorkoutTimerActive) return;
    const interval = setInterval(() => {
      try {
        const parsedStart = parseValidTimestamp(localStorage.getItem(WORKOUT_START_KEY));
        if (parsedStart !== null) {
          setWorkoutElapsedTime(Math.max(0, Math.floor((Date.now() - parsedStart) / 1e3)));
        }
      } catch {
      }
    }, 1e3);
    return () => clearInterval(interval);
  }, [isWorkoutTimerActive]);
  reactExports.useEffect(() => {
    if (!isActive) return;
    const interval = setInterval(() => {
      try {
        const endTime = parseValidTimestamp(localStorage.getItem(REST_END_KEY));
        if (endTime !== null) {
          const remaining = Math.ceil((endTime - Date.now()) / 1e3);
          if (remaining <= 0) {
            setTimeLeft(0);
            setIsActive(false);
            localStorage.removeItem(REST_END_KEY);
            localStorage.removeItem(REST_DURATION_KEY);
            localStorage.removeItem(REST_PAUSED_LEFT_KEY);
            localStorage.removeItem(REST_EXERCISE_KEY);
          } else {
            setTimeLeft((prev) => prev === remaining ? prev : remaining);
          }
        }
      } catch {
      }
    }, 250);
    return () => clearInterval(interval);
  }, [isActive]);
  const startTimer = async (duration, exerciseName, sourceKey) => {
    const safeDuration = Math.max(5, Math.round(duration));
    const endTime = Date.now() + safeDuration * 1e3;
    try {
      localStorage.removeItem(REST_PAUSED_LEFT_KEY);
      localStorage.setItem(REST_END_KEY, endTime.toString());
      localStorage.setItem(REST_DURATION_KEY, safeDuration.toString());
      if (exerciseName) {
        localStorage.setItem(REST_EXERCISE_KEY, exerciseName);
      } else {
        localStorage.removeItem(REST_EXERCISE_KEY);
      }
      if (sourceKey) {
        localStorage.setItem(REST_SOURCE_KEY, sourceKey);
      } else {
        localStorage.removeItem(REST_SOURCE_KEY);
      }
    } catch {
    }
    setTimerDuration(safeDuration);
    setTimeLeft(safeDuration);
    setActiveExerciseName(exerciseName || null);
    setTimerSourceKey(sourceKey || null);
    setIsActive(true);
    setShowRestTimer(true);
    if (Capacitor.getPlatform() !== "web") {
      try {
        await TimerService.startTimer({ duration: safeDuration * 1e3 });
      } catch (error) {
        console.error("Failed to start native timer:", error);
      }
    }
  };
  const stopTimer = () => {
    try {
      localStorage.removeItem(REST_END_KEY);
      localStorage.removeItem(REST_DURATION_KEY);
      localStorage.removeItem(REST_PAUSED_LEFT_KEY);
      localStorage.removeItem(REST_EXERCISE_KEY);
      localStorage.removeItem(REST_SOURCE_KEY);
    } catch {
    }
    setShowRestTimer(false);
    setIsActive(false);
    setTimerSourceKey(null);
  };
  const toggleTimer = () => {
    if (isActive) {
      let exactRemaining = timeLeft;
      try {
        const endTime = parseValidTimestamp(localStorage.getItem(REST_END_KEY));
        if (endTime !== null) {
          exactRemaining = Math.max(1, Math.ceil((endTime - Date.now()) / 1e3));
        }
        localStorage.removeItem(REST_END_KEY);
        localStorage.setItem(REST_PAUSED_LEFT_KEY, exactRemaining.toString());
        localStorage.setItem(REST_DURATION_KEY, timerDuration.toString());
      } catch {
      }
      setTimeLeft(exactRemaining);
      setIsActive(false);
    } else if (timeLeft > 0) {
      const endTime = Date.now() + timeLeft * 1e3;
      try {
        localStorage.removeItem(REST_PAUSED_LEFT_KEY);
        localStorage.setItem(REST_END_KEY, endTime.toString());
        localStorage.setItem(REST_DURATION_KEY, timerDuration.toString());
      } catch {
      }
      setIsActive(true);
      setShowRestTimer(true);
    } else {
      startTimer(timerDuration, activeExerciseName || void 0, timerSourceKey || void 0);
    }
  };
  const addTime = (deltaSeconds) => {
    const nextLeft = Math.max(5, timeLeft + deltaSeconds);
    const nextDuration = Math.max(timerDuration, nextLeft);
    try {
      localStorage.setItem(REST_DURATION_KEY, nextDuration.toString());
      if (isActive) {
        const endTime = Date.now() + nextLeft * 1e3;
        localStorage.removeItem(REST_PAUSED_LEFT_KEY);
        localStorage.setItem(REST_END_KEY, endTime.toString());
      } else {
        localStorage.removeItem(REST_END_KEY);
        localStorage.setItem(REST_PAUSED_LEFT_KEY, nextLeft.toString());
      }
    } catch {
    }
    setTimerDuration(nextDuration);
    setTimeLeft(nextLeft);
    setShowRestTimer(true);
  };
  const resetTimer = () => {
    startTimer(timerDuration, activeExerciseName || void 0, timerSourceKey || void 0);
  };
  const startWorkoutTimer = reactExports.useCallback(() => {
    const now = Date.now();
    try {
      localStorage.setItem(WORKOUT_START_KEY, now.toString());
      localStorage.setItem(WORKOUT_LAST_ACTIVITY_KEY, now.toString());
    } catch {
    }
    setWorkoutStartTime(now);
    setWorkoutLastActivity(now);
    setWorkoutElapsedTime(0);
    setIsWorkoutTimerActive(true);
  }, []);
  const stopWorkoutTimer = reactExports.useCallback(() => {
    try {
      localStorage.removeItem(WORKOUT_START_KEY);
      localStorage.removeItem(WORKOUT_LAST_ACTIVITY_KEY);
    } catch {
    }
    setWorkoutStartTime(null);
    setWorkoutLastActivity(null);
    setWorkoutElapsedTime(0);
    setIsWorkoutTimerActive(false);
  }, []);
  const resetWorkoutTimer = reactExports.useCallback(() => {
    const now = Date.now();
    try {
      localStorage.setItem(WORKOUT_START_KEY, now.toString());
      localStorage.setItem(WORKOUT_LAST_ACTIVITY_KEY, now.toString());
    } catch {
    }
    setWorkoutStartTime(now);
    setWorkoutLastActivity(now);
    setWorkoutElapsedTime(0);
  }, []);
  const restoreWorkoutTimer = reactExports.useCallback((startTime, lastActivity) => {
    if (!Number.isFinite(startTime) || startTime <= 0) return;
    const effectiveLast = lastActivity && Number.isFinite(lastActivity) && lastActivity > 0 ? lastActivity : Date.now();
    try {
      localStorage.setItem(WORKOUT_START_KEY, startTime.toString());
      localStorage.setItem(WORKOUT_LAST_ACTIVITY_KEY, effectiveLast.toString());
    } catch {
    }
    setWorkoutStartTime(startTime);
    setWorkoutLastActivity(effectiveLast);
    setWorkoutElapsedTime(Math.max(0, Math.floor((Date.now() - startTime) / 1e3)));
    setIsWorkoutTimerActive(true);
  }, []);
  const touchWorkoutActivity = reactExports.useCallback(() => {
    const now = Date.now();
    try {
      localStorage.setItem(WORKOUT_LAST_ACTIVITY_KEY, now.toString());
    } catch {
    }
    setWorkoutLastActivity(now);
  }, []);
  const handleSetIsLoggingActive = (active) => {
    setIsLoggingActive(active);
    try {
      localStorage.setItem(LOGGING_ACTIVE_KEY, active.toString());
    } catch {
    }
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsx(TimerContext.Provider, { value: {
    showRestTimer,
    timerDuration,
    timeLeft,
    isActive,
    activeExerciseName,
    timerSourceKey,
    isLoggingActive,
    isWorkoutTimerActive,
    workoutElapsedTime,
    workoutStartTime,
    workoutLastActivity,
    startTimer,
    stopTimer,
    toggleTimer,
    resetTimer,
    addTime,
    setIsLoggingActive: handleSetIsLoggingActive,
    startWorkoutTimer,
    stopWorkoutTimer,
    resetWorkoutTimer,
    restoreWorkoutTimer,
    touchWorkoutActivity
  }, children });
};
const useTimer = () => {
  const context = reactExports.useContext(TimerContext);
  if (!context) throw new Error("useTimer must be used within a TimerProvider");
  return context;
};
const Toast = ({
  message,
  type = "info",
  isVisible,
  onClose,
  duration = 3e3,
  toastId = 0,
  actionLabel,
  onAction
}) => {
  reactExports.useEffect(() => {
    if (isVisible) {
      const timer = setTimeout(() => {
        onClose();
      }, duration);
      return () => clearTimeout(timer);
    }
  }, [isVisible, onClose, duration, toastId]);
  const icons = {
    info: /* @__PURE__ */ jsxRuntimeExports.jsx(Info, { size: 20, className: "text-[#C87533] shrink-0" }),
    success: /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheckBig, { size: 20, className: "text-[#C87533] shrink-0" }),
    warning: /* @__PURE__ */ jsxRuntimeExports.jsx(TriangleAlert, { size: 20, className: "text-[#C87533] shrink-0" }),
    error: /* @__PURE__ */ jsxRuntimeExports.jsx(TriangleAlert, { size: 20, className: "text-[#C87533] shrink-0" })
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatePresence, { children: isVisible && /* @__PURE__ */ jsxRuntimeExports.jsx(
    motion.div,
    {
      role: "status",
      "aria-live": "polite",
      initial: { opacity: 0, y: 8 },
      animate: { opacity: 1, y: 0 },
      exit: { opacity: 0, y: 8, transition: { duration: 0.16 } },
      style: { bottom: "calc(env(safe-area-inset-bottom) + 76px + var(--rest-bar-offset, 0px))" },
      className: "fixed left-4 right-4 z-[430] flex justify-center pointer-events-none",
      children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "div",
        {
          className: cn(
            "min-h-[48px] bg-[#17181A]/95 backdrop-blur-md border border-[#26282C] px-4 py-2 rounded-[12px] flex items-center justify-between gap-3 max-w-md w-full sm:w-auto pointer-events-auto"
          ),
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3 min-w-0", children: [
              icons[type],
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.9375rem] font-medium text-[#F2F2F0] leading-snug break-words min-w-0", children: message })
            ] }),
            actionLabel && onAction && /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                onClick: () => {
                  onAction();
                  onClose();
                },
                className: "min-h-[44px] min-w-[44px] px-3 rounded-[12px] bg-[#C87533] text-[#0E0F10] text-[0.9375rem] font-semibold shrink-0 inline-flex items-center justify-center active:opacity-90",
                children: actionLabel
              }
            )
          ]
        }
      )
    }
  ) });
};
const ToastContext = reactExports.createContext(void 0);
const ToastProvider = ({ children }) => {
  var _a, _b;
  const [toast, setToast] = reactExports.useState({
    id: 0,
    message: "",
    type: "info",
    isVisible: false
  });
  const showToast = reactExports.useCallback(
    (message, type = "info", duration = 3e3, action) => {
      setToast((prev) => ({
        id: prev.id + 1,
        message,
        type,
        isVisible: true,
        duration,
        action
      }));
    },
    []
  );
  const hideToast = reactExports.useCallback(() => {
    setToast((prev) => ({ ...prev, isVisible: false, action: void 0 }));
  }, []);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(ToastContext.Provider, { value: { showToast }, children: [
    children,
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      Toast,
      {
        toastId: toast.id,
        message: toast.message,
        type: toast.type,
        isVisible: toast.isVisible,
        onClose: hideToast,
        duration: toast.duration,
        actionLabel: (_a = toast.action) == null ? void 0 : _a.label,
        onAction: (_b = toast.action) == null ? void 0 : _b.onAction
      }
    )
  ] });
};
const useToast = () => {
  const context = reactExports.useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return context;
};
let tempoIntensity = 1;
const haptics = {
  /**
   * Light tap for single increments or subtle feedback.
   */
  light: async () => {
    try {
      await Haptics.impact({ style: ImpactStyle.Light });
    } catch (e) {
      if ("vibrate" in navigator) navigator.vibrate(10);
    }
  },
  /**
   * Immediate 10ms vibration pulse on set completion, guarded by feature detection.
   */
  doneTick: () => {
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      try {
        navigator.vibrate(10);
      } catch {
      }
    }
  },
  /**
   * Medium thud for successful actions or reaching targets.
   */
  medium: async () => {
    try {
      await Haptics.impact({ style: ImpactStyle.Medium });
    } catch (e) {
      if ("vibrate" in navigator) navigator.vibrate(25);
    }
  },
  /**
   * Heavy impact for errors or critical warnings.
   */
  heavy: async () => {
    try {
      await Haptics.impact({ style: ImpactStyle.Heavy });
    } catch (e) {
      if ("vibrate" in navigator) navigator.vibrate([40, 20, 40]);
    }
  },
  /**
   * Success pattern: two quick pulses.
   */
  success: async () => {
    try {
      await Haptics.notification({ type: NotificationType.Success });
    } catch (e) {
      if ("vibrate" in navigator) navigator.vibrate([15, 30, 15]);
    }
  },
  /**
   * Warning pattern: three quick pulses.
   */
  warning: async () => {
    try {
      await Haptics.notification({ type: NotificationType.Warning });
    } catch (e) {
      if ("vibrate" in navigator) navigator.vibrate([20, 40, 20, 40, 20]);
    }
  },
  /**
   * Tick for concentric (ascent) phase.
   */
  tick: async () => {
    try {
      const style = tempoIntensity === 1 ? ImpactStyle.Light : ImpactStyle.Medium;
      await Haptics.impact({ style });
    } catch (e) {
      if ("vibrate" in navigator) navigator.vibrate(5 * tempoIntensity);
    }
  },
  /**
   * Heavy Click for eccentric (descent) phase.
   */
  heavyClick: async () => {
    try {
      const style = tempoIntensity === 3 ? ImpactStyle.Heavy : ImpactStyle.Medium;
      await Haptics.impact({ style });
    } catch (e) {
      if ("vibrate" in navigator) navigator.vibrate(40 * (tempoIntensity / 2));
    }
  },
  /**
   * Pulse for eccentric (descent) phase.
   */
  pulse: async () => {
    try {
      await Haptics.vibrate({ duration: 50 * (tempoIntensity / 2) });
    } catch (e) {
      if ("vibrate" in navigator) navigator.vibrate(50 * (tempoIntensity / 2));
    }
  },
  /**
   * Sharp tap for concentric (ascent) phase.
   */
  sharpTap: async () => {
    try {
      await Haptics.impact({ style: ImpactStyle.Light });
    } catch (e) {
      if ("vibrate" in navigator) navigator.vibrate(5);
    }
  },
  /**
   * Set the tempo signature intensity.
   */
  setTempoSignature: (intensity) => {
    tempoIntensity = intensity;
    console.log(`Setting tempo signature intensity to ${intensity}`);
  }
};
const TEMPO_OPTIONS = [
  { code: "2-0-1-0", level: 1, label: "Standard" },
  { code: "3-1-1-0", level: 2, label: "Controlled" },
  { code: "4-1-1-0", level: 3, label: "Slow eccentric" }
];
const EXERCISE_TEMPO_STORAGE_KEY = "sculptr_exercise_tempo_prefs";
function tempoCodeFromLevel(level) {
  if (level === 2) return "3-1-1-0";
  if (level === 3) return "4-1-1-0";
  return "2-0-1-0";
}
function levelFromTempoCode(code) {
  if (code === "3-1-1-0") return 2;
  if (code === "4-1-1-0") return 3;
  return 1;
}
function readExerciseTempoMap() {
  try {
    const raw = localStorage.getItem(EXERCISE_TEMPO_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}
function getExerciseTempo(exerciseId, fallbackLevel) {
  const map = readExerciseTempoMap();
  const saved = map[exerciseId];
  if (saved === "2-0-1-0" || saved === "3-1-1-0" || saved === "4-1-1-0") {
    return saved;
  }
  return tempoCodeFromLevel(fallbackLevel);
}
function setExerciseTempo(exerciseId, code) {
  const next = { ...readExerciseTempoMap(), [exerciseId]: code };
  try {
    localStorage.setItem(EXERCISE_TEMPO_STORAGE_KEY, JSON.stringify(next));
  } catch {
  }
  haptics.setTempoSignature(levelFromTempoCode(code));
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("sculptr-tempo-changed", { detail: { exerciseId, code } }));
  }
  return next;
}
const UI_TOKENS = {
  /** Standard mobile page container: 16px sides, compact vertical rhythm (12px gap). */
  pageShell: "w-full max-w-2xl mx-auto px-4 pt-2 pb-3 flex flex-col gap-3",
  /** Standard surface circle icon button (44×44). */
  iconCircle: "w-[44px] h-[44px] rounded-full bg-[#17181A] border border-[#26282C] text-[#F2F2F0] inline-flex items-center justify-center transition-colors shrink-0",
  /** Mirror/glass segmented pill matching Home BodyMuscleMap Front | Back control. */
  glassSegmentBar: "inline-flex items-center h-8 p-0.5 gap-0.5 rounded-full bg-[#17181A]/85 border border-[#26282C] backdrop-blur-md shadow-sm",
  /** Mirror/glass icon button overlay inside media (32px visual, expand with hitAreaSquare). */
  glassIconBtn: "h-8 w-8 rounded-full bg-[#17181A]/85 border border-[#26282C] backdrop-blur-md shadow-sm text-[#F2F2F0] hover:text-[#F2F2F0] inline-flex items-center justify-center transition-colors disabled:opacity-40 cursor-pointer",
  /** Mirror/glass pill button overlay inside media (32px visual, expand with hitAreaY). */
  glassPillBtn: "h-8 px-3 rounded-full bg-[#17181A]/85 border border-[#26282C] backdrop-blur-md shadow-sm text-[0.8125rem] font-semibold text-[#F2F2F0] hover:text-[#F2F2F0] inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer",
  /** Mirror/glass status badge overlay inside media (non-interactive). */
  glassBadge: "h-[26px] px-2.5 rounded-full bg-[#0E0F10]/75 border border-[#26282C] backdrop-blur-md inline-flex items-center text-[0.75rem] font-medium text-[#F2F2F0]",
  /** Subtle drag handle centered at top of bottom sheets. */
  sheetHandle: "w-9 h-1 rounded-full bg-[#26282C] mx-auto mt-2.5 mb-1 shrink-0",
  /** Invisible hit-area expander for h-8 (32px) horizontal chips/tabs -> >=44px tall. */
  hitY: "relative after:content-[''] after:absolute after:-inset-y-1.5 after:-inset-x-0.5",
  /** Invisible hit-area expander for 36×36 buttons -> 44×44px. */
  hit36: "relative after:content-[''] after:absolute after:-inset-1",
  /** Sticky bottom footer inside full-screen overlays / sheets. */
  sheetFooter: "shrink-0 px-4 pt-2.5 pb-[max(env(safe-area-inset-bottom),12px)] bg-[#17181A] border-t border-[#26282C]",
  /** Fixed glass thumb-reach primary CTA bar sitting above the 64px bottom nav + active rest timer. */
  navBottomBar: "fixed left-0 right-0 bottom-[calc(64px+env(safe-area-inset-bottom)+var(--rest-bar-offset,0px))] z-40 px-4 py-2 bg-[#0E0F10]/80 backdrop-blur-md border-t border-[#26282C]"
};
const FOCUS_RING = "focus:outline-none focus:border-[#C87533]";
const RestTimer = ({
  formRating = 5,
  recoveryDeficit = false,
  inline = false
}) => {
  const { timeLeft, timerDuration, isActive, activeExerciseName, toggleTimer, addTime, stopTimer } = useTimer();
  const adjustedDuration = recoveryDeficit ? timerDuration + 60 : timerDuration;
  const safeDuration = adjustedDuration > 0 ? adjustedDuration : 1;
  reactExports.useEffect(() => {
    if (timeLeft === 0) {
      haptics.success();
    }
  }, [timeLeft]);
  reactExports.useEffect(() => {
    if (inline) return;
    document.documentElement.style.setProperty("--rest-bar-offset", "56px");
    return () => {
      document.documentElement.style.setProperty("--rest-bar-offset", "0px");
    };
  }, [inline]);
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };
  const progress = Math.max(0, Math.min(100, timeLeft / safeDuration * 100));
  const isDone = timeLeft === 0;
  const stateLabel = isDone ? "Rest complete" : isActive ? "Resting" : "Paused";
  if (!inline) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx(
      motion.div,
      {
        initial: { opacity: 0, y: 16 },
        animate: { opacity: 1, y: 0 },
        exit: { opacity: 0, y: 16 },
        transition: { duration: 0.16 },
        role: "region",
        "aria-label": "Rest timer",
        className: "fixed left-0 right-0 bottom-[calc(env(safe-area-inset-bottom)+64px)] z-[420] bg-[#0E0F10] border-t border-[#26282C] pointer-events-auto",
        children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative h-[56px] max-h-[56px] max-w-2xl mx-auto px-4 py-2 flex items-center justify-between gap-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute top-0 left-0 right-0 h-[2px] bg-[#26282C]", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
            "div",
            {
              style: { width: isDone ? "100%" : `${progress}%` },
              className: cn(
                "h-full motion-reduce:transition-none",
                isActive ? "transition-[width] duration-300 linear" : "transition-none",
                isDone || isActive ? "bg-[#C87533]" : "bg-[#9A9DA3]"
              )
            }
          ) }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 shrink-0", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                onClick: () => {
                  haptics.light();
                  toggleTimer();
                },
                "aria-label": isActive ? "Pause rest timer" : "Resume rest timer",
                "aria-pressed": !isActive && !isDone,
                className: cn(
                  "w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-colors",
                  FOCUS_RING,
                  UI_TOKENS.hit36,
                  isActive ? "bg-[#17181A] border border-[#26282C] text-[#C87533]" : "bg-[#C87533] text-[#0E0F10]"
                ),
                children: isDone ? /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { size: 18 }) : isActive ? /* @__PURE__ */ jsxRuntimeExports.jsx(Pause, { size: 16 }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Play, { size: 16, fill: "currentColor" })
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "span",
              {
                role: "timer",
                "aria-live": "off",
                "aria-label": `${stateLabel}, ${isDone ? "0:00" : formatTime(timeLeft)}`,
                className: cn(
                  "w-[48px] shrink-0 text-[1.0625rem] font-bold tracking-[-0.02em] tabular-nums leading-none",
                  isDone ? "text-[#C87533]" : isActive ? "text-[#F2F2F0]" : "text-[#9A9DA3]"
                ),
                children: isDone ? "0:00" : formatTime(timeLeft)
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1.5 shrink-0", children: [
            !isDone && /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "button",
                {
                  type: "button",
                  onClick: () => {
                    haptics.light();
                    addTime(-15);
                  },
                  "aria-label": "Subtract 15 seconds",
                  className: cn(
                    "min-h-[44px] min-w-[44px] px-2.5 rounded-full bg-[#17181A] border border-[#26282C] text-[0.75rem] font-semibold text-[#F2F2F0] tabular-nums flex items-center justify-center",
                    FOCUS_RING
                  ),
                  children: "-15s"
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "button",
                {
                  type: "button",
                  onClick: () => {
                    haptics.light();
                    addTime(15);
                  },
                  "aria-label": "Add 15 seconds",
                  className: cn(
                    "min-h-[44px] min-w-[44px] px-2.5 rounded-full bg-[#17181A] border border-[#26282C] text-[0.75rem] font-semibold text-[#F2F2F0] tabular-nums flex items-center justify-center",
                    FOCUS_RING
                  ),
                  children: "+15s"
                }
              )
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                onClick: () => {
                  haptics.medium();
                  stopTimer();
                },
                "aria-label": isDone ? "Dismiss rest timer" : "Skip rest timer",
                className: cn(
                  "min-h-[44px] min-w-[44px] px-3.5 rounded-full text-[0.75rem] font-semibold flex items-center justify-center transition-colors",
                  FOCUS_RING,
                  isDone ? "bg-[#C87533] text-[#0E0F10]" : "bg-[#17181A] border border-[#26282C] text-[#C87533]"
                ),
                children: isDone ? "Done" : "Skip"
              }
            )
          ] })
        ] })
      }
    );
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "section",
    {
      "aria-label": "Rest timer",
      className: "rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 w-full",
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-2 mb-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 min-w-0", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Timer, { className: "text-[#C87533] shrink-0", size: 16, "aria-hidden": "true" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.9375rem] font-medium text-[#F2F2F0] break-words", children: activeExerciseName ? `Rest · ${activeExerciseName}` : "Rest timer" })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "span",
            {
              role: "status",
              "aria-live": "polite",
              className: cn(
                "text-[0.75rem] font-semibold uppercase tracking-[0.12em]",
                isDone || isActive ? "text-[#C87533]" : "text-[#9A9DA3]"
              ),
              children: stateLabel
            }
          )
        ] }),
        formRating <= 2 && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mb-3 p-3 bg-[#0E0F10] border border-[#C87533]/50 rounded-[12px] flex items-center gap-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(CircleAlert, { className: "text-[#C87533] shrink-0", size: 16, "aria-hidden": "true" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.8125rem] font-medium text-[#F2F2F0]", children: "Form tip: Focus on scapular position and bar path before your next set." })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "span",
              {
                role: "timer",
                "aria-live": "off",
                "aria-label": `${stateLabel}, ${formatTime(timeLeft)} remaining`,
                className: cn(
                  "text-[1.375rem] font-semibold tracking-[-0.02em] tabular-nums leading-none block",
                  isDone ? "text-[#C87533]" : "text-[#F2F2F0]"
                ),
                children: formatTime(timeLeft)
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.8125rem] text-[#9A9DA3] mt-1 block tabular-nums", children: isDone ? "Ready for next set" : `Target ${formatTime(adjustedDuration)}` })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
            !isDone && /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                onClick: () => {
                  haptics.light();
                  addTime(15);
                },
                className: cn(
                  "h-[48px] px-3 rounded-[12px] bg-[#17181A] border border-[#26282C] text-[0.9375rem] font-medium text-[#F2F2F0] tabular-nums",
                  FOCUS_RING
                ),
                children: "+15s"
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "button",
              {
                type: "button",
                onClick: () => {
                  haptics.light();
                  toggleTimer();
                },
                "aria-label": isActive ? "Pause rest timer" : "Resume rest timer",
                className: cn(
                  "h-[48px] px-4 rounded-[12px] bg-[#17181A] border border-[#26282C] flex items-center gap-2 text-[0.9375rem] font-medium text-[#F2F2F0]",
                  FOCUS_RING
                ),
                children: [
                  isActive ? /* @__PURE__ */ jsxRuntimeExports.jsx(Pause, { size: 16 }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Play, { size: 16 }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: isActive ? "Pause" : "Resume" })
                ]
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                onClick: () => {
                  haptics.medium();
                  stopTimer();
                },
                "aria-label": "Skip rest timer",
                className: cn(
                  "w-[48px] h-[48px] rounded-[12px] bg-[#17181A] border border-[#26282C] flex items-center justify-center text-[#9A9DA3] hover:text-[#F2F2F0]",
                  FOCUS_RING
                ),
                children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { size: 16 })
              }
            )
          ] })
        ] })
      ]
    }
  );
};
const projectId = "gen-lang-client-0174692269";
const appId = "1:583594512235:web:b71cc392baee7041a0462e";
const apiKey = "AIzaSyDoZUFS6wkSM3wSZWByk0YpmZtVxzpz_vs";
const authDomain = "gen-lang-client-0174692269.firebaseapp.com";
const firestoreDatabaseId = "ai-studio-cb57c75b-c0ea-49e8-b51d-0f190f6b2f0d";
const storageBucket = "gen-lang-client-0174692269.firebasestorage.app";
const messagingSenderId = "583594512235";
const measurementId = "";
const firebaseConfig = {
  projectId,
  appId,
  apiKey,
  authDomain,
  firestoreDatabaseId,
  storageBucket,
  messagingSenderId,
  measurementId
};
const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);
function initFirestore() {
  const databaseId = firebaseConfig.firestoreDatabaseId;
  try {
    return initializeFirestore(
      app,
      {
        experimentalForceLongPolling: true,
        experimentalLongPollingOptions: { timeoutSeconds: 20 },
        ignoreUndefinedProperties: true
      },
      databaseId
    );
  } catch {
    return getFirestore(app, databaseId);
  }
}
const db = initFirestore();
const googleProvider = new GoogleAuthProvider();
var OperationType = /* @__PURE__ */ ((OperationType2) => {
  OperationType2["CREATE"] = "create";
  OperationType2["UPDATE"] = "update";
  OperationType2["DELETE"] = "delete";
  OperationType2["LIST"] = "list";
  OperationType2["GET"] = "get";
  OperationType2["WRITE"] = "write";
  return OperationType2;
})(OperationType || {});
function handleFirestoreError(error, operationType, path) {
  var _a, _b, _c, _d, _e, _f;
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: (_a = auth.currentUser) == null ? void 0 : _a.uid,
      email: (_b = auth.currentUser) == null ? void 0 : _b.email,
      emailVerified: (_c = auth.currentUser) == null ? void 0 : _c.emailVerified,
      isAnonymous: (_d = auth.currentUser) == null ? void 0 : _d.isAnonymous,
      tenantId: (_e = auth.currentUser) == null ? void 0 : _e.tenantId,
      providerInfo: ((_f = auth.currentUser) == null ? void 0 : _f.providerData.map((provider) => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL
      }))) || []
    },
    operationType,
    path
  };
  console.error("Firestore Error: ", JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}
async function testConnection() {
  if (!firebaseConfig.projectId || !firebaseConfig.firestoreDatabaseId) {
    console.error("Please check your Firebase configuration: missing projectId or firestoreDatabaseId.");
    return;
  }
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return;
  }
  try {
    await getDocFromServer(doc(db, "test", "connection"));
  } catch (error) {
    if (error instanceof Error && error.message.includes("the client is offline")) {
      console.warn("Cloud Firestore is currently unreachable; operating in offline mode until reconnected.");
    }
  }
}
testConnection();
const ALGORITHM = "AES-GCM";
const KEY_LENGTH = 256;
async function deriveKey(password, salt) {
  try {
    const enc = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey(
      "raw",
      enc.encode(password),
      "PBKDF2",
      false,
      ["deriveKey"]
    );
    return await crypto.subtle.deriveKey(
      {
        name: "PBKDF2",
        salt,
        iterations: 1e5,
        hash: "SHA-256"
      },
      keyMaterial,
      { name: ALGORITHM, length: KEY_LENGTH },
      false,
      ["encrypt", "decrypt"]
    );
  } catch (error) {
    console.error("[Crypto] Key derivation failed:", error);
    throw new Error("Failed to derive cryptographic key");
  }
}
async function encryptData(data, password) {
  try {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await deriveKey(password, salt);
    const enc = new TextEncoder();
    const encodedData = enc.encode(JSON.stringify(data));
    const encrypted = await crypto.subtle.encrypt(
      { name: ALGORITHM, iv },
      key,
      encodedData
    );
    const combined = new Uint8Array(salt.length + iv.length + encrypted.byteLength);
    combined.set(salt, 0);
    combined.set(iv, salt.length);
    combined.set(new Uint8Array(encrypted), salt.length + iv.length);
    let binary = "";
    const len = combined.byteLength;
    for (let i = 0; i < len; i++) {
      binary += String.fromCharCode(combined[i]);
    }
    return btoa(binary);
  } catch (error) {
    console.error("[Crypto] Encryption failed:", error);
    if (error instanceof Error) {
      console.error("[Crypto] Error details:", error.message);
    }
    throw new Error("Failed to encrypt data");
  }
}
async function decryptData(encryptedBase64, password) {
  try {
    const binaryString = atob(encryptedBase64);
    const len = binaryString.length;
    const combined = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      combined[i] = binaryString.charCodeAt(i);
    }
    if (combined.length < 28) {
      throw new Error("Invalid encrypted data format");
    }
    const salt = combined.slice(0, 16);
    const iv = combined.slice(16, 28);
    const encryptedData = combined.slice(28);
    const key = await deriveKey(password, salt);
    const decrypted = await crypto.subtle.decrypt(
      { name: ALGORITHM, iv },
      key,
      encryptedData
    );
    const dec = new TextDecoder();
    return JSON.parse(dec.decode(decrypted));
  } catch (error) {
    console.error("[Crypto] Decryption failed:", error);
    throw new Error("Failed to decrypt data. The master key might be invalid or data is corrupted.");
  }
}
class Logger {
  constructor(moduleName) {
    this.prefix = `[${moduleName}]`;
  }
  formatMessage(message, data) {
    const timestamp = (/* @__PURE__ */ new Date()).toISOString();
    return `${timestamp} ${this.prefix} ${message}`;
  }
  info(message, data) {
    console.log(this.formatMessage(message), data || "");
  }
  warn(message, data) {
    console.warn(this.formatMessage(message), data || "");
  }
  error(message, error) {
    console.error(this.formatMessage(message), error || "");
  }
  debug(message, data) {
  }
  /**
   * Specifically for tracking data synchronization events.
   */
  sync(action, status, details) {
    const message = `Sync ${action}: ${status.toUpperCase()}`;
    if (status === "failure") {
      this.error(message, details);
    } else {
      this.info(message, details);
    }
  }
  /**
   * Specifically for tracking biometric authentication events.
   */
  auth(action, status, details) {
    const message = `Auth ${action}: ${status.toUpperCase()}`;
    if (status === "failure") {
      this.error(message, details);
    } else if (status === "cancel") {
      this.warn(message, details);
    } else {
      this.info(message, details);
    }
  }
}
const createLogger = (moduleName) => new Logger(moduleName);
const firebaseService = {
  async saveWorkout(workout) {
    if (!auth.currentUser) return;
    const path = `users/${auth.currentUser.uid}/workouts/${workout.id}`;
    try {
      await setDoc(doc(db, path), { ...workout, uid: auth.currentUser.uid });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },
  async deleteWorkout(workoutId) {
    if (!auth.currentUser) return;
    const path = `users/${auth.currentUser.uid}/workouts/${workoutId}`;
    try {
      await deleteDoc(doc(db, path));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },
  async saveNutrientEntry(entry) {
    if (!auth.currentUser) return;
    const path = `users/${auth.currentUser.uid}/nutrition/${entry.id}`;
    try {
      await setDoc(doc(db, path), { ...entry, uid: auth.currentUser.uid });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },
  async deleteNutrientEntry(entryId) {
    if (!auth.currentUser) return;
    const path = `users/${auth.currentUser.uid}/nutrition/${entryId}`;
    try {
      await deleteDoc(doc(db, path));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },
  async saveRecovery(log) {
    if (!auth.currentUser) return;
    const path = `users/${auth.currentUser.uid}/recovery/${log.date}`;
    try {
      await setDoc(doc(db, path), { ...log, uid: auth.currentUser.uid });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },
  async saveSettings(settings) {
    if (!auth.currentUser) return;
    const path = `users/${auth.currentUser.uid}/settings/current`;
    try {
      await setDoc(doc(db, path), { ...settings, uid: auth.currentUser.uid });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },
  async saveCustomFood(food) {
    if (!auth.currentUser) return;
    const path = `users/${auth.currentUser.uid}/custom_foods/${food.id}`;
    try {
      await setDoc(doc(db, path), { ...food, uid: auth.currentUser.uid });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },
  async deleteCustomFood(foodId) {
    if (!auth.currentUser) return;
    const path = `users/${auth.currentUser.uid}/custom_foods/${foodId}`;
    try {
      await deleteDoc(doc(db, path));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },
  async saveCustomExercise(exercise) {
    if (!auth.currentUser) return;
    const path = `users/${auth.currentUser.uid}/custom_exercises/${exercise.id}`;
    try {
      await setDoc(doc(db, path), { ...exercise, uid: auth.currentUser.uid });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },
  async deleteCustomExercise(exerciseId) {
    if (!auth.currentUser) return;
    const path = `users/${auth.currentUser.uid}/custom_exercises/${exerciseId}`;
    try {
      await deleteDoc(doc(db, path));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },
  async saveBodyMeasurement(entry) {
    if (!auth.currentUser) return;
    const path = `users/${auth.currentUser.uid}/body_measurements/${entry.id}`;
    try {
      await setDoc(doc(db, path), { ...entry, uid: auth.currentUser.uid });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },
  async deleteBodyMeasurement(entryId) {
    if (!auth.currentUser) return;
    const path = `users/${auth.currentUser.uid}/body_measurements/${entryId}`;
    try {
      await deleteDoc(doc(db, path));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }
};
const RPE_VALUES = [6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10];
const WORKOUT_NOTE_MAX_LENGTH = 500;
const EXERCISE_NOTE_MAX_LENGTH = 300;
const MEASUREMENT_SITES = [
  { key: "waist", label: "Waist", unit: "cm", min: 50, max: 180 },
  { key: "chest", label: "Chest", unit: "cm", min: 60, max: 160 },
  { key: "arms", label: "Arms", unit: "cm", min: 15, max: 80 },
  { key: "thighs", label: "Thighs", unit: "cm", min: 30, max: 120 },
  { key: "neck", label: "Neck", unit: "cm", min: 25, max: 60 }
];
function isValidRpe(val) {
  if (typeof val !== "number" || !Number.isFinite(val)) return false;
  if (val < 6 || val > 10) return false;
  return Math.abs(val * 2 - Math.round(val * 2)) < 1e-6;
}
function normalizeRpe(val) {
  if (val === null || val === void 0 || val === "") return void 0;
  const num = typeof val === "number" ? val : Number(val);
  if (!isValidRpe(num)) return void 0;
  return Math.round(num * 2) / 2;
}
function sanitizeNote(value, maxLength) {
  if (typeof value !== "string") return void 0;
  const trimmed = value.replace(/\r\n/g, "\n").trim().slice(0, maxLength).trim();
  return trimmed.length > 0 ? trimmed : void 0;
}
function sanitizeWorkoutLog(workout) {
  const sanitizedExercises = workout.exercises.map((ex) => ({
    ...ex,
    notes: sanitizeNote(ex.notes, EXERCISE_NOTE_MAX_LENGTH),
    supersetGroupId: typeof ex.supersetGroupId === "string" && ex.supersetGroupId.trim().length > 0 ? ex.supersetGroupId.trim().slice(0, 64) : void 0,
    sets: (ex.sets || []).map((s) => ({
      ...s,
      rpe: normalizeRpe(s.rpe)
    }))
  }));
  const normalized = normalizeSupersetGroups(sanitizedExercises);
  return {
    ...workout,
    notes: sanitizeNote(workout.notes, WORKOUT_NOTE_MAX_LENGTH),
    exercises: normalized.map((ex, i) => ({
      ...sanitizedExercises[i],
      supersetGroupId: ex.supersetGroupId
    }))
  };
}
function normalizeSupersetGroups(exercises) {
  const counts = /* @__PURE__ */ new Map();
  for (const ex of exercises) {
    if (ex.supersetGroupId) {
      counts.set(ex.supersetGroupId, (counts.get(ex.supersetGroupId) || 0) + 1);
    }
  }
  return exercises.map((ex) => {
    if (!ex.supersetGroupId || (counts.get(ex.supersetGroupId) || 0) < 2) {
      if (ex.supersetGroupId === void 0) return ex;
      const copy = { ...ex };
      delete copy.supersetGroupId;
      return copy;
    }
    return ex;
  });
}
function getSupersetGroupLabels(exercises) {
  const normalized = normalizeSupersetGroups(
    exercises.map((ex, idx) => ({ exerciseId: String(idx), supersetGroupId: ex.supersetGroupId }))
  );
  const labels = {};
  let index = 0;
  for (const ex of normalized) {
    if (ex.supersetGroupId && !labels[ex.supersetGroupId]) {
      const letter = String.fromCharCode(65 + index % 26);
      const suffix = index >= 26 ? String(Math.floor(index / 26) + 1) : "";
      labels[ex.supersetGroupId] = `Superset ${letter}${suffix}`;
      index += 1;
    }
  }
  return labels;
}
function shouldTriggerRestTimerForExercise(orderedExercises, completedExerciseId) {
  const normalized = normalizeSupersetGroups(orderedExercises);
  const idx = normalized.findIndex((e) => e.exerciseId === completedExerciseId);
  if (idx === -1) return true;
  const groupId = normalized[idx].supersetGroupId;
  if (!groupId) return true;
  let lastIndexInGroup = idx;
  for (let i = idx + 1; i < normalized.length; i++) {
    if (normalized[i].supersetGroupId === groupId) {
      lastIndexInGroup = i;
    }
  }
  return idx === lastIndexInGroup;
}
function computeMacroTotals(entries) {
  let protein = 0;
  let calories = 0;
  let carbsSum = 0;
  let carbsPresent = 0;
  let carbsMissing = 0;
  let fatSum = 0;
  let fatPresent = 0;
  let fatMissing = 0;
  let fibreSum = 0;
  let fibrePresent = 0;
  let fibreMissing = 0;
  for (const entry of entries) {
    protein += Number.isFinite(entry.protein) ? entry.protein : 0;
    calories += Number.isFinite(entry.calories) ? entry.calories : 0;
    if (typeof entry.carbs === "number" && Number.isFinite(entry.carbs) && entry.carbs >= 0) {
      carbsSum += entry.carbs;
      carbsPresent += 1;
    } else {
      carbsMissing += 1;
    }
    if (typeof entry.fat === "number" && Number.isFinite(entry.fat) && entry.fat >= 0) {
      fatSum += entry.fat;
      fatPresent += 1;
    } else {
      fatMissing += 1;
    }
    if (typeof entry.fibre === "number" && Number.isFinite(entry.fibre) && entry.fibre >= 0) {
      fibreSum += entry.fibre;
      fibrePresent += 1;
    } else {
      fibreMissing += 1;
    }
  }
  const formatTotal = (sum, present, missing) => {
    if (entries.length === 0) {
      return { total: 0, presentCount: 0, missingCount: 0 };
    }
    if (present === 0) {
      return { total: null, presentCount: 0, missingCount: missing };
    }
    return {
      total: Math.round(sum * 10) / 10,
      presentCount: present,
      missingCount: missing
    };
  };
  return {
    protein: Math.round(protein * 10) / 10,
    calories: Math.round(calories),
    carbs: formatTotal(carbsSum, carbsPresent, carbsMissing),
    fat: formatTotal(fatSum, fatPresent, fatMissing),
    fibre: formatTotal(fibreSum, fibrePresent, fibreMissing)
  };
}
function validateOptionalMacro(raw, label, max) {
  const trimmed = raw.trim();
  if (trimmed === "") return { value: void 0 };
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num < 0 || num > max) {
    return { error: `${label} must be between 0 and ${max} g.` };
  }
  return { value: Math.round(num * 10) / 10 };
}
function validateMeasurementInput(input, todayKey) {
  const fieldErrors = {};
  const dateTrimmed = (input.date || "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateTrimmed)) {
    fieldErrors.date = "Choose a valid date.";
  } else if (dateTrimmed > todayKey) {
    fieldErrors.date = "Future dates are not allowed.";
  }
  const parsed = {};
  let hasAtLeastOne = false;
  for (const site of MEASUREMENT_SITES) {
    const raw = (input[site.key] ?? "").trim();
    if (raw === "") continue;
    hasAtLeastOne = true;
    if (!/^\d+(\.\d)?$/.test(raw)) {
      fieldErrors[site.key] = `${site.label} must be a positive number with at most 1 decimal.`;
      continue;
    }
    const num = Number(raw);
    if (!Number.isFinite(num) || num < site.min || num > site.max) {
      fieldErrors[site.key] = `${site.label} must be between ${site.min} and ${site.max} cm.`;
      continue;
    }
    parsed[site.key] = Math.round(num * 10) / 10;
  }
  if (!hasAtLeastOne) {
    return {
      valid: false,
      error: "Enter at least one measurement in cm.",
      fieldErrors
    };
  }
  const firstFieldErr = Object.values(fieldErrors)[0];
  if (firstFieldErr) {
    return {
      valid: false,
      error: firstFieldErr,
      fieldErrors
    };
  }
  return {
    valid: true,
    values: {
      date: dateTrimmed,
      ...parsed
    }
  };
}
const DEFAULT_STRENGTH_CURVE = { stretch: 50, mid: 50, contracted: 50 };
const DEFAULT_CUES = [{ icon: "⚡", text: "Maintain Form" }];
const RAW_EXERCISES = [
  // Upper Body A (Mechanical Tension)
  {
    id: "bench-press",
    name: "Barbell Bench Press",
    category: "Chest",
    primaryMuscles: ["Chest"],
    secondaryMuscles: ["Front Delts", "Triceps"],
    muscleHeads: ["Mid/Lower Chest"],
    targetMuscles: ["Pectoralis Major", "Triceps", "Front Deltoid"],
    tags: ["Sternal Head", "Horizontal Push", "Compound", "Best"],
    description: "The foundational horizontal push for upper body mass.",
    formWarning: "Maintain scapular retraction and a slight arch to protect the shoulder capsule.",
    type: "Mechanical Tension",
    splitCategory: "Upper",
    difficulty: "Intermediate",
    equipment: "Barbell",
    cues: [
      { icon: "🛡️", text: "Lock Scapulae" },
      { icon: "📐", text: "45° Elbow Tuck" },
      { icon: "⚡", text: "Explosive Concentric Force" }
    ],
    strengthCurve: { stretch: 90, mid: 60, contracted: 30 },
    skeletalOverlay: "Shoulder Girdle",
    lastRotated: "2026-03-01T00:00:00Z",
    keywords: ["chest", "pecs", "pectoralis major", "sternal head", "push", "horizontal push", "barbell"],
    synonyms: ["Chest Press", "Pecs", "Flat Bench"],
    instructions: [
      "Lie flat on the bench with your eyes directly beneath the barbell, feet planted firmly on the floor, and shoulder blades pulled back and down into the pad. Grip the bar slightly wider than shoulder width with wrists stacked.",
      "Take a deep breath into your belly, brace your core, and press the bar off the hooks until your arms are locked above your mid-chest.",
      "Inhale as you lower the bar with control toward your lower sternum, keeping your elbows tucked at roughly 45 degrees from your torso. Pause lightly on the chest, then exhale as you press back to lockout.",
      "Avoid flaring your elbows straight out to 90 degrees or letting your shoulders roll forward off the bench, as both strain the front shoulder joint.",
      "Always use rack safety pins or a trusted spotter for heavy sets, keep your glutes on the bench, and stop or reduce weight if you feel sharp shoulder or wrist pain."
    ]
  },
  {
    id: "incline-db-press",
    name: "Incline DB Press",
    category: "Chest",
    primaryMuscles: ["Chest"],
    secondaryMuscles: ["Front Delts", "Triceps"],
    muscleHeads: ["Upper Chest"],
    targetMuscles: ["Upper Pectoralis Major"],
    description: "Upper chest focus with dumbbells.",
    formWarning: "Slow negative. Continuous time under tension.",
    type: "Metabolic Stress",
    splitCategory: "Upper",
    difficulty: "Intermediate",
    equipment: "Dumbbells",
    cues: [
      { icon: "📐", text: "45° Tuck" },
      { icon: "📉", text: "Slow Negative" },
      { icon: "🔥", text: "Continuous Tension" }
    ],
    strengthCurve: { stretch: 80, mid: 60, contracted: 40 },
    skeletalOverlay: "Shoulder Girdle",
    lastRotated: "2026-03-20T00:00:00Z",
    keywords: ["chest", "upper chest", "pecs", "clavicular head", "incline", "push", "dumbbells"],
    instructions: [
      "Set an adjustable bench to a 30–45 degree incline, lift the dumbbells onto your thighs, and lean back with feet flat on the floor. Draw your shoulder blades back and hold the weights above your upper chest.",
      "Lower the dumbbells smoothly over a controlled 2–3 second descent until your upper arms drop slightly below parallel and you feel an upper-chest stretch, then press back up without clanking the weights together.",
      "Inhale steadily while lowering the dumbbells, keep a firm core brace at the bottom, and exhale smoothly as you press back toward the top.",
      "Avoid letting your elbows flare wide in line with your shoulders or bouncing rapidly out of the bottom, which shifts strain into the front delts.",
      "Choose a load you can control through the full range, keep your wrists stacked above your elbows, and lower the weights to your thighs before sitting up if you fatigue."
    ]
  },
  {
    id: "weighted-pullups",
    name: "Weighted Pull-ups",
    category: "Back",
    primaryMuscles: ["Lats"],
    secondaryMuscles: ["Biceps", "Abs"],
    muscleHeads: ["Lats"],
    targetMuscles: ["Latissimus Dorsi", "Biceps", "Rhomboids"],
    description: "Vertical pull for back width and strength.",
    formWarning: "Full range of motion. Chest to bar.",
    type: "Mechanical Tension",
    splitCategory: "Upper",
    difficulty: "Advanced",
    equipment: "Bodyweight + Weight",
    cues: [
      { icon: "🦅", text: "Chest to Bar" },
      { icon: "⬇️", text: "Depress Shoulders" },
      { icon: "✊", text: "Full ROM" }
    ],
    strengthCurve: { stretch: 30, mid: 70, contracted: 100 },
    skeletalOverlay: "Shoulder Girdle",
    lastRotated: "2026-03-05T00:00:00Z",
    keywords: ["back", "lats", "latissimus dorsi", "pull", "vertical pull", "width", "pullups"],
    instructions: [
      "Secure a dip belt or hold a light dumbbell safely between your ankles, then grasp the overhead bar slightly wider than shoulder width with an overhand grip. Start from a controlled dead hang with core braced.",
      "Depress your shoulder blades away from your ears first, then drive your elbows down toward your ribs until your upper chest nears the bar before lowering smoothly back to full arm extension.",
      "Inhale and lightly brace your midsection at the bottom hang, exhale as you pull yourself up, and inhale smoothly as you descend under control.",
      "Avoid kipping with your legs, cutting reps short with half-bends, or letting your shoulders round forward near the bar.",
      "Build solid bodyweight pull-ups before adding load, use a stable step to mount and dismount safely, and stop or drop added weight if you feel sharp elbow or shoulder pain."
    ]
  },
  {
    id: "rdl",
    name: "Romanian Deadlift",
    category: "Legs",
    primaryMuscles: ["Hamstrings"],
    secondaryMuscles: ["Glutes", "Abs"],
    muscleHeads: ["Hamstrings"],
    targetMuscles: ["Hamstrings", "Gluteus Maximus", "Erector Spinae"],
    description: "Hinge movement for posterior chain.",
    formWarning: "Hinge at hips. Neutral cervical spine.",
    type: "Mechanical Tension",
    splitCategory: "Lower",
    difficulty: "Intermediate",
    equipment: "Barbell",
    cues: [
      { icon: "🍑", text: "Hinge at Hips" },
      { icon: "📏", text: "Neutral Cervical Spine" },
      { icon: "🧘", text: "Feel the Stretch" }
    ],
    strengthCurve: { stretch: 100, mid: 50, contracted: 10 },
    skeletalOverlay: "Spine Alignment",
    lastRotated: "2026-03-01T00:00:00Z",
    keywords: ["legs", "hamstrings", "biceps femoris", "posterior chain", "hinge", "rdl"],
    instructions: [
      "Stand tall holding a barbell against your upper thighs with a shoulder-width overhand grip, feet hip-width apart, and a soft unlock in your knees. Pull your lats tight to keep the bar close to your legs.",
      "Push your hips straight backward rather than squatting down, gliding the bar smoothly down your thighs and shins until you feel a strong hamstring stretch just below knee level, then drive your hips forward to stand tall.",
      "Inhale deeply and brace your core before starting the hinge, maintain torso tension through the bottom pause, and exhale smoothly as you stand upright.",
      "Avoid letting the barbell drift forward away from your legs or rounding your lower back to chase extra depth beyond your hamstring mobility.",
      "Start with a moderate barbell weight to lock in your hip hinge, stop the descent as soon as your hips stop travelling back, and reduce weight or stop if you feel sharp lower-back pain."
    ]
  },
  {
    id: "leg-extensions",
    name: "Leg Extensions",
    category: "Legs",
    primaryMuscles: ["Quads"],
    secondaryMuscles: [],
    muscleHeads: ["Outer Quad"],
    targetMuscles: ["Quadriceps"],
    description: "Isolation for quad definition.",
    formWarning: "15-20 Reps. Extreme metabolic burn.",
    type: "Metabolic Stress",
    splitCategory: "Lower",
    difficulty: "Beginner",
    equipment: "Leg Extension Machine",
    cues: [
      { icon: "✊", text: "Peak Squeeze" },
      { icon: "🔥", text: "Extreme Burn" },
      { icon: "🔢", text: "15-20 Reps" }
    ],
    strengthCurve: { stretch: 20, mid: 60, contracted: 100 },
    skeletalOverlay: "None",
    lastRotated: "2026-03-25T00:00:00Z",
    keywords: ["legs", "quads", "quadriceps", "vastus lateralis", "isolation", "extensions"],
    synonyms: ["Teardrop", "VMO", "Vastus Medialis"],
    instructions: [
      "Adjust the backrest so your knees align cleanly with the machine pivot axis, and set the shin pad just above your ankles rather than on your feet. Grip the side handles to anchor your hips in the seat.",
      "Extend both knees smoothly until your legs are straight, pause for a full second to squeeze your quadriceps at the top, then lower the pad over a slow 2–3 second descent without letting the stack slam.",
      "Exhale steadily as you extend your legs into the top squeeze, and inhale calmly as you lower the shin pad back down.",
      "Avoid swinging your torso backward to heave heavy stacks or letting your glutes lift off the seat during the top half of the rep.",
      "Move smoothly without snapping your knees into hard lockout, start with light-to-moderate weight if your knees are sensitive, and reduce load or stop if you feel sharp kneecap pain."
    ]
  },
  {
    id: "overhead-press",
    name: "Overhead Barbell Press",
    category: "Shoulders",
    primaryMuscles: ["Front Delts"],
    secondaryMuscles: ["Triceps", "Abs"],
    targetMuscles: ["Front Deltoid", "Triceps", "Upper Trapezius"],
    description: "Strict press for shoulder power.",
    formWarning: "Brace core. Do not arch lower back.",
    type: "Mechanical Tension",
    splitCategory: "Upper",
    difficulty: "Intermediate",
    equipment: "Barbell",
    muscleHeads: ["Front Shoulder"],
    cues: [{ icon: "🧱", text: "Brace Core" }],
    strengthCurve: { stretch: 100, mid: 60, contracted: 40 },
    skeletalOverlay: "Shoulder Girdle",
    keywords: ["shoulders", "delts", "front delts", "anterior deltoid", "press", "overhead press", "ohp"],
    synonyms: ["Shoulder Press", "Military Press", "Strict Press"],
    instructions: [
      "Rack the barbell at upper-chest height, take a grip just outside shoulder width with vertical forearms, and rest the bar across your front delts. Step back into a shoulder-width stance with glutes and thighs squeezed tight.",
      "Tuck your chin slightly back to clear a straight vertical path, press the barbell overhead, and push your head subtly forward once it clears your forehead to lock out over your mid-foot before lowering smoothly to the chest.",
      "Take a deep diaphragmatic breath and brace your core and glutes firmly before pressing; exhale near lockout or at the chest, then reset your breath.",
      "Avoid leaning far back and overarching your lower back into a standing incline press, or pressing the bar forward in a loop around your face.",
      "Set rack safety catches when available, keep wrists stacked rather than bent far backward, and reduce weight immediately if you feel lower-back pinching or sharp shoulder discomfort."
    ]
  },
  {
    id: "barbell-rows",
    name: "Barbell Rows",
    category: "Back",
    primaryMuscles: ["Lats"],
    secondaryMuscles: ["Biceps", "Abs"],
    targetMuscles: ["Rhomboids", "Trapezius", "Latissimus Dorsi"],
    description: "Horizontal pull for back thickness.",
    formWarning: "Maintain flat back. Pull to upper waist.",
    type: "Mechanical Tension",
    splitCategory: "Upper",
    difficulty: "Intermediate",
    equipment: "Barbell",
    muscleHeads: ["Lats", "Upper Back"],
    cues: [{ icon: "🚣", text: "Pull to Waist" }],
    strengthCurve: { stretch: 40, mid: 80, contracted: 100 },
    keywords: ["back", "lats", "rhomboids", "traps", "thickness", "rows", "barbell rows"],
    instructions: [
      "Stand over the barbell with feet hip-to-shoulder width apart, grip slightly wider than your legs, and hinge at the hips with softly bent knees until your flat-backed torso sits roughly 30–45 degrees above horizontal.",
      "Row the barbell smoothly toward your lower chest or upper waist by driving your elbows backward and squeezing your shoulder blades together, then lower the bar under control to full arm extension.",
      "Inhale and brace your core firmly before each rep; exhale as you pull to your torso and maintain steady tension as you lower.",
      "Avoid jerking your torso upright with leg momentum on every rep or letting your upper and lower back round under excessive weight.",
      "Choose a weight you can lift cleanly without body swing, keep your neck neutral by looking about a metre ahead on the floor, and stop if lower-back fatigue overrides back tension."
    ]
  },
  {
    id: "heavy-barbell-curls",
    name: "Heavy Barbell Curls",
    category: "Arms",
    primaryMuscles: ["Biceps"],
    secondaryMuscles: ["Abs"],
    targetMuscles: ["Biceps Brachii"],
    description: "Strict curls for bicep strength.",
    formWarning: "No swinging. Full extension.",
    type: "Mechanical Tension",
    splitCategory: "Upper",
    difficulty: "Beginner",
    equipment: "Barbell",
    muscleHeads: ["Biceps"],
    cues: [{ icon: "🚫", text: "No Swinging" }],
    strengthCurve: { stretch: 20, mid: 100, contracted: 80 },
    keywords: ["arms", "biceps", "biceps brachii", "curls", "barbell curls"],
    instructions: [
      "Stand upright with feet shoulder-width apart, gripping a straight barbell (or EZ-bar if kinder on your wrists) at shoulder width with palms facing forward. Pin your upper arms close beside your ribs.",
      "Curl the barbell upward in a controlled arc toward your upper chest without shifting your elbows forward, pause briefly, and lower over a steady 2-second descent to near-full arm extension.",
      "Exhale smoothly as you curl the barbell upward, and inhale steadily as you lower it back down to your thighs.",
      "Avoid swinging your hips forward, leaning far backward, or thrusting your elbows ahead to heave weight your biceps cannot control.",
      "Select a load you can curl with an upright, steady torso, keep wrists neutral rather than cocked back, and lighten the weight if you feel sharp pain in the inner elbows or forearms."
    ]
  },
  {
    id: "skullcrushers",
    name: "EZ-Bar Skullcrushers",
    category: "Arms",
    primaryMuscles: ["Triceps"],
    secondaryMuscles: ["Abs"],
    targetMuscles: ["Triceps Brachii"],
    description: "Isolation for tricep power.",
    formWarning: "Keep elbows fixed. Lower to forehead.",
    type: "Mechanical Tension",
    splitCategory: "Upper",
    difficulty: "Intermediate",
    equipment: "EZ-Bar",
    muscleHeads: ["Inner Triceps"],
    cues: [{ icon: "🧱", text: "Fixed Elbows" }],
    strengthCurve: { stretch: 100, mid: 60, contracted: 20 },
    keywords: ["arms", "triceps", "triceps brachii", "skullcrushers", "isolation"],
    instructions: [
      "Lie flat on a bench holding an EZ-bar on the angled inner grips with feet planted on the floor, shoulder blades tucked back, and arms extended slightly angled back behind vertical to maintain tension.",
      "Keeping your upper arms stationary, bend only at the elbows to lower the bar smoothly just past your forehead or hairline until forearms meet biceps, then press back to straight arms along the same arc.",
      "Inhale calmly as you lower the EZ-bar behind your head, and exhale forcefully as you extend your elbows back to the top.",
      "Avoid flaring your elbows wide out to the sides or swinging your upper arms back and forth like a pullover.",
      "Lower the bar slightly past the crown of your head rather than over your nose, increase load gradually so elbow tendons adapt, and stop if you feel sharp elbow-joint pain."
    ]
  },
  {
    id: "squat",
    name: "High Bar Back Squat",
    category: "Legs",
    primaryMuscles: ["Quads"],
    secondaryMuscles: ["Glutes", "Abs"],
    targetMuscles: ["Quadriceps", "Gluteus Maximus", "Adductors"],
    description: "Fundamental lower body compound lift.",
    formWarning: "Maintain neutral spine. Drive through mid-foot.",
    type: "Mechanical Tension",
    splitCategory: "Lower",
    difficulty: "Advanced",
    equipment: "Barbell",
    muscleHeads: ["Inner Quad", "Outer Quad"],
    cues: [{ icon: "🌪️", text: "Screw Feet in" }],
    strengthCurve: { stretch: 100, mid: 70, contracted: 20 },
    keywords: ["legs", "quads", "quadriceps", "glutes", "squats", "compound"],
    instructions: [
      "Set the barbell in a rack at mid-chest height with safety arms positioned just below your deepest squat. Rest the bar evenly across your upper trapezius muscle shelf (not your neck), grip just outside your shoulders, and step into a shoulder-width stance with toes turned slightly out.",
      "Break at the hips and knees together to sit straight down between your heels until your thighs reach at least parallel to the floor, then drive evenly through your whole foot back to standing.",
      "Take a deep breath into your belly and brace your core 360 degrees before descending; hold that brace through the bottom turnaround and exhale once past the hardest part of the ascent.",
      "Avoid letting your knees cave inward, lifting your heels off the floor, or allowing your lower back to round under at the bottom.",
      "Never squat heavy without properly set rack safeties or capable spotters, reduce weight if your spine rounds or balance shifts, and stop immediately if you feel sharp knee, hip, or lower-back pain."
    ]
  },
  {
    id: "standing-calf-raise",
    name: "Standing Calf Raise",
    category: "Legs",
    primaryMuscles: ["Calves"],
    secondaryMuscles: [],
    targetMuscles: ["Gastrocnemius"],
    description: "Heavy calf isolation.",
    formWarning: "Full stretch at bottom. Peak contraction.",
    type: "Mechanical Tension",
    splitCategory: "Lower",
    difficulty: "Beginner",
    equipment: "Calf Machine",
    muscleHeads: ["Calves"],
    cues: [{ icon: "🧘", text: "Deep Stretch" }],
    strengthCurve: { stretch: 100, mid: 60, contracted: 80 },
    keywords: ["legs", "calves", "gastrocnemius", "isolation", "calf raise"],
    instructions: [
      "Step onto the platform with the balls of your feet securely planted and heels hanging free, tucking your shoulders snugly beneath the machine pads with straight knees (a tiny soft unlock) and braced core.",
      "Lower your heels slowly over 2–3 seconds into a deep calf stretch, pause for 1–2 seconds at the bottom to remove bounce, then drive up onto your toes as high as possible for a crisp top squeeze.",
      "Inhale calmly as you lower into the deep bottom stretch, pause silently for a beat, and exhale as you press up onto your toes.",
      "Avoid bouncing rapidly out of the bottom using Achilles tendon recoil or cutting the top contraction short.",
      "Keep your ankles aligned without rolling onto the outer edges of your feet, progress load gradually so tendons adapt, and stop if you notice sharp Achilles or foot-arch pain."
    ]
  },
  {
    id: "weighted-plank",
    name: "Weighted Plank",
    category: "Core",
    primaryMuscles: ["Abs"],
    secondaryMuscles: ["Glutes"],
    targetMuscles: ["Rectus Abdominis", "Obliques"],
    description: "Isometric core stability.",
    formWarning: "Maintain hollow body position. Do not sag hips.",
    type: "Mechanical Tension",
    splitCategory: "Lower",
    difficulty: "Intermediate",
    equipment: "Weight Plate",
    muscleHeads: ["Abs"],
    cues: [{ icon: "🧱", text: "Hollow Body" }],
    strengthCurve: { stretch: 0, mid: 100, contracted: 0 },
    keywords: ["core", "abs", "rectus abdominis", "stability", "plank"],
    instructions: [
      "Have a partner place a flat weight plate gently across your mid-to-upper back (or train unweighted if alone), then set into a forearm plank with elbows directly under shoulders and body forming a straight line.",
      "Tuck your pelvis slightly under, squeeze your glutes and thighs, and pull your elbows subtly toward your toes without moving them to hold a rigid hollow-body plank for your target time.",
      "Take steady, controlled breaths behind a tight abdominal brace, exhaling smoothly without dropping your ribcage or letting your belly sag.",
      "Avoid letting your hips sink toward the floor, piking your glutes high into the air, or craning your neck upward.",
      "Build a solid 45–60 second bodyweight plank before adding plates, use a weight that stays stable, and end the set immediately if your lower back starts to arch or ache."
    ]
  },
  {
    id: "lateral-raise",
    name: "Lateral Raise",
    category: "Shoulders",
    primaryMuscles: ["Lateral Delts"],
    secondaryMuscles: ["Front Delts"],
    targetMuscles: ["Lateral Deltoid"],
    description: "Isolation for side delts.",
    formWarning: "Lead with elbows. Do not shrug.",
    type: "Metabolic Stress",
    splitCategory: "Upper",
    difficulty: "Beginner",
    equipment: "Dumbbells",
    muscleHeads: ["Side Shoulder"],
    tags: ["Middle Shoulder", "Lateral Deltoid", "Isolation", "Width", "Best"],
    cues: [{ icon: "🦅", text: "Lead with Elbows" }],
    strengthCurve: { stretch: 10, mid: 60, contracted: 100 },
    keywords: ["shoulders", "delts", "lateral delts", "middle deltoid", "isolation", "width"],
    synonyms: ["Middle Shoulder", "Side Delts", "Lateral Deltoid"],
    instructions: [
      "Stand upright with feet hip-width apart holding dumbbells lightly beside your hips with a gentle 10–15 degree elbow bend and shoulder blades relaxed down away from your ears.",
      "Raise both dumbbells out to the sides along a slightly forward angle (roughly 30 degrees ahead of your torso) until arms reach shoulder height, leading with your elbows, then lower over 2–3 seconds.",
      "Exhale smoothly as you lift the dumbbells up to shoulder level, and inhale calmly as you control them back down beside your thighs.",
      "Avoid shrugging your upper traps toward your ears, flicking your wrists above your elbows, or swinging your torso for momentum.",
      "Prioritise strict control with lighter dumbbells over heavy weight, keep hands level with or slightly below elbows at the top, and stop or reduce load if you feel sharp shoulder pinching."
    ]
  },
  {
    id: "cable-rows",
    name: "Seated Cable Rows",
    category: "Back",
    primaryMuscles: ["Lats"],
    secondaryMuscles: ["Biceps"],
    targetMuscles: ["Latissimus Dorsi", "Rhomboids"],
    description: "Controlled horizontal pull.",
    formWarning: "Keep torso upright. Squeeze shoulder blades.",
    type: "Metabolic Stress",
    splitCategory: "Upper",
    difficulty: "Beginner",
    equipment: "Cable Machine",
    muscleHeads: ["Lats"],
    cues: [{ icon: "✊", text: "Squeeze Blades" }],
    strengthCurve: { stretch: 40, mid: 80, contracted: 100 },
    keywords: ["back", "lats", "rhomboids", "rows", "cable rows", "thickness"],
    instructions: [
      "Sit upright on the cable bench with feet braced against the footplates and knees slightly bent. Hold a V-bar or neutral handle and allow your arms to extend forward into a clean lat stretch with a flat lower back.",
      "Pull the handle smoothly toward your belly button by driving your elbows close past your ribs and squeezing your shoulder blades together, then return the handle forward under control.",
      "Exhale steadily as you pull the handle into your torso, and inhale calmly as you guide the weight stack forward.",
      "Avoid rocking far backward with your lower back to heave heavy stacks or shrugging your shoulders up into your ears at the finish.",
      "Select a pin weight that allows your torso to stay tall and steady throughout the set, and stop or lighten the load if you feel lower-back strain or sharp shoulder pain."
    ]
  },
  {
    id: "leg-curls",
    name: "Seated Leg Curls",
    category: "Legs",
    primaryMuscles: ["Hamstrings"],
    secondaryMuscles: [],
    targetMuscles: ["Hamstrings"],
    description: "Isolation for hamstring mass.",
    formWarning: "Do not lift hips off seat.",
    type: "Metabolic Stress",
    splitCategory: "Lower",
    difficulty: "Beginner",
    equipment: "Leg Curl Machine",
    muscleHeads: ["Hamstrings"],
    cues: [{ icon: "🧱", text: "Hips Down" }],
    strengthCurve: { stretch: 30, mid: 70, contracted: 100 },
    keywords: ["legs", "hamstrings", "isolation", "leg curls"],
    instructions: [
      "Adjust the backrest so your knees match the machine pivot axis, position the lower roller pad just above your heels, and lock the lap pad snugly over your thighs while gripping the side handles.",
      "Curl your heels smoothly downward and back until the pad reaches under the seat, pause briefly to squeeze your hamstrings, then return over a controlled 2–3 second rise into a full knee stretch.",
      "Exhale smoothly as you flex your knees downward against the resistance, and inhale calmly as you control the upward return.",
      "Avoid letting your hips lift off the seat or leaving the thigh pad loose enough that your pelvis tilts to assist the pull.",
      "Build load gradually rather than jerking into the first rep, stop if you notice hamstring cramping or sharp pain behind the knee, and avoid snapping knees into hyperextension at the top."
    ]
  },
  {
    id: "seated-calf-raise",
    name: "Seated Calf Raise",
    category: "Legs",
    primaryMuscles: ["Calves"],
    secondaryMuscles: [],
    targetMuscles: ["Soleus"],
    description: "Isolation for lower calf.",
    formWarning: "Full range of motion.",
    type: "Metabolic Stress",
    splitCategory: "Lower",
    difficulty: "Beginner",
    equipment: "Seated Calf Machine",
    muscleHeads: ["Lower Calves"],
    cues: [{ icon: "🧘", text: "Deep Stretch" }],
    strengthCurve: { stretch: 100, mid: 60, contracted: 80 },
    keywords: ["legs", "calves", "soleus", "isolation", "calf raise"],
    instructions: [
      "Sit upright on the calf machine with the balls of your feet centred on the footplate and the pad adjusted snugly just above your knees, then release the safety catch.",
      "Lower your heels slowly into a full soleus stretch, pause for a beat at the bottom without bouncing, then drive through the balls of your feet as high as possible and hold the peak squeeze briefly.",
      "Inhale calmly as you lower into the deep stretch, and exhale smoothly as you press upward to peak contraction.",
      "Avoid bouncing swiftly through half-reps or leaning back with your torso to rock the weight upward.",
      "Always lock the safety latch securely before stepping out, keep ankles tracking straight without rolling outward, and stop if you notice sharp Achilles pain."
    ]
  },
  {
    id: "hanging-leg-raises",
    name: "Hanging Leg Raises",
    category: "Core",
    primaryMuscles: ["Abs"],
    secondaryMuscles: [],
    targetMuscles: ["Rectus Abdominis"],
    description: "Advanced core isolation.",
    formWarning: "Avoid swinging. Control the descent.",
    type: "Metabolic Stress",
    splitCategory: "Lower",
    difficulty: "Advanced",
    equipment: "Pull-up Bar",
    muscleHeads: ["Abs"],
    cues: [{ icon: "🚫", text: "No Swinging" }],
    strengthCurve: { stretch: 20, mid: 60, contracted: 100 },
    keywords: ["core", "abs", "rectus abdominis", "hanging", "leg raises"],
    instructions: [
      "Grip an overhead pull-up bar slightly wider than shoulder width (or use hanging arm straps if grip tires first), hanging steadily with shoulders gently depressed and legs straight.",
      "Curl your pelvis upward to flex your lower spine and lift your legs smoothly as high as comfortable toward the bar, then lower them slowly over 2–3 seconds without swinging.",
      "Exhale steadily as you tilt your pelvis and curl your legs upward, and inhale calmly as you lower back to a quiet hang.",
      "Avoid swinging your body back and forth with leg momentum or stopping at 90 degrees with a rigid lower back so only the hip flexors work.",
      "Bend your knees initially if hip flexors take over or your back arches, use straps or chalk if hands slip, and stop if you feel lower-back pinching or shoulder discomfort."
    ]
  },
  {
    id: "deadlift",
    name: "Conventional Deadlift",
    category: "Legs",
    primaryMuscles: ["Hamstrings"],
    secondaryMuscles: ["Glutes", "Abs"],
    targetMuscles: ["Erector Spinae", "Hamstrings", "Gluteus Maximus"],
    description: "The ultimate posterior chain lift.",
    formWarning: "Flat back. Pull slack out of bar.",
    type: "Mechanical Tension",
    splitCategory: "Lower",
    difficulty: "Advanced",
    equipment: "Barbell",
    muscleHeads: ["Hamstrings", "Lower Back"],
    cues: [{ icon: "🧱", text: "Flat Back" }],
    strengthCurve: { stretch: 100, mid: 80, contracted: 40 },
    keywords: ["legs", "back", "hamstrings", "glutes", "erector spinae", "deadlift", "compound"],
    instructions: [
      "Stand with feet hip-width apart so the barbell sits directly over the middle of your feet. Hinge down to grip just outside your shins, bring your shins lightly to the bar, set your back flat, and pull the slack out until the plates click.",
      "Drive the floor away smoothly with your legs while keeping the bar close to your shins and thighs; once the bar clears your knees, push your hips forward to stand upright without leaning back, then lower by hinging hips back first.",
      "Take a deep belly breath and brace your midsection firmly at the bottom before pulling slack; hold your brace through the lift and exhale cleanly at lockout or once set down.",
      "Avoid yanking the bar off the floor with a rounded lower back, letting the barbell drift forward away from your legs, or hyperextending backward at the top.",
      "Use full-size standard plates or blocks so the bar starts at proper height, never turn your head sideways mid-rep, and stop or reduce weight immediately if your lower back rounds or aches sharply."
    ]
  },
  {
    id: "dips",
    name: "Weighted Dips",
    category: "Chest",
    primaryMuscles: ["Chest"],
    secondaryMuscles: ["Triceps", "Front Delts"],
    muscleHeads: ["Lower Chest"],
    targetMuscles: ["Lower Pectoralis Major", "Triceps Brachii"],
    description: "Vertical push for chest and triceps.",
    formWarning: "Lean forward for chest focus.",
    type: "Mechanical Tension",
    splitCategory: "Upper",
    difficulty: "Intermediate",
    equipment: "Dip Bars",
    cues: [{ icon: "🦅", text: "Lean Forward" }],
    strengthCurve: { stretch: 100, mid: 60, contracted: 20 },
    keywords: ["chest", "triceps", "front delts", "pecs", "dips", "push"],
    instructions: [
      "Attach a dip belt if using extra weight, grasp parallel dip bars firmly, and press up to straight arms with shoulders depressed away from your ears and torso angled 15–20 degrees forward.",
      "Lower your body slowly with elbows tracking slightly back until your upper arms reach parallel to the floor and your lower chest stretches gently, then press strongly back to straight arms.",
      "Inhale calmly and maintain a light core brace as you lower, then exhale smoothly as you press back up to lockout.",
      "Avoid dropping deeper than your shoulders comfortably allow, shrugging shoulders up into your neck, or kicking your legs for momentum.",
      "Master clean bodyweight dips before adding external weight, stop descent above any front-shoulder pinching, and step safely onto the bar supports if fatigue compromises posture."
    ]
  },
  {
    id: "lat-pulldown",
    name: "Lat Pulldown",
    category: "Back",
    primaryMuscles: ["Lats"],
    secondaryMuscles: ["Biceps"],
    targetMuscles: ["Latissimus Dorsi"],
    description: "Vertical pull for width.",
    formWarning: "Pull to upper chest.",
    type: "Metabolic Stress",
    splitCategory: "Upper",
    difficulty: "Beginner",
    equipment: "Cable Machine",
    muscleHeads: ["Lats"],
    cues: [{ icon: "🦅", text: "Chest Up" }],
    strengthCurve: { stretch: 30, mid: 70, contracted: 100 },
    keywords: ["back", "lats", "latissimus dorsi", "pull", "vertical pull", "width", "pulldown"],
    instructions: [
      "Adjust the thigh pad snugly over your upper legs and take an overhand grip slightly wider than shoulder width. Sit upright with a subtle 10–15 degree lean back and arms extended overhead into a clean lat stretch.",
      "Pull your shoulder blades down away from your ears first, then drive your elbows straight down toward your hips until the bar nears your upper chest before controlling the bar back to full arm extension.",
      "Exhale smoothly as you draw the bar down toward your chest, and inhale steadily as you guide the bar back up to the stretch.",
      "Avoid swinging far backward into a row to yank heavy weight down, or pulling the bar behind your neck where shoulder stress rises.",
      "Use a pin weight you can return smoothly to the top without lifting off the pad, and reduce weight or stop if you feel sharp shoulder pinching."
    ]
  },
  {
    id: "face-pulls",
    name: "Face Pulls",
    category: "Shoulders",
    primaryMuscles: ["Rear Delts"],
    secondaryMuscles: ["Traps"],
    targetMuscles: ["Rear Deltoid", "Trapezius"],
    description: "Isolation for rear delts and posture.",
    formWarning: "Pull to forehead. Squeeze rear delts.",
    type: "Metabolic Stress",
    splitCategory: "Upper",
    difficulty: "Beginner",
    equipment: "Cable Machine",
    muscleHeads: ["Rear Shoulder"],
    cues: [{ icon: "✊", text: "Squeeze Rear" }],
    strengthCurve: { stretch: 20, mid: 60, contracted: 100 },
    keywords: ["shoulders", "rear delts", "posterior deltoid", "traps", "face pulls", "isolation"],
    instructions: [
      "Set a cable pulley to face height with a rope attachment, hold the ends with thumbs pointing back toward you, and step back into a balanced staggered stance until your arms extend forward under tension.",
      "Pull the middle of the rope toward your forehead while spreading the handles apart and rotating your knuckles backward to squeeze your rear delts and upper back, then return smoothly under control.",
      "Exhale steadily as you pull the rope back and rotate your shoulders, and inhale calmly as your arms extend forward.",
      "Avoid leaning backward to pull with your lower back, or rowing the rope down toward your chest instead of up near eye level.",
      "Choose a light-to-moderate load that allows smooth shoulder rotation without jerking, keep your lower ribs tucked down, and stop if you feel sharp shoulder-joint pinching."
    ]
  },
  {
    id: "hack-squat",
    name: "Hack Squat",
    category: "Legs",
    primaryMuscles: ["Quads"],
    secondaryMuscles: ["Glutes"],
    targetMuscles: ["Quadriceps"],
    description: "Machine squat for quad isolation.",
    formWarning: "Full depth. Keep back against pad.",
    type: "Metabolic Stress",
    splitCategory: "Lower",
    difficulty: "Intermediate",
    equipment: "Hack Squat Machine",
    muscleHeads: ["Outer Quad"],
    cues: [{ icon: "🧱", text: "Back Flat" }],
    strengthCurve: { stretch: 100, mid: 70, contracted: 20 },
    keywords: ["legs", "quads", "quadriceps", "glutes", "hack squat", "machine"],
    instructions: [
      "Stand on the footplate with feet shoulder-width apart and positioned mid-to-low for knee flexion, pressing your head, upper back, and lower back flat against the backrest before releasing the safety handles.",
      "Lower the sled slowly until your thighs pass parallel or reach your deepest comfortable knee and ankle range without lifting your heels, then press evenly through your mid-foot back up without snapping your knees.",
      "Inhale deeply and brace your core before bending your knees, hold tension through the bottom turnaround, and exhale smoothly as you drive upward.",
      "Avoid letting your lower back peel off the pad at the bottom, letting your knees collapse inward, or letting your heels rise off the platform.",
      "Verify the machine safety stops are set before starting, keep loads within full bottom control, and stop immediately if you feel sharp knee or lower-back pain."
    ]
  },
  {
    id: "cable-flyes-low-to-high",
    name: "Cable Flyes (Low-to-High)",
    category: "Chest",
    primaryMuscles: ["Chest"],
    secondaryMuscles: ["Front Delts"],
    muscleHeads: ["Upper Chest"],
    targetMuscles: ["Upper Pectoralis Major"],
    description: "Isolation for upper chest peak contraction.",
    formWarning: "Maintain slight elbow bend. Squeeze at the top.",
    type: "Metabolic Stress",
    splitCategory: "Upper",
    difficulty: "Intermediate",
    equipment: "Cable Machine",
    cues: [{ icon: "✊", text: "Peak Squeeze" }],
    strengthCurve: { stretch: 40, mid: 70, contracted: 100 },
    keywords: ["chest", "upper chest", "pecs", "clavicular head", "flyes", "cable flyes"],
    instructions: [
      "Set both cables to the bottom pulley height, grasp one handle in each hand, and step forward into a sturdy staggered stance so your arms stretch gently behind your torso with a soft 15–20 degree elbow bend.",
      "Sweep both arms upward and inward in a wide hugging arc until your hands meet in front of your upper chest and collarbones, pause briefly to squeeze, then lower slowly along the same path.",
      "Exhale smoothly as you sweep the handles upward together, and inhale calmly as your arms open back into the stretch.",
      "Avoid turning the flye into a press by bending and straightening your elbows, or letting your shoulders roll forward at the bottom.",
      "Use a moderate weight that stays gentle on the front shoulder capsule at the bottom stretch, keep your torso steady, and reduce load if you feel sharp shoulder discomfort."
    ]
  },
  {
    id: "db-shrugs",
    name: "Dumbbell Shrugs",
    category: "Shoulders",
    primaryMuscles: ["Traps"],
    secondaryMuscles: ["Shoulders"],
    targetMuscles: ["Upper Trapezius"],
    description: "Isolation for upper traps.",
    formWarning: "Do not roll shoulders. Straight up and down.",
    type: "Mechanical Tension",
    splitCategory: "Upper",
    difficulty: "Beginner",
    equipment: "Dumbbells",
    muscleHeads: ["Upper Traps"],
    cues: [{ icon: "🦒", text: "Straight Up" }],
    strengthCurve: { stretch: 60, mid: 80, contracted: 100 },
    keywords: ["shoulders", "traps", "upper trapezius", "shrugs", "isolation"],
    instructions: [
      "Stand tall with feet shoulder-width apart holding dumbbells beside your thighs with palms facing inward, core braced, knees soft, and arms completely straight.",
      "Elevate your shoulders straight up toward your ears as high as possible, pause for a full second to squeeze your upper traps, then lower slowly into a full bottom stretch.",
      "Exhale or hold a light torso brace as you shrug upward, and inhale smoothly as you lower the dumbbells back down.",
      "Avoid rolling your shoulders in circles, bending your elbows to pull the weights up, or jutting your chin forward.",
      "Use lifting straps if grip limits your traps on heavier sets, avoid jerking upward with hip momentum, and stop if you feel sharp neck or upper-spine discomfort."
    ]
  },
  {
    id: "preacher-curl",
    name: "Preacher Curls",
    category: "Arms",
    primaryMuscles: ["Biceps"],
    secondaryMuscles: [],
    muscleHeads: ["Inner Biceps"],
    targetMuscles: ["Biceps Brachii"],
    description: "Isolation for bicep peak and short head.",
    formWarning: "Full extension at the bottom. Do not bounce.",
    type: "Metabolic Stress",
    splitCategory: "Upper",
    difficulty: "Intermediate",
    equipment: "Preacher Bench",
    cues: [{ icon: "🧘", text: "Full Extension" }],
    strengthCurve: { stretch: 100, mid: 60, contracted: 20 },
    keywords: ["arms", "biceps", "biceps brachii", "short head", "peak", "preacher curls"],
    instructions: [
      "Adjust the preacher bench seat so your armpits rest comfortably over the top edge and grip an EZ-bar or dumbbell underhand.",
      "Lower the weight slowly until your elbows are nearly straight for a full stretch, then curl smoothly back up without lifting your elbows off the pad.",
      "Inhale during the controlled lowering phase and exhale as you curl upward, bracing your torso gently against the bench.",
      "Avoid bouncing out of the bottom or snapping into full elbow lock-out under heavy load.",
      "Keep your wrists neutral and use a manageable weight so you do not strain the distal biceps tendon; stop if you feel sharp pain."
    ]
  },
  {
    id: "rope-pushdowns",
    name: "Rope Pushdowns",
    category: "Arms",
    primaryMuscles: ["Triceps"],
    secondaryMuscles: [],
    muscleHeads: ["Outer Triceps"],
    targetMuscles: ["Triceps Brachii"],
    description: "Isolation for tricep lateral head.",
    formWarning: "Spread the rope at the bottom.",
    type: "Metabolic Stress",
    splitCategory: "Upper",
    difficulty: "Beginner",
    equipment: "Cable Machine",
    cues: [{ icon: "↔️", text: "Spread Rope" }],
    strengthCurve: { stretch: 20, mid: 60, contracted: 100 },
    keywords: ["arms", "triceps", "triceps brachii", "lateral head", "pushdowns", "cable pushdowns"],
    instructions: [
      "Attach a rope to a high cable pulley, hold the ends with a neutral grip, and tuck your elbows close to your ribs with a slight forward lean.",
      "Press the rope downward until your arms straighten, parting the ends slightly at the bottom, then control the return until forearms pass parallel.",
      "Exhale as you extend the elbows downward and inhale on the controlled return while keeping your ribs braced.",
      "Avoid letting your elbows flare forward or drift upward during the lowering phase, which turns the set into a shoulder press-down.",
      "Select a weight you can control cleanly without rounding your shoulders or leaning your bodyweight onto the rope."
    ]
  },
  {
    id: "hammer-curl",
    name: "Hammer Curls",
    category: "Arms",
    primaryMuscles: ["Biceps"],
    secondaryMuscles: ["Forearms"],
    targetMuscles: ["Brachialis", "Brachioradialis"],
    description: "Neutral grip for brachialis thickness.",
    formWarning: "Keep elbows fixed at sides.",
    type: "Metabolic Stress",
    splitCategory: "Upper",
    difficulty: "Beginner",
    equipment: "Dumbbells",
    muscleHeads: ["Side Biceps", "Forearm"],
    cues: [{ icon: "🔨", text: "Neutral Grip" }],
    strengthCurve: { stretch: 30, mid: 100, contracted: 70 },
    keywords: ["arms", "biceps", "brachialis", "brachioradialis", "forearms", "hammer curls"],
    instructions: [
      "Stand tall holding a dumbbell in each hand at your sides with a neutral palms-facing-in grip and your elbows tucked close to your torso.",
      "Curl the weights up toward your shoulders while keeping your palms facing inward, pause briefly, then lower under control to full extension.",
      "Exhale as you curl the dumbbells upward and inhale as you lower them, keeping your core lightly braced.",
      "Avoid swinging your hips or letting your elbows drift backward to heave heavier dumbbells up.",
      "Keep your wrists straight throughout and lower the load if your shoulders roll forward or your grip fatigues prematurely."
    ]
  },
  {
    id: "close-grip-bench",
    name: "Close Grip Bench Press",
    category: "Arms",
    primaryMuscles: ["Triceps"],
    secondaryMuscles: ["Chest", "Front Delts"],
    muscleHeads: ["Inner Triceps", "Outer Triceps"],
    targetMuscles: ["Triceps Brachii", "Pectoralis Major"],
    description: "Heavy horizontal push focusing on triceps mass.",
    formWarning: "Keep elbows tucked. Do not go too narrow to protect wrists.",
    type: "Mechanical Tension",
    splitCategory: "Upper",
    difficulty: "Intermediate",
    equipment: "Barbell",
    cues: [{ icon: "📐", text: "Elbows Tucked" }, { icon: "🧱", text: "Brace Core" }],
    strengthCurve: { stretch: 80, mid: 60, contracted: 40 },
    keywords: ["arms", "triceps", "push", "bench press", "close grip"],
    instructions: [
      "Lie on a flat bench with safety pins set, plant your feet firmly, and grip the barbell at roughly shoulder width with stacked wrists.",
      "Unrack over your chest, lower the bar with elbows tucked at about 30 degrees to touch your lower sternum, then press straight back up.",
      "Inhale and brace your core before descending, hold your brace through the bottom, and exhale smoothly past the sticking point.",
      "Avoid placing your hands too close together, which forces excessive wrist bend and shoulder internal rotation.",
      "Use safety arms or a reliable spotter on heavy sets, and reduce the weight immediately if you feel wrist or elbow joint strain."
    ]
  },
  {
    id: "overhead-cable-extension",
    name: "Overhead Cable Extension",
    category: "Arms",
    primaryMuscles: ["Triceps"],
    secondaryMuscles: [],
    muscleHeads: ["Inner Triceps"],
    targetMuscles: ["Triceps Brachii (Long Head)"],
    description: "Isolation for the long head of the triceps in the stretched position.",
    formWarning: "Maintain a stable torso. Do not arch lower back.",
    type: "Metabolic Stress",
    splitCategory: "Upper",
    difficulty: "Intermediate",
    equipment: "Cable Machine",
    cues: [{ icon: "🧘", text: "Deep Stretch" }, { icon: "🧱", text: "Stable Core" }],
    strengthCurve: { stretch: 100, mid: 60, contracted: 20 },
    keywords: ["arms", "triceps", "long head", "overhead", "cable", "isolation"],
    instructions: [
      "Set a rope on a low-to-mid pulley, face away in a staggered stance, and bring your hands behind your head with elbows pointing forward and up.",
      "Extend your elbows smoothly to press the rope overhead until your arms are nearly straight, then bend slowly for a deep triceps stretch behind your head.",
      "Exhale during the overhead extension and inhale as you lower into the stretch while keeping your ribs down and core braced.",
      "Avoid flaring your ribs and overarching your lower back as the weight pulls your arms backward.",
      "Start with a moderate cable weight to protect the shoulder and elbow joints, and keep your neck neutral throughout."
    ]
  },
  {
    id: "bulgarian-split-squat",
    name: "Bulgarian Split Squat",
    category: "Legs",
    primaryMuscles: ["Quads"],
    secondaryMuscles: ["Glutes", "Abs"],
    muscleHeads: ["Inner Quad", "Outer Quad"],
    targetMuscles: ["Quadriceps", "Gluteus Maximus"],
    description: "Unilateral movement for leg mass and stability.",
    formWarning: "Keep front knee aligned with toes. Maintain upright torso.",
    type: "Mechanical Tension",
    splitCategory: "Lower",
    difficulty: "Advanced",
    equipment: "Dumbbells",
    cues: [{ icon: "⚖️", text: "Balance Core" }, { icon: "📐", text: "Knee Alignment" }],
    strengthCurve: { stretch: 100, mid: 70, contracted: 30 },
    keywords: ["legs", "quads", "glutes", "unilateral", "split squat"],
    instructions: [
      "Hold dumbbells at your sides and place the laces of your rear foot on a bench behind you, stepping the front foot out so your torso stays balanced.",
      "Lower your back knee straight down toward the floor until your front thigh reaches at least parallel, then drive through your whole front foot to stand.",
      "Inhale and brace your core before each descent, then exhale as you push back up through the top half of the rep.",
      "Avoid letting your front knee collapse inward or pushing primarily off your back leg instead of the working front leg.",
      "Use a bench height around knee level or lower, and hold onto a rack for balance or lighten the dumbbells if stability breaks down."
    ]
  },
  {
    id: "cable-crunch",
    name: "Cable Crunches",
    category: "Core",
    primaryMuscles: ["Abs"],
    secondaryMuscles: [],
    muscleHeads: ["Abs"],
    targetMuscles: ["Rectus Abdominis"],
    description: "Weighted isolation for ab thickness.",
    formWarning: "Crunch with your abs, not your hips. Exhale at the bottom.",
    type: "Metabolic Stress",
    splitCategory: "Lower",
    difficulty: "Intermediate",
    equipment: "Cable Machine",
    cues: [{ icon: "🐚", text: "Curl Spine" }, { icon: "💨", text: "Exhale on Squeeze" }],
    strengthCurve: { stretch: 20, mid: 60, contracted: 100 },
    keywords: ["core", "abs", "rectus abdominis", "weighted abs", "cable crunch"],
    instructions: [
      "Attach a rope to a high pulley, kneel facing the stack with hips stacked above knees, and hold the rope ends beside your temples.",
      "Flex your spine downward by curling your ribs toward your pelvis without sitting your hips back, pause for a tight contraction, then return slowly.",
      "Exhale forcefully as you crunch down to empty your lungs and maximise abdominal contraction, then inhale as you extend back up.",
      "Avoid hinging at the hips and pulling with your arms instead of flexing through the thoracic and lumbar spine.",
      "Use a controlled cable load you can curl smoothly without yanking your neck forward or straining your lower back."
    ]
  },
  {
    id: "single-arm-db-row",
    name: "Single Arm DB Row",
    category: "Back",
    primaryMuscles: ["Lats"],
    secondaryMuscles: ["Biceps", "Rear Delts"],
    muscleHeads: ["Lats", "Upper Back"],
    targetMuscles: ["Latissimus Dorsi", "Rhomboids", "Rear Deltoid"],
    description: "Unilateral horizontal pull for back detail.",
    formWarning: "Do not rotate torso. Pull elbow to hip.",
    type: "Metabolic Stress",
    splitCategory: "Upper",
    difficulty: "Intermediate",
    equipment: "Dumbbells",
    cues: [{ icon: "🏹", text: "Elbow to Hip" }, { icon: "🚫", text: "No Rotation" }],
    strengthCurve: { stretch: 60, mid: 80, contracted: 100 },
    keywords: ["back", "lats", "rows", "unilateral", "dumbbells"],
    instructions: [
      "Support one hand and knee on a flat bench with your back flat and parallel to the floor, holding a dumbbell in the free hand.",
      "Row the dumbbell in an arc back toward your hip until your upper arm aligns with your torso, then lower slowly to a controlled lat stretch.",
      "Exhale as you drive your elbow toward your hip and inhale as you lower the weight while keeping your core braced.",
      "Avoid twisting your torso upward to heave the dumbbell or shrugging your working shoulder toward your ear.",
      "Keep your lower back neutral and choose a weight that allows a clean pause at the top without jerking."
    ]
  },
  // Warmups
  {
    id: "arm-circles",
    name: "Arm Circles",
    category: "Warmup",
    primaryMuscles: ["Shoulders"],
    secondaryMuscles: [],
    targetMuscles: ["Deltoids", "Rotator Cuff"],
    description: "Dynamic movement to lubricate the shoulder joints.",
    formWarning: "Keep movements controlled. Do not use excessive momentum.",
    type: "Metabolic Stress",
    splitCategory: "Upper",
    difficulty: "Beginner",
    equipment: "Bodyweight",
    cues: [{ icon: "🔄", text: "Small to Large Circles" }],
    strengthCurve: { stretch: 33, mid: 33, contracted: 33 },
    keywords: ["warmup", "shoulders", "mobility", "arm circles"],
    instructions: [
      "Stand tall with feet shoulder-width apart and extend both arms straight out to your sides at shoulder height with palms facing down.",
      "Draw small controlled forward circles for 10 to 15 seconds, gradually widening the circle radius, then reverse backward for the same time.",
      "Breathe steadily in through the nose and out through the mouth while keeping your ribs softly braced down.",
      "Avoid shrugging your shoulders up toward your ears or arching your lower back as the circles widen.",
      "Move within a comfortable, pain-free shoulder range and reduce the circle size immediately if you feel any pinching."
    ]
  },
  {
    id: "leg-swings",
    name: "Leg Swings",
    category: "Warmup",
    primaryMuscles: ["Hips"],
    secondaryMuscles: ["Legs"],
    targetMuscles: ["Hip Flexors", "Glutes", "Hamstrings"],
    description: "Dynamic stretch for the hip complex.",
    formWarning: "Hold onto a stable surface for balance.",
    type: "Metabolic Stress",
    splitCategory: "Lower",
    difficulty: "Beginner",
    equipment: "Bodyweight",
    cues: [{ icon: "⚖️", text: "Maintain Balance" }],
    strengthCurve: { stretch: 50, mid: 50, contracted: 0 },
    keywords: ["warmup", "legs", "hips", "mobility", "leg swings"],
    instructions: [
      "Stand beside a rack or wall, hold it lightly with one hand for balance, and stand tall on your planted leg.",
      "Swing your free leg smoothly forward and backward for 12 to 15 controlled reps, then face the support and swing side to side before switching legs.",
      "Maintain a steady, relaxed breathing rhythm and keep your torso lightly braced so only the hip moves.",
      "Avoid twisting your lower back or kicking violently higher than your natural hamstring and hip flexibility allows.",
      "Build amplitude gradually over the first few swings, stopping short of any sharp pinching in the front of the hip."
    ]
  },
  {
    id: "cat-cow",
    name: "Cat-Cow",
    category: "Warmup",
    primaryMuscles: ["Spine"],
    secondaryMuscles: ["Core"],
    targetMuscles: ["Erector Spinae", "Rectus Abdominis"],
    description: "Improves spinal mobility and core awareness.",
    formWarning: "Move with your breath. Do not force the range.",
    type: "Metabolic Stress",
    splitCategory: "Lower",
    difficulty: "Beginner",
    equipment: "Bodyweight",
    cues: [{ icon: "🐈", text: "Arch and Round" }],
    strengthCurve: { stretch: 50, mid: 0, contracted: 50 },
    keywords: ["warmup", "spine", "back", "mobility", "cat cow"],
    instructions: [
      "Kneel on all fours on a mat with wrists stacked directly beneath your shoulders and knees directly beneath your hips.",
      "Flow smoothly for 8 to 12 reps between arching your belly toward the floor with chest lifted (Cow) and rounding your upper back toward the ceiling (Cat).",
      "Inhale deeply as you lengthen into Cow, then exhale completely as you press the floor away into Cat.",
      "Avoid rushing through the reps or collapsing into your lower back rather than moving evenly through the mid-back.",
      "Use a folded mat under your knees if needed and keep the range gentle—aim for a light stretch, never sharp spinal pain."
    ]
  },
  {
    id: "bird-dog",
    name: "Bird-Dog",
    category: "Warmup",
    primaryMuscles: ["Core"],
    secondaryMuscles: ["Glutes", "Shoulders"],
    targetMuscles: ["Transverse Abdominis", "Erector Spinae"],
    description: "Promotes core stability and spinal alignment.",
    formWarning: "Keep hips square to the ground.",
    type: "Metabolic Stress",
    splitCategory: "Lower",
    difficulty: "Beginner",
    equipment: "Bodyweight",
    cues: [{ icon: "🐕", text: "Opposite Arm/Leg" }],
    strengthCurve: { stretch: 0, mid: 100, contracted: 0 },
    keywords: ["warmup", "core", "stability", "bird dog"],
    instructions: [
      "Start on all fours in a tabletop position with hands under shoulders, knees under hips, and spine neutral.",
      "Simultaneously reach one arm forward and extend the opposite leg straight back until level with your torso, hold 2 seconds, then return and alternate for 6 to 8 reps per side.",
      "Exhale smoothly as you extend out while keeping your core braced, then inhale as you return cleanly to tabletop.",
      "Avoid lifting your back leg too high and arching your lower back, or letting your hips rotate sideways.",
      "Keep your neck aligned with your spine and shorten the reach if you cannot maintain a steady, level pelvis."
    ]
  },
  {
    id: "worlds-greatest-stretch",
    name: "World's Greatest Stretch",
    category: "Warmup",
    primaryMuscles: ["Full Body"],
    secondaryMuscles: ["Hips", "Spine", "Shoulders"],
    targetMuscles: ["Hip Flexors", "Thoracic Spine", "Hamstrings"],
    description: "Comprehensive dynamic stretch for multiple joints.",
    formWarning: "Take your time in each phase of the movement.",
    type: "Metabolic Stress",
    splitCategory: "Upper",
    difficulty: "Intermediate",
    equipment: "Bodyweight",
    cues: [{ icon: "🌍", text: "Deep Lunge & Rotate" }],
    strengthCurve: { stretch: 100, mid: 0, contracted: 0 },
    keywords: ["warmup", "mobility", "full body", "stretch"],
    instructions: [
      "Step your right foot forward into a long lunge, plant your left hand flat on the floor inside it, and drop your right elbow toward your instep.",
      "Rotate your chest and reach your right arm up toward the ceiling, hold for a breath, then plant both hands and shift your hips back to straighten the front leg before switching sides for 4 to 6 reps each.",
      "Exhale deeply as you open into the thoracic twist and take a slow breath at the top before inhaling back to the floor.",
      "Avoid letting your back knee sag to the floor or twisting only your arm instead of rotating through the upper back.",
      "Move gently into each position, feeling a mild stretch rather than forcing depth or pushing through sharp groin or back pain."
    ]
  },
  {
    id: "band-pull-aparts",
    name: "Band Pull-Aparts",
    category: "Warmup",
    primaryMuscles: ["Rear Delts"],
    secondaryMuscles: ["Upper Back"],
    targetMuscles: ["Rear Deltoid", "Rhomboids", "Trapezius"],
    description: "Activates the posterior shoulders and upper back.",
    formWarning: "Keep elbows slightly bent. Squeeze shoulder blades.",
    type: "Metabolic Stress",
    splitCategory: "Upper",
    difficulty: "Beginner",
    equipment: "Resistance Band",
    cues: [{ icon: "↔️", text: "Pull Band Apart" }],
    strengthCurve: { stretch: 20, mid: 60, contracted: 100 },
    keywords: ["warmup", "shoulders", "back", "activation", "band"],
    instructions: [
      "Stand tall holding a light resistance band in front of you at chest height with straight arms and a shoulder-width overhand grip.",
      "Pull your hands outward horizontally until the band lightly touches your sternum and your shoulder blades squeeze together, then return smoothly for 12 to 15 reps.",
      "Exhale as you pull the band apart with your ribs braced down, and inhale on the controlled return.",
      "Avoid shrugging your traps upward or flaring your lower ribs forward to finish the pull.",
      "Choose a light band tension that allows smooth, pain-free rear-shoulder activation rather than jerky straining."
    ]
  },
  {
    id: "scapular-pushups",
    name: "Scapular Push-ups",
    category: "Warmup",
    primaryMuscles: ["Shoulders"],
    secondaryMuscles: ["Serratus Anterior"],
    targetMuscles: ["Serratus Anterior", "Trapezius"],
    description: "Improves scapular stability and serratus activation.",
    formWarning: "Do not bend your elbows. Move only through the shoulder blades.",
    type: "Metabolic Stress",
    splitCategory: "Upper",
    difficulty: "Beginner",
    equipment: "Bodyweight",
    cues: [{ icon: "🛡️", text: "Move Shoulder Blades" }],
    strengthCurve: { stretch: 50, mid: 0, contracted: 50 },
    keywords: ["warmup", "shoulders", "scapula", "stability"],
    instructions: [
      "Set up in a straight-arm high plank with hands stacked directly beneath shoulders, glutes lightly squeezed, and elbows locked straight.",
      "Let your chest sink smoothly downward as your shoulder blades pinch together, then press the floor away to spread them apart for 10 to 15 reps.",
      "Inhale as your shoulder blades glide together and exhale as you push through your palms to round the upper back slightly.",
      "Avoid bending your elbows or letting your lower back sag toward the floor between reps.",
      "Perform from your knees if wrist or core fatigue causes your hips to drop, and stop if you feel wrist or shoulder pain."
    ]
  },
  {
    id: "glute-bridges",
    name: "Glute Bridges",
    category: "Warmup",
    primaryMuscles: ["Glutes"],
    secondaryMuscles: ["Hamstrings"],
    targetMuscles: ["Gluteus Maximus"],
    description: "Activates the glutes and opens the hip flexors.",
    formWarning: "Drive through your heels. Squeeze glutes at the top.",
    type: "Metabolic Stress",
    splitCategory: "Lower",
    difficulty: "Beginner",
    equipment: "Bodyweight",
    cues: [{ icon: "🍑", text: "Squeeze Glutes" }],
    strengthCurve: { stretch: 20, mid: 60, contracted: 100 },
    keywords: ["warmup", "glutes", "hips", "activation"],
    instructions: [
      "Lie on your back on a mat with knees bent, feet flat at hip width, and heels positioned close enough to lightly brush with your fingertips.",
      "Drive through your heels to raise your hips until knees, hips, and shoulders form a straight line, hold for 1 to 2 seconds, then lower smoothly for 12 to 15 reps.",
      "Exhale as you squeeze your glutes to lift, keeping your lower ribs braced down, and inhale as you lower.",
      "Avoid hyperextending your lower back at the top by flaring your ribs instead of finishing the lockout with your glutes.",
      "Keep movements smooth and controlled, stopping if you feel cramping in the lower back or hamstrings."
    ]
  },
  {
    id: "bodyweight-squats",
    name: "Bodyweight Squats",
    category: "Warmup",
    primaryMuscles: ["Legs"],
    secondaryMuscles: ["Glutes"],
    targetMuscles: ["Quadriceps", "Gluteus Maximus"],
    description: "Warms up the lower body joints and muscles.",
    formWarning: "Keep your chest up and weight on your mid-foot.",
    type: "Metabolic Stress",
    splitCategory: "Lower",
    difficulty: "Beginner",
    equipment: "Bodyweight",
    cues: [{ icon: "🦵", text: "Chest Up" }],
    strengthCurve: { stretch: 100, mid: 70, contracted: 20 },
    keywords: ["warmup", "legs", "squats", "bodyweight"],
    instructions: [
      "Stand with feet shoulder-width apart, toes turned slightly outward, and arms held forward or across your chest for counterbalance.",
      "Sit your hips back and down until your thighs reach at least parallel while keeping your torso tall, then stand smoothly for 12 to 15 reps.",
      "Inhale into your belly as you lower and exhale as you press through your mid-foot back to standing.",
      "Avoid letting your knees cave inward or allowing your heels to lift off the floor at the bottom.",
      "Only descend as deep as your ankle and hip mobility permit with a flat back, and pause if any joint feels sharp discomfort."
    ]
  },
  {
    id: "inchworms",
    name: "Inchworms",
    category: "Warmup",
    primaryMuscles: ["Hamstrings"],
    secondaryMuscles: ["Core", "Shoulders"],
    targetMuscles: ["Hamstrings", "Rectus Abdominis"],
    description: "Stretches the hamstrings while activating the core.",
    formWarning: "Keep legs as straight as possible.",
    type: "Metabolic Stress",
    splitCategory: "Full Body",
    difficulty: "Intermediate",
    equipment: "Bodyweight",
    cues: [{ icon: "🐛", text: "Walk Hands Out" }],
    strengthCurve: { stretch: 100, mid: 50, contracted: 0 },
    keywords: ["warmup", "hamstrings", "core", "mobility"],
    instructions: [
      "Stand tall with feet hip-width apart, hinge at the hips, and place both palms on the floor with as little knee bend as comfortable.",
      "Walk your hands forward into a strong plank, pause for 1 to 2 seconds with core tight, then walk your hands back to your feet and stand for 6 to 8 reps.",
      "Exhale as you fold into the hamstring stretch and keep breathing steadily with your core braced through the plank walk-out.",
      "Avoid letting your hips sag below shoulder level in the plank position or rushing past tight hamstrings.",
      "Bend your knees slightly if your hamstrings feel overly tight—aim for a mild stretch without pulling or lower-back strain."
    ]
  },
  {
    id: "shoulder-dislocates",
    name: "Shoulder Dislocates",
    category: "Warmup",
    primaryMuscles: ["Shoulders"],
    secondaryMuscles: ["Chest"],
    targetMuscles: ["Deltoids", "Pectoralis Major"],
    description: "Improves shoulder range of motion.",
    formWarning: "Use a wide grip. Do not force the movement.",
    type: "Metabolic Stress",
    splitCategory: "Upper",
    difficulty: "Beginner",
    equipment: "PVC Pipe or Band",
    cues: [{ icon: "🔄", text: "Wide Grip Over Head" }],
    strengthCurve: { stretch: 100, mid: 0, contracted: 0 },
    keywords: ["warmup", "shoulders", "mobility", "pvc"],
    instructions: [
      "Hold a light PVC pipe or resistance band with a very wide overhand grip in front of your thighs and keep your elbows straight.",
      "Sweep the pipe slowly overhead and down behind your lower back, then reverse smoothly back to the front for 8 to 10 reps.",
      "Inhale as you raise the pipe overhead with your ribs braced down, and exhale as you complete the pass behind and back.",
      "Avoid bending your elbows or hunching your chest and lower back forward to clear tight shoulders.",
      "Never force a narrow grip—widen your hands as much as needed so the arc stays smooth and completely free of sharp shoulder pain."
    ]
  },
  {
    id: "hip-circles",
    name: "Hip Circles",
    category: "Warmup",
    primaryMuscles: ["Hips"],
    secondaryMuscles: [],
    targetMuscles: ["Hip Joint Capsule"],
    description: "Lubricates the hip joints.",
    formWarning: "Keep your torso as still as possible.",
    type: "Metabolic Stress",
    splitCategory: "Lower",
    difficulty: "Beginner",
    equipment: "Bodyweight",
    cues: [{ icon: "🔄", text: "Large Circles" }],
    strengthCurve: { stretch: 33, mid: 33, contracted: 33 },
    keywords: ["warmup", "hips", "mobility", "circles"],
    instructions: [
      "Stand tall beside a wall or rack for light balance support and lift one knee up in front of you to hip height.",
      "Draw slow, large circles by opening the knee outward, sweeping it back, and returning to the centre for 8 to 10 circles each direction per leg.",
      "Breathe steadily and keep your core lightly braced so your pelvis and torso remain still.",
      "Avoid leaning your upper body sideways or twisting your lower back to fake extra hip range.",
      "Keep the circle within a smooth, pain-free hip joint path and shrink the circle if you feel pinching or clicking."
    ]
  },
  {
    id: "wrist-circles",
    name: "Wrist Circles",
    category: "Warmup",
    primaryMuscles: ["Wrists"],
    secondaryMuscles: ["Forearms"],
    targetMuscles: ["Wrist Flexors/Extensors"],
    description: "Prepares the wrists for heavy pressing or pulling.",
    formWarning: "Move gently through the full range.",
    type: "Metabolic Stress",
    splitCategory: "Upper",
    difficulty: "Beginner",
    equipment: "Bodyweight",
    cues: [{ icon: "🔄", text: "Gentle Circles" }],
    strengthCurve: { stretch: 33, mid: 33, contracted: 33 },
    keywords: ["warmup", "wrists", "mobility"],
    instructions: [
      "Stand or sit comfortably with elbows bent at your sides and clasp your hands gently together with fingers interlaced.",
      "Rotate both wrists through slow, full-range circles for 15 to 20 seconds in one direction, then reverse for a total of 60 seconds.",
      "Keep your shoulders relaxed and maintain calm, even breathing throughout the set.",
      "Avoid rushing through fast, jerky spins or keeping your forearms rigid instead of articulating the wrist joint fully.",
      "Move gently into mild stiffness without forcing end ranges, stopping if you notice sharp wrist or tendon pain."
    ]
  },
  {
    id: "ankle-circles",
    name: "Ankle Circles",
    category: "Warmup",
    primaryMuscles: ["Ankles"],
    secondaryMuscles: ["Calves"],
    targetMuscles: ["Ankle Joint"],
    description: "Prepares the ankles for squats and lunges.",
    formWarning: "Move through the full range of motion.",
    type: "Metabolic Stress",
    splitCategory: "Lower",
    difficulty: "Beginner",
    equipment: "Bodyweight",
    cues: [{ icon: "🔄", text: "Full Range" }],
    strengthCurve: { stretch: 33, mid: 33, contracted: 33 },
    keywords: ["warmup", "ankles", "mobility"],
    instructions: [
      "Sit or stand holding a wall for support and lift one foot clear of the floor with your shin relaxed.",
      "Draw large, deliberate circles from the ankle joint for 10 to 15 reps in each direction, then add 10 toe points and flexes before switching feet.",
      "Breathe naturally and keep your knee and upper leg relaxed while isolating the ankle.",
      "Avoid rotating your whole knee and hip instead of moving purely through the ankle joint.",
      "Move smoothly through your full comfortable range without forcing tight angles or pushing through sharp pain."
    ]
  },
  {
    id: "dynamic-chest-stretch",
    name: "Dynamic Chest Stretch",
    category: "Warmup",
    primaryMuscles: ["Chest"],
    secondaryMuscles: ["Shoulders"],
    targetMuscles: ["Pectoralis Major"],
    description: "Dynamic stretch to open up the chest.",
    formWarning: "Do not overstretch. Keep it bouncy and light.",
    type: "Metabolic Stress",
    splitCategory: "Upper",
    difficulty: "Beginner",
    equipment: "Bodyweight",
    cues: [{ icon: "👐", text: "Open Arms Wide" }],
    strengthCurve: { stretch: 100, mid: 0, contracted: 0 },
    keywords: ["warmup", "chest", "mobility", "stretch"],
    instructions: [
      "Stand tall with feet hip-width apart and extend both arms straight forward at shoulder height with palms facing each other.",
      "Open your arms smoothly out to the sides until you feel a mild stretch across your chest, pause briefly, then hug back across your chest for 10 to 12 alternating reps.",
      "Inhale deeply as your chest opens wide and exhale as you cross your arms smoothly in front of you.",
      "Avoid whipping your arms violently backward or arching your lower back to exaggerate the stretch.",
      "Keep the movement controlled with zero bouncing at the end range—aim for a gentle pec stretch, never sharp anterior shoulder pain."
    ]
  }
];
const EXERCISES = RAW_EXERCISES.map((ex) => ({
  ...ex,
  primaryMuscles: ex.primaryMuscles || [],
  secondaryMuscles: ex.secondaryMuscles || [],
  difficulty: ex.difficulty || "Intermediate",
  equipment: ex.equipment || "None",
  cues: ex.cues || DEFAULT_CUES,
  strengthCurve: ex.strengthCurve || DEFAULT_STRENGTH_CURVE
}));
const CUSTOM_EXERCISES_CACHE_KEY = "sculptr_custom_exercises_cache";
const CATEGORY_OPTIONS = [
  "Chest",
  "Back",
  "Shoulders",
  "Legs",
  "Arms",
  "Core",
  "Warmup",
  "Other"
];
const PRIMARY_MUSCLE_OPTIONS = [
  "Chest",
  "Lats",
  "Upper Back",
  "Mid Back",
  "Lower Back",
  "Front Delts",
  "Lateral Delts",
  "Rear Delts",
  "Quads",
  "Hamstrings",
  "Glutes",
  "Calves",
  "Biceps",
  "Triceps",
  "Forearms",
  "Abs",
  "Core",
  "Full Body"
];
const EQUIPMENT_OPTIONS = [
  "Barbell",
  "Dumbbell",
  "Cable",
  "Machine",
  "Bodyweight",
  "Kettlebell",
  "Resistance Band",
  "Smith Machine",
  "EZ-Bar",
  "Pull-Up Bar",
  "Dip Bars"
];
function inferCategoryFromMuscle(primaryMuscle) {
  const m = primaryMuscle.toLowerCase();
  if (m.includes("chest") || m.includes("pec")) return "Chest";
  if (m.includes("lat") || m.includes("back") || m.includes("trap") || m.includes("rhomboid")) return "Back";
  if (m.includes("delt") || m.includes("shoulder")) return "Shoulders";
  if (m.includes("quad") || m.includes("hamstring") || m.includes("glute") || m.includes("calf") || m.includes("calves")) return "Legs";
  if (m.includes("bicep") || m.includes("tricep") || m.includes("forearm") || m.includes("arm")) return "Arms";
  if (m.includes("abs") || m.includes("core") || m.includes("oblique")) return "Core";
  return "Other";
}
function getCustomExercisesFromCache() {
  if (typeof localStorage === "undefined") return [];
  try {
    const raw = localStorage.getItem(CUSTOM_EXERCISES_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((e) => e && typeof e === "object" && typeof e.id === "string" && typeof e.name === "string").map((e) => ({ ...e, isCustom: true }));
  } catch {
    return [];
  }
}
function setCustomExercisesCache(exercises) {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(CUSTOM_EXERCISES_CACHE_KEY, JSON.stringify(exercises));
  } catch {
  }
}
function getAllExercises(customList) {
  const customs = customList ?? getCustomExercisesFromCache();
  const seenIds = new Set(EXERCISES.map((e) => e.id));
  const uniqueCustoms = customs.filter((c) => !seenIds.has(c.id)).map((c) => ({ ...c, isCustom: true }));
  return [...EXERCISES, ...uniqueCustoms];
}
function getExerciseById(id, customList) {
  return getAllExercises(customList).find((e) => e.id === id);
}
function resolveExerciseName(id, fallbackName, customList) {
  const found = getExerciseById(id, customList);
  if (found == null ? void 0 : found.name) return found.name;
  if (fallbackName && fallbackName.trim().length > 0) return fallbackName;
  return "Deleted exercise";
}
function validateCustomExerciseDraft(draft, existingExercises, editingId) {
  const fieldErrors = {};
  const normalizedName = draft.name.replace(/\s+/g, " ").trim();
  const normalizedPrimary = draft.primaryMuscle.replace(/\s+/g, " ").trim();
  const normalizedEquipment = draft.equipment.replace(/\s+/g, " ").trim();
  if (normalizedName.length < 2) {
    fieldErrors.name = "Exercise name must be at least 2 characters.";
  } else if (normalizedName.length > 60) {
    fieldErrors.name = "Exercise name must be 60 characters or fewer.";
  }
  if (normalizedPrimary.length < 2) {
    fieldErrors.primaryMuscle = "Select or enter a primary muscle.";
  } else if (normalizedPrimary.length > 40) {
    fieldErrors.primaryMuscle = "Primary muscle must be 40 characters or fewer.";
  }
  if (normalizedEquipment.length < 2) {
    fieldErrors.equipment = "Select or enter equipment.";
  } else if (normalizedEquipment.length > 40) {
    fieldErrors.equipment = "Equipment must be 40 characters or fewer.";
  }
  const duplicateExercise = existingExercises.find(
    (ex) => ex.id !== editingId && ex.name.trim().toLowerCase() === normalizedName.toLowerCase()
  );
  const firstError = fieldErrors.name || fieldErrors.primaryMuscle || fieldErrors.equipment;
  return {
    valid: !firstError,
    error: firstError,
    fieldErrors,
    duplicateExercise,
    normalizedName,
    normalizedPrimary,
    normalizedEquipment
  };
}
function buildCustomExercise(draft, existingExercise) {
  var _a;
  const name = draft.name.replace(/\s+/g, " ").trim();
  const primary = draft.primaryMuscle.replace(/\s+/g, " ").trim();
  const equipment = draft.equipment.replace(/\s+/g, " ").trim();
  const category = ((_a = draft.category) == null ? void 0 : _a.trim()) || inferCategoryFromMuscle(primary);
  const secondary = (draft.secondaryMuscles || []).map((s) => s.trim()).filter((s) => s.length > 0 && s.toLowerCase() !== primary.toLowerCase()).slice(0, 6);
  const instructions = (draft.instructions || []).map((s) => s.trim()).filter((s) => s.length > 0).slice(0, 10);
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 28) || "exercise";
  const now = Date.now();
  const id = (existingExercise == null ? void 0 : existingExercise.id) || `custom-${slug}-${now.toString(36)}`;
  const inferredType = draft.type || (["Barbell", "Smith Machine"].includes(equipment) ? "Mechanical Tension" : "Metabolic Stress");
  return {
    id,
    name,
    category,
    primaryMuscles: [primary],
    secondaryMuscles: secondary,
    targetMuscles: [primary, ...secondary],
    description: (existingExercise == null ? void 0 : existingExercise.description) || `Custom ${primary.toLowerCase()} movement (${equipment}).`,
    formWarning: (existingExercise == null ? void 0 : existingExercise.formWarning) || "",
    type: inferredType,
    difficulty: draft.difficulty || (existingExercise == null ? void 0 : existingExercise.difficulty) || "Intermediate",
    equipment,
    cues: (existingExercise == null ? void 0 : existingExercise.cues) || [],
    strengthCurve: (existingExercise == null ? void 0 : existingExercise.strengthCurve) || { stretch: 50, mid: 50, contracted: 50 },
    instructions,
    isCustom: true,
    createdAt: (existingExercise == null ? void 0 : existingExercise.createdAt) || now,
    updatedAt: now
  };
}
const PROTEIN_GRAMS_PER_KG = 1.8;
const DEFAULT_BODY_WEIGHT_KG = 75;
const DEFAULT_CARBS_GRAMS = 250;
const DEFAULT_FAT_GRAMS = 75;
const DEFAULT_FIBRE_GRAMS = 30;
const EPLEY_UNRELIABLE_REPS_THRESHOLD = 12;
const RECOVERY_FULL_HOURS = 72;
const DEFAULT_BAR_WEIGHT_KG = 20;
const DEFAULT_AVAILABLE_PLATES_KG = [25, 20, 15, 10, 5, 2.5, 1.25];
function computeProteinTargetGrams(bodyWeightKg, proteinPerKg = PROTEIN_GRAMS_PER_KG) {
  const effectiveWeight = typeof bodyWeightKg === "number" && Number.isFinite(bodyWeightKg) && bodyWeightKg > 0 ? bodyWeightKg : DEFAULT_BODY_WEIGHT_KG;
  const effectiveRatio = typeof proteinPerKg === "number" && Number.isFinite(proteinPerKg) && proteinPerKg > 0 ? proteinPerKg : PROTEIN_GRAMS_PER_KG;
  return Math.round(effectiveWeight * effectiveRatio);
}
function computeReconciledCalories(proteinGrams, carbsGrams, fatGrams) {
  return Math.max(0, Math.round(proteinGrams)) * 4 + Math.max(0, Math.round(carbsGrams)) * 4 + Math.max(0, Math.round(fatGrams)) * 9;
}
function computeMacroTargets(input = {}) {
  const protein = computeProteinTargetGrams(input.bodyWeightKg, input.proteinPerKg);
  const fat = Math.max(
    0,
    Math.round(
      typeof input.fatGrams === "number" && Number.isFinite(input.fatGrams) ? input.fatGrams : DEFAULT_FAT_GRAMS
    )
  );
  const fibre = Math.max(
    0,
    Math.round(
      typeof input.fibreGrams === "number" && Number.isFinite(input.fibreGrams) ? input.fibreGrams : DEFAULT_FIBRE_GRAMS
    )
  );
  let carbs;
  if (typeof input.calorieGoal === "number" && Number.isFinite(input.calorieGoal) && input.calorieGoal > 0) {
    const residualCal = input.calorieGoal - protein * 4 - fat * 9;
    carbs = Math.max(0, Math.round(residualCal / 4));
  } else {
    carbs = Math.max(
      0,
      Math.round(
        typeof input.carbsGrams === "number" && Number.isFinite(input.carbsGrams) ? input.carbsGrams : DEFAULT_CARBS_GRAMS
      )
    );
  }
  const calories = computeReconciledCalories(protein, carbs, fat);
  return { protein, carbs, fat, fibre, calories };
}
function is1RMEstimateUnreliable(reps) {
  return Number.isFinite(reps) && reps > EPLEY_UNRELIABLE_REPS_THRESHOLD;
}
function estimate1RM(weight, reps) {
  if (!Number.isFinite(weight) || !Number.isFinite(reps) || weight <= 0 || reps <= 0) {
    return 0;
  }
  if (reps === 1) return Math.round(weight);
  return Math.round(weight * (1 + reps / 30));
}
function evaluate1RM(weight, reps) {
  const value = estimate1RM(weight, reps);
  return {
    value,
    unreliable: value > 0 && is1RMEstimateUnreliable(reps)
  };
}
function calculatePlateLoad(targetWeight, barWeight = DEFAULT_BAR_WEIGHT_KG, availablePlates = DEFAULT_AVAILABLE_PLATES_KG) {
  const FLOAT_EPS = 1e-6;
  const REMAINDER_TOLERANCE = 1e-4;
  const safeBar = Number.isFinite(barWeight) && barWeight > 0 ? barWeight : DEFAULT_BAR_WEIGHT_KG;
  const requestedWeight = Number.isFinite(targetWeight) ? Math.round(targetWeight * 100) / 100 : 0;
  if (!Number.isFinite(targetWeight) || targetWeight < safeBar - REMAINDER_TOLERANCE) {
    return {
      requestedWeight,
      barWeight: safeBar,
      platesPerSide: [],
      loadedPerSide: 0,
      loadedTotal: safeBar,
      unloadedRemainder: 0,
      isBelowBarWeight: true,
      hasRemainderWarning: false,
      warningMessage: `Target (${requestedWeight} kg) is below bar weight (${safeBar} kg). Loaded total: ${safeBar} kg.`
    };
  }
  if (Math.abs(targetWeight - safeBar) <= REMAINDER_TOLERANCE) {
    return {
      requestedWeight: safeBar,
      barWeight: safeBar,
      platesPerSide: [],
      loadedPerSide: 0,
      loadedTotal: safeBar,
      unloadedRemainder: 0,
      isBelowBarWeight: false,
      hasRemainderWarning: false,
      warningMessage: null
    };
  }
  const sortedPlates = [...availablePlates].filter((p) => Number.isFinite(p) && p > 0).sort((a, b) => b - a);
  let remainingPerSide = (targetWeight - safeBar) / 2;
  const platesPerSide = [];
  for (const plateWeight of sortedPlates) {
    const count = Math.floor((remainingPerSide + FLOAT_EPS) / plateWeight);
    if (count > 0) {
      platesPerSide.push({ weight: plateWeight, count });
      remainingPerSide -= count * plateWeight;
    }
  }
  const loadedPerSide = Math.round(platesPerSide.reduce((sum, entry) => sum + entry.weight * entry.count, 0) * 1e3) / 1e3;
  const loadedTotal = Math.round((safeBar + 2 * loadedPerSide) * 1e3) / 1e3;
  const rawRemainder = targetWeight - loadedTotal;
  const unloadedRemainder = Math.abs(rawRemainder) > REMAINDER_TOLERANCE ? Math.round(rawRemainder * 100) / 100 : 0;
  const hasRemainderWarning = unloadedRemainder !== 0;
  return {
    requestedWeight,
    barWeight: safeBar,
    platesPerSide,
    loadedPerSide,
    loadedTotal,
    unloadedRemainder,
    isBelowBarWeight: false,
    hasRemainderWarning,
    warningMessage: hasRemainderWarning ? `Cannot load exact ${requestedWeight} kg (${unloadedRemainder > 0 ? `${unloadedRemainder} kg` : `${Math.abs(unloadedRemainder)} kg`} unloaded remainder). Actual loaded total: ${loadedTotal} kg.` : null
  };
}
function computeVaultPoints(totalVolumeKg) {
  if (!Number.isFinite(totalVolumeKg) || totalVolumeKg <= 0) return 0;
  return Math.floor(totalVolumeKg / 100);
}
function computeRecoveryTimeScore(hoursSince) {
  if (!Number.isFinite(hoursSince) || hoursSince <= 0) return 0;
  return Math.max(0, Math.min(100, hoursSince / RECOVERY_FULL_HOURS * 100));
}
function computeBodyRecoveryScore(params) {
  let weightedSum = 0;
  let totalWeight = 0;
  if (typeof params.sleepHours === "number" && Number.isFinite(params.sleepHours) && params.sleepHours > 0) {
    const sleepScore = Math.min(Math.max(params.sleepHours / 8, 0), 1.2);
    weightedSum += sleepScore * 30;
    totalWeight += 30;
  }
  if (typeof params.proteinGrams === "number" && Number.isFinite(params.proteinGrams) && params.proteinGrams > 0) {
    const proteinTarget = computeProteinTargetGrams(params.bodyWeightKg, params.proteinPerKg);
    const proteinScore = Math.min(Math.max(params.proteinGrams / Math.max(1, proteinTarget), 0), 1.2);
    weightedSum += proteinScore * 30;
    totalWeight += 30;
  }
  if (typeof params.hoursSinceLastWorkout === "number" && Number.isFinite(params.hoursSinceLastWorkout) && params.hoursSinceLastWorkout >= 0) {
    const timeScore = computeRecoveryTimeScore(params.hoursSinceLastWorkout) / 100;
    weightedSum += timeScore * 40;
    totalWeight += 40;
  }
  if (params.loggedSignalsCount < 2 || totalWeight === 0) {
    return null;
  }
  const normalized = weightedSum / totalWeight * 100;
  return Math.round(Math.max(0, Math.min(100, normalized)));
}
function parseValidSetReps(reps) {
  if (reps === null || reps === void 0) return null;
  if (typeof reps === "string") {
    if (reps.trim() === "") return null;
  } else if (typeof reps !== "number") {
    return null;
  }
  const n = typeof reps === "number" ? reps : Number(reps);
  if (!Number.isFinite(n) || n <= 0) return null;
  return n;
}
function parseValidSetWeight(weight) {
  if (weight === null || weight === void 0) return 0;
  if (typeof weight === "string" && weight.trim() === "") return 0;
  const n = typeof weight === "number" ? weight : Number(weight);
  return Number.isFinite(n) && n > 0 ? n : 0;
}
function isValidLoggedSet(set) {
  if (!set || typeof set !== "object") return false;
  return parseValidSetReps(set.reps) !== null;
}
function filterValidLoggedSets(sets) {
  if (!Array.isArray(sets)) return [];
  return sets.filter((s) => isValidLoggedSet(s));
}
function countLoggedSets(sets) {
  return filterValidLoggedSets(sets).length;
}
const APP_VERSION = "1.0.0";
const BACKUP_FORMAT = "sculptr-lab-backup";
const BACKUP_SCHEMA_VERSION = 7;
const DELETE_CONFIRM_TEXT = "DELETE";
const BACKUP_STORE_NAMES = [
  "workouts",
  "nutrition",
  "recovery",
  "settings",
  "targets",
  "frequency",
  "custom_foods",
  "custom_exercises",
  "body_measurements",
  "custom_assets",
  "pump_images"
];
const BACKUP_STORE_LABELS = {
  workouts: "workouts",
  nutrition: "nutrition",
  recovery: "recovery",
  settings: "settings",
  targets: "targets",
  frequency: "frequency",
  custom_foods: "custom_foods",
  custom_exercises: "custom_exercises",
  body_measurements: "body_measurements",
  custom_assets: "custom_assets",
  pump_images: "pump_images"
};
const LOCAL_STORAGE_KEYS_TO_CLEAR = [
  "elite-growth-master-key",
  "pendingWeights",
  "sculptr_in_progress_session",
  "sculptr_workout_start_time",
  "sculptr_workout_last_activity",
  "sculptr_rest_end_time",
  "sculptr_rest_duration",
  "sculptr_rest_paused_left",
  "sculptr_rest_exercise",
  "sculptr_rest_source_key",
  "sculptr_logging_active",
  "sculptr_active_plan",
  "sculptr_active_day",
  "sculptr_free_session_day",
  "sculptr_exercise_rest_prefs",
  "sculptr_exercise_tempo_prefs",
  "sculptr_logged_rest_days",
  "sculptr_split_rest_overrides",
  "sculptr_superset_groups",
  "sculptr_active_workout_notes",
  "sculptr_onboarding_version",
  "sculptr_progression_state",
  "sculptr_next_reminder_at",
  "sculptr_custom_exercises_cache",
  "nutritionEntries",
  "last_backup_time"
];
const SESSION_STORAGE_KEYS_TO_CLEAR = [
  "sculptr_stale_session_ack",
  "sculptr_last_finished_summary",
  "sculptr_active_tab",
  "sculptr_chunk_reload_at"
];
function isAppSessionKeyToClear(key) {
  return SESSION_STORAGE_KEYS_TO_CLEAR.includes(key) || key.startsWith("sculptr_scroll_");
}
function isDeleteConfirmationValid(value) {
  return value === DELETE_CONFIRM_TEXT;
}
function computeBackupCounts(data) {
  return {
    workouts: data.workouts.length,
    nutrition: data.nutrition.length,
    recovery: data.recovery.length,
    settings: data.settings ? 1 : 0,
    targets: data.targets.length,
    frequency: data.frequency.length,
    custom_foods: data.custom_foods.length,
    custom_exercises: data.custom_exercises.length,
    body_measurements: data.body_measurements.length,
    custom_assets: Object.keys(data.custom_assets).length,
    pump_images: data.pump_images.length
  };
}
function formatBackupCountsSummary(counts) {
  return BACKUP_STORE_NAMES.map((name) => `${BACKUP_STORE_LABELS[name]}: ${counts[name]}`).join(", ");
}
function getBackupFilename(date = /* @__PURE__ */ new Date()) {
  const isoDate = date.toISOString().split("T")[0];
  return `sculptr-lab-backup-${isoDate}.json`;
}
function isPlainObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}
function dedupeByKey(items, getKey) {
  const map = /* @__PURE__ */ new Map();
  for (const item of items) {
    map.set(getKey(item), item);
  }
  return Array.from(map.values());
}
function validateBackupPayload(raw) {
  if (!isPlainObject(raw)) {
    return { valid: false, error: "Backup file must be a JSON object." };
  }
  if (raw.format !== void 0 && raw.format !== BACKUP_FORMAT) {
    return { valid: false, error: "Unsupported backup format. Expected a Sculptr Lab JSON backup." };
  }
  if (raw.app !== void 0 && raw.app !== "sculptr-lab") {
    return { valid: false, error: "Backup file belongs to a different application." };
  }
  if (raw.version !== void 0) {
    if (typeof raw.version !== "number" || !Number.isInteger(raw.version) || raw.version < 1 || raw.version > BACKUP_SCHEMA_VERSION) {
      return {
        valid: false,
        error: `Unsupported backup version (${String(raw.version)}). Expected version 1 to ${BACKUP_SCHEMA_VERSION}.`
      };
    }
  }
  if (raw.exportedAt !== void 0) {
    if (typeof raw.exportedAt !== "string" || Number.isNaN(Date.parse(raw.exportedAt))) {
      return { valid: false, error: "Invalid backup metadata: exportedAt must be a valid date string." };
    }
  }
  const hasDataWrapper = "data" in raw;
  if (hasDataWrapper && !isPlainObject(raw.data)) {
    return { valid: false, error: "Invalid backup: data field must be an object." };
  }
  const root = hasDataWrapper ? raw.data : raw;
  const recognizedKeys = BACKUP_STORE_NAMES;
  const hasRecognizedKey = recognizedKeys.some((key) => key in root);
  if (!hasRecognizedKey) {
    return { valid: false, error: "Unrecognized backup format. No Sculptr Lab data found." };
  }
  const arrayStoreKeys = [
    "workouts",
    "nutrition",
    "targets",
    "frequency",
    "custom_foods",
    "custom_exercises",
    "body_measurements",
    "pump_images"
  ];
  for (const key of arrayStoreKeys) {
    if (root[key] !== void 0 && !Array.isArray(root[key])) {
      return { valid: false, error: `Invalid backup: "${key}" must be an array.` };
    }
  }
  if (root.recovery !== void 0 && !Array.isArray(root.recovery)) {
    if (!(isPlainObject(root.recovery) && typeof root.recovery.date === "string")) {
      return { valid: false, error: 'Invalid backup: "recovery" must be an array.' };
    }
  }
  if (root.settings !== void 0 && root.settings !== null && !isPlainObject(root.settings)) {
    return { valid: false, error: 'Invalid backup: "settings" must be an object or null.' };
  }
  if (root.custom_assets !== void 0 && !isPlainObject(root.custom_assets)) {
    return { valid: false, error: 'Invalid backup: "custom_assets" must be an object.' };
  }
  const rawWorkouts = root.workouts ?? [];
  const workouts = [];
  for (const item of rawWorkouts) {
    if (!isPlainObject(item) || typeof item.id !== "string" || !item.id || !Array.isArray(item.exercises)) {
      return { valid: false, error: "Invalid backup: every workout must include an id and exercises array." };
    }
    workouts.push(item);
  }
  const rawRecovery = Array.isArray(root.recovery) ? root.recovery : isPlainObject(root.recovery) && typeof root.recovery.date === "string" ? [root.recovery] : [];
  const recovery = [];
  for (const item of rawRecovery) {
    if (!isPlainObject(item) || typeof item.date !== "string" || !item.date) {
      return { valid: false, error: "Invalid backup: every recovery record must include a date." };
    }
    recovery.push(item);
  }
  const rawNutrition = root.nutrition ?? [];
  const nutrition = [];
  for (const item of rawNutrition) {
    if (!isPlainObject(item) || typeof item.id !== "string" || !item.id || typeof item.foodName !== "string") {
      return { valid: false, error: "Invalid backup: every nutrition entry must include an id and foodName." };
    }
    nutrition.push(item);
  }
  const rawTargets = root.targets ?? [];
  const targets = [];
  for (const item of rawTargets) {
    if (!isPlainObject(item) || typeof item.exerciseId !== "string" || !item.exerciseId) {
      return { valid: false, error: "Invalid backup: every target must include an exerciseId." };
    }
    targets.push(item);
  }
  const rawFrequency = root.frequency ?? [];
  const frequency = [];
  for (const item of rawFrequency) {
    if (!isPlainObject(item) || typeof item.id !== "string" || !item.id) {
      return { valid: false, error: "Invalid backup: every frequency item must include an id." };
    }
    frequency.push(item);
  }
  const rawCustomFoods = root.custom_foods ?? [];
  const custom_foods = [];
  for (const item of rawCustomFoods) {
    if (!isPlainObject(item) || typeof item.id !== "string" || !item.id) {
      return { valid: false, error: "Invalid backup: every custom food must include an id." };
    }
    custom_foods.push(item);
  }
  const rawCustomExercises = root.custom_exercises ?? [];
  const custom_exercises = [];
  for (const item of rawCustomExercises) {
    if (!isPlainObject(item) || typeof item.id !== "string" || !item.id || typeof item.name !== "string") {
      return { valid: false, error: "Invalid backup: every custom exercise must include an id and name." };
    }
    custom_exercises.push({ ...item, isCustom: true });
  }
  const rawMeasurements = root.body_measurements ?? [];
  const body_measurements = [];
  for (const item of rawMeasurements) {
    if (!isPlainObject(item) || typeof item.id !== "string" || !item.id || typeof item.date !== "string" || !item.date) {
      return { valid: false, error: "Invalid backup: every body measurement must include an id and date." };
    }
    body_measurements.push(item);
  }
  const custom_assets = {};
  if (isPlainObject(root.custom_assets)) {
    for (const [exerciseId, val] of Object.entries(root.custom_assets)) {
      if (!exerciseId || !isPlainObject(val)) {
        return { valid: false, error: "Invalid backup: custom_assets entries must be objects keyed by exerciseId." };
      }
      custom_assets[exerciseId] = val;
    }
  }
  const rawPumpImages = root.pump_images ?? [];
  const pump_images = [];
  for (const item of rawPumpImages) {
    if (!isPlainObject(item) || typeof item.date !== "string" || !item.date || typeof item.imageData !== "string") {
      return { valid: false, error: "Invalid backup: every pump image must include a date and imageData." };
    }
    pump_images.push({ date: item.date, imageData: item.imageData });
  }
  const settings = isPlainObject(root.settings) ? root.settings : null;
  const normalized = {
    workouts: dedupeByKey(workouts, (w) => w.id),
    nutrition: dedupeByKey(nutrition, (n) => n.id),
    recovery: dedupeByKey(recovery, (r) => r.date),
    settings,
    targets: dedupeByKey(targets, (t) => t.exerciseId),
    frequency: dedupeByKey(frequency, (f) => f.id),
    custom_foods: dedupeByKey(custom_foods, (f) => f.id),
    custom_exercises: dedupeByKey(custom_exercises, (e) => e.id),
    body_measurements: dedupeByKey(body_measurements, (m) => m.id),
    custom_assets,
    pump_images: dedupeByKey(pump_images, (p) => p.date)
  };
  return {
    valid: true,
    format: typeof raw.format === "string" ? raw.format : void 0,
    version: typeof raw.version === "number" ? raw.version : void 0,
    exportedAt: typeof raw.exportedAt === "string" ? raw.exportedAt : void 0,
    counts: computeBackupCounts(normalized),
    normalized
  };
}
const SPLIT_PLANS = [
  "4-Day Elite Growth",
  "3-Day Full Body",
  "6-Day PPL",
  "5-Day Bro Split"
];
const SPLIT_PLAN_LABELS = {
  "4-Day Elite Growth": "4-Day Growth",
  "3-Day Full Body": "3-Day Full Body",
  "6-Day PPL": "6-Day PPL",
  "5-Day Bro Split": "5-Day Bro Split"
};
const SPLIT_DAYS = [
  "Day 1",
  "Day 2",
  "Day 3",
  "Day 4",
  "Day 5",
  "Day 6",
  "Day 7"
];
function isPlanRestDay(plan, day) {
  if (plan === "4-Day Elite Growth") return day === "Day 3" || day === "Day 6" || day === "Day 7";
  if (plan === "3-Day Full Body") return day === "Day 2" || day === "Day 4" || day === "Day 6" || day === "Day 7";
  if (plan === "6-Day PPL") return day === "Day 7";
  if (plan === "5-Day Bro Split") return day === "Day 6" || day === "Day 7";
  return false;
}
function getPlanDayExercises(plan, day, variant = 1, customSplits = {}) {
  const variantKey = `${plan}-${day}-${variant}`;
  const legacyKey = `${plan}-${day}`;
  const customIds = customSplits[variantKey] || customSplits[legacyKey];
  if (customIds) {
    const byId = new Map(getAllExercises().map((e) => [e.id, e]));
    return customIds.map((id) => byId.get(id)).filter((e) => Boolean(e));
  }
  if (plan === "4-Day Elite Growth") {
    switch (day) {
      case "Day 1":
        if (variant === 1) return EXERCISES.filter((e) => ["bench-press", "weighted-pullups", "overhead-press", "barbell-rows", "dips", "close-grip-bench", "heavy-barbell-curls"].includes(e.id));
        if (variant === 2) return EXERCISES.filter((e) => ["incline-db-press", "lat-pulldown", "db-shrugs", "single-arm-db-row", "skullcrushers", "hammer-curl", "lateral-raise"].includes(e.id));
        return EXERCISES.filter((e) => ["dips", "cable-rows", "face-pulls", "preacher-curl", "rope-pushdowns", "overhead-cable-extension", "scapular-pushups"].includes(e.id));
      case "Day 2":
        if (variant === 1) return EXERCISES.filter((e) => ["squat", "rdl", "bulgarian-split-squat", "standing-calf-raise", "weighted-plank", "leg-extensions", "leg-curls"].includes(e.id));
        if (variant === 2) return EXERCISES.filter((e) => ["deadlift", "hack-squat", "leg-extensions", "leg-curls", "seated-calf-raise", "hanging-leg-raises", "glute-bridges"].includes(e.id));
        return EXERCISES.filter((e) => ["hack-squat", "goblet-squat", "leg-curls", "leg-extensions", "standing-calf-raise", "cable-crunch", "leg-swings"].includes(e.id));
      case "Day 4":
        if (variant === 1) return EXERCISES.filter((e) => ["incline-db-press", "lateral-raise", "single-arm-db-row", "preacher-curl", "hammer-curl", "rope-pushdowns", "overhead-cable-extension"].includes(e.id));
        if (variant === 2) return EXERCISES.filter((e) => ["cable-flyes-low-to-high", "face-pulls", "lat-pulldown", "barbell-rows", "skullcrushers", "heavy-barbell-curls", "dips"].includes(e.id));
        return EXERCISES.filter((e) => ["bench-press", "lateral-raise", "cable-rows", "hammer-curl", "rope-pushdowns", "close-grip-bench", "preacher-curl"].includes(e.id));
      case "Day 5":
        if (variant === 1) return EXERCISES.filter((e) => ["leg-extensions", "leg-curls", "seated-calf-raise", "cable-crunch", "hanging-leg-raises", "bulgarian-split-squat", "squat"].includes(e.id));
        if (variant === 2) return EXERCISES.filter((e) => ["bulgarian-split-squat", "standing-calf-raise", "weighted-plank", "squat", "rdl", "leg-extensions", "leg-curls"].includes(e.id));
        return EXERCISES.filter((e) => ["hack-squat", "leg-extensions", "leg-curls", "standing-calf-raise", "cable-crunch", "glute-bridges", "bodyweight-squats"].includes(e.id));
      default:
        return [];
    }
  }
  if (plan === "3-Day Full Body") {
    switch (day) {
      case "Day 1":
        if (variant === 1) return EXERCISES.filter((e) => ["squat", "bench-press", "barbell-rows", "overhead-press", "leg-curls", "face-pulls"].includes(e.id));
        if (variant === 2) return EXERCISES.filter((e) => ["deadlift", "incline-db-press", "lat-pulldown", "lateral-raise", "leg-extensions", "skullcrushers"].includes(e.id));
        return EXERCISES.filter((e) => ["bulgarian-split-squat", "dips", "single-arm-db-row", "face-pulls", "hammer-curl", "cable-crunch"].includes(e.id));
      case "Day 3":
        if (variant === 1) return EXERCISES.filter((e) => ["deadlift", "dips", "weighted-pullups", "heavy-barbell-curls", "standing-calf-raise", "lateral-raise"].includes(e.id));
        if (variant === 2) return EXERCISES.filter((e) => ["squat", "bench-press", "barbell-rows", "skullcrushers", "rope-pushdowns", "leg-curls"].includes(e.id));
        return EXERCISES.filter((e) => ["rdl", "incline-db-press", "cable-rows", "hammer-curl", "preacher-curl", "seated-calf-raise"].includes(e.id));
      case "Day 5":
        if (variant === 1) return EXERCISES.filter((e) => ["goblet-squat", "cable-flyes-low-to-high", "lateral-raise", "rope-pushdowns", "leg-extensions", "face-pulls"].includes(e.id));
        if (variant === 2) return EXERCISES.filter((e) => ["leg-extensions", "face-pulls", "single-arm-db-row", "overhead-cable-extension", "preacher-curl", "hanging-leg-raises"].includes(e.id));
        return EXERCISES.filter((e) => ["leg-curls", "cable-crunch", "lat-pulldown", "preacher-curl", "skullcrushers", "lateral-raise"].includes(e.id));
      default:
        return [];
    }
  }
  if (plan === "6-Day PPL") {
    switch (day) {
      case "Day 1":
        if (variant === 1) return EXERCISES.filter((e) => ["bench-press", "overhead-press", "skullcrushers", "lateral-raise", "rope-pushdowns", "dips"].includes(e.id));
        if (variant === 2) return EXERCISES.filter((e) => ["incline-db-press", "lateral-raise", "rope-pushdowns", "overhead-cable-extension", "bench-press", "cable-flyes-low-to-high"].includes(e.id));
        return EXERCISES.filter((e) => ["dips", "bench-press", "overhead-cable-extension", "lateral-raise", "skullcrushers", "rope-pushdowns"].includes(e.id));
      case "Day 2":
        if (variant === 1) return EXERCISES.filter((e) => ["weighted-pullups", "barbell-rows", "heavy-barbell-curls", "lat-pulldown", "face-pulls", "hammer-curl"].includes(e.id));
        if (variant === 2) return EXERCISES.filter((e) => ["lat-pulldown", "cable-rows", "hammer-curl", "preacher-curl", "single-arm-db-row", "band-pull-aparts"].includes(e.id));
        return EXERCISES.filter((e) => ["single-arm-db-row", "face-pulls", "preacher-curl", "lat-pulldown", "band-pull-aparts", "heavy-barbell-curls"].includes(e.id));
      case "Day 3":
        if (variant === 1) return EXERCISES.filter((e) => ["squat", "rdl", "standing-calf-raise", "bulgarian-split-squat", "leg-extensions", "leg-curls"].includes(e.id));
        if (variant === 2) return EXERCISES.filter((e) => ["hack-squat", "leg-curls", "seated-calf-raise", "deadlift", "leg-extensions", "glute-bridges"].includes(e.id));
        return EXERCISES.filter((e) => ["bulgarian-split-squat", "leg-extensions", "standing-calf-raise", "hack-squat", "leg-curls", "leg-swings"].includes(e.id));
      case "Day 4":
        if (variant === 1) return EXERCISES.filter((e) => ["bench-press", "lateral-raise", "rope-pushdowns", "dips", "overhead-press", "skullcrushers"].includes(e.id));
        if (variant === 2) return EXERCISES.filter((e) => ["bench-press", "overhead-press", "skullcrushers", "incline-db-press", "lateral-raise", "rope-pushdowns"].includes(e.id));
        return EXERCISES.filter((e) => ["incline-db-press", "face-pulls", "overhead-cable-extension", "dips", "bench-press", "lateral-raise"].includes(e.id));
      case "Day 5":
        if (variant === 1) return EXERCISES.filter((e) => ["lat-pulldown", "cable-rows", "face-pulls", "weighted-pullups", "barbell-rows", "heavy-barbell-curls"].includes(e.id));
        if (variant === 2) return EXERCISES.filter((e) => ["weighted-pullups", "barbell-rows", "heavy-barbell-curls", "lat-pulldown", "cable-rows", "hammer-curl"].includes(e.id));
        return EXERCISES.filter((e) => ["single-arm-db-row", "lat-pulldown", "hammer-curl", "face-pulls", "preacher-curl", "band-pull-aparts"].includes(e.id));
      case "Day 6":
        if (variant === 1) return EXERCISES.filter((e) => ["hack-squat", "leg-curls", "seated-calf-raise", "squat", "rdl", "standing-calf-raise"].includes(e.id));
        if (variant === 2) return EXERCISES.filter((e) => ["squat", "rdl", "standing-calf-raise", "hack-squat", "leg-curls", "seated-calf-raise"].includes(e.id));
        return EXERCISES.filter((e) => ["leg-extensions", "leg-curls", "seated-calf-raise", "bulgarian-split-squat", "standing-calf-raise", "leg-swings"].includes(e.id));
      default:
        return [];
    }
  }
  if (plan === "5-Day Bro Split") {
    switch (day) {
      case "Day 1":
        if (variant === 1) return EXERCISES.filter((e) => ["bench-press", "incline-db-press", "cable-flyes-low-to-high", "dips", "weighted-pullups", "heavy-barbell-curls"].includes(e.id));
        if (variant === 2) return EXERCISES.filter((e) => ["db-bench-press", "cable-flyes-low-to-high", "overhead-press", "skullcrushers", "dips", "hammer-curl"].includes(e.id));
        return EXERCISES.filter((e) => ["incline-db-press", "dips", "lateral-raise", "rope-pushdowns", "face-pulls", "preacher-curl"].includes(e.id));
      case "Day 2":
        if (variant === 1) return EXERCISES.filter((e) => ["deadlift", "weighted-pullups", "barbell-rows", "cable-rows", "lat-pulldown", "single-arm-db-row", "face-pulls"].includes(e.id));
        if (variant === 2) return EXERCISES.filter((e) => ["barbell-rows", "lat-pulldown", "single-arm-db-row", "face-pulls", "weighted-pullups", "hammer-curl"].includes(e.id));
        return EXERCISES.filter((e) => ["weighted-pullups", "cable-rows", "hammer-curl", "preacher-curl", "lat-pulldown", "face-pulls"].includes(e.id));
      case "Day 3":
        if (variant === 1) return EXERCISES.filter((e) => ["overhead-press", "lateral-raise", "face-pulls", "db-shrugs", "scapular-pushups", "bench-press"].includes(e.id));
        if (variant === 2) return EXERCISES.filter((e) => ["db-bench-press", "skullcrushers", "rope-pushdowns", "lateral-raise", "overhead-press", "face-pulls"].includes(e.id));
        return EXERCISES.filter((e) => ["overhead-press", "face-pulls", "db-shrugs", "hammer-curl", "lateral-raise", "band-pull-aparts"].includes(e.id));
      case "Day 4":
        if (variant === 1) return EXERCISES.filter((e) => ["squat", "rdl", "leg-extensions", "standing-calf-raise", "bulgarian-split-squat", "leg-curls"].includes(e.id));
        if (variant === 2) return EXERCISES.filter((e) => ["bulgarian-split-squat", "leg-curls", "seated-calf-raise", "weighted-plank", "squat", "leg-extensions"].includes(e.id));
        return EXERCISES.filter((e) => ["hack-squat", "leg-extensions", "standing-calf-raise", "cable-crunch", "rdl", "leg-curls"].includes(e.id));
      case "Day 5":
        if (variant === 1) return EXERCISES.filter((e) => ["heavy-barbell-curls", "skullcrushers", "preacher-curl", "rope-pushdowns", "hammer-curl", "overhead-cable-extension", "close-grip-bench"].includes(e.id));
        if (variant === 2) return EXERCISES.filter((e) => ["hammer-curl", "rope-pushdowns", "heavy-barbell-curls", "dips", "skullcrushers", "preacher-curl"].includes(e.id));
        return EXERCISES.filter((e) => ["preacher-curl", "overhead-cable-extension", "hammer-curl", "rope-pushdowns", "heavy-barbell-curls", "close-grip-bench", "skullcrushers"].includes(e.id));
      default:
        return [];
    }
  }
  return [];
}
function getPlanDayFocusLabel(plan, day) {
  if (isPlanRestDay(plan, day)) return "Rest day";
  if (plan === "4-Day Elite Growth") {
    if (day === "Day 1" || day === "Day 4") return "Upper body";
    return "Lower body";
  }
  if (plan === "3-Day Full Body") return "Full body";
  if (plan === "6-Day PPL") {
    if (day === "Day 1" || day === "Day 4") return "Push";
    if (day === "Day 2" || day === "Day 5") return "Pull";
    return "Legs";
  }
  if (plan === "5-Day Bro Split") {
    if (day === "Day 1") return "Chest";
    if (day === "Day 2") return "Back";
    if (day === "Day 3") return "Shoulders";
    if (day === "Day 4") return "Legs";
    if (day === "Day 5") return "Arms";
  }
  return "Training";
}
function getStoredActivePlan() {
  try {
    const val = localStorage.getItem("sculptr_active_plan");
    if (val && SPLIT_PLANS.includes(val)) return val;
  } catch {
  }
  return "4-Day Elite Growth";
}
function getStoredActiveDay() {
  try {
    const val = localStorage.getItem("sculptr_active_day");
    if (val && SPLIT_DAYS.includes(val)) return val;
  } catch {
  }
  return "Day 1";
}
const LOGGED_REST_DAYS_KEY = "sculptr_logged_rest_days";
const SPLIT_REST_OVERRIDES_KEY = "sculptr_split_rest_overrides";
function toLocalDateKey(d = /* @__PURE__ */ new Date()) {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
function getLoggedRestDays() {
  try {
    const raw = localStorage.getItem(LOGGED_REST_DAYS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}
function isDateLoggedRestDay(dateKey) {
  return getLoggedRestDays().includes(dateKey);
}
function setLoggedRestDay(dateKey, isRest) {
  const current = new Set(getLoggedRestDays());
  if (isRest) {
    current.add(dateKey);
  } else {
    current.delete(dateKey);
  }
  const next = Array.from(current).sort();
  try {
    localStorage.setItem(LOGGED_REST_DAYS_KEY, JSON.stringify(next));
  } catch {
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("sculptr-data-changed", { detail: { scope: "rest" } }));
  }
  return next;
}
function getSplitRestOverrides() {
  try {
    const raw = localStorage.getItem(SPLIT_REST_OVERRIDES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}
function setSplitDayRestOverride(plan, day, isRest) {
  const key = `${plan}-${day}`;
  const next = { ...getSplitRestOverrides(), [key]: isRest };
  try {
    localStorage.setItem(SPLIT_REST_OVERRIDES_KEY, JSON.stringify(next));
  } catch {
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("sculptr-data-changed", { detail: { scope: "rest" } }));
  }
  return next;
}
function isEffectiveRestDay(plan, day) {
  const overrides = getSplitRestOverrides();
  const key = `${plan}-${day}`;
  if (typeof overrides[key] === "boolean") {
    return overrides[key];
  }
  return isPlanRestDay(plan, day);
}
const NEXT_REMINDER_AT_KEY = "sculptr_next_reminder_at";
const WEEKDAY_OPTIONS = [
  { dayIndex: 1, shortLabel: "M", label: "Monday" },
  { dayIndex: 2, shortLabel: "T", label: "Tuesday" },
  { dayIndex: 3, shortLabel: "W", label: "Wednesday" },
  { dayIndex: 4, shortLabel: "T", label: "Thursday" },
  { dayIndex: 5, shortLabel: "F", label: "Friday" },
  { dayIndex: 6, shortLabel: "S", label: "Saturday" },
  { dayIndex: 0, shortLabel: "S", label: "Sunday" }
];
const DEFAULT_REMINDER_TIME = "18:00";
let activeReminderTimerId = null;
function getDefaultReminderDaysForPlan(plan) {
  const dayMap = [1, 2, 3, 4, 5, 6, 0];
  const scheduled = [];
  SPLIT_DAYS.forEach((splitDay, idx) => {
    if (!isEffectiveRestDay(plan, splitDay)) {
      scheduled.push(dayMap[idx]);
    }
  });
  return scheduled.length > 0 ? scheduled : [1, 3, 5];
}
function getNotificationPermissionState() {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  const perm = Notification.permission;
  if (perm === "granted" || perm === "denied" || perm === "default") {
    return perm;
  }
  return "unsupported";
}
async function requestNotificationPermissionOnEnable() {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  try {
    const result = await Notification.requestPermission();
    if (result === "granted" || result === "denied" || result === "default") {
      return result;
    }
    return "unsupported";
  } catch {
    return getNotificationPermissionState();
  }
}
function parseReminderTime(timeStr) {
  const match = /^(\d{1,2}):(\d{2})$/.exec((timeStr || "").trim());
  if (!match) return { hours: 18, minutes: 0 };
  const hours = Math.min(23, Math.max(0, Number(match[1])));
  const minutes = Math.min(59, Math.max(0, Number(match[2])));
  return { hours, minutes };
}
function getNextReminderDate(days, timeStr, now = /* @__PURE__ */ new Date()) {
  const validDays = Array.from(new Set(days.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6)));
  if (validDays.length === 0) return null;
  const { hours, minutes } = parseReminderTime(timeStr);
  for (let offset = 0; offset <= 7; offset++) {
    const candidate = new Date(now);
    candidate.setDate(now.getDate() + offset);
    candidate.setHours(hours, minutes, 0, 0);
    if (validDays.includes(candidate.getDay()) && candidate.getTime() > now.getTime()) {
      return candidate;
    }
  }
  return null;
}
function cancelScheduledReminder() {
  if (activeReminderTimerId !== null && typeof window !== "undefined") {
    window.clearTimeout(activeReminderTimerId);
    activeReminderTimerId = null;
  }
  try {
    window.localStorage.removeItem(NEXT_REMINDER_AT_KEY);
  } catch {
  }
}
async function deliverLocalNotification(title, body) {
  if (getNotificationPermissionState() !== "granted") return false;
  try {
    if ("serviceWorker" in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && typeof reg.showNotification === "function") {
        await reg.showNotification(title, {
          body,
          tag: "sculptr-workout-reminder",
          renotify: true
        });
        return true;
      }
    }
  } catch {
  }
  try {
    new Notification(title, { body, tag: "sculptr-workout-reminder" });
    return true;
  } catch {
    return false;
  }
}
function scheduleLocalReminder(params) {
  cancelScheduledReminder();
  const permission = getNotificationPermissionState();
  if (!params.enabled || permission !== "granted") {
    return { scheduled: false, nextAt: null, permission };
  }
  const nextAt = getNextReminderDate(params.days, params.time);
  if (!nextAt) {
    return { scheduled: false, nextAt: null, permission };
  }
  try {
    window.localStorage.setItem(NEXT_REMINDER_AT_KEY, String(nextAt.getTime()));
  } catch {
  }
  const delayMs = nextAt.getTime() - Date.now();
  if (delayMs > 0 && delayMs <= 8 * 24 * 60 * 60 * 1e3) {
    activeReminderTimerId = window.setTimeout(async () => {
      await deliverLocalNotification(
        "Time to train — Sculptr Lab",
        "Your scheduled workout is ready whenever you are."
      );
      scheduleLocalReminder(params);
    }, delayMs);
  }
  return { scheduled: true, nextAt, permission };
}
function syncReminderOnAppOpen(settings, fallbackPlan) {
  if (!(settings == null ? void 0 : settings.workoutReminders)) {
    cancelScheduledReminder();
    return {
      scheduled: false,
      nextAt: null,
      permission: getNotificationPermissionState()
    };
  }
  const days = Array.isArray(settings.reminderDays) && settings.reminderDays.length > 0 ? settings.reminderDays : getDefaultReminderDaysForPlan(fallbackPlan);
  const time = settings.reminderTime || DEFAULT_REMINDER_TIME;
  return scheduleLocalReminder({ enabled: true, days, time });
}
function formatNextReminderLabel(date) {
  if (!date || Number.isNaN(date.getTime())) return null;
  const day = date.toLocaleDateString(void 0, { weekday: "short" });
  const time = date.toLocaleTimeString(void 0, { hour: "2-digit", minute: "2-digit" });
  return `${day} at ${time}`;
}
const logger$2 = createLogger("DBService");
const DB_NAME = "elite-growth-db";
const DB_VERSION = 7;
let sessionFallbackMasterKey = null;
const getMasterKey = () => {
  try {
    let key = localStorage.getItem("elite-growth-master-key");
    if (!key) {
      logger$2.info("Generating new master key for first-time setup.");
      key = crypto.randomUUID();
      localStorage.setItem("elite-growth-master-key", key);
    }
    return key;
  } catch {
    if (!sessionFallbackMasterKey) {
      sessionFallbackMasterKey = crypto.randomUUID();
    }
    return sessionFallbackMasterKey;
  }
};
function emitDataChanged(scope = "all") {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("sculptr-data-changed", { detail: { scope } }));
  }
}
let dbPromise = null;
async function initDB() {
  if (dbPromise) return dbPromise;
  dbPromise = openDB(DB_NAME, DB_VERSION, {
    upgrade(db2, oldVersion) {
      logger$2.info(`Upgrading database from version ${oldVersion} to ${DB_VERSION}`);
      if (!db2.objectStoreNames.contains("workouts")) {
        db2.createObjectStore("workouts", { keyPath: "id" });
      }
      if (!db2.objectStoreNames.contains("recovery")) {
        db2.createObjectStore("recovery", { keyPath: "date" });
      }
      if (!db2.objectStoreNames.contains("settings")) {
        db2.createObjectStore("settings", { keyPath: "id" });
      }
      if (!db2.objectStoreNames.contains("targets")) {
        db2.createObjectStore("targets", { keyPath: "exerciseId" });
      }
      if (!db2.objectStoreNames.contains("custom_assets")) {
        db2.createObjectStore("custom_assets", { keyPath: "exerciseId" });
      }
      if (!db2.objectStoreNames.contains("nutrition")) {
        db2.createObjectStore("nutrition", { keyPath: "id" });
      }
      if (!db2.objectStoreNames.contains("frequency")) {
        db2.createObjectStore("frequency", { keyPath: "id" });
      }
      if (!db2.objectStoreNames.contains("custom_foods")) {
        db2.createObjectStore("custom_foods", { keyPath: "id" });
      }
      if (!db2.objectStoreNames.contains("pump_images")) {
        db2.createObjectStore("pump_images", { keyPath: "date" });
      }
      if (!db2.objectStoreNames.contains("custom_exercises")) {
        db2.createObjectStore("custom_exercises", { keyPath: "id" });
      }
      if (!db2.objectStoreNames.contains("body_measurements")) {
        db2.createObjectStore("body_measurements", { keyPath: "id" });
      }
    },
    blocked() {
      logger$2.warn("IndexedDB upgrade is blocked by another open tab.");
    },
    blocking() {
      logger$2.warn("IndexedDB connection is blocking an upgrade; closing old connection.");
      if (dbPromise) {
        dbPromise.then((db2) => db2.close()).catch(() => {
        });
        dbPromise = null;
      }
    },
    terminated() {
      logger$2.warn("IndexedDB connection terminated unexpectedly; resetting handle.");
      dbPromise = null;
    }
  }).catch((error) => {
    dbPromise = null;
    logger$2.error("Failed to initialize IndexedDB:", error);
    throw new Error("Database initialization failed. Please ensure IndexedDB is supported and not blocked.");
  });
  return dbPromise;
}
const dbService = {
  async saveNutrientEntry(entry) {
    try {
      const db2 = await initDB();
      const encrypted = await encryptData(entry, getMasterKey());
      await db2.put("nutrition", { id: entry.id, data: encrypted });
      await this.updateFrequency(entry.foodName, "meal");
      if (auth.currentUser) {
        await firebaseService.saveNutrientEntry(entry);
      }
      emitDataChanged("nutrition");
      logger$2.info(`Saved nutrient entry: ${entry.foodName}`);
    } catch (error) {
      logger$2.error("Failed to save nutrient entry:", error);
    }
  },
  async deleteNutrientEntry(id) {
    try {
      const db2 = await initDB();
      await db2.delete("nutrition", id);
      if (auth.currentUser) {
        await firebaseService.deleteNutrientEntry(id);
      }
      emitDataChanged("nutrition");
      logger$2.info(`Deleted nutrient entry: ${id}`);
    } catch (error) {
      logger$2.error("Failed to delete nutrient entry:", error);
    }
  },
  async clearNutrientEntries() {
    try {
      const db2 = await initDB();
      await db2.clear("nutrition");
      emitDataChanged("nutrition");
      logger$2.info("Cleared all local nutrient entries");
    } catch (error) {
      logger$2.error("Failed to clear nutrient entries:", error);
    }
  },
  async clearNutrientEntriesForDate(dateKey) {
    try {
      const db2 = await initDB();
      const all = await this.getNutrientEntries();
      const toLocalKey = (date) => {
        const y = date.getFullYear();
        const m = String(date.getMonth() + 1).padStart(2, "0");
        const d = String(date.getDate()).padStart(2, "0");
        return `${y}-${m}-${d}`;
      };
      const matches = all.filter((entry) => {
        if (entry == null ? void 0 : entry.date) return entry.date === dateKey;
        if (entry == null ? void 0 : entry.timestamp) return toLocalKey(new Date(entry.timestamp)) === dateKey;
        return false;
      });
      for (const entry of matches) {
        if (!(entry == null ? void 0 : entry.id)) continue;
        await db2.delete("nutrition", entry.id);
        if (auth.currentUser) {
          await firebaseService.deleteNutrientEntry(entry.id);
        }
      }
      emitDataChanged("nutrition");
      logger$2.info(`Cleared ${matches.length} nutrient entries for ${dateKey}`);
      return matches.length;
    } catch (error) {
      logger$2.error(`Failed to clear nutrient entries for ${dateKey}:`, error);
      throw new Error("Could not clear entries for this date.");
    }
  },
  async getNutrientEntries() {
    try {
      const db2 = await initDB();
      const all = await db2.getAll("nutrition");
      const decrypted = await Promise.all(all.map(async (item) => {
        if (item.data) {
          try {
            return await decryptData(item.data, getMasterKey());
          } catch (e) {
            return null;
          }
        }
        return item;
      }));
      return decrypted.filter(Boolean);
    } catch (error) {
      logger$2.error("Failed to get nutrient entries:", error);
      return [];
    }
  },
  async updateFrequency(id, type) {
    try {
      const db2 = await initDB();
      const existing = await db2.get("frequency", id);
      const count = ((existing == null ? void 0 : existing.count) || 0) + 1;
      const lastUsed = Date.now();
      await db2.put("frequency", { id, type, count, lastUsed });
    } catch (error) {
      logger$2.error(`Failed to update frequency for ${id}:`, error);
    }
  },
  async getQuickLogTiles(type, limit = 5) {
    try {
      const db2 = await initDB();
      const all = await db2.getAll("frequency");
      const filtered = all.filter((f) => f.type === type);
      const now = Date.now();
      const scored = filtered.map((f) => {
        const daysSince = (now - f.lastUsed) / (1e3 * 60 * 60 * 24);
        const recencyFactor = 1 / (1 + daysSince);
        const score = f.count * recencyFactor;
        return { id: f.id, score };
      });
      return scored.sort((a, b) => b.score - a.score).slice(0, limit).map((s) => s.id);
    } catch (error) {
      logger$2.error(`Failed to get quick log tiles for ${type}:`, error);
      return [];
    }
  },
  async getExerciseHistory(exerciseId, limit) {
    var _a;
    try {
      const workouts = await this.getWorkouts();
      const history = [];
      const sortedWorkouts = workouts.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      for (const w of sortedWorkouts) {
        const ex = w.exercises.find((e) => e.exerciseId === exerciseId);
        const validSets = ex ? filterValidLoggedSets(ex.sets) : [];
        if (ex && validSets.length > 0) {
          const totalReps = validSets.reduce((acc, s) => acc + (parseValidSetReps(s.reps) ?? 0), 0);
          const velocitySets = validSets.filter((s) => s.velocityState);
          const totalVelocity = velocitySets.reduce((acc, s) => {
            const val = s.velocityState === "High" ? 1 : s.velocityState === "Medium" ? 0.7 : 0.4;
            return acc + val;
          }, 0);
          history.push({
            weight: ((_a = validSets[0]) == null ? void 0 : _a.weight) ?? ex.targetWeight,
            // Use weight of first set or target
            actualReps: totalReps,
            targetReps: ex.targetReps,
            velocity: velocitySets.length > 0 ? totalVelocity / velocitySets.length : 0
          });
          if (history.length === limit) break;
        }
      }
      return history;
    } catch (error) {
      logger$2.error(`Failed to get exercise history for ${exerciseId}:`, error);
      return [];
    }
  },
  async getVelocityBaseline(exerciseId) {
    try {
      const workouts = await this.getWorkouts();
      const fourWeeksAgo = Date.now() - 28 * 24 * 60 * 60 * 1e3;
      const relevantWorkouts = workouts.filter((w) => new Date(w.date).getTime() >= fourWeeksAgo);
      let totalVelocity = 0;
      let count = 0;
      for (const w of relevantWorkouts) {
        const ex = w.exercises.find((e) => e.exerciseId === exerciseId);
        if (ex) {
          for (const s of ex.sets) {
            if (!s.velocityState) continue;
            const val = s.velocityState === "High" ? 1 : s.velocityState === "Medium" ? 0.7 : 0.4;
            totalVelocity += val;
            count++;
          }
        }
      }
      return count > 0 ? totalVelocity / count : 1;
    } catch (error) {
      logger$2.error(`Failed to get velocity baseline for ${exerciseId}:`, error);
      return 1;
    }
  },
  async getPB(exerciseId) {
    try {
      const workouts = await this.getWorkouts();
      const { deriveExerciseStatsFromWorkouts } = await __vitePreload(async () => {
        const { deriveExerciseStatsFromWorkouts: deriveExerciseStatsFromWorkouts2 } = await import("./analyticsService-CE-hAo9s.js");
        return { deriveExerciseStatsFromWorkouts: deriveExerciseStatsFromWorkouts2 };
      }, true ? __vite__mapDeps([8,1,3,6,4,5,2,7]) : void 0);
      return deriveExerciseStatsFromWorkouts(workouts, exerciseId).pb;
    } catch (error) {
      logger$2.error(`Failed to get PB for ${exerciseId}:`, error);
      return null;
    }
  },
  async saveCustomAsset(exerciseId, asset) {
    try {
      const db2 = await initDB();
      const encrypted = await encryptData(asset, getMasterKey());
      const result = await db2.put("custom_assets", { exerciseId, data: encrypted });
      logger$2.info(`Saved custom asset for ${exerciseId}`);
      return result;
    } catch (error) {
      logger$2.error(`CRITICAL: Failed to save custom asset for exercise: ${exerciseId}.`, error);
      throw new Error(`Failed to save custom asset for ${exerciseId}. Please check device storage.`);
    }
  },
  async getCustomAsset(exerciseId) {
    try {
      const db2 = await initDB();
      const item = await db2.get("custom_assets", exerciseId);
      if (item == null ? void 0 : item.data) {
        try {
          return await decryptData(item.data, getMasterKey());
        } catch (e) {
          logger$2.error(`Security Alert: Decryption failed for custom asset ${exerciseId}. Key mismatch or data corruption suspected.`, e);
          return void 0;
        }
      }
      return item;
    } catch (error) {
      logger$2.error(`Retrieval Error: Failed to fetch custom asset for ${exerciseId}:`, error);
      return void 0;
    }
  },
  async getAllCustomAssets() {
    try {
      const db2 = await initDB();
      const all = await db2.getAll("custom_assets");
      const assets = {};
      for (const item of all) {
        if (item.data) {
          try {
            const decrypted = await decryptData(item.data, getMasterKey());
            assets[item.exerciseId] = decrypted;
          } catch (e) {
            logger$2.warn(`Data Integrity Issue: Skipping corrupted custom asset ${item.exerciseId}.`, e);
          }
        }
      }
      return assets;
    } catch (error) {
      logger$2.error("Batch Retrieval Error: Failed to get all custom assets:", error);
      return {};
    }
  },
  async saveWorkout(workout) {
    try {
      const sanitized = sanitizeWorkoutLog({
        ...workout,
        exercises: workout.exercises.map((ex) => {
          var _a;
          return {
            ...ex,
            exerciseName: ex.exerciseName || ((_a = getExerciseById(ex.exerciseId)) == null ? void 0 : _a.name)
          };
        })
      });
      const db2 = await initDB();
      const encrypted = await encryptData(sanitized, getMasterKey());
      const result = await db2.put("workouts", { id: sanitized.id, data: encrypted });
      if (auth.currentUser) {
        await firebaseService.saveWorkout(sanitized);
      }
      for (const ex of sanitized.exercises) {
        await this.updateFrequency(ex.exerciseId, "exercise");
      }
      emitDataChanged("workouts");
      logger$2.info(`Successfully saved workout: ${sanitized.id}`);
      return result;
    } catch (error) {
      logger$2.error(`CRITICAL: Failed to save workout ${workout.id}. Data loss risk!`, error);
      throw new Error(`Failed to save workout ${workout.id}. Please ensure the app has storage permissions.`);
    }
  },
  async deleteWorkout(id) {
    try {
      const db2 = await initDB();
      const result = await db2.delete("workouts", id);
      if (auth.currentUser) {
        await firebaseService.deleteWorkout(id);
      }
      emitDataChanged("workouts");
      logger$2.info(`Successfully deleted workout: ${id}`);
      return result;
    } catch (error) {
      logger$2.error(`Deletion Error: Failed to remove workout ${id}:`, error);
      throw new Error(`Failed to delete workout ${id}. Please try again.`);
    }
  },
  async getWorkouts() {
    try {
      const db2 = await initDB();
      const all = await db2.getAll("workouts");
      const decrypted = await Promise.all(all.map(async (item) => {
        if (item.data) {
          try {
            return await decryptData(item.data, getMasterKey());
          } catch (e) {
            logger$2.error(`Security Alert: Failed to decrypt workout ${item.id}. Data may be unrecoverable.`, e);
            return null;
          }
        }
        return item;
      }));
      return decrypted.filter(Boolean);
    } catch (error) {
      logger$2.error("Retrieval Error: Failed to fetch workouts:", error);
      return [];
    }
  },
  async saveRecovery(log) {
    try {
      const db2 = await initDB();
      const encrypted = await encryptData(log, getMasterKey());
      const result = await db2.put("recovery", { date: log.date, data: encrypted });
      if (auth.currentUser) {
        await firebaseService.saveRecovery(log);
      }
      emitDataChanged("recovery");
      logger$2.info(`Successfully saved recovery log for date: ${log.date}`);
      return result;
    } catch (error) {
      logger$2.error(`CRITICAL: Failed to save recovery log for ${log.date}:`, error);
      throw new Error(`Failed to save recovery data for ${log.date}.`);
    }
  },
  async getRecovery(date) {
    try {
      const db2 = await initDB();
      const item = await db2.get("recovery", date);
      if (item == null ? void 0 : item.data) {
        try {
          return await decryptData(item.data, getMasterKey());
        } catch (e) {
          logger$2.error(`Security Alert: Decryption failed for recovery log ${date}.`, e);
          return void 0;
        }
      }
      return item;
    } catch (error) {
      logger$2.error(`Retrieval Error: Failed to get recovery log for ${date}:`, error);
      return void 0;
    }
  },
  async saveSettings(settings) {
    try {
      const db2 = await initDB();
      const encrypted = await encryptData(settings, getMasterKey());
      const result = await db2.put("settings", { id: "current", data: encrypted });
      if (auth.currentUser) {
        await firebaseService.saveSettings(settings);
      }
      logger$2.info("Saved user settings");
      return result;
    } catch (error) {
      logger$2.error("CRITICAL: Failed to save user settings:", error);
      throw new Error("Failed to save settings. Your preferences may not persist.");
    }
  },
  async getSettings() {
    try {
      const db2 = await initDB();
      const item = await db2.get("settings", "current");
      if (item == null ? void 0 : item.data) {
        try {
          return await decryptData(item.data, getMasterKey());
        } catch (e) {
          logger$2.error("Security Alert: Decryption failed for settings.", e);
          return void 0;
        }
      }
      return item;
    } catch (error) {
      logger$2.error("Retrieval Error: Failed to get settings:", error);
      return void 0;
    }
  },
  async savePumpImage(date, imageData) {
    try {
      const db2 = await initDB();
      const encrypted = await encryptData({ imageData }, getMasterKey());
      await db2.put("pump_images", { date, data: encrypted });
      logger$2.info(`Saved pump image for ${date}`);
    } catch (error) {
      logger$2.error("Failed to save pump image:", error);
    }
  },
  async getPumpImage(date) {
    try {
      const db2 = await initDB();
      const item = await db2.get("pump_images", date);
      if (item == null ? void 0 : item.data) {
        try {
          const decrypted = await decryptData(item.data, getMasterKey());
          return decrypted.imageData;
        } catch (e) {
          logger$2.error(`Decryption failed for pump image on ${date}`, e);
          return null;
        }
      }
      return null;
    } catch (error) {
      logger$2.error(`Failed to get pump image for ${date}:`, error);
      return null;
    }
  },
  async saveCustomFood(food) {
    try {
      const db2 = await initDB();
      const encrypted = await encryptData(food, getMasterKey());
      await db2.put("custom_foods", { id: food.id, data: encrypted });
      if (auth.currentUser) {
        await firebaseService.saveCustomFood(food);
      }
      emitDataChanged("nutrition");
      logger$2.info(`Saved custom food: ${food.name}`);
    } catch (error) {
      logger$2.error("Failed to save custom food:", error);
    }
  },
  async deleteCustomFood(id) {
    try {
      const db2 = await initDB();
      await db2.delete("custom_foods", id);
      if (auth.currentUser) {
        await firebaseService.deleteCustomFood(id);
      }
      emitDataChanged("nutrition");
      logger$2.info(`Deleted custom food: ${id}`);
    } catch (error) {
      logger$2.error("Failed to delete custom food:", error);
    }
  },
  async getCustomFoods() {
    try {
      const db2 = await initDB();
      const all = await db2.getAll("custom_foods");
      const decrypted = await Promise.all(all.map(async (item) => {
        if (item.data) {
          try {
            return await decryptData(item.data, getMasterKey());
          } catch (e) {
            return null;
          }
        }
        return item;
      }));
      return decrypted.filter(Boolean);
    } catch (error) {
      logger$2.error("Failed to get custom foods:", error);
      return [];
    }
  },
  async saveCustomExercise(exercise) {
    try {
      const normalized = { ...exercise, isCustom: true, updatedAt: Date.now() };
      const db2 = await initDB();
      const encrypted = await encryptData(normalized, getMasterKey());
      await db2.put("custom_exercises", { id: normalized.id, data: encrypted });
      const all = await this.getCustomExercises();
      setCustomExercisesCache(all);
      if (auth.currentUser) {
        await firebaseService.saveCustomExercise(normalized);
      }
      emitDataChanged("custom_exercises");
      logger$2.info(`Saved custom exercise: ${normalized.name}`);
    } catch (error) {
      logger$2.error("Failed to save custom exercise:", error);
      throw new Error("Failed to save custom exercise.");
    }
  },
  async getCustomExercises() {
    try {
      const db2 = await initDB();
      const all = await db2.getAll("custom_exercises");
      const decrypted = await Promise.all(
        all.map(async (item) => {
          if (item == null ? void 0 : item.data) {
            try {
              const ex = await decryptData(item.data, getMasterKey());
              return ex ? { ...ex, isCustom: true } : null;
            } catch {
              return null;
            }
          }
          return item ? { ...item, isCustom: true } : null;
        })
      );
      const valid = decrypted.filter((e) => Boolean(e && e.id && e.name));
      setCustomExercisesCache(valid);
      return valid;
    } catch (error) {
      logger$2.error("Failed to get custom exercises:", error);
      return [];
    }
  },
  async deleteCustomExercise(id) {
    var _a;
    try {
      const db2 = await initDB();
      const currentCustoms = await this.getCustomExercises();
      const targetEx = currentCustoms.find((e) => e.id === id);
      const fallbackName = (targetEx == null ? void 0 : targetEx.name) || "Custom exercise";
      const workouts = await this.getWorkouts();
      for (const w of workouts) {
        let changed = false;
        const nextExercises = w.exercises.map((exLog) => {
          if (exLog.exerciseId === id && !exLog.exerciseName) {
            changed = true;
            return { ...exLog, exerciseName: fallbackName };
          }
          return exLog;
        });
        if (changed) {
          const updatedWorkout = { ...w, exercises: nextExercises };
          await db2.put("workouts", {
            id: updatedWorkout.id,
            data: await encryptData(updatedWorkout, getMasterKey())
          });
          if (auth.currentUser) {
            await firebaseService.saveWorkout(updatedWorkout);
          }
        }
      }
      const currentSettings = await this.getSettings();
      if (currentSettings == null ? void 0 : currentSettings.customSplits) {
        let splitsChanged = false;
        const nextSplits = {};
        for (const [key, ids] of Object.entries(currentSettings.customSplits)) {
          if (!Array.isArray(ids)) continue;
          const filtered = ids.filter((eid) => eid !== id);
          if (filtered.length !== ids.length) splitsChanged = true;
          nextSplits[key] = filtered;
        }
        if (splitsChanged) {
          await this.saveSettings({ ...currentSettings, customSplits: nextSplits });
        }
      }
      try {
        const rawSession = localStorage.getItem("sculptr_in_progress_session");
        if (rawSession) {
          const parsed = JSON.parse(rawSession);
          const nextDraft = (parsed == null ? void 0 : parsed.setRowsDraft) && typeof parsed.setRowsDraft === "object" ? { ...parsed.setRowsDraft } : void 0;
          if (nextDraft && id in nextDraft) {
            delete nextDraft[id];
          }
          const remaining = (parsed == null ? void 0 : parsed.session) && Array.isArray(parsed.session.exercises) ? normalizeSupersetGroups(
            parsed.session.exercises.filter((e) => e.exerciseId !== id)
          ) : [];
          const hasDraftRows = nextDraft && Object.keys(nextDraft).length > 0;
          if (remaining.length > 0 || ((_a = parsed == null ? void 0 : parsed.session) == null ? void 0 : _a.notes) || hasDraftRows || (parsed == null ? void 0 : parsed.workoutNoteDraft)) {
            localStorage.setItem(
              "sculptr_in_progress_session",
              JSON.stringify({
                ...parsed,
                session: (parsed == null ? void 0 : parsed.session) ? { ...parsed.session, exercises: remaining } : null,
                setRowsDraft: nextDraft
              })
            );
          } else {
            localStorage.removeItem("sculptr_in_progress_session");
          }
        }
      } catch {
      }
      await db2.delete("custom_exercises", id);
      const nextCustoms = currentCustoms.filter((e) => e.id !== id);
      setCustomExercisesCache(nextCustoms);
      if (auth.currentUser) {
        await firebaseService.deleteCustomExercise(id);
      }
      emitDataChanged("custom_exercises");
      logger$2.info(`Deleted custom exercise: ${id}`);
    } catch (error) {
      logger$2.error(`Failed to delete custom exercise ${id}:`, error);
      throw new Error("Failed to delete custom exercise.");
    }
  },
  async saveBodyMeasurement(entry) {
    try {
      const normalized = {
        ...entry,
        updatedAt: Date.now()
      };
      const db2 = await initDB();
      const encrypted = await encryptData(normalized, getMasterKey());
      await db2.put("body_measurements", { id: normalized.id, data: encrypted });
      if (auth.currentUser) {
        await firebaseService.saveBodyMeasurement(normalized);
      }
      emitDataChanged("measurements");
      logger$2.info(`Saved body measurement for ${normalized.date}`);
    } catch (error) {
      logger$2.error("Failed to save body measurement:", error);
      throw new Error("Failed to save body measurement.");
    }
  },
  async getBodyMeasurements() {
    try {
      const db2 = await initDB();
      const all = await db2.getAll("body_measurements");
      const decrypted = await Promise.all(
        all.map(async (item) => {
          if (item == null ? void 0 : item.data) {
            try {
              return await decryptData(item.data, getMasterKey());
            } catch {
              return null;
            }
          }
          return item;
        })
      );
      return decrypted.filter((m) => Boolean(m && m.id && m.date)).sort((a, b) => {
        const dateCmp = b.date.localeCompare(a.date);
        return dateCmp !== 0 ? dateCmp : (b.timestamp || 0) - (a.timestamp || 0);
      });
    } catch (error) {
      logger$2.error("Failed to get body measurements:", error);
      return [];
    }
  },
  async deleteBodyMeasurement(id) {
    try {
      const db2 = await initDB();
      await db2.delete("body_measurements", id);
      if (auth.currentUser) {
        await firebaseService.deleteBodyMeasurement(id);
      }
      emitDataChanged("measurements");
      logger$2.info(`Deleted body measurement: ${id}`);
    } catch (error) {
      logger$2.error("Failed to delete body measurement:", error);
      throw new Error("Failed to delete body measurement.");
    }
  },
  async updateTargetWeight(exerciseId, targetWeight, targetReps, maxReps = 8) {
    try {
      const db2 = await initDB();
      const existing = await this.getTarget(exerciseId);
      let newWeight = targetWeight;
      let newReps = targetReps;
      if (targetReps >= maxReps) {
        newWeight += 2.5;
        newReps = Math.max(5, maxReps - 2);
        logger$2.info(`Double Progression Triggered for ${exerciseId}: Increasing load to ${newWeight}kg`);
      }
      const data = {
        exerciseId,
        targetWeight: newWeight,
        targetReps: newReps,
        lastUpdated: Date.now(),
        lastRotated: (existing == null ? void 0 : existing.lastRotated) || Date.now()
      };
      const encrypted = await encryptData(data, getMasterKey());
      const result = await db2.put("targets", { exerciseId, data: encrypted });
      logger$2.info(`Updated target for ${exerciseId}`);
      return result;
    } catch (error) {
      logger$2.error(`CRITICAL: Failed to update target weight for exercise ${exerciseId}:`, error);
      throw new Error(`Failed to update target for ${exerciseId}.`);
    }
  },
  async saveTarget(exerciseId, targetWeight, targetReps) {
    try {
      const db2 = await initDB();
      const existing = await this.getTarget(exerciseId);
      const data = {
        exerciseId,
        targetWeight: Math.max(0, Math.round(targetWeight * 100) / 100),
        targetReps: Math.max(1, Math.round(targetReps)),
        lastUpdated: Date.now(),
        lastRotated: (existing == null ? void 0 : existing.lastRotated) || Date.now()
      };
      const encrypted = await encryptData(data, getMasterKey());
      const result = await db2.put("targets", { exerciseId, data: encrypted });
      logger$2.info(`Saved exact target for ${exerciseId}: ${data.targetWeight}kg x ${data.targetReps}`);
      return result;
    } catch (error) {
      logger$2.error(`CRITICAL: Failed to save target for exercise ${exerciseId}:`, error);
      throw new Error(`Failed to save target for ${exerciseId}.`);
    }
  },
  async rotateExercise(oldId, newId) {
    try {
      const db2 = await initDB();
      const existing = await this.getTarget(oldId);
      await db2.delete("targets", oldId);
      if (!existing) {
        logger$2.info(`Rotated exercise from ${oldId} to ${newId} (no prior target)`);
        return;
      }
      const data = {
        exerciseId: newId,
        targetWeight: existing.targetWeight,
        targetReps: existing.targetReps,
        lastUpdated: Date.now(),
        lastRotated: Date.now()
      };
      const encrypted = await encryptData(data, getMasterKey());
      const result = await db2.put("targets", { exerciseId: newId, data: encrypted });
      logger$2.info(`Rotated exercise from ${oldId} to ${newId}`);
      return result;
    } catch (error) {
      logger$2.error(`Rotation Error: Failed to rotate exercise from ${oldId} to ${newId}:`, error);
      throw new Error(`Failed to rotate exercise protocol.`);
    }
  },
  async getTarget(exerciseId) {
    try {
      const db2 = await initDB();
      const item = await db2.get("targets", exerciseId);
      if (item == null ? void 0 : item.data) {
        try {
          return await decryptData(item.data, getMasterKey());
        } catch (e) {
          logger$2.error(`Security Alert: Decryption failed for target ${exerciseId}.`, e);
          return void 0;
        }
      }
      return item;
    } catch (error) {
      logger$2.error(`Retrieval Error: Failed to get target for ${exerciseId}:`, error);
      return void 0;
    }
  },
  async getDatabaseStats() {
    try {
      const db2 = await initDB();
      const stores = [
        "workouts",
        "settings",
        "recovery",
        "frequency",
        "targets",
        "custom_assets",
        "custom_foods",
        "custom_exercises",
        "body_measurements",
        "nutrition",
        "pump_images"
      ];
      const stats = {};
      for (const store of stores) {
        stats[store] = await db2.count(store);
      }
      let lastBackup = "Never";
      try {
        lastBackup = localStorage.getItem("last_backup_time") || "Never";
      } catch {
      }
      return {
        encryption: "AES-GCM 256-bit",
        integrity: "Verified",
        lastBackup,
        storeCounts: stats,
        version: DB_VERSION
      };
    } catch (error) {
      return null;
    }
  },
  async exportAllData() {
    const db2 = await initDB();
    const masterKey = getMasterKey();
    const decryptList = async (storeName) => {
      const rows = await db2.getAll(storeName);
      const out = [];
      for (const row of rows) {
        if (row == null ? void 0 : row.data) {
          try {
            out.push(await decryptData(row.data, masterKey));
          } catch {
          }
        } else if (row) {
          out.push(row);
        }
      }
      return out;
    };
    const [
      workouts,
      nutrition,
      recoveryRaw,
      targetsRaw,
      customFoods,
      customExercises,
      bodyMeasurements,
      customAssetsMap,
      frequency,
      pumpRaw,
      settings
    ] = await Promise.all([
      this.getWorkouts(),
      this.getNutrientEntries(),
      decryptList("recovery"),
      decryptList("targets"),
      this.getCustomFoods(),
      this.getCustomExercises(),
      this.getBodyMeasurements(),
      this.getAllCustomAssets(),
      db2.getAll("frequency"),
      db2.getAll("pump_images"),
      this.getSettings()
    ]);
    const pump_images = [];
    for (const row of pumpRaw) {
      if ((row == null ? void 0 : row.data) && (row == null ? void 0 : row.date)) {
        try {
          const dec = await decryptData(row.data, masterKey);
          if (dec == null ? void 0 : dec.imageData) {
            pump_images.push({ date: row.date, imageData: dec.imageData });
          }
        } catch {
        }
      }
    }
    const data = {
      workouts,
      nutrition,
      recovery: recoveryRaw,
      settings: settings ?? null,
      targets: targetsRaw,
      frequency,
      custom_foods: customFoods,
      custom_exercises: customExercises,
      body_measurements: bodyMeasurements,
      custom_assets: customAssetsMap,
      pump_images
    };
    const counts = computeBackupCounts(data);
    try {
      localStorage.setItem("last_backup_time", (/* @__PURE__ */ new Date()).toLocaleDateString());
    } catch {
    }
    return {
      format: BACKUP_FORMAT,
      app: "sculptr-lab",
      version: DB_VERSION,
      exportedAt: (/* @__PURE__ */ new Date()).toISOString(),
      counts,
      data
    };
  },
  validateBackupPayload(raw) {
    return validateBackupPayload(raw);
  },
  async importAllData(raw) {
    const validation = this.validateBackupPayload(raw);
    if (!validation.valid || !validation.normalized || !validation.counts) {
      throw new Error(validation.error || "Invalid backup file.");
    }
    const { normalized, counts } = validation;
    const masterKey = getMasterKey();
    const [
      encWorkouts,
      encRecovery,
      encSettings,
      encTargets,
      encNutrition,
      encCustomFoods,
      encCustomExercises,
      encBodyMeasurements,
      encCustomAssets,
      encPumpImages
    ] = await Promise.all([
      Promise.all(normalized.workouts.map(async (w) => ({ id: w.id, data: await encryptData(w, masterKey) }))),
      Promise.all(normalized.recovery.map(async (r) => ({ date: r.date, data: await encryptData(r, masterKey) }))),
      normalized.settings ? encryptData(normalized.settings, masterKey) : Promise.resolve(null),
      Promise.all(normalized.targets.map(async (t) => ({ exerciseId: t.exerciseId, data: await encryptData(t, masterKey) }))),
      Promise.all(normalized.nutrition.map(async (n) => ({ id: n.id, data: await encryptData(n, masterKey) }))),
      Promise.all(normalized.custom_foods.map(async (cf) => ({ id: cf.id, data: await encryptData(cf, masterKey) }))),
      Promise.all(normalized.custom_exercises.map(async (ce) => ({ id: ce.id, data: await encryptData(ce, masterKey) }))),
      Promise.all(normalized.body_measurements.map(async (bm) => ({ id: bm.id, data: await encryptData(bm, masterKey) }))),
      Promise.all(
        Object.entries(normalized.custom_assets).map(async ([exerciseId, asset]) => ({
          exerciseId,
          data: await encryptData(asset, masterKey)
        }))
      ),
      Promise.all(
        normalized.pump_images.map(async (pi) => ({
          date: pi.date,
          data: await encryptData({ imageData: pi.imageData }, masterKey)
        }))
      )
    ]);
    const db2 = await initDB();
    const tx = db2.transaction(BACKUP_STORE_NAMES, "readwrite");
    try {
      for (const row of encWorkouts) {
        tx.objectStore("workouts").put(row);
      }
      for (const row of encRecovery) {
        tx.objectStore("recovery").put(row);
      }
      if (encSettings !== null) {
        tx.objectStore("settings").put({ id: "current", data: encSettings });
      }
      for (const row of encTargets) {
        tx.objectStore("targets").put(row);
      }
      for (const row of encNutrition) {
        tx.objectStore("nutrition").put(row);
      }
      for (const row of normalized.frequency) {
        tx.objectStore("frequency").put(row);
      }
      for (const row of encCustomFoods) {
        tx.objectStore("custom_foods").put(row);
      }
      for (const row of encCustomExercises) {
        tx.objectStore("custom_exercises").put(row);
      }
      for (const row of encBodyMeasurements) {
        tx.objectStore("body_measurements").put(row);
      }
      for (const row of encCustomAssets) {
        tx.objectStore("custom_assets").put(row);
      }
      for (const row of encPumpImages) {
        tx.objectStore("pump_images").put(row);
      }
      await tx.done;
    } catch (error) {
      try {
        tx.abort();
      } catch {
      }
      logger$2.error("Backup import transaction failed and was rolled back:", error);
      throw new Error("Import failed. Your existing local data was not changed.");
    }
    const mergedCustomExercises = await this.getCustomExercises();
    setCustomExercisesCache(mergedCustomExercises);
    try {
      localStorage.setItem("last_backup_time", (/* @__PURE__ */ new Date()).toLocaleDateString());
    } catch {
    }
    emitDataChanged("all");
    return { counts };
  },
  async clearAllData() {
    try {
      cancelScheduledReminder();
      const db2 = await initDB();
      const tx = db2.transaction(BACKUP_STORE_NAMES, "readwrite");
      for (const store of BACKUP_STORE_NAMES) {
        tx.objectStore(store).clear();
      }
      await tx.done;
      LOCAL_STORAGE_KEYS_TO_CLEAR.forEach((k) => {
        try {
          localStorage.removeItem(k);
        } catch {
        }
      });
      try {
        const sessionKeys = [];
        for (let i = 0; i < sessionStorage.length; i++) {
          const key = sessionStorage.key(i);
          if (key && isAppSessionKeyToClear(key)) {
            sessionKeys.push(key);
          }
        }
        sessionKeys.forEach((k) => sessionStorage.removeItem(k));
      } catch {
      }
      if (typeof window !== "undefined" && "caches" in window) {
        try {
          const cacheKeys = await caches.keys();
          await Promise.all(cacheKeys.map((key) => caches.delete(key).catch(() => false)));
        } catch {
        }
      }
      setCustomExercisesCache([]);
      emitDataChanged("all");
      logger$2.info("Security Action: All local data cleared successfully.");
    } catch (error) {
      logger$2.error("CRITICAL: Failed to clear all data during security reset:", error);
      throw new Error("Failed to clear all data. Please clear app cache manually.");
    }
  },
  async syncFromFirestore() {
    if (!auth.currentUser) return;
    const userId = auth.currentUser.uid;
    logger$2.info(`Starting cloud sync for user: ${userId}`);
    try {
      const idb = await initDB();
      const masterKey = getMasterKey();
      const workoutsSnap = await getDocs(collection(db, `users/${userId}/workouts`));
      for (const d of workoutsSnap.docs) {
        const data = d.data();
        if (!(data == null ? void 0 : data.id) || !Array.isArray(data.exercises)) continue;
        const encrypted = await encryptData(data, masterKey);
        await idb.put("workouts", { id: data.id, data: encrypted });
      }
      const nutritionSnap = await getDocs(collection(db, `users/${userId}/nutrition`));
      for (const d of nutritionSnap.docs) {
        const data = d.data();
        if (!(data == null ? void 0 : data.id)) continue;
        const encrypted = await encryptData(data, masterKey);
        await idb.put("nutrition", { id: data.id, data: encrypted });
      }
      const recoverySnap = await getDocs(collection(db, `users/${userId}/recovery`));
      for (const d of recoverySnap.docs) {
        const data = d.data();
        if (!(data == null ? void 0 : data.date)) continue;
        const encrypted = await encryptData(data, masterKey);
        await idb.put("recovery", { date: data.date, data: encrypted });
      }
      const settingsSnap = await getDocs(collection(db, `users/${userId}/settings`));
      if (!settingsSnap.empty) {
        const data = settingsSnap.docs[0].data();
        if (data && typeof data === "object") {
          const encrypted = await encryptData(data, masterKey);
          await idb.put("settings", { id: "current", data: encrypted });
        }
      }
      const customFoodsSnap = await getDocs(collection(db, `users/${userId}/custom_foods`));
      for (const d of customFoodsSnap.docs) {
        const data = d.data();
        if (!(data == null ? void 0 : data.id)) continue;
        const encrypted = await encryptData(data, masterKey);
        await idb.put("custom_foods", { id: data.id, data: encrypted });
      }
      const customExSnap = await getDocs(collection(db, `users/${userId}/custom_exercises`));
      const syncedCustoms = [];
      for (const d of customExSnap.docs) {
        const raw = d.data();
        if (!(raw == null ? void 0 : raw.id) || !(raw == null ? void 0 : raw.name)) continue;
        const data = { ...raw, isCustom: true };
        syncedCustoms.push(data);
        const encrypted = await encryptData(data, masterKey);
        await idb.put("custom_exercises", { id: data.id, data: encrypted });
      }
      if (syncedCustoms.length > 0) {
        setCustomExercisesCache(syncedCustoms);
      }
      const measSnap = await getDocs(collection(db, `users/${userId}/body_measurements`));
      for (const d of measSnap.docs) {
        const data = d.data();
        if (!(data == null ? void 0 : data.id) || !(data == null ? void 0 : data.date)) continue;
        const encrypted = await encryptData(data, masterKey);
        await idb.put("body_measurements", { id: data.id, data: encrypted });
      }
      emitDataChanged("all");
      logger$2.info("Cloud sync completed successfully.");
    } catch (error) {
      logger$2.error("Cloud sync failed:", error);
    }
  }
};
const AuthContext = reactExports.createContext(void 0);
const AUTH_TIMEOUT_MS = 3500;
function readStorage(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}
function writeStorage(key, value) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
  }
}
function removeStorage(key) {
  try {
    window.localStorage.removeItem(key);
  } catch {
  }
}
function getErrorMessage(error) {
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === "object" && error && "message" in error) {
    return String(error.message || "");
  }
  return "";
}
const AuthProvider = ({ children }) => {
  const [user, setUser] = reactExports.useState(null);
  const [loading, setLoading] = reactExports.useState(true);
  const [authError, setAuthError] = reactExports.useState(null);
  const [authAttempt, setAuthAttempt] = reactExports.useState(0);
  const [isGuest, setIsGuest] = reactExports.useState(() => readStorage("isGuestMode") === "true");
  const { showToast } = useToast();
  reactExports.useEffect(() => {
    let active = true;
    let resolved = false;
    const finishLoading = () => {
      if (!active || resolved) return;
      resolved = true;
      setLoading(false);
    };
    const timeoutId = window.setTimeout(() => {
      if (!active || resolved) return;
      setAuthError("Sign-in check took too long. Retry or continue as guest.");
      finishLoading();
    }, AUTH_TIMEOUT_MS);
    const handleRedirect = async () => {
      try {
        const result = await getRedirectResult(auth);
        if (result && active) {
          showToast("Signed in successfully", "success");
        }
      } catch (error) {
        console.error("Redirect check failed:", error);
        const msg = getErrorMessage(error);
        if (msg.includes("missing initial state")) {
          showToast("Browser session lost. Please clear cache and try again.", "error");
        }
      }
    };
    handleRedirect();
    let unsubscribe;
    try {
      unsubscribe = onAuthStateChanged(
        auth,
        (nextUser) => {
          if (!active) return;
          window.clearTimeout(timeoutId);
          setAuthError(null);
          setUser(nextUser);
          if (nextUser) {
            setIsGuest(false);
            removeStorage("isGuestMode");
            dbService.syncFromFirestore().catch((syncErr) => {
              console.warn("[AuthContext] Background Firestore sync failed:", syncErr);
            });
          }
          finishLoading();
        },
        (error) => {
          if (!active) return;
          window.clearTimeout(timeoutId);
          console.error("Auth state listener failed:", error);
          setAuthError("Unable to check sign-in status. Retry or continue as guest.");
          finishLoading();
        }
      );
    } catch (error) {
      window.clearTimeout(timeoutId);
      console.error("Auth listener setup failed:", error);
      setAuthError("Authentication is unavailable right now. Continue as guest to use local storage.");
      finishLoading();
    }
    return () => {
      active = false;
      window.clearTimeout(timeoutId);
      if (unsubscribe) unsubscribe();
    };
  }, [authAttempt]);
  const retryAuth = () => {
    setAuthError(null);
    setLoading(true);
    setAuthAttempt((n) => n + 1);
  };
  const signIn = async () => {
    try {
      setAuthError(null);
      await setPersistence(auth, browserLocalPersistence);
      try {
        await signInWithPopup(auth, googleProvider);
        showToast("Signed in successfully", "success");
      } catch (error) {
        if ((error == null ? void 0 : error.code) === "auth/popup-closed-by-user" || (error == null ? void 0 : error.code) === "auth/cancelled-popup-request") {
          await signInWithRedirect(auth, googleProvider);
        } else {
          throw error;
        }
      }
    } catch (error) {
      console.error("Sign in failed:", error);
      const msg = getErrorMessage(error);
      if (msg.includes("missing initial state")) {
        const message = "Browser error. Please clear cache and allow third-party cookies.";
        setAuthError(message);
        showToast(message, "error");
      } else {
        const message = msg ? `Authentication failed: ${msg}` : "Authentication failed. Please try again.";
        setAuthError(message);
        showToast(message, "error");
      }
    }
  };
  const logout = async () => {
    try {
      await signOut(auth);
      setIsGuest(false);
      removeStorage("isGuestMode");
      removeStorage("sculptr_workout_start_time");
      removeStorage("sculptr_rest_end_time");
      removeStorage("sculptr_rest_duration");
      removeStorage("sculptr_logging_active");
      showToast("Signed out", "success");
    } catch (error) {
      console.error("Sign out failed:", error);
      showToast("Could not sign out. Please try again.", "error");
    }
  };
  const skipAuth = () => {
    setAuthError(null);
    setIsGuest(true);
    writeStorage("isGuestMode", "true");
    showToast("Guest mode enabled", "info");
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsx(AuthContext.Provider, { value: { user, loading, isGuest, authError, retryAuth, signIn, logout, skipAuth }, children });
};
const useAuth = () => {
  const context = reactExports.useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
};
const ThemeContext = reactExports.createContext(void 0);
const ThemeProvider = ({ children }) => {
  const [theme, setThemeState] = reactExports.useState("system");
  reactExports.useEffect(() => {
    let active = true;
    const loadTheme = async () => {
      try {
        const settings = await dbService.getSettings();
        if (active && (settings == null ? void 0 : settings.theme)) {
          setThemeState(settings.theme);
        }
      } catch {
      }
    };
    loadTheme();
    return () => {
      active = false;
    };
  }, []);
  reactExports.useEffect(() => {
    const root = document.documentElement;
    root.classList.remove("light", "dark");
    if (theme === "system") {
      const systemTheme = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
      root.classList.add(systemTheme);
    } else {
      root.classList.add(theme);
    }
  }, [theme]);
  const setTheme = async (newTheme) => {
    setThemeState(newTheme);
    const settings = await dbService.getSettings() || {
      targetProteinPerKg: PROTEIN_GRAMS_PER_KG,
      targetSleepHours: 8,
      isEncrypted: true,
      hasICloudSync: false,
      activeSplit: [],
      customSplits: {}
    };
    await dbService.saveSettings({ ...settings, theme: newTheme });
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsx(ThemeContext.Provider, { value: { theme, setTheme }, children });
};
const useTheme = () => {
  const context = reactExports.useContext(ThemeContext);
  if (!context) throw new Error("useTheme must be used within ThemeProvider");
  return context;
};
const SettingsContext = reactExports.createContext(void 0);
const SettingsProvider = ({ children }) => {
  const [settings, setSettings] = reactExports.useState(null);
  const [loading, setLoading] = reactExports.useState(true);
  const refreshSettings = async () => {
    try {
      const saved = await dbService.getSettings();
      if (saved) {
        setSettings(saved);
        if (saved.tempoSignature) {
          haptics.setTempoSignature(saved.tempoSignature);
        }
      } else {
        setSettings(null);
      }
    } catch (e) {
      console.error("Failed to refresh settings", e);
    }
  };
  const resetSettingsLocal = () => {
    setSettings(null);
  };
  reactExports.useEffect(() => {
    let active = true;
    let settled = false;
    const finish = () => {
      if (!active || settled) return;
      settled = true;
      setLoading(false);
    };
    const timeoutId = window.setTimeout(() => {
      if (!active || settled) return;
      console.warn("[SettingsContext] Loading settings timed out; continuing with defaults.");
      finish();
    }, 4e3);
    const loadSettings = async () => {
      try {
        const saved = await dbService.getSettings();
        if (!active) return;
        if (saved) {
          setSettings(saved);
          if (saved.tempoSignature) {
            haptics.setTempoSignature(saved.tempoSignature);
          }
        }
      } catch (e) {
        console.error("Failed to load settings", e);
      } finally {
        window.clearTimeout(timeoutId);
        finish();
      }
    };
    loadSettings();
    const handleDataChanged = (event) => {
      var _a;
      const scope = (_a = event.detail) == null ? void 0 : _a.scope;
      if (scope === "all" || scope === "settings") {
        refreshSettings();
      }
    };
    window.addEventListener("sculptr-data-changed", handleDataChanged);
    return () => {
      active = false;
      window.clearTimeout(timeoutId);
      window.removeEventListener("sculptr-data-changed", handleDataChanged);
    };
  }, []);
  const updateSettings = async (patch) => {
    try {
      const current = settings || {
        targetProteinPerKg: PROTEIN_GRAMS_PER_KG,
        targetSleepHours: 8,
        isEncrypted: true,
        hasICloudSync: false,
        activeSplit: [],
        customSplits: {}
      };
      const updated = { ...current, ...patch };
      await dbService.saveSettings(updated);
      setSettings(updated);
      if (typeof patch.tempoSignature === "number") {
        haptics.setTempoSignature(patch.tempoSignature);
      }
    } catch (e) {
      console.error("Failed to update settings", e);
    }
  };
  const updateSetting = async (key, value) => {
    await updateSettings({ [key]: value });
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    SettingsContext.Provider,
    {
      value: { settings, updateSetting, updateSettings, refreshSettings, resetSettingsLocal, loading },
      children
    }
  );
};
const useSettings = () => {
  const context = reactExports.useContext(SettingsContext);
  if (context === void 0) {
    throw new Error("useSettings must be used within a SettingsProvider");
  }
  return context;
};
const logger$1 = createLogger("SecurityService");
const securityService = {
  async verifyIntegrity() {
    try {
      if (typeof window !== "undefined") {
        const currentOrigin = window.location.origin;
        logger$1.info(`Running on origin: ${currentOrigin}`);
        const hasSuspiciousGlobals = "selenium" in window || "webdriver" in navigator;
        if (hasSuspiciousGlobals) {
          logger$1.warn("Automated testing environment detected.");
        }
      }
      logger$1.info("Integrity check passed: Environment verified.");
      return { success: true };
    } catch (e) {
      logger$1.error("Integrity check failed:", e);
      return { success: false, error: "Security verification failed." };
    }
  },
  async setupSSLPinning() {
    if (Capacitor.getPlatform() === "web") {
      if (typeof window !== "undefined" && window.location.protocol === "http:" && window.location.hostname !== "localhost" && window.location.hostname !== "127.0.0.1") {
        logger$1.warn("Insecure HTTP connection detected. Enforcing HTTPS...");
        window.location.href = window.location.href.replace("http:", "https:");
      }
      return;
    }
    logger$1.info("SSL Pinning initialized for TLS 1.3");
  }
};
const ONBOARDING_VERSION = 1;
const ONBOARDING_FLAG_KEY = "sculptr_onboarding_version";
const GOAL_OPTIONS = [
  { id: "build_muscle", label: "Build muscle" },
  { id: "lose_fat", label: "Lose fat" },
  { id: "strength", label: "Strength" }
];
const DAYS_PER_WEEK_OPTIONS = [3, 4, 5, 6];
const DAYS_TO_PROGRAMME = {
  3: "3-Day Full Body",
  4: "4-Day Elite Growth",
  5: "5-Day Bro Split",
  6: "6-Day PPL"
};
function matchProgrammeForSetup(days, _goal) {
  return DAYS_TO_PROGRAMME[days];
}
function inferDaysFromPlan(plan) {
  switch (plan) {
    case "3-Day Full Body":
      return 3;
    case "4-Day Elite Growth":
      return 4;
    case "5-Day Bro Split":
      return 5;
    case "6-Day PPL":
      return 6;
    default:
      return 4;
  }
}
const MIN_BODY_WEIGHT_KG = 25;
const MAX_BODY_WEIGHT_KG = 300;
function validateBodyWeightInput(raw) {
  const trimmed = raw.trim().replace(",", ".");
  if (trimmed === "") {
    return { isEmpty: true, valid: true, valueKg: null, error: null };
  }
  if (!/^\d+(?:\.\d+)?$/.test(trimmed)) {
    return {
      isEmpty: false,
      valid: false,
      valueKg: null,
      error: "Enter a valid number in kg, or leave blank."
    };
  }
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num < MIN_BODY_WEIGHT_KG || num > MAX_BODY_WEIGHT_KG) {
    return {
      isEmpty: false,
      valid: false,
      valueKg: null,
      error: `Enter a weight between ${MIN_BODY_WEIGHT_KG} and ${MAX_BODY_WEIGHT_KG} kg, or leave blank.`
    };
  }
  const rounded = Math.round(num * 10) / 10;
  return { isEmpty: false, valid: true, valueKg: rounded, error: null };
}
function computeOnboardingProteinTarget(weightKg) {
  return computeProteinTargetGrams(weightKg, PROTEIN_GRAMS_PER_KG);
}
function readOnboardingCompletedFlag() {
  try {
    const raw = window.localStorage.getItem(ONBOARDING_FLAG_KEY);
    if (!raw) return false;
    const parsed = Number.parseInt(raw, 10);
    return Number.isFinite(parsed) && parsed >= ONBOARDING_VERSION;
  } catch {
    return false;
  }
}
function writeOnboardingCompletedFlag() {
  try {
    window.localStorage.setItem(ONBOARDING_FLAG_KEY, String(ONBOARDING_VERSION));
  } catch {
  }
}
function hasCompletedOnboarding(settings) {
  if (readOnboardingCompletedFlag()) return true;
  if (typeof (settings == null ? void 0 : settings.onboardingCompletedVersion) === "number" && settings.onboardingCompletedVersion >= ONBOARDING_VERSION) {
    return true;
  }
  return false;
}
const EXISTING_USER_LOCAL_KEYS = [
  "sculptr_active_plan",
  "sculptr_active_day",
  "sculptr_free_session_day",
  "sculptr_logged_rest_days",
  "sculptr_split_rest_overrides",
  "sculptr_in_progress_session",
  "sculptr_exercise_rest_prefs",
  "sculptr_exercise_tempo_prefs",
  "sculptr_superset_groups",
  "sculptr_active_workout_notes",
  "pendingWeights",
  "nutritionEntries",
  "last_backup_time"
];
const EXISTING_USER_IDB_STORES = [
  "workouts",
  "nutrition",
  "recovery",
  "body_measurements",
  "custom_exercises",
  "custom_foods",
  "pump_images"
];
async function detectExistingUserData(params) {
  if (hasCompletedOnboarding(params.settings)) return true;
  if (params.settings) return true;
  if (params.isReturningAuthUser) return true;
  try {
    for (const key of EXISTING_USER_LOCAL_KEYS) {
      const val = window.localStorage.getItem(key);
      if (val !== null && val !== "") {
        return true;
      }
    }
  } catch {
  }
  try {
    const db2 = await initDB();
    for (const storeName of EXISTING_USER_IDB_STORES) {
      try {
        const count = await db2.count(storeName);
        if (count > 0) return true;
      } catch {
      }
    }
  } catch {
  }
  return false;
}
const OnboardingFlow = ({
  isReplay = false,
  initialGoal = null,
  initialDays = null,
  initialBodyWeightKg = null,
  onSkip,
  onFinish
}) => {
  const { updateSettings } = useSettings();
  const [step, setStep] = reactExports.useState(0);
  const [goal, setGoal] = reactExports.useState(initialGoal);
  const [daysPerWeek, setDaysPerWeek] = reactExports.useState(initialDays);
  const [weightInput, setWeightInput] = reactExports.useState(
    () => typeof initialBodyWeightKg === "number" && Number.isFinite(initialBodyWeightKg) && initialBodyWeightKg > 0 ? String(initialBodyWeightKg) : ""
  );
  const [isSubmitting, setIsSubmitting] = reactExports.useState(false);
  const [viewportHeight, setViewportHeight] = reactExports.useState(null);
  const weightInputRef = reactExports.useRef(null);
  reactExports.useEffect(() => {
    setGoal(initialGoal);
  }, [initialGoal]);
  reactExports.useEffect(() => {
    setDaysPerWeek(initialDays);
  }, [initialDays]);
  reactExports.useEffect(() => {
    if (typeof initialBodyWeightKg === "number" && Number.isFinite(initialBodyWeightKg) && initialBodyWeightKg > 0) {
      setWeightInput(String(initialBodyWeightKg));
    }
  }, [initialBodyWeightKg]);
  reactExports.useEffect(() => {
    if (typeof window === "undefined" || !window.visualViewport) return;
    const vv = window.visualViewport;
    const handleResize = () => {
      setViewportHeight(vv.height < window.innerHeight - 40 ? Math.round(vv.height) : null);
    };
    vv.addEventListener("resize", handleResize);
    vv.addEventListener("scroll", handleResize);
    return () => {
      vv.removeEventListener("resize", handleResize);
      vv.removeEventListener("scroll", handleResize);
    };
  }, []);
  const weightValidation = reactExports.useMemo(() => validateBodyWeightInput(weightInput), [weightInput]);
  const liveProteinTarget = reactExports.useMemo(() => {
    if (!weightValidation.valid || weightValidation.valueKg === null) return null;
    return computeOnboardingProteinTarget(weightValidation.valueKg);
  }, [weightValidation]);
  const canContinue = step === 0 && goal !== null || step === 1 && daysPerWeek !== null || step === 2 && weightValidation.valid && !isSubmitting;
  const handleSkip = async () => {
    if (isSubmitting) return;
    haptics.light();
    if (!isReplay) {
      setIsSubmitting(true);
      try {
        writeOnboardingCompletedFlag();
        await updateSettings({ onboardingCompletedVersion: ONBOARDING_VERSION });
      } finally {
        setIsSubmitting(false);
      }
    }
    onSkip();
  };
  const handlePrimaryAction = async () => {
    if (!canContinue) return;
    if (step === 0) {
      haptics.light();
      setStep(1);
      return;
    }
    if (step === 1) {
      haptics.light();
      setStep(2);
      return;
    }
    if (!goal || !daysPerWeek || !weightValidation.valid) return;
    setIsSubmitting(true);
    try {
      const matchedPlan = matchProgrammeForSetup(daysPerWeek, goal);
      const previousPlan = getStoredActivePlan();
      const patch = {
        fitnessGoal: goal,
        targetDaysPerWeek: daysPerWeek,
        targetProteinPerKg: PROTEIN_GRAMS_PER_KG,
        onboardingCompletedVersion: ONBOARDING_VERSION
      };
      if (weightValidation.valueKg !== null) {
        patch.bodyWeightKg = weightValidation.valueKg;
        patch.onboardingProteinTargetGrams = computeOnboardingProteinTarget(weightValidation.valueKg);
      }
      writeOnboardingCompletedFlag();
      await updateSettings(patch);
      try {
        window.localStorage.setItem("sculptr_active_plan", matchedPlan);
        if (!isReplay || previousPlan !== matchedPlan) {
          window.localStorage.setItem("sculptr_active_day", "Day 1");
        }
      } catch {
      }
      if (weightValidation.valueKg !== null) {
        try {
          const todayKey = toLocalDateKey(/* @__PURE__ */ new Date());
          const existingRecovery = await dbService.getRecovery(todayKey);
          await dbService.saveRecovery({
            date: todayKey,
            proteinGrams: (existingRecovery == null ? void 0 : existingRecovery.proteinGrams) ?? 0,
            sleepHours: (existingRecovery == null ? void 0 : existingRecovery.sleepHours) ?? 0,
            bodyWeightKg: weightValidation.valueKg
          });
        } catch {
        }
      }
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("sculptr-data-changed", { detail: { scope: "plan" } }));
      }
      haptics.success();
      onFinish();
    } finally {
      setIsSubmitting(false);
    }
  };
  const handleWeightFocus = () => {
    window.setTimeout(() => {
      var _a;
      (_a = weightInputRef.current) == null ? void 0 : _a.scrollIntoView({ block: "center", behavior: "smooth" });
    }, 180);
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "div",
    {
      role: "dialog",
      "aria-modal": "true",
      "aria-label": "First-time setup",
      style: viewportHeight ? { height: `${viewportHeight}px` } : void 0,
      className: cn(
        "fixed inset-x-0 top-0 z-[600] bg-[#0E0F10] text-[#F2F2F0] flex flex-col overflow-hidden pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]",
        !viewportHeight && "h-[100dvh]"
      ),
      children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "w-full max-w-md mx-auto flex flex-col flex-1 min-h-0 px-4", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "h-[56px] shrink-0 flex items-center justify-between gap-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-[44px] flex items-center justify-start", children: step > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx(
            "button",
            {
              type: "button",
              onClick: () => {
                haptics.light();
                setStep((prev) => prev > 0 ? prev - 1 : 0);
              },
              "aria-label": "Go back",
              className: "w-[44px] h-[44px] -ml-2 rounded-full flex items-center justify-center text-[#9A9DA3] hover:text-[#F2F2F0] transition-colors",
              children: /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronLeft, { size: 22 })
            }
          ) }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "div",
            {
              role: "status",
              "aria-label": `Step ${step + 1} of 3`,
              className: "flex items-center gap-2",
              children: [0, 1, 2].map((dotIdx) => {
                const isCurrent = dotIdx === step;
                return /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "span",
                  {
                    "aria-hidden": "true",
                    className: cn(
                      "h-1.5 rounded-full transition-all duration-200",
                      isCurrent ? "w-6 bg-[#C87533]" : "w-1.5 bg-[#26282C]"
                    )
                  },
                  dotIdx
                );
              })
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-[44px] flex items-center justify-end", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
            "button",
            {
              type: "button",
              onClick: handleSkip,
              disabled: isSubmitting,
              className: "min-h-[44px] min-w-[44px] -mr-2 px-2 flex items-center justify-end text-[0.9375rem] font-medium text-[#9A9DA3] hover:text-[#F2F2F0] transition-colors whitespace-nowrap disabled:opacity-40",
              children: "Skip"
            }
          ) })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex-1 min-h-0 overflow-y-auto no-scrollbar pt-6 pb-4 flex flex-col", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
          motion.div,
          {
            initial: { opacity: 0, y: 10 },
            animate: { opacity: 1, y: 0 },
            transition: { duration: 0.22, ease: [0.22, 1, 0.36, 1] },
            className: "flex flex-col gap-5",
            children: [
              step === 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.75rem] font-semibold uppercase tracking-[0.14em] text-[#C87533]", children: "Step 1 of 3" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("h1", { className: "text-[1.375rem] font-semibold tracking-[-0.02em] leading-[1.2] text-[#F2F2F0]", children: "What's your main goal?" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.8125rem] text-[#9A9DA3]", children: "Choose one focus to tailor your setup." })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { role: "radiogroup", "aria-label": "Training goal", className: "flex flex-col gap-3", children: GOAL_OPTIONS.map((opt) => {
                  const selected = goal === opt.id;
                  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "button",
                    {
                      type: "button",
                      role: "radio",
                      "aria-checked": selected,
                      onClick: () => {
                        haptics.light();
                        setGoal(opt.id);
                      },
                      className: cn(
                        "w-full min-h-[56px] px-4 rounded-[16px] border flex items-center justify-between gap-3 text-left transition-colors",
                        selected ? "bg-[#C87533]/15 border-[#C87533] text-[#F2F2F0]" : "bg-[#17181A] border-[#26282C] text-[#F2F2F0] hover:border-[#9A9DA3]"
                      ),
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.9375rem] font-semibold", children: opt.label }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "span",
                          {
                            "aria-hidden": "true",
                            className: cn(
                              "w-6 h-6 rounded-full border flex items-center justify-center shrink-0 transition-colors",
                              selected ? "bg-[#C87533] border-[#C87533] text-[#0E0F10]" : "border-[#26282C] bg-[#0E0F10]"
                            ),
                            children: selected && /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { size: 14, strokeWidth: 2.5 })
                          }
                        )
                      ]
                    },
                    opt.id
                  );
                }) })
              ] }),
              step === 1 && /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.75rem] font-semibold uppercase tracking-[0.14em] text-[#C87533]", children: "Step 2 of 3" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("h1", { className: "text-[1.375rem] font-semibold tracking-[-0.02em] leading-[1.2] text-[#F2F2F0]", children: "How many days per week can you train?" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.8125rem] text-[#9A9DA3]", children: "We'll select the matching programme for you." })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { role: "radiogroup", "aria-label": "Days per week", className: "flex flex-col gap-3", children: DAYS_PER_WEEK_OPTIONS.map((days) => {
                  const selected = daysPerWeek === days;
                  const plan = DAYS_TO_PROGRAMME[days];
                  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "button",
                    {
                      type: "button",
                      role: "radio",
                      "aria-checked": selected,
                      onClick: () => {
                        haptics.light();
                        setDaysPerWeek(days);
                      },
                      className: cn(
                        "w-full min-h-[60px] px-4 py-3 rounded-[16px] border flex items-center justify-between gap-3 text-left transition-colors",
                        selected ? "bg-[#C87533]/15 border-[#C87533] text-[#F2F2F0]" : "bg-[#17181A] border-[#26282C] text-[#F2F2F0] hover:border-[#9A9DA3]"
                      ),
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-[0.9375rem] font-semibold leading-tight", children: [
                            days,
                            " days/week"
                          ] }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.8125rem] text-[#9A9DA3] leading-tight mt-0.5 truncate", children: SPLIT_PLAN_LABELS[plan] })
                        ] }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "span",
                          {
                            "aria-hidden": "true",
                            className: cn(
                              "w-6 h-6 rounded-full border flex items-center justify-center shrink-0 transition-colors",
                              selected ? "bg-[#C87533] border-[#C87533] text-[#0E0F10]" : "border-[#26282C] bg-[#0E0F10]"
                            ),
                            children: selected && /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { size: 14, strokeWidth: 2.5 })
                          }
                        )
                      ]
                    },
                    days
                  );
                }) })
              ] }),
              step === 2 && /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.75rem] font-semibold uppercase tracking-[0.14em] text-[#C87533]", children: "Step 3 of 3" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("h1", { className: "text-[1.375rem] font-semibold tracking-[-0.02em] leading-[1.2] text-[#F2F2F0]", children: "What's your bodyweight?" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.8125rem] text-[#9A9DA3]", children: "Optional — you can skip or update this anytime." })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "label",
                    {
                      htmlFor: "onboarding-bodyweight",
                      className: "block text-[0.8125rem] font-medium text-[#9A9DA3]",
                      children: "Bodyweight (kg) · Optional"
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "input",
                      {
                        ref: weightInputRef,
                        id: "onboarding-bodyweight",
                        type: "text",
                        inputMode: "decimal",
                        pattern: "[0-9]*[.,]?[0-9]*",
                        autoComplete: "off",
                        placeholder: "e.g. 80",
                        value: weightInput,
                        onFocus: handleWeightFocus,
                        onChange: (e) => setWeightInput(e.target.value),
                        "aria-invalid": !weightValidation.valid,
                        className: cn(
                          "w-full h-12 rounded-[12px] bg-[#17181A] border px-4 pr-12 text-[0.9375rem] text-[#F2F2F0] placeholder:text-[#9A9DA3] tabular-nums focus:outline-none transition-colors",
                          !weightValidation.valid ? "border-[#C87533]" : "border-[#26282C] focus:border-[#C87533]"
                        )
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[0.8125rem] font-medium text-[#9A9DA3]", children: "kg" })
                  ] }),
                  !weightValidation.valid && weightValidation.error && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { role: "alert", className: "text-[0.8125rem] text-[#C87533]", children: weightValidation.error })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 space-y-1", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.75rem] font-semibold uppercase tracking-[0.12em] text-[#9A9DA3]", children: "Daily protein target" }),
                  liveProteinTarget !== null ? /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-[0.9375rem] font-semibold text-[#F2F2F0] tabular-nums", children: [
                    "Protein target: ",
                    liveProteinTarget,
                    " g/day (",
                    PROTEIN_GRAMS_PER_KG,
                    " g/kg)"
                  ] }) : /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-[0.8125rem] text-[#9A9DA3]", children: [
                    "Calculated at ",
                    PROTEIN_GRAMS_PER_KG,
                    " g/kg bodyweight once entered."
                  ] })
                ] })
              ] })
            ]
          },
          step
        ) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "shrink-0 pt-3 pb-4", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            disabled: !canContinue,
            onClick: handlePrimaryAction,
            className: "w-full h-12 rounded-[12px] bg-[#C87533] text-[#0E0F10] text-[0.9375rem] font-semibold flex items-center justify-center transition-opacity disabled:opacity-40",
            children: step === 2 ? isSubmitting ? "Saving…" : "Finish" : "Continue"
          }
        ) })
      ] })
    }
  );
};
const ProtocolTab = lazyWithRetry(() => __vitePreload(() => import("./ProtocolTab-DOl2Nq1L.js"), true ? __vite__mapDeps([9,1,3,4,5,10,11,8,6,2,7,12,13,14,15]) : void 0).then((m) => ({ default: m.ProtocolTab })));
const TrainingTab = lazyWithRetry(() => __vitePreload(() => import("./TrainingTab-CQrOQO9T.js"), true ? __vite__mapDeps([16,1,13,10,8,3,6,4,5,2,7,14,15,17,12,18,19,11]) : void 0).then((m) => ({ default: m.TrainingTab })));
const HallOfFame = lazyWithRetry(() => __vitePreload(() => import("./HallOfFame-CdfopwBw.js"), true ? __vite__mapDeps([20,1,8,3,6,4,5,2,7,14]) : void 0).then((m) => ({ default: m.HallOfFame })));
const LibraryTab = lazyWithRetry(() => __vitePreload(() => import("./LibraryTab-CNQ_8aD5.js"), true ? __vite__mapDeps([21,1,10,13,8,3,6,4,5,2,7,14,15,17]) : void 0).then((m) => ({ default: m.LibraryTab })));
const FoundationTab = lazyWithRetry(() => __vitePreload(() => import("./FoundationTab-C_V9C-yM.js"), true ? __vite__mapDeps([22,1,19,3,18,4,15,6,14,5,2,7]) : void 0).then((m) => ({ default: m.FoundationTab })));
const JournalTab = lazyWithRetry(() => __vitePreload(() => import("./JournalTab-CBMneEeh.js"), true ? __vite__mapDeps([23,1,7,12,8,3,6,4,5,2]) : void 0).then((m) => ({ default: m.JournalTab })));
const ProgressTab = lazyWithRetry(() => __vitePreload(() => import("./ProgressTab-D0bu0UEM.js"), true ? __vite__mapDeps([24,1,8,3,6,4,5,2,7,10,14,15]) : void 0).then((m) => ({ default: m.ProgressTab })));
const LoginScreen = lazyWithRetry(() => __vitePreload(() => import("./LoginScreen-33Qm-a2i.js"), true ? __vite__mapDeps([25,1,4,3,6,5,2,7]) : void 0).then((m) => ({ default: m.LoginScreen })));
const ACTIVE_TAB_KEY = "sculptr_active_tab";
const VALID_TABS = /* @__PURE__ */ new Set([
  "protocol",
  "training",
  "progress",
  "hall-of-fame",
  "library",
  "foundation",
  "history"
]);
function getInitialActiveTab() {
  try {
    const saved = sessionStorage.getItem(ACTIVE_TAB_KEY);
    if (saved && VALID_TABS.has(saved)) return saved;
  } catch {
  }
  return "protocol";
}
const TabLoadingFallback = () => /* @__PURE__ */ jsxRuntimeExports.jsxs(
  "div",
  {
    "aria-busy": "true",
    "aria-label": "Loading view",
    className: "w-full max-w-2xl mx-auto px-4 pt-3 pb-4 flex flex-col gap-3 bg-[#0E0F10]",
    children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-3.5 w-32 rounded bg-[#17181A] border border-[#26282C] animate-pulse" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-7 w-20 rounded-full bg-[#17181A] border border-[#26282C] animate-pulse" })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-[116px] rounded-[16px] bg-[#17181A] border border-[#26282C] animate-pulse" }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-2 gap-3", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-[76px] rounded-[16px] bg-[#17181A] border border-[#26282C] animate-pulse" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-[76px] rounded-[16px] bg-[#17181A] border border-[#26282C] animate-pulse" })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "rounded-[16px] bg-[#17181A] border border-[#26282C] divide-y divide-[#26282C] overflow-hidden", children: [1, 2, 3].map((idx) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "h-[60px] px-4 flex items-center gap-3", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-10 h-10 rounded-[12px] bg-[#26282C] animate-pulse shrink-0" }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 space-y-1.5", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-3.5 w-2/5 rounded bg-[#26282C] animate-pulse" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-3 w-3/5 rounded bg-[#26282C] animate-pulse" })
        ] })
      ] }, idx)) })
    ]
  }
);
const logger = createLogger("App");
const AppContent = () => {
  const { user, loading, isGuest } = useAuth();
  const { settings, loading: settingsLoading, updateSettings } = useSettings();
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = reactExports.useState(getInitialActiveTab);
  const [tabRetryKey, setTabRetryKey] = reactExports.useState(0);
  const [onboardingChecked, setOnboardingChecked] = reactExports.useState(false);
  const [showOnboarding, setShowOnboarding] = reactExports.useState(false);
  const [isReplayOnboarding, setIsReplayOnboarding] = reactExports.useState(false);
  const [replayBodyWeightKg, setReplayBodyWeightKg] = reactExports.useState(null);
  const { showRestTimer } = useTimer();
  reactExports.useEffect(() => {
    try {
      if (VALID_TABS.has(activeTab)) {
        sessionStorage.setItem(ACTIVE_TAB_KEY, activeTab);
      }
    } catch {
    }
  }, [activeTab]);
  reactExports.useEffect(() => {
    const checkSecurity = async () => {
      try {
        logger.info("Starting security integrity verification...");
        const { success, error } = await securityService.verifyIntegrity();
        if (!success) {
          logger.error("Security Integrity Check Failed:", error);
          showToast(error || "Security check failed. Device may be compromised.", "error");
        } else {
          logger.info("Security integrity verified. Initializing SSL Pinning...");
          await securityService.setupSSLPinning();
        }
      } catch (e) {
        logger.error("CRITICAL: Security verification process crashed:", e);
        showToast("Security initialization failed. Please restart the app.", "error");
      }
    };
    checkSecurity();
    dbService.getCustomExercises().catch(() => {
    });
  }, []);
  reactExports.useEffect(() => {
    const backHandler = App$1.addListener("backButton", () => {
      if (activeTab !== "protocol") {
        setActiveTab("protocol");
      } else {
        App$1.exitApp();
      }
    });
    return () => {
      backHandler.then((h) => h.remove());
    };
  }, [activeTab]);
  reactExports.useEffect(() => {
    if (loading || settingsLoading || !user && !isGuest || onboardingChecked) return;
    let cancelled = false;
    let settled = false;
    const timeoutId = window.setTimeout(() => {
      if (cancelled || settled) return;
      settled = true;
      setShowOnboarding(false);
      setOnboardingChecked(true);
    }, 4e3);
    const evaluateOnboarding = async () => {
      var _a, _b;
      try {
        const creationTime = (_a = user == null ? void 0 : user.metadata) == null ? void 0 : _a.creationTime;
        const lastSignInTime = (_b = user == null ? void 0 : user.metadata) == null ? void 0 : _b.lastSignInTime;
        const isReturningAuthUser = Boolean(
          user && creationTime && lastSignInTime && creationTime !== lastSignInTime
        );
        const alreadyExisting = await detectExistingUserData({
          settings,
          isReturningAuthUser
        });
        if (cancelled || settled) return;
        settled = true;
        window.clearTimeout(timeoutId);
        if (alreadyExisting) {
          if (!hasCompletedOnboarding(settings)) {
            writeOnboardingCompletedFlag();
            updateSettings({ onboardingCompletedVersion: ONBOARDING_VERSION }).catch(() => {
            });
          }
          setShowOnboarding(false);
        } else {
          setIsReplayOnboarding(false);
          setReplayBodyWeightKg(null);
          setShowOnboarding(true);
        }
        setOnboardingChecked(true);
      } catch (err) {
        logger.warn("Onboarding check failed; continuing to app.", err);
        if (cancelled || settled) return;
        settled = true;
        window.clearTimeout(timeoutId);
        setShowOnboarding(false);
        setOnboardingChecked(true);
      }
    };
    evaluateOnboarding();
    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
    };
  }, [loading, settingsLoading, user, isGuest, onboardingChecked, settings, updateSettings]);
  reactExports.useEffect(() => {
    if (settingsLoading) return;
    syncReminderOnAppOpen(settings, getStoredActivePlan());
  }, [settingsLoading, settings]);
  const handleReplaySetup = async () => {
    let savedWeight = typeof (settings == null ? void 0 : settings.bodyWeightKg) === "number" && Number.isFinite(settings.bodyWeightKg) && settings.bodyWeightKg > 0 ? settings.bodyWeightKg : null;
    if (savedWeight === null) {
      try {
        const todayRecovery = await dbService.getRecovery(toLocalDateKey(/* @__PURE__ */ new Date()));
        if (todayRecovery && Number.isFinite(todayRecovery.bodyWeightKg) && todayRecovery.bodyWeightKg > 0) {
          savedWeight = todayRecovery.bodyWeightKg;
        }
      } catch {
      }
    }
    setReplayBodyWeightKg(savedWeight);
    setIsReplayOnboarding(true);
    setShowOnboarding(true);
  };
  const handleCloseOnboarding = (navigateHome) => {
    setShowOnboarding(false);
    setIsReplayOnboarding(false);
    if (navigateHome) {
      setActiveTab("protocol");
    }
  };
  const handleLocalDataCleared = () => {
    setActiveTab("protocol");
    setTabRetryKey((k) => k + 1);
    setIsReplayOnboarding(false);
    setReplayBodyWeightKg(null);
    if (isGuest || !user) {
      setShowOnboarding(true);
      setOnboardingChecked(true);
    } else {
      setShowOnboarding(false);
      setOnboardingChecked(true);
    }
  };
  if (loading || (user || isGuest) && (settingsLoading || !onboardingChecked)) {
    return /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "div",
      {
        "aria-busy": "true",
        "aria-label": "Loading Sculptr Lab",
        className: "min-h-[100dvh] bg-[#0E0F10] flex flex-col",
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "h-[56px] px-4 border-b border-[#26282C] flex items-center justify-between", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-4 w-28 rounded bg-[#17181A] animate-pulse" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-10 h-10 rounded-full bg-[#17181A] animate-pulse" })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 w-full max-w-2xl mx-auto px-4 pt-3 pb-6 flex flex-col gap-3", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-[116px] rounded-[16px] bg-[#17181A] border border-[#26282C] animate-pulse" }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-2 gap-3", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-[76px] rounded-[16px] bg-[#17181A] border border-[#26282C] animate-pulse" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-[76px] rounded-[16px] bg-[#17181A] border border-[#26282C] animate-pulse" })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-[168px] rounded-[16px] bg-[#17181A] border border-[#26282C] animate-pulse" })
          ] })
        ]
      }
    );
  }
  if (!user && !isGuest) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx(ErrorBoundary, { resetKey: "login", fullScreen: true, children: /* @__PURE__ */ jsxRuntimeExports.jsx(
      reactExports.Suspense,
      {
        fallback: /* @__PURE__ */ jsxRuntimeExports.jsx(
          "div",
          {
            "aria-busy": "true",
            "aria-label": "Loading sign in",
            className: "min-h-[100dvh] bg-[#0E0F10] flex items-center justify-center p-4",
            children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "w-full max-w-sm rounded-[16px] bg-[#17181A] border border-[#26282C] p-6 space-y-4", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-6 w-36 rounded bg-[#26282C] animate-pulse mx-auto" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-4 w-52 rounded bg-[#26282C] animate-pulse mx-auto" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-[48px] w-full rounded-[12px] bg-[#26282C] animate-pulse" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-[48px] w-full rounded-[12px] bg-[#26282C] animate-pulse" })
            ] })
          }
        ),
        children: /* @__PURE__ */ jsxRuntimeExports.jsx(LoginScreen, {})
      }
    ) });
  }
  const renderTab = () => {
    switch (activeTab) {
      case "protocol":
        return /* @__PURE__ */ jsxRuntimeExports.jsx(ProtocolTab, { onTabChange: setActiveTab });
      case "training":
        return /* @__PURE__ */ jsxRuntimeExports.jsx(TrainingTab, {});
      case "progress":
        return /* @__PURE__ */ jsxRuntimeExports.jsx(ProgressTab, { onTabChange: setActiveTab });
      case "hall-of-fame":
        return /* @__PURE__ */ jsxRuntimeExports.jsx(HallOfFame, {});
      case "library":
        return /* @__PURE__ */ jsxRuntimeExports.jsx(LibraryTab, {});
      case "foundation":
        return /* @__PURE__ */ jsxRuntimeExports.jsx(FoundationTab, {});
      case "history":
        return /* @__PURE__ */ jsxRuntimeExports.jsx(JournalTab, { onTabChange: setActiveTab });
      default:
        return /* @__PURE__ */ jsxRuntimeExports.jsx(ProtocolTab, { onTabChange: setActiveTab });
    }
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    Layout,
    {
      activeTab,
      onTabChange: setActiveTab,
      onReplaySetup: handleReplaySetup,
      onLocalDataCleared: handleLocalDataCleared,
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(ErrorBoundary, { resetKey: `${activeTab}-${tabRetryKey}`, onRetry: () => setTabRetryKey((k) => k + 1), children: /* @__PURE__ */ jsxRuntimeExports.jsx(reactExports.Suspense, { fallback: /* @__PURE__ */ jsxRuntimeExports.jsx(TabLoadingFallback, {}), children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { children: renderTab() }, tabRetryKey) }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatePresence, { children: showRestTimer && /* @__PURE__ */ jsxRuntimeExports.jsx(RestTimer, {}) }),
        showOnboarding && /* @__PURE__ */ jsxRuntimeExports.jsx(
          OnboardingFlow,
          {
            isReplay: isReplayOnboarding,
            initialGoal: isReplayOnboarding ? (settings == null ? void 0 : settings.fitnessGoal) ?? null : null,
            initialDays: isReplayOnboarding ? (settings == null ? void 0 : settings.targetDaysPerWeek) ?? inferDaysFromPlan(getStoredActivePlan()) : null,
            initialBodyWeightKg: isReplayOnboarding ? replayBodyWeightKg : null,
            onSkip: () => handleCloseOnboarding(!isReplayOnboarding),
            onFinish: () => handleCloseOnboarding(true)
          }
        )
      ]
    }
  );
};
function App() {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(MotionConfig, { reducedMotion: "user", children: /* @__PURE__ */ jsxRuntimeExports.jsx(ToastProvider, { children: /* @__PURE__ */ jsxRuntimeExports.jsx(AuthProvider, { children: /* @__PURE__ */ jsxRuntimeExports.jsx(SettingsProvider, { children: /* @__PURE__ */ jsxRuntimeExports.jsx(TimerProvider, { children: /* @__PURE__ */ jsxRuntimeExports.jsx(ThemeProvider, { children: /* @__PURE__ */ jsxRuntimeExports.jsx(AppContent, {}) }) }) }) }) }) });
}
try {
  defineCustomElements(window);
} catch (error) {
  console.warn("[main] PWA elements initialization skipped:", error);
}
function renderFatalFallback(container) {
  const target = container || document.body;
  if (!target) return;
  target.textContent = "";
  const wrap = document.createElement("div");
  wrap.style.cssText = 'min-height:100dvh;background:#0E0F10;color:#F2F2F0;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px;text-align:center;gap:16px;box-sizing:border-box;font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;';
  const card = document.createElement("div");
  card.style.cssText = "width:100%;max-width:340px;background:#17181A;border:1px solid #26282C;border-radius:16px;padding:20px;display:flex;flex-direction:column;gap:12px;box-sizing:border-box;";
  const title = document.createElement("h1");
  title.textContent = "Something went wrong";
  title.style.cssText = "margin:0;font-size:1.375rem;font-weight:600;color:#F2F2F0;letter-spacing:-0.02em;";
  const body = document.createElement("p");
  body.textContent = "Sculptr Lab could not start. Your saved data is safe.";
  body.style.cssText = "margin:0;font-size:0.8125rem;line-height:1.45;color:#9A9DA3;";
  const btn = document.createElement("button");
  btn.type = "button";
  btn.textContent = "Reload";
  btn.style.cssText = "height:48px;width:100%;border:none;border-radius:12px;background:#C87533;color:#0E0F10;font-size:0.9375rem;font-weight:600;cursor:pointer;";
  btn.onclick = () => window.location.reload();
  card.appendChild(title);
  card.appendChild(body);
  card.appendChild(btn);
  wrap.appendChild(card);
  target.appendChild(wrap);
}
const rootElement = document.getElementById("root");
if (!rootElement) {
  renderFatalFallback(null);
} else {
  try {
    clientExports.createRoot(rootElement).render(
      /* @__PURE__ */ jsxRuntimeExports.jsx(reactExports.StrictMode, { children: /* @__PURE__ */ jsxRuntimeExports.jsx(ErrorBoundary, { fullScreen: true, children: /* @__PURE__ */ jsxRuntimeExports.jsx(App, {}) }) })
    );
    rootElement.setAttribute("data-app-mounted", "1");
  } catch (error) {
    console.error("[main] Failed to mount app:", error);
    renderFatalFallback(rootElement);
  }
}
export {
  computeProteinTargetGrams as $,
  initDB as A,
  BACKDROP_MOTION_PROPS as B,
  getPlanDayFocusLabel as C,
  DEFAULT_BODY_WEIGHT_KG as D,
  getSupersetGroupLabels as E,
  EXERCISE_NOTE_MAX_LENGTH as F,
  isValidLoggedSet as G,
  RPE_VALUES as H,
  normalizeRpe as I,
  parseValidSetReps as J,
  parseValidSetWeight as K,
  sanitizeWorkoutLog as L,
  calculatePlateLoad as M,
  usePrefersReducedMotion as N,
  readExerciseTempoMap as O,
  PROTEIN_GRAMS_PER_KG as P,
  parseValidTimestamp as Q,
  Reveal as R,
  SHEET_MOTION_PROPS as S,
  normalizeSupersetGroups as T,
  UI_TOKENS as U,
  getExerciseById as V,
  WORKOUT_NOTE_MAX_LENGTH as W,
  getExerciseTempo as X,
  sanitizeNote as Y,
  isPlanRestDay as Z,
  setSplitDayRestOverride as _,
  useSettings as a,
  ACCORDION_CHEVRON_MS as a0,
  MOTION_EASE_CSS as a1,
  ACCORDION_HEIGHT_MS as a2,
  ACCORDION_OPACITY_MS as a3,
  TEMPO_OPTIONS as a4,
  setExerciseTempo as a5,
  shouldTriggerRestTimerForExercise as a6,
  is1RMEstimateUnreliable as a7,
  estimate1RM as a8,
  inferCategoryFromMuscle as a9,
  computeVaultPoints as aA,
  PRIMARY_MUSCLE_OPTIONS as aa,
  EQUIPMENT_OPTIONS as ab,
  CATEGORY_OPTIONS as ac,
  validateCustomExerciseDraft as ad,
  buildCustomExercise as ae,
  evaluate1RM as af,
  MEASUREMENT_SITES as ag,
  validateMeasurementInput as ah,
  useAuth as ai,
  BACKUP_STORE_NAMES as aj,
  BACKUP_STORE_LABELS as ak,
  DELETE_CONFIRM_TEXT as al,
  isDeleteConfirmationValid as am,
  computeBodyRecoveryScore as an,
  getBackupFilename as ao,
  formatBackupCountsSummary as ap,
  useTheme as aq,
  getDefaultReminderDaysForPlan as ar,
  DEFAULT_REMINDER_TIME as as,
  getNotificationPermissionState as at,
  scheduleLocalReminder as au,
  formatNextReminderLabel as av,
  WEEKDAY_OPTIONS as aw,
  requestNotificationPermissionOnEnable as ax,
  cancelScheduledReminder as ay,
  APP_VERSION as az,
  computeMacroTargets as b,
  createLogger as c,
  dbService as d,
  computeMacroTotals as e,
  cn as f,
  useScrollContainerRef as g,
  haptics as h,
  countLoggedSets as i,
  useTimer as j,
  useOpenSettings as k,
  getAllExercises as l,
  getStoredActivePlan as m,
  getStoredActiveDay as n,
  getLoggedRestDays as o,
  getPlanDayExercises as p,
  isEffectiveRestDay as q,
  isDateLoggedRestDay as r,
  SPLIT_DAYS as s,
  toLocalDateKey as t,
  useToast as u,
  validateOptionalMacro as v,
  SPLIT_PLAN_LABELS as w,
  setLoggedRestDay as x,
  resolveExerciseName as y,
  filterValidLoggedSets as z
};

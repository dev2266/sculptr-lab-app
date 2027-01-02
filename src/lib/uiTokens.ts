/**
 * Shared mobile-compact layout, touch-target & Apple Liquid Glass tokens.
 * Reuses the single set of CSS glass utilities from src/index.css:
 * .glass, .glass-card, .glass-lite, .glass-strong, .glass-chip, .glass-input,
 * .glass-input-opaque, .glass-dense, .glass-primary-cta, .glass-press.
 */
export const UI_TOKENS = {
  /** Responsive container: 16px sides on mobile, 24px on tablet/desktop (max-w 1180px). */
  pageShell:
    'w-full max-w-2xl md:max-w-3xl lg:max-w-[1180px] box-border mx-auto px-4 md:px-6 pt-3 pb-6 flex flex-col gap-3 sm:gap-4',
  /** Root floating card (radius 20px, composite blur + specular edge). */
  card: 'glass-card rounded-[20px]',
  /** Repeated row/card or nested panel inside cards/sheets (no backdrop-filter). */
  cardLite: 'glass-lite rounded-[20px]',
  /** Dense numeric/form/log surface (zero blur + high-contrast interior). */
  cardDense: 'glass-dense rounded-[20px]',
  /** Nested inset panel inside an already-blurred card or sheet (14px radius, no blur). */
  cardNested: 'glass-lite rounded-[14px]',
  /** Standard interactive small glass surface (radius 14px). */
  controlCard: 'glass rounded-[14px] glass-press',
  /** Nested interactive control inside a blurred surface (radius 14px, no blur). */
  controlNested: 'glass-lite rounded-[14px] glass-press',
  /** Bottom sheet / floating modal container (radius 24px, strong composite glass). */
  sheet: 'glass-strong rounded-t-[24px] sm:rounded-[24px]',
  /** Centered dialog container (radius 24px, strong composite glass). */
  dialog: 'glass-strong rounded-[24px]',
  /** Sticky / floating bar (header, nav, rest timer, sticky CTA bar). */
  bar: 'glass-strong',
  /** Standard card padding (14px mobile, 16px tablet, 20px desktop). */
  cardPad: 'p-3.5 sm:p-4 lg:p-5',
  /** Primary thumb-reach CTA (44px mobile, 48px sm+, copper gradient #E8964F -> #C87533). */
  primaryBtn:
    'h-[44px] sm:h-[48px] glass-primary-cta glass-press rounded-[14px] text-[14px] sm:text-[15px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer',
  /** Secondary root glass button (44px mobile, 48px sm+, 14px radius). */
  secondaryBtn:
    'h-[44px] sm:h-[48px] glass glass-press rounded-[14px] text-[14px] sm:text-[15px] font-medium text-[#F2F2F0] inline-flex items-center justify-center gap-2 cursor-pointer',
  /** Secondary nested button inside a card/sheet/modal (44px mobile, 48px sm+, no nested blur). */
  secondaryBtnNested:
    'h-[44px] sm:h-[48px] glass-lite glass-press rounded-[14px] text-[14px] sm:text-[15px] font-medium text-[#F2F2F0] inline-flex items-center justify-center gap-2 cursor-pointer',
  /** Bottom safe-padding tokens: nav + safe-area + 24px (+ sticky bar / FAB where present). */
  bottomPadNav: 'pb-[var(--bottom-safe-pad)]',
  bottomPadStickyBar: 'pb-[calc(var(--sticky-cta-h)+24px)] lg:pb-6',
  bottomPadFab: 'pb-[calc(var(--fab-h)+24px)]',
  /** Pill chip / filter tab (34px mobile, 44px sm+ desktop; hitY expands touch height >=44px). */
  chip:
    "relative after:content-[''] after:absolute after:-inset-y-2 after:-inset-x-0.5 min-h-[34px] h-[34px] sm:min-h-[44px] sm:h-[44px] px-3 sm:px-3.5 rounded-full glass-chip glass-press text-[12px] sm:text-[13px] font-medium text-[#C9CED6] hover:text-[#F2F2F0] inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer",
  /** Glass input / select / search field (44px mobile, 48px sm+, 14px radius). */
  input:
    'h-[44px] sm:h-[48px] glass-input rounded-[14px] px-3 sm:px-3.5 text-[15px] text-[#F2F2F0] placeholder:text-[#AEB4BD] focus:outline-none',
  /** Crisp numeric/dense input (44px mobile, 48px sm+, zero blur, 14px radius). */
  inputOpaque:
    'h-[44px] sm:h-[48px] glass-input-opaque rounded-[14px] px-3 sm:px-3.5 text-[15px] text-[#F2F2F0] placeholder:text-[#AEB4BD] focus:outline-none',
  /** Glass circle icon button (40px mobile + 44px hit box, 44px sm+). */
  iconCircle:
    "relative after:content-[''] after:absolute after:-inset-1 w-[40px] h-[40px] min-w-[40px] min-h-[40px] sm:w-[44px] sm:h-[44px] sm:min-w-[44px] sm:min-h-[44px] rounded-full glass glass-press text-[#F2F2F0] inline-flex items-center justify-center shrink-0 cursor-pointer",
  /** Nested circle icon button inside a glass bar/sheet/card (40px mobile + 44px hit box, 44px sm+, no blur). */
  iconCircleNested:
    "relative after:content-[''] after:absolute after:-inset-1 w-[40px] h-[40px] min-w-[40px] min-h-[40px] sm:w-[44px] sm:h-[44px] sm:min-w-[44px] sm:min-h-[44px] rounded-full glass-lite glass-press text-[#F2F2F0] inline-flex items-center justify-center shrink-0 cursor-pointer",
  /** Liquid Glass segmented pill overlay (36px mobile, 44px sm+). */
  glassSegmentBar:
    'inline-flex items-center min-h-[36px] h-[36px] sm:min-h-[44px] sm:h-[44px] p-1 gap-1 rounded-full glass',
  /** Liquid Glass icon button overlay inside media (44x44px hit target without breaking absolute positioning). */
  glassIconBtn:
    'w-[44px] h-[44px] min-w-[44px] min-h-[44px] rounded-full glass glass-press text-[#F2F2F0] hover:text-white inline-flex items-center justify-center cursor-pointer',
  /** Liquid Glass pill button overlay inside media (34px mobile, 44px sm+). */
  glassPillBtn:
    'min-h-[34px] h-[34px] sm:min-h-[44px] sm:h-[44px] px-3 sm:px-3.5 rounded-full glass glass-press text-[12px] sm:text-[13px] font-semibold text-[#F2F2F0] hover:text-white inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer',
  /** Liquid Glass status badge overlay inside media (non-interactive). */
  glassBadge:
    'h-[26px] sm:h-[28px] px-2.5 rounded-full glass inline-flex items-center text-[11px] sm:text-[12px] font-medium text-[#F2F2F0]',
  /** Subtle drag handle centered at top of bottom sheets. */
  sheetHandle: 'w-9 h-1 rounded-full bg-white/25 mx-auto mt-2.5 mb-1 shrink-0',
  /** Invisible hit-area expander for horizontal chips/tabs -> >=44px tall. */
  hitY: "relative after:content-[''] after:absolute after:-inset-y-2.5 after:-inset-x-0.5",
  /** Invisible hit-area expander without setting position: relative (safe for absolute elements). */
  hitYAbs: "after:content-[''] after:absolute after:-inset-y-2.5 after:-inset-x-0.5",
  /** Invisible hit-area expander for 32x32 icon buttons -> 44x44px. */
  hit32: "relative after:content-[''] after:absolute after:-inset-1.5",
  /** Invisible hit-area expander for 36x36 buttons -> 44x44px. */
  hit36: "relative after:content-[''] after:absolute after:-inset-1",
  /** Compact list row (50px mobile, 60px sm+). */
  listRow: 'min-h-[50px] sm:min-h-[60px] px-3.5 sm:px-4 py-2 sm:py-2.5 flex items-center justify-between gap-2.5 sm:gap-3 text-left transition-colors',
  /** Sticky bottom footer inside full-screen overlays / sheets (no extra blur inside already blurred sheets). */
  sheetFooter:
    'shrink-0 px-4 pt-2.5 sm:pt-3 pb-[max(env(safe-area-inset-bottom),12px)] bg-white/[0.04] border-t border-white/[0.14]',
  /** Fixed glass thumb-reach primary CTA bar sitting above the bottom nav + active rest timer. */
  navBottomBar:
    'fixed left-0 right-0 bottom-[calc(var(--nav-h)+env(safe-area-inset-bottom)+var(--rest-bar-offset,0px))] z-40 px-4 py-2 sm:py-2.5 glass-strong rounded-t-[20px] rounded-b-none border-x-0 border-b-0 border-t border-white/[0.18] shadow-[0_-10px_28px_rgba(0,0,0,0.45)]',
} as const;

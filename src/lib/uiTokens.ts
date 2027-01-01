/**
 * Shared mobile-compact layout, touch-target & Apple Liquid Glass tokens.
 * Reuses the single set of CSS glass utilities from src/index.css:
 * .glass, .glass-card, .glass-lite, .glass-strong, .glass-chip, .glass-input,
 * .glass-input-opaque, .glass-dense, .glass-primary-cta, .glass-press.
 */
export const UI_TOKENS = {
  /** Responsive container: 16px sides on mobile, 24px on tablet/desktop (max-w 1240px). */
  pageShell:
    'w-full max-w-2xl md:max-w-3xl lg:max-w-[1240px] box-border mx-auto px-4 md:px-6 pt-2 pb-3 flex flex-col gap-3',
  /** Root floating card (radius 20px, composite blur + specular edge). */
  card: 'glass-card rounded-[20px]',
  /** Repeated row/card or nested panel inside cards/sheets (no backdrop-filter). */
  cardLite: 'glass-lite rounded-[20px]',
  /** Dense numeric/form/log surface (zero blur + dark high-contrast interior). */
  cardDense: 'glass-dense rounded-[20px]',
  /** Nested inset panel inside an already-blurred card or sheet (16px radius, no blur). */
  cardNested: 'glass-lite rounded-[16px]',
  /** Standard interactive small glass surface (radius 16px). */
  controlCard: 'glass rounded-[16px] glass-press',
  /** Nested interactive control inside a blurred surface (radius 16px, no blur). */
  controlNested: 'glass-lite rounded-[16px] glass-press',
  /** Bottom sheet / floating modal container (radius 24px, strong 0.82 composite glass). */
  sheet: 'glass-strong rounded-t-[24px] sm:rounded-[24px]',
  /** Centered dialog container (radius 24px, strong 0.82 composite glass). */
  dialog: 'glass-strong rounded-[24px]',
  /** Sticky / floating bar (header, nav, rest timer, sticky CTA bar). */
  bar: 'glass-strong',
  /** Standard card padding (16px). */
  cardPad: 'p-4',
  /** Primary thumb-reach CTA (48px solid copper #C87533 with #0E0F10 text + top specular highlight). */
  primaryBtn:
    'h-[48px] glass-primary-cta glass-press rounded-[16px] text-[15px] font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-40 cursor-pointer',
  /** Secondary root glass button (48px, 16px radius). */
  secondaryBtn:
    'h-[48px] glass glass-press rounded-[16px] text-[15px] font-medium text-[#F2F2F0] inline-flex items-center justify-center gap-2 disabled:opacity-40 cursor-pointer',
  /** Secondary nested button inside a card/sheet/modal (48px, no nested blur). */
  secondaryBtnNested:
    'h-[48px] glass-lite glass-press rounded-[16px] text-[15px] font-medium text-[#F2F2F0] inline-flex items-center justify-center gap-2 disabled:opacity-40 cursor-pointer',
  /** Pill chip / filter tab (44px hit height, automatically unblurred when nested). */
  chip:
    'min-h-[44px] h-[44px] px-3.5 rounded-full glass-chip glass-press text-[13px] font-medium text-[#AEB4BD] hover:text-[#F2F2F0] inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer',
  /** Glass input / select / search field (48px, 16px radius, auto-unblurred when nested). */
  input:
    'h-[48px] glass-input rounded-[16px] px-3 text-[15px] text-[#F2F2F0] placeholder:text-[#AEB4BD] focus:outline-none',
  /** Opaque-dark crisp numeric/dense input (zero blur, 16px radius). */
  inputOpaque:
    'h-[48px] glass-input-opaque rounded-[16px] px-3 text-[15px] text-[#F2F2F0] placeholder:text-[#AEB4BD] focus:outline-none',
  /** Glass circle icon button (44x44). */
  iconCircle:
    'w-[44px] h-[44px] min-w-[44px] min-h-[44px] rounded-full glass glass-press text-[#F2F2F0] inline-flex items-center justify-center shrink-0 cursor-pointer',
  /** Nested circle icon button inside a glass bar/sheet/card (no blur). */
  iconCircleNested:
    'w-[44px] h-[44px] min-w-[44px] min-h-[44px] rounded-full glass-lite glass-press text-[#F2F2F0] inline-flex items-center justify-center shrink-0 cursor-pointer',
  /** Liquid Glass segmented pill overlay (e.g., Front | Back, Movement | Muscles). */
  glassSegmentBar:
    'inline-flex items-center min-h-[44px] h-[44px] p-1 gap-1 rounded-full glass',
  /** Liquid Glass icon button overlay inside media (44x44 glass circle). */
  glassIconBtn:
    'w-[44px] h-[44px] min-w-[44px] min-h-[44px] rounded-full glass glass-press text-[#F2F2F0] hover:text-white inline-flex items-center justify-center disabled:opacity-40 cursor-pointer',
  /** Liquid Glass pill button overlay inside media (min-h 44px). */
  glassPillBtn:
    'min-h-[44px] h-[44px] px-3.5 rounded-full glass glass-press text-[13px] font-semibold text-[#F2F2F0] hover:text-white inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer',
  /** Liquid Glass status badge overlay inside media (non-interactive). */
  glassBadge:
    'h-[28px] px-2.5 rounded-full glass inline-flex items-center text-[12px] font-medium text-[#F2F2F0]',
  /** Subtle drag handle centered at top of bottom sheets. */
  sheetHandle: 'w-9 h-1 rounded-full bg-white/25 mx-auto mt-2.5 mb-1 shrink-0',
  /** Invisible hit-area expander for horizontal chips/tabs -> >=44px tall. */
  hitY: "relative after:content-[''] after:absolute after:-inset-y-2 after:-inset-x-0.5",
  /** Invisible hit-area expander for 32x32 icon buttons -> 44x44px. */
  hit32: "relative after:content-[''] after:absolute after:-inset-1.5",
  /** Invisible hit-area expander for 36x36 buttons -> 44x44px. */
  hit36: "relative after:content-[''] after:absolute after:-inset-1",
  /** Compact list row (56-64px single-row height). */
  listRow: 'min-h-[56px] max-h-[64px] px-4 py-2 flex items-center justify-between gap-2.5 text-left transition-colors',
  /** Sticky bottom footer inside full-screen overlays / sheets (no extra blur inside already blurred sheets). */
  sheetFooter:
    'shrink-0 px-4 pt-2.5 pb-[max(env(safe-area-inset-bottom),12px)] bg-white/[0.04] border-t border-white/[0.14]',
  /** Fixed glass thumb-reach primary CTA bar sitting above the 64px bottom nav + active rest timer. */
  navBottomBar:
    'fixed left-0 right-0 bottom-[calc(64px+env(safe-area-inset-bottom)+var(--rest-bar-offset,0px))] z-40 px-4 py-2 glass-strong rounded-t-[20px] rounded-b-none border-x-0 border-b-0',
} as const;

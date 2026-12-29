/**
 * Shared mobile-compact layout & touch-target tokens.
 * Keeps visual chrome compact (e.g., h-8 chips/glass overlays) while
 * ensuring >=44×44px interactive hit areas via invisible pseudo-element expansion.
 */
export const UI_TOKENS = {
  /** Responsive container: 16px sides on mobile, 24px on tablet, 32px on desktop (max-w 1120px). */
  pageShell: 'w-full max-w-2xl md:max-w-3xl lg:max-w-[1120px] mx-auto px-4 md:px-6 lg:px-8 pt-2 pb-3 flex flex-col gap-3',
  /** Standard surface card (radius 16). */
  card: 'rounded-[16px] bg-[#17181A] border border-[#26282C]',
  /** Standard small card / control container (radius 12). */
  controlCard: 'rounded-[12px] bg-[#17181A] border border-[#26282C]',
  /** Standard card padding (16px). */
  cardPad: 'p-4',
  /** Primary thumb-reach button (48px copper solid). */
  primaryBtn:
    'h-[48px] rounded-[12px] bg-[#C87533] text-white text-[15px] font-semibold inline-flex items-center justify-center gap-2 transition-opacity disabled:opacity-40',
  /** Secondary button (48px surface #17181A + border #26282C). */
  secondaryBtn:
    'h-[48px] rounded-[12px] bg-[#17181A] border border-[#26282C] text-[15px] font-medium text-[#F2F2F0] inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-40',
  /** Standard chip / pill / filter tab (32px visual with 44px hit expansion, 13px text). */
  chip:
    'min-h-[44px] h-[44px] px-3.5 rounded-full bg-[#17181A] border border-[#26282C] text-[13px] font-medium text-[#B5B5B5] inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors',
  /** Standard input/select/search field (48px #17181A + #26282C, copper focus). */
  input:
    'h-[48px] rounded-[12px] bg-[#17181A] border border-[#26282C] px-3 text-[15px] text-[#F2F2F0] placeholder:text-[#B5B5B5] focus:outline-none focus:border-[#C87533]',
  /** Standard surface circle icon button (44×44). */
  iconCircle:
    'w-[44px] h-[44px] min-w-[44px] min-h-[44px] rounded-full bg-[#17181A] border border-[#26282C] text-[#F2F2F0] inline-flex items-center justify-center transition-colors shrink-0',
  /** Mirror/glass segmented pill matching Home BodyMuscleMap Front | Back control (min-h 44px). */
  glassSegmentBar:
    'inline-flex items-center min-h-[44px] h-[44px] p-1 gap-1 rounded-full bg-black/40 border border-white/15 backdrop-blur-md shadow-sm',
  /** Mirror/glass icon button overlay inside media (44×44 glass circle). */
  glassIconBtn:
    'w-[44px] h-[44px] min-w-[44px] min-h-[44px] rounded-full bg-black/40 border border-white/15 backdrop-blur-md shadow-sm text-[#F2F2F0] hover:text-[#F2F2F0] inline-flex items-center justify-center transition-colors disabled:opacity-40 cursor-pointer',
  /** Mirror/glass pill button overlay inside media (min-h 44px). */
  glassPillBtn:
    'min-h-[44px] h-[44px] px-3.5 rounded-full bg-black/40 border border-white/15 backdrop-blur-md shadow-sm text-[13px] font-semibold text-[#F2F2F0] hover:text-[#F2F2F0] inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer',
  /** Mirror/glass status badge overlay inside media (non-interactive). */
  glassBadge:
    'h-[28px] px-2.5 rounded-full bg-[#0E0F10]/75 border border-[#26282C] backdrop-blur-md inline-flex items-center text-[11px] font-medium text-[#F2F2F0]',
  /** Subtle drag handle centered at top of bottom sheets. */
  sheetHandle: 'w-9 h-1 rounded-full bg-[#26282C] mx-auto mt-2.5 mb-1 shrink-0',
  /** Invisible hit-area expander for horizontal chips/tabs -> >=44px tall. */
  hitY: "relative after:content-[''] after:absolute after:-inset-y-2 after:-inset-x-0.5",
  /** Invisible hit-area expander for 32×32 icon buttons -> 44×44px. */
  hit32: "relative after:content-[''] after:absolute after:-inset-1.5",
  /** Invisible hit-area expander for 36×36 buttons -> 44×44px. */
  hit36: "relative after:content-[''] after:absolute after:-inset-1",
  /** Compact list row (56–64px single-row height). */
  listRow: 'min-h-[56px] max-h-[64px] px-4 py-2 flex items-center justify-between gap-2.5 text-left transition-colors',
  /** Sticky bottom footer inside full-screen overlays / sheets. */
  sheetFooter:
    'shrink-0 px-4 pt-2.5 pb-[max(env(safe-area-inset-bottom),12px)] bg-[#17181A] border-t border-[#26282C]',
  /** Fixed glass thumb-reach primary CTA bar sitting above the 64px bottom nav + active rest timer. */
  navBottomBar:
    'fixed left-0 right-0 bottom-[calc(64px+env(safe-area-inset-bottom)+var(--rest-bar-offset,0px))] z-40 px-4 py-2 bg-[#0E0F10]/90 backdrop-blur-md border-t border-[#26282C]',
} as const;

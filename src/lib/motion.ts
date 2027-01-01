export const MOTION_EASE_CSS = 'cubic-bezier(0.22,1,0.36,1)';
export const MOTION_EASE_TUPLE = [0.22, 1, 0.36, 1] as const;

export const ACCORDION_HEIGHT_MS = 320;
export const ACCORDION_OPACITY_MS = 240;
export const ACCORDION_CHEVRON_MS = 280;

export const REVEAL_OFFSET_PX = 10;
export const REVEAL_DURATION_MS = 260;
export const REVEAL_THRESHOLD = 0.04;
export const REVEAL_ROOT_MARGIN = '8% 0px 8% 0px';
export const REVEAL_STAGGER_MS = 30;
export const REVEAL_MAX_DELAY_MS = 120;
export const REVEAL_GROUP_CAP = 4;

export const TAB_SWITCH_OFFSET_PX = 6;
export const TAB_SWITCH_DURATION_MS = 240;

export const SHEET_OFFSET_PX = 24;
export const SHEET_DURATION_MS = 320;
export const BACKDROP_DURATION_MS = 240;

export const BACKDROP_MOTION_PROPS = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
  transition: { duration: BACKDROP_DURATION_MS / 1000, ease: MOTION_EASE_TUPLE },
};

export const SHEET_MOTION_PROPS = {
  initial: { opacity: 0, y: SHEET_OFFSET_PX },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: SHEET_OFFSET_PX },
  transition: { duration: SHEET_DURATION_MS / 1000, ease: MOTION_EASE_TUPLE },
};

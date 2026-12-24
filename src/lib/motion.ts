export const EASE_SOFT = [0.22, 1, 0.36, 1] as const;

export const PAGE_TRANSITION = {
  duration: 0.24,
  ease: EASE_SOFT,
};

export const PILL_TRANSITION = {
  duration: 0.26,
  ease: EASE_SOFT,
};

export const MODAL_TRANSITION = {
  duration: 0.26,
  ease: EASE_SOFT,
};

export function cardStagger(index: number) {
  return {
    duration: 0.24,
    delay: Math.min(index, 8) * 0.03,
    ease: EASE_SOFT,
  };
}

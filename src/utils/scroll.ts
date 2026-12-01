export const NAVBAR_SCROLL_THRESHOLD = 12;

export function isNavbarScrolled(scrollY: number): boolean {
  return Number.isFinite(scrollY) && scrollY > NAVBAR_SCROLL_THRESHOLD;
}

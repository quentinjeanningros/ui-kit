/** The root's data-motion ("full" or "reduced") wins over the system setting. */
export function reducedMotion(): boolean {
  const { motion } = document.documentElement.dataset;
  if (motion === "full") return false;
  if (motion === "reduced") return true;
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}

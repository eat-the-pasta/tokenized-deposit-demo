export const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function wait(ms) {
  return new Promise((resolve) =>
    window.setTimeout(resolve, reducedMotion ? Math.min(ms, 70) : ms),
  );
}

export function nextFrame() {
  return new Promise((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(resolve)),
  );
}

// Resolves when the animation ends. `finished` rejects when the animation is
// cancelled (for example because its element was removed); that also means
// "done" here.
export function animationDone(animation) {
  return animation.finished.catch(() => {});
}

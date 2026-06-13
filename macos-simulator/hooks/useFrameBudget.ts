let last = performance.now();

export function checkFrameBudget() {
  const now = performance.now();
  const delta = now - last;
  last = now;

  if (delta > 20) {
    console.warn(`⚠️ Frame drop: ${delta.toFixed(2)}ms`);
  }
}

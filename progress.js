// Browser storage contains strings and may be unavailable in restricted profiles.
export function readCounter(key) {
  try {
    const value = Number(localStorage.getItem(key));
    return Number.isSafeInteger(value) && value >= 0 ? value : 0;
  } catch {
    return 0;
  }
}

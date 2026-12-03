// [VAD-DIAG] logging. Quiet on the live site unless asked for: ?diag=1 in the address, or
// localStorage "vad-diag" = "1". An error is not chatter, so it is always printed.
export const DIAG = (() => {
  try { return new URLSearchParams(location.search).get("diag") === "1" || localStorage.getItem("vad-diag") === "1"; }
  catch { return false; }
})();
export function diag(level, ...args) {
  if (DIAG || level === "error") console[level]("[VAD-DIAG]", ...args);
}

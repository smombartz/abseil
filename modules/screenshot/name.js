// Abseil · Screenshot — filename, shared by the popup (preview) and the service worker (save).
//
// <host>-<YYYYMMDD>_<HHMM>.png in local time, e.g. listenlabs.org-20261130_1452.png.
// A local file (file://) has no host, so it's named after the file: index-20261130_1452.png.

export function screenshotName(url, date = new Date()) {
  let host = "";
  try {
    const u = new URL(url);
    host = u.hostname.replace(/^www\./i, "");
    if (!host && u.protocol === "file:") {
      const file = decodeURIComponent(u.pathname.split("/").filter(Boolean).pop() || "");
      host = file.replace(/\.[^.]*$/, "").replace(/\s+/g, "-");
    }
  } catch {
    /* not a parseable URL */
  }
  host = host.replace(/[^a-z0-9.-]/gi, "") || "page";
  const p = (n) => String(n).padStart(2, "0");
  const day = `${date.getFullYear()}${p(date.getMonth() + 1)}${p(date.getDate())}`;
  const time = `${p(date.getHours())}${p(date.getMinutes())}`;
  return `${host}-${day}_${time}.png`;
}

// Abseil · Colors — background handler.
// Saves an exported file to Downloads/Abseil/Colors/<site>.<ext>. It runs here so the
// download survives the popup closing.

const DOWNLOAD_DIR = "Abseil/Colors";

// Only these two are ever written.
const MIME = { svg: "image/svg+xml", css: "text/css" };

// Sanitize the site name into a safe filename.
function safeName(part) {
  let name = String(part || "")
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, "")
    .replace(/\s+/g, " ")
    .replace(/^[.\s]+|[.\s]+$/g, "")
    .slice(0, 120);
  if (!name) name = "page";
  if (/^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])$/i.test(name)) name = "_" + name;
  return name;
}

async function save({ site, ext, text }) {
  if (!Object.hasOwn(MIME, ext)) return { ok: false, error: "unsupported file type" };
  try {
    const id = await chrome.downloads.download({
      // Service workers have no URL.createObjectURL, so the file travels as a data: URL.
      url: `data:${MIME[ext]};charset=utf-8,${encodeURIComponent(text)}`,
      filename: `${DOWNLOAD_DIR}/${safeName(site)}.${ext}`,
      saveAs: false,
      conflictAction: "uniquify",
    });
    return { ok: true, id };
  } catch (e) {
    return { ok: false, error: String((e && e.message) || e) };
  }
}

// Routed here by background.js for messages where msg.module === "colors".
export function handle(msg, _sender, sendResponse) {
  if (msg.type === "export") {
    save(msg).then(sendResponse);
    return true; // keep the channel open for the async response
  }
  return false;
}

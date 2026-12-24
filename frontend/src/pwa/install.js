// Offline worker registration and the browser's offer to install. See issue 134.

const listeners = new Set();
let offer = null;
function setOffer(value) {
  offer = value;
  listeners.forEach(listener => listener());
}
// Call the listener when the offer comes or goes. Return its removal.
function onInstallChange(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
const canInstall = () => offer !== null;
// Chrome gives one prompt per offer. It sends another event if the player changes their mind.
async function promptInstall() {
  const current = offer;
  if (!current) {
    return;
  }
  setOffer(null);
  try {
    await current.prompt();
  } catch {
    // The browser withdrew the offer.
  }
}
function startPwa() {
  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    setOffer(event);
  });
  window.addEventListener("appinstalled", () => setOffer(null));
  // The development server has no worker to register.
  if (import.meta.env.PROD) {
    // Embedded, private or insecure pages refuse workers. The game then needs a connection.
    // Wait for the page's own files, which the player needs first.
    window.addEventListener("load", () => navigator.serviceWorker?.register("./sw.js").catch(() => {}));
  }
}

export { canInstall, onInstallChange, promptInstall, startPwa }

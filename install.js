const claimKey = "voxgaard.installPack.v1";
const standalone = () =>
  navigator.standalone === true ||
  matchMedia("(display-mode: standalone)").matches;
const web =
  location.protocol === "https:" ||
  location.hostname === "localhost" ||
  location.hostname === "127.0.0.1";
let promptEvent = null;
export function installMenu(onRelease) {
  if (!web) return;
  const button = document.getElementById("installGame"),
    hint = document.getElementById("installHint");
  const installed = () => {
    promptEvent = null;
    button.hidden = true;
    hint.hidden = false;
    hint.textContent =
      "Open Voxgaard from its app icon to collect your welcome pack.";
  };
  if (!standalone()) {
    button.hidden = false;
    addEventListener("beforeinstallprompt", (event) => {
      event.preventDefault();
      promptEvent = event;
      button.hidden = false;
      hint.hidden = true;
    });
    addEventListener("appinstalled", installed);
    button.onclick = async () => {
      if (promptEvent) {
        const event = promptEvent;
        promptEvent = null;
        try {
          await event.prompt();
          const choice = await event.userChoice;
          if (choice.outcome === "accepted") installed();
          return;
        } catch {}
      }
      hint.hidden = !hint.hidden;
      hint.textContent =
        "Use your browser’s Install app or Add to Home Screen option. On iPhone, tap Share → Add to Home Screen and open as a web app. Launch from the icon for 2 bread and 1 tonic.";
    };
  }
  if ("serviceWorker" in navigator) watchReleases(onRelease);
}

function watchReleases(onRelease) {
  const sw = navigator.serviceWorker;
  const version = document.querySelector(
    'meta[name="voxgaard-build"]',
  )?.content;
  if (!version) return;
  const url = new URL(location.href);
  if (url.searchParams.get("build") === version) {
    url.searchParams.delete("build");
    history.replaceState(history.state, "", url);
  }
  // A controller change stages a new launch. Never reload a running game.
  const askVersion = () => sw.controller?.postMessage("voxgaard-version");
  sw.addEventListener("controllerchange", askVersion);
  sw.addEventListener("message", (event) => {
    const msg = event.data;
    if (
      event.source !== sw.controller ||
      msg?.type !== "voxgaard-version" ||
      !/^[0-9a-f]{16}$/.test(msg.version)
    )
      return;
    onRelease(msg.version === version ? null : msg.version);
  });
  sw.register("/sw.js", { updateViaCache: "none" })
    .then((registration) => {
      let checking = false;
      const check = async () => {
        if (
          document.hidden ||
          !navigator.onLine ||
          checking ||
          registration.installing
        )
          return;
        checking = true;
        try {
          await registration.update();
        } catch {
        } finally {
          checking = false;
        }
      };
      document.addEventListener("visibilitychange", check);
      addEventListener("online", check);
      addEventListener("pageshow", (e) => {
        if (e.persisted) {
          askVersion();
          check();
        }
      });
      setInterval(check, 15 * 60 * 1000);
    })
    .catch(() => {});
}
// A save marker travels with backups. The local marker also covers New Game.
export function welcomePack(state, store) {
  if (!web || !standalone() || !store?.available || state.installPack)
    return false;
  try {
    if (localStorage.getItem(claimKey)) return false;
    const rewarded = {
      ...state,
      installPack: true,
      bread: state.bread + 2,
      tonic: state.tonic + 1,
    };
    if (!store.write(rewarded)) return false;
    try {
      localStorage.setItem(claimKey, "1");
    } catch {}
    Object.assign(state, rewarded);
    return true;
  } catch {
    return false;
  }
}

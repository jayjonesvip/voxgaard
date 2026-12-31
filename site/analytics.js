// Only the deployed site loads Google Tag Manager. Keep file previews and local
// builds offline. The published container supplies the GA4 destination.
(() => {
  if (location.origin !== "https://voxgaard.com") return;
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = gtag;
  gtag("js", new Date());

  const script = document.createElement("script");
  script.async = true;
  script.src = "https://www.googletagmanager.com/gtm.js?id=GTM-N8H863RS";
  document.head.appendChild(script);

  const build = document.querySelector('meta[name="voxgaard-build"]')?.content;
  if (!build) return;
  const standalone = navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;
  const major = new Map([
    ["viking", "first_viking_defeated"],
    ["raid", "first_raid_stopped"],
    ["troll", "last_troll_slain"],
    ["home", "homestead_restored"],
    ["complete", "homestead_completed"],
    ["island", "skarvik_reached"],
    ["kin", "livvox_rescued"],
    ["trust", "high_trust_reached"],
    ["return", "first_return_play"],
  ]);
  function send(name, params) {
    if (!navigator.onLine) return;
    try {
      gtag("event", name, {
        send_to: "G-WN4PEGBPQE",
        game_build: build,
        play_mode: standalone ? "installed" : "browser",
        season: document.documentElement.dataset.season,
        ...params,
      });
    } catch { /* A blocked tag must never interrupt play. */ }
  }
  addEventListener("appinstalled", () => send("game_installed"), { once: true });
  addEventListener("voxgaard:progress", ({ detail }) => {
    // Allow only the game's numeric counters and short, internal deed keys.
    // Never forward the event object, backups, names, pack text or coordinates.
    if (!Number.isSafeInteger(detail?.level) || detail.level < 1) return;
    const { event, level, achievement_id, deed_count, completion_percent, minutes_played } = detail;
    switch (event) {
      case "new_game":
      case "continue_game":
      case "save_imported":
      case "play_started":
      case "player_defeated":
      case "level_up":
        send(event, { level });
        break;
      case "play_time":
        if ([1, 5, 10, 15, 30, 60].includes(minutes_played))
          send(event, { level, minutes_played });
        break;
      case "deed_milestone":
        if ([25, 50, 75, 100].includes(completion_percent))
          send(event, { level, completion_percent });
        break;
      case "unlock_achievement":
        if (typeof achievement_id === "string" && /^[a-z][a-z0-9_]{0,29}$/i.test(achievement_id)
            && Number.isSafeInteger(deed_count) && deed_count > 0)
          send(major.get(achievement_id) || event, { level, achievement_id, deed_count });
        break;
    }
  });
})();

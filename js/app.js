/* Vanta app bootstrap. This file owns the single global App object and loads all modules. */
const App = {
  state: {
    version: "1.0.0",
    chats: [],
    gallery: [],
    settings: {},
    activeChatId: null,
    activeFolder: "All",
    attachments: [],
    isStreaming: false,
    activeView: "chat",
    abortController: null,
    imageMode: false,
    installPrompt: null,
    lastUsage: { tokens: 0, seconds: 0 }
  },
  ui: {},
  ai: {},
  images: {},
  views: {},
  effects: {},
  voice: {},
  storage: {},
  settings: {},
  utils: {}
};
window.App = App;

async function boot() {
  await import("./utils.js");
  await import("./storage.js");
  await import("./settings.js");
  await import("./ui.js");
  await import("./ai.js");
  await import("./images.js");
  await import("./views.js");
  await import("./effects.js");
  await import("./voice.js");

  App.storage.load();
  App.settings.init();
  App.effects.init();
  App.ui.init();
  App.images.init();
  App.views.init();
  setInterval(() => App.views.checkSchedule(), 30000);
  App.voice.init();
  App.ui.renderAll();
  App.ui.maybeAskName();
  App.ui.openShared();
  App.ui.setStatus("Ready", "ready");

  addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    App.state.installPrompt = event;
    if (App.settings.installAppBtn) App.settings.installAppBtn.hidden = false;
  });

  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    navigator.serviceWorker.register("sw.js").catch(() => App.ui.toast("Offline cache could not be registered."));
  }
}

boot().catch((error) => {
  console.error(error);
  document.body.innerHTML = `<main style="font-family:Inter,system-ui;padding:32px"><h1>Vanta could not start</h1><p>${error.message}</p></main>`;
});

/* Vanta storage module. Persists chats, gallery, favorites, and settings in localStorage. */
const App = window.App;

Object.assign(App.storage, {
  key: "vanta-ai:v1",
  load() {
    const defaults = App.settings.defaults;
    try {
      let raw = localStorage.getItem(this.key);
      if (raw === null) {
        const legacy = localStorage.getItem("wxter-ai:v1");
        if (legacy !== null) { raw = legacy; localStorage.setItem(this.key, legacy); }
      }
      const saved = JSON.parse(raw || "{}");
      App.state.chats = Array.isArray(saved.chats) ? saved.chats : [];
      App.state.gallery = Array.isArray(saved.gallery) ? saved.gallery : [];
      App.state.settings = { ...defaults, ...(saved.settings || {}) };
      if (typeof App.state.settings.systemPrompt === "string") {
        App.state.settings.systemPrompt = App.state.settings.systemPrompt.replace(/Wxter AI/g, "Vanta");
      }
      App.state.activeChatId = saved.activeChatId || App.state.chats[0]?.id || null;
    } catch {
      App.state.chats = [];
      App.state.gallery = [];
      App.state.settings = { ...defaults };
    }
  },
  save() {
    const payload = { chats: App.state.chats, gallery: App.state.gallery, settings: App.state.settings, activeChatId: App.state.activeChatId, exportedAt: new Date().toISOString() };
    try {
      localStorage.setItem(this.key, JSON.stringify(payload));
      return true;
    } catch {
      App.ui.toast?.("Browser storage is full. Delete a few gallery images or old chats to keep saving.");
      return false;
    }
  },
  export() {
    return JSON.stringify({ chats: App.state.chats, gallery: App.state.gallery, settings: { ...App.state.settings, apiKey: "" }, exportedAt: new Date().toISOString(), app: "Vanta" }, null, 2);
  },
  import(json) {
    const payload = JSON.parse(json);
    if (!Array.isArray(payload.chats) && !Array.isArray(payload.gallery)) throw new Error("This file does not look like a Vanta export.");
    App.state.chats = Array.isArray(payload.chats) ? payload.chats : App.state.chats;
    App.state.gallery = Array.isArray(payload.gallery) ? payload.gallery : App.state.gallery;
    App.state.settings = { ...App.state.settings, ...(payload.settings || {}), apiKey: App.state.settings.apiKey };
    App.state.activeChatId = App.state.chats[0]?.id || null;
    this.save();
  },
  clear() {
    localStorage.removeItem(this.key);
    App.state.chats = [];
    App.state.gallery = [];
    App.state.settings = { ...App.settings.defaults };
    App.state.activeChatId = null;
  }
});

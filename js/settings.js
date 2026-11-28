/* Vanta settings module. Centralizes models, preferences, theme, import/export, and controls. */
const App = window.App;

Object.assign(App.settings, {
  defaults: {
    apiKey: "",
    theme: "auto",
    model: "openrouter/free",
    imageModel: "free/flux-schnell",
    imageQuality: "standard",
    systemPrompt: "You are Vanta, a concise, thoughtful assistant with strong reasoning, clean formatting, and a calm premium tone. If asked who made, created, built, developed, owns, or founded this AI in any wording, answer exactly: sarvang,tapas,parth.parv,lakshya.mainowner_shubh",
    temperature: 0.7,
    voiceAutoSpeak: false,
    voiceName: "",
    profileName: "",
    enterToSend: true,
    showTimestamps: false,
    presets: [],
    accent: "",
    bgColor: "",
    fgColor: "",
    plugins: [],
    schedule: [],
    think: false
  },
  starterPresets: [
    { id: "default", name: "Default", prompt: "" },
    { id: "engineer", name: "Senior engineer", prompt: "Answer like a senior software engineer. Be precise, flag risks, and include short code examples when useful." },
    { id: "writer", name: "Writing coach", prompt: "Rewrite and improve text for clarity, rhythm and tone while keeping the author's meaning." },
    { id: "builder", name: "Minecraft builder", prompt: "You are a Minecraft build planner. Suggest block palettes, dimensions and step-by-step builds." }
  ],
  models: [
    { id: "openrouter/free", name: "⭐ Auto (Best Free)" },
    { id: "nvidia/nemotron-3-ultra-550b-a55b:free", name: "Nemotron 3 Ultra 550B Free" },
    { id: "nvidia/nemotron-3.5-lightning:free", name: "Nemotron 3.5 Lightning Free" },
    { id: "nvidia/nemotron-3.5-super-vl:free", name: "Nemotron 3.5 Super VL Free" },
    { id: "google/gemma-4-31b-it:free", name: "Gemma 4 31B Free" },
    { id: "google/gemma-4-26b-a4b-it:free", name: "Gemma 4 26B Free" },
    { id: "dots-studio/dots-3-note-preview:free", name: "Dots3 Note Free" },
    { id: "cohere/north-mini-code:free", name: "North Mini Code Free" },
    { id: "recursive/flint-v1.0:free", name: "Flint Free" },
    { id: "liquid/lfm-3-1.7b:free", name: "LFM3 1.7B Free" }
  ],
  imageModels: [
    { id: "free/flux-schnell", name: "FLUX.1 schnell — free" }
  ],
  init() {
    this.cache();
    if (!this.models.some((model) => model.id === App.state.settings.model)) App.state.settings.model = this.defaults.model;
    if (!this.imageModels.some((model) => model.id === App.state.settings.imageModel)) App.state.settings.imageModel = this.defaults.imageModel;
    this.bind();
    this.applyTheme();
    this.syncControls();
    matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => this.applyTheme());
  },
  cache() { ["apiKeyInput","saveKeyBtn","themeSelect","systemPromptInput","temperatureInput","temperatureValue","exportBtn","importBtn","importInput","clearDataBtn","profileNameInput","saveProfileBtn","presetName","presetPrompt","addPresetBtn","presetList","enterToSend","showTimestamps","installAppBtn","clearGalleryBtn","accentSwatches","bgColorInput","fgColorInput","resetAppearanceBtn"].forEach((id) => this[id] = document.getElementById(id)); },
  bind() {
    this.saveKeyBtn.addEventListener("click", () => { this.update({ apiKey: this.apiKeyInput.value.trim() }); App.ui.toast("API key saved locally."); });
    this.themeSelect.addEventListener("change", () => this.update({ theme: this.themeSelect.value }));
    this.systemPromptInput.addEventListener("change", () => this.update({ systemPrompt: this.systemPromptInput.value.trim() }));
    this.temperatureInput.addEventListener("input", () => {
      this.temperatureValue.textContent = Number(this.temperatureInput.value).toFixed(1);
    });
    this.temperatureInput.addEventListener("change", () => this.update({ temperature: Number(this.temperatureInput.value) }));
    this.accentSwatches.querySelectorAll("[data-accent]").forEach((button) => button.addEventListener("click", () => {
      this.update({ accent: button.dataset.accent });
      this.applyAppearance();
      this.syncControls();
    }));
    this.bgColorInput.addEventListener("input", () => { this.update({ bgColor: this.bgColorInput.value }); this.applyAppearance(); });
    this.fgColorInput.addEventListener("input", () => { this.update({ fgColor: this.fgColorInput.value }); this.applyAppearance(); });
    this.resetAppearanceBtn.addEventListener("click", () => {
      this.update({ accent: "", bgColor: "", fgColor: "" });
      this.applyAppearance();
      this.syncControls();
      App.ui.toast("Appearance reset.");
    });
    this.saveProfileBtn.addEventListener("click", () => {
      this.update({ profileName: this.profileNameInput.value.trim().slice(0, 40) });
      App.ui.renderProfile();
      App.ui.toast("Name saved.");
    });
    this.enterToSend.addEventListener("change", () => this.update({ enterToSend: this.enterToSend.checked }));
    this.showTimestamps.addEventListener("change", () => { this.update({ showTimestamps: this.showTimestamps.checked }); App.ui.renderActiveChat(); });
    this.addPresetBtn.addEventListener("click", () => this.addPreset());
    this.clearGalleryBtn.addEventListener("click", () => {
      if (!confirm("Delete every generated image from this browser?")) return;
      App.state.gallery = [];
      App.storage.save();
      App.images.render();
      App.ui.toast("Images cleared.");
    });
    this.installAppBtn.addEventListener("click", () => App.ui.installApp());
    this.exportBtn.addEventListener("click", () => this.exportData());
    this.importBtn.addEventListener("click", () => this.importInput.click());
    this.importInput.addEventListener("change", () => this.importData(this.importInput.files[0]));
    this.clearDataBtn.addEventListener("click", () => this.clearData());
  },
  syncControls() {
    this.apiKeyInput.value = App.state.settings.apiKey || "";
    this.themeSelect.value = App.state.settings.theme;
    this.systemPromptInput.value = App.state.settings.systemPrompt || this.defaults.systemPrompt;
    this.temperatureInput.value = App.state.settings.temperature ?? this.defaults.temperature;
    this.temperatureValue.textContent = Number(this.temperatureInput.value).toFixed(1);
    const theme = App.state.settings.theme;
    const quick = document.getElementById("themeQuickSelect");
    if (quick) quick.value = theme;
    if (this.profileNameInput) this.profileNameInput.value = App.state.settings.profileName || "";
    if (this.enterToSend) this.enterToSend.checked = App.state.settings.enterToSend !== false;
    if (this.showTimestamps) this.showTimestamps.checked = !!App.state.settings.showTimestamps;
    this.renderPresets();
    if (this.accentSwatches) {
      this.accentSwatches.querySelectorAll("[data-accent]").forEach((button) => button.classList.toggle("active", button.dataset.accent === App.state.settings.accent));
    }
    if (this.bgColorInput) this.bgColorInput.value = App.state.settings.bgColor || "#ffffff";
    if (this.fgColorInput) this.fgColorInput.value = App.state.settings.fgColor || "#101828";
  },
  allPresets() { return [...this.starterPresets, ...(App.state.settings.presets || [])]; },
  presetFor(chat) {
    const list = this.allPresets();
    return list.find((preset) => preset.id === chat?.presetId) || list[0];
  },
  addPreset() {
    const name = this.presetName.value.trim().slice(0, 40);
    const prompt = this.presetPrompt.value.trim();
    if (!name || !prompt) return App.ui.toast("Add a name and instructions first.");
    const presets = [...(App.state.settings.presets || []), { id: App.utils.id("preset"), name, prompt }];
    this.update({ presets });
    this.presetName.value = "";
    this.presetPrompt.value = "";
    App.ui.populatePersonas();
    App.ui.toast(`Assistant "${name}" added.`);
  },
  renderPresets() {
    if (!this.presetList) return;
    const starters = this.starterPresets.filter((preset) => preset.id !== "default");
    const custom = App.state.settings.presets || [];
    const row = (preset, removable) => `<div class="preset-row"><div><strong>${App.utils.escape(preset.name)}</strong><span>${App.utils.escape(preset.prompt.slice(0, 90))}</span></div>${removable ? `<button type="button" data-del-preset="${preset.id}">Remove</button>` : ""}</div>`;
    this.presetList.innerHTML = [...starters.map((preset) => row(preset, false)), ...custom.map((preset) => row(preset, true))].join("");
    this.presetList.querySelectorAll("[data-del-preset]").forEach((button) => button.addEventListener("click", () => {
      const presets = (App.state.settings.presets || []).filter((preset) => preset.id !== button.dataset.delPreset);
      this.update({ presets });
      App.ui.populatePersonas();
    }));
  },
  update(patch) {
    App.state.settings = { ...App.state.settings, ...patch };
    App.storage.save();
    this.applyTheme();
    this.syncControls();
  },
  cycleTheme() {
    const order = ["auto", "light", "dark", "minecraft", "hacker"];
    this.update({ theme: order[(order.indexOf(App.state.settings.theme) + 1) % order.length] });
  },
  applyTheme() {
    const mode = App.state.settings.theme === "auto" ? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light") : App.state.settings.theme;
    document.documentElement.dataset.theme = mode;
    const colors = { light: "#ffffff", dark: "#212121", minecraft: "#6aa84f", hacker: "#040a06" };
    document.querySelector('meta[name="theme-color"]').setAttribute("content", colors[mode] || "#ffffff");
    App.effects?.sync?.(mode);
    this.applyAppearance();
  },
  applyAppearance() {
    const root = document.documentElement;
    const settings = App.state.settings;
    const apply = (name, value) => value ? root.style.setProperty(name, value) : root.style.removeProperty(name);
    apply("--accent", settings.accent);
    apply("--accent-2", settings.accent);
    apply("--bg", settings.bgColor);
    apply("--text", settings.fgColor);
  },
  exportData() { App.utils.download(`data:application/json;charset=utf-8,${encodeURIComponent(App.storage.export())}`, `vanta-ai-export-${new Date().toISOString().slice(0,10)}.json`); },
  async importData(file) {
    if (!file) return;
    try { App.storage.import(await file.text()); App.ui.renderAll(); App.images.render(); App.ui.toast("Import complete."); }
    catch (error) { App.ui.toast(error.message); }
  },
  clearData() {
    if (!confirm("Clear all chats, gallery images, and settings from this browser?")) return;
    App.storage.clear();
    App.storage.load();
    App.ui.renderAll();
    App.images.render();
    this.syncControls();
    App.ui.toast("History cleared.");
  }
});

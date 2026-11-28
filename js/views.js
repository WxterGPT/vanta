/* Vanta side pages: scheduled prompts, library, plugins, explore, and the
   home starter list. All state stays in this browser. */
const App = window.App;

Object.assign(App.views, {
  pluginCatalog: [
    { id: "gmail", name: "Gmail", desc: "Read and manage Gmail", glyph: "M", color: "#ea4335" },
    { id: "drive", name: "Google Drive", desc: "Drive, Docs, Sheets or Slides", glyph: "D", color: "#1a73e8" },
    { id: "remote", name: "Remote Desktop Commander", desc: "Use your computer from chat", glyph: "R", color: "#111827" },
    { id: "health", name: "Health", desc: "Explore your health data", glyph: "H", color: "#e8455f" },
    { id: "github", name: "GitHub", desc: "Issues, pull requests and repos", glyph: "G", color: "#24292f" },
    { id: "supabase", name: "Supabase", desc: "Query your database", glyph: "S", color: "#3ecf8e" },
    { id: "notion", name: "Notion", desc: "Pages and notes", glyph: "N", color: "#111827" },
    { id: "slack", name: "Slack", desc: "Search channels and messages", glyph: "S", color: "#611f69" }
  ],
  exploreItems: [
    { title: "Create an image or sticker", desc: "Describe it and turn on image mode", prompt: "A sticker-style illustration of ", image: true },
    { title: "Write or edit", desc: "Rewrite, tighten or polish text", prompt: "Rewrite the following to be clearer and tighter:\n\n" },
    { title: "Search the web", desc: "Draft a research question", prompt: "Search the web for the latest on " },
    { title: "Minecraft builder", desc: "Plan a survival base", prompt: "Plan a Minecraft survival base with block palettes, dimensions and build order." },
    { title: "Explain like a teacher", desc: "Step-by-step explanation", prompt: "Explain this step by step as a patient teacher:\n\n" },
    { title: "Review my code", desc: "Bugs, risks, missing tests", prompt: "Review this code like a senior engineer:\n\n```\n\n```" }
  ],
  tab: "plugins",
  search: "",
  init() {
    const tabs = document.getElementById("pluginTabs");
    tabs?.addEventListener("click", (event) => {
      const button = event.target.closest("[data-tab]");
      if (!button) return;
      this.tab = button.dataset.tab;
      tabs.querySelectorAll("button").forEach((node) => node.classList.toggle("active", node === button));
      this.renderPlugins();
    });
    document.getElementById("pluginSearch")?.addEventListener("input", (event) => {
      this.search = event.target.value.trim().toLowerCase();
      this.renderPlugins();
    });
    document.getElementById("addScheduleBtn")?.addEventListener("click", () => this.addSchedule());
    document.getElementById("libraryImagesBtn")?.addEventListener("click", () => App.ui.showView("gallery"));
  },
  render(view) {
    if (view === "scheduled") this.renderScheduled();
    if (view === "library") this.renderLibrary();
    if (view === "plugins") this.renderPlugins();
    if (view === "explore") this.renderExplore();
  },
  renderPlugins() {
    const body = document.getElementById("pluginBody");
    if (!body) return;
    if (this.tab === "skills") {
      body.innerHTML = `<h3>Skills</h3><p class="muted-line">Reusable instructions. Add your own in Settings → Assistants.</p><div class="plugin-grid">${App.settings.allPresets().map((preset) => `<article class="plugin-card"><span class="plugin-icon" style="background:var(--accent)">${App.utils.escape(preset.name[0] || "W")}</span><div><strong>${App.utils.escape(preset.name)}</strong><small>${App.utils.escape((preset.prompt || "Default assistant").slice(0, 70))}</small></div><button type="button" class="installed" data-use-preset="${preset.id}">Use</button></article>`).join("")}</div>`;
      body.querySelectorAll("[data-use-preset]").forEach((button) => button.addEventListener("click", () => {
        const chat = App.ui.activeChat();
        if (chat) { chat.presetId = button.dataset.usePreset; App.storage.save(); }
        App.ui.populatePersonas();
        App.ui.showView("chat");
        App.ui.toast("Skill applied to this chat.");
      }));
      return;
    }
    const installed = new Set(App.state.settings.plugins || []);
    const matches = (item) => !this.search || `${item.name} ${item.desc}`.toLowerCase().includes(this.search);
    const card = (plugin) => {
      const on = installed.has(plugin.id);
      return `<article class="plugin-card"><span class="plugin-icon" style="background:${plugin.color}">${plugin.glyph}</span><div><strong>${App.utils.escape(plugin.name)}</strong><small>${App.utils.escape(plugin.desc)}</small></div><button type="button" class="${on ? "installed" : ""}" data-plugin="${plugin.id}">${on ? "Installed" : "+"}</button></article>`;
    };
    const shown = this.pluginCatalog.filter(matches);
    body.innerHTML = `<h3>Installed</h3><div class="plugin-grid">${shown.filter((plugin) => installed.has(plugin.id)).map(card).join("") || `<p class="muted-line">Nothing installed yet.</p>`}</div><h3>Popular</h3><div class="plugin-grid">${shown.filter((plugin) => !installed.has(plugin.id)).map(card).join("") || `<p class="muted-line">No matches.</p>`}</div>`;
    body.querySelectorAll("[data-plugin]").forEach((button) => button.addEventListener("click", () => {
      const list = new Set(App.state.settings.plugins || []);
      if (list.has(button.dataset.plugin)) list.delete(button.dataset.plugin);
      else list.add(button.dataset.plugin);
      App.settings.update({ plugins: [...list] });
      this.renderPlugins();
    }));
  },
  renderScheduled() {
    const list = document.getElementById("scheduledList");
    if (!list) return;
    const items = [...(App.state.settings.schedule || [])].sort((a, b) => a.at - b.at);
    list.innerHTML = items.map((item) => `<article class="schedule-item"><div><p>${App.utils.escape(item.prompt)}</p><small>${new Date(item.at).toLocaleString()}${item.done ? " • sent to composer" : ""}</small></div><div><button type="button" data-open-schedule="${item.id}">Use now</button> <button type="button" class="danger" data-del-schedule="${item.id}">Delete</button></div></article>`).join("") || `<p class="muted-line">Nothing scheduled yet.</p>`;
    list.querySelectorAll("[data-del-schedule]").forEach((button) => button.addEventListener("click", () => {
      App.settings.update({ schedule: (App.state.settings.schedule || []).filter((item) => item.id !== button.dataset.delSchedule) });
      this.renderScheduled();
    }));
    list.querySelectorAll("[data-open-schedule]").forEach((button) => button.addEventListener("click", () => {
      const item = (App.state.settings.schedule || []).find((entry) => entry.id === button.dataset.openSchedule);
      if (!item) return;
      App.ui.showView("chat");
      App.ui.insertPrompt(item.prompt);
    }));
  },
  addSchedule() {
    const prompt = document.getElementById("schedulePrompt").value.trim();
    const time = document.getElementById("scheduleTime").value;
    if (!prompt || !time) return App.ui.toast("Add a prompt and a time first.");
    const schedule = [...(App.state.settings.schedule || []), { id: App.utils.id("sch"), prompt, at: new Date(time).getTime() }];
    App.settings.update({ schedule });
    document.getElementById("schedulePrompt").value = "";
    document.getElementById("scheduleTime").value = "";
    this.renderScheduled();
    App.ui.toast("Scheduled.");
  },
  checkSchedule() {
    const due = (App.state.settings.schedule || []).filter((item) => !item.done && item.at <= Date.now());
    if (!due.length) return;
    due.forEach((item) => { item.done = true; App.ui.insertPrompt(item.prompt); });
    App.settings.update({ schedule: App.state.settings.schedule });
    App.ui.toast(due.length === 1 ? "A scheduled prompt is ready in the composer." : `${due.length} scheduled prompts are ready.`);
  },
  renderLibrary() {
    const list = document.getElementById("libraryList");
    if (!list) return;
    const chats = [...App.state.chats].sort((a, b) => b.updatedAt - a.updatedAt);
    list.innerHTML = chats.map((chat) => `<article class="library-item"><div><strong>${App.utils.escape(chat.title)}</strong><small>${chat.messages.length} messages • ${App.utils.escape(chat.folder || "General")} • ${new Date(chat.updatedAt).toLocaleDateString()}</small></div><div><button type="button" data-open-chat="${chat.id}">Open</button> <button type="button" class="danger" data-del-chat="${chat.id}">Delete</button></div></article>`).join("") || `<p class="muted-line">No conversations yet.</p>`;
    list.querySelectorAll("[data-open-chat]").forEach((button) => button.addEventListener("click", () => {
      App.state.activeChatId = button.dataset.openChat;
      App.ui.showView("chat");
      App.ui.renderAll();
    }));
    list.querySelectorAll("[data-del-chat]").forEach((button) => button.addEventListener("click", () => {
      const chat = App.state.chats.find((item) => item.id === button.dataset.delChat);
      if (!chat || !confirm(`Delete "${chat.title}"?`)) return;
      App.state.chats = App.state.chats.filter((item) => item.id !== chat.id);
      if (App.state.activeChatId === chat.id) App.state.activeChatId = App.state.chats[0]?.id || null;
      if (!App.state.chats.length) App.ui.createChat(false);
      App.storage.save();
      App.ui.renderAll();
      this.renderLibrary();
      App.ui.toast("Chat deleted.");
    }));
  },
  renderExplore() {
    const grid = document.getElementById("exploreGrid");
    if (!grid) return;
    grid.innerHTML = this.exploreItems.map((item, index) => `<button class="explore-card" type="button" data-explore="${index}"><strong>${App.utils.escape(item.title)}</strong><small>${App.utils.escape(item.desc)}</small></button>`).join("");
    grid.querySelectorAll("[data-explore]").forEach((button) => button.addEventListener("click", () => {
      const item = this.exploreItems[Number(button.dataset.explore)];
      App.ui.showView("chat");
      if (item.image) App.ui.toggleImageMode(true);
      App.ui.insertPrompt(item.prompt);
    }));
  }
});

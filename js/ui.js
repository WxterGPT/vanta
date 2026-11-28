/* Vanta UI module. Renders views, chat history, markdown, attachments, commands, and drag-drop. */
const App = window.App;

Object.assign(App.ui, {
  els: {},
  init() {
    this.cache();
    this.bind();
    this.bindLiquidLight();
    this.autosize(this.els.promptInput);
    App.utils.onShortcut("k", () => this.openCommands());
    App.utils.onShortcut("/", () => this.els.promptInput.focus());
    App.utils.onShortcut("n", () => this.createChat());
  },
  cache() {
    const ids = ["sidebar","sidebarToggle","newChatBtn","chatSearch","folderFilter","pinnedList","chatList","messages","composer","promptInput","sendBtn","fileInput","attachBtn","attachmentStrip","chatTitle","chatMeta","renameChatBtn","folderChatBtn","pinChatBtn","exportMarkdownBtn","regenerateBtn","deleteChatBtn","modelSelect","statusPill","usageStats","commandBtn","commandPalette","commandInput","commandList","toastStack","dropOverlay","themeQuickSelect","chatView","imageModeBtn","shareChatBtn","personaSelect","profileAvatar","profileName","topAvatar","editNameBtn","nameDialog","nameInput","skipNameBtn","saveNameBtn","thinkBtn","claimOfferBtn"];
    ids.forEach((id) => this.els[id] = document.getElementById(id));
    this.els.views = document.querySelectorAll(".view");
    this.els.navItems = document.querySelectorAll(".nav-item");
  },
  bind() {
    this.els.newChatBtn.addEventListener("click", () => this.createChat());
    this.els.composer.addEventListener("submit", (event) => this.submitPrompt(event));
    this.els.promptInput.addEventListener("input", () => this.autosize(this.els.promptInput));
    this.els.promptInput.addEventListener("keydown", (event) => this.onComposerKeydown(event));
    this.els.attachBtn.addEventListener("click", () => this.els.fileInput.click());
    this.els.fileInput.addEventListener("change", () => this.addFiles([...this.els.fileInput.files]));
    this.els.chatSearch.addEventListener("input", () => this.renderChatLists());
    this.els.renameChatBtn.addEventListener("click", () => this.renameActiveChat());
    this.els.folderChatBtn.addEventListener("click", () => this.moveActiveChat());
    this.els.pinChatBtn.addEventListener("click", () => this.togglePin());
    this.els.exportMarkdownBtn.addEventListener("click", () => this.exportActiveChatMarkdown());
    this.els.regenerateBtn.addEventListener("click", () => this.regenerateLastResponse());
    this.els.deleteChatBtn.addEventListener("click", () => this.deleteActiveChat());
    this.els.commandBtn.addEventListener("click", () => this.openCommands());
    this.els.commandInput.addEventListener("input", () => this.renderCommands());
    this.els.commandInput.addEventListener("keydown", (event) => this.onCommandKeydown(event));
    this.els.modelSelect.addEventListener("change", () => App.settings.update({ model: this.els.modelSelect.value }));
    this.els.themeQuickSelect.addEventListener("change", () => App.settings.update({ theme: this.els.themeQuickSelect.value }));
    this.els.imageModeBtn.addEventListener("click", () => this.toggleImageMode());
    this.els.thinkBtn.addEventListener("click", () => this.toggleThink());
    this.els.claimOfferBtn.addEventListener("click", () => this.toast("Offers are not available in this build yet."));
    this.els.shareChatBtn.addEventListener("click", () => this.shareChat());
    this.els.personaSelect.addEventListener("change", () => {
      const chat = this.activeChat();
      if (!chat) return;
      chat.presetId = this.els.personaSelect.value;
      App.storage.save();
      this.toast("Assistant set for this chat.");
    });
    this.els.editNameBtn.addEventListener("click", () => this.askName(true));
    this.els.saveNameBtn.addEventListener("click", (event) => { event.preventDefault(); this.saveName(); });
    this.els.skipNameBtn.addEventListener("click", () => { localStorage.setItem("vanta-name-skipped", "1"); this.els.nameDialog.close(); });
    this.els.nameInput.addEventListener("keydown", (event) => { if (event.key !== "Enter") return; event.preventDefault(); this.saveName(); });
    this.els.sidebarToggle.addEventListener("click", () => this.els.sidebar.classList.toggle("open"));
    this.els.navItems.forEach((button) => button.addEventListener("click", () => this.showView(button.dataset.view)));
    document.addEventListener("keydown", (event) => { if (event.key === "Escape") this.closeOverlays(); });
    ["dragenter","dragover"].forEach((name) => document.addEventListener(name, (event) => { event.preventDefault(); this.els.dropOverlay.classList.add("active"); }));
    ["dragleave","drop"].forEach((name) => document.addEventListener(name, (event) => { event.preventDefault(); if (name === "drop") this.addFiles([...event.dataTransfer.files]); this.els.dropOverlay.classList.remove("active"); }));
    document.querySelectorAll(".prompt-chip").forEach((button) => button.addEventListener("click", () => this.insertPrompt(button.dataset.prompt)));
  },
  bindLiquidLight() {
    document.addEventListener("pointermove", (event) => {
      document.querySelectorAll(".glass-panel,.modal").forEach((el) => {
        const box = el.getBoundingClientRect();
        el.style.setProperty("--mx", `${event.clientX - box.left}px`);
        el.style.setProperty("--my", `${event.clientY - box.top}px`);
      });
    }, { passive: true });
  },
  renderAll() {
    this.populateModels();
    this.renderProfile();
    this.populatePersonas();
    if (this.els.thinkBtn) this.els.thinkBtn.setAttribute("aria-pressed", String(!!App.state.settings.think));
    if (!App.state.chats.length) this.createChat(false);
    this.renderFolders();
    this.renderChatLists();
    this.renderActiveChat();
    this.renderAttachments();
  },
  populateModels() {
    const models = App.settings.models;
    this.els.modelSelect.innerHTML = models.map((model) => `<option value="${model.id}">${model.name}</option>`).join("");
    this.els.modelSelect.value = App.state.settings.model;
  },
  showView(view) {
    App.state.activeView = view;
    this.els.views.forEach((node) => node.classList.toggle("active", node.id === `${view}View`));
    this.els.navItems.forEach((node) => node.classList.toggle("active", node.dataset.view === view));
    this.els.sidebar.classList.remove("open");
    if (view === "gallery") App.images.render();
    App.views.render?.(view);
  },
  createChat(save = true) {
    document.body.classList.remove("shared-mode");
    if (location.hash.startsWith("#s=")) history.replaceState(null, "", location.pathname);
    const chat = { id: App.utils.id("chat"), title: "New conversation", folder: "General", pinned: false, createdAt: Date.now(), updatedAt: Date.now(), messages: [] };
    App.state.chats.unshift(chat);
    App.state.activeChatId = chat.id;
    if (save) App.storage.save();
    this.renderAll();
    this.els.promptInput.focus();
  },
  activeChat() { return App.state.chats.find((chat) => chat.id === App.state.activeChatId) || App.state.chats[0]; },
  profileLabel() { return (App.state.settings.profileName || "").trim() || "Vanta"; },
  renderProfile() {
    const name = this.profileLabel();
    const initial = name[0]?.toUpperCase() || "W";
    if (this.els.profileName) this.els.profileName.textContent = name;
    if (this.els.profileAvatar) this.els.profileAvatar.textContent = initial;
    if (this.els.topAvatar) this.els.topAvatar.textContent = initial;
  },
  populatePersonas() {
    if (!this.els.personaSelect) return;
    const selected = this.activeChat()?.presetId || "default";
    this.els.personaSelect.innerHTML = App.settings.allPresets().map((preset) => `<option value="${preset.id}">${App.utils.escape(preset.name)}</option>`).join("");
    this.els.personaSelect.value = selected;
  },
  toggleThink() {
    const think = !App.state.settings.think;
    App.settings.update({ think });
    this.els.thinkBtn.setAttribute("aria-pressed", String(think));
    this.toast(think ? "Think on — replies reason before answering." : "Think off.");
  },
  toggleImageMode(force) {
    App.state.imageMode = force ?? !App.state.imageMode;
    this.els.imageModeBtn.classList.toggle("active", App.state.imageMode);
    this.els.imageModeBtn.setAttribute("aria-pressed", String(App.state.imageMode));
    this.els.promptInput.placeholder = App.state.imageMode ? "Describe the image to create" : "Ask anything";
    if (App.state.imageMode) this.toast("Image mode: your next message becomes a picture.");
  },
  askName(editing = false) {
    this.els.nameInput.value = App.state.settings.profileName || "";
    this.els.skipNameBtn.hidden = editing;
    this.els.nameDialog.showModal();
    this.els.nameInput.focus();
  },
  saveName() {
    const name = this.els.nameInput.value.trim().slice(0, 40);
    App.state.settings.profileName = name;
    App.storage.save();
    this.renderProfile();
    this.els.nameDialog.close();
    this.toast(name ? `Hi ${name}.` : "Name cleared.");
  },
  maybeAskName() {
    if (App.state.settings.profileName || localStorage.getItem("vanta-name-skipped")) return;
    if (location.hash.startsWith("#s=")) return;
    setTimeout(() => this.askName(), 500);
  },
  installApp() {
    const promptEvent = App.state.installPrompt;
    if (!promptEvent) return this.toast("Use your browser menu and choose Install app.");
    promptEvent.prompt();
    App.state.installPrompt = null;
    if (App.settings.installAppBtn) App.settings.installAppBtn.hidden = true;
  },
  async shareChat() {
    const chat = this.activeChat();
    if (!chat || !chat.messages.length) return this.toast("Send a message first.");
    const payload = {
      t: chat.title,
      m: chat.messages.filter((message) => !message.meta?.image).map((message) => [message.role, (message.content || "").slice(0, 4000)])
    };
    let encoded;
    try {
      encoded = "g" + (await this.gzip(JSON.stringify(payload)));
    } catch {
      encoded = btoa(unescape(encodeURIComponent(JSON.stringify(payload)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    }
    const url = `${location.origin}${location.pathname}#s=${encoded}`;
    if (url.length > 14000) return this.toast("This chat is too long for a link. Export Markdown instead.");
    try {
      await App.utils.copy(url);
      this.toast("Share link copied to clipboard.");
    } catch {
      prompt("Copy this share link", url);
    }
  },
  async gzip(text) {
    const stream = new Blob([new TextEncoder().encode(text)]).stream().pipeThrough(new CompressionStream("gzip"));
    const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
    let binary = "";
    bytes.forEach((byte) => binary += String.fromCharCode(byte));
    return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  },
  async openShared() {
    if (!location.hash.startsWith("#s=")) return false;
    const data = location.hash.slice(3);
    try {
      let json;
      if (data.startsWith("g")) json = await new Response(new Blob([Uint8Array.from(atob(data.slice(1).replace(/-/g, "+").replace(/_/g, "/")), (char) => char.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream("gzip"))).text();
      else json = decodeURIComponent(escape(atob(data.replace(/-/g, "+").replace(/_/g, "/"))));
      const parsed = JSON.parse(json);
      const chat = { id: "shared", title: parsed.t || "Shared conversation", folder: "Shared", pinned: false, createdAt: Date.now(), updatedAt: Date.now(), messages: (parsed.m || []).map(([role, content]) => ({ id: App.utils.id("msg"), role, content, createdAt: Date.now() })) };
      App.state.chats = [chat];
      App.state.activeChatId = chat.id;
      document.body.classList.add("shared-mode");
      this.renderAll();
      this.showView("chat");
      this.toast("Shared conversation — read only.");
      return true;
    } catch {
      this.toast("That share link could not be opened.");
      return false;
    }
  },
  onComposerKeydown(event) {
    if (event.key !== "Enter" || event.shiftKey || event.isComposing || event.keyCode === 229) return;
    if (App.state.settings.enterToSend === false) return;
    event.preventDefault();
    if (this.els.composer.requestSubmit) this.els.composer.requestSubmit();
    else this.submitPrompt(new Event("submit", { cancelable: true }));
  },
  async submitPrompt(event) {
    event.preventDefault();
    const content = this.els.promptInput.value.trim();
    if (!content && !App.state.attachments.length) return;
    if (App.state.isStreaming) { App.ai.stop(); return; }
    const chat = this.activeChat();
    const message = { id: App.utils.id("msg"), role: "user", content, attachments: App.state.attachments, createdAt: Date.now() };
    chat.messages.push(message);
    chat.title = chat.title === "New conversation" ? App.utils.titleFrom(content || "Attached files") : chat.title;
    chat.updatedAt = Date.now();
    App.state.attachments = [];
    this.els.promptInput.value = "";
    this.autosize(this.els.promptInput);
    if (App.utils.isCreatorQuestion(content)) {
      chat.messages.push({ id: App.utils.id("msg"), role: "assistant", content: "sarvang,tapas,parth.parv,lakshya.mainowner_shubh", createdAt: Date.now(), meta: { local: true } });
      App.storage.save();
      this.renderAll();
      return;
    }
    this.renderAll();
    if (App.state.imageMode) {
      this.toggleImageMode(false);
      await App.images.generateInChat(content, chat);
      return;
    }
    await App.ai.streamChat(chat);
  },
  renderChatLists() {
    const query = this.els.chatSearch.value.trim().toLowerCase();
    const folder = App.state.activeFolder;
    const chats = App.state.chats.filter((chat) => (folder === "All" || chat.folder === folder) && (!query || `${chat.title} ${chat.folder} ${chat.messages.map((m) => m.content).join(" ")}`.toLowerCase().includes(query)));
    this.els.pinnedList.innerHTML = chats.filter((c) => c.pinned).map((chat) => this.chatItem(chat)).join("") || `<div class="chat-item"><span>No pinned chats</span></div>`;
    this.els.chatList.innerHTML = chats.map((chat) => this.chatItem(chat)).join("");
    document.querySelectorAll(".chat-item[data-id]").forEach((item) => item.addEventListener("click", () => { App.state.activeChatId = item.dataset.id; this.renderActiveChat(); this.renderChatLists(); this.els.sidebar.classList.remove("open"); }));
  },
  renderFolders() {
    const folders = ["All", ...new Set(App.state.chats.map((chat) => chat.folder || "General"))];
    this.els.folderFilter.innerHTML = folders.map((folder) => `<button class="${folder === App.state.activeFolder ? "active" : ""}" data-folder="${App.utils.escape(folder)}" type="button">${App.utils.escape(folder)}</button>`).join("");
    this.els.folderFilter.querySelectorAll("[data-folder]").forEach((button) => button.addEventListener("click", () => {
      App.state.activeFolder = button.dataset.folder;
      this.renderAll();
    }));
  },
  chatItem(chat) {
    const last = chat.messages.at(-1)?.content || "Start a conversation";
    return `<div class="chat-item ${chat.id === App.state.activeChatId ? "active" : ""}" data-id="${chat.id}"><strong>${App.utils.escape(chat.title)}</strong><span>${chat.pinned ? "Pinned • " : ""}${App.utils.escape(chat.folder || "General")} • ${App.utils.escape(last)}</span></div>`;
  },
  renderActiveChat() {
    const chat = this.activeChat();
    if (!chat) return;
    App.state.activeChatId = chat.id;
    this.els.chatTitle.textContent = chat.title;
    this.els.chatMeta.textContent = `${chat.messages.length} messages • ${chat.folder}`;
    this.els.pinChatBtn.textContent = chat.pinned ? "Unpin" : "Pin";
    this.els.chatView.classList.toggle("is-empty", !chat.messages.length);
    if (!chat.messages.length) {
      const name = (App.state.settings.profileName || "").trim();
      const heading = name ? `How can I help, ${App.utils.escape(name)}?` : "What can I help with?";
      this.els.messages.innerHTML = `<div class="chat-home"><h1>${heading}</h1><div class="home-suggestions"><button class="home-suggestion" type="button" data-home="image"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="8.5" cy="9.5" r="1.6"/><path d="M4.5 16.5l4.6-4.3 3.4 3.1 2.8-2.6 3.9 3.6"/></svg>Create an image or sticker</button><button class="home-suggestion" type="button" data-home="write"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20c3.5.5 5.5-1 7-3l8-8a2.5 2.5 0 0 0-3.5-3.5l-8 8C6 15 4.5 17 4 20Z"/><path d="M4 20l3.5-.5"/></svg>Write or edit</button><button class="home-suggestion" type="button" data-home="web"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.4 2.3 3.6 5.2 3.6 8.5s-1.2 6.2-3.6 8.5c-2.4-2.3-3.6-5.2-3.6-8.5S9.6 5.8 12 3.5Z"/></svg>Search the web</button></div></div>`;
      requestAnimationFrame(() => { this.els.messages.scrollTop = 0; });
      this.els.messages.querySelectorAll("[data-home]").forEach((button) => button.addEventListener("click", () => {
        const kind = button.dataset.home;
        if (kind === "image") { this.toggleImageMode(true); this.els.promptInput.focus(); }
        if (kind === "write") this.insertPrompt("Help me write ");
        if (kind === "web") { this.insertPrompt("Search the web for "); this.toast("This build has no live browsing; answers come from the model."); }
      }));
      return;
    }
    this.els.messages.innerHTML = chat.messages.map((message) => this.messageHtml(message)).join("");
    this.populatePersonas();
    this.enhanceCodeBlocks();
    this.enhanceMessageActions();
    this.scrollToBottom();
  },
  typingMarkup() { return `<span class="typing" role="status" aria-label="Thinking"><i></i><i></i><i></i></span>`; },
  setSending(streaming) {
    const button = this.els.sendBtn;
    if (!button) return;
    button.innerHTML = streaming
      ? `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="2.5" fill="currentColor" stroke="none"/></svg>`
      : `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19.5V5"/><path d="M6 11l6-6 6 6"/></svg>`;
    button.setAttribute("aria-label", streaming ? "Stop generating" : "Send message");
    button.title = streaming ? "Stop generating" : "Send message";
    button.classList.toggle("is-stopping", streaming);
  },
  icon(name) {
    const icons = {
      copy: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M6.5 15H5.5A2.5 2.5 0 0 1 3 12.5v-7A2.5 2.5 0 0 1 5.5 3h7A2.5 2.5 0 0 1 15 5.5v1"/></svg>`,
      up: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 21V10l3.6-7 1.7.8a2 2 0 0 1 1 2.6L12.4 10H18a2 2 0 0 1 2 2.3l-1.2 6.6A2 2 0 0 1 16.8 21H7Z"/><path d="M7 21H4a1 1 0 0 1-1-1V11a1 1 0 0 1 1-1h3"/></svg>`,
      down: `<svg viewBox="0 0 24 24" aria-hidden="true" class="flip"><path d="M7 21V10l3.6-7 1.7.8a2 2 0 0 1 1 2.6L12.4 10H18a2 2 0 0 1 2 2.3l-1.2 6.6A2 2 0 0 1 16.8 21H7Z"/><path d="M7 21H4a1 1 0 0 1-1-1V11a1 1 0 0 1 1-1h3"/></svg>`,
      retry: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 12a8.5 8.5 0 1 1-2.6-6.1"/><path d="M20.5 3.5V9H15"/></svg>`
    };
    return icons[name] || "";
  },
  messageActions(message) {
    const feedback = message.meta?.feedback;
    const isLast = this.activeChat()?.messages.at(-1)?.id === message.id;
    return `<div class="msg-actions"><button type="button" data-msg-action="copy" title="Copy" aria-label="Copy response">${this.icon("copy")}</button><button type="button" data-msg-action="up" title="Good response" aria-label="Good response" class="${feedback === "up" ? "active" : ""}">${this.icon("up")}</button><button type="button" data-msg-action="down" title="Bad response" aria-label="Bad response" class="${feedback === "down" ? "active" : ""}">${this.icon("down")}</button>${isLast ? `<button type="button" data-msg-action="retry" title="Regenerate" aria-label="Regenerate response">${this.icon("retry")}</button>` : ""}</div>`;
  },
  enhanceMessageActions() {
    const chat = this.activeChat();
    if (!chat) return;
    this.els.messages.querySelectorAll("[data-msg-action]").forEach((button) => button.addEventListener("click", () => {
      const id = button.closest(".message")?.dataset.msg;
      const message = chat.messages.find((item) => item.id === id);
      if (!message) return;
      const action = button.dataset.msgAction;
      if (action === "copy") App.utils.copy(message.content).then(() => this.toast("Copied to clipboard.")).catch(() => this.toast("Clipboard is unavailable."));
      if (action === "retry") { this.regenerateLastResponse(); return; }
      if (action === "up" || action === "down") {
        message.meta = message.meta || {};
        message.meta.feedback = message.meta.feedback === action ? null : action;
        App.storage.save();
        this.els.messages.querySelector(`.message[data-msg="${id}"] [data-msg-action="up"]`)?.classList.toggle("active", message.meta.feedback === "up");
        this.els.messages.querySelector(`.message[data-msg="${id}"] [data-msg-action="down"]`)?.classList.toggle("active", message.meta.feedback === "down");
      }
    }));
  },
  messageHtml(message) {
    const waiting = message.role === "assistant" && !message.content && message.meta && message.meta.streaming;
    const image = message.meta?.image;
    const showText = !image || image.error;
    const content = waiting ? this.typingMarkup() : message.role === "assistant" ? this.renderMarkdown(message.content) : App.utils.escape(message.content).replace(/\n/g, "<br>");
    const files = (message.attachments || []).map((file) => file.type.startsWith("image/") ? `<img src="${file.dataUrl}" alt="${App.utils.escape(file.name)}" style="max-width:220px;border-radius:16px;margin-top:8px">` : `<div class="attachment-chip">📎 ${App.utils.escape(file.name)}</div>`).join("");
    const actions = message.role === "assistant" && message.content && !waiting ? this.messageActions(message) : "";
    const stamp = App.state.settings.showTimestamps && message.createdAt ? `<time class="msg-time">${new Date(message.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</time>` : "";
    const imageMarkup = image ? `<figure class="msg-image">${image.url ? `<img src="${image.url}" alt="${App.utils.escape(image.prompt)}" loading="lazy"><figcaption>${App.utils.escape(image.prompt)}</figcaption>` : this.typingMarkup()}</figure>` : "";
    return `<article class="message ${message.role}" data-msg="${message.id}"><div class="message-avatar">${message.role === "user" ? "Y" : "V"}</div><div class="bubble-col"><div class="bubble">${imageMarkup}${showText ? content : ""}${files}</div>${stamp}${actions}</div></article>`;
  },
  renderMarkdown(text) {
    if (window.marked?.parse) return window.marked.parse(text || "");
    return App.utils.escape(text || "").replace(/\n/g, "<br>");
  },
  enhanceCodeBlocks() {
    this.els.messages.querySelectorAll("pre code").forEach((code) => {
      if (window.hljs?.highlightElement) window.hljs.highlightElement(code);
      const wrap = document.createElement("div");
      wrap.className = "code-wrap";
      const pre = code.parentElement;
      pre.parentNode.insertBefore(wrap, pre);
      wrap.appendChild(pre);
      const button = document.createElement("button");
      button.className = "copy-code";
      button.textContent = "Copy";
      button.addEventListener("click", () => App.utils.copy(code.innerText).then(() => this.toast("Code copied.")));
      wrap.appendChild(button);
    });
  },
  renderAttachments() {
    this.els.attachmentStrip.innerHTML = App.state.attachments.map((file, index) => `<div class="attachment-chip">${file.type.startsWith("image/") ? `<img src="${file.dataUrl}" alt="">` : "📄"}<span>${App.utils.escape(file.name)}</span><button data-remove="${index}" type="button">×</button></div>`).join("");
    this.els.attachmentStrip.querySelectorAll("[data-remove]").forEach((button) => button.addEventListener("click", () => { App.state.attachments.splice(Number(button.dataset.remove), 1); this.renderAttachments(); }));
  },
  async addFiles(files) {
    const accepted = files.filter((file) => file.size <= 10 * 1024 * 1024);
    const parsed = await Promise.all(accepted.map(App.utils.readFileAttachment));
    App.state.attachments.push(...parsed);
    this.renderAttachments();
    if (files.length !== accepted.length) this.toast("Some files were larger than 10 MB and skipped.");
  },
  renameActiveChat() {
    const chat = this.activeChat();
    const title = prompt("Rename chat", chat.title)?.trim();
    if (title) { chat.title = title; chat.updatedAt = Date.now(); App.storage.save(); this.renderAll(); }
  },
  moveActiveChat() {
    const chat = this.activeChat();
    const folder = prompt("Move chat to folder", chat.folder || "General")?.trim();
    if (!folder) return;
    chat.folder = folder;
    chat.updatedAt = Date.now();
    App.state.activeFolder = folder;
    App.storage.save();
    this.renderAll();
  },
  togglePin() { const chat = this.activeChat(); chat.pinned = !chat.pinned; chat.updatedAt = Date.now(); App.storage.save(); this.renderAll(); },
  exportActiveChatMarkdown() {
    const chat = this.activeChat();
    if (!chat) return;
    const markdown = App.utils.chatToMarkdown(chat);
    App.utils.download(`data:text/markdown;charset=utf-8,${encodeURIComponent(markdown)}`, `${App.utils.slug(chat.title)}.md`);
    this.toast("Chat exported as Markdown.");
  },
  async regenerateLastResponse() {
    const chat = this.activeChat();
    if (!chat || App.state.isStreaming) return;
    const lastUserIndex = chat.messages.map((message) => message.role).lastIndexOf("user");
    if (lastUserIndex === -1) return this.toast("Send a message first.");
    const lastImage = [...chat.messages].reverse().find((message) => message.meta?.image);
    const imagePrompt = lastImage?.meta.image.prompt;
    chat.messages = chat.messages.slice(0, lastUserIndex + 1);
    chat.updatedAt = Date.now();
    App.storage.save();
    this.renderAll();
    if (imagePrompt) { await App.images.generateInChat(imagePrompt, chat); return; }
    await App.ai.streamChat(chat);
  },
  deleteActiveChat() {
    const chat = this.activeChat();
    if (!chat || !confirm(`Delete "${chat.title}"?`)) return;
    App.state.chats = App.state.chats.filter((item) => item.id !== chat.id);
    App.state.activeChatId = App.state.chats[0]?.id || null;
    if (!App.state.chats.length) this.createChat(false);
    App.storage.save(); this.renderAll();
  },
  openCommands() {
    this.els.commandPalette.showModal();
    this.els.commandInput.value = "";
    this.renderCommands();
    this.els.commandInput.focus();
  },
  onCommandKeydown(event) {
    const rows = this.commandRows || [];
    if (!rows.length) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      this.commandIndex = (this.commandIndex + (event.key === "ArrowDown" ? 1 : -1) + rows.length) % rows.length;
      this.highlightCommand();
    }
    if (event.key === "Enter") {
      event.preventDefault();
      rows[this.commandIndex]?.[1]();
      this.closeOverlays();
    }
  },
  highlightCommand() {
    this.els.commandList.querySelectorAll(".command-item").forEach((node, index) => node.classList.toggle("active", index === this.commandIndex));
    this.els.commandList.querySelector(".command-item.active")?.scrollIntoView({ block: "nearest" });
  },
  renderCommands() {
    const query = this.els.commandInput.value.toLowerCase();
    const commands = [
      ["New chat", () => this.createChat()],
      ["Share this chat", () => this.shareChat()],
      ["Open gallery", () => this.showView("gallery")],
      ["Open scheduled prompts", () => this.showView("scheduled")],
      ["Open library", () => this.showView("library")],
      ["Open plugins", () => this.showView("plugins")],
      ["Open explore", () => this.showView("explore")],
      ["Open settings", () => this.showView("settings")],
      ["Export chats", () => App.settings.exportData()],
      ["Export current chat as Markdown", () => this.exportActiveChatMarkdown()],
      ["Regenerate last answer", () => this.regenerateLastResponse()],
      ["Delete this chat", () => this.deleteActiveChat()],
      ["Delete all chats and images", () => App.settings.clearData()],
      ["Delete generated images", () => { if (!confirm("Delete every generated image?")) return; App.state.gallery = []; App.storage.save(); App.images.render(); this.toast("Images deleted."); }]
    ];
    const chatCommands = App.state.chats.map((chat) => [`Open: ${chat.title}`, () => { App.state.activeChatId = chat.id; this.showView("chat"); this.renderAll(); }]);
    const rows = [...commands, ...chatCommands].filter(([label]) => label.toLowerCase().includes(query));
    this.commandRows = rows;
    this.commandIndex = Math.min(this.commandIndex || 0, Math.max(rows.length - 1, 0));
    this.els.commandList.innerHTML = rows.map(([label], index) => `<button class="command-item ${index === this.commandIndex ? "active" : ""}" data-command="${index}" type="button"><span>${App.utils.escape(label)}</span><kbd>Enter</kbd></button>`).join("");
    this.els.commandList.querySelectorAll("[data-command]").forEach((button) => button.addEventListener("click", () => { rows[Number(button.dataset.command)][1](); this.closeOverlays(); }));
  },
  closeOverlays() { document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close()); this.els.dropOverlay.classList.remove("active"); },
  setStatus(text, mode = "ready") { this.els.statusPill.lastChild.textContent = ` ${text}`; this.els.statusPill.dataset.mode = mode; },
  insertPrompt(text) {
    const current = this.els.promptInput.value.trim();
    this.els.promptInput.value = current ? `${text}\n\n${current}` : text;
    this.autosize(this.els.promptInput);
    this.els.promptInput.focus();
  },
  updateUsage(tokens, seconds) { App.state.lastUsage = { tokens, seconds }; this.els.usageStats.textContent = `${tokens} tokens • ${seconds.toFixed(1)}s`; },
  toast(text) { const node = document.createElement("div"); node.className = "toast"; node.textContent = text; this.els.toastStack.appendChild(node); setTimeout(() => node.remove(), 3600); },
  scrollToBottom() { requestAnimationFrame(() => this.els.messages.scrollTop = this.els.messages.scrollHeight); },
  autosize(textarea) { textarea.style.height = "auto"; textarea.style.height = `${Math.min(textarea.scrollHeight, 180)}px`; }
});

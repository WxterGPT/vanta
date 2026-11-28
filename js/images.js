/* Vanta image module. Generates OpenRouter images and manages gallery history. */
const App = window.App;

Object.assign(App.images, {
  els: {},
  init() {
    ["imagePrompt","imageModelSelect","imageQuality","generateImageBtn","galleryGrid","imageModal","imagePreview","imagePreviewPrompt","imageModalClose"].forEach((id) => this.els[id] = document.getElementById(id));
    this.els.imageModelSelect.innerHTML = App.settings.imageModels.map((model) => `<option value="${model.id}">${model.name}</option>`).join("");
    this.els.imageModelSelect.value = App.state.settings.imageModel;
    this.els.imageQuality.value = App.state.settings.imageQuality;
    this.els.generateImageBtn.addEventListener("click", () => this.generate());
    this.els.imageModelSelect.addEventListener("change", () => App.settings.update({ imageModel: this.els.imageModelSelect.value }));
    this.els.imageQuality.addEventListener("change", () => App.settings.update({ imageQuality: this.els.imageQuality.value }));
    this.els.imageModalClose.addEventListener("click", () => this.els.imageModal.close());
    this.render();
  },
  async generate(prompt = this.els.imagePrompt.value.trim()) {
    if (!prompt) return App.ui.toast("Describe the image first.");
    const key = App.state.settings.apiKey;
    App.ui.setStatus("Generating image", "busy");
    this.els.generateImageBtn.disabled = true;
    try {
      const response = await App.utils.withTimeout(fetch(key ? "https://openrouter.ai/api/v1/images" : "/api/image", {
        method: "POST",
        headers: key
          ? { "Content-Type": "application/json", "Authorization": `Bearer ${key}`, "HTTP-Referer": location.href, "X-Title": "Vanta" }
          : { "Content-Type": "application/json" },
        body: JSON.stringify({ model: App.state.settings.imageModel, prompt, n: 1, resolution: this.resolutionForQuality(App.state.settings.imageQuality), output_format: "png" })
      }), 120000);
      if (!response.ok) throw await App.ai.apiError(response);
      const data = await response.json();
      const first = data.data?.[0];
      const url = first?.b64_json ? `data:${first.media_type || "image/png"};base64,${first.b64_json}` : first?.url || "";
      if (!url) throw new Error("The image model returned no image.");
      const stored = await this.shrink(url);
      App.state.gallery.unshift({ id: App.utils.id("img"), prompt, url: stored, favorite: false, model: App.state.settings.imageModel, quality: App.state.settings.imageQuality, createdAt: Date.now() });
      App.storage.save();
      this.render();
      App.ui.toast("Image generated.");
    } catch (error) {
      App.ui.toast(App.ai.friendlyError(error));
    } finally {
      this.els.generateImageBtn.disabled = false;
      App.ui.setStatus("Ready", "ready");
    }
  },
  async requestImage(prompt) {
    const key = App.state.settings.apiKey;
    const response = await App.utils.withTimeout(fetch(key ? "https://openrouter.ai/api/v1/images" : "/api/image", {
      method: "POST",
      headers: key
        ? { "Content-Type": "application/json", "Authorization": `Bearer ${key}`, "HTTP-Referer": location.href, "X-Title": "Vanta" }
        : { "Content-Type": "application/json" },
      body: JSON.stringify({ model: App.state.settings.imageModel, prompt, n: 1, resolution: this.resolutionForQuality(App.state.settings.imageQuality), output_format: "png" })
    }), 120000);
    if (!response.ok) throw await App.ai.apiError(response);
    const data = await response.json();
    const first = data.data?.[0];
    const url = first?.b64_json ? `data:${first.media_type || "image/png"};base64,${first.b64_json}` : first?.url || "";
    if (!url) throw new Error("The image model returned no image.");
    return this.shrink(url);
  },
  async generateInChat(prompt, chat) {
    const message = { id: App.utils.id("msg"), role: "assistant", content: "", createdAt: Date.now(), meta: { image: { prompt, url: "" }, model: App.state.settings.imageModel } };
    chat.messages.push(message);
    chat.updatedAt = Date.now();
    App.ui.setStatus("Generating image", "busy");
    App.ui.renderActiveChat();
    App.ui.setSending(true);
    try {
      const url = await this.requestImage(prompt);
      message.meta.image.url = url;
      message.content = `Image: ${prompt}`;
      App.state.gallery.unshift({ id: App.utils.id("img"), prompt, url, favorite: false, model: App.state.settings.imageModel, quality: App.state.settings.imageQuality, createdAt: Date.now() });
      App.ui.toast("Image generated.");
    } catch (error) {
      message.meta.image.error = true;
      message.content = App.ai.friendlyError(error);
      App.ui.toast(message.content);
    } finally {
      App.ui.setSending(false);
      App.ui.setStatus("Ready", "ready");
      App.storage.save();
      App.ui.renderChatLists();
      App.ui.renderActiveChat();
    }
  },
  resolutionForQuality(quality) { return quality === "ultra" ? "4K" : quality === "hd" ? "2K" : "1K"; },
  async shrink(dataUrl, maxBytes = 700000) {
    if (!dataUrl.startsWith("data:") || dataUrl.length <= maxBytes) return dataUrl;
    try {
      const image = await new Promise((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = reject;
        el.src = dataUrl;
      });
      const scale = Math.min(1, 1536 / Math.max(image.width, image.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(image.width * scale);
      canvas.height = Math.round(image.height * scale);
      canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL("image/webp", 0.9);
    } catch {
      return dataUrl;
    }
  },
  render() {
    if (!this.els.galleryGrid) return;
    this.els.galleryGrid.innerHTML = App.state.gallery.map((image) => `<article class="image-card" data-id="${image.id}"><img loading="lazy" src="${image.url}" alt="${App.utils.escape(image.prompt)}"><p>${App.utils.escape(image.prompt)}</p><div class="card-actions"><button data-action="preview">Preview</button><button data-action="download">Download</button><button data-action="regenerate">Regenerate</button><button data-action="favorite">${image.favorite ? "Unfavorite" : "Favorite"}</button><button data-action="delete">Delete</button></div></article>`).join("") || `<div class="settings-card"><h3>No images yet</h3><p>Describe an image above and generate your first card.</p></div>`;
    this.els.galleryGrid.querySelectorAll(".image-card").forEach((card) => card.addEventListener("click", (event) => this.handleCard(event, card.dataset.id)));
  },
  handleCard(event, id) {
    const action = event.target.dataset.action;
    if (!action) return;
    const image = App.state.gallery.find((item) => item.id === id);
    if (!image) return;
    if (action === "preview") this.preview(image);
    if (action === "download") App.utils.download(image.url, `${App.utils.slug(image.prompt)}.png`);
    if (action === "regenerate") this.generate(image.prompt);
    if (action === "favorite") { image.favorite = !image.favorite; App.storage.save(); this.render(); }
    if (action === "delete" && confirm("Delete this image?")) { App.state.gallery = App.state.gallery.filter((item) => item.id !== id); App.storage.save(); this.render(); }
  },
  preview(image) { this.els.imagePreview.src = image.url; this.els.imagePreviewPrompt.textContent = image.prompt; this.els.imageModal.showModal(); }
});

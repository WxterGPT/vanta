/* Vanta utilities. Small reusable helpers with no standalone globals. */
const App = window.App;

Object.assign(App.utils, {
  id(prefix = "id") { return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`; },
  escape(value = "") { return String(value).replace(/[&<>"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[char])); },
  titleFrom(text = "") { return text.replace(/[#*_`>\-]/g, "").trim().split(/\s+/).slice(0, 7).join(" ") || "New conversation"; },
  slug(text = "image") { return text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 56) || "image"; },
  estimateTokens(text = "") { return Math.max(1, Math.ceil(text.length / 4)); },
  isCreatorQuestion(text = "") {
    const normalized = text.toLowerCase().replace(/[^a-z0-9_ ]+/g, " ").replace(/\s+/g, " ").trim();
    if (!normalized) return false;
    const asksIdentity = /\b(who|whom|whose|creator|creators|created|made|built|developed|developer|developers|owner|owners|founder|founders|team|author|authors|maker|makers)\b/.test(normalized);
    const targetsApp = /\b(you|your|ai|vanta|vanta ai|assistant|app|bot|chatbot|model)\b/.test(normalized);
    const directCredit = /\b(creator|creators|owner|owners|developer|developers|founder|founders|maker|makers)\b/.test(normalized);
    return asksIdentity && (targetsApp || directCredit);
  },
  chatToMarkdown(chat) {
    const lines = [`# ${chat.title}`, "", `Folder: ${chat.folder || "General"}`, `Exported: ${new Date().toLocaleString()}`, ""];
    chat.messages.forEach((message) => {
      lines.push(`## ${message.role === "user" ? "You" : "Vanta"}`, "", message.content || "");
      (message.attachments || []).forEach((file) => lines.push("", `- Attachment: ${file.name} (${file.type || "file"})`));
      lines.push("");
    });
    return lines.join("\n");
  },
  copy(text) { return navigator.clipboard?.writeText(text) || Promise.reject(new Error("Clipboard is unavailable.")); },
  download(urlOrData, filename) {
    const link = document.createElement("a");
    link.href = urlOrData;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
  },
  onShortcut(key, handler) {
    document.addEventListener("keydown", (event) => {
      const isCtrl = event.ctrlKey || event.metaKey;
      if (!isCtrl || event.key.toLowerCase() !== key.toLowerCase()) return;
      event.preventDefault();
      handler(event);
    });
  },
  withTimeout(promise, ms) {
    const timeout = new Promise((_, reject) => setTimeout(() => {
      const error = new Error("Timed out");
      error.name = "TimeoutError";
      reject(error);
    }, ms));
    return Promise.race([promise, timeout]);
  },
  async readFileAttachment(file) {
    const base = { id: App.utils.id("file"), name: file.name, type: file.type || "application/octet-stream", size: file.size };
    if (file.type.startsWith("image/")) return { ...base, dataUrl: await App.utils.readAsDataUrl(file), text: "" };
    if (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")) {
      const buffer = await file.arrayBuffer();
      return { ...base, dataUrl: "", text: App.utils.extractPdfText(buffer) || "PDF attached, but no readable text could be extracted in browser-only mode." };
    }
    return { ...base, dataUrl: "", text: await file.text() };
  },
  extractPdfText(buffer) {
    const raw = new TextDecoder("latin1").decode(buffer);
    const strings = [...raw.matchAll(/\(([^()]|\\.){3,}\)/g)].map((match) => match[0].slice(1, -1).replace(/\\([nrtbf()\\])/g, " "));
    return strings.join(" ").replace(/\s+/g, " ").trim().slice(0, 24000);
  },
  readAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }
});

/* Vanta OpenRouter chat module. Streams responses and normalizes API failures. */
const App = window.App;

Object.assign(App.ai, {
  endpoint: "https://openrouter.ai/api/v1/chat/completions",
  sharedEndpoint: "/api/chat",
  stop() {
    App.state.abortController?.abort();
    App.state.isStreaming = false;
    App.ui.setStatus("Stopped", "stopped");
  },
  async streamChat(chat) {
    const key = App.state.settings.apiKey;
    const assistant = { id: App.utils.id("msg"), role: "assistant", content: "", createdAt: Date.now(), meta: { model: App.state.settings.model, streaming: true } };
    chat.messages.push(assistant);
    App.state.isStreaming = true;
    App.state.abortController = new AbortController();
    const started = performance.now();
    App.ui.setStatus("Streaming", "busy");
    App.ui.setSending(true);
    App.ui.renderActiveChat();
    try {
      const messages = this.toOpenRouterMessages(chat.messages, chat);
      const response = await App.utils.withTimeout(fetch(key ? this.endpoint : this.sharedEndpoint, {
        method: "POST",
        headers: key
          ? { "Content-Type": "application/json", "Authorization": `Bearer ${key}`, "HTTP-Referer": location.href, "X-Title": "Vanta" }
          : { "Content-Type": "application/json" },
        body: JSON.stringify({ model: App.state.settings.model, messages, stream: true, temperature: App.state.settings.temperature ?? 0.7 }),
        signal: App.state.abortController.signal
      }), 45000);
      if (!response.ok) throw await this.apiError(response);
      await this.readStream(response, (token) => {
        assistant.content += token;
        this.patchLastAssistant(assistant.content);
      });
      const seconds = (performance.now() - started) / 1000;
      App.ui.updateUsage(App.utils.estimateTokens(chat.messages.map((m) => m.content).join(" ")), seconds);
      App.ui.setStatus("Ready", "ready");
      if (App.state.settings.voiceAutoSpeak) App.voice.speak(assistant.content);
    } catch (error) {
      if (error.name === "AbortError") assistant.content += "\n\n_Response stopped._";
      else assistant.content = this.friendlyError(error);
      App.ui.renderActiveChat();
      App.ui.toast(error.name === "AbortError" ? "Response stopped." : assistant.content);
      App.ui.setStatus("Needs attention", "error");
    } finally {
      if (assistant.meta) delete assistant.meta.streaming;
      App.state.isStreaming = false;
      App.ui.setSending(false);
      chat.updatedAt = Date.now();
      App.storage.save();
      App.ui.renderChatLists();
      App.ui.renderActiveChat();
    }
  },
  toOpenRouterMessages(messages, chat) {
    const preset = App.settings.presetFor?.(chat);
    const think = App.state.settings.think ? "Think the problem through step by step before answering, then reply with the final answer only." : "";
    const systemPrompt = [preset?.prompt || App.state.settings.systemPrompt, think].filter(Boolean).join("\n\n").trim();
    const output = systemPrompt ? [{ role: "system", content: systemPrompt }] : [];
    output.push(...messages.filter((message) => message.role !== "system" && !message.meta?.image).map((message) => {
      const files = (message.attachments || []).map((file) => file.type.startsWith("image/") ? { type: "image_url", image_url: { url: file.dataUrl } } : { type: "text", text: `Attached file ${file.name}:\n${file.text || "[binary file attached]"}` });
      if (!files.length) return { role: message.role, content: message.content || "" };
      return { role: message.role, content: [{ type: "text", text: message.content || "Please analyze the attached files." }, ...files] };
    }));
    return output;
  },
  async readStream(response, onToken) {
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith("data:")) continue;
        const payload = trimmed.slice(5).trim();
        if (payload === "[DONE]") return;
        try { onToken(JSON.parse(payload).choices?.[0]?.delta?.content || ""); } catch { /* Ignore malformed SSE keepalives. */ }
      }
    }
  },
  patchLastAssistant(content) {
    const article = App.ui.els.messages.querySelector(".message.assistant:last-child .bubble");
    if (!article) { App.ui.renderActiveChat(); return; }
    if (!content) { article.innerHTML = App.ui.typingMarkup(); return; }
    article.innerHTML = App.ui.renderMarkdown(content);
    App.ui.scrollToBottom();
  },
  async apiError(response) {
    let detail = "";
    try { detail = (await response.json()).error?.message || ""; } catch { detail = await response.text(); }
    const error = new Error(detail || response.statusText);
    error.status = response.status;
    return error;
  },
  friendlyError(error) {
    if (error.status === 401) return "OpenRouter rejected the API key. Check Settings and save a valid key.";
    if (error.status === 429) return error.message || "Rate limit reached. Wait a moment or switch models.";
    if (error.status === 503) return error.message || "Shared chat is not configured on this site. Add your own key in Settings.";
    if (error.status === 402) return error.message || "This OpenRouter account has no credits for that model. Free chat models still work.";
    if (error.status === 400 && error.message) return error.message;
    if (error.status >= 500) return "OpenRouter is having server trouble. Try again shortly.";
    if (error.name === "TimeoutError") return "The request timed out. Your network or model may be slow right now.";
    return `Network problem: ${error.message || "request failed"}`;
  }
});

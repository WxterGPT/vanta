/* Vanta voice module. Wraps Web Speech recognition and synthesis with graceful fallback. */
const App = window.App;

Object.assign(App.voice, {
  recognition: null,
  voices: [],
  init() {
    this.button = document.getElementById("voiceBtn");
    this.select = document.getElementById("voiceSelect");
    this.autoSpeak = document.getElementById("voiceAutoSpeak");
    this.autoSpeak.checked = Boolean(App.state.settings.voiceAutoSpeak);
    this.autoSpeak.addEventListener("change", () => App.settings.update({ voiceAutoSpeak: this.autoSpeak.checked }));
    this.button.addEventListener("click", () => this.toggleRecognition());
    this.loadVoices();
    window.speechSynthesis?.addEventListener?.("voiceschanged", () => this.loadVoices());
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) { this.button.disabled = true; this.button.title = "Speech recognition is not supported in this browser"; return; }
    this.recognition = new SpeechRecognition();
    this.recognition.continuous = false;
    this.recognition.interimResults = true;
    this.recognition.onresult = (event) => {
      const text = [...event.results].map((result) => result[0].transcript).join(" ");
      App.ui.els.promptInput.value = text;
      App.ui.autosize(App.ui.els.promptInput);
    };
    this.recognition.onend = () => this.button.classList.remove("recording");
    this.recognition.onerror = () => { this.button.classList.remove("recording"); App.ui.toast("Voice capture stopped."); };
  },
  loadVoices() {
    this.voices = window.speechSynthesis?.getVoices?.() || [];
    if (!this.select) return;
    this.select.innerHTML = [`<option value="">System default</option>`, ...this.voices.map((voice) => `<option value="${App.utils.escape(voice.name)}">${App.utils.escape(voice.name)} (${voice.lang})</option>`)].join("");
    this.select.value = App.state.settings.voiceName || "";
    this.select.onchange = () => App.settings.update({ voiceName: this.select.value });
  },
  toggleRecognition() {
    if (!this.recognition) return App.ui.toast("Speech recognition is not available in this browser.");
    if (this.button.classList.contains("recording")) { this.recognition.stop(); return; }
    this.button.classList.add("recording");
    this.recognition.start();
  },
  speak(text) {
    if (!text || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text.replace(/```[\s\S]*?```/g, "code block omitted"));
    utterance.voice = this.voices.find((voice) => voice.name === App.state.settings.voiceName) || null;
    window.speechSynthesis.speak(utterance);
  }
});


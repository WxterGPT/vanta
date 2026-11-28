/* Vanta background effects. Draws the hacker theme's matrix rain on a
   fixed canvas and leaves it idle for every other theme. */
const App = window.App;

Object.assign(App.effects, {
  ready: false,
  active: false,
  raf: null,
  canvas: null,
  ctx: null,
  init() {
    this.canvas = document.createElement("canvas");
    this.canvas.id = "matrixRain";
    this.canvas.setAttribute("aria-hidden", "true");
    document.body.appendChild(this.canvas);
    this.ctx = this.canvas.getContext("2d");
    this.ready = true;
    addEventListener("resize", () => {
      if (!this.active) return;
      this.stop();
      this.start();
    });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) this.stop();
      else if (this.active) this.start();
    });
    this.sync(document.documentElement.dataset.theme);
  },
  sync(theme) {
    this.active = theme === "hacker";
    if (!this.ready) return;
    if (this.active) this.start();
    else this.stop();
  },
  resize() {
    this.canvas.width = innerWidth;
    this.canvas.height = innerHeight;
  },
  start() {
    if (this.raf || !this.active) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    this.resize();
    const ctx = this.ctx;
    const fontSize = 16;
    const chars = "アイウエオカキクケコサシスセソタチツテトナニヌネノ0123456789<>/[]{}#$%&*";
    const drops = Array.from({ length: Math.ceil(innerWidth / fontSize) }, () => Math.random() * -60);
    let last = 0;
    const draw = (time) => {
      if (!this.active) return;
      this.raf = requestAnimationFrame(draw);
      if (time - last < 70) return;
      last = time;
      ctx.fillStyle = "rgba(4, 10, 6, 0.14)";
      ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
      ctx.font = `${fontSize}px ui-monospace, monospace`;
      for (let i = 0; i < drops.length; i++) {
        const char = chars[Math.floor(Math.random() * chars.length)];
        ctx.fillStyle = Math.random() > 0.985 ? "#d9ffe9" : "#00ff88";
        ctx.fillText(char, i * fontSize, drops[i] * fontSize);
        if (drops[i] * fontSize > this.canvas.height && Math.random() > 0.975) drops[i] = 0;
        drops[i] += 1;
      }
    };
    this.raf = requestAnimationFrame(draw);
  },
  stop() {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = null;
    this.ctx?.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }
});

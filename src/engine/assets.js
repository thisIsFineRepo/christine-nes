// Manifest-driven asset manager. Every texture is looked up by manifest id; frame contracts,
// origins and animation timing come from JSON so art can be replaced without code changes.
export class Assets {
  constructor(root = 'assets/') {
    this.root = root;
    this.manifest = null;
    this.byId = new Map();
    this.images = new Map();
    this.data = {};
    this.diagnostics = [];
    this.version = 0;
    this.overrides = new Map(); // id -> HTMLImageElement/Canvas supplied by the inspector
  }
  async load(bust = false) {
    const q = bust ? `?v=${Date.now()}` : globalThis.BUILD ? `?v=${globalThis.BUILD}` : '';
    this.manifest = await (await fetch(`${this.root}manifest.json${q}`)).json();
    this.byId = new Map(this.manifest.assets.map(a => [a.id, a]));
    this.diagnostics = [];
    await Promise.all(this.manifest.assets.map(a => this.loadImage(a, q)));
    for (const [k, p] of Object.entries(this.manifest.data || {})) this.data[k] = await (await fetch(this.root + p + q)).json();
    this.version++;
    return this;
  }
  loadImage(a, q = '') {
    return new Promise(res => {
      if (this.overrides.has(a.id)) { this.images.set(a.id, this.overrides.get(a.id)); this.check(a); return res(); }
      const img = new Image();
      img.onload = () => { this.images.set(a.id, img); this.check(a); res(); };
      img.onerror = () => { this.diagnostics.push({ id: a.id, level: 'error', msg: `missing ${a.path}` }); res(); };
      img.src = this.root + a.path + q;
    });
  }
  check(a) {
    const img = this.images.get(a.id);
    if (a.columns && a.frame_width) {
      const ew = a.frame_width * a.columns, eh = a.frame_height * (a.rows || 1);
      if (img.width !== ew || img.height !== eh) this.diagnostics.push({ id: a.id, level: 'error', msg: `size ${img.width}x${img.height} != contract ${ew}x${eh}` });
    }
  }
  async reload() { await this.load(true); }
  replace(id, img) { this.overrides.set(id, img); this.images.set(id, img); const a = this.byId.get(id); this.check(a); this.version++; }
  clearOverride(id) { this.overrides.delete(id); }
  get(id) { return this.byId.get(id); }
  img(id) { return this.images.get(id); }
  // Draw frame `index` of sprite sheet `id` with its origin at (x, y). Integer pixel placement only.
  draw(ctx, id, index, x, y, { flip = false, alpha = 1 } = {}) {
    const a = this.byId.get(id), img = this.images.get(id);
    if (!a || !img) return;
    const fw = a.frame_width || img.width, fh = a.frame_height || img.height, cols = a.columns || 1;
    const sx = (index % cols) * fw, sy = Math.floor(index / cols) * fh;
    const ox = a.origin?.x ?? 0, oy = a.origin?.y ?? 0;
    const dx = Math.round(x - (flip ? fw - ox : ox)), dy = Math.round(y - oy);
    if (alpha !== 1) ctx.globalAlpha = alpha;
    if (flip) { ctx.save(); ctx.translate(dx + fw, dy); ctx.scale(-1, 1); ctx.drawImage(img, sx, sy, fw, fh, 0, 0, fw, fh); ctx.restore(); }
    else ctx.drawImage(img, sx, sy, fw, fh, dx, dy, fw, fh);
    if (alpha !== 1) ctx.globalAlpha = 1;
  }
  anim(id, name) { return this.byId.get(id)?.animations?.[name]; }
  // frame for an animation at time t (ms); frame_ms may be a number or per-frame list
  animFrame(id, name, t) {
    const an = this.anim(id, name); if (!an) return 0;
    const dur = i => (Array.isArray(an.frame_ms) ? an.frame_ms[i] : an.frame_ms);
    const total = an.frames.reduce((s, _, i) => s + dur(i), 0);
    let tt = an.loop ? t % total : Math.min(t, total - 1);
    for (let i = 0; i < an.frames.length; i++) { if (tt < dur(i)) return an.frames[i]; tt -= dur(i); }
    return an.frames[an.frames.length - 1];
  }
}

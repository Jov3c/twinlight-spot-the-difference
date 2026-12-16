// Procedural storybook painters for Twinlight.
// Every picture is drawn from a list of elements (kind + position + colours),
// so the twin panel is the same list with a few elements mutated — that is
// exactly what a difference is. Scene space is 800 x 600 for both panels.

export const SCENE_W = 800;
export const SCENE_H = 600;

// Deterministic little random generator: scatter (stars, petals, ripples)
// must land identically on both panels, so it is seeded, never Math.random.
export function seeded(seed) {
  let a = seed >>> 0 || 1;
  return () => {
    a ^= a << 13; a ^= a >>> 17; a ^= a << 5;
    return ((a >>> 0) % 10000) / 10000;
  };
}

function circle(ctx, x, y, r, fill) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function ellipse(ctx, x, y, rx, ry, fill, rot = 0) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function tri(ctx, x1, y1, x2, y2, x3, y3, fill) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function box(ctx, x, y, w, h, r, fill) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function line(ctx, x1, y1, x2, y2, stroke, width) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
  ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.stroke();
}
// Darken/lighten a #rrggbb colour by a factor, for shading without a palette table.
export function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v) => Math.max(0, Math.min(255, Math.round(v * f)));
  const r = ch((n >> 16) & 255), g = ch((n >> 8) & 255), b = ch(n & 255);
  return `rgb(${r},${g},${b})`;
}

const painters = {
  sun(ctx, e, t) {
    const r = e.s;
    const glow = ctx.createRadialGradient(e.x, e.y, r * 0.4, e.x, e.y, r * 2.6);
    glow.addColorStop(0, 'rgba(255,214,120,0.55)');
    glow.addColorStop(1, 'rgba(255,214,120,0)');
    circle(ctx, e.x, e.y, r * 2.6, glow);
    ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(t * 0.05);
    ctx.fillStyle = e.color2 || '#ffcf6e';
    for (let i = 0; i < 12; i++) {
      ctx.rotate(Math.PI / 6);
      tri(ctx, r * 1.12, -r * 0.13, r * 1.12, r * 0.13, r * 1.62, 0, e.color2 || '#ffcf6e');
    }
    ctx.restore();
    circle(ctx, e.x, e.y, r, e.color);
    circle(ctx, e.x - r * 0.3, e.y - r * 0.3, r * 0.55, 'rgba(255,255,255,0.35)');
  },

  moon(ctx, e) {
    const r = e.s;
    const glow = ctx.createRadialGradient(e.x, e.y, r * 0.5, e.x, e.y, r * 2.4);
    glow.addColorStop(0, 'rgba(240,240,210,0.4)');
    glow.addColorStop(1, 'rgba(240,240,210,0)');
    circle(ctx, e.x, e.y, r * 2.4, glow);
    circle(ctx, e.x, e.y, r, e.color);
    circle(ctx, e.x - r * 0.35, e.y - r * 0.2, r * 0.16, shade(e.color, 0.88));
    circle(ctx, e.x + r * 0.25, e.y + r * 0.35, r * 0.12, shade(e.color, 0.9));
    circle(ctx, e.x + r * 0.45, e.y - r * 0.45, r * 0.1, shade(e.color, 0.92));
    if (e.variant === 'crescent') circle(ctx, e.x + r * 0.55, e.y - r * 0.3, r * 0.85, e.color2);
  },

  cloud(ctx, e, t) {
    const drift = Math.sin(t * 0.12 + (e.seed || 0)) * 6;
    const x = e.x + drift, y = e.y, s = e.s;
    ctx.fillStyle = e.color;
    ellipse(ctx, x, y, s * 1.5, s * 0.62, e.color);
    circle(ctx, x - s * 0.8, y + s * 0.08, s * 0.55, e.color);
    circle(ctx, x - s * 0.25, y - s * 0.35, s * 0.72, e.color);
    circle(ctx, x + s * 0.45, y - s * 0.28, s * 0.62, e.color);
    circle(ctx, x + s * 0.95, y + s * 0.1, s * 0.48, e.color);
    ellipse(ctx, x, y + s * 0.34, s * 1.25, s * 0.34, shade(e.color, 0.93));
  },

  bird(ctx, e, t) {
    const flap = Math.sin(t * 6 + (e.seed || 0) * 9) * 0.35;
    const s = e.s, dir = e.flip ? -1 : 1;
    ctx.save(); ctx.translate(e.x, e.y + Math.sin(t * 2 + (e.seed || 0)) * 3); ctx.scale(dir, 1);
    ctx.strokeStyle = e.color; ctx.lineWidth = Math.max(2.5, s * 0.16); ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-s, s * (0.25 - flap));
    ctx.quadraticCurveTo(-s * 0.5, -s * (0.55 + flap), 0, 0);
    ctx.quadraticCurveTo(s * 0.5, -s * (0.55 + flap), s, s * (0.25 - flap));
    ctx.stroke();
    circle(ctx, 0, s * 0.05, Math.max(2, s * 0.14), e.color);
    ctx.restore();
  },

  mountain(ctx, e) {
    const w = e.s * 2.6, h = e.s * 1.9;
    tri(ctx, e.x - w / 2, e.y, e.x + w / 2, e.y, e.x, e.y - h, e.color);
    tri(ctx, e.x, e.y - h, e.x + w / 2, e.y, e.x + w * 0.08, e.y, shade(e.color, 0.82));
    if (e.variant !== 'bare') {
      const cap = h * 0.3;
      ctx.beginPath();
      ctx.moveTo(e.x - w * 0.16, e.y - h + cap);
      ctx.lineTo(e.x, e.y - h);
      ctx.lineTo(e.x + w * 0.16, e.y - h + cap);
      ctx.lineTo(e.x + w * 0.06, e.y - h + cap * 0.72);
      ctx.lineTo(e.x - w * 0.02, e.y - h + cap * 1.05);
      ctx.lineTo(e.x - w * 0.09, e.y - h + cap * 0.7);
      ctx.closePath(); ctx.fillStyle = '#ffffff'; ctx.fill();
    }
  },

  pine(ctx, e) {
    const s = e.s;
    box(ctx, e.x - s * 0.09, e.y - s * 0.35, s * 0.18, s * 0.4, 3, '#7a4a2b');
    for (let i = 0; i < 3; i++) {
      const w = s * (1.05 - i * 0.26), top = e.y - s * (0.55 + i * 0.62), bot = top + s * 0.78;
      tri(ctx, e.x - w / 2, bot, e.x + w / 2, bot, e.x, top, shade(e.color, 1 - i * 0.07));
    }
    if (e.variant === 'snow') {
      for (let i = 0; i < 3; i++) {
        const w = s * (0.7 - i * 0.18), top = e.y - s * (0.72 + i * 0.62);
        tri(ctx, e.x - w / 2, top + s * 0.3, e.x + w / 2, top + s * 0.3, e.x, top, 'rgba(255,255,255,0.9)');
      }
    }
    if (e.variant === 'lights') {
      const rnd = seeded(e.seed || 7);
      const cols = ['#ffd166', '#ff6b9d', '#6be3ff', '#b8ff6b'];
      for (let i = 0; i < 12; i++) {
        const yy = e.y - s * (0.5 + rnd() * 1.7);
        const spread = s * 0.45 * (1 - (e.y - yy) / (s * 2.4));
        circle(ctx, e.x + (rnd() * 2 - 1) * spread, yy, 3.4, cols[i % 4]);
      }
    }
  },

  tree(ctx, e) {
    const s = e.s;
    ctx.strokeStyle = '#7a4a2b'; ctx.lineWidth = s * 0.16; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(e.x, e.y);
    ctx.quadraticCurveTo(e.x + s * 0.08, e.y - s * 0.7, e.x, e.y - s * 1.15); ctx.stroke();
    line(ctx, e.x, e.y - s * 0.75, e.x - s * 0.45, e.y - s * 1.1, '#7a4a2b', s * 0.09);
    line(ctx, e.x, e.y - s * 0.85, e.x + s * 0.45, e.y - s * 1.2, '#7a4a2b', s * 0.09);
    const blobs = [[0, -1.55, 0.78], [-0.62, -1.2, 0.55], [0.62, -1.25, 0.58], [-0.3, -1.85, 0.5], [0.38, -1.8, 0.52]];
    blobs.forEach(([dx, dy, r], i) => circle(ctx, e.x + dx * s, e.y + dy * s, r * s, shade(e.color, 1 - i * 0.05)));
    if (e.variant === 'fruit') {
      const rnd = seeded(e.seed || 3);
      for (let i = 0; i < 9; i++) {
        const a = rnd() * Math.PI * 2, d = rnd() * s * 0.75;
        circle(ctx, e.x + Math.cos(a) * d, e.y - s * 1.5 + Math.sin(a) * d * 0.8, s * 0.09, e.color2 || '#e63946');
      }
    }
    if (e.variant === 'snow') {
      blobs.forEach(([dx, dy, r]) => ellipse(ctx, e.x + dx * s, e.y + (dy - r * 0.55) * s, r * s * 0.8, r * s * 0.32, 'rgba(255,255,255,0.92)'));
    }
  },

  house(ctx, e) {
    const s = e.s, w = s * 1.7, h = s * 1.15;
    box(ctx, e.x - w / 2, e.y - h, w, h, 4, e.color);
    box(ctx, e.x - w / 2, e.y - h, w, h * 0.16, 4, shade(e.color, 1.08));
    // roof
    ctx.beginPath();
    ctx.moveTo(e.x - w * 0.62, e.y - h + 2);
    ctx.lineTo(e.x, e.y - h - s * 0.78);
    ctx.lineTo(e.x + w * 0.62, e.y - h + 2);
    ctx.lineTo(e.x + w * 0.5, e.y - h + s * 0.16);
    ctx.lineTo(e.x - w * 0.5, e.y - h + s * 0.16);
    ctx.closePath(); ctx.fillStyle = e.color2; ctx.fill();
    if (e.variant === 'snowroof') {
      ctx.beginPath();
      ctx.moveTo(e.x - w * 0.62, e.y - h + 2);
      ctx.lineTo(e.x, e.y - h - s * 0.78);
      ctx.lineTo(e.x + w * 0.62, e.y - h + 2);
      ctx.lineTo(e.x + w * 0.45, e.y - h - s * 0.1);
      ctx.lineTo(e.x, e.y - h - s * 0.6);
      ctx.lineTo(e.x - w * 0.45, e.y - h - s * 0.1);
      ctx.closePath(); ctx.fillStyle = '#ffffff'; ctx.fill();
    }
    // chimney + door + windows
    box(ctx, e.x + w * 0.26, e.y - h - s * 0.72, s * 0.24, s * 0.55, 2, shade(e.color2, 0.75));
    const doorX = e.flip ? e.x - w * 0.3 : e.x + w * 0.12;
    box(ctx, doorX, e.y - s * 0.72, s * 0.42, s * 0.72, s * 0.18, shade(e.color2, 0.8));
    circle(ctx, doorX + s * 0.32, e.y - s * 0.36, 3, '#ffd166');
    const win = (wx, lit) => {
      box(ctx, wx - s * 0.17, e.y - h + s * 0.34, s * 0.34, s * 0.34, 3, lit ? '#ffe29a' : '#9fd4e8');
      line(ctx, wx, e.y - h + s * 0.34, wx, e.y - h + s * 0.68, 'rgba(90,60,30,0.7)', 2.5);
      line(ctx, wx - s * 0.17, e.y - h + s * 0.51, wx + s * 0.17, e.y - h + s * 0.51, 'rgba(90,60,30,0.7)', 2.5);
    };
    win(e.flip ? e.x + w * 0.28 : e.x - w * 0.28, e.variant !== 'dark');
    if (e.variant === 'twowin' || e.variant === 'snowroof') win(e.x, true);
  },

  lighthouse(ctx, e, t) {
    const s = e.s;
    // light beam
    if (e.variant !== 'dark') {
      const sway = Math.sin(t * 0.5) * 0.12;
      ctx.save(); ctx.translate(e.x, e.y - s * 2.55); ctx.rotate(sway);
      const beam = ctx.createLinearGradient(0, 0, s * 3.4, 0);
      beam.addColorStop(0, 'rgba(255,236,170,0.5)');
      beam.addColorStop(1, 'rgba(255,236,170,0)');
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(s * 3.4, -s * 0.55); ctx.lineTo(s * 3.4, s * 0.55);
      ctx.closePath(); ctx.fillStyle = beam; ctx.fill();
      ctx.restore();
    }
    // tapered striped tower
    const stripes = e.stripes || 4;
    for (let i = 0; i < stripes; i++) {
      const y0 = e.y - (s * 2.3 * i) / stripes, y1 = e.y - (s * 2.3 * (i + 1)) / stripes;
      const w0 = s * (0.52 - 0.2 * (i / stripes)), w1 = s * (0.52 - 0.2 * ((i + 1) / stripes));
      ctx.beginPath();
      ctx.moveTo(e.x - w0, y0); ctx.lineTo(e.x + w0, y0);
      ctx.lineTo(e.x + w1, y1); ctx.lineTo(e.x - w1, y1);
      ctx.closePath(); ctx.fillStyle = i % 2 ? '#f7f3ea' : e.color; ctx.fill();
    }
    box(ctx, e.x - s * 0.42, e.y - s * 2.48, s * 0.84, s * 0.18, 3, '#3c3c50');
    box(ctx, e.x - s * 0.3, e.y - s * 2.82, s * 0.6, s * 0.36, 3, e.variant === 'dark' ? '#5a6a7a' : '#ffe29a');
    tri(ctx, e.x - s * 0.42, e.y - s * 2.82, e.x + s * 0.42, e.y - s * 2.82, e.x, e.y - s * 3.25, e.color);
    box(ctx, e.x - s * 0.14, e.y - s * 0.5, s * 0.28, s * 0.5, s * 0.12, '#3c3c50');
  },

  boat(ctx, e, t) {
    const s = e.s, bob = Math.sin(t * 1.4 + (e.seed || 0)) * 3;
    ctx.save(); ctx.translate(e.x, e.y + bob); ctx.rotate(Math.sin(t * 1.1 + (e.seed || 0)) * 0.03);
    if (e.flip) ctx.scale(-1, 1);
    // hull
    ctx.beginPath();
    ctx.moveTo(-s * 1.05, 0); ctx.lineTo(s * 1.05, 0);
    ctx.lineTo(s * 0.72, s * 0.52); ctx.lineTo(-s * 0.72, s * 0.52);
    ctx.closePath(); ctx.fillStyle = e.color; ctx.fill();
    box(ctx, -s * 1.05, -s * 0.1, s * 2.1, s * 0.14, 3, shade(e.color, 0.78));
    // mast + sails
    line(ctx, 0, 0, 0, -s * 1.9, '#7a4a2b', s * 0.09);
    tri(ctx, s * 0.08, -s * 1.85, s * 0.08, -s * 0.15, s * 0.95, -s * 0.15, e.color2);
    tri(ctx, -s * 0.08, -s * 1.6, -s * 0.08, -s * 0.15, -s * 0.72, -s * 0.15, shade(e.color2, 0.92));
    if (e.variant === 'flag') tri(ctx, 0, -s * 1.9, 0, -s * 1.62, s * 0.5, -s * 1.76, '#e63946');
    if (e.variant === 'stripe') {
      ctx.save();
      ctx.beginPath(); ctx.moveTo(s * 0.08, -s * 1.85); ctx.lineTo(s * 0.08, -s * 0.15); ctx.lineTo(s * 0.95, -s * 0.15);
      ctx.closePath(); ctx.clip();
      box(ctx, 0, -s * 0.95, s, s * 0.34, 0, '#e63946');
      ctx.restore();
    }
    ctx.restore();
  },

  lantern(ctx, e, t) {
    const s = e.s, sway = Math.sin(t * 1.6 + (e.seed || 0) * 5) * 0.06;
    ctx.save(); ctx.translate(e.x, e.y - s * 1.5); ctx.rotate(sway);
    line(ctx, 0, 0, 0, s * 0.5, 'rgba(40,30,20,0.8)', 2.5);
    const glow = ctx.createRadialGradient(0, s * 1.0, 2, 0, s * 1.0, s * 1.7);
    glow.addColorStop(0, 'rgba(255,190,90,0.5)');
    glow.addColorStop(1, 'rgba(255,190,90,0)');
    circle(ctx, 0, s * 1.0, s * 1.7, glow);
    ellipse(ctx, 0, s * 1.0, s * 0.62, s * 0.78, e.color);
    ctx.strokeStyle = shade(e.color, 0.72); ctx.lineWidth = 2;
    [-0.38, 0, 0.38].forEach((k) => {
      ctx.beginPath(); ctx.ellipse(0, s * 1.0, Math.abs(k) * s + 1.5, s * 0.78, 0, 0, Math.PI * 2); ctx.stroke();
    });
    box(ctx, -s * 0.3, s * 0.18, s * 0.6, s * 0.14, 2, '#8a5a2b');
    box(ctx, -s * 0.3, s * 1.68, s * 0.6, s * 0.14, 2, '#8a5a2b');
    line(ctx, 0, s * 1.82, 0, s * 2.15, e.color2 || '#e63946', 3);
    ctx.restore();
  },

  mushroom(ctx, e) {
    const s = e.s;
    box(ctx, e.x - s * 0.28, e.y - s * 0.85, s * 0.56, s * 0.85, s * 0.2, '#f3e5cf');
    ctx.beginPath();
    ctx.arc(e.x, e.y - s * 0.8, s * 0.95, Math.PI, 0);
    ctx.quadraticCurveTo(e.x, e.y - s * 0.45, e.x - s * 0.95, e.y - s * 0.8);
    ctx.closePath(); ctx.fillStyle = e.color; ctx.fill();
    const dots = e.dots ?? 5;
    const rnd = seeded(e.seed || 11);
    for (let i = 0; i < dots; i++) {
      const a = Math.PI * (0.15 + rnd() * 0.7), d = s * (0.35 + rnd() * 0.45);
      circle(ctx, e.x + Math.cos(a) * d, e.y - s * 0.8 - Math.sin(a) * d * 0.8, s * 0.13, 'rgba(255,255,255,0.92)');
    }
  },

  flower(ctx, e, t) {
    const s = e.s, sway = Math.sin(t * 1.8 + (e.seed || 0) * 7) * s * 0.08;
    ctx.strokeStyle = '#3e7d44'; ctx.lineWidth = Math.max(2, s * 0.12); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(e.x, e.y);
    ctx.quadraticCurveTo(e.x + sway * 0.4, e.y - s * 0.6, e.x + sway, e.y - s * 1.15); ctx.stroke();
    ellipse(ctx, e.x - s * 0.28, e.y - s * 0.45, s * 0.3, s * 0.13, '#4c9a52', -0.6);
    const cx = e.x + sway, cy = e.y - s * 1.3, petals = e.petals || 6;
    for (let i = 0; i < petals; i++) {
      const a = (i / petals) * Math.PI * 2;
      ellipse(ctx, cx + Math.cos(a) * s * 0.34, cy + Math.sin(a) * s * 0.34, s * 0.3, s * 0.2, e.color, a);
    }
    circle(ctx, cx, cy, s * 0.24, e.color2 || '#ffd166');
  },

  rock(ctx, e) {
    const s = e.s;
    ctx.beginPath();
    ctx.moveTo(e.x - s, e.y);
    ctx.lineTo(e.x - s * 0.7, e.y - s * 0.75);
    ctx.lineTo(e.x - s * 0.1, e.y - s * 1.05);
    ctx.lineTo(e.x + s * 0.65, e.y - s * 0.7);
    ctx.lineTo(e.x + s, e.y);
    ctx.closePath(); ctx.fillStyle = e.color; ctx.fill();
    ctx.beginPath();
    ctx.moveTo(e.x - s * 0.1, e.y - s * 1.05);
    ctx.lineTo(e.x + s * 0.65, e.y - s * 0.7);
    ctx.lineTo(e.x + s, e.y);
    ctx.lineTo(e.x + s * 0.15, e.y);
    ctx.closePath(); ctx.fillStyle = shade(e.color, 0.82); ctx.fill();
    if (e.variant === 'snow') ellipse(ctx, e.x - s * 0.05, e.y - s * 0.95, s * 0.5, s * 0.16, '#ffffff');
    if (e.variant === 'moss') ellipse(ctx, e.x - s * 0.35, e.y - s * 0.55, s * 0.4, s * 0.18, '#5da85f', -0.4);
  },

  tent(ctx, e) {
    const s = e.s;
    tri(ctx, e.x - s * 1.25, e.y, e.x + s * 1.25, e.y, e.x, e.y - s * 1.5, e.color);
    tri(ctx, e.x, e.y - s * 1.5, e.x + s * 1.25, e.y, e.x + s * 0.25, e.y, shade(e.color, 0.85));
    tri(ctx, e.x - s * 0.42, e.y, e.x + s * 0.42, e.y, e.x, e.y - s * 0.95, '#3a2a1c');
    tri(ctx, e.x, e.y - s * 0.95, e.x + s * 0.42, e.y, e.x + s * 0.1, e.y, shade(e.color2 || '#ffd166', 0.95));
    line(ctx, e.x, e.y - s * 1.5, e.x, e.y - s * 1.85, '#7a4a2b', 3);
    if (e.variant === 'flag') tri(ctx, e.x, e.y - s * 1.85, e.x, e.y - s * 1.58, e.x + s * 0.55, e.y - s * 1.72, '#e63946');
  },

  cactus(ctx, e) {
    const s = e.s;
    ctx.fillStyle = e.color;
    box(ctx, e.x - s * 0.24, e.y - s * 1.9, s * 0.48, s * 1.9, s * 0.24, e.color);
    // arms
    ctx.strokeStyle = e.color; ctx.lineWidth = s * 0.34; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(e.x - s * 0.2, e.y - s * 1.05);
    ctx.lineTo(e.x - s * 0.72, e.y - s * 1.05); ctx.lineTo(e.x - s * 0.72, e.y - s * 1.55); ctx.stroke();
    if (e.variant !== 'onearm') {
      ctx.beginPath(); ctx.moveTo(e.x + s * 0.2, e.y - s * 0.8);
      ctx.lineTo(e.x + s * 0.68, e.y - s * 0.8); ctx.lineTo(e.x + s * 0.68, e.y - s * 1.25); ctx.stroke();
    }
    ctx.strokeStyle = shade(e.color, 0.78); ctx.lineWidth = 2;
    [-0.1, 0.1].forEach((k) => line(ctx, e.x + k * s, e.y - s * 1.8, e.x + k * s, e.y - s * 0.15, shade(e.color, 0.8), 2));
    if (e.variant === 'flower' || e.variant === 'onearm') {
      circle(ctx, e.x, e.y - s * 2.0, s * 0.17, '#ff6b9d');
      circle(ctx, e.x, e.y - s * 2.0, s * 0.08, '#ffd166');
    }
  },

  palm(ctx, e, t) {
    const s = e.s, lean = (e.flip ? -1 : 1) * s * 0.35;
    ctx.strokeStyle = '#9a6a3f'; ctx.lineWidth = s * 0.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(e.x, e.y);
    ctx.quadraticCurveTo(e.x + lean * 0.3, e.y - s * 1.1, e.x + lean, e.y - s * 2.0); ctx.stroke();
    const tx = e.x + lean, ty = e.y - s * 2.0;
    ctx.strokeStyle = e.color; ctx.lineWidth = s * 0.13;
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * (0.05 + i * 0.15) + Math.sin(t * 1.3 + i) * 0.03;
      const ex = tx + Math.cos(a) * s * 1.25, ey = ty - Math.sin(a) * s * 0.75 + s * 0.35;
      ctx.beginPath(); ctx.moveTo(tx, ty);
      ctx.quadraticCurveTo(tx + Math.cos(a) * s * 0.8, ty - Math.sin(a) * s * 0.85, ex, ey);
      ctx.stroke();
    }
    const nuts = e.nuts ?? 3;
    for (let i = 0; i < nuts; i++) circle(ctx, tx + (i - 1) * s * 0.22, ty + s * 0.16, s * 0.15, '#7a4a2b');
  },

  fish(ctx, e, t) {
    const s = e.s, dir = e.flip ? -1 : 1;
    const wig = Math.sin(t * 5 + (e.seed || 0) * 8) * 0.12;
    ctx.save(); ctx.translate(e.x, e.y + Math.sin(t * 2 + (e.seed || 0)) * 4); ctx.scale(dir, 1);
    // tail
    ctx.save(); ctx.translate(-s * 0.85, 0); ctx.rotate(wig);
    tri(ctx, 0, 0, -s * 0.75, -s * 0.55, -s * 0.75, s * 0.55, shade(e.color, 0.85));
    ctx.restore();
    ellipse(ctx, 0, 0, s, s * 0.58, e.color);
    if (e.variant === 'stripes') {
      ctx.save();
      ctx.beginPath(); ctx.ellipse(0, 0, s, s * 0.58, 0, 0, Math.PI * 2); ctx.clip();
      [-0.35, 0.05, 0.45].forEach((k) => box(ctx, k * s - s * 0.11, -s * 0.6, s * 0.22, s * 1.2, 0, e.color2 || '#ffffff'));
      ctx.restore();
    }
    tri(ctx, -s * 0.1, -s * 0.5, s * 0.35, -s * 0.5, s * 0.1, -s * 0.92, shade(e.color, 0.88));
    circle(ctx, s * 0.55, -s * 0.14, s * 0.13, '#ffffff');
    circle(ctx, s * 0.58, -s * 0.14, s * 0.07, '#20303c');
    ctx.strokeStyle = shade(e.color, 0.7); ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(s * 0.32, 0, s * 0.34, -0.9, 0.9); ctx.stroke();
    ctx.restore();
  },

  coral(ctx, e) {
    const s = e.s;
    ctx.strokeStyle = e.color; ctx.lineCap = 'round';
    const branch = (x, y, ang, len, w, depth) => {
      if (depth === 0 || len < 6) { circle(ctx, x, y, w * 0.7, shade(e.color, 1.15)); return; }
      const nx = x + Math.cos(ang) * len, ny = y + Math.sin(ang) * len;
      line(ctx, x, y, nx, ny, e.color, w);
      branch(nx, ny, ang - 0.45, len * 0.72, w * 0.72, depth - 1);
      branch(nx, ny, ang + 0.4, len * 0.75, w * 0.72, depth - 1);
    };
    branch(e.x, e.y, -Math.PI / 2, s * 0.75, s * 0.2, 4);
    branch(e.x - s * 0.4, e.y, -Math.PI / 2 - 0.35, s * 0.5, s * 0.15, 3);
    branch(e.x + s * 0.4, e.y, -Math.PI / 2 + 0.35, s * 0.55, s * 0.15, 3);
  },

  snowman(ctx, e) {
    const s = e.s;
    ellipse(ctx, e.x, e.y + 4, s * 0.95, s * 0.2, 'rgba(160,190,230,0.5)');
    circle(ctx, e.x, e.y - s * 0.62, s * 0.68, '#ffffff');
    circle(ctx, e.x, e.y - s * 1.55, s * 0.47, '#ffffff');
    circle(ctx, e.x - s * 0.16, e.y - s * 1.66, 3.5, '#20303c');
    circle(ctx, e.x + s * 0.16, e.y - s * 1.66, 3.5, '#20303c');
    tri(ctx, e.x, e.y - s * 1.56, e.x, e.y - s * 1.44, e.x + s * 0.5, e.y - s * 1.5, '#f28c28');
    ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(e.x - s * 0.55, e.y - s * 1.0); ctx.lineTo(e.x - s * 1.15, e.y - s * 1.45); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(e.x + s * 0.55, e.y - s * 1.0); ctx.lineTo(e.x + s * 1.15, e.y - s * 1.3); ctx.stroke();
    const buttons = e.buttons ?? 3;
    for (let i = 0; i < buttons; i++) circle(ctx, e.x, e.y - s * (0.95 - i * 0.3), 4, '#20303c');
    // scarf + hat
    box(ctx, e.x - s * 0.42, e.y - s * 1.22, s * 0.84, s * 0.2, s * 0.1, e.color);
    box(ctx, e.x + s * 0.22, e.y - s * 1.1, s * 0.24, s * 0.55, 4, shade(e.color, 0.9));
    if (e.variant === 'hat') {
      box(ctx, e.x - s * 0.5, e.y - s * 2.06, s, s * 0.12, 4, '#3c3c50');
      box(ctx, e.x - s * 0.32, e.y - s * 2.52, s * 0.64, s * 0.48, 4, '#3c3c50');
      box(ctx, e.x - s * 0.32, e.y - s * 2.2, s * 0.64, s * 0.14, 2, e.color);
    }
  },

  balloon(ctx, e, t) {
    const s = e.s, bob = Math.sin(t * 0.9 + (e.seed || 0) * 6) * 6;
    ctx.save(); ctx.translate(e.x, e.y + bob);
    // envelope with vertical gores
    const gores = e.gores || 6;
    for (let i = 0; i < gores; i++) {
      const k = i / gores;
      ctx.beginPath();
      ctx.ellipse(0, 0, s * Math.abs(Math.cos(k * Math.PI)) * 0.98 + 2, s * 1.08, 0, 0, Math.PI * 2);
      ctx.fillStyle = i % 2 ? e.color2 : e.color;
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(90,60,30,0.65)'; ctx.lineWidth = 2;
    line(ctx, -s * 0.45, s * 0.95, -s * 0.28, s * 1.55, 'rgba(90,60,30,0.8)', 2.5);
    line(ctx, s * 0.45, s * 0.95, s * 0.28, s * 1.55, 'rgba(90,60,30,0.8)', 2.5);
    box(ctx, -s * 0.34, s * 1.55, s * 0.68, s * 0.5, 4, '#9a6a3f');
    box(ctx, -s * 0.34, s * 1.55, s * 0.68, s * 0.14, 4, '#7a4a2b');
    ctx.restore();
  },

  kite(ctx, e, t) {
    const s = e.s, sway = Math.sin(t * 1.7 + (e.seed || 0) * 4) * 0.14;
    ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(sway);
    tri(ctx, 0, -s, -s * 0.72, 0, 0, s * 1.25, e.color);
    tri(ctx, 0, -s, s * 0.72, 0, 0, s * 1.25, e.color2);
    line(ctx, 0, -s, 0, s * 1.25, 'rgba(60,40,20,0.5)', 2);
    // tail with bows
    ctx.strokeStyle = 'rgba(60,40,20,0.6)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, s * 1.25);
    ctx.quadraticCurveTo(s * 0.5, s * 1.9, s * 0.1, s * 2.6); ctx.stroke();
    const bows = e.bows ?? 3;
    for (let i = 0; i < bows; i++) {
      const bx = s * (0.28 - i * 0.07), by = s * (1.65 + i * 0.42);
      tri(ctx, bx, by, bx - s * 0.3, by - s * 0.14, bx - s * 0.3, by + s * 0.14, i % 2 ? e.color2 : e.color);
      tri(ctx, bx, by, bx + s * 0.3, by - s * 0.14, bx + s * 0.3, by + s * 0.14, i % 2 ? e.color : e.color2);
    }
    ctx.restore();
  },

  star(ctx, e, t) {
    const s = e.s, tw = 0.75 + Math.sin(t * 3 + (e.seed || 0) * 11) * 0.25;
    ctx.save(); ctx.translate(e.x, e.y); ctx.scale(tw, tw);
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const r = i % 2 ? s * 0.45 : s;
      const px = Math.cos(a) * r, py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fillStyle = e.color; ctx.fill();
    ctx.restore();
  },

  windmill(ctx, e, t) {
    const s = e.s;
    ctx.beginPath();
    ctx.moveTo(e.x - s * 0.55, e.y); ctx.lineTo(e.x - s * 0.34, e.y - s * 2.1);
    ctx.lineTo(e.x + s * 0.34, e.y - s * 2.1); ctx.lineTo(e.x + s * 0.55, e.y);
    ctx.closePath(); ctx.fillStyle = e.color; ctx.fill();
    tri(ctx, e.x - s * 0.48, e.y - s * 2.1, e.x + s * 0.48, e.y - s * 2.1, e.x, e.y - s * 2.62, e.color2);
    box(ctx, e.x - s * 0.16, e.y - s * 0.62, s * 0.32, s * 0.62, s * 0.14, shade(e.color2, 0.8));
    box(ctx, e.x - s * 0.13, e.y - s * 1.55, s * 0.26, s * 0.3, 3, '#ffe29a');
    const blades = e.blades || 4;
    ctx.save(); ctx.translate(e.x, e.y - s * 2.35); ctx.rotate(t * 0.35);
    for (let i = 0; i < blades; i++) {
      ctx.rotate((Math.PI * 2) / blades);
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(s * 0.2, -s * 0.28); ctx.lineTo(s * 1.15, -s * 0.42); ctx.lineTo(s * 1.15, s * 0.02);
      ctx.closePath(); ctx.fillStyle = 'rgba(250,246,235,0.95)'; ctx.fill();
      line(ctx, 0, 0, s * 1.15, -s * 0.2, '#8a5a2b', 3);
    }
    ctx.restore();
    circle(ctx, e.x, e.y - s * 2.35, s * 0.13, '#8a5a2b');
  },

  umbrella(ctx, e) {
    const s = e.s;
    line(ctx, e.x, e.y, e.x + s * 0.25, e.y - s * 1.7, '#8a5a2b', 4);
    const stripes = e.stripes || 6;
    for (let i = 0; i < stripes; i++) {
      const a0 = Math.PI + (i / stripes) * Math.PI;
      const a1 = Math.PI + ((i + 1) / stripes) * Math.PI;
      ctx.beginPath();
      ctx.moveTo(e.x + s * 0.25, e.y - s * 1.7);
      ctx.arc(e.x + s * 0.25, e.y - s * 1.7, s * 1.35, a0, a1);
      ctx.closePath();
      ctx.fillStyle = i % 2 ? e.color2 : e.color;
      ctx.fill();
    }
    circle(ctx, e.x + s * 0.25, e.y - s * 3.02, 4, '#8a5a2b');
  },

  shell(ctx, e) {
    const s = e.s;
    ctx.beginPath();
    ctx.moveTo(e.x, e.y);
    ctx.arc(e.x, e.y, s, Math.PI, 0);
    ctx.closePath(); ctx.fillStyle = e.color; ctx.fill();
    ctx.strokeStyle = shade(e.color, 0.72); ctx.lineWidth = 2.5;
    const ribs = e.ribs || 5;
    for (let i = 0; i < ribs; i++) {
      const a = Math.PI + ((i + 0.5) / ribs) * Math.PI;
      line(ctx, e.x, e.y, e.x + Math.cos(a) * s, e.y + Math.sin(a) * s, shade(e.color, 0.75), 2.5);
    }
    ellipse(ctx, e.x, e.y, s * 0.32, s * 0.16, shade(e.color, 0.85));
  },

  fence(ctx, e) {
    const s = e.s, posts = e.posts || 5, w = s * 2.4;
    line(ctx, e.x - w / 2, e.y - s * 0.62, e.x + w / 2, e.y - s * 0.62, shade(e.color, 0.9), s * 0.14);
    line(ctx, e.x - w / 2, e.y - s * 0.3, e.x + w / 2, e.y - s * 0.3, shade(e.color, 0.9), s * 0.14);
    for (let i = 0; i < posts; i++) {
      const px = e.x - w / 2 + (i / (posts - 1)) * w;
      box(ctx, px - s * 0.09, e.y - s * 0.95, s * 0.18, s * 0.95, 3, e.color);
      tri(ctx, px - s * 0.11, e.y - s * 0.95, px + s * 0.11, e.y - s * 0.95, px, e.y - s * 1.12, e.color);
    }
  },

  sign(ctx, e) {
    const s = e.s;
    box(ctx, e.x - 3, e.y - s * 1.5, 6, s * 1.5, 3, '#7a4a2b');
    const dir = e.flip ? -1 : 1;
    ctx.save(); ctx.translate(e.x, e.y - s * 1.35); ctx.scale(dir, 1);
    ctx.beginPath();
    ctx.moveTo(-s * 0.15, -s * 0.24); ctx.lineTo(s * 0.85, -s * 0.24);
    ctx.lineTo(s * 1.15, 0); ctx.lineTo(s * 0.85, s * 0.24); ctx.lineTo(-s * 0.15, s * 0.24);
    ctx.closePath(); ctx.fillStyle = e.color; ctx.fill();
    circle(ctx, s * 0.45, 0, s * 0.13, 'rgba(255,255,255,0.9)');
    ctx.restore();
  },
};

export function paintElement(ctx, el, t) {
  const fn = painters[el.kind];
  if (fn) fn(ctx, el, t);
}

// Background: sky gradient, distant hill band, ground/water, seeded texture.
export function paintBackdrop(ctx, level, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, SCENE_H);
  sky.addColorStop(0, level.sky[0]);
  sky.addColorStop(0.62, level.sky[1]);
  sky.addColorStop(1, level.sky[2] || level.sky[1]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, SCENE_W, SCENE_H);

  if (level.stars) {
    const rnd = seeded(level.seed * 31 + 5);
    for (let i = 0; i < 110; i++) {
      const x = rnd() * SCENE_W, y = rnd() * level.groundY * 0.92;
      const tw = 0.45 + 0.55 * Math.abs(Math.sin(t * 1.6 + i * 1.7));
      ctx.globalAlpha = tw * 0.9;
      circle(ctx, x, y, 1 + rnd() * 1.8, '#ffffff');
    }
    ctx.globalAlpha = 1;
  }

  // distant hills, two soft layers
  const hill = (baseY, amp, color, phase) => {
    ctx.beginPath(); ctx.moveTo(0, SCENE_H);
    for (let x = 0; x <= SCENE_W; x += 16) {
      const y = baseY - Math.sin(x * 0.006 + phase) * amp - Math.sin(x * 0.017 + phase * 2) * amp * 0.35;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(SCENE_W, SCENE_H); ctx.closePath();
    ctx.fillStyle = color; ctx.fill();
  };
  if (level.hills) {
    hill(level.groundY - 46, 42, level.hills[0], level.seed);
    hill(level.groundY - 8, 30, level.hills[1], level.seed * 2.3);
  }

  // ground or water
  const g = ctx.createLinearGradient(0, level.groundY, 0, SCENE_H);
  g.addColorStop(0, level.ground[0]);
  g.addColorStop(1, level.ground[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, level.groundY, SCENE_W, SCENE_H - level.groundY);
  ellipse(ctx, SCENE_W / 2, level.groundY + 4, SCENE_W * 0.62, 26, level.ground[0]);

  if (level.water) {
    // sandy shore the harbour houses stand on, lapping into the water
    ellipse(ctx, 185, level.groundY + 16, 300, 34, '#f2d8a0');
    ellipse(ctx, 185, level.groundY + 10, 285, 28, '#f7e3b5');
    ellipse(ctx, 655, level.groundY + 22, 170, 26, '#f2d8a0');
    const rnd = seeded(level.seed * 17 + 3);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineCap = 'round';
    for (let i = 0; i < 42; i++) {
      const x = rnd() * SCENE_W;
      const y = level.groundY + 18 + rnd() * (SCENE_H - level.groundY - 34);
      const w = 16 + rnd() * 42;
      const shimmer = Math.sin(t * 2 + i * 2.4) * 5;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(x + shimmer, y);
      ctx.quadraticCurveTo(x + w / 2 + shimmer, y - 4, x + w + shimmer, y);
      ctx.stroke();
    }
  } else if (level.texture) {
    const rnd = seeded(level.seed * 23 + 9);
    for (let i = 0; i < 130; i++) {
      const x = rnd() * SCENE_W;
      const y = level.groundY + 12 + rnd() * (SCENE_H - level.groundY - 22);
      ctx.globalAlpha = 0.16 + rnd() * 0.2;
      ellipse(ctx, x, y, 4 + rnd() * 12, 2 + rnd() * 4, level.texture);
    }
    ctx.globalAlpha = 1;
  }

  if (level.bubbles) {
    const rnd = seeded(level.seed * 41 + 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.8;
    for (let i = 0; i < 46; i++) {
      const x = rnd() * SCENE_W;
      const rise = (t * (14 + rnd() * 22) + rnd() * SCENE_H) % SCENE_H;
      const y = SCENE_H - rise;
      ctx.beginPath(); ctx.arc(x + Math.sin(t * 2 + i) * 4, y, 2.5 + rnd() * 5, 0, Math.PI * 2); ctx.stroke();
    }
  }
}

// Falling particles per theme: snow, leaves, petals, sparks, plankton.
export function paintWeather(ctx, level, t) {
  if (!level.weather) return;
  const rnd = seeded(level.seed * 53 + 7);
  const n = level.weather === 'snow' ? 90 : 42;
  for (let i = 0; i < n; i++) {
    const speed = 26 + rnd() * 40;
    const x0 = rnd() * SCENE_W;
    const y = (rnd() * SCENE_H + t * speed) % (SCENE_H + 30) - 15;
    const x = x0 + Math.sin(t * 1.4 + i * 2.1) * 16;
    if (level.weather === 'snow') {
      ctx.globalAlpha = 0.55 + rnd() * 0.45;
      circle(ctx, x, y, 2 + rnd() * 3.2, '#ffffff');
    } else if (level.weather === 'leaves') {
      ctx.save(); ctx.translate(x, y); ctx.rotate(t * 2 + i);
      ctx.globalAlpha = 0.85;
      ellipse(ctx, 0, 0, 7, 3.6, ['#e07a2f', '#d94f30', '#e8a13a'][i % 3]);
      ctx.restore();
    } else if (level.weather === 'petals') {
      ctx.save(); ctx.translate(x, y); ctx.rotate(t * 1.6 + i * 1.3);
      ctx.globalAlpha = 0.8;
      ellipse(ctx, 0, 0, 6, 3.4, '#ffb7d5');
      ctx.restore();
    } else if (level.weather === 'sparks') {
      ctx.globalAlpha = 0.35 + 0.6 * Math.abs(Math.sin(t * 2.4 + i * 2.7));
      circle(ctx, x, y, 2.2, '#ffd98a');
    }
  }
  ctx.globalAlpha = 1;
}

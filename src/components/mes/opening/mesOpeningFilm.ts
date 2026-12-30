/**
 * MES 01 → X: the opening film of the MES page, drawn on one canvas.
 *
 * MES enters from the left with event photos inside its letters. Beside it
 * the edition number rolls 01 → 09, fast at first and slowing on a smooth
 * curve, then lands on the illustrated X (the 10th edition). The whole word
 * then breaks into tiles of itself that are pulled into one point, which
 * bursts into a pulsing star. The film runs on its own fixed clock (about
 * 5 s), never on scroll.
 *
 * The engine has no React in it. MesOpening.tsx creates it, tells it when it
 * is on screen, and disposes of it on unmount.
 */

export interface MesOpeningEdition {
  /** Text shown in the number slot ("01" … "09"). The last edition is the X. */
  label: string;
  /** Photo shown inside the letters while this edition is on screen. */
  photo?: string | null;
  /** Point of the photo (0–1) centred in the MES letters. */
  focus?: [number, number];
  /** Zoom for MES (1 = just covers the letters). */
  zoom?: number;
  /** Point of the photo centred in the number. Defaults to focus. */
  numFocus?: [number, number];
  /** Zoom for the number (higher = tighter detail). */
  numZoom?: number;
}

export interface MesOpeningOptions {
  editions: MesOpeningEdition[];
  /** Photos used if an edition's own photo fails to load. */
  archive?: string[];
  /** The illustrated X motif, drawn untouched at its own proportions. */
  xMotif: string;
  /** A heavy display font for MES and the numbers (woff2). */
  fontUrl: string;
  /** Called once the star has taken over (show the tagline). */
  onAwake?: () => void;
  /** Called when the film has finished (show the replay control). */
  onDone?: () => void;
}

export interface MesOpeningFilm {
  /** Plays the film from the start. */
  play: () => void;
  /** Jumps straight to the resting star. */
  skip: () => void;
  /** Pauses drawing while the section is off screen. */
  setVisible: (visible: boolean) => void;
  /** True while the film (not the resting star) is playing. */
  isPlaying: () => boolean;
  destroy: () => void;
}

type Box = { x: number; y: number; r: number; b: number };
type Step = { k: number; q: number };
type Crop = {
  fx: number;
  fy: number;
  nx: number;
  ny: number;
  z: number;
  nz: number;
  dx: number;
  ph: number;
};
type Tile = {
  sx: number;
  sy: number;
  r: number;
  ang: number;
  delay: number;
  spin: number;
  sz: number;
};
type Ray = { ang: number; r0: number; len: number; delay: number; w: number };
type Layout = {
  fs: number;
  nfs: number;
  cap: number;
  ncap: number;
  base: number;
  mesX: number;
  mesLeft: number;
  mesW: number;
  numX: number | null;
  numL: number;
  numW: number;
  numBase: number;
  numCx: number;
  numCy: number;
  xH: number;
  xW: number;
  box: Box;
  mesBox: Box;
  numBox: Box;
  stroke: number;
};

const FONT_FAMILY = "MesOpeningDisplay";
const FONT = (px: number) =>
  `900 ${px.toFixed(1)}px ${FONT_FAMILY}, "Helvetica Neue", Arial, sans-serif`;

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const range = (p: number, a: number, b: number) =>
  clamp((p - a) / (b - a), 0, 1);
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const easeIn = (t: number) => t * t * t;
const easeInOut = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const expoOut = (t: number) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t));
const backOut = (x: number) => {
  const c = 1.6;
  return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2);
};
const seeded = (seed: number) => {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
};

export function createMesOpeningFilm(
  canvas: HTMLCanvasElement,
  opts: MesOpeningOptions,
): MesOpeningFilm {
  const EDITIONS = opts.editions;
  const N = EDITIONS.length; // 10: 01 … 09, X
  const ctx = canvas.getContext("2d")!;
  const mk = () => document.createElement("canvas");
  const lay = mk(); // typography layer: photos clipped inside the glyphs
  const lctx = lay.getContext("2d")!;
  const ph = mk(); // graded photo plate
  const pctx = ph.getContext("2d")!;
  const fz = mk(); // frozen frame for the implosion
  const fctx = fz.getContext("2d")!;

  /* Timeline (seconds). 01 → 09 start fast and slow down on a smooth curve;
     the X is the next, slowest step of the same curve. */
  const T_IN = 0.7,
    T_LAST = 2.4,
    RATE = 1.17;
  const STEPS: number[] = [];
  const DUR: number[] = [];
  {
    const iv: number[] = [];
    for (let i = 0; i < N - 1; i++) iv.push(Math.pow(RATE, i));
    let sum = 0;
    for (let i = 0; i < N - 2; i++) sum += iv[i];
    const k = (T_LAST - T_IN) / sum;
    let at = T_IN;
    STEPS.push(at);
    for (let i = 0; i < N - 1; i++) {
      at += iv[i] * k;
      STEPS.push(at);
    }
    for (let i = 0; i < N; i++) {
      if (i === 0) DUR.push(0.22);
      else if (i === N - 1)
        DUR.push(0.62); // the X lands heavier
      else DUR.push(Math.min(0.42, iv[i - 1] * k * 0.78));
    }
  }
  const T_X = STEPS[N - 1];
  const T_IMPLODE = T_X + 0.9,
    T_STAR = T_IMPLODE + 0.7,
    T_END = T_STAR + 0.6;
  const X_HIT = T_X + 0.3; // the moment the X lands
  const impact = (t: number) => {
    const d = t - X_HIT;
    return d < 0 ? 0 : Math.exp(-d * 5.5) * (1 - Math.exp(-d * 60));
  };

  let W = 0,
    H = 0,
    DPR = 1,
    PR = 1;
  let L: Layout | null = null;
  const imgs: Record<string, HTMLImageElement> = {};
  let xImg: HTMLImageElement | null = null;
  let tiles: Tile[] | null = null;
  let rays: Ray[] = [];
  let playing = false,
    ready = false,
    woke = false,
    visible = true,
    destroyed = false;
  let t0 = 0,
    raf = 0;
  let starOn = 0,
    burst = 0;

  // a stable crop and drift for each edition
  const crops: Crop[] = (() => {
    const rnd = seeded(11);
    return EDITIONS.map((e) => {
      const f = e.focus,
        nf = e.numFocus || f;
      return {
        fx: f ? f[0] : 0.25 + rnd() * 0.5,
        fy: f ? f[1] : 0.3 + rnd() * 0.4,
        nx: nf ? nf[0] : 0.5,
        ny: nf ? nf[1] : 0.5,
        z: e.zoom || 1.1 + rnd() * 0.15,
        nz: e.numZoom || 1.9,
        dx: rnd() < 0.5 ? -1 : 1,
        ph: rnd() * 6,
      };
    });
  })();

  function photoFor(i: number): HTMLImageElement | null {
    const e = EDITIONS[i];
    if (e && e.photo && imgs[e.photo]) return imgs[e.photo];
    const pool = (opts.archive || []).filter((s) => imgs[s]);
    return pool.length ? imgs[pool[i % pool.length]] : null;
  }

  function loadImage(src: string) {
    return new Promise<HTMLImageElement | null>((res) => {
      const im = new Image();
      im.decoding = "async";
      im.onload = () => res(im);
      im.onerror = () => res(null);
      im.src = src;
    });
  }

  function load(): Promise<unknown> {
    const srcs: string[] = [];
    EDITIONS.forEach((e) => {
      if (e.photo && !srcs.includes(e.photo)) srcs.push(e.photo);
    });
    (opts.archive || []).forEach((s) => {
      if (!srcs.includes(s)) srcs.push(s);
    });
    const jobs: Promise<unknown>[] = srcs.map((src) =>
      loadImage(src).then((im) => {
        if (im) imgs[src] = im;
      }),
    );
    jobs.push(
      loadImage(opts.xMotif).then((im) => {
        xImg = im;
      }),
    );
    if (typeof FontFace !== "undefined") {
      const face = new FontFace(
        FONT_FAMILY,
        `url(${opts.fontUrl}) format("woff2")`,
        { weight: "100 900" },
      );
      jobs.push(
        face
          .load()
          .then((f) => {
            document.fonts.add(f);
          })
          .catch(() => {}),
      );
    }
    const cap = new Promise((res) => setTimeout(res, 4000));
    return Promise.race([Promise.all(jobs), cap]);
  }

  /* Layout: one line on landscape screens, MES over the number on portrait
     screens. Sizes come from measured glyphs, not a fixed scale. */
  function layout() {
    DPR = Math.min(window.devicePixelRatio || 1, 1.5);
    PR = Math.min(DPR, 1);
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    if (!W || !H) {
      L = null;
      return;
    }
    const sized: [HTMLCanvasElement, number][] = [
      [canvas, DPR],
      [lay, DPR],
      [fz, DPR],
      [ph, PR],
    ];
    sized.forEach(([c, r]) => {
      c.width = Math.round(W * r);
      c.height = Math.round(H * r);
    });
    tiles = null; // resizing wiped the frozen frame; rebuild it at the new size
    ctx.font = FONT(100);
    const m = ctx.measureText("MES");
    const mesL = m.actualBoundingBoxLeft || 0,
      mesW = (m.actualBoundingBoxRight || m.width) + mesL;
    const cap = ctx.measureText("M").actualBoundingBoxAscent || 72;
    let digW = 0;
    for (let i = 0; i < N - 1; i++) {
      const dm = ctx.measureText(EDITIONS[i].label);
      digW = Math.max(
        digW,
        (dm.actualBoundingBoxRight || dm.width) +
          (dm.actualBoundingBoxLeft || 0),
      );
    }
    const xH = cap * 1.18,
      xW = xH * (xImg ? xImg.naturalWidth / xImg.naturalHeight : 1.08);
    const numW = Math.max(digW, xW);
    const portrait = W / H < 0.95;
    const ns = portrait ? 1.28 : 1; // stacked: the number line is set larger
    let fs: number,
      base: number,
      mesX: number,
      numX: number | null,
      numBase: number;
    if (!portrait) {
      const gap = cap * 0.3,
        total = mesW + gap + numW;
      fs = Math.min((W * 0.86) / total, (H * 0.44) / xH) * 100;
      // centre the final "MES X"; the wider digits may run a little further right
      const k = fs / 100;
      let left = (W - (mesW + gap + xW) * k) / 2;
      left = Math.min(left, W * 0.93 - total * k);
      base = H / 2 + (cap * k) / 2;
      mesX = left + mesL * k;
      numX = left + (mesW + gap) * k;
      numBase = base;
    } else {
      const lineGap = cap * 0.3,
        totalH = cap + lineGap + xH * ns;
      fs =
        Math.min((W * 0.84) / Math.max(mesW, numW * ns), (H * 0.56) / totalH) *
        100;
      const k = fs / 100,
        top = (H - totalH * k) / 2 - H * 0.02;
      base = top + cap * k;
      mesX = (W - mesW * k) / 2 + mesL * k;
      numX = null; // centred under MES
      numBase = base + (lineGap + ((xH + cap) * ns) / 2) * k;
    }
    const kk = fs / 100;
    const capPx = cap * kk,
      ncap = capPx * ns;
    const mesLeft = mesX - mesL * kk,
      mesWpx = mesW * kk;
    const numWpx = numW * kk * ns,
      xHpx = xH * kk * ns,
      xWpx = xW * kk * ns;
    const numCy = numBase - ncap / 2;
    const numCx = numX === null ? W / 2 : numX + xWpx / 2; // where the X sits
    const numL = numX === null ? W / 2 - numWpx / 2 : numX;
    L = {
      fs,
      nfs: fs * ns,
      cap: capPx,
      ncap,
      base,
      mesX,
      mesLeft,
      mesW: mesWpx,
      numX,
      numL,
      numW: numWpx,
      numBase,
      numCx,
      numCy,
      xH: xHpx,
      xW: xWpx,
      box: {
        x: Math.min(mesLeft, numL) - 20,
        y: Math.min(base - capPx, numCy - xHpx / 2) - 20,
        r: Math.max(mesLeft + mesWpx, numL + numWpx) + 20,
        b: Math.max(base, numCy + xHpx / 2) + 20,
      },
      mesBox: {
        x: mesLeft - 8,
        y: base - capPx - 8,
        r: mesLeft + mesWpx + 8,
        b: base + 8,
      },
      numBox: {
        x: numL - ncap * 0.3,
        y: numBase - ncap * 1.06,
        r: numL + numWpx + ncap * 0.3,
        b: numBase + ncap * 0.06,
      },
      stroke: Math.max(1, fs * 0.006),
    };
  }

  /* Clears every device pixel. With fractional display scaling, W × H can end
     partway through the last row and column; clearing only that far leaves
     colour building up there as a visible line. */
  function wipe(c: CanvasRenderingContext2D) {
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, c.canvas.width, c.canvas.height);
    c.restore();
  }

  function stepAt(t: number): Step | null {
    if (t < STEPS[0]) return null;
    let k = 0;
    while (k < N - 1 && t >= STEPS[k + 1]) k++;
    return { k, q: clamp((t - STEPS[k]) / DUR[k], 0, 1) };
  }

  /* Very quiet side detail: a fine tick scale at each edge that advances one
     notch per edition, and a faint warm light at the margins. */
  function sideFx(t: number, st: Step | null, fade: number) {
    const a = fade * easeOut(clamp(t / 1.2, 0, 1));
    if (a < 0.01) return;
    const pos = st ? st.k + easeInOut(st.q) : 0;
    const gap = Math.max(8, H * 0.022),
      y0 = H * 0.18,
      y1 = H * 0.82,
      mid = H / 2,
      half = (y1 - y0) / 2;
    const inset = Math.max(18, W * 0.035);
    ctx.lineWidth = 1;
    [inset, W - inset].forEach((x, side) => {
      const dir = side ? -1 : 1;
      const shift = (pos * gap * 2) % gap,
        n0 = Math.floor(pos * 2);
      for (let y = y0 - shift, j = 0; y < y1 + gap; y += gap, j++) {
        const d = Math.abs(y - mid) / half;
        if (d > 1) continue;
        const major = (j + n0) % 5 === 0,
          len = major ? 14 : 6;
        ctx.strokeStyle = `rgba(224,201,138,${(a * (major ? 0.2 : 0.1) * (1 - d * d)).toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + dir * len, y);
        ctx.stroke();
      }
      // the hairline the ticks hang from, with a slow glint travelling along it
      const g = ctx.createLinearGradient(0, y0, 0, y1);
      const gy = (t * 0.18) % 1;
      g.addColorStop(0, "rgba(224,201,138,0)");
      g.addColorStop(
        Math.max(0, gy - 0.08),
        `rgba(224,201,138,${(a * 0.06).toFixed(3)})`,
      );
      g.addColorStop(gy, `rgba(255,226,176,${(a * 0.22).toFixed(3)})`);
      g.addColorStop(
        Math.min(1, gy + 0.08),
        `rgba(224,201,138,${(a * 0.06).toFixed(3)})`,
      );
      g.addColorStop(1, "rgba(224,201,138,0)");
      ctx.strokeStyle = g;
      ctx.beginPath();
      ctx.moveTo(x, y0);
      ctx.lineTo(x, y1);
      ctx.stroke();
      // faint warmth breathing at the margin
      const br = 0.5 - 0.5 * Math.cos(t * 1.6);
      const lg = ctx.createLinearGradient(
        side ? W : 0,
        0,
        side ? W - W * 0.16 : W * 0.16,
        0,
      );
      lg.addColorStop(
        0,
        `rgba(150,50,50,${(a * (0.06 + br * 0.04)).toFixed(3)})`,
      );
      lg.addColorStop(1, "rgba(150,50,50,0)");
      ctx.fillStyle = lg;
      ctx.fillRect(side ? W * 0.84 : 0, 0, W * 0.16, H);
    });
  }

  /* The photo plate: each edition's photo, framed separately for the MES
     letters and for the number, cross-faded and slowly drifting, then given
     one warm grade so every photo reads as part of the same film. */
  function frame(
    img: HTMLImageElement | null,
    i: number,
    t: number,
    alpha: number,
    b: Box,
    isNum: boolean,
  ) {
    const bw = b.r - b.x,
      bh = b.b - b.y,
      c = crops[i];
    pctx.save();
    pctx.beginPath();
    pctx.rect(b.x, b.y, bw, bh);
    pctx.clip();
    pctx.globalAlpha = alpha;
    if (!img) {
      // no photo: a quiet warm field, not a fake photo
      const g = pctx.createLinearGradient(b.x, b.y, b.r, b.b);
      g.addColorStop(0, "#963232");
      g.addColorStop(0.5 + 0.3 * Math.sin(i), "#BD6845");
      g.addColorStop(1, "#2D0000");
      pctx.fillStyle = g;
      pctx.fillRect(b.x, b.y, bw, bh);
      pctx.restore();
      return;
    }
    const life = Math.max(0, t - (STEPS[i] || 0));
    const fx = isNum ? c.nx : c.fx,
      fy = isNum ? c.ny : c.fy,
      z = isNum ? c.nz : c.z;
    const s =
      Math.max(bw / img.naturalWidth, bh / img.naturalHeight) *
      (z + life * 0.06);
    const dw = img.naturalWidth * s,
      dh = img.naturalHeight * s;
    const x =
      clamp(b.x + bw / 2 - dw * fx, b.r - dw, b.x) +
      c.dx * life * bw * (isNum ? 0.03 : 0.015);
    const y =
      clamp(b.y + bh / 2 - dh * fy, b.b - dh, b.y) +
      Math.sin(t * 0.5 + c.ph) * bh * 0.012;
    pctx.drawImage(img, x, y, dw, dh);
    pctx.restore();
  }
  function cover(
    img: HTMLImageElement | null,
    i: number,
    t: number,
    alpha: number,
  ) {
    frame(img, i, t, alpha, L!.mesBox, false);
    frame(img, i, t, alpha, L!.numBox, true);
  }
  function paintPlate(t: number, st: Step | null, flash: number) {
    const l = L!;
    pctx.setTransform(PR, 0, 0, PR, 0, 0);
    pctx.globalCompositeOperation = "source-over";
    pctx.fillStyle = "#2D0000";
    pctx.fillRect(0, 0, W, H);
    const k = st ? st.k : 0,
      q = st ? st.q : 1;
    if (st && k > 0 && q < 1) {
      cover(photoFor(k - 1), k - 1, t, 1);
      cover(photoFor(k), k, t, easeInOut(q));
    } else cover(photoFor(k), k, t, 1);
    pctx.globalCompositeOperation = "color"; // one consistent warm grade, colour kept
    pctx.fillStyle = "rgba(176,96,64,.42)";
    pctx.fillRect(0, 0, W, H);
    pctx.globalCompositeOperation = "multiply"; // weight at the base of the letters
    const v = pctx.createLinearGradient(0, l.box.y, 0, l.box.b);
    v.addColorStop(0, "rgb(255,250,240)");
    v.addColorStop(1, "rgb(196,128,110)");
    pctx.fillStyle = v;
    pctx.fillRect(0, 0, W, H);
    if (flash > 0.01) {
      pctx.globalCompositeOperation = "screen";
      pctx.fillStyle = `rgba(255,226,176,${(flash * 0.45).toFixed(3)})`;
      pctx.fillRect(0, 0, W, H);
    }
    pctx.globalCompositeOperation = "source-over";
  }

  // the rolling edition digits, filled or outlined
  function digits(
    c: CanvasRenderingContext2D,
    st: Step | null,
    mode: "fill" | "stroke",
  ) {
    if (!st) return;
    const l = L!;
    const cap = l.ncap,
      travel = cap * 1.12;
    const top = l.numBase - cap * 1.04,
      h = cap * 1.08;
    const ax = l.numX === null ? W / 2 : l.numX;
    c.save();
    c.font = FONT(l.nfs);
    c.beginPath();
    c.rect(l.numL - cap * 0.3, top, l.numW + cap * 0.6, h);
    c.clip();
    c.textAlign = l.numX === null ? "center" : "left";
    const fast = DUR[st.k] < 0.2;
    const put = (i: number, dy: number, a: number) => {
      if (i < 0 || i >= N - 1) return;
      c.globalAlpha = a;
      if (mode === "fill") c.fillText(EDITIONS[i].label, ax, l.numBase + dy);
      else c.strokeText(EDITIONS[i].label, ax, l.numBase + dy);
    };
    const e = st.k === N - 1 ? easeOut(st.q) : easeInOut(st.q);
    if (st.q < 1 && st.k > 0) {
      put(st.k - 1, -e * travel, 1);
      if (fast && mode === "fill")
        put(st.k - 1, -e * travel + travel * 0.14, 0.28);
    }
    put(st.k, (1 - e) * travel, 1);
    if (fast && st.q < 1 && mode === "fill")
      put(st.k, (1 - e) * travel + travel * 0.16, 0.3);
    c.restore();
    c.globalAlpha = 1;
    c.textAlign = "start";
  }

  // the X: the illustrated brand motif, untouched, landing heavier than the numbers
  function drawX(t: number, st: Step | null) {
    if (!st || st.k !== N - 1) return;
    const l = L!;
    const q = clamp((t - STEPS[N - 1]) / DUR[N - 1], 0, 1);
    const e = backOut(q);
    const sc = lerp(1.75, 1, expoOut(q));
    const h = l.xH * sc,
      w = l.xW * sc;
    const y = l.numCy + (1 - e) * l.ncap * 1.25;
    const rot = (1 - expoOut(q)) * -0.14;
    // impact light behind the X, and a shockwave ring
    const hit = clamp((t - X_HIT + 0.05) / 0.6, 0, 1);
    const fl = hit > 0 ? Math.sin(hit * Math.PI) * (1 - hit * 0.35) : 0;
    if (fl > 0.01) {
      ctx.globalCompositeOperation = "lighter";
      const g = ctx.createRadialGradient(
        l.numCx,
        l.numCy,
        0,
        l.numCx,
        l.numCy,
        l.xH * 1.9,
      );
      g.addColorStop(0, `rgba(255,232,186,${(0.85 * fl).toFixed(3)})`);
      g.addColorStop(0.4, `rgba(189,104,69,${(0.32 * fl).toFixed(3)})`);
      g.addColorStop(1, "rgba(189,104,69,0)");
      ctx.fillStyle = g;
      ctx.fillRect(l.numCx - l.xH * 2, l.numCy - l.xH * 2, l.xH * 4, l.xH * 4);
      const wave = clamp((t - X_HIT) / 0.7, 0, 1);
      if (wave > 0 && wave < 1) {
        ctx.strokeStyle = `rgba(255,226,176,${(0.6 * (1 - wave)).toFixed(3)})`;
        ctx.lineWidth = 1 + 3 * (1 - wave);
        ctx.beginPath();
        ctx.arc(
          l.numCx,
          l.numCy,
          l.xH * (0.45 + 2.6 * expoOut(wave)),
          0,
          6.2832,
        );
        ctx.stroke();
      }
      ctx.globalCompositeOperation = "source-over";
    }
    ctx.globalAlpha = clamp(q * 2.6, 0, 1);
    ctx.save();
    ctx.translate(l.numCx, y);
    ctx.rotate(rot);
    ctx.translate(-l.numCx, -y);
    if (xImg) ctx.drawImage(xImg, l.numCx - w / 2, y - h / 2, w, h);
    else {
      // fallback if the motif failed to load
      ctx.font = FONT(l.nfs * 1.18 * sc);
      ctx.textAlign = "center";
      ctx.fillStyle = "#E0C98A";
      ctx.fillText("X", l.numCx, y + (l.ncap * sc) / 2);
      ctx.textAlign = "start";
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  /* One frame of the composition (MES arrives, editions roll, X lands) */
  function comp(t: number): number {
    const l = L!;
    const st = stepAt(t);
    const enter = expoOut(clamp(t / T_IN, 0, 1));
    const off = -(l.mesLeft + l.mesW + W * 0.06) * (1 - enter);
    const reveal = easeInOut(range(t, 0.2, 1.1));
    const xHit = clamp((t - X_HIT + 0.05) / 0.6, 0, 1);
    const flash = xHit > 0 ? Math.sin(xHit * Math.PI) : 0;
    const push =
      1 + 0.028 * easeInOut(range(t, T_X, T_IMPLODE)) + 0.035 * impact(t);
    const cx = W / 2,
      cy = H / 2;

    paintPlate(t, st, flash);

    // typography layer: letters and digits filled, then the photos clipped inside
    lctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    lctx.globalCompositeOperation = "source-over";
    wipe(lctx);
    lctx.font = FONT(l.fs);
    lctx.fillStyle = "#fff";
    lctx.textAlign = "start";
    lctx.save();
    lctx.beginPath();
    lctx.rect(-W, 0, l.mesLeft + off + l.mesW * reveal * 1.04 + W, H);
    lctx.clip();
    lctx.fillText("MES", l.mesX + off, l.base);
    if (enter < 0.985) {
      // a short motion trail on entry
      lctx.globalAlpha = 0.22;
      lctx.fillText("MES", l.mesX + off - W * 0.05 * (1 - enter), l.base);
      lctx.globalAlpha = 1;
    }
    lctx.restore();
    digits(lctx, st, "fill");
    lctx.globalCompositeOperation = "source-in";
    lctx.drawImage(ph, 0, 0, W, H);
    lctx.globalCompositeOperation = "source-atop"; // light from above, depth below
    const g = lctx.createLinearGradient(0, l.box.y, 0, l.box.b);
    g.addColorStop(0, "rgba(255,236,200,.16)");
    g.addColorStop(1, "rgba(22,0,0,.38)");
    lctx.fillStyle = g;
    lctx.fillRect(0, 0, W, H);
    lctx.globalCompositeOperation = "source-over";

    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    wipe(ctx);
    // warmth behind the word
    const amb = ctx.createRadialGradient(
      cx,
      cy,
      0,
      cx,
      cy,
      Math.max(W, H) * 0.6,
    );
    amb.addColorStop(0, `rgba(150,50,50,${(0.2 * enter).toFixed(3)})`);
    amb.addColorStop(1, "rgba(45,0,0,0)");
    ctx.fillStyle = amb;
    ctx.fillRect(0, 0, W, H);
    sideFx(t, st, 1);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(push, push);
    ctx.translate(-cx, -cy);
    ctx.drawImage(lay, 0, 0, W, H);
    // engraved outline: strong while the letters are still dark, quiet after
    ctx.font = FONT(l.fs);
    ctx.lineWidth = l.stroke;
    ctx.lineJoin = "round";
    ctx.strokeStyle = `rgba(224,201,138,${lerp(0.85, 0.26, reveal).toFixed(3)})`;
    ctx.strokeText("MES", l.mesX + off, l.base);
    ctx.strokeStyle = "rgba(224,201,138,.3)";
    digits(ctx, st, "stroke");
    // light edge travelling with the reveal
    if (reveal > 0 && reveal < 1) {
      const ex = l.mesLeft + off + l.mesW * reveal * 1.04;
      const lg = ctx.createLinearGradient(
        0,
        l.base - l.cap * 1.1,
        0,
        l.base + l.cap * 0.1,
      );
      const la = (Math.sin(reveal * Math.PI) * 0.8).toFixed(3);
      lg.addColorStop(0, "rgba(255,230,176,0)");
      lg.addColorStop(0.5, `rgba(255,236,196,${la})`);
      lg.addColorStop(1, "rgba(255,230,176,0)");
      ctx.globalCompositeOperation = "lighter";
      ctx.fillStyle = lg;
      ctx.fillRect(ex - 1, l.base - l.cap * 1.1, 2, l.cap * 1.2);
      ctx.globalCompositeOperation = "source-over";
    }
    drawX(t, st);
    ctx.restore();
    const wash = impact(t); // a brief warm wash as the X lands
    if (wash > 0.01) {
      ctx.fillStyle = `rgba(255,214,160,${(wash * 0.1).toFixed(3)})`;
      ctx.fillRect(0, 0, W, H);
    }
    return push;
  }

  /* The frozen word breaks into tiles of itself that are pulled, slowly then
     fast, into one point. */
  function buildTiles(push: number) {
    const l = L!;
    fz.width = canvas.width;
    fz.height = canvas.height;
    fctx.setTransform(1, 0, 0, 1, 0, 0);
    fctx.clearRect(0, 0, fz.width, fz.height);
    fctx.drawImage(canvas, 0, 0);
    // a clean mask of the glyph shapes (text and strokes only, so it can be read back)
    const m = mk();
    m.width = Math.ceil(W);
    m.height = Math.ceil(H);
    const mc = m.getContext("2d")!;
    const cx = W / 2,
      cy = H / 2;
    mc.translate(cx, cy);
    mc.scale(push, push);
    mc.translate(-cx, -cy);
    mc.font = FONT(l.fs);
    mc.fillStyle = "#fff";
    mc.fillText("MES", l.mesX, l.base);
    mc.strokeStyle = "#fff";
    mc.lineCap = "round";
    mc.lineWidth = l.xW * 0.3;
    const xw = l.xW * 0.42,
      xh = l.xH * 0.42;
    mc.beginPath();
    mc.moveTo(l.numCx - xw, l.numCy - xh);
    mc.lineTo(l.numCx + xw, l.numCy + xh);
    mc.moveTo(l.numCx + xw, l.numCy - xh);
    mc.lineTo(l.numCx - xw, l.numCy + xh);
    mc.stroke();
    let data: Uint8ClampedArray | null = null;
    try {
      data = mc.getImageData(0, 0, m.width, m.height).data;
    } catch {
      data = null;
    }
    const unit = Math.min(W, H);
    let size = Math.max(6, Math.round(unit / 64));
    let list: [number, number][] = [];
    for (let pass = 0; pass < 4; pass++) {
      list = [];
      for (let y = 0; y < H; y += size) {
        for (let x = 0; x < W; x += size) {
          const sx = Math.min(m.width - 1, Math.round(x + size / 2)),
            sy = Math.min(m.height - 1, Math.round(y + size / 2));
          const inside = data
            ? data[(sy * m.width + sx) * 4 + 3] > 40
            : x > l.box.x && x < l.box.r && y > l.box.y && y < l.box.b;
          if (inside) list.push([x, y]);
        }
      }
      if (list.length <= 1900) break;
      size = Math.round(size * 1.3);
    }
    const maxR = Math.hypot(W, H) / 2;
    const rnd = seeded(3);
    tiles = list.map(([px, py]) => {
      const dx = px + size / 2 - cx,
        dy = py + size / 2 - cy,
        r = Math.hypot(dx, dy);
      return {
        sx: px,
        sy: py,
        r,
        ang: Math.atan2(dy, dx),
        delay: 0.34 * (r / maxR) * 0.7 + rnd() * 0.16, // outer edges let go first
        spin: (dx > 0 ? 1 : -1) * (0.25 + rnd() * 0.5),
        sz: size,
      };
    });
    rays = [];
    for (let i = 0; i < 26; i++)
      rays.push({
        ang: rnd() * 6.2832,
        r0: maxR * (0.7 + rnd() * 0.5),
        len: 0.12 + rnd() * 0.22,
        delay: rnd() * 0.35,
        w: 0.6 + rnd() * 1.2,
      });
  }
  function implode(t: number) {
    const u = range(t, T_IMPLODE, T_STAR);
    const cx = W / 2,
      cy = H / 2,
      unit = Math.min(W, H);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    wipe(ctx);
    const squeeze = 1 - 0.07 * easeInOut(range(u, 0, 0.3));
    const streaks = new Path2D();
    for (const p of tiles || []) {
      const v = clamp((u - p.delay) / (1 - p.delay), 0, 1);
      const pull = Math.pow(v, 2.3);
      if (pull >= 0.995) continue;
      const R = (1 - pull) * squeeze,
        ang = p.ang + p.spin * pull;
      const x = cx + Math.cos(ang) * p.r * R,
        y = cy + Math.sin(ang) * p.r * R;
      const sz = p.sz * (1 - pull * 0.8);
      ctx.globalAlpha = pull > 0.8 ? (1 - pull) / 0.2 : 1;
      ctx.drawImage(
        fz,
        p.sx * DPR,
        p.sy * DPR,
        p.sz * DPR,
        p.sz * DPR,
        x - sz / 2,
        y - sz / 2,
        sz,
        sz,
      );
      if (pull > 0.04) {
        const back = Math.max(0, pull - 0.1),
          R2 = (1 - back) * squeeze,
          a2 = p.ang + p.spin * back;
        streaks.moveTo(
          cx + Math.cos(a2) * p.r * R2,
          cy + Math.sin(a2) * p.r * R2,
        );
        streaks.lineTo(x, y);
      }
    }
    ctx.globalAlpha = 1;
    sideFx(t, stepAt(t), 1 - easeOut(clamp(u * 2.2, 0, 1)));
    ctx.globalCompositeOperation = "lighter";
    ctx.strokeStyle = `rgba(255,214,150,${(0.22 * (1 - u * 0.4)).toFixed(3)})`;
    ctx.lineWidth = 1;
    ctx.stroke(streaks);
    // long light streaks drawn in from beyond the word
    for (const r of rays) {
      const v = clamp((u - r.delay) / (1 - r.delay), 0, 1);
      if (v <= 0 || v >= 1) continue;
      const head = r.r0 * (1 - easeIn(v)),
        tail = head + r.r0 * r.len * (1 - v * 0.6);
      const hx = cx + Math.cos(r.ang) * head,
        hy = cy + Math.sin(r.ang) * head;
      const tx = cx + Math.cos(r.ang) * tail,
        ty = cy + Math.sin(r.ang) * tail;
      const g = ctx.createLinearGradient(tx, ty, hx, hy);
      g.addColorStop(0, "rgba(255,226,176,0)");
      g.addColorStop(
        1,
        `rgba(255,240,210,${(0.7 * Math.sin(v * Math.PI)).toFixed(3)})`,
      );
      ctx.strokeStyle = g;
      ctx.lineWidth = r.w;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(hx, hy);
      ctx.stroke();
    }
    // gathering energy at the centre
    const e = Math.pow(u, 2);
    const cg = ctx.createRadialGradient(
      cx,
      cy,
      0,
      cx,
      cy,
      unit * (0.05 + 0.12 * e),
    );
    cg.addColorStop(0, `rgba(255,248,230,${(0.9 * e).toFixed(3)})`);
    cg.addColorStop(0.3, `rgba(255,214,150,${(0.45 * e).toFixed(3)})`);
    cg.addColorStop(1, "rgba(189,104,69,0)");
    ctx.fillStyle = cg;
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = "source-over";
  }

  /* The light burst as the star takes over */
  function burstFrame(t: number) {
    const u = range(t, T_STAR, T_END);
    const cx = W / 2,
      cy = H / 2,
      unit = Math.min(W, H);
    ctx.globalCompositeOperation = "lighter";
    const f = Math.pow(1 - u, 2);
    const g = ctx.createRadialGradient(
      cx,
      cy,
      0,
      cx,
      cy,
      unit * (0.08 + 0.3 * expoOut(u)),
    );
    g.addColorStop(0, `rgba(255,248,230,${(0.85 * f).toFixed(3)})`);
    g.addColorStop(0.35, `rgba(255,214,150,${(0.3 * f).toFixed(3)})`);
    g.addColorStop(1, "rgba(189,104,69,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = `rgba(255,230,190,${(0.55 * (1 - u)).toFixed(3)})`;
    ctx.lineWidth = 1.2 + 2 * (1 - u);
    ctx.beginPath();
    ctx.arc(cx, cy, unit * (0.03 + 0.42 * expoOut(u)), 0, 6.2832);
    ctx.stroke();
    ctx.globalCompositeOperation = "source-over";
  }

  /* The resting star: a sharp core, a warm glow and a soft halo that breathe
     slowly and visibly. `burst` swells it as it is born. */
  function glow(x: number, y: number, r: number, alpha: number) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(255,240,205,${alpha})`);
    g.addColorStop(0.25, `rgba(255,214,150,${alpha * 0.55})`);
    g.addColorStop(0.6, `rgba(189,104,69,${alpha * 0.12})`);
    g.addColorStop(1, "rgba(189,104,69,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 6.2832);
    ctx.fill();
  }
  function star(t: number) {
    if (starOn < 0.001) return;
    const cx = W / 2,
      cy = H / 2,
      unit = Math.min(W, H);
    const breath = 0.5 - 0.5 * Math.cos((t * 6.2832) / 2.6);
    const hr = unit * 0.3 * (1 + breath * 0.12) * (1 + burst * 0.8),
      ha = (0.13 + breath * 0.07) * starOn;
    const hg = ctx.createRadialGradient(cx, cy, 0, cx, cy, hr);
    hg.addColorStop(0, `rgba(255,226,176,${ha})`);
    hg.addColorStop(0.35, `rgba(224,170,120,${ha * 0.4})`);
    hg.addColorStop(1, "rgba(150,70,50,0)");
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.arc(cx, cy, hr, 0, 6.2832);
    ctx.fill();
    glow(
      cx,
      cy,
      Math.max(unit * 0.075, 34) * (1 + breath * 0.34) * (1 + burst * 2.4),
      Math.min(1, 0.62 + burst * 0.4) * starOn,
    );
    const core = 4.2 * (1 + breath * 0.2) * (1 + burst * 0.9);
    ctx.fillStyle = `rgba(255,248,230,${starOn})`;
    ctx.beginPath();
    ctx.arc(cx, cy, core, 0, 6.2832);
    ctx.fill();
    ctx.fillStyle = `rgba(255,255,252,${starOn})`;
    ctx.beginPath();
    ctx.arc(cx, cy, core * 0.5, 0, 6.2832);
    ctx.fill();
  }

  function finish() {
    playing = false;
    tiles = null;
    starOn = 1;
    burst = 0;
    if (!woke) {
      woke = true;
      opts.onAwake?.();
    }
    opts.onDone?.();
  }

  function tick(now: number) {
    raf = 0;
    if (destroyed) return;
    const clock = now / 1000;
    if (!L) layout();
    if (L) {
      if (playing) {
        const t = clock - t0;
        if (t < T_IMPLODE) comp(t);
        else if (t < T_STAR) {
          if (!tiles) buildTiles(comp(T_IMPLODE - 0.001));
          implode(t);
        } else {
          ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
          wipe(ctx);
          if (t < T_END) burstFrame(t);
        }
        // hand over to the star
        starOn = range(t, T_STAR - 0.1, T_STAR + 0.08);
        burst =
          t > T_STAR - 0.1
            ? Math.exp(-Math.max(0, t - T_STAR) * 6) * starOn
            : 0;
        star(clock);
        if (!woke && t > T_STAR + 0.15) {
          woke = true;
          opts.onAwake?.();
        }
        if (t >= T_END) finish();
      } else if (ready) {
        ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
        wipe(ctx);
        star(clock);
      }
    }
    // keep drawing while on screen: the film, then the breathing star
    if (visible) raf = requestAnimationFrame(tick);
  }
  const loop = () => {
    if (!raf && !destroyed && visible) raf = requestAnimationFrame(tick);
  };

  const onResize = () => {
    layout();
  };
  window.addEventListener("resize", onResize);

  const loaded = load();

  return {
    play() {
      loaded.then(() => {
        if (destroyed) return;
        layout();
        tiles = null;
        woke = false;
        starOn = 0;
        burst = 0;
        ready = true;
        playing = true;
        t0 = performance.now() / 1000;
        loop();
      });
    },
    skip() {
      if (!playing) return;
      ready = true;
      finish();
      loop();
    },
    setVisible(v: boolean) {
      visible = v;
      if (v) loop();
      else if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    },
    isPlaying: () => playing,
    destroy() {
      destroyed = true;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      window.removeEventListener("resize", onResize);
    },
  };
}

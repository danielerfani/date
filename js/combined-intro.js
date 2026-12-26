/**
 * ترکیب اختصاصی دو انیمیشن مورد علاقه:
 * پرده ۱ (۰ تا ۹ ثانیه): پاکت نامه مخملی-طلایی ASCII با مهر موم قلبی شکننده، نامه فارسی و تبدیل به ۴۲۰ جرقه نورانی (برگرفته از rose_bouquet_letter.html)
 * پرده ۲ (۸.۲ تا ۲۳.۵ ثانیه+): دسته گل سه‌بعدی موزایکی (لیلیوم، ۲۶ رز، برگ، ژیپسوفیلا، کاغذ دو لایه، پاپیون طلایی و پروانه آبی درخشان در حال پرواز) (برگرفته از index.html)
 * پس از ورود به مراحل دعوت‌نامه، بوم به پس‌زمینه آرام گلبرگ‌ها و ذرات طلایی تبدیل می‌شود.
 */
window.CombinedIntro = (function () {
  "use strict";

  const PI = Math.PI;
  const TAU = Math.PI * 2;
  const sin = Math.sin;
  const cos = Math.cos;
  const abs = Math.abs;
  const hypot = Math.hypot;

  function clamp(x, a, b) {
    return x < a ? a : x > b ? b : x;
  }

  function sstep(a, b, x) {
    const s = clamp((x - a) / (b - a), 0, 1);
    return s * s * (3 - 2 * s);
  }

  function smooth(x) {
    x = clamp(x, 0, 1);
    return x * x * (3 - 2 * x);
  }

  function mulberry32(a) {
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function makeCanvas(w, h) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  }

  /* =========================================================================
     پرده ۱: پاکت نامه ASCII و نامه فارسی (از rose_bouquet_letter.html)
  ========================================================================= */
  function createEnvelopeEngine() {
    const W = 1080,
      VH = 1440,
      CW = 6,
      CH = 12,
      C = 180,
      R = 112,
      Y0 = 100,
      N = R * C;
    const rnd = mulberry32(11);

    const XG = new Float32Array(N),
      YG = new Float32Array(N),
      ROWG = new Float32Array(N);
    const N0 = new Float32Array(N),
      N1 = new Float32Array(N),
      TEX = new Float32Array(N);
    for (let r = 0; r < R; r++) {
      for (let c = 0; c < C; c++) {
        const i = r * C + c;
        XG[i] = (c + 0.5) * CW;
        YG[i] = Y0 + (r + 0.5) * CH;
        ROWG[i] = r;
        N0[i] = rnd();
        N1[i] = rnd();
        TEX[i] = 0.5 + 0.5 * sin(0.3 * (c + r)) * sin(0.3 * (c - r));
      }
    }

    const CHARS =
      ".,:;'`-~+=*<>/\\|()[]{}!?1ilIt7jrxnuvczXYUJCLQ0OZmwqpdbkhao#MW&8%B@$".split(
        ""
      );
    let ATL, NG;
    (function buildAtlas() {
      const cv = makeCanvas(CW, CH),
        cx = cv.getContext("2d", { willReadFrequently: true });
      const items = [];
      cx.font =
        '10px "JetBrains Mono","DejaVu Sans Mono","Consolas","Courier New",monospace';
      cx.textBaseline = "top";
      cx.fillStyle = "#fff";
      for (const ch of CHARS) {
        cx.clearRect(0, 0, CW, CH);
        cx.fillText(ch, 0, 0);
        const d = cx.getImageData(0, 0, CW, CH).data,
          a = new Float32Array(CW * CH);
        let s = 0;
        for (let k = 0; k < CW * CH; k++) {
          a[k] = d[4 * k + 3] / 255;
          s += a[k];
        }
        items.push([s, a]);
      }
      items.sort((p, q) => p[0] - q[0]);
      NG = items.length + 1;
      ATL = new Float32Array(NG * CW * CH);
      items.forEach((it, k) => ATL.set(it[1], (k + 1) * CW * CH));
    })();

    const Lbuf = new Float32Array(N);
    const Colbuf = new Float32Array(N * 3);
    function px(i, m, L, r, g, b) {
      if (m <= 0) return;
      const im = 1 - m,
        k = 3 * i;
      Lbuf[i] = Lbuf[i] * im + L * m;
      Colbuf[k] = Colbuf[k] * im + r * m;
      Colbuf[k + 1] = Colbuf[k + 1] * im + g * m;
      Colbuf[k + 2] = Colbuf[k + 2] * im + b * m;
    }

    const E_GOLD = [1.0, 0.82, 0.45],
      E_CREAM = [1.0, 0.92, 0.78],
      E_LIN = [0.95, 0.45, 0.58];
    const paperVis = new Uint8Array(N);

    const artCanvas = makeCanvas(C * CW, R * CH);
    const artCtx = artCanvas.getContext("2d", { willReadFrequently: true });
    const artImg = artCtx.createImageData(C * CW, R * CH);
    const artD = artImg.data;

    // متن فارسی روی کاغذ نامه
    const PAPER = new Float32Array(592 * 620);
    function makePaper() {
      const cv = makeCanvas(592, 620),
        c = cv.getContext("2d", { willReadFrequently: true });
      c.clearRect(0, 0, 592, 620);
      c.fillStyle = "#fff";
      c.textBaseline = "top";
      c.textAlign = "center";
      c.direction = "rtl";

      const lines = [
        ["برای کسی که خیلی خاصه،", '700 42px "Vazirmatn", sans-serif', 74],
        ["این گل‌ها چیزی رو می‌گن", '500 34px "Vazirmatn", sans-serif', 174],
        ["که کلمه‌ها نمی‌تونن بگن:", '500 34px "Vazirmatn", sans-serif', 238],
        ["تو بی‌نظیری.", '800 50px "Vazirmatn", sans-serif', 322],
      ];
      for (const [text, font, y] of lines) {
        c.font = font;
        c.fillText(text, 296, y);
      }

      // قلب درخشان پایین نامه
      c.beginPath();
      for (let k = 0; k <= 360; k += 6) {
        const tt = (k * PI) / 180,
          xh = 16 * Math.pow(sin(tt), 3),
          yh =
            13 * cos(tt) -
            5 * cos(2 * tt) -
            2 * cos(3 * tt) -
            cos(4 * tt);
        const px0 = 296 + ((xh * 20) / 16) * 1.4,
          py0 = 505 - ((yh * 20) / 16) * 1.4;
        k ? c.lineTo(px0, py0) : c.moveTo(px0, py0);
      }
      c.closePath();
      c.fill();

      const d = c.getImageData(0, 0, 592, 620).data;
      for (let k = 0; k < PAPER.length; k++) PAPER[k] = d[4 * k + 3] / 255;
    }
    makePaper();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(makePaper).catch(() => {});
    }

    function hash(i, f) {
      let h = (i * 374761393 + f * 668265263) | 0;
      h = Math.imul(h ^ (h >>> 13), 1274126177) | 0;
      return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
    }

    // ذرات ستاره، غبار صورتی، جرقه‌های شکستن مهر موم و ۴۲۰ ذره تبدیل نامه به گل
    const arr = (n, f) => Array.from({ length: n }, f);
    const STAR = arr(180, () => [
      rnd() * W,
      rnd() * VH,
      rnd() * TAU,
      0.5 + rnd() * 2.5,
      0.15 + rnd() * 0.5,
    ]);
    const DUST = arr(80, () => [
      rnd() * W,
      rnd() * 1500,
      8 + rnd() * 22,
      rnd() * TAU,
      0.15 + rnd() * 0.35,
    ]);
    const SPA = arr(130, () => [rnd() * TAU, 140 + rnd() * 420, 0.6 + rnd() * 0.8]);
    const MOTE = arr(420, () => {
      const x = 540 + (rnd() - 0.5) * 592,
        y = 310 + rnd() * 560,
        ord = ((y - 310) / 560) * 0.6 + rnd() * 0.4;
      return [x, y, 7.3 + 1.4 * ord, 1.1 + rnd() * 0.6, rnd() * TAU];
    });
    const GOLDC = [1.0, 0.82, 0.45],
      PINKC = [1.0, 0.55, 0.7];

    const out = makeCanvas(W, VH),
      octx = out.getContext("2d");
    const g8 = makeCanvas(W / 8, VH / 8),
      g8c = g8.getContext("2d");
    let lastRenderedStep = -1;

    function rgb(c, k) {
      return (
        "rgb(" +
        clamp(Math.round(c[0] * k * 255), 0, 255) +
        "," +
        clamp(Math.round(c[1] * k * 255), 0, 255) +
        "," +
        clamp(Math.round(c[2] * k * 255), 0, 255) +
        ")"
      );
    }

    function dot(c, x, y, r, col, k) {
      if (x < -5 || x > W + 5 || y < -5 || y > VH + 5) return;
      if (Math.max(col[0], col[1], col[2]) * k < 0.01) return;
      c.fillStyle = rgb(col, k);
      x = Math.floor(x);
      y = Math.floor(y);
      if (r <= 0) c.fillRect(x, y, 1, 1);
      else if (r === 1) {
        c.fillRect(x - 1, y, 3, 1);
        c.fillRect(x, y - 1, 1, 3);
      } else {
        c.fillRect(x - 2, y - 1, 5, 3);
        c.fillRect(x - 1, y - 2, 3, 5);
      }
    }

    function render(t) {
      // محدودسازی هوشمند به ۲۴ فریم برای روانی کامل روی گوشی موبایل
      const step = Math.floor(t * 24);
      if (step === lastRenderedStep) return out;
      lastRenderedStep = step;

      Lbuf.fill(0);
      Colbuf.fill(0);
      paperVis.fill(0);

      const cx = 540,
        cy = 820 + 8 * sin(1.5 * t),
        hw = 370,
        hh = 235;
      const a = PI * sstep(0, 1, sstep(4.45, 6.1, t));
      const p = sstep(0, 1, sstep(5.5, 7.0, t));
      const ea = 1 - sstep(7.3, 8.6, t),
        pa = 1 - sstep(7.0, 8.3, t),
        ap = sstep(0.05, 1.1, t);
      const vt = -1 + 1.25 * cos(a);
      const Yt = cy + 10 - 520 * p,
        Yb = Yt + 620,
        dis = sstep(7.3, 8.5, t);
      const crack = sstep(3.9, 4.25, t),
        split = sstep(4.2, 4.9, t),
        pulse = 0.92 + 0.08 * sin(t * 5);
      const sealOn = a < PI / 2 && vt > -0.99 && t < 5.0,
        sx = cx,
        sy = cy + vt * hh;

      if (t < 8.8) {
        for (let i = 0; i < N; i++) {
          const X = XG[i],
            Y = YG[i],
            u = (X - cx) / hw,
            v = (Y - cy) / hh,
            au = abs(u),
            av = abs(v);
          const vi = N0[i] < ap ? 1 : 0,
            eav = ea * vi,
            tex = TEX[i];
          const inside = au <= 1 && av <= 1;

          if (inside) px(i, eav, 0.13 + 0.06 * tex, 0.55, 0.12, 0.25);

          if (a > PI / 2 && vt < -1.01 && v <= -1 && v >= vt) {
            const wl = (v - vt) / (-1 - vt);
            if (au <= wl) {
              const edge = au - wl > -0.05;
              if (edge) px(i, eav, 0.95, E_GOLD[0], E_GOLD[1], E_GOLD[2]);
              else px(i, eav, 0.42 + 0.14 * tex, E_LIN[0], E_LIN[1], E_LIN[2]);
            }
          }

          if (
            p > 0.001 &&
            abs(X - cx) <= 296 &&
            Y >= Yt &&
            Y <= Yb &&
            Y <= cy + hh - 16
          ) {
            const key = ((Y - Yt) / 620) * 0.55 + N1[i] * 0.45;
            if (key >= dis * 1.12) {
              const rim =
                abs(abs(X - cx) - 296) < 15 ||
                abs(Y - Yt) < 14 ||
                abs(Y - Yb) < 14;
              let Lp = 0.26 + 0.07 * (ROWG[i] % 3 === 0 ? 1 : 0);
              if (rim) Lp = 0.92;
              const col = rim ? E_GOLD : E_CREAM;
              px(i, 1.0, Lp, col[0], col[1], col[2]);
              paperVis[i] = 1;
            }
          }

          if (inside && v >= -au) {
            const bottom = v >= au;
            let Lpk = (bottom ? 0.5 : 0.36) + 0.1 * tex;
            const diag = abs(v - au) < 0.035 || abs(v + au) < 0.035;
            const border = (1 - au) * hw < 15 || (1 - av) * hh < 15;
            if (diag) Lpk = 0.86;
            if (border) Lpk = 0.97;
            let col = bottom ? [1.0, 0.85, 0.66] : [0.9, 0.74, 0.55];
            if (diag || border) col = E_GOLD;
            px(i, pa * vi, Lpk, col[0], col[1], col[2]);
            if (pa * vi > 0.5) paperVis[i] = 0;
          }

          if (a < PI / 2 && vt > -0.99) {
            const wlim = 1 - (v + 1) / (vt + 1);
            if (v >= -1 && v <= vt && au <= wlim) {
              const edge = wlim - au < 0.045,
                top = (v + 1) * hh < 15;
              if (edge || top) px(i, eav, 0.98, E_GOLD[0], E_GOLD[1], E_GOLD[2]);
              else px(i, eav, 0.6 + 0.12 * tex, 1.0, 0.88, 0.7);
            }
            if (sealOn) {
              for (let s = 0; s < 2; s++) {
                const sg = s === 0 ? -1 : 1,
                  dx = sg * (crack * 3 + split * 46),
                  dy = split * 34;
                const xx = X - sx - dx,
                  yy = Y - sy - dy,
                  rs = hypot(xx, yy);
                if (rs > 56) continue;
                if (!(sg * (xx - 7 * sin(yy * 0.35) * crack) >= 0)) continue;
                let Ls = (0.62 + 0.22 * (1 - rs / 56)) * pulse;
                const ring = rs > 49,
                  hx = xx / 33,
                  hy = -yy / 33 + 0.1;
                const heart =
                  Math.pow(hx * hx + hy * hy - 1, 3) -
                    hx * hx * Math.pow(hy, 3) <=
                  0;
                if (heart && !ring) Ls = 0.97;
                if (ring) Ls = 0.95;
                let col =
                  heart && !ring ? [1.0, 0.72, 0.78] : [0.88, 0.07, 0.17];
                if (ring) col = E_GOLD;
                px(i, (1 - split) * eav, Ls, col[0], col[1], col[2]);
              }
            }
          }
        }
      }

      // رندر ASCII
      artD.fill(0);
      const f = Math.floor(t * 15),
        RW = C * CW;
      for (let i = 0; i < N; i++) {
        const L = Lbuf[i];
        if (L < 0.035) continue;
        const Lf = L * (1 + 0.07 * (hash(i, f) - 0.5));
        const idx = clamp(Math.floor(clamp(Lf, 0, 1) * (NG - 1)), 0, NG - 1);
        if (idx === 0) continue;
        const gain = clamp(0.5 + L * 0.9, 0, 1.4) * 255;
        const r = Colbuf[3 * i] * gain,
          g = Colbuf[3 * i + 1] * gain,
          b = Colbuf[3 * i + 2] * gain;
        const cx0 = (i % C) * CW,
          cy0 = Math.floor(i / C) * CH,
          ao = idx * CW * CH;
        for (let yy = 0; yy < CH; yy++) {
          for (let xx = 0; xx < CW; xx++) {
            const al = ATL[ao + yy * CW + xx];
            if (al <= 0) continue;
            const o = ((cy0 + yy) * RW + cx0 + xx) * 4;
            artD[o] = r * al;
            artD[o + 1] = g * al;
            artD[o + 2] = b * al;
            artD[o + 3] = 255;
          }
        }
      }

      // متن فارسی روی کاغذ
      if (p > 0.001 && t < 8.8) {
        const x0 = Math.floor(cx - 296),
          y0 = Math.floor(Yt);
        const ys0 = Math.max(y0, Y0),
          ys1 = Math.min(y0 + 620, Y0 + R * CH);
        for (let y = ys0; y < ys1; y++) {
          const row = Math.floor((y - Y0) / CH);
          for (let xx = 0; xx < 592; xx++) {
            const x = x0 + xx;
            if (x < 0 || x >= RW) continue;
            if (!paperVis[row * C + Math.floor(x / CW)]) continue;
            const al = PAPER[(y - y0) * 592 + xx] * 0.92;
            if (al <= 0) continue;
            const o = ((y - Y0) * RW + x) * 4;
            artD[o] = artD[o] * (1 - al) + 255 * al;
            artD[o + 1] = artD[o + 1] * (1 - al) + 206 * al;
            artD[o + 2] = artD[o + 2] * (1 - al) + 218 * al;
            artD[o + 3] = 255;
          }
        }
      }

      artCtx.putImageData(artImg, 0, 0);

      octx.globalAlpha = 1;
      octx.globalCompositeOperation = "source-over";
      octx.fillStyle = "rgb(3,3,4)";
      octx.fillRect(0, 0, W, VH);
      octx.globalCompositeOperation = "lighter";
      octx.drawImage(artCanvas, 0, Y0);
      octx.globalCompositeOperation = "source-over";

      // ستاره‌ها، غبار، جرقه‌های مهر موم و ۴۲۰ ذره تبدیل نامه به گل
      for (const [x, y, ph, sp, b] of STAR) {
        dot(octx, x, y, b < 0.45 ? 0 : 1, [1, 1, 1.05], b * (0.55 + 0.45 * sin(t * sp + ph)));
      }
      for (const [x, y0, sp, ph, b] of DUST) {
        const yy = (((y0 - sp * t) % 1700) + 1700) % 1700 - 120;
        dot(octx, x + 18 * sin(t * 0.6 + ph), yy, 1, PINKC, b * (0.6 + 0.4 * sin(t * 1.3 + ph)));
      }
      const ts = t - 4.15;
      if (ts > 0 && ts < 1.6) {
        SPA.forEach(([ang, sp, life], i) => {
          if (ts > life) return;
          const f0 = 1 - ts / life;
          dot(
            octx,
            540 + cos(ang) * sp * ts,
            880 + sin(ang) * sp * ts + 380 * ts * ts,
            i % 3 === 0 ? 2 : 1,
            i % 2 ? GOLDC : PINKC,
            f0 * 1.2
          );
        });
      }
      if (t > 7.3 && t < 10.6) {
        MOTE.forEach(([mx, my, t0, dur, ph], i) => {
          const e = (t - t0) / dur;
          if (e < 0 || e > 1) return;
          const ee = e * e * (3 - 2 * e);
          dot(
            octx,
            mx + (540 - mx) * ee + sin(ph + e * 5) * 60 * sin(PI * e),
            my + (780 - my) * ee - 90 * sin(PI * e),
            i % 4 === 0 ? 2 : 1,
            i % 3 === 0 ? GOLDC : PINKC,
            Math.pow(sin(PI * e), 0.6) * 1.15
          );
        });
      }

      // درخشش نرم (Glow)
      octx.globalCompositeOperation = "lighter";
      g8c.clearRect(0, 0, g8.width, g8.height);
      g8c.imageSmoothingEnabled = true;
      g8c.drawImage(out, 0, 0, g8.width, g8.height);
      octx.globalAlpha = 0.55;
      octx.drawImage(g8, 0, 0, W, VH);
      octx.globalAlpha = 1;
      octx.globalCompositeOperation = "source-over";

      return out;
    }

    return { render, W, H: VH };
  }

  /* =========================================================================
     پرده ۲: دسته گل سه‌بعدی موزایکی + پروانه آبی درخشان (از index.html)
  ========================================================================= */
  function createBouquetEngine(isMobile) {
    const D = isMobile ? 0.24 : 0.48;
    const W = 1080,
      H = 1920,
      CELL = 6,
      GW = W / CELL,
      GH = H / CELL,
      PX = isMobile ? 3 : 5;
    const DURATION = 16.5;
    const rnd = mulberry32(11);

    function gauss() {
      return Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(TAU * rnd());
    }
    function vnorm(v) {
      const l = Math.hypot(v[0], v[1], v[2]) + 1e-9;
      return [v[0] / l, v[1] / l, v[2] / l];
    }
    function cross(a, b) {
      return [
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0],
      ];
    }
    function dirv(al, be) {
      return [Math.sin(al) * Math.cos(be), Math.cos(al), Math.sin(al) * Math.sin(be)];
    }
    function basis(a, roll) {
      const A = vnorm(a);
      const t = Math.abs(A[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
      const X = vnorm(cross(t, A)),
        Y = cross(A, X);
      const c = Math.cos(roll),
        s = Math.sin(roll);
      return [
        [X[0] * c + Y[0] * s, X[1] * c + Y[1] * s, X[2] * c + Y[2] * s],
        [-X[0] * s + Y[0] * c, -X[1] * s + Y[1] * c, -X[2] * s + Y[2] * c],
        A,
      ];
    }
    function mixc(a, b, f) {
      f = clamp(f, 0, 1);
      return [
        a[0] * (1 - f) + b[0] * f,
        a[1] * (1 - f) + b[1] * f,
        a[2] * (1 - f) + b[2] * f,
      ];
    }

    let P = [],
      C = [],
      NR = [];
    function push(x, y, z, c, n) {
      P.push(x, y, z);
      C.push(c[0], c[1], c[2]);
      NR.push(n[0], n[1], n[2]);
    }
    function wn(u) {
      return (Math.sqrt(u) * Math.pow(1 - u, 0.6)) / 0.47;
    }

    function petal(n, L, Wmax, phi, X, Y, A, c, base, edge, rib, throat, spotc, spotp, curl, ruffle, lift) {
      const cp = Math.cos(phi),
        sp = Math.sin(phi);
      let made = 0,
        guard = 0;
      while (made < n && guard++ < n * 40) {
        const u = rnd();
        if (rnd() >= wn(u)) continue;
        made++;
        const v = rnd() * 2 - 1,
          width = Wmax * wn(u),
          lat = (v * width) / 2,
          r = (0.03 + u * 0.97) * L;
        const h =
          L * (0.3 * u - 0.4 * u * u) * curl +
          (0.9 * lat * lat) / L +
          ruffle * L * Math.sin(9 * u + phi * 3) * v * v -
          0.02 * L * Math.exp(-(v * 4) * (v * 4)) +
          lift;
        const e = [cp * X[0] + sp * Y[0], cp * X[1] + sp * Y[1], cp * X[2] + sp * Y[2]];
        const l = [-sp * X[0] + cp * Y[0], -sp * X[1] + cp * Y[1], -sp * X[2] + cp * Y[2]];
        let col = mixc(base, edge, Math.pow(Math.abs(v), 1.8) * 0.75 + u * 0.22);
        col = mixc(col, rib, Math.exp(-(v / 0.13) * (v / 0.13)) * (0.3 + 0.5 * (1 - u)));
        const nz = Math.sin(u * 29 + phi * 5.1) * Math.sin(v * 19 + u * 11 + phi);
        if (nz > 0.42 && u < 0.72 && Math.abs(v) < 0.82 && rnd() < spotp) {
          const k = 0.8 + 0.4 * rnd();
          col = [spotc[0] * k, spotc[1] * k, spotc[2] * k];
        }
        col = mixc(col, throat, (0.16 - u) * 8);
        const sh = 0.9 + 0.2 * Math.abs(v);
        col = [col[0] * sh, col[1] * sh, col[2] * sh];
        if (rnd() < 0.028) col = [255, 238, 248];
        const sr = (0.3 - 0.8 * u) * curl,
          sl = (1.8 * lat) / L;
        const nn = vnorm([
          A[0] - sr * e[0] - sl * l[0],
          A[1] - sr * e[1] - sl * l[1],
          A[2] - sr * e[2] - sl * l[2],
        ]);
        push(
          c[0] + e[0] * r + l[0] * lat + A[0] * h,
          c[1] + e[1] * r + l[1] * lat + A[1] * h,
          c[2] + e[2] * r + l[2] * lat + A[2] * h,
          col,
          nn
        );
      }
    }

    function lily(c, axis, L, roll) {
      const B = basis(axis, roll),
        X = B[0],
        Y = B[1],
        A = B[2];
      const n0 = Math.floor(2500 * Math.pow(L / 0.6, 2) * D);
      for (let k = 0; k < 6; k++) {
        const phi = (k * PI) / 3 + gauss() * 0.05;
        if (k % 2 === 0)
          petal(n0, L, 0.4 * L, phi, X, Y, A, c, [232, 66, 138], [252, 196, 218], [255, 225, 236], [185, 205, 110], [135, 12, 68], 0.9, 1.0, 0.03, 0);
        else
          petal(Math.floor(n0 * 1.15), L, 0.56 * L, phi, X, Y, A, c, [240, 84, 150], [255, 208, 226], [255, 235, 242], [185, 205, 110], [140, 14, 72], 0.95, 0.9, 0.06, 0.02 * L);
      }
      const ns = Math.floor(90 * Math.max(D, 0.8));
      for (let k = 0; k < 6; k++) {
        const ph = (k * PI) / 3 + PI / 6 + gauss() * 0.12;
        const e = [Math.cos(ph) * X[0] + Math.sin(ph) * Y[0], Math.cos(ph) * X[1] + Math.sin(ph) * Y[1], Math.cos(ph) * X[2] + Math.sin(ph) * Y[2]];
        let tip = null;
        for (let i = 0; i < 16; i++) {
          const s = i / 15,
            rr = 0.33 * L * Math.pow(s, 1.4),
            hh = L * (0.12 + 0.3 * s - 0.08 * s * s);
          tip = [c[0] + e[0] * rr + A[0] * hh, c[1] + e[1] * rr + A[1] * hh, c[2] + e[2] * rr + A[2] * hh];
          push(tip[0], tip[1], tip[2], [235, 232, 190], A);
        }
        const d = vnorm([e[0] * 0.8 + A[0] * 0.25, e[1] * 0.8 + A[1] * 0.25, e[2] * 0.8 + A[2] * 0.25]);
        for (let i = 0; i < ns; i++) {
          const t = rnd() * 2 - 1;
          let rv = [gauss() * 0.022 * L, gauss() * 0.022 * L, gauss() * 0.022 * L];
          const dd = rv[0] * d[0] + rv[1] * d[1] + rv[2] * d[2];
          rv = [rv[0] - dd * d[0], rv[1] - dd * d[1], rv[2] - dd * d[2]];
          const kk = 0.7 + 0.5 * rnd();
          push(tip[0] + d[0] * t * 0.07 * L + rv[0], tip[1] + d[1] * t * 0.07 * L + rv[1], tip[2] + d[2] * t * 0.07 * L + rv[2], [226 * kk, 104 * kk, 34 * kk], A);
        }
      }
      for (let i2 = 0; i2 < 22; i2++) {
        const s2 = i2 / 21,
          rr2 = 0.12 * L * s2 * s2,
          hh2 = L * (0.1 + 0.42 * s2);
        push(c[0] + X[0] * rr2 + A[0] * hh2, c[1] + X[1] * rr2 + A[1] * hh2, c[2] + X[2] * rr2 + A[2] * hh2, [240, 190, 205], A);
      }
    }

    function rose(c, axis, R, color, roll) {
      const B = basis(axis, roll),
        X = B[0],
        Y = B[1],
        A = B[2];
      const n = Math.floor(3800 * Math.pow(R / 0.22, 2) * D);
      for (let i = 0; i < n; i++) {
        const t = Math.pow(rnd(), 0.8),
          th = rnd() * TAU;
        const lay = t * 6 + 0.28 * Math.sin(3 * th + t * 9),
          s = lay - Math.floor(lay);
        const psi = th + 11 * t;
        const rr = R * (0.08 + 0.92 * Math.pow(t, 0.8)) * (1 + 0.07 * Math.sin(5 * psi));
        const h = R * 0.75 * Math.sqrt(Math.max(0, 1 - Math.pow(rr / R, 2.2))) + 0.11 * R * s;
        const ct = Math.cos(th),
          st = Math.sin(th);
        const b = (0.28 + 0.72 * Math.pow(s, 0.7)) * (0.7 + 0.3 * t);
        let col = [color[0] * b, color[1] * b, color[2] * b];
        if (rnd() < 0.012) col = [255, 235, 235];
        const rad = [ct * X[0] + st * Y[0], ct * X[1] + st * Y[1], ct * X[2] + st * Y[2]];
        const k = (0.4 + 1.1 * (1 - s)) * (rr / R);
        const nn = vnorm([k * rad[0] + 0.8 * A[0], k * rad[1] + 0.8 * A[1], k * rad[2] + 0.8 * A[2]]);
        push(c[0] + rad[0] * rr + A[0] * h, c[1] + rad[1] * rr + A[1] * h, c[2] + rad[2] * rr + A[2] * h, col, nn);
      }
    }

    function leaf(c, axis, L) {
      const B = basis(axis, 0),
        X = B[0],
        Y = B[1],
        A = B[2];
      const n = Math.floor(1400 * (L / 0.6) * D);
      let made = 0,
        guard = 0;
      while (made < n && guard++ < n * 40) {
        const u = rnd();
        if (rnd() >= wn(u)) continue;
        made++;
        const v = rnd() * 2 - 1,
          lat = (v * 0.34 * L * wn(u)) / 2;
        const h = L * (0.18 * u - 0.45 * u * u) + (0.8 * lat * lat) / L;
        let col = mixc([34, 110, 70], [120, 190, 120], Math.exp(-(v / 0.1) * (v / 0.1)) * 0.7);
        const k = 0.6 + 0.5 * u;
        col = [col[0] * k, col[1] * k, col[2] * k];
        const sr = 0.18 - 0.9 * u,
          sl = (1.6 * lat) / L;
        const nn = vnorm([A[0] - sr * X[0] - sl * Y[0], A[1] - sr * X[1] - sl * Y[1], A[2] - sr * X[2] - sl * Y[2]]);
        push(c[0] + X[0] * u * L + Y[0] * lat + A[0] * h, c[1] + X[1] * u * L + Y[1] * lat + A[1] * h, c[2] + X[2] * u * L + Y[2] * lat + A[2] * h, col, nn);
      }
    }

    function coneR(y) {
      return 0.1 + ((y + 1.75) / 2.1) * 1.1 + 0.14 * Math.pow(clamp((-1.38 - y) / 0.37, 0, 1), 1.3);
    }

    function wrapper() {
      for (let sheet = 0; sheet < 2; sheet++) {
        const n = Math.floor(24000 * D);
        for (let i = 0; i < n; i++) {
          const y = -1.75 + Math.sqrt(rnd()) * 2.1,
            ang = rnd() * TAU;
          const rim = 0.35 - 0.13 * (0.5 + 0.5 * Math.sin(7 * ang + sheet * 1.9)) - sheet * 0.18;
          if (y >= rim) continue;
          const r = coneR(y) * (1 + 0.035 * sheet) * (1 + 0.04 * Math.sin(5 * ang + y * 1.2 + sheet));
          const base = sheet === 0 ? [214, 118, 150] : [238, 168, 192];
          const fold = 0.62 + 0.38 * Math.abs(Math.sin(5 * ang + y * 1.2 + sheet));
          const edge = clamp((y - (rim - 0.1)) * 10, 0, 1);
          let col = mixc(base, [255, 240, 232], edge * 0.7);
          col = [col[0] * fold, col[1] * fold, col[2] * fold];
          if (rnd() < 0.04) col = [255, 235, 200];
          push(r * Math.cos(ang), y, r * Math.sin(ang), col, vnorm([Math.cos(ang), 0.35, Math.sin(ang)]));
        }
      }
    }

    function bow() {
      const yb = -1.25,
        zf = coneR(yb) + 0.04;
      function pn(x, y, z, col) {
        push(x, y, z, col, vnorm([x, 0.2, z + 0.3]));
      }
      const n = Math.floor(3000 * D);
      for (let i = 0; i < n; i++) {
        const a = rnd() * TAU,
          y = yb + (rnd() * 0.14 - 0.07),
          r = coneR(y) + 0.02,
          k = 0.75 + 0.3 * rnd();
        pn(r * Math.cos(a), y, r * Math.sin(a), [246 * k, 236 * k, 226 * k]);
      }
      for (let sg = -1; sg <= 1; sg += 2) {
        const m = Math.floor(1400 * D);
        for (let i = 0; i < m; i++) {
          const s = rnd() * TAU,
            inw = rnd() * 0.075;
          const ca = Math.cos(sg * 0.35),
            sa = Math.sin(sg * 0.35);
          const ex = (0.24 - inw) * Math.cos(s),
            ey = (0.14 - inw * 0.6) * Math.sin(s);
          const kk = 0.65 + 0.4 * Math.pow(Math.cos(s * 2), 2) * rnd();
          pn(sg * 0.26 + ex * ca - ey * sa, yb + 0.04 + ex * sa + ey * ca, zf + 0.05 * Math.sin(s) * Math.sin(s) + 0.02 * rnd(), [250 * kk, 240 * kk, 232 * kk]);
        }
        const m2 = Math.floor(600 * D);
        for (let i = 0; i < m2; i++) {
          const t = rnd(),
            yy = yb - 0.02 - t * 0.5,
            k2 = 0.7 + 0.3 * rnd();
          pn(sg * (0.04 + 0.16 * t) + (rnd() * 0.07 - 0.035), yy, coneR(yy) + 0.035, [244 * k2, 232 * k2, 222 * k2]);
        }
      }
      const m3 = Math.floor(500 * Math.max(D, 0.6));
      for (let i = 0; i < m3; i++) {
        pn(gauss() * 0.045, yb + 0.02 + gauss() * 0.04, zf + 0.05 + gauss() * 0.03, [255, 245, 238]);
      }
    }

    (function build() {
      const Cd = [0, 0.55, 0],
        Rd = 1.15,
        centers = [],
        placed = [];
      const lil = [
        [0.3, PI / 2, 0.72],
        [0.75, 0.2, 0.58],
        [0.75, 1.9, 0.58],
        [0.75, 3.6, 0.6],
        [0.75, 5.0, 0.58],
        [1.2, 1.0, 0.52],
        [1.2, 2.9, 0.52],
        [1.2, 4.1, 0.52],
        [1.2, 5.6, 0.52],
      ];
      lil.forEach((l) => {
        const d = dirv(l[0], l[1]),
          c = [Cd[0] + Rd * d[0], Cd[1] + Rd * d[1], Cd[2] + Rd * d[2]];
        lily(c, [d[0], d[1] + 0.25, d[2]], l[2], rnd() * TAU);
        centers.push([c, l[2] * 0.62]);
      });
      const pal = [
        [214, 120, 134],
        [236, 172, 180],
        [236, 212, 184],
        [200, 168, 138],
        [150, 52, 78],
        [226, 150, 160],
        [190, 120, 150],
      ];
      function dist(a, b) {
        return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
      }
      let tries = 0;
      while (placed.length < 26 && tries++ < 4000) {
        const al = Math.acos(1 - rnd() * (1 - Math.cos(1.35))),
          be = rnd() * TAU,
          d = dirv(al, be);
        const c = [Cd[0] + (Rd - 0.12) * d[0], Cd[1] + (Rd - 0.12) * d[1], Cd[2] + (Rd - 0.12) * d[2]];
        if (centers.some((z) => dist(c, z[0]) < z[1] + 0.22)) continue;
        if (placed.some((z) => dist(c, z) < 0.34)) continue;
        placed.push(c);
        rose(c, d, 0.19 + 0.04 * rnd(), pal[Math.floor(rnd() * pal.length)], rnd() * TAU);
      }
      for (let k = 0; k < 11; k++) {
        const a2 = 1.25 + rnd() * 0.35,
          b2 = (k * TAU) / 11 + gauss() * 0.2,
          d2 = dirv(a2, b2);
        const c2 = [Cd[0] + (Rd - 0.05) * d2[0], Cd[1] + (Rd - 0.05) * d2[1], Cd[2] + (Rd - 0.05) * d2[2]];
        const out = vnorm([d2[0], 0.35, d2[2]]),
          ax = cross(out, [0, 1, 0]);
        leaf(c2, [ax[0] + 0.001, ax[1] + 0.001, ax[2] + 0.001], 0.65 + 0.2 * rnd());
      }
      for (let k = 0; k < 46; k++) {
        const a3 = 0.3 + rnd() * 1.0,
          b3 = rnd() * TAU,
          d3 = dirv(a3, b3);
        const c3 = [Cd[0] + (Rd + 0.05) * d3[0], Cd[1] + (Rd + 0.05) * d3[1], Cd[2] + (Rd + 0.05) * d3[2]];
        if (centers.some((z) => dist(c3, z[0]) < z[1] + 0.05)) continue;
        const cnt = Math.max(26, Math.floor(60 * D));
        for (let i = 0; i < cnt; i++) {
          const q3 = [c3[0] + gauss() * 0.035, c3[1] + gauss() * 0.035, c3[2] + gauss() * 0.035],
            kk = 0.8 + 0.3 * rnd();
          push(q3[0], q3[1], q3[2], [250 * kk, 240 * kk, 235 * kk], vnorm([q3[0] - Cd[0], q3[1] - Cd[1], q3[2] - Cd[2]]));
        }
      }
      wrapper();
      bow();
      for (let i = 0; i < P.length / 3; i++) {
        if (rnd() < 0.05) {
          const g = rnd() < 0.5 ? [255, 214, 140] : [255, 246, 236];
          C[i * 3] = C[i * 3] * 0.35 + g[0] * 0.65;
          C[i * 3 + 1] = C[i * 3 + 1] * 0.35 + g[1] * 0.65;
          C[i * 3 + 2] = C[i * 3 + 2] * 0.35 + g[2] * 0.65;
        }
      }
    })();

    const N = P.length / 3;
    const POS = new Float32Array(P),
      COL = new Float32Array(C),
      NRM = new Float32Array(NR);
    P = C = NR = null;
    const R0 = new Float32Array(N),
      A0 = new Float32Array(N),
      DELAY = new Float32Array(N),
      DURA = new Float32Array(N),
      RS = new Float32Array(N),
      SPIN = new Float32Array(N),
      YS = new Float32Array(N),
      PH = new Float32Array(N),
      PH2 = new Float32Array(N);

    for (let i = 0; i < N; i++) {
      const x = POS[i * 3],
        y = POS[i * 3 + 1],
        z = POS[i * 3 + 2];
      R0[i] = Math.hypot(x, z);
      A0[i] = Math.atan2(z, x);
      DELAY[i] = 0.15 + 3.4 * clamp((y + 1.8) / 3.9, 0, 1) + rnd() * 0.75;
      DURA[i] = 1.6 + 0.65 * rnd();
      RS[i] = R0[i] + 0.5 + 1.1 * rnd();
      SPIN[i] = 3.5 + 3.0 * rnd();
      YS[i] = y + (rnd() - 0.5) * 1.6;
      PH[i] = rnd();
      PH2[i] = rnd();
    }

    // پروانه آبی سه‌بعدی
    const BF = (function () {
      const xs = [],
        ys = [],
        cs = [];
      [
        [0.3, 0.1, 0.34, 0.17, 0.43],
        [0.19, -0.16, 0.2, 0.15, -0.43],
      ].forEach((w) => {
        const cx = w[0],
          cy = w[1],
          a = w[2],
          b = w[3],
          ang = w[4];
        const ca = Math.cos(ang),
          sa = Math.sin(ang);
        let got = 0,
          guard = 0;
        while (got < 440 && guard++ < 20000) {
          const x = cx - a + rnd() * 2 * a,
            y = cy - a + rnd() * 2 * a;
          const xr = (x - cx) * ca + (y - cy) * sa,
            yr = -(x - cx) * sa + (y - cy) * ca;
          const qq = (xr / a) * (xr / a) + (yr / b) * (yr / b);
          if (qq >= 1) continue;
          got++;
          let col =
            qq < 0.5
              ? mixc([18, 70, 235], [40, 140, 255], qq * 2)
              : mixc([40, 140, 255], [130, 240, 255], (qq - 0.5) * 2);
          if (Math.abs(Math.sin(Math.atan2(y, x + 0.01) * 14)) < 0.12)
            col = [col[0] * 0.65, col[1] * 0.65, col[2] * 0.65];
          if (qq > 0.8) {
            const k = 0.8 + 0.5 * rnd();
            col = [10 * k, 24 * k, 70 * k];
            if (rnd() < 0.12) col = [235, 250, 255];
          }
          xs.push(x);
          ys.push(y);
          cs.push(col);
        }
      });
      const body = [],
        ant = [];
      for (let i = 0; i < 140; i++) body.push([gauss() * 0.012, -0.28 + rnd() * 0.5]);
      [-1, 1].forEach((sg) => {
        for (let j = 0; j < 22; j++) {
          const t = j / 21;
          ant.push([sg * 0.16 * t, 0.22 + 0.22 * t - 0.06 * t * t]);
        }
      });
      return { x: xs, y: ys, c: cs, body, ant };
    })();

    function bpath(t) {
      const rb = 1.75 + 0.35 * Math.sin(0.9 * t + 1.0),
        a = 0.62 * t + 0.5;
      return [
        rb * Math.cos(a) + 0.15 * Math.sin(1.7 * t),
        1.05 + 0.65 * Math.sin(0.5 * t + 0.7) + 0.2 * Math.sin(1.9 * t),
        rb * Math.sin(a) * 0.9 + 0.2,
      ];
    }

    function cr(t, ts, vs) {
      let i = 0;
      while (i < ts.length - 2 && t >= ts[i + 1]) i++;
      const p0 = vs[Math.max(i - 1, 0)],
        p1 = vs[i],
        p2 = vs[i + 1],
        p3 = vs[Math.min(i + 2, vs.length - 1)];
      const u = clamp((t - ts[i]) / (ts[i + 1] - ts[i]), 0, 1);
      return (
        0.5 *
        (2 * p1 +
          (-p0 + p2) * u +
          (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u +
          (-p0 + 3 * p1 - 3 * p2 + p3) * u * u * u)
      );
    }

    const KT = [0, 3.3, 6.6, 9.4, 12.2, 14.4, 16.5];
    const K_ZOOM = [0.92, 1.0, 1.08, 2.0, 2.45, 1.28, 1.0];
    const K_TY = [0.15, 0.15, 0.2, 1.15, 1.2, 0.48, 0.15];
    const K_TH = [-0.8, -0.45, -0.1, 0.35, 0.65, 0.25, 0.0];
    const S0 = 270,
      D0 = 7.0,
      CX = W / 2,
      CY = H * 0.47;
    const LIGHT = vnorm([-0.35, 0.55, 0.75]);

    const zbuf = new Float32Array(GW * GH),
      cbuf = new Uint8Array(GW * GH * 3);
    const OFFS = {
      1: [[0, 0]],
      2: [
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 1],
      ],
      3: [
        [-1, -1],
        [0, -1],
        [1, -1],
        [-1, 0],
        [0, 0],
        [1, 0],
        [-1, 1],
        [0, 1],
        [1, 1],
      ],
    };

    const cv = makeCanvas(GW * PX, GH * PX),
      ctx = cv.getContext("2d");
    const img = ctx.createImageData(cv.width, cv.height);
    const small = makeCanvas(cv.width >> 3, cv.height >> 3),
      sctx = small.getContext("2d");

    function render(tt) {
      const tc = Math.min(tt, DURATION);
      const zoom = cr(tc, KT, K_ZOOM),
        ty = cr(tc, KT, K_TY);
      // پس از پایان انیمیشن اصلی، چرخش آرام و زنده ادامه دارد
      const extraOrbit = tt > DURATION ? Math.sin((tt - DURATION) * 0.45) * 0.28 : 0;
      const th = cr(tc, KT, K_TH) + extraOrbit;
      const ct = Math.cos(th),
        st = Math.sin(th);
      const n = zoom < 1.3 ? 1 : zoom < 1.9 ? 2 : 3,
        off = OFFS[n],
        no = off.length;
      zbuf.fill(-1e9);
      const kz = S0 * zoom;

      function plot(x1, y1, z1, r, g, b) {
        const k = D0 / (D0 - z1);
        const cx = Math.floor((CX + x1 * k * kz) / CELL),
          cy = Math.floor((CY - (y1 - ty) * k * kz) / CELL);
        if (cx < -2 || cy < -2 || cx > GW + 1 || cy > GH + 1) return;
        const dep = 0.72 + 0.28 * clamp((z1 + 2.2) / 4.4, 0, 1.2);
        r = r * dep;
        g = g * dep;
        b = b * dep;
        if (r > 255) r = 255;
        if (g > 255) g = 255;
        if (b > 255) b = 255;
        for (let o = 0; o < no; o++) {
          const xx = cx + off[o][0],
            yy = cy + off[o][1];
          if (xx < 0 || yy < 0 || xx >= GW || yy >= GH) continue;
          const idx = yy * GW + xx;
          if (z1 > zbuf[idx]) {
            zbuf[idx] = z1;
            cbuf[idx * 3] = r;
            cbuf[idx * 3 + 1] = g;
            cbuf[idx * 3 + 2] = b;
          }
        }
      }

      for (let i = 0; i < N; i++) {
        let u = (tc - DELAY[i]) / DURA[i];
        if (u <= 0) continue;
        let x,
          y,
          z,
          e = 1;
        if (u >= 1) {
          x = POS[i * 3];
          y = POS[i * 3 + 1];
          z = POS[i * 3 + 2];
          u = 1;
        } else {
          e = u * u * (3 - 2 * u);
          const r = RS[i] + (R0[i] - RS[i]) * e,
            a = A0[i] + (1 - e) * SPIN[i];
          x = r * Math.cos(a);
          z = r * Math.sin(a);
          y = YS[i] + (POS[i * 3 + 1] - YS[i]) * e;
        }
        const nx = NRM[i * 3] * ct + NRM[i * 3 + 2] * st,
          nz = -NRM[i * 3] * st + NRM[i * 3 + 2] * ct;
        const d = Math.abs(nx * LIGHT[0] + NRM[i * 3 + 1] * LIGHT[1] + nz * LIGHT[2]);
        const d2 = d * d,
          d4 = d2 * d2,
          d8 = d4 * d4,
          d28 = d8 * d8 * d8 * d4;
        const shade = 0.28 + 0.7 * d + 0.28 * d28;
        const bright = smooth(u / 0.3) * (0.3 + 0.7 * e);
        const tw = 1 + 0.1 * Math.sin(tt * (2 + PH2[i] * 3) + PH[i] * TAU);
        const spk = Math.sin(tt * 1.3 + PH[i] * TAU * 3);
        let add = 0;
        if (spk > 0.8) {
          const s2 = spk * spk,
            s4 = s2 * s2,
            s8 = s4 * s4,
            s16 = s8 * s8;
          add = 255 * s16 * s16 * s8 * bright * 0.5;
        }
        const m = shade * bright * tw;
        plot(
          x * ct + z * st,
          y,
          -x * st + z * ct,
          COL[i * 3] * m + add,
          COL[i * 3 + 1] * m + add,
          COL[i * 3 + 2] * m + add
        );
      }

      const dust = smooth(tt / 2);
      for (let i = 0; i < 70; i++) {
        const dx = Math.sin(i * 12.9898) * 2.6,
          dz = Math.sin(i * 78.233) * 2.0;
        const dy = (((Math.sin(i * 37.719) * 2.1 + 0.12 * tt + 1.8) % 4.2) + 4.2) % 4.2 - 1.8;
        const lum = (0.3 + 0.3 * Math.pow(Math.sin(tt * 1.5 + i * 3.1), 2)) * dust;
        plot(dx * ct + dz * st, dy, -dx * st + dz * ct - 3, 255 * lum, 205 * lum, 130 * lum);
      }

      const bt = smooth((tt - 1.6) / 1.4);
      if (bt > 0) {
        const Pb = bpath(tt),
          v = bpath(tt + 0.02),
          v0 = bpath(tt - 0.02);
        function toView(p) {
          return [p[0] * ct + p[2] * st, p[1], -p[0] * st + p[2] * ct];
        }
        const Pv = toView(Pb),
          vv = toView([v[0] - v0[0], v[1] - v0[1], v[2] - v0[2]]);
        const f = vnorm([vv[0], vv[1], vv[2] * 0.35]);
        let nw = vnorm([0, 0.25, 0.97]),
          lat = vnorm(cross(f, nw));
        nw = cross(lat, f);
        const sc = 0.75,
          g = 0.55 + 0.55 * Math.sin(TAU * 3.1 * tt),
          cg = Math.cos(g),
          sg2 = Math.sin(g),
          jit = (1 - bt) * 1.2;
        const bx = BF.x,
          by = BF.y,
          bc = BF.c;
        for (let side = -1; side <= 1; side += 2) {
          for (let j = 0; j < bx.length; j++) {
            const wx = side * bx[j] * cg,
              wz = Math.abs(bx[j]) * sg2,
              wy = by[j];
            const px0 = Pv[0] + sc * (wx * lat[0] + wy * f[0] + wz * nw[0]) + (jit ? Math.sin(j * 1.7) * jit : 0);
            const py0 = Pv[1] + sc * (wx * lat[1] + wy * f[1] + wz * nw[1]) + (jit ? Math.sin(j * 2.3) * jit : 0);
            const pz0 = Pv[2] + sc * (wx * lat[2] + wy * f[2] + wz * nw[2]);
            plot(px0, py0, pz0, bc[j][0] * 1.15 * bt, bc[j][1] * 1.15 * bt, bc[j][2] * 1.15 * bt);
          }
        }
        BF.body.forEach((p) => {
          plot(
            Pv[0] + sc * (p[0] * lat[0] + p[1] * f[0]),
            Pv[1] + sc * (p[0] * lat[1] + p[1] * f[1]),
            Pv[2] + sc * (p[0] * lat[2] + p[1] * f[2]),
            90 * bt,
            160 * bt,
            255 * bt
          );
        });
        BF.ant.forEach((p) => {
          plot(
            Pv[0] + sc * (p[0] * lat[0] + p[1] * f[0]),
            Pv[1] + sc * (p[0] * lat[1] + p[1] * f[1]),
            Pv[2] + sc * (p[0] * lat[2] + p[1] * f[2]),
            140 * bt,
            200 * bt,
            255 * bt
          );
        });
        for (let j = 0; j < 64; j++) {
          const tp = toView(bpath(tt - j * 0.014)),
            tb = Math.pow(1 - j / 64, 1.6) * 0.9 * bt;
          for (let q2 = 0; q2 < 2; q2++) {
            plot(tp[0] + gauss() * 0.035, tp[1] + gauss() * 0.035, tp[2] + gauss() * 0.035, 90 * tb, 190 * tb, 255 * tb);
          }
        }
      }

      const OW = GW * PX,
        buf32 = new Uint32Array(img.data.buffer);
      buf32.fill(0xff000000);
      for (let gy = 0; gy < GH; gy++) {
        for (let gx = 0; gx < GW; gx++) {
          const idx = gy * GW + gx;
          if (zbuf[idx] < -1e8) continue;
          const r8 = cbuf[idx * 3],
            g8 = cbuf[idx * 3 + 1],
            b8 = cbuf[idx * 3 + 2];
          const full = (0xff << 24) | (b8 << 16) | (g8 << 8) | r8;
          const gap = (0xff << 24) | ((b8 >> 1) << 16) | ((g8 >> 1) << 8) | (r8 >> 1);
          const base = gy * PX * OW + gx * PX;
          for (let yy = 0; yy < PX; yy++) {
            const row = base + yy * OW;
            for (let xx = 0; xx < PX; xx++) {
              buf32[row + xx] = yy === 0 || xx === 0 ? gap : full;
            }
          }
        }
      }

      ctx.putImageData(img, 0, 0);
      sctx.clearRect(0, 0, small.width, small.height);
      sctx.imageSmoothingEnabled = true;
      sctx.drawImage(cv, 0, 0, small.width, small.height);
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = 0.42;
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(small, 0, 0, cv.width, cv.height);
      ctx.restore();
      return cv;
    }

    return { render, W: GW * PX, H: GH * PX, DURATION };
  }

  /* =========================================================================
     ارکستر اصلی (پرده ۱ پاکت -> پرده ۲ دسته گل + پروانه -> پس‌زمینه آرام)
  ========================================================================= */
  function init() {
    const canvas = document.getElementById("rose-canvas");
    if (!canvas) return null;
    const ctx = canvas.getContext("2d");

    const openingEl = document.getElementById("intro-opening");
    const closingEl = document.getElementById("intro-closing");
    const enterBtn = document.getElementById("intro-enter-btn");
    const skipBtn = document.getElementById("intro-skip-btn");

    const cfg = (window.DATE_CONFIG && window.DATE_CONFIG.INTRO) || {
      openingText: "گل‌های واقعی پژمرده می‌شن، ولی اینا نه...",
      closingText: "تقدیم به تو ♥",
      enterButtonText: "یه سوال دارم ازت...",
    };

    if (enterBtn) {
      const lbl = enterBtn.querySelector(".btn-label");
      if (lbl) lbl.textContent = cfg.enterButtonText;
    }

    let width = window.innerWidth;
    let height = window.innerHeight;
    let isMobile = width < 720;

    const envEngine = createEnvelopeEngine();
    const bqEngine = createBouquetEngine(isMobile);

    let mode = "intro"; // "intro" | "ambient"
    let startTime = performance.now();
    let skipShown = false;
    let enterShown = false;
    let openingTyped = "";
    let closingTyped = "";

    // ستاره‌ها، غبار طلایی و گلبرگ‌های تمام‌صفحه (هم در دسکتاپ عریض و هم در موبایل کل صفحه را پر می‌کنند)
    const bgStars = Array.from({ length: isMobile ? 95 : 190 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.7 + Math.random() * 1.6,
      ph: Math.random() * TAU,
      sp: 0.7 + Math.random() * 2.2,
      op: 0.22 + Math.random() * 0.58,
      tint: Math.random() > 0.35 ? "#fff6fa" : "#ffd9a8",
    }));

    const bgDust = Array.from({ length: isMobile ? 28 : 56 }, () => ({
      x: Math.random(),
      y: Math.random(),
      vy: 0.00018 + Math.random() * 0.00036,
      ph: Math.random() * TAU,
      r: 1.4 + Math.random() * 2.6,
      op: 0.16 + Math.random() * 0.38,
      gold: Math.random() > 0.45,
    }));

    const petals = Array.from({ length: isMobile ? 22 : 38 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.42,
      vy: 0.32 + Math.random() * 0.58,
      size: 5 + Math.random() * 8,
      rot: Math.random() * TAU,
      vrot: (Math.random() - 0.5) * 0.022,
      sway: Math.random() * TAU,
      op: 0.26 + Math.random() * 0.48,
      hue: 332 + Math.random() * 22,
    }));
    const sparkles = [];

    function drawFullCosmicBackdrop(t, includePetals) {
      // پس‌زمینه مخملی گرم تمام‌صفحه با تنفس نوری رزگلد
      const grad = ctx.createRadialGradient(
        width * 0.5,
        height * 0.44,
        10,
        width * 0.5,
        height * 0.48,
        Math.max(width, height) * 0.78
      );
      const breathe = 0.5 + 0.5 * Math.sin(t * 0.65);
      grad.addColorStop(0, `rgba(92, 16, 52, ${(0.24 + breathe * 0.08).toFixed(3)})`);
      grad.addColorStop(0.45, `rgba(28, 7, 19, ${(0.72 + breathe * 0.06).toFixed(3)})`);
      grad.addColorStop(1, "#040204");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // ستاره‌های چشمک‌زن در کل عرض صفحه (از چپ تا راست دسکتاپ)
      for (const s of bgStars) {
        const a = s.op * (0.45 + 0.55 * Math.sin(t * s.sp + s.ph));
        ctx.globalAlpha = a;
        ctx.fillStyle = s.tint;
        ctx.beginPath();
        ctx.arc(s.x * width, s.y * height, s.r, 0, TAU);
        ctx.fill();
      }

      // ذرات طلایی و صورتی شناور در کل صفحه
      for (const d of bgDust) {
        d.y -= d.vy;
        if (d.y < -0.04) {
          d.y = 1.04;
          d.x = Math.random();
        }
        const px = d.x * width + Math.sin(t * 0.8 + d.ph) * 24;
        const py = d.y * height;
        ctx.globalAlpha = d.op * (0.55 + 0.45 * Math.sin(t * 1.4 + d.ph));
        ctx.fillStyle = d.gold ? "#ffcf86" : "#ff82b4";
        ctx.beginPath();
        ctx.arc(px, py, d.r, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (includePetals) {
        for (const p of petals) {
          p.y += p.vy;
          p.x += p.vx + Math.sin(t * 0.9 + p.sway) * 0.26;
          p.rot += p.vrot;
          if (p.y > height + 30) {
            p.y = -20;
            p.x = Math.random() * width;
          }
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.globalAlpha = p.op;
          const g = ctx.createRadialGradient(0, 0, 0, 0, 0, p.size * 1.35);
          g.addColorStop(0, `hsla(${p.hue}, 95%, 74%, 0.95)`);
          g.addColorStop(0.6, `hsla(${p.hue}, 85%, 56%, 0.65)`);
          g.addColorStop(1, `hsla(${p.hue}, 80%, 40%, 0)`);
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size * 0.55, p.size, 0, 0, TAU);
          ctx.fill();
          ctx.restore();
        }
      }
    }

    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = width + "px";
      canvas.style.height = height + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function drawFitted(srcCanvas, alpha) {
      if (alpha <= 0.005) return;
      const aspect = srcCanvas.width / srcCanvas.height;
      let dw = width;
      let dh = width / aspect;
      if (dh > height) {
        dh = height;
        dw = height * aspect;
      }
      const dx = (width - dw) / 2;
      const dy = (height - dh) / 2;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.drawImage(srcCanvas, dx, dy, dw, dh);
      ctx.restore();
    }

    function spawnBurst(x, y, count = 20) {
      for (let i = 0; i < count; i++) {
        const ang = (TAU * i) / count + (Math.random() - 0.5) * 0.4;
        const spd = 1.4 + Math.random() * 2.8;
        sparkles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 0.8,
          life: 1,
          decay: 0.015 + Math.random() * 0.015,
          size: 4 + Math.random() * 5,
          isHeart: Math.random() > 0.45,
        });
      }
    }

    function drawAmbient(t) {
      drawFullCosmicBackdrop(t, true);
    }

    function drawSparkles() {
      for (let i = sparkles.length - 1; i >= 0; i--) {
        const s = sparkles[i];
        s.x += s.vx;
        s.y += s.vy;
        s.vy += 0.04;
        s.life -= s.decay;
        if (s.life <= 0) {
          sparkles.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.globalAlpha = clamp(s.life, 0, 1);
        ctx.fillStyle = s.isHeart ? "#ff6ca8" : "#ffe0ef";
        if (s.isHeart) {
          const sz = s.size * 0.45;
          ctx.beginPath();
          ctx.moveTo(0, sz * 0.3);
          ctx.bezierCurveTo(0, -sz, -sz * 1.3, -sz, 0, sz * 1.2);
          ctx.bezierCurveTo(sz * 1.3, -sz, 0, -sz, 0, sz * 0.3);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.ellipse(0, 0, s.size * 0.35, s.size * 0.7, 0.4, 0, TAU);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    function updateCaptions(t) {
      if (skipBtn && !skipShown && t >= 2.8) {
        skipShown = true;
        skipBtn.classList.add("is-visible");
      }

      // در پرده ۲ (شروع از ثانیه ۹.۵) جمله اول بالا تایپ می‌شود
      if (openingEl && t >= 9.6) {
        const chars = Math.floor(clamp((t - 9.6) / 2.4, 0, 1) * cfg.openingText.length);
        const nextText = cfg.openingText.slice(0, chars);
        if (nextText !== openingTyped) {
          openingTyped = nextText;
          openingEl.textContent = openingTyped;
          openingEl.classList.add("is-visible");
        }
      }

      // در ثانیه ۲۰.۵ جمله پایانی تایپ و دکمه ورود ظاهر می‌شود
      if (closingEl && t >= 19.5) {
        const chars = Math.floor(clamp((t - 19.5) / 1.4, 0, 1) * cfg.closingText.length);
        const nextText = cfg.closingText.slice(0, chars);
        if (nextText !== closingTyped) {
          closingTyped = nextText;
          closingEl.textContent = closingTyped;
          closingEl.classList.add("is-visible");
        }
      }

      if (enterBtn && !enterShown && t >= 20.6) {
        enterShown = true;
        enterBtn.classList.add("is-visible");
      }
    }

    let lastFrameMs = 0;

    function loop(now) {
      requestAnimationFrame(loop);

      // روی گوشی نرخ فریم ۳۰fps بسیار نرم و بدون داغ شدن یا لگ اجرا می‌شود
      const minDelta = isMobile ? 32 : 16;
      if (now - lastFrameMs < minDelta) return;
      lastFrameMs = now;

      const t = (now - startTime) / 1000;

      if (mode === "intro") {
        ctx.fillStyle = "#030304";
        ctx.fillRect(0, 0, width, height);

        // پرده ۱ و ۲ به‌صورت کاملاً جداگانه اجرا می‌شوند تا هرگز هم‌زمان CPU گوشی را درگیر نکنند
        if (t < 8.8) {
          const envAlpha = 1 - sstep(8.1, 8.8, t);
          const envCanvas = envEngine.render(t);
          drawFitted(envCanvas, envAlpha);
        } else {
          const bt = t - 8.8;
          const bqAlpha = sstep(0, 0.85, bt);
          const bqCanvas = bqEngine.render(bt);
          drawFitted(bqCanvas, bqAlpha);
        }

        updateCaptions(t);
      } else {
        drawAmbient(t);
      }

      drawSparkles();
    }

    window.addEventListener("resize", resize);
    resize();
    requestAnimationFrame(loop);

    return {
      setAmbientMode() {
        mode = "ambient";
      },
      burstCenter() {
        spawnBurst(width / 2, height * 0.45, 28);
      },
      burstAt(x, y, count = 12) {
        spawnBurst(x, y, count);
      },
    };
  }

  return { init };
})();

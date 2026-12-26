/**
 * انیمیشن سه‌بعدی دسته گل رز کامل (ASCII / Dot-Matrix)
 * بازسازی دقیق و کامل از ویدیوی مرجع:
 * - ۷ رز پرپشت با گلبرگ‌های لایه‌لایه سه‌بعدی (صورتی مخملی تا لبه نورانی)
 * - برگ‌های سبز زمردی متراکم دور تا دور دسته گل
 * - کاغذ پیچ مخروطی/ساعت‌شنی درخشان با چین‌های عمودی
 * - پاپیون نقره‌ای-صورتی پرنور با دو دنباله آویزان
 * - تگ آویزان «برای تو» متصل به گره پاپیون
 * - تایپ جملات فارسی در بالا و پایین با کادربندی دقیق برای موبایل
 */
window.RoseIntro = (function () {
  const CHARS = ".:*+o#@^";

  const PALETTE = {
    shadow: [108, 12, 58],
    core: [188, 26, 98],
    mid: [242, 74, 146],
    outer: [255, 148, 198],
    rim: [255, 226, 240],
    leafDark: [34, 108, 76],
    leafMid: [62, 168, 118],
    leafLight: [128, 232, 178],
    wrapDark: [148, 134, 152],
    wrapLight: [242, 228, 240],
    ribbonShade: [204, 188, 202],
    ribbonBright: [255, 246, 252],
  };

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function clamp(v, min, max) {
    return Math.min(Math.max(v, min), max);
  }

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  }

  function easeInOutCubic(t) {
    const x = clamp(t, 0, 1);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }

  function rgbMix(c1, c2, t) {
    const k = clamp(t, 0, 1);
    return [
      Math.round(lerp(c1[0], c2[0], k)),
      Math.round(lerp(c1[1], c2[1], k)),
      Math.round(lerp(c1[2], c2[2], k)),
    ];
  }

  function roseColor(layerNorm, light) {
    let base;
    if (layerNorm < 0.32) {
      base = rgbMix(PALETTE.shadow, PALETTE.core, layerNorm / 0.32);
    } else if (layerNorm < 0.7) {
      base = rgbMix(PALETTE.core, PALETTE.mid, (layerNorm - 0.32) / 0.38);
    } else {
      base = rgbMix(PALETTE.mid, PALETTE.outer, (layerNorm - 0.7) / 0.3);
    }
    if (light > 0.62) {
      base = rgbMix(base, PALETTE.rim, (light - 0.62) / 0.38);
    } else if (light < 0.32) {
      base = rgbMix(PALETTE.shadow, base, light / 0.32);
    }
    return base;
  }

  // ساخت یک گل رز پرپشت و لایه‌لایه سه‌بعدی
  function generateRose(count, radius, ox, oy, oz, tiltX, tiltZ, bloomDelay) {
    const pts = [];
    const goldenAngle = 2.399963229728653;

    for (let i = 0; i < count; i++) {
      const u = i / count;
      const theta = i * goldenAngle;
      // موج طبیعی ۵ تا ۷ گلبرگ در هر لایه
      const petals = 5 + Math.floor(u * 2.5);
      const lobe = 0.84 + 0.16 * Math.sin(theta * petals + u * 6.0);
      const r = Math.pow(u, 0.54) * radius * lobe;

      const cup = -Math.cos(u * Math.PI * 0.9) * radius * 0.34;
      const curl = Math.pow(u, 2.0) * Math.sin(theta * petals) * radius * 0.14;

      let x = Math.cos(theta) * r;
      let y = cup + curl - (1 - u) * radius * 0.14;
      let z = Math.sin(theta) * r;

      const cx = Math.cos(tiltX);
      const sx = Math.sin(tiltX);
      const y1 = y * cx - z * sx;
      const z1 = y * sx + z * cx;

      const cz = Math.cos(tiltZ);
      const sz = Math.sin(tiltZ);
      const x2 = x * cz - y1 * sz;
      const y2 = x * sz + y1 * cz;

      const ch = CHARS[Math.min(CHARS.length - 1, Math.floor((0.25 + u * 0.75) * CHARS.length))];
      pts.push({
        lx: x2,
        ly: y2,
        lz: z1,
        ox,
        oy,
        oz,
        u,
        bloomDelay,
        char: ch,
        size: 0.82 + u * 0.34,
      });
    }
    return pts;
  }

  // ساخت کامل بدنه دسته گل: برگ‌های زمردی، کاغذ پیچ ساعت‌شنی درخشان، پاپیون پرنور و دنباله‌ها
  function generateBouquetBody(isMobile) {
    const pts = [];

    // ۱. ۱۸ برگ پرپشت و شعاعی دور تا دور دسته گل
    const frondCount = 18;
    const ptsPerFrond = isMobile ? 16 : 24;
    for (let f = 0; f < frondCount; f++) {
      const baseAngle = (f / frondCount) * Math.PI * 2;
      const spreadX = Math.cos(baseAngle) * 118;
      const spreadY = -68 + Math.sin(baseAngle) * 74;
      const spreadZ = -22 + Math.sin(baseAngle * 2) * 24;

      for (let j = 0; j < ptsPerFrond; j++) {
        const t = j / (ptsPerFrond - 1); // 0 = ساقه، 1 = نوک برگ
        const widthProfile = Math.sin(t * Math.PI) * 18;
        const side = (j % 2 === 0 ? 1 : -1) * (0.35 + (j % 3) * 0.32);
        const perpX = -Math.sin(baseAngle) * widthProfile * side;
        const perpY = Math.cos(baseAngle) * widthProfile * side * 0.6;

        pts.push({
          type: "leaf",
          x: lerp(spreadX * 0.35, spreadX * 1.12, t) + perpX,
          y: lerp(-25, spreadY, t) + perpY,
          z: spreadZ - t * 14,
          char: t > 0.7 ? "*" : t > 0.35 ? "+" : ":",
          shade: 0.35 + t * 0.65,
          size: 0.84 + t * 0.2,
        });
      }
    }

    // ۲. کاغذ پیچ ساعت‌شنی دسته گل (بالا باز، کمر باریک، پایین دوباره کمی باز)
    // از y = -12 تا y = +172 با چین‌های عمودی روشن
    const rows = isMobile ? 28 : 38;
    const cols = isMobile ? 24 : 32;
    const waistY = 88;
    for (let r = 0; r < rows; r++) {
      const v = r / (rows - 1); // 0 = لبه بالایی کاغذ، 1 = لبه پایینی کاغذ
      const y = lerp(-10, 174, v);
      // پروفیل ساعت‌شنی واقعی دسته گل
      let radius;
      if (y <= waistY) {
        const k = (y - -10) / (waistY - -10);
        radius = lerp(112, 22, Math.pow(k, 0.78));
      } else {
        const k = (y - waistY) / (174 - waistY);
        radius = lerp(22, 54, Math.pow(k, 0.85));
      }

      for (let c = 0; c < cols; c++) {
        const angle = (c / cols) * Math.PI * 2;
        // چین‌های عمودی کاغذ برای حجم سه‌بعدی
        const pleat = 1 + 0.08 * Math.sin(angle * 7);
        const x = Math.cos(angle) * radius * pleat;
        const z = Math.sin(angle) * radius * 0.52;

        // فقط نیمه جلویی و لبه‌ها پررنگ‌تر دیده بشن تا تمیز و درخشان باشد
        const frontFactor = clamp((z / (radius * 0.52 + 1) + 1) * 0.5, 0, 1);
        if (frontFactor < 0.22 && (r + c) % 2 === 0) continue;

        const isRib = c % 3 === 0 || r === 0 || r === rows - 1;
        pts.push({
          type: "wrap",
          x,
          y,
          z,
          char: isRib ? "+" : ":",
          shade: clamp(0.35 + frontFactor * 0.55 + (isRib ? 0.22 : 0), 0, 1),
          size: isRib ? 0.86 : 0.74,
        });
      }
    }

    // ۳. نوار دور کمر دسته گل (محل گره پاپیون)
    for (let i = 0; i < 42; i++) {
      const a = (i / 42) * Math.PI;
      const x = Math.cos(a) * 26;
      const z = Math.sin(a) * 18 + 14;
      for (let dy of [-4, 0, 4]) {
        pts.push({
          type: "ribbon",
          x,
          y: waistY + dy,
          z,
          char: "#",
          shade: 0.9,
          size: 0.92,
        });
      }
    }

    // ۴. دو حلقه بزرگ و پرنور پاپیون (شکل ∞ با ضخامت واقعی)
    const bowSteps = isMobile ? 150 : 220;
    for (let i = 0; i < bowSteps; i++) {
      const t = (i / bowSteps) * Math.PI * 2;
      const denom = 1 + Math.sin(t) * Math.sin(t);
      const bx = (Math.cos(t) / denom) * 74;
      const by = waistY + ((Math.sin(t) * Math.cos(t)) / denom) * 44;

      // ضخامت روبان در چند ردیف
      for (let layer = -1; layer <= 1; layer++) {
        pts.push({
          type: "ribbon",
          x: bx,
          y: by + layer * 4.5,
          z: 34 + Math.abs(bx) * 0.12,
          char: layer === 0 ? "*" : "+",
          shade: layer === 0 ? 1.0 : 0.75,
          size: layer === 0 ? 0.96 : 0.82,
        });
      }
    }

    // ۵. دو دنباله بلند و مواج پاپیون رو به پایین
    const tailSteps = isMobile ? 48 : 68;
    for (let side of [-1, 1]) {
      for (let i = 0; i < tailSteps; i++) {
        const t = i / (tailSteps - 1);
        const cx = side * (8 + t * 32 + Math.sin(t * 4.2) * 5);
        const cy = waistY + 6 + t * 88;
        for (let w of [-3.5, 0, 3.5]) {
          pts.push({
            type: "ribbon",
            x: cx + w,
            y: cy,
            z: 32 - t * 6,
            char: w === 0 ? "#" : "+",
            shade: w === 0 ? 0.98 : 0.72,
            size: 0.88,
          });
        }
      }
    }

    return pts;
  }

  function createPetal(w, h, randomY) {
    return {
      x: Math.random() * w,
      y: randomY ? Math.random() * h : -20 - Math.random() * 40,
      vx: (Math.random() - 0.5) * 0.4,
      vy: 0.32 + Math.random() * 0.58,
      size: 5 + Math.random() * 7.5,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.022,
      swayPhase: Math.random() * Math.PI * 2,
      opacity: 0.25 + Math.random() * 0.48,
      hue: 332 + Math.random() * 20,
    };
  }

  function init() {
    const canvas = document.getElementById("rose-canvas");
    if (!canvas) return null;
    const ctx = canvas.getContext("2d", { alpha: true });

    const openingEl = document.getElementById("intro-opening");
    const closingEl = document.getElementById("intro-closing");
    const enterBtn = document.getElementById("intro-enter-btn");
    const skipBtn = document.getElementById("intro-skip-btn");

    const cfg = (window.DATE_CONFIG && window.DATE_CONFIG.INTRO) || {
      tagText: "برای تو",
      openingText: "گل‌های واقعی پژمرده می‌شن، ولی اینا نه...",
      closingText: "تقدیم به تو ♥",
      enterButtonText: "باز کردن دعوت‌نامه 💌",
    };

    if (enterBtn) {
      const label = enterBtn.querySelector(".btn-label");
      if (label) label.textContent = cfg.enterButtonText;
    }

    const prefersReduced =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let isMobile = width < 640;

    let mode = "intro";
    let startTime = performance.now();
    let petals = [];
    let sparkles = [];
    let roses = [];
    let bouquetBody = [];
    let openingTyped = "";
    let closingTyped = "";
    let enterShown = false;
    let skipShown = false;

    function buildScene() {
      isMobile = width < 640;
      const mainPts = isMobile ? 460 : 660;
      const sidePts = isMobile ? 260 : 380;

      // چیدمان ۷ رز پرپشت و متقارن بالای کاغذ پیچ دسته گل
      const specs = [
        // رز مرکزی (در ابتدای انیمیشن تک و نزدیک نمایش داده می‌شود)
        [mainPts, 54, 0, -68, 28, 0.52, 0.0, 0.0],
        // ۶ رز پیرامونی که یکی‌یکی شکوفا می‌شوند و دسته گل را پر می‌کنند
        [sidePts, 42, -62, -78, 12, 0.48, -0.32, 3.6],
        [sidePts, 42, 62, -76, 14, 0.48, 0.32, 4.1],
        [sidePts, 40, -38, -118, -8, 0.42, -0.18, 4.6],
        [sidePts, 40, 40, -116, -6, 0.42, 0.18, 5.1],
        [sidePts, 38, -56, -28, 26, 0.62, -0.36, 5.6],
        [sidePts, 38, 56, -26, 28, 0.62, 0.36, 6.1],
      ];

      roses = [];
      for (const s of specs) {
        roses.push(...generateRose(...s));
      }
      bouquetBody = generateBouquetBody(isMobile);
    }

    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = width + "px";
      canvas.style.height = height + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const targetPetals = isMobile ? 20 : 30;
      if (petals.length === 0) {
        for (let i = 0; i < targetPetals; i++) {
          petals.push(createPetal(width, height, true));
        }
      }
      buildScene();
    }

    function spawnBurst(x, y, count = 18) {
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
        const spd = 1.4 + Math.random() * 2.8;
        sparkles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 0.9,
          life: 1,
          decay: 0.015 + Math.random() * 0.015,
          size: 4 + Math.random() * 5.5,
          isHeart: Math.random() > 0.45,
        });
      }
    }

    function drawAmbientPetals(timeSec) {
      for (const p of petals) {
        p.y += p.vy;
        p.x += p.vx + Math.sin(timeSec * 0.9 + p.swayPhase) * 0.22;
        p.rot += p.vrot;
        if (p.y > height + 30) {
          Object.assign(p, createPetal(width, height, false));
        }
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot + Math.sin(timeSec * 1.3 + p.swayPhase) * 0.3);
        ctx.globalAlpha = p.opacity;
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, p.size * 1.3);
        g.addColorStop(0, `hsla(${p.hue}, 95%, 74%, 0.95)`);
        g.addColorStop(0.6, `hsla(${p.hue}, 85%, 56%, 0.7)`);
        g.addColorStop(1, `hsla(${p.hue}, 80%, 40%, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size * 0.55, p.size, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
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
          ctx.ellipse(0, 0, s.size * 0.35, s.size * 0.7, 0.4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    function drawHangingTag(cx, cy, scale, alpha, timeSec) {
      if (alpha <= 0.02) return;
      ctx.save();
      ctx.globalAlpha = alpha;

      const anchorX = cx + 10 * scale;
      const anchorY = cy + 92 * scale;
      const swing = Math.sin(timeSec * 1.8) * 0.045;
      const tagX = anchorX + 38 * scale;
      const tagY = anchorY + 26 * scale;

      ctx.strokeStyle = "rgba(250, 232, 242, 0.78)";
      ctx.lineWidth = Math.max(1.1, 1.35 * scale);
      ctx.beginPath();
      ctx.moveTo(anchorX, anchorY);
      ctx.lineTo(tagX, tagY);
      ctx.stroke();

      ctx.translate(tagX, tagY);
      ctx.rotate(0.28 + swing);

      const tw = 74 * scale;
      const th = 28 * scale;
      ctx.fillStyle = "rgba(18, 8, 15, 0.92)";
      ctx.strokeStyle = "rgba(255, 200, 224, 0.82)";
      ctx.lineWidth = Math.max(1.1, 1.25 * scale);

      ctx.beginPath();
      ctx.roundRect(0, -th / 2, tw, th, 5 * scale);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(8 * scale, 0, 2.3 * scale, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255, 210, 230, 0.9)";
      ctx.fill();

      ctx.fillStyle = "#fff0f6";
      ctx.font = `700 ${Math.max(11, Math.round(13 * scale))}px "Vazirmatn", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.direction = "rtl";
      ctx.fillText(cfg.tagText, tw * 0.56, 0.5 * scale);

      ctx.restore();
    }

    function updateTypewriters(t) {
      if (openingEl && t >= 2.0) {
        const chars = Math.floor(
          clamp((t - 2.0) / 2.0, 0, 1) * cfg.openingText.length
        );
        const nextText = cfg.openingText.slice(0, chars);
        if (nextText !== openingTyped) {
          openingTyped = nextText;
          openingEl.textContent = openingTyped;
          openingEl.classList.add("is-visible");
        }
      }

      if (skipBtn && !skipShown && t >= 2.2) {
        skipShown = true;
        skipBtn.classList.add("is-visible");
      }

      if (closingEl && t >= 6.8) {
        const chars = Math.floor(
          clamp((t - 6.8) / 1.2, 0, 1) * cfg.closingText.length
        );
        const nextText = cfg.closingText.slice(0, chars);
        if (nextText !== closingTyped) {
          closingTyped = nextText;
          closingEl.textContent = closingTyped;
          closingEl.classList.add("is-visible");
        }
      }

      if (enterBtn && !enterShown && t >= 7.6) {
        enterShown = true;
        enterBtn.classList.add("is-visible");
      }
    }

    function renderBouquet(t) {
      // محاسبه دقیق مقیاس طوری که کل دسته گل (از نوک رز بالا تا انتهای روبان پایین = ۳۴۵ واحد)
      // کاملاً داخل کادر وسط گوشی جا بشود و هرگز بریده نشود!
      const availH = height * 0.62;
      const availW = width * 0.86;
      const fitScale = clamp(Math.min(availH / 345, availW / 270), 0.72, 1.35);

      const zoomOut = easeInOutCubic((t - 1.6) / 2.0);
      const camZoom = lerp(1.75, 1.0, zoomOut);
      const scale = fitScale * camZoom;

      const centerX = width / 2;
      // در نمای بسته روی تک‌رز متمرکز است، در نمای باز دقیقاً وسط صفحه قرار می‌گیرد
      const centerY = lerp(height * 0.58, height * 0.45, zoomOut);

      // هاله صورتی مخملی پشت دسته گل
      const auraR = 175 * scale;
      const aura = ctx.createRadialGradient(
        centerX,
        centerY - 45 * scale,
        10,
        centerX,
        centerY - 45 * scale,
        auraR
      );
      aura.addColorStop(0, "rgba(255, 68, 138, 0.28)");
      aura.addColorStop(0.55, "rgba(155, 22, 82, 0.12)");
      aura.addColorStop(1, "rgba(5, 2, 4, 0)");
      ctx.fillStyle = aura;
      ctx.fillRect(0, 0, width, height);

      const rotY = Math.sin(t * 0.5) * 0.22 + (1 - zoomOut) * t * 0.3;
      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);

      const bodyAlpha = easeOutCubic((t - 1.7) / 1.6);
      const list = [];

      // ۱. بدنه کامل دسته گل (برگ‌ها، کاغذ پیچ ساعت‌شنی، پاپیون)
      if (bodyAlpha > 0.01) {
        for (let i = 0; i < bouquetBody.length; i++) {
          const p = bouquetBody[i];
          const rx = p.x * cosY + p.z * sinY;
          const rz = -p.x * sinY + p.z * cosY;
          const persp = 560 / (560 - rz);
          const sx = centerX + rx * scale * persp;
          const sy = centerY + p.y * scale * persp;

          let col;
          let a = bodyAlpha;
          let zBias = 0;

          if (p.type === "leaf") {
            col =
              p.shade > 0.65
                ? rgbMix(PALETTE.leafMid, PALETTE.leafLight, (p.shade - 0.65) / 0.35)
                : rgbMix(PALETTE.leafDark, PALETTE.leafMid, p.shade / 0.65);
            a *= 0.92;
            zBias = -10;
          } else if (p.type === "wrap") {
            col = rgbMix(PALETTE.wrapDark, PALETTE.wrapLight, p.shade);
            a *= 0.84;
            zBias = 5;
          } else {
            col = rgbMix(PALETTE.ribbonShade, PALETTE.ribbonBright, p.shade);
            a *= 0.98;
            zBias = 45;
          }

          list.push({
            x: sx,
            y: sy,
            z: rz + zBias,
            char: p.char,
            r: col[0],
            g: col[1],
            b: col[2],
            a,
            sz: p.size * scale * persp,
          });
        }
      }

      // ۲. هفت رز پرپشت سه‌بعدی
      for (let i = 0; i < roses.length; i++) {
        const p = roses[i];
        const localT = t - p.bloomDelay;
        if (localT <= 0) continue;

        const bloom = easeOutCubic(localT / 1.25);
        const bx = p.ox + p.lx * bloom;
        const by = p.oy + p.ly * (0.45 + 0.55 * bloom);
        const bz = p.oz + p.lz * bloom;

        const rx = bx * cosY + bz * sinY;
        const rz = -bx * sinY + bz * cosY;
        const persp = 560 / (560 - rz);
        const sx = centerX + rx * scale * persp;
        const sy = centerY + by * scale * persp;

        const light = clamp(0.46 + (rz / 120) * 0.38 + p.u * 0.24, 0, 1);
        const col = roseColor(p.u, light);

        list.push({
          x: sx,
          y: sy,
          z: rz + 55,
          char: p.char,
          r: col[0],
          g: col[1],
          b: col[2],
          a: clamp(bloom * (0.72 + light * 0.28), 0, 1),
          sz: p.size * scale * persp,
        });
      }

      list.sort((a, b) => a.z - b.z);

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const basePx = isMobile ? 9.5 : 11;

      for (let i = 0; i < list.length; i++) {
        const it = list[i];
        const px = Math.max(6, Math.round(basePx * it.sz));
        ctx.font = `700 ${px}px "JetBrains Mono", monospace`;
        ctx.fillStyle = `rgba(${it.r}, ${it.g}, ${it.b}, ${it.a.toFixed(2)})`;
        ctx.fillText(it.char, it.x, it.y);
      }

      drawHangingTag(centerX, centerY, scale, easeOutCubic((t - 2.3) / 1.1), t);
    }

    function frame(now) {
      const elapsed = prefersReduced ? 10 : (now - startTime) / 1000;
      ctx.clearRect(0, 0, width, height);

      drawAmbientPetals(elapsed);
      if (mode === "intro") {
        renderBouquet(elapsed);
        updateTypewriters(elapsed);
      }
      drawSparkles();
      requestAnimationFrame(frame);
    }

    canvas.addEventListener("pointerdown", (e) => {
      if (mode === "intro") {
        spawnBurst(e.clientX, e.clientY, 14);
      }
    });

    window.addEventListener("resize", resize);
    resize();
    requestAnimationFrame(frame);

    return {
      setAmbientMode() {
        mode = "ambient";
      },
      burstCenter() {
        spawnBurst(width / 2, height * 0.45, 28);
      },
    };
  }

  return { init };
})();

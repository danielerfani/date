/**
 * انیمیشن سه‌بعدی دسته گل رز نئونی / ASCII
 * الهام‌گرفته از ویدیوی ارسالی:
 * فاز ۱: شکوفا شدن و چرخش یک شاخه رز سه‌بعدی با کاراکترهای درخشان صورتی-مخملی
 * فاز ۲: زوم‌بک دوربین + شکل‌گیری برگ‌ها، کاغذ پیچ، پاپیون نقره‌ای و تگ «برای تو» + تایپ جمله اول
 * فاز ۳: شکوفا شدن ۶ رز دیگر و تکمیل دسته گل ۷ شاخه‌ای
 * فاز ۴: تایپ جمله پایانی و نمایش دکمه ورود به دعوت‌نامه
 * پس از ورود، بوم به پس‌زمینه آرام گلبرگ‌های درخشان معلق تبدیل می‌شود.
 */
window.RoseIntro = (function () {
  const CHARS = ".:*+o#@^~";

  // پالت رنگی دقیقاً منطبق با ویدیوی مرجع (تم صورتی مخملی درخشان)
  const PALETTE = {
    shadow: [98, 12, 54],
    core: [175, 22, 92],
    mid: [232, 62, 134],
    outer: [255, 130, 182],
    rim: [255, 212, 232],
    leafDark: [28, 74, 56],
    leafLight: [82, 162, 128],
    wrapDark: [120, 105, 118],
    wrapLight: [215, 198, 212],
    ribbon: [248, 236, 244],
    ribbonShade: [172, 152, 168],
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
    if (layerNorm < 0.35) {
      base = rgbMix(PALETTE.shadow, PALETTE.core, layerNorm / 0.35);
    } else if (layerNorm < 0.72) {
      base = rgbMix(PALETTE.core, PALETTE.mid, (layerNorm - 0.35) / 0.37);
    } else {
      base = rgbMix(PALETTE.mid, PALETTE.outer, (layerNorm - 0.72) / 0.28);
    }
    if (light > 0.65) {
      base = rgbMix(base, PALETTE.rim, (light - 0.65) / 0.35);
    } else if (light < 0.35) {
      base = rgbMix(PALETTE.shadow, base, light / 0.35);
    }
    return base;
  }

  // ساخت هندسه نقطه‌ای یک گل رز سه‌بعدی (بهینه برای ۶۰ فریم روی موبایل)
  function generateRosePoints(count, scale, cx, cy, cz, tiltX, tiltZ, bloomDelay) {
    const pts = [];
    const goldenAngle = 2.399963229728653; // زاویه طلایی برای چیدمان طبیعی گلبرگ‌ها

    for (let i = 0; i < count; i++) {
      const u = i / count; // 0 = مرکز، 1 = لبه بیرونی
      const theta = i * goldenAngle;
      // موج گلبرگ‌ها
      const petalWave = Math.sin(theta * 5 + u * 4.5) * 0.18 + 0.82;
      const r = Math.pow(u, 0.58) * scale * petalWave;

      // انحنای کاسه‌ای گلبرگ‌ها: مرکز فرو رفته و لبه‌ها کمی به بیرون برمی‌گردند
      const cup = -Math.cos(u * Math.PI * 0.85) * scale * 0.38;
      const curl = Math.pow(u, 2.2) * Math.sin(theta * 5) * scale * 0.14;

      let x = Math.cos(theta) * r;
      let y = cup + curl - (1 - u) * scale * 0.15;
      let z = Math.sin(theta) * r;

      // چرخش شیب گل در دسته گل
      const cosX = Math.cos(tiltX);
      const sinX = Math.sin(tiltX);
      const y1 = y * cosX - z * sinX;
      const z1 = y * sinX + z * cosX;

      const cosZ = Math.cos(tiltZ);
      const sinZ = Math.sin(tiltZ);
      const x2 = x * cosZ - y1 * sinZ;
      const y2 = x * sinZ + y1 * cosZ;

      const charIdx = Math.min(
        CHARS.length - 1,
        Math.floor((0.25 + u * 0.75) * CHARS.length)
      );

      pts.push({
        type: "rose",
        lx: x2,
        ly: y2,
        lz: z1,
        ox: cx,
        oy: cy,
        oz: cz,
        u,
        bloomDelay,
        char: CHARS[charIdx],
        size: 0.78 + u * 0.36,
      });
    }
    return pts;
  }

  // ساخت برگ‌ها، کاغذ پیچ و پاپیون دسته گل
  function generateBouquetStructure(isMobile) {
    const pts = [];

    // ۱. برگ‌های اطراف دسته گل
    const leafCount = isMobile ? 220 : 340;
    for (let i = 0; i < leafCount; i++) {
      const angle = (i / leafCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
      const band = 0.72 + Math.random() * 0.45;
      const rx = Math.cos(angle) * 112 * band;
      const rz = Math.sin(angle) * 65 * band - 15;
      const ry = -32 + Math.sin(angle * 3) * 18 + (Math.random() - 0.5) * 32;

      pts.push({
        type: "leaf",
        x: rx,
        y: ry,
        z: rz,
        char: CHARS[Math.floor(Math.random() * 5) + 1],
        shade: 0.35 + Math.random() * 0.65,
        size: 0.72 + Math.random() * 0.28,
      });
    }

    // ۲. کاغذ پیچ مخروطی دسته گل (تور و کاغذ درخشان)
    const wrapCount = isMobile ? 280 : 420;
    for (let i = 0; i < wrapCount; i++) {
      const t = Math.random(); // 0 = بالا، 1 = پایین مخروط
      const y = lerp(12, 165, t);
      const radius = lerp(108, 22, Math.pow(t, 0.82));
      const angle = Math.random() * Math.PI * 2;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius * 0.55;

      pts.push({
        type: "wrap",
        x,
        y,
        z,
        char: t > 0.65 ? ":" : ".",
        shade: 0.3 + (1 - Math.abs(Math.cos(angle))) * 0.5 + (1 - t) * 0.2,
        size: 0.72,
      });
    }

    // ۳. پاپیون (Ribbon Bow) در کمر دسته گل
    const bowY = 104;
    const bowPts = isMobile ? 160 : 240;
    for (let i = 0; i < bowPts; i++) {
      const t = (i / bowPts) * Math.PI * 2;
      // منحنی لیمنیسکات (شکل ∞ برای دو حلقه پاپیون)
      const denom = 1 + Math.sin(t) * Math.sin(t);
      const bx = (Math.cos(t) / denom) * 62;
      const by = bowY + ((Math.sin(t) * Math.cos(t)) / denom) * 38;
      const thickness = (Math.random() - 0.5) * 9;

      pts.push({
        type: "ribbon",
        x: bx,
        y: by + thickness,
        z: 36 + Math.abs(bx) * 0.08,
        char: i % 3 === 0 ? "*" : "+",
        shade: 0.6 + (1 - Math.abs(thickness) / 6) * 0.4,
        size: 0.85,
      });
    }

    // دنباله‌های آویزان پاپیون
    const tailPts = isMobile ? 70 : 110;
    for (let side of [-1, 1]) {
      for (let i = 0; i < tailPts; i++) {
        const t = i / tailPts;
        const x = side * (6 + t * 24 + Math.sin(t * 4) * 3);
        const y = bowY + 8 + t * 68;
        const spread = (Math.random() - 0.5) * 7;
        pts.push({
          type: "ribbon",
          x: x + spread,
          y,
          z: 34 - t * 6,
          char: i % 2 === 0 ? "+" : ".",
          shade: 0.55 + (1 - t) * 0.35,
          size: 0.78,
        });
      }
    }

    return pts;
  }

  function createPetal(w, h, randomY) {
    return {
      x: Math.random() * w,
      y: randomY ? Math.random() * h : -20 - Math.random() * 40,
      vx: (Math.random() - 0.5) * 0.45,
      vy: 0.35 + Math.random() * 0.65,
      size: 5 + Math.random() * 8,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.025,
      swayPhase: Math.random() * Math.PI * 2,
      opacity: 0.28 + Math.random() * 0.52,
      hue: 332 + Math.random() * 22,
    };
  }

  function init(options) {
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
      enterButtonText: "یه چیزی می‌خوام ازت بپرسم...",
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

    let mode = "intro"; // "intro" | "ambient"
    let startTime = performance.now();
    let petals = [];
    let sparkles = [];
    let roses = [];
    let bouquetParts = [];
    let openingTyped = "";
    let closingTyped = "";
    let enterShown = false;
    let skipShown = false;

    function buildScene() {
      isMobile = width < 640;
      const mainCount = isMobile ? 420 : 620;
      const sideCount = isMobile ? 230 : 340;

      // گل مرکزی (در ابتدای ویدیو تک و بزرگ نمایش داده می‌شود)
      const roseSpecs = [
        // [count, scale, ox, oy, oz, tiltX, tiltZ, bloomDelaySec]
        [mainCount, 68, 0, -48, 22, 0.62, 0.0, 0.0],
        // ۶ رز دیگر که در فاز ۳ یکی‌یکی شکوفا می‌شوند و دسته گل را کامل می‌کنند
        [sideCount, 46, -68, -68, 6, 0.56, -0.34, 4.4],
        [sideCount, 46, 68, -66, 8, 0.56, 0.34, 4.9],
        [sideCount, 44, -44, -108, -12, 0.48, -0.18, 5.4],
        [sideCount, 44, 46, -106, -10, 0.48, 0.2, 5.9],
        [sideCount, 42, -74, -22, 18, 0.72, -0.42, 6.4],
        [sideCount, 42, 74, -20, 20, 0.72, 0.42, 6.9],
      ];

      roses = [];
      for (const spec of roseSpecs) {
        roses.push(...generateRosePoints(...spec));
      }
      bouquetParts = generateBouquetStructure(isMobile);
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

      const targetPetals = isMobile ? 22 : 34;
      if (petals.length === 0) {
        for (let i = 0; i < targetPetals; i++) {
          petals.push(createPetal(width, height, true));
        }
      }
      buildScene();
    }

    function spawnBurst(x, y, count = 16) {
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
        const spd = 1.2 + Math.random() * 2.8;
        sparkles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 0.8,
          life: 1,
          decay: 0.014 + Math.random() * 0.015,
          size: 4 + Math.random() * 6,
          isHeart: Math.random() > 0.45,
        });
      }
    }

    function drawGlowingPetal(p, timeSec) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot + Math.sin(timeSec * 1.4 + p.swayPhase) * 0.35);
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
        ctx.fillStyle = s.isHeart ? "#ff6ca8" : "#ffd6e7";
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

    function drawAmbientPetals(timeSec) {
      for (const p of petals) {
        p.y += p.vy;
        p.x += p.vx + Math.sin(timeSec * 0.9 + p.swayPhase) * 0.25;
        p.rot += p.vrot;
        if (p.y > height + 30) {
          Object.assign(p, createPetal(width, height, false));
        }
        drawGlowingPetal(p, timeSec);
      }
    }

    function drawHangingTag(cx, cy, scale, alpha, timeSec) {
      if (alpha <= 0.02) return;
      ctx.save();
      ctx.globalAlpha = alpha;

      // نخ اتصال از پاپیون به تگ
      const anchorX = cx + 10 * scale;
      const anchorY = cy + 108 * scale;
      const swing = Math.sin(timeSec * 1.8) * 0.04;
      const tagX = anchorX + 36 * scale;
      const tagY = anchorY + 22 * scale;

      ctx.strokeStyle = "rgba(235, 215, 228, 0.65)";
      ctx.lineWidth = Math.max(1, 1.2 * scale);
      ctx.beginPath();
      ctx.moveTo(anchorX, anchorY);
      ctx.lineTo(tagX, tagY);
      ctx.stroke();

      ctx.translate(tagX, tagY);
      ctx.rotate(0.32 + swing);

      const tw = 66 * scale;
      const th = 26 * scale;
      ctx.fillStyle = "rgba(18, 9, 15, 0.88)";
      ctx.strokeStyle = "rgba(240, 210, 225, 0.72)";
      ctx.lineWidth = Math.max(1, 1.15 * scale);

      ctx.beginPath();
      ctx.roundRect(0, -th / 2, tw, th, 4 * scale);
      ctx.fill();
      ctx.stroke();

      // سوراخ کوچک تگ
      ctx.beginPath();
      ctx.arc(7 * scale, 0, 2.2 * scale, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(240, 210, 225, 0.85)";
      ctx.fill();

      // متن فارسی روی تگ: «برای تو»
      ctx.fillStyle = "#fce7f0";
      ctx.font = `600 ${Math.max(10, Math.round(12 * scale))}px "Vazirmatn", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.direction = "rtl";
      ctx.fillText(cfg.tagText, tw * 0.56, 0.5 * scale);

      ctx.restore();
    }

    function updateTypewriters(t) {
      // تایپ جمله اول از ثانیه ۲.۴ تا ۴.۸
      if (openingEl && t >= 2.2) {
        const charsToShow = Math.floor(
          clamp((t - 2.2) / 2.2, 0, 1) * cfg.openingText.length
        );
        const nextText = cfg.openingText.slice(0, charsToShow);
        if (nextText !== openingTyped) {
          openingTyped = nextText;
          openingEl.textContent = openingTyped;
          openingEl.classList.add("is-visible");
        }
      }

      // نمایش دکمه رد کردن نرم بعد از ۲.۵ ثانیه
      if (skipBtn && !skipShown && t >= 2.5) {
        skipShown = true;
        skipBtn.classList.add("is-visible");
      }

      // تایپ جمله پایانی از ثانیه ۷.۶ تا ۹.۰
      if (closingEl && t >= 7.6) {
        const charsToShow = Math.floor(
          clamp((t - 7.6) / 1.3, 0, 1) * cfg.closingText.length
        );
        const nextText = cfg.closingText.slice(0, charsToShow);
        if (nextText !== closingTyped) {
          closingTyped = nextText;
          closingEl.textContent = closingTyped;
          closingEl.classList.add("is-visible");
        }
      }

      // نمایش دکمه ورود به دعوت‌نامه از ثانیه ۸.۸
      if (enterBtn && !enterShown && t >= 8.7) {
        enterShown = true;
        enterBtn.classList.add("is-visible");
      }
    }

    function renderBouquet(t) {
      // مقیاس پاسخگو برای گوشی و دسکتاپ
      const baseUnit = Math.min(width / 340, height / 620);
      const fitScale = clamp(baseUnit, 0.72, 1.38);

      // زوم دوربین: ابتدا نمای نزدیک روی تک‌رز (ثانیه ۰ تا ۲)، سپس زوم‌بک به کل دسته گل (ثانیه ۲ تا ۴.۲)
      const zoomOutProgress = easeInOutCubic((t - 1.8) / 2.2);
      const camZoom = lerp(1.92, 1.0, zoomOutProgress);
      const finalScale = fitScale * camZoom;

      const centerX = width / 2;
      const centerY = lerp(height * 0.56, height * 0.49, zoomOutProgress);

      // هاله صورتی مخملی پشت دسته گل
      const auraRadius = 175 * finalScale;
      const aura = ctx.createRadialGradient(
        centerX,
        centerY - 40 * finalScale,
        10,
        centerX,
        centerY - 40 * finalScale,
        auraRadius
      );
      aura.addColorStop(0, "rgba(255, 68, 138, 0.24)");
      aura.addColorStop(0.55, "rgba(155, 22, 82, 0.10)");
      aura.addColorStop(1, "rgba(5, 2, 4, 0)");
      ctx.fillStyle = aura;
      ctx.fillRect(0, 0, width, height);

      // زاویه چرخش آرام و زنده دسته گل
      const rotY = Math.sin(t * 0.55) * 0.26 + (1 - zoomOutProgress) * t * 0.35;
      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);

      const wrapAlpha = easeOutCubic((t - 2.0) / 1.8);
      const renderList = [];

      // ۱. اضافه کردن نقاط برگ، کاغذ و پاپیون (در فاز ۲ به بعد)
      if (wrapAlpha > 0.01) {
        for (let i = 0; i < bouquetParts.length; i++) {
          const p = bouquetParts[i];
          const rx = p.x * cosY + p.z * sinY;
          const rz = -p.x * sinY + p.z * cosY;
          const persp = 520 / (520 - rz);
          const sx = centerX + rx * finalScale * persp;
          const sy = centerY + p.y * finalScale * persp;

          let color;
          let alpha = wrapAlpha;
          if (p.type === "leaf") {
            color = rgbMix(PALETTE.leafDark, PALETTE.leafLight, p.shade);
            alpha *= 0.86;
          } else if (p.type === "wrap") {
            color = rgbMix(PALETTE.wrapDark, PALETTE.wrapLight, p.shade);
            alpha *= 0.52;
          } else {
            color = rgbMix(PALETTE.ribbonShade, PALETTE.ribbon, p.shade);
            alpha *= 0.92;
          }

          renderList.push({
            x: sx,
            y: sy,
            z: rz,
            char: p.char,
            r: color[0],
            g: color[1],
            b: color[2],
            a: alpha,
            sz: p.size * finalScale * persp,
          });
        }
      }

      // ۲. اضافه کردن نقاط رزها با انیمیشن شکوفایی
      for (let i = 0; i < roses.length; i++) {
        const p = roses[i];
        const localT = t - p.bloomDelay;
        if (localT <= 0) continue;

        const bloom = easeOutCubic(localT / 1.35);
        // شکوفا شدن از غنچه بسته به گل باز
        const bx = p.ox + p.lx * bloom;
        const by = p.oy + p.ly * (0.45 + 0.55 * bloom);
        const bz = p.oz + p.lz * bloom;

        const rx = bx * cosY + bz * sinY;
        const rz = -bx * sinY + bz * cosY;
        const persp = 520 / (520 - rz);
        const sx = centerX + rx * finalScale * persp;
        const sy = centerY + by * finalScale * persp;

        const light = clamp(0.45 + (rz / 130) * 0.4 + p.u * 0.25, 0, 1);
        const col = roseColor(p.u, light);

        renderList.push({
          x: sx,
          y: sy,
          z: rz + 40, // رزها روی برگ‌ها قرار می‌گیرند
          char: p.char,
          r: col[0],
          g: col[1],
          b: col[2],
          a: clamp(bloom * (0.65 + light * 0.35), 0, 1),
          sz: p.size * finalScale * persp,
        });
      }

      // مرتب‌سازی عمقی (Painter's algorithm)
      renderList.sort((a, b) => a.z - b.z);

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const baseFontPx = isMobile ? 9.5 : 11;

      for (let i = 0; i < renderList.length; i++) {
        const item = renderList[i];
        const px = Math.max(6, Math.round(baseFontPx * item.sz));
        ctx.font = `700 ${px}px "JetBrains Mono", monospace`;
        ctx.fillStyle = `rgba(${item.r}, ${item.g}, ${item.b}, ${item.a.toFixed(2)})`;
        ctx.fillText(item.char, item.x, item.y);
      }

      // تگ آویزان «برای تو»
      drawHangingTag(centerX, centerY, finalScale, easeOutCubic((t - 2.6) / 1.2), t);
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

    // لمس/کلیک روی بوم در انیمیشن اول گلبرگ درخشان می‌پاشد
    canvas.addEventListener("pointerdown", (e) => {
      if (mode === "intro") {
        spawnBurst(e.clientX, e.clientY, 12);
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
        spawnBurst(width / 2, height * 0.45, 26);
      },
      burstAt(x, y) {
        spawnBurst(x, y, 16);
      },
    };
  }

  return { init };
})();

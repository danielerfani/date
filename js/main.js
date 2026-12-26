(function () {
  const J = window.Jalali;
  const CONFIG = window.DATE_CONFIG || {};

  // ==================== وضعیت اپلیکیشن ====================
  const state = {
    selectedDate: null, // { jy, jm, jd, fullText, gregorianIso }
    time: "",
    vibe: "",
    food: "",
    note: "",
    noAttempts: 0,
    soundEnabled: true,
    notified: false,
  };

  // ==================== المان‌ها ====================
  const introLayer = document.getElementById("step-intro");
  const introEnterBtn = document.getElementById("intro-enter-btn");
  const introSkipBtn = document.getElementById("intro-skip-btn");
  const mainApp = document.getElementById("main-app");
  const stepperDots = document.querySelectorAll(".stepper__dot");
  const stepAsk = document.getElementById("step-ask");
  const askSubtitle = document.getElementById("ask-subtitle");
  const btnYes = document.getElementById("btn-yes");
  const btnNo = document.getElementById("btn-no");
  const noAnchor = document.getElementById("no-anchor");
  const soundToggle = document.getElementById("sound-toggle");
  const soundIcon = document.getElementById("sound-icon");

  // تقویم و ساعت
  const quickDaysEl = document.getElementById("quick-days");
  const calTitleEl = document.getElementById("cal-title");
  const calWeekdaysEl = document.getElementById("cal-weekdays");
  const calDaysEl = document.getElementById("cal-days");
  const calPrevBtn = document.getElementById("cal-prev");
  const calNextBtn = document.getElementById("cal-next");
  const selectedDatePreview = document.getElementById("selected-date-preview");
  const scheduleError = document.getElementById("schedule-error");
  const scheduleNextBtn = document.getElementById("schedule-next-btn");

  // حال‌وهوا و غذا
  const noteInput = document.getElementById("note-input");
  const prefError = document.getElementById("pref-error");
  const submitDateBtn = document.getElementById("submit-date-btn");

  // کارت بلیط نهایی
  const notifyBadgeText = document.getElementById("notify-badge-text");
  const ticketDateEl = document.getElementById("ticket-date");
  const ticketTimeEl = document.getElementById("ticket-time");
  const ticketVibeEl = document.getElementById("ticket-vibe");
  const ticketFoodEl = document.getElementById("ticket-food");
  const ticketNoteRow = document.getElementById("ticket-note-row");
  const ticketNoteEl = document.getElementById("ticket-note");
  const finalSubline = document.getElementById("final-subline");
  const finalPs = document.getElementById("final-ps");
  const saveTicketBtn = document.getElementById("save-ticket-btn");

  if (CONFIG.FINAL && CONFIG.FINAL.psNote && finalPs) {
    finalPs.textContent = CONFIG.FINAL.psNote;
  }

  // ==================== راه‌اندازی انیمیشن گل رز ====================
  const roseScene = window.RoseIntro ? window.RoseIntro.init() : null;

  // ==================== افکت‌های صوتی لطیف (Web Audio API) ====================
  let audioCtx = null;
  function playTone(freq, duration = 0.12, type = "sine", volume = 0.06) {
    if (!state.soundEnabled) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === "suspended") audioCtx.resume();

      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(volume, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(
        0.0001,
        audioCtx.currentTime + duration
      );
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + duration);
    } catch (_) {
      // مرورگر اجازه صدا نداد
    }
  }

  function playCelebrateChime() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      setTimeout(() => playTone(f, 0.22, "triangle", 0.06), idx * 75);
    });
  }

  soundToggle.addEventListener("click", () => {
    state.soundEnabled = !state.soundEnabled;
    soundIcon.textContent = state.soundEnabled ? "🔊" : "🔇";
    if (state.soundEnabled) playTone(587.33, 0.1, "sine", 0.05);
  });

  // ==================== انتقال از اینترو به دعوت‌نامه ====================
  function enterInvitation() {
    playTone(659.25, 0.16, "triangle", 0.06);
    if (roseScene) roseScene.burstCenter();

    introLayer.classList.add("is-fading");
    setTimeout(() => {
      introLayer.classList.add("hidden");
      if (roseScene) roseScene.setAmbientMode();
      mainApp.classList.remove("hidden");
      showStep("step-ask");
    }, 520);
  }

  introEnterBtn.addEventListener("click", enterInvitation);
  introSkipBtn.addEventListener("click", enterInvitation);

  // ==================== مدیریت مراحل و نشانگر پیشرفت ====================
  const STEP_INDEX = {
    "step-ask": 1,
    "step-react": 1,
    "step-schedule": 2,
    "step-preferences": 3,
    "step-final": 4,
  };

  function updateStepper(stepId) {
    const current = STEP_INDEX[stepId] || 1;
    stepperDots.forEach((dot) => {
      const idx = Number(dot.dataset.step);
      dot.classList.toggle("is-active", idx === current);
      dot.classList.toggle("is-done", idx < current);
    });
  }

  function showStep(stepId) {
    document.querySelectorAll(".step").forEach((el) => el.classList.add("hidden"));
    const next = document.getElementById(stepId);
    if (next) {
      next.classList.remove("hidden");
      next.style.animation = "none";
      void next.offsetWidth;
      next.style.animation = "";
    }
    updateStepper(stepId);

    if (stepId === "step-ask") {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setNoVisible(true);
          placeNoAtAnchor();
        });
      });
    } else {
      setNoVisible(false);
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  document.querySelectorAll("[data-next]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.getAttribute("data-next");
      if (target === "step-react") {
        playCelebrateChime();
        if (roseScene) roseScene.burstCenter();
      } else {
        playTone(523.25, 0.1, "sine", 0.04);
      }
      showStep(target);
    });
  });

  // ==================== دکمه فراری «نه» (بهینه برای موبایل و دسکتاپ) ====================
  const NO_PLEAS = [
    "نه... 😢",
    "مطمئنی؟ 🥺",
    "یه بار دیگه فکر کن! 😅",
    "دلت میاد واقعاً؟ 💔",
    "اصلاً راه نداره! 🙈",
    "بزن آره دیگه 😂",
  ];

  const SUBTITLE_PLEAS = [
    "قول می‌دم یکی از بهترین شب‌ها بشه.",
    "واقعاً می‌خوای این شانسو از دست بدی؟ 🤨",
    "دکمه «آره» خیلی قشنگ‌تره، امتحانش کن! ✨",
    "این دکمه قرار نیست بذاره روش بزنی 😂",
  ];

  let noPos = { x: 0, y: 0 };

  function isAskActive() {
    return !mainApp.classList.contains("hidden") && !stepAsk.classList.contains("hidden");
  }

  function setNoVisible(visible) {
    btnNo.classList.toggle("is-offscreen", !visible);
  }

  function placeNoAtAnchor() {
    const r = noAnchor.getBoundingClientRect();
    const bw = btnNo.offsetWidth || 104;
    const bh = btnNo.offsetHeight || 46;
    noAnchor.style.width = `${bw}px`;
    noPos.x = r.left + (r.width - bw) / 2;
    noPos.y = r.top + (r.height - bh) / 2;
    btnNo.style.left = `${noPos.x}px`;
    btnNo.style.top = `${noPos.y}px`;
  }

  function dodgeNoButton(avoidX, avoidY, countAttempt) {
    if (!isAskActive()) return;

    if (countAttempt) {
      state.noAttempts += 1;
      playTone(300 + Math.random() * 70, 0.08, "sine", 0.04);

      const plea = NO_PLEAS[Math.min(state.noAttempts, NO_PLEAS.length - 1)];
      btnNo.textContent = plea;

      const subIdx = Math.min(
        Math.floor(state.noAttempts / 2),
        SUBTITLE_PLEAS.length - 1
      );
      askSubtitle.textContent = SUBTITLE_PLEAS[subIdx];

      // بزرگ‌تر شدن دکمه آره و کوچک‌تر شدن دکمه نه
      const yesScale = Math.min(1 + state.noAttempts * 0.045, 1.24);
      const noScale = Math.max(1 - state.noAttempts * 0.035, 0.78);
      btnYes.style.transform = `scale(${yesScale.toFixed(3)})`;
      btnNo.style.transform = `scale(${noScale.toFixed(3)})`;
    }

    const pad = 16;
    const bw = btnNo.offsetWidth || 110;
    const bh = btnNo.offsetHeight || 46;
    const maxX = Math.max(pad, window.innerWidth - bw - pad);
    const maxY = Math.max(pad, window.innerHeight - bh - pad);
    const yesRect = btnYes.getBoundingClientRect();

    let bestX = pad;
    let bestY = pad;
    let bestScore = -1;

    // پیدا کردن بهترین مکان امن دور از انگشت/ماوس و بدون هم‌پوشانی با دکمه آره
    for (let i = 0; i < 24; i++) {
      const cx = pad + Math.random() * (maxX - pad);
      const cy = pad + Math.random() * (maxY - pad);

      const overlapsYes =
        cx < yesRect.right + 16 &&
        cx + bw > yesRect.left - 16 &&
        cy < yesRect.bottom + 16 &&
        cy + bh > yesRect.top - 16;

      if (overlapsYes) continue;

      const dist = Math.hypot(cx + bw / 2 - avoidX, cy + bh / 2 - avoidY);
      if (dist > bestScore) {
        bestScore = dist;
        bestX = cx;
        bestY = cy;
      }
    }

    noPos.x = bestX;
    noPos.y = bestY;
    btnNo.classList.add("is-fleeing");
    btnNo.style.left = `${noPos.x}px`;
    btnNo.style.top = `${noPos.y}px`;
  }

  // دسکتاپ: فرار با نزدیک شدن ماوس
  let lastHoverDodge = 0;
  document.addEventListener("mousemove", (e) => {
    if (!isAskActive()) return;
    const now = Date.now();
    if (now - lastHoverDodge < 180) return;
    const r = btnNo.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    if (Math.hypot(e.clientX - cx, e.clientY - cy) < 88) {
      lastHoverDodge = now;
      dodgeNoButton(e.clientX, e.clientY, true);
    }
  });

  // موبایل و کلیک: فرار فوری روی لمس
  btnNo.addEventListener(
    "pointerdown",
    (e) => {
      e.preventDefault();
      dodgeNoButton(e.clientX, e.clientY, true);
    },
    { passive: false }
  );

  window.addEventListener("resize", () => {
    if (isAskActive()) {
      placeNoAtAnchor();
    }
  });

  // ==================== تقویم شمسی تعاملی ====================
  const todayDate = new Date();
  todayDate.setHours(12, 0, 0, 0);
  const tomorrowDate = new Date(todayDate);
  tomorrowDate.setDate(todayDate.getDate() + 1);

  const todayJ = J.toJalali(todayDate);
  const tomorrowJ = J.toJalali(tomorrowDate);

  let viewYear = tomorrowJ.jy;
  let viewMonth = tomorrowJ.jm;

  function renderWeekdayHeaders() {
    calWeekdaysEl.innerHTML = "";
    J.WEEKDAY_SHORT.forEach((label, idx) => {
      const span = document.createElement("span");
      span.className = "cal-weekday" + (idx === 6 ? " cal-weekday--friday" : "");
      span.textContent = label;
      calWeekdaysEl.appendChild(span);
    });
  }

  function isBeforeTomorrow(jy, jm, jd) {
    const d = J.toGregorian(jy, jm, jd);
    return d.getTime() < tomorrowDate.getTime();
  }

  function selectJalaliDate(jy, jm, jd) {
    const g = J.toGregorian(jy, jm, jd);
    const iso = `${g.getFullYear()}-${String(g.getMonth() + 1).padStart(2, "0")}-${String(
      g.getDate()
    ).padStart(2, "0")}`;

    state.selectedDate = {
      jy,
      jm,
      jd,
      key: J.toKey(jy, jm, jd),
      fullText: J.formatFull(jy, jm, jd),
      gregorianIso: iso,
    };

    viewYear = jy;
    viewMonth = jm;
    selectedDatePreview.textContent = `تاریخ انتخابی: ${state.selectedDate.fullText}`;
    selectedDatePreview.classList.remove("hidden");
    scheduleError.classList.add("hidden");

    playTone(587.33, 0.08, "sine", 0.04);
    renderCalendar();
    updateQuickDayHighlight();
  }

  function renderCalendar() {
    calTitleEl.textContent = `${J.MONTH_NAMES[viewMonth - 1]} ${J.toPersianDigits(
      viewYear
    )}`;

    // جلوگیری از برگشت به ماه‌های گذشته
    const isAtMinMonth =
      viewYear < todayJ.jy ||
      (viewYear === todayJ.jy && viewMonth <= todayJ.jm);
    calPrevBtn.disabled = isAtMinMonth;

    calDaysEl.innerHTML = "";
    const firstDayG = J.toGregorian(viewYear, viewMonth, 1);
    const startOffset = J.getPersianWeekdayIndex(firstDayG);
    const totalDays = J.monthLength(viewYear, viewMonth);

    for (let i = 0; i < startOffset; i++) {
      const empty = document.createElement("span");
      empty.className = "cal-day cal-day--empty";
      calDaysEl.appendChild(empty);
    }

    for (let day = 1; day <= totalDays; day++) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cal-day";
      btn.textContent = J.toPersianDigits(day);

      const g = J.toGregorian(viewYear, viewMonth, day);
      const weekdayIdx = J.getPersianWeekdayIndex(g);
      const isToday =
        viewYear === todayJ.jy && viewMonth === todayJ.jm && day === todayJ.jd;
      const key = J.toKey(viewYear, viewMonth, day);
      const disabled = isBeforeTomorrow(viewYear, viewMonth, day);

      if (isToday) btn.classList.add("cal-day--today");
      if (weekdayIdx === 6) btn.classList.add("cal-day--friday");
      if (state.selectedDate && state.selectedDate.key === key) {
        btn.classList.add("cal-day--selected");
      }
      if (disabled) {
        btn.disabled = true;
      } else {
        btn.addEventListener("click", () => selectJalaliDate(viewYear, viewMonth, day));
      }

      calDaysEl.appendChild(btn);
    }
  }

  function nextWeekdayDate(targetPersianIdx) {
    const d = new Date(tomorrowDate);
    for (let i = 0; i < 7; i++) {
      if (J.getPersianWeekdayIndex(d) === targetPersianIdx) return d;
      d.setDate(d.getDate() + 1);
    }
    return d;
  }

  function buildQuickDays() {
    const thursdayG = nextWeekdayDate(5); // پنج‌شنبه
    const fridayG = nextWeekdayDate(6); // جمعه
    const items = [
      { label: "فردا", j: tomorrowJ },
      { label: "پنج‌شنبه", j: J.toJalali(thursdayG) },
      { label: "جمعه", j: J.toJalali(fridayG) },
    ];

    quickDaysEl.innerHTML = "";
    items.forEach(({ label, j }) => {
      const key = J.toKey(j.jy, j.jm, j.jd);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "quick-day-btn";
      btn.dataset.key = key;
      btn.innerHTML = `<span>${label}</span><small>${J.formatShort(
        j.jy,
        j.jm,
        j.jd
      )}</small>`;
      btn.addEventListener("click", () => selectJalaliDate(j.jy, j.jm, j.jd));
      quickDaysEl.appendChild(btn);
    });
  }

  function updateQuickDayHighlight() {
    const activeKey = state.selectedDate ? state.selectedDate.key : "";
    quickDaysEl.querySelectorAll(".quick-day-btn").forEach((btn) => {
      btn.classList.toggle("is-selected", btn.dataset.key === activeKey);
    });
  }

  calPrevBtn.addEventListener("click", () => {
    if (calPrevBtn.disabled) return;
    viewMonth -= 1;
    if (viewMonth < 1) {
      viewMonth = 12;
      viewYear -= 1;
    }
    renderCalendar();
  });

  calNextBtn.addEventListener("click", () => {
    viewMonth += 1;
    if (viewMonth > 12) {
      viewMonth = 1;
      viewYear += 1;
    }
    renderCalendar();
  });

  renderWeekdayHeaders();
  buildQuickDays();
  renderCalendar();

  // ==================== انتخاب ساعت، حال‌وهوا و غذا ====================
  function bindSingleSelect(containerId, attr, onSelect) {
    const wrap = document.getElementById(containerId);
    if (!wrap) return;
    wrap.querySelectorAll(".choice-pill").forEach((btn) => {
      btn.addEventListener("click", () => {
        wrap
          .querySelectorAll(".choice-pill")
          .forEach((b) => b.classList.remove("is-selected"));
        btn.classList.add("is-selected");
        playTone(620, 0.08, "sine", 0.04);
        onSelect(btn.getAttribute(attr));
      });
    });
  }

  bindSingleSelect("time-grid", "data-time", (val) => {
    state.time = val;
    scheduleError.classList.add("hidden");
  });

  bindSingleSelect("vibe-grid", "data-vibe", (val) => {
    state.vibe = val;
    prefError.classList.add("hidden");
  });

  bindSingleSelect("food-grid", "data-food", (val) => {
    state.food = val;
    prefError.classList.add("hidden");
  });

  scheduleNextBtn.addEventListener("click", () => {
    if (!state.selectedDate) {
      scheduleError.textContent = "اول یه روز از تقویم شمسی انتخاب کن 📅";
      scheduleError.classList.remove("hidden");
      return;
    }
    if (!state.time) {
      scheduleError.textContent = "ساعت قرار رو هم انتخاب کن ⏰";
      scheduleError.classList.remove("hidden");
      return;
    }
    playTone(659.25, 0.1, "sine", 0.04);
    showStep("step-preferences");
  });

  // ==================== ثبت نهایی + ارسال خودکار به Cloudflare Worker -> تلگرام ====================
  async function sendResultToTelegram() {
    const workerUrl = (CONFIG.WORKER_URL || "").trim();
    if (!workerUrl || state.notified) {
      return { ok: false, skipped: true };
    }

    const payload = {
      jalaliDate: state.selectedDate ? state.selectedDate.fullText : "",
      gregorianDate: state.selectedDate ? state.selectedDate.gregorianIso : "",
      time: state.time,
      vibe: state.vibe,
      food: state.food,
      note: state.note,
      noAttempts: state.noAttempts,
      pageUrl: window.location.href,
      submittedAt: new Date().toISOString(),
    };

    try {
      const res = await fetch(workerUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        state.notified = true;
        return { ok: true };
      }
      return { ok: false };
    } catch (_) {
      return { ok: false };
    }
  }

  submitDateBtn.addEventListener("click", async () => {
    if (!state.vibe) {
      prefError.textContent = "حال‌وهوای دیت رو انتخاب کن ✨";
      prefError.classList.remove("hidden");
      return;
    }
    if (!state.food) {
      prefError.textContent = "یه گزینه هم برای خوراکی انتخاب کن 🍕";
      prefError.classList.remove("hidden");
      return;
    }

    state.note = (noteInput.value || "").trim();

    // پر کردن کارت بلیط
    ticketDateEl.textContent = state.selectedDate.fullText;
    ticketTimeEl.textContent = state.time;
    ticketVibeEl.textContent = state.vibe;
    ticketFoodEl.textContent = state.food;

    if (state.note) {
      ticketNoteEl.textContent = state.note;
      ticketNoteRow.classList.remove("hidden");
    } else {
      ticketNoteRow.classList.add("hidden");
    }

    if (state.time === "هر ساعتی تو بگی") {
      finalSubline.textContent = "آماده باش، هماهنگ می‌کنیم و میام دنبالت 🚗✨";
    } else {
      finalSubline.textContent = `ساعت ${state.time} آماده باش، خودم میام دنبالت 🚗✨`;
    }

    playCelebrateChime();
    if (roseScene) roseScene.burstCenter();
    showStep("step-final");

    // ارسال خودکار در پس‌زمینه به ربات تلگرام
    notifyBadgeText.textContent = "در حال ثبت قرارمون...";
    const result = await sendResultToTelegram();
    if (result.ok) {
      notifyBadgeText.textContent = "قرارمون ثبت و ارسال شد ✓";
    } else {
      notifyBadgeText.textContent = "قرارمون ثبت شد ✓";
    }
  });

  // ==================== تولید و ذخیره کارت بلیط قرار به صورت تصویر PNG ====================
  function downloadTicketImage() {
    const c = document.createElement("canvas");
    c.width = 900;
    c.height = 1180;
    const g = c.getContext("2d");

    // پس‌زمینه مخملی
    const bg = g.createLinearGradient(0, 0, 900, 1180);
    bg.addColorStop(0, "#190712");
    bg.addColorStop(0.5, "#0b0308");
    bg.addColorStop(1, "#1c0814");
    g.fillStyle = bg;
    g.fillRect(0, 0, 900, 1180);

    // هاله صورتی بالا
    const glow = g.createRadialGradient(450, 260, 20, 450, 260, 380);
    glow.addColorStop(0, "rgba(255, 71, 133, 0.34)");
    glow.addColorStop(1, "rgba(255, 71, 133, 0)");
    g.fillStyle = glow;
    g.fillRect(0, 0, 900, 1180);

    // کادر بلیط
    g.fillStyle = "rgba(28, 11, 21, 0.92)";
    g.strokeStyle = "rgba(255, 130, 180, 0.42)";
    g.lineWidth = 3;
    g.beginPath();
    g.roundRect(70, 90, 760, 1000, 44);
    g.fill();
    g.stroke();

    // خط چین میانی بلیط
    g.save();
    g.setLineDash([14, 12]);
    g.strokeStyle = "rgba(255, 150, 195, 0.35)";
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(110, 440);
    g.lineTo(790, 440);
    g.stroke();
    g.restore();

    // بریدگی دایره‌ای دو طرف بلیط
    g.fillStyle = "#0b0308";
    g.beginPath();
    g.arc(70, 440, 26, 0, Math.PI * 2);
    g.arc(830, 440, 26, 0, Math.PI * 2);
    g.fill();

    // متن‌های فارسی روی کارت
    g.direction = "rtl";
    g.textAlign = "center";

    g.fillStyle = "#ff85b3";
    g.font = '700 30px "Vazirmatn", sans-serif';
    g.fillText("🌹 بلیط رسمی قرار دونفره 🌹", 450, 190);

    g.fillStyle = "#fdf0f5";
    g.font = '800 50px "Vazirmatn", sans-serif';
    g.fillText("خوشحالم که نه نگفتی!", 450, 285);

    g.fillStyle = "#c5a3b3";
    g.font = '500 28px "Vazirmatn", sans-serif';
    g.fillText("گل‌های واقعی پژمرده می‌شن، ولی این قرار نه...", 450, 355);

    const rows = [
      ["تاریخ", state.selectedDate ? state.selectedDate.fullText : "—"],
      ["ساعت", state.time || "—"],
      ["حال‌وهوا", state.vibe || "—"],
      ["خوراکی", state.food || "—"],
    ];
    if (state.note) {
      rows.push(["یادداشت", state.note.slice(0, 42)]);
    }

    let y = 540;
    rows.forEach(([label, val]) => {
      g.textAlign = "right";
      g.fillStyle = "#c5a3b3";
      g.font = '600 30px "Vazirmatn", sans-serif';
      g.fillText(label, 760, y);

      g.textAlign = "left";
      g.fillStyle = "#fdf0f5";
      g.font = '700 32px "Vazirmatn", sans-serif';
      g.fillText(val, 140, y);

      y += 88;
    });

    g.textAlign = "center";
    g.fillStyle = "rgba(255, 160, 200, 0.72)";
    g.font = '600 24px "Vazirmatn", sans-serif';
    g.fillText("date.danialerfani.ir", 450, 1025);

    const link = document.createElement("a");
    link.download = "date-ticket.png";
    link.href = c.toDataURL("image/png");
    link.click();
    playTone(783.99, 0.14, "triangle", 0.05);
  }

  saveTicketBtn.addEventListener("click", downloadTicketImage);
})();

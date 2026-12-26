(function () {
  const J = window.Jalali;
  const Music = window.RomanticMusic;
  const CONFIG = window.DATE_CONFIG || {};

  const state = {
    selectedDate: null,
    time: "",
    vibe: "",
    food: "",
    musicVibe: "",
    note: "",
    noAttempts: 0,
    notified: false,
  };

  // المان‌ها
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
  const musicToggle = document.getElementById("music-toggle");
  const musicLabel = document.getElementById("music-label");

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

  // طراح شب
  const noteInput = document.getElementById("note-input");
  const prefError = document.getElementById("pref-error");
  const submitDateBtn = document.getElementById("submit-date-btn");

  // کارت VIP نهایی
  const notifyBadgeText = document.getElementById("notify-badge-text");
  const countdownPill = document.getElementById("countdown-pill");
  const ticketDateEl = document.getElementById("ticket-date");
  const ticketTimeEl = document.getElementById("ticket-time");
  const ticketVibeEl = document.getElementById("ticket-vibe");
  const ticketFoodEl = document.getElementById("ticket-food");
  const ticketMusicEl = document.getElementById("ticket-music");
  const ticketNoteRow = document.getElementById("ticket-note-row");
  const ticketNoteEl = document.getElementById("ticket-note");
  const finalSubline = document.getElementById("final-subline");
  const finalPs = document.getElementById("final-ps");
  const saveTicketBtn = document.getElementById("save-ticket-btn");

  if (CONFIG.FINAL && CONFIG.FINAL.psNote && finalPs) {
    finalPs.textContent = CONFIG.FINAL.psNote;
  }

  const roseScene = window.CombinedIntro ? window.CombinedIntro.init() : null;

  // ==================== کنترل موسیقی رمانتیک (پخش خودکار پیش‌فرض) ====================
  function syncMusicUi() {
    const active = Music && Music.isActive();
    musicToggle.classList.toggle("is-playing", active);
    musicLabel.textContent = active ? "موزیک روشن" : "پخش موزیک";
  }

  function startMusicSafely() {
    if (Music) {
      Music.start(syncMusicUi);
      syncMusicUi();
    }
  }

  musicToggle.addEventListener("click", () => {
    if (Music) {
      Music.toggle();
      syncMusicUi();
    }
  });

  // تلاش برای پخش خودکار بلافاصله پس از لود صفحه
  startMusicSafely();
  window.addEventListener("load", startMusicSafely);

  // اگر مرورگر موبایل پخش خودکار قبل از لمس را متوقف کند، روی اولین لمس/کلیک بلافاصله روشن می‌شود
  ["pointerdown", "touchstart", "click", "keydown"].forEach((evt) => {
    document.addEventListener(
      evt,
      function unlockAudio() {
        startMusicSafely();
        if (Music && Music.isActive()) {
          document.removeEventListener(evt, unlockAudio);
        }
      },
      { passive: true }
    );
  });

  // ==================== ورود از اینترو ترکیبی به دعوت‌نامه ====================
  function enterInvitation() {
    startMusicSafely();
    if (Music) Music.playSparkle(false);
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

  // ==================== مدیریت مراحل ====================
  const STEP_INDEX = {
    "step-ask": 1,
    "step-celebrate": 1,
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

  let isTransitioning = false;

  function showStep(stepId, immediate = false) {
    const next = document.getElementById(stepId);
    if (!next) return;

    const current = Array.from(document.querySelectorAll(".step")).find(
      (el) => !el.classList.contains("hidden") && el !== next
    );

    const revealNext = () => {
      document.querySelectorAll(".step").forEach((el) => {
        el.classList.add("hidden");
        el.classList.remove("is-leaving");
      });

      next.classList.remove("hidden");
      next.style.animation = "none";
      void next.offsetWidth;
      next.style.animation = "";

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

      isTransitioning = false;
      window.scrollTo({ top: 0, behavior: "smooth" });
    };

    if (!current || immediate) {
      revealNext();
      return;
    }

    if (isTransitioning) return;
    isTransitioning = true;
    setNoVisible(false);
    current.classList.add("is-leaving");
    setTimeout(revealNext, 320);
  }

  document.querySelectorAll("[data-next]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.getAttribute("data-next");
      if (target === "step-celebrate") {
        if (Music) Music.playSparkle(true);
        if (roseScene) roseScene.burstCenter();
      } else if (Music) {
        Music.playSparkle(false);
      }
      showStep(target);
    });
  });

  // ==================== دکمه فراری «نه» ====================
  const NO_PLEAS = [
    "فعلاً نه 🙈",
    "مطمئنی؟ 🥺",
    "حیف این شب قشنگه! ✨",
    "این دکمه کار نمی‌کنه 😂",
    "بزن آره دیگه 🌹",
  ];

  const SUBTITLE_PLEAS = [
    "دور از شلوغی، فقط یه قرارِ دونفره و پر از حس خوب. پایه‌ای؟",
    "واقعاً دلت میاد این شب قشنگ رو از دست بدی؟ 🥺",
    "دکمه «آره، پایه‌ام» خیلی بهتره، امتحانش کن ✨",
  ];

  function isAskActive() {
    return !mainApp.classList.contains("hidden") && !stepAsk.classList.contains("hidden");
  }

  function setNoVisible(visible) {
    btnNo.classList.toggle("is-offscreen", !visible);
  }

  function placeNoAtAnchor() {
    const r = noAnchor.getBoundingClientRect();
    const bw = btnNo.offsetWidth || 112;
    const bh = btnNo.offsetHeight || 46;
    noAnchor.style.width = `${bw}px`;
    btnNo.style.left = `${r.left + (r.width - bw) / 2}px`;
    btnNo.style.top = `${r.top + (r.height - bh) / 2}px`;
  }

  function dodgeNoButton(avoidX, avoidY) {
    if (!isAskActive()) return;

    state.noAttempts += 1;
    btnNo.textContent = NO_PLEAS[Math.min(state.noAttempts, NO_PLEAS.length - 1)];
    askSubtitle.textContent =
      SUBTITLE_PLEAS[Math.min(Math.floor(state.noAttempts / 2), SUBTITLE_PLEAS.length - 1)];

    const yesScale = Math.min(1 + state.noAttempts * 0.045, 1.22);
    const noScale = Math.max(1 - state.noAttempts * 0.035, 0.78);
    btnYes.style.transform = `scale(${yesScale.toFixed(3)})`;
    btnNo.style.transform = `scale(${noScale.toFixed(3)})`;

    const pad = 16;
    const bw = btnNo.offsetWidth || 112;
    const bh = btnNo.offsetHeight || 46;
    const maxX = Math.max(pad, window.innerWidth - bw - pad);
    const maxY = Math.max(pad, window.innerHeight - bh - pad);
    const yesRect = btnYes.getBoundingClientRect();

    let bestX = pad;
    let bestY = pad;
    let bestScore = -1;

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

    btnNo.style.left = `${bestX}px`;
    btnNo.style.top = `${bestY}px`;
  }

  let lastHoverDodge = 0;
  document.addEventListener("mousemove", (e) => {
    if (!isAskActive()) return;
    const now = Date.now();
    if (now - lastHoverDodge < 180) return;
    const r = btnNo.getBoundingClientRect();
    if (Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2)) < 85) {
      lastHoverDodge = now;
      dodgeNoButton(e.clientX, e.clientY);
    }
  });

  btnNo.addEventListener(
    "pointerdown",
    (e) => {
      e.preventDefault();
      dodgeNoButton(e.clientX, e.clientY);
    },
    { passive: false }
  );

  window.addEventListener("resize", () => {
    if (isAskActive()) placeNoAtAnchor();
  });

  // ==================== تقویم شمسی ====================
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
      gregorianDate: g,
    };

    viewYear = jy;
    viewMonth = jm;
    selectedDatePreview.textContent = `تاریخ انتخابی: ${state.selectedDate.fullText}`;
    selectedDatePreview.classList.remove("hidden");
    scheduleError.classList.add("hidden");

    renderCalendar();
    updateQuickDayHighlight();
  }

  function renderCalendar() {
    calTitleEl.textContent = `${J.MONTH_NAMES[viewMonth - 1]} ${J.toPersianDigits(viewYear)}`;
    const isAtMin =
      viewYear < todayJ.jy || (viewYear === todayJ.jy && viewMonth <= todayJ.jm);
    calPrevBtn.disabled = isAtMin;

    calDaysEl.innerHTML = "";
    const firstG = J.toGregorian(viewYear, viewMonth, 1);
    const offset = J.getPersianWeekdayIndex(firstG);
    const total = J.monthLength(viewYear, viewMonth);

    for (let i = 0; i < offset; i++) {
      const empty = document.createElement("span");
      empty.className = "cal-day";
      calDaysEl.appendChild(empty);
    }

    for (let day = 1; day <= total; day++) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cal-day";
      btn.textContent = J.toPersianDigits(day);

      const g = J.toGregorian(viewYear, viewMonth, day);
      const wIdx = J.getPersianWeekdayIndex(g);
      const isToday = viewYear === todayJ.jy && viewMonth === todayJ.jm && day === todayJ.jd;
      const key = J.toKey(viewYear, viewMonth, day);
      const disabled = g.getTime() < tomorrowDate.getTime();

      if (isToday) btn.classList.add("cal-day--today");
      if (wIdx === 6) btn.classList.add("cal-day--friday");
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

  function nextWeekdayDate(targetIdx) {
    const d = new Date(tomorrowDate);
    for (let i = 0; i < 7; i++) {
      if (J.getPersianWeekdayIndex(d) === targetIdx) return d;
      d.setDate(d.getDate() + 1);
    }
    return d;
  }

  function buildQuickDays() {
    const items = [
      { label: "فردا", j: tomorrowJ },
      { label: "پنج‌شنبه", j: J.toJalali(nextWeekdayDate(5)) },
      { label: "جمعه", j: J.toJalali(nextWeekdayDate(6)) },
    ];
    quickDaysEl.innerHTML = "";
    items.forEach(({ label, j }) => {
      const key = J.toKey(j.jy, j.jm, j.jd);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "quick-day-btn";
      btn.dataset.key = key;
      btn.innerHTML = `<span>${label}</span><small>${J.formatShort(j.jy, j.jm, j.jd)}</small>`;
      btn.addEventListener("click", () => selectJalaliDate(j.jy, j.jm, j.jd));
      quickDaysEl.appendChild(btn);
    });
  }

  function updateQuickDayHighlight() {
    const activeKey = state.selectedDate ? state.selectedDate.key : "";
    quickDaysEl.querySelectorAll(".quick-day-btn").forEach((b) => {
      b.classList.toggle("is-selected", b.dataset.key === activeKey);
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

  // ==================== انتخاب‌ها ====================
  function bindSingleSelect(containerId, attr, onSelect) {
    const wrap = document.getElementById(containerId);
    if (!wrap) return;
    wrap.querySelectorAll(".choice-pill").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        wrap.querySelectorAll(".choice-pill").forEach((b) => b.classList.remove("is-selected"));
        btn.classList.add("is-selected");
        if (roseScene && roseScene.burstAt) {
          roseScene.burstAt(e.clientX, e.clientY, 10);
        }
        onSelect(btn.getAttribute(attr));
      });
    });
  }

  bindSingleSelect("time-grid", "data-time", (v) => {
    state.time = v;
    scheduleError.classList.add("hidden");
  });
  bindSingleSelect("vibe-grid", "data-vibe", (v) => {
    state.vibe = v;
    prefError.classList.add("hidden");
  });
  bindSingleSelect("food-grid", "data-food", (v) => {
    state.food = v;
    prefError.classList.add("hidden");
  });
  bindSingleSelect("music-grid", "data-music", (v) => {
    state.musicVibe = v;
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
    if (Music) Music.playSparkle(false);
    showStep("step-preferences");
  });

  // ==================== شمارش معکوس تا قرار ====================
  function renderCountdown() {
    if (!state.selectedDate) return;
    const now = new Date();
    const target = new Date(state.selectedDate.gregorianDate);
    // استخراج ساعت در صورت وجود اعداد فارسی
    const enTime = state.time.replace(/[۰-۹]/g, (d) =>
      String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))
    );
    const match = enTime.match(/(\d{1,2}):(\d{2})/);
    if (match) {
      target.setHours(Number(match[1]), Number(match[2]), 0, 0);
    } else {
      target.setHours(19, 0, 0, 0);
    }

    const diffMs = target.getTime() - now.getTime();
    if (diffMs <= 0) {
      countdownPill.classList.add("hidden");
      return;
    }

    const totalHours = Math.floor(diffMs / 3600000);
    const days = Math.floor(totalHours / 24);
    const hours = totalHours % 24;

    if (days > 0) {
      countdownPill.textContent = `⏳ فقط ${J.toPersianDigits(days)} روز و ${J.toPersianDigits(
        hours
      )} ساعت مونده تا قرارمون`;
    } else {
      countdownPill.textContent = `⏳ کمتر از ${J.toPersianDigits(
        Math.max(1, hours)
      )} ساعت مونده تا قرارمون!`;
    }
    countdownPill.classList.remove("hidden");
  }

  // ==================== ارسال خودکار نتیجه به تلگرام ====================
  async function sendResultToTelegram() {
    const workerUrl = (CONFIG.WORKER_URL || "").trim();
    if (!workerUrl || state.notified) return { ok: false };

    const noteParts = [];
    if (state.musicVibe) noteParts.push(`موزیک راه: ${state.musicVibe}`);
    if (state.note) noteParts.push(state.note);

    const payload = {
      jalaliDate: state.selectedDate ? state.selectedDate.fullText : "",
      gregorianDate: state.selectedDate ? state.selectedDate.gregorianIso : "",
      time: state.time,
      vibe: state.vibe,
      food: state.food,
      note: noteParts.join(" | "),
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
      prefError.textContent = "سناریوی قرار رو انتخاب کن ✨";
      prefError.classList.remove("hidden");
      return;
    }
    if (!state.food) {
      prefError.textContent = "طعم و خوراکی مورد علاقت رو هم انتخاب کن 🍕";
      prefError.classList.remove("hidden");
      return;
    }
    if (!state.musicVibe) {
      state.musicVibe = "موزیک آروم و رمانتیک 🎵";
    }

    state.note = (noteInput.value || "").trim();

    ticketDateEl.textContent = state.selectedDate.fullText;
    ticketTimeEl.textContent = state.time;
    ticketVibeEl.textContent = state.vibe;
    ticketFoodEl.textContent = state.food;
    ticketMusicEl.textContent = state.musicVibe;

    if (state.note) {
      ticketNoteEl.textContent = state.note;
      ticketNoteRow.classList.remove("hidden");
    } else {
      ticketNoteRow.classList.add("hidden");
    }

    if (state.time.includes(":")) {
      finalSubline.textContent = `ساعت ${state.time} آماده باش، خودم میام دنبالت 🚗✨`;
    } else {
      finalSubline.textContent = "آماده باش، هماهنگ می‌کنیم و میام دنبالت 🚗✨";
    }

    renderCountdown();
    if (Music) Music.playSparkle(true);
    if (roseScene) roseScene.burstCenter();
    showStep("step-final");

    notifyBadgeText.textContent = "در حال ثبت دعوت‌نامه...";
    const res = await sendResultToTelegram();
    notifyBadgeText.textContent = res.ok ? "قرارمون ثبت و ارسال شد ✓" : "کارت قرار صادر شد ✓";
  });

  // ==================== ذخیره کارت VIP به صورت تصویر PNG ====================
  function downloadTicketImage() {
    const c = document.createElement("canvas");
    c.width = 900;
    c.height = 1240;
    const g = c.getContext("2d");

    const bg = g.createLinearGradient(0, 0, 900, 1240);
    bg.addColorStop(0, "#1b0712");
    bg.addColorStop(0.5, "#090206");
    bg.addColorStop(1, "#1e0815");
    g.fillStyle = bg;
    g.fillRect(0, 0, 900, 1240);

    const glow = g.createRadialGradient(450, 260, 20, 450, 260, 390);
    glow.addColorStop(0, "rgba(255, 71, 133, 0.36)");
    glow.addColorStop(1, "rgba(255, 71, 133, 0)");
    g.fillStyle = glow;
    g.fillRect(0, 0, 900, 1240);

    g.fillStyle = "rgba(24, 9, 18, 0.94)";
    g.strokeStyle = "rgba(245, 208, 169, 0.48)";
    g.lineWidth = 3;
    g.beginPath();
    g.roundRect(70, 85, 760, 1070, 44);
    g.fill();
    g.stroke();

    g.save();
    g.setLineDash([14, 12]);
    g.strokeStyle = "rgba(245, 208, 169, 0.38)";
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(110, 420);
    g.lineTo(790, 420);
    g.stroke();
    g.restore();

    g.fillStyle = "#090206";
    g.beginPath();
    g.arc(70, 420, 26, 0, Math.PI * 2);
    g.arc(830, 420, 26, 0, Math.PI * 2);
    g.fill();

    g.direction = "rtl";
    g.textAlign = "center";

    g.fillStyle = "#f5d0a9";
    g.font = '700 28px "Vazirmatn", sans-serif';
    g.fillText("🌹 کارت اختصاصی قرار دونفره 🌹", 450, 185);

    g.fillStyle = "#fdf0f5";
    g.font = '800 52px "Vazirmatn", sans-serif';
    g.fillText("قرارمون رسمی شد!", 450, 275);

    g.fillStyle = "#c8a6b6";
    g.font = '500 26px "Vazirmatn", sans-serif';
    g.fillText("گل‌های واقعی پژمرده می‌شن، ولی این شب نه...", 450, 345);

    const rows = [
      ["تاریخ", state.selectedDate ? state.selectedDate.fullText : "—"],
      ["ساعت", state.time || "—"],
      ["سناریو", state.vibe || "—"],
      ["خوراکی", state.food || "—"],
      ["موزیک راه", state.musicVibe || "—"],
    ];
    if (state.note) rows.push(["یادداشت", state.note.slice(0, 40)]);

    let y = 515;
    rows.forEach(([label, val]) => {
      g.textAlign = "right";
      g.fillStyle = "#c8a6b6";
      g.font = '600 28px "Vazirmatn", sans-serif';
      g.fillText(label, 760, y);

      g.textAlign = "left";
      g.fillStyle = "#fdf0f5";
      g.font = '700 30px "Vazirmatn", sans-serif';
      g.fillText(val, 140, y);
      y += 84;
    });

    g.textAlign = "center";
    g.fillStyle = "rgba(245, 208, 169, 0.78)";
    g.font = '600 24px "Vazirmatn", sans-serif';
    g.fillText("date.danialerfani.ir", 450, 1095);

    const link = document.createElement("a");
    link.download = "date-vip-pass.png";
    link.href = c.toDataURL("image/png");
    link.click();
    if (Music) Music.playSparkle(true);
  }

  saveTicketBtn.addEventListener("click", downloadTicketImage);
})();

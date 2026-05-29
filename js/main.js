(function () {
  const canvas = document.getElementById("particles");
  const ctx = canvas.getContext("2d");
  const btnNo = document.getElementById("btn-no");
  const btnYes = document.getElementById("btn-yes");
  const noAnchor = document.getElementById("no-anchor");
  const stepAsk = document.getElementById("step-ask");
  const scheduleForm = document.getElementById("schedule-form");
  const finalMessage = document.getElementById("final-message");
  const finalDetail = document.getElementById("final-detail");

  const EDGE_PAD = 14;
  const DODGE_RADIUS = 110;
  const FRICTION = 0.88;
  const MAX_SPEED = 16;

  const dateState = { date: "", time: "", food: "" };

  let particles = [];
  const noPos = { x: 0, y: 0 };
  const noVel = { x: 0, y: 0 };
  const homePos = { x: 0, y: 0 };
  let lastPointer = { x: -9999, y: -9999 };
  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    canvas.style.width = window.innerWidth + "px";
    canvas.style.height = window.innerHeight + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    initParticles();
  }

  function initParticles() {
    const count = Math.floor((window.innerWidth * window.innerHeight) / 14000);
    particles = [];
    for (let i = 0; i < count; i++) {
      particles.push(createParticle(true));
    }
  }

  function createParticle(randomY) {
    const types = ["petal", "heart", "paw"];
    const type = types[Math.floor(Math.random() * types.length)];
    return {
      x: Math.random() * window.innerWidth,
      y: randomY ? Math.random() * window.innerHeight : -20,
      size: 8 + Math.random() * 14,
      speedY: 0.3 + Math.random() * 0.7,
      speedX: (Math.random() - 0.5) * 0.5,
      rotation: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.02,
      opacity: 0.25 + Math.random() * 0.45,
      type,
      hue: 330 + Math.random() * 30,
    };
  }

  function drawPetal(x, y, size, rotation, opacity, hue) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.globalAlpha = opacity;
    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, size);
    grad.addColorStop(0, `hsla(${hue}, 85%, 78%, 1)`);
    grad.addColorStop(1, `hsla(${hue}, 70%, 72%, 0.3)`);
    ctx.fillStyle = grad;
    for (let i = 0; i < 5; i++) {
      ctx.save();
      ctx.rotate((Math.PI * 2 * i) / 5);
      ctx.beginPath();
      ctx.ellipse(0, -size * 0.35, size * 0.22, size * 0.38, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = `hsla(${hue}, 60%, 85%, ${opacity})`;
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawHeart(x, y, size, opacity) {
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = opacity * 0.7;
    ctx.fillStyle = `rgba(255, 143, 171, ${opacity})`;
    ctx.beginPath();
    const s = size * 0.35;
    ctx.moveTo(0, s * 0.3);
    ctx.bezierCurveTo(0, -s, -s * 1.4, -s, 0, s * 1.2);
    ctx.bezierCurveTo(s * 1.4, -s, 0, -s, 0, s * 0.3);
    ctx.fill();
    ctx.restore();
  }

  function drawPaw(x, y, size, opacity) {
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = opacity * 0.55;
    ctx.fillStyle = `rgba(255, 180, 200, ${opacity})`;
    const pad = size * 0.22;
    [[-pad, -pad], [pad, -pad], [-pad * 0.6, pad]].forEach(([ox, oy]) => {
      ctx.beginPath();
      ctx.ellipse(ox, oy, pad * 0.55, pad * 0.7, 0, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.beginPath();
    ctx.ellipse(0, pad * 0.8, pad * 0.9, pad * 0.65, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function animateParticles() {
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    for (const p of particles) {
      p.y += p.speedY;
      p.x += p.speedX + Math.sin(p.y * 0.01) * 0.15;
      p.rotation += p.spin;
      if (p.y > window.innerHeight + 30) {
        Object.assign(p, createParticle(false));
        p.y = -20;
      }
      if (p.type === "petal") drawPetal(p.x, p.y, p.size, p.rotation, p.opacity, p.hue);
      else if (p.type === "heart") drawHeart(p.x, p.y, p.size, p.opacity);
      else drawPaw(p.x, p.y, p.size, p.opacity);
    }
    requestAnimationFrame(animateParticles);
  }

  function burstHearts() {
    for (let i = 0; i < 20; i++) {
      setTimeout(() => {
        particles.push({
          ...createParticle(false),
          x: window.innerWidth / 2 + (Math.random() - 0.5) * 200,
          y: window.innerHeight / 2 + (Math.random() - 0.5) * 100,
          speedY: -1 - Math.random() * 2,
          speedX: (Math.random() - 0.5) * 2,
          size: 12 + Math.random() * 16,
          opacity: 0.6 + Math.random() * 0.4,
          type: Math.random() > 0.3 ? "heart" : "petal",
        });
      }, i * 40);
    }
  }

  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }

  function isAskStepActive() {
    return !stepAsk.classList.contains("hidden");
  }

  function getViewportBounds() {
    const btnW = btnNo.offsetWidth;
    const btnH = btnNo.offsetHeight;
    return {
      minX: EDGE_PAD,
      minY: EDGE_PAD,
      maxX: Math.max(EDGE_PAD, window.innerWidth - btnW - EDGE_PAD),
      maxY: Math.max(EDGE_PAD, window.innerHeight - btnH - EDGE_PAD),
      btnW,
      btnH,
    };
  }

  function clampNoToViewport() {
    const b = getViewportBounds();
    noPos.x = clamp(noPos.x, b.minX, b.maxX);
    noPos.y = clamp(noPos.y, b.minY, b.maxY);
  }

  function applyNoPosition() {
    btnNo.style.left = `${noPos.x}px`;
    btnNo.style.top = `${noPos.y}px`;
  }

  function setNoButtonVisible(visible) {
    btnNo.classList.toggle("is-offscreen", !visible);
  }

  function placeNoButtonDefault() {
    const anchorRect = noAnchor.getBoundingClientRect();

    noPos.x = anchorRect.left;
    noPos.y = anchorRect.top + (anchorRect.height - btnNo.offsetHeight) / 2;

    noVel.x = 0;
    noVel.y = 0;
    clampNoToViewport();
    homePos.x = noPos.x;
    homePos.y = noPos.y;
    applyNoPosition();

    lastPointer.x = -99999;
    lastPointer.y = -99999;
  }

  function pointerDistanceToNo(pointerX, pointerY) {
    const { btnW, btnH } = getViewportBounds();
    const cx = noPos.x + btnW / 2;
    const cy = noPos.y + btnH / 2;
    return Math.hypot(pointerX - cx, pointerY - cy);
  }

  function returnNoHome() {
    const dx = homePos.x - noPos.x;
    const dy = homePos.y - noPos.y;
    const dist = Math.hypot(dx, dy);

    btnNo.classList.remove("is-fleeing");
    noVel.x = 0;
    noVel.y = 0;

    if (dist < 0.5) {
      noPos.x = homePos.x;
      noPos.y = homePos.y;
      return;
    }

    noPos.x += dx * 0.18;
    noPos.y += dy * 0.18;
    clampNoToViewport();
  }

  function fleeFromPointer(pointerX, pointerY) {
    const { btnW, btnH } = getViewportBounds();
    const cx = noPos.x + btnW / 2;
    const cy = noPos.y + btnH / 2;
    const dist = Math.hypot(pointerX - cx, pointerY - cy);

    if (dist > DODGE_RADIUS) return false;

    btnNo.classList.add("is-fleeing");

    const closeness = 1 - dist / DODGE_RADIUS;
    let fx = (cx - pointerX) / (dist || 1);
    let fy = (cy - pointerY) / (dist || 1);

    if (dist < 14) {
      const angle = Math.atan2(cy - window.innerHeight / 2, cx - window.innerWidth / 2);
      fx = Math.cos(angle);
      fy = Math.sin(angle);
    }

    const push = 2 + closeness * 4;
    noVel.x += fx * push;
    noVel.y += fy * push;
    return true;
  }

  function tickNoButton() {
    if (isAskStepActive()) {
      const dist = pointerDistanceToNo(lastPointer.x, lastPointer.y);

      if (dist > DODGE_RADIUS) {
        returnNoHome();
      } else {
        fleeFromPointer(lastPointer.x, lastPointer.y);

        noVel.x *= FRICTION;
        noVel.y *= FRICTION;

        const speed = Math.hypot(noVel.x, noVel.y);
        if (speed > MAX_SPEED) {
          noVel.x = (noVel.x / speed) * MAX_SPEED;
          noVel.y = (noVel.y / speed) * MAX_SPEED;
        }

        noPos.x += noVel.x;
        noPos.y += noVel.y;

        const b = getViewportBounds();

        if (noPos.x <= b.minX) {
          noPos.x = b.minX;
          noVel.x = Math.abs(noVel.x) * 0.5;
        }
        if (noPos.x >= b.maxX) {
          noPos.x = b.maxX;
          noVel.x = -Math.abs(noVel.x) * 0.5;
        }
        if (noPos.y <= b.minY) {
          noPos.y = b.minY;
          noVel.y = Math.abs(noVel.y) * 0.5;
        }
        if (noPos.y >= b.maxY) {
          noPos.y = b.maxY;
          noVel.y = -Math.abs(noVel.y) * 0.5;
        }
      }

      applyNoPosition();
    }

    requestAnimationFrame(tickNoButton);
  }

  function trackPointer(x, y) {
    lastPointer.x = x;
    lastPointer.y = y;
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

    if (stepId === "step-ask") {
      setNoButtonVisible(true);
      placeNoButtonDefault();
    } else {
      setNoButtonVisible(false);
    }
  }

  function formatDate(dateStr) {
    if (!dateStr) return "";
    const d = new Date(dateStr + "T12:00:00");
    return d.toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
    });
  }

  function updateFinalScreen() {
    const time = dateState.time || "6:00 PM";
    finalMessage.innerHTML = `
خوشحالم که نه نگفتی! ساعت<br>
<span dir="ltr">${time}</span>
<br>
🚗.آماده باش، دارم میام دنبالت
`;

    const parts = [];
    if (dateState.date) parts.push(formatDate(dateState.date));
    if (dateState.food) parts.push(`we're getting ${dateState.food} 🍽️`);

    if (parts.length) {
      finalDetail.textContent = parts.join(" · ");
      finalDetail.classList.remove("hidden");
    }
  }

  document.querySelectorAll("[data-next]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const stepId = btn.getAttribute("data-next");
      if (stepId === "step-react") burstHearts();
      showStep(stepId);
    });
  });

  scheduleForm.addEventListener("submit", (e) => {
    e.preventDefault();
    dateState.date = document.getElementById("date-pick").value;
    dateState.time = document.getElementById("time-pick").value;
    showStep("step-food");
  });

  document.querySelectorAll(".food-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".food-btn").forEach((b) => b.classList.remove("is-selected"));
      btn.classList.add("is-selected");
      dateState.food = btn.getAttribute("data-food");
      updateFinalScreen();
      setTimeout(() => {
        showStep("step-final");
        burstHearts();
      }, 450);
    });
  });

  btnNo.addEventListener("click", (e) => {
    e.preventDefault();
    trackPointer(e.clientX, e.clientY);
    noVel.x += (Math.random() - 0.5) * 8;
    noVel.y += (Math.random() - 0.5) * 8;
  });

  document.addEventListener("mousemove", (e) => {
    if (isAskStepActive()) trackPointer(e.clientX, e.clientY);
  });

  document.addEventListener(
    "touchmove",
    (e) => {
      if (e.touches[0] && isAskStepActive()) {
        trackPointer(e.touches[0].clientX, e.touches[0].clientY);
      }
    },
    { passive: true }
  );

  btnNo.addEventListener(
    "touchstart",
    (e) => {
      e.preventDefault();
      if (e.touches[0]) trackPointer(e.touches[0].clientX, e.touches[0].clientY);
      noVel.x += 6;
      noVel.y += (Math.random() - 0.5) * 6;
    },
    { passive: false }
  );

  window.addEventListener("resize", () => {
    resizeCanvas();
    if (isAskStepActive()) placeNoButtonDefault();
    else clampNoToViewport();
    applyNoPosition();
  });

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  document.getElementById("date-pick").min = tomorrow.toISOString().split("T")[0];

  function initNoButtonPlacement() {
    setNoButtonVisible(true);
    noAnchor.style.width = `${btnNo.offsetWidth}px`;
    noAnchor.style.height = `${btnNo.offsetHeight}px`;
    placeNoButtonDefault();
  }

  resizeCanvas();
  animateParticles();
  setNoButtonVisible(false);
  requestAnimationFrame(() => {
    requestAnimationFrame(initNoButtonPlacement);
  });
  window.addEventListener("load", initNoButtonPlacement);
  tickNoButton();
})();

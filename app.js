/**
 * Cấu hình nhanh đường dẫn trang web
 * Bạn có thể đổi sang tên miền riêng của mình tại đây
 */
const SITE_CONFIG = {
  homeUrl: "https://kivoshop.xyz/",
  pricingUrl: "https://kivoshop.xyz/#pricing",
  downloadUrl: "https://kivoshop.xyz/Free.mobileconfig",
  updateDnsUrl: "https://kivoshop.xyz/?tai-dns=1",
};

const TOTAL_STEPS = 18;
const STORAGE_KEY_DONE = "locket_dns_done_steps_v2";
const STORAGE_KEY_THEME = "locket_dns_theme_v1";

document.addEventListener("DOMContentLoaded", () => {
  applySiteConfig();
  initTheme();
  initTetBlossoms();
  initGuideTabs();
  initProgressAndSteps();
  initPhaseObserver();
  initViewMode();
  initLightbox();
  initCopyLink();
  initScrollTop();
  initTour();
});

/* =========================================
   1. Apply Configurable Links
========================================= */
function applySiteConfig() {
  document.querySelectorAll("[data-config-link]").forEach((el) => {
    const key = el.getAttribute("data-config-link");
    if (key && SITE_CONFIG[key]) {
      el.setAttribute("href", SITE_CONFIG[key]);
    }
  });
}

/* =========================================
   2. Dark / Light Theme
========================================= */
function initTheme() {
  const toggleBtn = document.getElementById("theme-toggle");
  const metaTheme = document.getElementById("meta-theme-color");
  const saved = localStorage.getItem(STORAGE_KEY_THEME);

  const setTheme = (theme) => {
    if (theme === "dark") {
      document.documentElement.setAttribute("data-theme", "dark");
      if (metaTheme) metaTheme.setAttribute("content", "#13100C");
    } else {
      document.documentElement.removeAttribute("data-theme");
      if (metaTheme) metaTheme.setAttribute("content", "#FFFBF1");
    }
    localStorage.setItem(STORAGE_KEY_THEME, theme);
  };

  if (saved) {
    setTheme(saved);
  }

  toggleBtn?.addEventListener("click", () => {
    const isDark = document.documentElement.getAttribute("data-theme") === "dark";
    setTheme(isDark ? "light" : "dark");
  });
}

/* =========================================
   2b. Main 2-Tab Switcher (Install vs Update DNS)
========================================= */
let switchGuideTabFn = null;

function populateUpdateSteps() {
  const container = document.getElementById("update-steps-flow");
  const installFlow = document.getElementById("steps-flow");
  const completionCard = document.querySelector("#panel-install .completion-card");
  if (!container || !installFlow || container.childElementCount > 0) return;

  for (let i = 2; i <= TOTAL_STEPS; i++) {
    // Insert phase divider headers before Step 6 and Step 15
    if (i === 6) {
      const p2 = document.getElementById("phase-2");
      if (p2) {
        const p2Clone = p2.cloneNode(true);
        p2Clone.removeAttribute("id");
        p2Clone.removeAttribute("data-phase-section");
        container.appendChild(p2Clone);
      }
    }
    if (i === 15) {
      const p3 = document.getElementById("phase-3");
      if (p3) {
        const p3Clone = p3.cloneNode(true);
        p3Clone.removeAttribute("id");
        p3Clone.removeAttribute("data-phase-section");
        container.appendChild(p3Clone);
      }
    }

    const stepEl = document.getElementById(`step-${i}`);
    if (stepEl) {
      const clone = stepEl.cloneNode(true);
      clone.id = `u-step-${i}`;
      container.appendChild(clone);
    }
  }

  if (completionCard) {
    const doneClone = completionCard.cloneNode(true);
    const doneHeading = doneClone.querySelector("#done-title");
    if (doneHeading) doneHeading.removeAttribute("id");
    doneClone.removeAttribute("aria-labelledby");
    container.appendChild(doneClone);
  }
}

function initGuideTabs() {
  populateUpdateSteps();

  const tabs = document.querySelectorAll("[data-guide-tab]");
  const panels = document.querySelectorAll("[data-guide-panel]");
  const progressBar = document.getElementById("progress-bar-wrap");

  if (!tabs.length || !panels.length) return;

  function setTab(tabName, options = {}) {
    const target = tabName === "update" ? "update" : "install";
    tabs.forEach((btn) => {
      const isMatch = btn.getAttribute("data-guide-tab") === target;
      btn.classList.toggle("active", isMatch);
      btn.setAttribute("aria-selected", String(isMatch));
    });
    panels.forEach((panel) => {
      panel.hidden = panel.getAttribute("data-guide-panel") !== target;
    });
    if (progressBar) {
      progressBar.hidden = target !== "install";
    }
    if (options.scrollToTop) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  switchGuideTabFn = setTab;

  tabs.forEach((btn) => {
    btn.addEventListener("click", () => {
      setTab(btn.getAttribute("data-guide-tab"));
    });
  });

  // Navbar / footer links pointing to #update-dns switch directly to Tab 2
  document.querySelectorAll('a[href="#update-dns"]').forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      setTab("update", { scrollToTop: true });
    });
  });

  // Phase links switch back to Install tab if currently on Update tab
  document.querySelectorAll('a[href^="#phase-"]').forEach((link) => {
    link.addEventListener("click", () => {
      setTab("install");
    });
  });

  // Auto-open Update tab if URL hash is #update-dns
  if (window.location.hash === "#update-dns") {
    setTab("update");
  }
}

/* =========================================
   3. Step Progress Checklist (localStorage)
========================================= */
let completedSteps = new Set();

function loadCompletedSteps() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_DONE);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return new Set(parsed.filter((n) => Number.isInteger(n) && n >= 1 && n <= TOTAL_STEPS));
    }
  } catch {
    // ignore storage errors
  }
  return new Set();
}

function saveCompletedSteps() {
  try {
    localStorage.setItem(STORAGE_KEY_DONE, JSON.stringify([...completedSteps]));
  } catch {
    // ignore storage errors
  }
}

function initProgressAndSteps() {
  completedSteps = loadCompletedSteps();
  const resetBtn = document.getElementById("reset-progress");

  document.querySelectorAll("[data-toggle-step]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const stepNum = Number(btn.getAttribute("data-toggle-step"));
      const wasAllDone = completedSteps.size === TOTAL_STEPS;

      if (completedSteps.has(stepNum)) {
        completedSteps.delete(stepNum);
      } else {
        completedSteps.add(stepNum);
      }

      saveCompletedSteps();
      renderProgressUI();

      if (!wasAllDone && completedSteps.size === TOTAL_STEPS) {
        showToast("Tuyệt vời! Bạn đã hoàn thành đủ 18/18 bước!");
        launchConfetti();
      }
    });
  });

  resetBtn?.addEventListener("click", () => {
    completedSteps.clear();
    saveCompletedSteps();
    renderProgressUI();
    showToast("Đã đặt lại tiến độ hướng dẫn.");
  });

  renderProgressUI();
}

function renderProgressUI() {
  const countEl = document.getElementById("progress-count");
  const fillEl = document.getElementById("progress-fill");
  const resetBtn = document.getElementById("reset-progress");

  const doneCount = completedSteps.size;
  const pct = Math.round((doneCount / TOTAL_STEPS) * 100);

  if (countEl) countEl.textContent = `${doneCount}/${TOTAL_STEPS}`;
  if (fillEl) {
    fillEl.style.width = `${pct}%`;
    fillEl.classList.toggle("complete", doneCount === TOTAL_STEPS);
  }
  if (resetBtn) resetBtn.hidden = doneCount === 0;

  document.querySelectorAll(".step-card").forEach((card) => {
    const stepNum = Number(card.getAttribute("data-step"));
    const isDone = completedSteps.has(stepNum);
    card.classList.toggle("is-done", isDone);

    const btn = card.querySelector("[data-toggle-step]");
    if (btn) {
      btn.setAttribute("aria-pressed", String(isDone));
      const label = btn.querySelector(".done-label");
      if (label) {
        label.textContent = isDone ? "Đã hoàn thành" : "Đánh dấu đã xong";
      }
    }
  });

  // Update focus dots if rendered
  document.querySelectorAll(".focus-dot").forEach((dot) => {
    const stepNum = Number(dot.getAttribute("data-focus-step"));
    dot.classList.toggle("done", completedSteps.has(stepNum));
  });
}

/* =========================================
   4. Sticky Phase Active Highlight on Scroll
========================================= */
function initPhaseObserver() {
  const pills = document.querySelectorAll(".phase-pill");
  const cards = document.querySelectorAll("#steps-flow .step-card");

  if (!("IntersectionObserver" in window) || !cards.length) return;

  const setActivePhase = (phase) => {
    pills.forEach((pill) => {
      pill.classList.toggle("active", pill.getAttribute("data-phase") === String(phase));
    });
  };

  const observer = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((e) => e.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (visible.length > 0) {
        const phase = visible[0].target.getAttribute("data-phase");
        if (phase) setActivePhase(phase);
      }
    },
    { rootMargin: "-25% 0px -60% 0px", threshold: 0.05 }
  );

  cards.forEach((card) => observer.observe(card));
}

/* =========================================
   5. View Mode Switcher (All vs Focus Mode)
========================================= */
function initViewMode() {
  const stepsFlow = document.getElementById("steps-flow");
  const focusNav = document.getElementById("focus-nav");
  const focusDots = document.getElementById("focus-dots");
  const prevBtn = document.getElementById("focus-prev");
  const nextBtn = document.getElementById("focus-next");
  const viewButtons = document.querySelectorAll(".view-btn");

  let currentMode = "all";
  let activeStep = 1;

  // Build 1..18 step selector dots
  if (focusDots) {
    for (let i = 1; i <= TOTAL_STEPS; i++) {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.className = "focus-dot";
      dot.textContent = String(i);
      dot.setAttribute("data-focus-step", String(i));
      dot.setAttribute("aria-label", `Đi tới Bước ${i}`);
      dot.addEventListener("click", () => goToFocusStep(i));
      focusDots.appendChild(dot);
    }
  }

  function goToFocusStep(stepNum) {
    activeStep = Math.min(TOTAL_STEPS, Math.max(1, stepNum));
    stepsFlow?.querySelectorAll(".step-card").forEach((card) => {
      const num = Number(card.getAttribute("data-step"));
      card.classList.toggle("focus-active", num === activeStep);
    });
    document.querySelectorAll(".focus-dot").forEach((dot) => {
      const num = Number(dot.getAttribute("data-focus-step"));
      dot.classList.toggle("active", num === activeStep);
    });
    if (prevBtn) prevBtn.disabled = activeStep === 1;
    if (nextBtn) nextBtn.disabled = activeStep === TOTAL_STEPS;

    // Highlight matching phase pill
    const activeCard = document.querySelector(`.step-card[data-step="${activeStep}"]`);
    const phase = activeCard?.getAttribute("data-phase");
    if (phase) {
      document.querySelectorAll(".phase-pill").forEach((pill) => {
        pill.classList.toggle("active", pill.getAttribute("data-phase") === phase);
      });
    }
  }

  function setMode(mode) {
    currentMode = mode;
    const isFocus = mode === "focus";

    stepsFlow?.classList.toggle("focus-mode", isFocus);
    if (focusNav) focusNav.hidden = !isFocus;

    viewButtons.forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-view") === mode);
    });

    if (isFocus) {
      // Jump to first incomplete step, or step 1 if all done
      let firstUndone = 1;
      for (let i = 1; i <= TOTAL_STEPS; i++) {
        if (!completedSteps.has(i)) {
          firstUndone = i;
          break;
        }
      }
      goToFocusStep(firstUndone);
      renderProgressUI();
    }
  }

  viewButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      setMode(btn.getAttribute("data-view") || "all");
    });
  });

  prevBtn?.addEventListener("click", () => goToFocusStep(activeStep - 1));
  nextBtn?.addEventListener("click", () => goToFocusStep(activeStep + 1));

  // If clicking a phase pill while in focus mode, jump to that phase's first step
  document.querySelectorAll(".phase-pill, .roadmap-item").forEach((link) => {
    link.addEventListener("click", (e) => {
      if (currentMode !== "focus") return;
      const href = link.getAttribute("href");
      if (href === "#phase-1") { e.preventDefault(); goToFocusStep(1); }
      if (href === "#phase-2") { e.preventDefault(); goToFocusStep(6); }
      if (href === "#phase-3") { e.preventDefault(); goToFocusStep(15); }
    });
  });
}

/* =========================================
   6. Lightbox Image Zoom
========================================= */
function initLightbox() {
  const lightbox = document.getElementById("lightbox");
  const lbImg = document.getElementById("lightbox-img");
  const lbBadge = document.getElementById("lightbox-badge");
  const lbTitle = document.getElementById("lightbox-title");
  const lbPrev = document.getElementById("lightbox-prev");
  const lbNext = document.getElementById("lightbox-next");

  let currentStep = 1;

  function showStepImage(stepNum) {
    currentStep = ((stepNum - 1 + TOTAL_STEPS) % TOTAL_STEPS) + 1;
    const card = document.querySelector(`.step-card[data-step="${currentStep}"]`);
    if (!card || !lbImg) return;

    const img = card.querySelector(".step-img");
    const hint = card.querySelector(".step-title-hint");

    lbImg.src = img?.getAttribute("src") || "";
    lbImg.alt = img?.getAttribute("alt") || `Bước ${currentStep}`;
    if (lbBadge) lbBadge.textContent = `Bước ${currentStep} / ${TOTAL_STEPS}`;
    if (lbTitle) lbTitle.textContent = hint?.textContent || "";
  }

  function openLightbox(stepNum) {
    if (!lightbox) return;
    showStepImage(stepNum);
    lightbox.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.hidden = true;
    document.body.style.overflow = "";
  }

  document.querySelectorAll("[data-zoom-step]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const stepNum = Number(btn.getAttribute("data-zoom-step"));
      openLightbox(stepNum);
    });
  });

  document.querySelectorAll("[data-lightbox-close]").forEach((el) => {
    el.addEventListener("click", closeLightbox);
  });

  lbPrev?.addEventListener("click", () => showStepImage(currentStep - 1));
  lbNext?.addEventListener("click", () => showStepImage(currentStep + 1));

  document.addEventListener("keydown", (e) => {
    if (!lightbox || lightbox.hidden) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowLeft") showStepImage(currentStep - 1);
    if (e.key === "ArrowRight") showStepImage(currentStep + 1);
  });
}

/* =========================================
   7. Copy Link for Safari
========================================= */
function initCopyLink() {
  async function copyText(text, successMsg) {
    try {
      await navigator.clipboard.writeText(text);
      showToast(successMsg);
    } catch {
      const temp = document.createElement("input");
      temp.value = text;
      document.body.appendChild(temp);
      temp.select();
      document.execCommand("copy");
      document.body.removeChild(temp);
      showToast(successMsg);
    }
  }

  const copyBtn = document.getElementById("copy-link-btn");
  copyBtn?.addEventListener("click", () => {
    const urlToCopy = window.location.protocol.startsWith("http")
      ? window.location.href
      : SITE_CONFIG.homeUrl;
    copyText(urlToCopy, "Đã sao chép đường dẫn! Hãy dán vào Safari trên iPhone.");
  });

  const copyUpdateBtn = document.getElementById("copy-update-dns-btn");
  copyUpdateBtn?.addEventListener("click", () => {
    copyText(
      SITE_CONFIG.updateDnsUrl,
      "Đã sao chép link kivoshop.xyz/?tai-dns=1! Hãy dán vào Safari."
    );
  });
}

/* =========================================
   8. Scroll to Top
========================================= */
function initScrollTop() {
  const btn = document.getElementById("scroll-top");
  if (!btn) return;

  const toggleVisibility = () => {
    btn.classList.toggle("visible", window.scrollY > 380);
  };

  window.addEventListener("scroll", toggleVisibility, { passive: true });
  toggleVisibility();

  btn.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
}

/* =========================================
   9. Toast & Lightweight Confetti
========================================= */
let toastTimer = null;

function showToast(message) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove("show");
  }, 3000);
}

function launchConfetti() {
  const colors = ["#DC2626", "#FFB000", "#FDE047", "#FB7185", "#FFF7ED"];
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:120;";
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  document.body.appendChild(canvas);

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    canvas.remove();
    return;
  }

  const pieces = Array.from({ length: 70 }, () => ({
    x: Math.random() * canvas.width,
    y: -20 - Math.random() * 140,
    w: 7 + Math.random() * 6,
    h: 5 + Math.random() * 5,
    vx: (Math.random() - 0.5) * 4,
    vy: 3 + Math.random() * 4.5,
    rot: Math.random() * Math.PI * 2,
    vrot: (Math.random() - 0.5) * 0.2,
    color: colors[Math.floor(Math.random() * colors.length)],
  }));

  let frame = 0;
  function tick() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    pieces.forEach((p) => {
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vrot;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    });
    frame++;
    if (frame < 130) {
      requestAnimationFrame(tick);
    } else {
      canvas.remove();
    }
  }
  requestAnimationFrame(tick);
}


/* =========================================
   10. Tết Nguyên Đán Falling Hoa Mai & Hoa Đào
========================================= */
function initTetBlossoms() {
  const canvas = document.getElementById("tet-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  let rafId = null;
  let petals = [];

  const palette = [
    { fill: "#FFB703", stroke: "#E08E00" }, // Hoa mai vàng đậm
    { fill: "#FFD166", stroke: "#EAB308" }, // Hoa mai vàng nhạt
    { fill: "#FB7185", stroke: "#E11D48" }, // Hoa đào hồng thắm
    { fill: "#FDA4AF", stroke: "#F43F5E" }, // Hoa đào hồng phớt
  ];

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function createPetals() {
    const count = window.innerWidth < 768 ? 24 : 42;
    petals = Array.from({ length: count }, () => {
      const color = palette[Math.floor(Math.random() * palette.length)];
      return {
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        size: 4.5 + Math.random() * 5.2,
        vy: 0.55 + Math.random() * 1.05,
        vx: (Math.random() - 0.5) * 0.45,
        phase: Math.random() * Math.PI * 2,
        sway: 0.45 + Math.random() * 0.75,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.035,
        flip: Math.random() * Math.PI * 2,
        vflip: 0.02 + Math.random() * 0.03,
        alpha: 0.58 + Math.random() * 0.36,
        fill: color.fill,
        stroke: color.stroke,
        sparkle: Math.random() < 0.16,
      };
    });
  }

  function draw() {
    if (document.hidden) {
      rafId = null;
      return;
    }

    const w = window.innerWidth;
    const h = window.innerHeight;
    ctx.clearRect(0, 0, w, h);

    for (let i = 0; i < petals.length; i++) {
      const p = petals[i];
      p.phase += 0.016;
      p.rot += p.vrot;
      p.flip += p.vflip;
      p.x += p.vx + Math.sin(p.phase) * p.sway;
      p.y += p.vy;

      if (p.y > h + 14) {
        p.y = -14;
        p.x = Math.random() * w;
      }
      if (p.x > w + 14) p.x = -14;
      if (p.x < -14) p.x = w + 14;

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.globalAlpha = p.alpha;

      if (p.sparkle) {
        ctx.fillStyle = "#F59E0B";
        ctx.beginPath();
        ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.rotate(p.rot);
        ctx.scale(1, 0.45 + 0.55 * Math.abs(Math.cos(p.flip)));
        ctx.beginPath();
        ctx.moveTo(0, -p.size);
        ctx.bezierCurveTo(p.size * 0.85, -p.size * 0.45, p.size * 0.75, p.size * 0.65, 0, p.size);
        ctx.bezierCurveTo(-p.size * 0.75, p.size * 0.65, -p.size * 0.85, -p.size * 0.45, 0, -p.size);
        ctx.fillStyle = p.fill;
        ctx.fill();
        ctx.lineWidth = 0.6;
        ctx.strokeStyle = p.stroke;
        ctx.stroke();
      }
      ctx.restore();
    }

    rafId = requestAnimationFrame(draw);
  }

  function start() {
    if (!rafId && !document.hidden) {
      rafId = requestAnimationFrame(draw);
    }
  }

  resize();
  createPetals();
  start();

  window.addEventListener("resize", () => {
    resize();
    createPetals();
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    } else {
      start();
    }
  });
}


/* =========================================
   11. Interactive Spotlight Website Tour
========================================= */
function initTour() {
  const startBtn = document.getElementById("start-tour-btn");
  const root = document.getElementById("tour-root");
  const backdrop = document.getElementById("tour-backdrop");
  const spotlight = document.getElementById("tour-spotlight");
  const popover = document.getElementById("tour-popover");
  const arrow = document.getElementById("tour-arrow");
  const titleEl = document.getElementById("tour-title");
  const descEl = document.getElementById("tour-desc");
  const counterEl = document.getElementById("tour-counter");
  const prevBtn = document.getElementById("tour-prev");
  const nextBtn = document.getElementById("tour-next");
  const closeBtn = document.getElementById("tour-close");

  if (!startBtn || !root || !spotlight || !popover) return;

  const tourSteps = [
    {
      selector: "#guide-tabs",
      tab: "install",
      title: "Bước 1 · Chọn Cài DNS mới hoặc Cập nhật DNS",
      desc: "Trang chia rõ 2 mục ngay đầu trang: “Cài DNS mới” (18 bước cho khách mới) và “Xóa cũ & Cập nhật DNS” (3 bước gọn cho khách đã cài trước).",
      pad: 8,
    },
    {
      selector: ".progress-bar-wrap",
      tab: "install",
      title: "Bước 2 · Chuyển nhanh giai đoạn & tiến độ",
      desc: "Bấm vào 3 giai đoạn (Tải hồ sơ · Cài DNS · Tin cậy) để nhảy tới đúng mục cần xem và theo dõi số bước bạn đã làm xong.",
      pad: 6,
    },
    {
      selector: ".view-switch",
      tab: "install",
      title: "Bước 3 · Đổi chế độ xem hướng dẫn",
      desc: "Chọn “Xem tất cả (18 bước)” để cuộn mượt toàn bộ, hoặc “Từng bước một” để tập trung làm từng thao tác gọn gàng trên điện thoại.",
      pad: 8,
    },
    {
      selector: "#step-1 .phone-frame",
      tab: "install",
      title: "Bước 4 · Nhấn vào ảnh để phóng to",
      desc: "Mỗi bước đều có ảnh chụp iPhone thực tế. Bấm trực tiếp vào ảnh để phóng to toàn màn hình cho dễ nhìn từng nút bấm.",
      pad: 8,
    },
    {
      selector: "#step-1 .done-toggle",
      tab: "install",
      title: "Bước 5 · Đánh dấu bước đã làm xong",
      desc: "Làm xong bước nào, bấm nút này để tích xanh lưu tiến độ (tự nhớ kể cả khi đóng trình duyệt) để không bị nhầm bước.",
      pad: 8,
    },
    {
      selector: "#update-dns .update-dns-card",
      tab: "update",
      title: "Bước 6 · Mục Xóa DNS cũ & Cập nhật DNS mới",
      desc: "Khi chọn tab Cập nhật DNS, bạn sẽ thấy ngay 3 bước xóa DNS cũ, nút mở/sao chép link kivoshop.xyz/?tai-dns=1 và nút nhảy thẳng tới Bước 2 → Bước 18.",
      pad: 8,
    },
  ];

  let active = false;
  let idx = 0;
  let scrollTimer = null;

  function ensureAllViewMode() {
    const allBtn = document.querySelector('.view-btn[data-view="all"]');
    const flow = document.getElementById("steps-flow");
    if (flow?.classList.contains("focus-mode") && allBtn) {
      allBtn.click();
    }
  }

  function positionCurrent() {
    if (!active) return;
    const step = tourSteps[idx];
    const target = document.querySelector(step.selector);
    if (!target) return;

    const rect = target.getBoundingClientRect();
    const pad = step.pad ?? 8;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    const top = Math.max(8, rect.top - pad);
    const left = Math.max(8, rect.left - pad);
    const width = Math.min(vw - left - 8, rect.width + pad * 2);
    const height = Math.min(vh - top - 8, rect.height + pad * 2);

    spotlight.style.top = `${top}px`;
    spotlight.style.left = `${left}px`;
    spotlight.style.width = `${width}px`;
    spotlight.style.height = `${height}px`;

    // Measure popover to decide placement (below or above spotlight)
    const popRect = popover.getBoundingClientRect();
    const popW = popRect.width || 330;
    const popH = popRect.height || 180;
    const gap = 14;

    const spaceBelow = vh - (top + height);
    const spaceAbove = top;
    const placeBottom = spaceBelow >= popH + gap || spaceBelow >= spaceAbove;

    let popTop = placeBottom ? top + height + gap : top - popH - gap;
    popTop = Math.max(12, Math.min(vh - popH - 12, popTop));

    const targetCenterX = left + width / 2;
    let popLeft = targetCenterX - popW / 2;
    popLeft = Math.max(12, Math.min(vw - popW - 12, popLeft));

    popover.setAttribute("data-pos", placeBottom ? "bottom" : "top");
    popover.style.top = `${popTop}px`;
    popover.style.left = `${popLeft}px`;

    if (arrow) {
      const arrowLeft = Math.max(20, Math.min(popW - 32, targetCenterX - popLeft - 6));
      arrow.style.left = `${arrowLeft}px`;
    }
  }

  function showStep(nextIdx) {
    idx = Math.max(0, Math.min(tourSteps.length - 1, nextIdx));
    const step = tourSteps[idx];
    if (step.tab && switchGuideTabFn) {
      switchGuideTabFn(step.tab);
    }
    const target = document.querySelector(step.selector);

    if (titleEl) titleEl.textContent = step.title;
    if (descEl) descEl.textContent = step.desc;
    if (counterEl) counterEl.textContent = `${idx + 1}/${tourSteps.length}`;
    if (prevBtn) prevBtn.disabled = idx === 0;
    if (nextBtn) nextBtn.textContent = idx === tourSteps.length - 1 ? "Hoàn tất" : "Tiếp";

    if (target) {
      const isSticky = step.selector === ".progress-bar-wrap";
      if (isSticky) {
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        target.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      positionCurrent();
      clearTimeout(scrollTimer);
      scrollTimer = setTimeout(positionCurrent, 360);
    }
  }

  function openTour() {
    ensureAllViewMode();
    active = true;
    root.hidden = false;
    showStep(0);
  }

  function closeTour() {
    active = false;
    root.hidden = true;
    clearTimeout(scrollTimer);
  }

  startBtn.addEventListener("click", openTour);
  closeBtn?.addEventListener("click", closeTour);
  backdrop?.addEventListener("click", closeTour);

  prevBtn?.addEventListener("click", () => {
    if (idx > 0) showStep(idx - 1);
  });

  nextBtn?.addEventListener("click", () => {
    if (idx < tourSteps.length - 1) {
      showStep(idx + 1);
    } else {
      closeTour();
    }
  });

  window.addEventListener("scroll", () => {
    if (active) positionCurrent();
  }, { passive: true });

  window.addEventListener("resize", () => {
    if (active) positionCurrent();
  });

  document.addEventListener("keydown", (e) => {
    if (!active) return;
    if (e.key === "Escape") closeTour();
    if (e.key === "ArrowRight") {
      if (idx < tourSteps.length - 1) showStep(idx + 1);
      else closeTour();
    }
    if (e.key === "ArrowLeft" && idx > 0) showStep(idx - 1);
  });
}

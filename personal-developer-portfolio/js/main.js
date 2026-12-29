/**
 * Rashmi Gowda — Personal Developer Portfolio (Vanilla ES6+)
 * Features:
 * - Dark / Light theme persistence
 * - Responsive mobile menu with Esc handling
 * - Smooth active-section navigation tracking
 * - Subtle interactive hero canvas (respects prefers-reduced-motion)
 * - Dynamic project cards, category filtering, show more/less toggle
 * - Accessible Project Detail & Resume Preview modals with focus trapping
 * - Client-side validated contact form with honest mailto draft generation
 */

const PORTFOLIO_CONFIG = {
  contactEmail: "1206rashmigowda@gmail.com",
  // Set to "assets/Rashmi_Gowda_Resume.pdf" once your final PDF resume is uploaded.
  resumePdfUrl: null
};

const INITIAL_VISIBLE_PROJECTS = 6;
let currentFilter = "All";
let showAllProjects = false;
let lastFocusedElement = null;

/* ---------- SVG Artwork Generator for Project Cards ---------- */
function getProjectArtworkSVG(type) {
  const templates = {
    gis: `
      <svg viewBox="0 0 400 180" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice">
        <defs>
          <pattern id="g-gis" width="24" height="24" patternUnits="userSpaceOnUse">
            <path d="M24 0H0v24" fill="none" stroke="currentColor" stroke-opacity="0.14" stroke-width="1"/>
          </pattern>
        </defs>
        <rect width="400" height="180" fill="url(#g-gis)"/>
        <path d="M-10 135 C80 95, 130 140, 210 92 S325 45, 420 75" fill="none" stroke="currentColor" stroke-opacity="0.55" stroke-width="2.5"/>
        <path d="M40 180 C120 110, 195 120, 265 60 S350 20, 390 -5" fill="none" stroke="currentColor" stroke-opacity="0.3" stroke-width="1.5" stroke-dasharray="6 6"/>
        <circle cx="145" cy="116" r="24" fill="currentColor" fill-opacity="0.12" stroke="currentColor" stroke-opacity="0.45"/>
        <circle cx="145" cy="116" r="6" fill="currentColor"/>
        <circle cx="272" cy="64" r="34" fill="currentColor" fill-opacity="0.09" stroke="currentColor" stroke-opacity="0.35"/>
        <circle cx="272" cy="64" r="7" fill="currentColor"/>
        <circle cx="212" cy="92" r="4" fill="currentColor" fill-opacity="0.8"/>
      </svg>`,
    bars: `
      <svg viewBox="0 0 400 180" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice">
        <g stroke="currentColor" stroke-opacity="0.12" stroke-width="1">
          <line x1="0" y1="45" x2="400" y2="45"/><line x1="0" y1="90" x2="400" y2="90"/><line x1="0" y1="135" x2="400" y2="135"/>
        </g>
        <rect x="44" y="98" width="28" height="82" rx="5" fill="currentColor" fill-opacity="0.28"/>
        <rect x="88" y="70" width="28" height="110" rx="5" fill="currentColor" fill-opacity="0.42"/>
        <rect x="132" y="84" width="28" height="96" rx="5" fill="currentColor" fill-opacity="0.32"/>
        <rect x="176" y="48" width="28" height="132" rx="5" fill="currentColor" fill-opacity="0.62"/>
        <rect x="220" y="64" width="28" height="116" rx="5" fill="currentColor" fill-opacity="0.38"/>
        <rect x="264" y="34" width="28" height="146" rx="5" fill="currentColor" fill-opacity="0.72"/>
        <rect x="308" y="56" width="28" height="124" rx="5" fill="currentColor" fill-opacity="0.46"/>
        <polyline points="58,92 102,62 146,78 190,42 234,58 278,28 322,49" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>`,
    wave: `
      <svg viewBox="0 0 400 180" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice">
        <path d="M0 118 Q50 58, 100 108 T200 92 T300 106 T400 72 L400 180 L0 180 Z" fill="currentColor" fill-opacity="0.14"/>
        <path d="M0 118 Q50 58, 100 108 T200 92 T300 106 T400 72" fill="none" stroke="currentColor" stroke-width="2.6"/>
        <path d="M0 138 Q65 92, 130 128 T260 112 T400 98" fill="none" stroke="currentColor" stroke-opacity="0.45" stroke-width="1.8" stroke-dasharray="5 5"/>
        <circle cx="200" cy="92" r="5" fill="currentColor"/>
        <circle cx="300" cy="106" r="5" fill="currentColor"/>
        <circle cx="100" cy="108" r="5" fill="currentColor"/>
      </svg>`,
    corridor: `
      <svg viewBox="0 0 400 180" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice">
        <circle cx="88" cy="112" r="5" fill="currentColor"/>
        <circle cx="205" cy="64" r="6" fill="currentColor"/>
        <circle cx="318" cy="118" r="5" fill="currentColor"/>
        <circle cx="268" cy="138" r="4" fill="currentColor" fill-opacity="0.65"/>
        <circle cx="152" cy="134" r="4" fill="currentColor" fill-opacity="0.65"/>
        <path d="M88 112 Q140 50, 205 64 T318 118" fill="none" stroke="currentColor" stroke-width="2.4" stroke-opacity="0.8"/>
        <path d="M88 112 L152 134 L205 64 L268 138 L318 118" fill="none" stroke="currentColor" stroke-width="1.4" stroke-opacity="0.35" stroke-dasharray="4 4"/>
        <circle cx="205" cy="64" r="22" fill="none" stroke="currentColor" stroke-opacity="0.28"/>
        <circle cx="205" cy="64" r="42" fill="none" stroke="currentColor" stroke-opacity="0.14"/>
      </svg>`,
    nodes: `
      <svg viewBox="0 0 400 180" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice">
        <g stroke="currentColor" stroke-opacity="0.35" stroke-width="1.6">
          <line x1="90" y1="54" x2="200" y2="90"/><line x1="90" y1="130" x2="200" y2="90"/>
          <line x1="200" y1="90" x2="310" y2="54"/><line x1="200" y1="90" x2="310" y2="128"/>
          <line x1="90" y1="54" x2="90" y2="130"/><line x1="310" y1="54" x2="310" y2="128"/>
          <line x1="90" y1="54" x2="200" y2="26"/><line x1="200" y1="26" x2="310" y2="54"/>
        </g>
        <circle cx="200" cy="90" r="22" fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="2"/>
        <circle cx="200" cy="90" r="6" fill="currentColor"/>
        <circle cx="90" cy="54" r="9" fill="currentColor" fill-opacity="0.32" stroke="currentColor"/>
        <circle cx="90" cy="130" r="7" fill="currentColor" fill-opacity="0.32" stroke="currentColor"/>
        <circle cx="310" cy="54" r="9" fill="currentColor" fill-opacity="0.32" stroke="currentColor"/>
        <circle cx="310" cy="128" r="7" fill="currentColor" fill-opacity="0.32" stroke="currentColor"/>
        <circle cx="200" cy="26" r="5" fill="currentColor" fill-opacity="0.7"/>
      </svg>`,
    shield: `
      <svg viewBox="0 0 400 180" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice">
        <path d="M200 22 L258 46 V92 C258 128 232 150 200 162 C168 150 142 128 142 92 V46 Z" fill="currentColor" fill-opacity="0.12" stroke="currentColor" stroke-width="2"/>
        <path d="M200 38 L242 56 V91 C242 118 223 135 200 145 C177 135 158 118 158 91 V56 Z" fill="none" stroke="currentColor" stroke-opacity="0.4" stroke-dasharray="4 4"/>
        <polyline points="182,92 195,105 221,76" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
        <line x1="36" y1="90" x2="128" y2="90" stroke="currentColor" stroke-opacity="0.22" stroke-width="1.5"/>
        <line x1="272" y1="90" x2="364" y2="90" stroke="currentColor" stroke-opacity="0.22" stroke-width="1.5"/>
      </svg>`,
    radar: `
      <svg viewBox="0 0 400 180" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice">
        <g fill="none" stroke="currentColor">
          <circle cx="200" cy="96" r="26" stroke-opacity="0.45"/>
          <circle cx="200" cy="96" r="54" stroke-opacity="0.28"/>
          <circle cx="200" cy="96" r="82" stroke-opacity="0.15"/>
          <line x1="118" y1="96" x2="282" y2="96" stroke-opacity="0.2"/>
          <line x1="200" y1="14" x2="200" y2="178" stroke-opacity="0.2"/>
        </g>
        <path d="M200 96 L262 56" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
        <circle cx="236" cy="73" r="5" fill="currentColor"/>
        <circle cx="164" cy="122" r="4" fill="currentColor" fill-opacity="0.8"/>
        <circle cx="200" cy="96" r="4" fill="currentColor"/>
      </svg>`,
    cube: `
      <svg viewBox="0 0 400 180" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice">
        <polygon points="200,26 266,62 266,126 200,160 134,126 134,62" fill="currentColor" fill-opacity="0.12" stroke="currentColor" stroke-width="2"/>
        <polyline points="134,62 200,98 266,62" fill="none" stroke="currentColor" stroke-width="1.8"/>
        <line x1="200" y1="98" x2="200" y2="160" stroke="currentColor" stroke-width="1.8"/>
        <line x1="233" y1="44" x2="274" y2="22" stroke="currentColor" stroke-width="2" stroke-dasharray="4 3"/>
        <circle cx="274" cy="22" r="4" fill="currentColor"/>
        <line x1="167" y1="112" x2="108" y2="140" stroke="currentColor" stroke-opacity="0.65" stroke-width="1.8" stroke-dasharray="4 3"/>
        <circle cx="108" cy="140" r="3.5" fill="currentColor"/>
      </svg>`,
    terminal: `
      <svg viewBox="0 0 400 180" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice">
        <rect x="64" y="34" width="272" height="118" rx="12" fill="currentColor" fill-opacity="0.08" stroke="currentColor" stroke-opacity="0.45" stroke-width="1.8"/>
        <line x1="64" y1="60" x2="336" y2="60" stroke="currentColor" stroke-opacity="0.28"/>
        <circle cx="84" cy="47" r="4" fill="currentColor" fill-opacity="0.7"/>
        <circle cx="98" cy="47" r="4" fill="currentColor" fill-opacity="0.45"/>
        <circle cx="112" cy="47" r="4" fill="currentColor" fill-opacity="0.25"/>
        <polyline points="92,84 108,96 92,108" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
        <line x1="120" y1="108" x2="188" y2="108" stroke="currentColor" stroke-opacity="0.75" stroke-width="3" stroke-linecap="round"/>
        <line x1="92" y1="128" x2="262" y2="128" stroke="currentColor" stroke-opacity="0.32" stroke-width="3" stroke-linecap="round"/>
      </svg>`,
    map: `
      <svg viewBox="0 0 400 180" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice">
        <g stroke="currentColor" stroke-opacity="0.16" stroke-width="1.4" fill="none">
          <path d="M20 40 H380 M20 88 H380 M20 136 H380"/>
          <path d="M90 10 V170 M190 10 V170 M295 10 V170"/>
        </g>
        <path d="M200 44 C180 44 166 59 166 78 C166 105 200 136 200 136 C200 136 234 105 234 78 C234 59 220 44 200 44 Z" fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="2.2"/>
        <circle cx="200" cy="78" r="10" fill="currentColor"/>
      </svg>`,
    arcs: `
      <svg viewBox="0 0 400 180" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice">
        <path d="M60 128 C120 34, 280 34, 340 128" fill="none" stroke="currentColor" stroke-width="2.4"/>
        <path d="M100 136 C150 66, 250 66, 300 136" fill="none" stroke="currentColor" stroke-opacity="0.5" stroke-width="1.8" stroke-dasharray="5 5"/>
        <circle cx="60" cy="128" r="6" fill="currentColor"/>
        <circle cx="340" cy="128" r="6" fill="currentColor"/>
        <circle cx="200" cy="57" r="7" fill="currentColor"/>
      </svg>`
  };
  return templates[type] || templates.nodes;
}

/* ---------- Escape HTML helper ---------- */
function escapeHTML(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

/* ---------- Theme Toggle ---------- */
function initTheme() {
  const toggleBtn = document.getElementById("theme-toggle");
  const root = document.documentElement;
  const themeMeta = document.querySelector('meta[name="theme-color"]');

  function applyTheme(theme) {
    root.setAttribute("data-theme", theme);
    const isLight = theme === "light";
    toggleBtn.setAttribute("aria-pressed", String(isLight));
    toggleBtn.setAttribute(
      "aria-label",
      isLight ? "Switch to dark theme" : "Switch to light theme"
    );
    if (themeMeta) {
      themeMeta.setAttribute("content", isLight ? "#F8FAFC" : "#060A14");
    }
    try {
      localStorage.setItem("rg-portfolio-theme", theme);
    } catch (e) {}
  }

  applyTheme(root.getAttribute("data-theme") || "dark");

  toggleBtn.addEventListener("click", () => {
    const current = root.getAttribute("data-theme") === "light" ? "light" : "dark";
    applyTheme(current === "dark" ? "light" : "dark");
  });
}

/* ---------- Navigation & Mobile Menu ---------- */
function initNavigation() {
  const header = document.getElementById("site-header");
  const menuToggle = document.getElementById("menu-toggle");
  const mobileMenu = document.getElementById("mobile-menu");
  const mobileLinks = mobileMenu.querySelectorAll("a");
  const desktopLinks = document.querySelectorAll(".nav-link");

  function setMenuOpen(open) {
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.setAttribute(
      "aria-label",
      open ? "Close navigation menu" : "Open navigation menu"
    );
    mobileMenu.hidden = !open;
  }

  menuToggle.addEventListener("click", () => {
    const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
    setMenuOpen(!isOpen);
  });

  mobileLinks.forEach((link) => {
    link.addEventListener("click", () => setMenuOpen(false));
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !mobileMenu.hidden) {
      setMenuOpen(false);
      menuToggle.focus();
    }
  });

  window.addEventListener(
    "scroll",
    () => {
      header.classList.toggle("scrolled", window.scrollY > 12);
    },
    { passive: true }
  );

  // Active nav link highlight using IntersectionObserver
  const navTargets = Array.from(desktopLinks)
    .map((a) => document.querySelector(a.getAttribute("href")))
    .filter(Boolean);

  if ("IntersectionObserver" in window && navTargets.length > 0) {
    const sectionObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.getAttribute("id");
            desktopLinks.forEach((link) => {
              link.classList.toggle(
                "active",
                link.getAttribute("href") === `#${id}`
              );
            });
          }
        });
      },
      { rootMargin: "-30% 0px -55% 0px", threshold: 0 }
    );
    navTargets.forEach((section) => sectionObserver.observe(section));
  }
}

/* ---------- Portrait Graceful Fallback ---------- */
function initPortraitFallback() {
  const img = document.getElementById("hero-portrait");
  const fallback = document.getElementById("portrait-fallback");
  if (!img || !fallback) return;

  img.addEventListener("error", () => {
    img.hidden = true;
    fallback.hidden = false;
  });
}

/* ---------- Subtle Hero Particle Grid Canvas ---------- */
function initHeroCanvas() {
  const canvas = document.getElementById("hero-canvas");
  if (!canvas) return;
  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (prefersReduced) return;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  let width = 0;
  let height = 0;
  let rafId = null;
  const nodes = [];
  const NODE_COUNT = 26;

  function resize() {
    const rect = canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = rect.width;
    height = rect.height;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function seedNodes() {
    nodes.length = 0;
    for (let i = 0; i < NODE_COUNT; i += 1) {
      nodes.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.28,
        vy: (Math.random() - 0.5) * 0.28,
        r: Math.random() * 1.8 + 1
      });
    }
  }

  function draw() {
    const isLight = document.documentElement.getAttribute("data-theme") === "light";
    const dotColor = isLight ? "rgba(2, 132, 199, 0.32)" : "rgba(56, 189, 248, 0.34)";
    const lineRgb = isLight ? "79, 70, 229" : "129, 140, 248";

    ctx.clearRect(0, 0, width, height);

    for (let i = 0; i < nodes.length; i += 1) {
      const n = nodes[i];
      n.x += n.vx;
      n.y += n.vy;

      if (n.x < 0 || n.x > width) n.vx *= -1;
      if (n.y < 0 || n.y > height) n.vy *= -1;

      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
      ctx.fillStyle = dotColor;
      ctx.fill();

      for (let j = i + 1; j < nodes.length; j += 1) {
        const m = nodes[j];
        const dx = n.x - m.x;
        const dy = n.y - m.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 145) {
          const alpha = (1 - dist / 145) * (isLight ? 0.14 : 0.18);
          ctx.beginPath();
          ctx.moveTo(n.x, n.y);
          ctx.lineTo(m.x, m.y);
          ctx.strokeStyle = `rgba(${lineRgb}, ${alpha.toFixed(3)})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }
    }

    rafId = requestAnimationFrame(draw);
  }

  resize();
  seedNodes();
  draw();

  let resizeTimer = null;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      resize();
      seedNodes();
    }, 180);
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden && rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    } else if (!document.hidden && !rafId) {
      draw();
    }
  });
}

/* ---------- Scroll Reveal Animations ---------- */
function initReveal() {
  const els = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window)) {
    els.forEach((el) => el.classList.add("is-visible"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.1, rootMargin: "0px 0px -30px 0px" }
  );

  els.forEach((el) => observer.observe(el));
}

/* ---------- Projects Grid, Filtering & Modal ---------- */
function getFilteredProjects() {
  if (currentFilter === "All") {
    return PORTFOLIO_PROJECTS;
  }
  return PORTFOLIO_PROJECTS.filter((p) => p.categories.includes(currentFilter));
}

function renderProjects() {
  const grid = document.getElementById("projects-grid");
  const toggleBtn = document.getElementById("toggle-all-projects");
  if (!grid || !toggleBtn) return;

  const filtered = getFilteredProjects();
  const shouldCap = currentFilter === "All" && !showAllProjects;
  const visible = shouldCap
    ? filtered.slice(0, INITIAL_VISIBLE_PROJECTS)
    : filtered;

  grid.innerHTML = visible
    .map(
      (project) => `
      <article class="project-card glass is-visible">
        <div class="project-art art-${escapeHTML(project.accent)}">
          ${getProjectArtworkSVG(project.artwork)}
          <span class="project-art-badge">${escapeHTML(project.primaryCategory)}</span>
          ${project.liveUrl ? '<span class="project-live-dot">Live Demo</span>' : ""}
        </div>
        <div class="project-body">
          <p class="project-kicker">${escapeHTML(project.ownership)}</p>
          <h3 class="project-title">${escapeHTML(project.title)}</h3>
          <p class="project-subtitle">${escapeHTML(project.subtitle)}</p>
          <p class="project-desc">${escapeHTML(project.shortDescription)}</p>
          <ul class="pill-list project-stack" aria-label="Technologies used">
            ${project.techStack
              .slice(0, 4)
              .map((tech) => `<li>${escapeHTML(tech)}</li>`)
              .join("")}
            ${
              project.techStack.length > 4
                ? `<li>+${project.techStack.length - 4} more</li>`
                : ""
            }
          </ul>
          <div class="project-actions">
            <button type="button" class="btn btn-primary btn-sm btn-details" data-project-id="${escapeHTML(project.id)}">
              View Details
            </button>
            <a
              href="${escapeHTML(project.githubUrl)}"
              target="_blank"
              rel="noopener noreferrer"
              class="project-link-btn"
              aria-label="${escapeHTML(project.title)} GitHub repository"
            >
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0 0 22 12.017C22 6.484 17.522 2 12 2z" />
              </svg>
              Code
            </a>
            ${
              project.liveUrl
                ? `<a
                    href="${escapeHTML(project.liveUrl)}"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="project-link-btn"
                    aria-label="${escapeHTML(project.title)} live demo"
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <line x1="7" y1="17" x2="17" y2="7"></line>
                      <polyline points="7 7 17 7 17 17"></polyline>
                    </svg>
                    Live
                  </a>`
                : ""
            }
          </div>
        </div>
      </article>
    `
    )
    .join("");

  // Toggle button visibility & label
  if (currentFilter === "All" && filtered.length > INITIAL_VISIBLE_PROJECTS) {
    toggleBtn.hidden = false;
    toggleBtn.textContent = showAllProjects
      ? "Show Featured 6"
      : `Show All ${filtered.length} Projects`;
  } else {
    toggleBtn.hidden = true;
  }

  // Bind View Details buttons
  grid.querySelectorAll("[data-project-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-project-id");
      const found = PORTFOLIO_PROJECTS.find((p) => p.id === id);
      if (found) openProjectModal(found);
    });
  });
}

function initProjects() {
  const filterButtons = document.querySelectorAll(".filter-btn");
  const toggleBtn = document.getElementById("toggle-all-projects");

  filterButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      currentFilter = btn.getAttribute("data-filter") || "All";
      filterButtons.forEach((b) => {
        const active = b === btn;
        b.classList.toggle("active", active);
        b.setAttribute("aria-selected", String(active));
      });
      renderProjects();
    });
  });

  if (toggleBtn) {
    toggleBtn.addEventListener("click", () => {
      showAllProjects = !showAllProjects;
      renderProjects();
      if (!showAllProjects) {
        document.getElementById("projects")?.scrollIntoView({ behavior: "smooth" });
      }
    });
  }

  renderProjects();
}

/* ---------- Accessible Modal Helpers ---------- */
function getFocusableElements(container) {
  return Array.from(
    container.querySelectorAll(
      'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )
  ).filter((el) => !el.hidden && el.offsetParent !== null);
}

function openModal(modalId) {
  const modal = document.getElementById(modalId);
  if (!modal) return;
  lastFocusedElement = document.activeElement;
  modal.hidden = false;
  document.body.classList.add("modal-open");

  const focusables = getFocusableElements(modal);
  if (focusables.length > 0) {
    focusables[0].focus();
  }
}

function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (!modal || modal.hidden) return;
  modal.hidden = true;
  document.body.classList.remove("modal-open");
  if (lastFocusedElement && typeof lastFocusedElement.focus === "function") {
    lastFocusedElement.focus();
  }
}

function initModals() {
  document.querySelectorAll("[data-close-modal]").forEach((btn) => {
    btn.addEventListener("click", () => {
      closeModal(btn.getAttribute("data-close-modal"));
    });
  });

  document.querySelectorAll(".modal-backdrop").forEach((backdrop) => {
    backdrop.addEventListener("click", (event) => {
      if (event.target === backdrop) {
        closeModal(backdrop.id);
      }
    });

    backdrop.addEventListener("keydown", (event) => {
      if (backdrop.hidden) return;
      if (event.key === "Escape") {
        closeModal(backdrop.id);
        return;
      }
      if (event.key === "Tab") {
        const focusables = getFocusableElements(backdrop);
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    });
  });
}

function openProjectModal(project) {
  const artwork = document.getElementById("modal-project-artwork");
  const category = document.getElementById("modal-project-category");
  const ownership = document.getElementById("modal-project-ownership");
  const title = document.getElementById("modal-project-title");
  const subtitle = document.getElementById("modal-project-subtitle");
  const overview = document.getElementById("modal-project-overview");
  const highlights = document.getElementById("modal-project-highlights");
  const stack = document.getElementById("modal-project-stack");
  const actions = document.getElementById("modal-project-actions");

  artwork.className = `modal-artwork art-${project.accent}`;
  artwork.innerHTML = getProjectArtworkSVG(project.artwork);
  category.textContent = project.categories.join(" · ");
  ownership.textContent = `${project.ownership} · ${project.year}`;
  title.textContent = project.title;
  subtitle.textContent = project.subtitle;
  overview.textContent = project.overview;

  highlights.innerHTML = project.highlights
    .map((item) => `<li>${escapeHTML(item)}</li>`)
    .join("");

  stack.innerHTML = project.techStack
    .map((item) => `<li>${escapeHTML(item)}</li>`)
    .join("");

  let actionButtons = `
    <a href="${escapeHTML(project.githubUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">
      View GitHub Repository
    </a>
  `;
  if (project.liveUrl) {
    actionButtons += `
      <a href="${escapeHTML(project.liveUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">
        Open Live Demo
      </a>
    `;
  }
  actionButtons += `
    <button type="button" class="btn btn-ghost btn-sm" id="modal-dismiss-inline">
      Close
    </button>
  `;
  actions.innerHTML = actionButtons;

  document
    .getElementById("modal-dismiss-inline")
    ?.addEventListener("click", () => closeModal("project-modal"));

  openModal("project-modal");
}

/* ---------- Resume Triggers ---------- */
function initResume() {
  const triggers = document.querySelectorAll("[data-resume-trigger]");
  const badge = document.getElementById("resume-slot-badge");
  const ctaLabel = document.getElementById("resume-cta-label");
  const printBtn = document.getElementById("print-resume-btn");

  const hasPdf = Boolean(PORTFOLIO_CONFIG.resumePdfUrl);

  if (hasPdf && badge && ctaLabel) {
    badge.textContent = "Ready to Download";
    badge.classList.add("is-ready");
    ctaLabel.textContent = "Download Resume PDF";
  }

  triggers.forEach((trigger) => {
    trigger.addEventListener("click", () => {
      if (hasPdf) {
        const a = document.createElement("a");
        a.href = PORTFOLIO_CONFIG.resumePdfUrl;
        a.download = "Rashmi_Gowda_Resume.pdf";
        document.body.appendChild(a);
        a.click();
        a.remove();
      } else {
        openModal("resume-modal");
      }
    });
  });

  if (printBtn) {
    printBtn.addEventListener("click", () => {
      window.print();
    });
  }
}

/* ---------- Contact Form Validation & Clipboard Copy ---------- */
function initContact() {
  // Copy buttons
  document.querySelectorAll(".copy-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const value = btn.getAttribute("data-copy");
      if (!value) return;
      try {
        await navigator.clipboard.writeText(value);
        btn.textContent = "Copied!";
        setTimeout(() => {
          btn.textContent = "Copy";
        }, 1800);
      } catch (e) {
        btn.textContent = "Select email";
        setTimeout(() => {
          btn.textContent = "Copy";
        }, 2000);
      }
    });
  });

  // Form validation
  const form = document.getElementById("contact-form");
  const statusEl = document.getElementById("form-status");
  if (!form || !statusEl) return;

  const fields = {
    name: {
      input: document.getElementById("contact-name"),
      error: document.getElementById("error-name"),
      validate: (v) =>
        v.trim().length >= 2 ? "" : "Please enter your name (at least 2 characters)."
    },
    email: {
      input: document.getElementById("contact-email"),
      error: document.getElementById("error-email"),
      validate: (v) =>
        /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())
          ? ""
          : "Please enter a valid email address."
    },
    subject: {
      input: document.getElementById("contact-subject"),
      error: document.getElementById("error-subject"),
      validate: (v) =>
        v.trim().length >= 3
          ? ""
          : "Please provide a brief subject (at least 3 characters)."
    },
    message: {
      input: document.getElementById("contact-message"),
      error: document.getElementById("error-message"),
      validate: (v) =>
        v.trim().length >= 10
          ? ""
          : "Please write a message of at least 10 characters."
    }
  };

  function validateField(key) {
    const { input, error, validate } = fields[key];
    const message = validate(input.value);
    error.textContent = message;
    input.setAttribute("aria-invalid", String(Boolean(message)));
    return !message;
  }

  Object.keys(fields).forEach((key) => {
    fields[key].input.addEventListener("blur", () => validateField(key));
    fields[key].input.addEventListener("input", () => {
      if (fields[key].input.getAttribute("aria-invalid") === "true") {
        validateField(key);
      }
    });
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const keys = Object.keys(fields);
    const results = keys.map((key) => validateField(key));
    const firstInvalidIndex = results.indexOf(false);

    if (firstInvalidIndex !== -1) {
      statusEl.hidden = true;
      fields[keys[firstInvalidIndex]].input.focus();
      return;
    }

    const name = fields.name.input.value.trim();
    const email = fields.email.input.value.trim();
    const subject = fields.subject.input.value.trim();
    const message = fields.message.input.value.trim();

    const bodyText = `Hi Rashmi,\n\n${message}\n\nBest regards,\n${name}\n(${email})`;
    const mailtoHref = `mailto:${PORTFOLIO_CONFIG.contactEmail}?subject=${encodeURIComponent(
      subject
    )}&body=${encodeURIComponent(bodyText)}`;

    statusEl.innerHTML = `
      <p><strong>Message validated.</strong> Because this static site does not run a mail server, click below to open your email app with everything pre-filled.</p>
      <a href="${escapeHTML(mailtoHref)}" class="btn btn-primary btn-sm">Open Email Draft</a>
    `;
    statusEl.hidden = false;
  });
}

/* ---------- Init ---------- */
document.addEventListener("DOMContentLoaded", () => {
  const yearEl = document.getElementById("current-year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  initTheme();
  initNavigation();
  initPortraitFallback();
  initHeroCanvas();
  initReveal();
  initProjects();
  initModals();
  initResume();
  initContact();
});

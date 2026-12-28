// Chains of Fate – Book 1 Reader
// Works both when opened as a local file and when hosted (GitHub Pages, etc.)

const state = {
  chapters: [],
  current: 0,
  theme: localStorage.getItem("theme") || "dark",
  contentMap: {}
};

async function init() {
  applyTheme(state.theme);

  // Prefer embedded data (works on file://)
  if (window.CHAPTERS_DATA && window.CHAPTERS_DATA.chapters) {
    state.chapters = window.CHAPTERS_DATA.chapters;
    state.contentMap = window.CHAPTERS_DATA.content || {};
  } else {
    // Fallback to fetch (for hosted use without the data file)
    try {
      const res = await fetch("chapters.json");
      if (!res.ok) throw new Error("Failed to load chapters.json");
      state.chapters = await res.json();
    } catch (err) {
      document.getElementById("content").innerHTML =
        `<p class="loading">Could not load chapters.<br><br>
         If you opened this file directly from your computer, make sure <code>chapters-data.js</code> is in the same folder.<br>
         For the best experience, serve the folder with a local server or upload it to GitHub Pages.</p>`;
      console.error(err);
      return;
    }
  }

  renderChapterList();
  bindEvents();

  // Load first chapter or hash
  const hash = window.location.hash.slice(1);
  let start = 0;
  if (hash) {
    const idx = state.chapters.findIndex(c =>
      c.file.endsWith(hash) || String(c.id) === hash
    );
    if (idx >= 0) start = idx;
  }
  loadChapter(start);
}

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  state.theme = theme;
  localStorage.setItem("theme", theme);
  const icon = document.querySelector(".theme-icon");
  if (icon) icon.textContent = theme === "dark" ? "☽" : "☀";
}

function renderChapterList() {
  const list = document.getElementById("chapter-list");
  list.innerHTML = state.chapters
    .map((ch, i) => `<a href="#${ch.id}" data-index="${i}">${ch.title}</a>`)
    .join("");
}

async function loadChapter(index) {
  if (index < 0 || index >= state.chapters.length) return;
  state.current = index;
  const ch = state.chapters[index];

  const content = document.getElementById("content");
  content.innerHTML = `<div class="loading">Loading…</div>`;

  let md = null;

  // 1. Try embedded content first
  if (state.contentMap[ch.file]) {
    md = state.contentMap[ch.file];
  } else {
    // 2. Fall back to fetch
    try {
      const res = await fetch(ch.file);
      if (!res.ok) throw new Error(`Failed to load ${ch.file}`);
      md = await res.text();
    } catch (err) {
      content.innerHTML = `<p class="loading">Error loading chapter: ${err.message}</p>`;
      console.error(err);
      updateNav();
      return;
    }
  }

  const html = marked.parse(md);
  content.innerHTML = html;

  updateNav();
  updateActiveLink();
  window.scrollTo({ top: 0, behavior: "smooth" });
  history.replaceState(null, "", `#${ch.id}`);
}

function updateNav() {
  const prev = document.getElementById("prev-btn");
  const next = document.getElementById("next-btn");
  const indicator = document.getElementById("chapter-indicator");

  prev.disabled = state.current <= 0;
  next.disabled = state.current >= state.chapters.length - 1;
  indicator.textContent = `${state.current + 1} of ${state.chapters.length}`;
}

function updateActiveLink() {
  document.querySelectorAll(".chapter-list a").forEach(a => {
    a.classList.toggle("active", Number(a.dataset.index) === state.current);
  });
}

function bindEvents() {
  document.getElementById("theme-toggle").addEventListener("click", () => {
    applyTheme(state.theme === "dark" ? "light" : "dark");
  });

  document.getElementById("sidebar-toggle").addEventListener("click", () => {
    document.getElementById("sidebar").classList.add("open");
  });

  document.getElementById("sidebar-close").addEventListener("click", () => {
    document.getElementById("sidebar").classList.remove("open");
  });

  document.getElementById("chapter-list").addEventListener("click", (e) => {
    const link = e.target.closest("a");
    if (!link) return;
    e.preventDefault();
    const idx = Number(link.dataset.index);
    loadChapter(idx);
    document.getElementById("sidebar").classList.remove("open");
  });

  document.getElementById("prev-btn").addEventListener("click", () => {
    if (state.current > 0) loadChapter(state.current - 1);
  });

  document.getElementById("next-btn").addEventListener("click", () => {
    if (state.current < state.chapters.length - 1) loadChapter(state.current + 1);
  });

  // Keyboard navigation
  document.addEventListener("keydown", (e) => {
    if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
    if (e.key === "ArrowLeft" && state.current > 0) loadChapter(state.current - 1);
    if (e.key === "ArrowRight" && state.current < state.chapters.length - 1) loadChapter(state.current + 1);
  });
}

init();

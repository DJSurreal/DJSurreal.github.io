// Chains of Fate Reader — supports Book 1 and Book 2
// Works both when opened as a local file and when hosted

const state = {
  books: [],
  currentBook: null,
  chapters: [],
  current: 0,
  theme: localStorage.getItem("theme") || "dark",
  contentMap: {}
};

async function init() {
  applyTheme(state.theme);

  // Prefer embedded data (works on file://)
  if (window.CHAPTERS_DATA && window.CHAPTERS_DATA.books) {
    state.books = window.CHAPTERS_DATA.books;
    state.contentMap = window.CHAPTERS_DATA.content || {};
  } else {
    document.getElementById("content").innerHTML =
      `<p class="loading">Could not load book data.<br><br>
       Make sure <code>chapters-data.js</code> is in the same folder.</p>`;
    return;
  }

  // Populate book selector
  const select = document.getElementById("book-select");
  select.innerHTML = state.books
    .map(b => `<option value="${b.id}">${b.title}</option>`)
    .join("");

  // Restore last book or default to first
  const saved = localStorage.getItem("currentBook");
  const startBook = state.books.find(b => b.id === saved) || state.books[0];
  select.value = startBook.id;

  bindEvents();
  switchBook(startBook.id);
}

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  state.theme = theme;
  localStorage.setItem("theme", theme);
  const icon = document.querySelector(".theme-icon");
  if (icon) icon.textContent = theme === "dark" ? "☽" : "☀";
}

function switchBook(bookId) {
  const book = state.books.find(b => b.id === bookId);
  if (!book) return;

  state.currentBook = book;
  state.chapters = book.chapters || [];
  localStorage.setItem("currentBook", bookId);

  document.title = `Chains of Fate – ${book.title}`;
  renderChapterList();

  // Try to restore chapter from hash, otherwise start at 0
  const hash = window.location.hash.slice(1);
  let start = 0;
  if (hash) {
    const parts = hash.split("-");
    if (parts.length >= 2 && parts[0] === bookId) {
      const chId = parseInt(parts[1], 10);
      const idx = state.chapters.findIndex(c => c.id === chId);
      if (idx >= 0) start = idx;
    }
  }
  loadChapter(start);
}

function renderChapterList() {
  const list = document.getElementById("chapter-list");
  list.innerHTML = state.chapters
    .map((ch, i) => `<a href="#${state.currentBook.id}-${ch.id}" data-index="${i}">${ch.title}</a>`)
    .join("");
}

async function loadChapter(index) {
  if (index < 0 || index >= state.chapters.length) return;
  state.current = index;
  const ch = state.chapters[index];

  const content = document.getElementById("content");
  content.innerHTML = `<div class="loading">Loading…</div>`;

  let md = null;

  if (state.contentMap[ch.file]) {
    md = state.contentMap[ch.file];
  } else {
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
  history.replaceState(null, "", `#${state.currentBook.id}-${ch.id}`);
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

  document.getElementById("book-select").addEventListener("change", (e) => {
    switchBook(e.target.value);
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

  document.addEventListener("keydown", (e) => {
    if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA" || e.target.tagName === "SELECT") return;
    if (e.key === "ArrowLeft" && state.current > 0) loadChapter(state.current - 1);
    if (e.key === "ArrowRight" && state.current < state.chapters.length - 1) loadChapter(state.current + 1);
  });
}

init();

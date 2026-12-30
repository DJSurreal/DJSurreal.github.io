// Chains of Fate Reader — supports Book 1 and Book 2
// Local file:// uses embedded data; hosted (GitHub Pages) loads files over the network.
// Chapters are paginated so readers can keep their place.

const state = {
  books: [],
  currentBook: null,
  chapters: [],
  current: 0,
  currentPage: 0,
  pages: [],
  theme: localStorage.getItem("theme") || "dark",
  contentMap: {},
  useEmbedded: false
};

const PROGRESS_KEY = "cof_progress";

function getProgress() {
  try {
    return JSON.parse(localStorage.getItem(PROGRESS_KEY) || "{}");
  } catch {
    return {};
  }
}

function saveProgress() {
  if (!state.currentBook) return;
  const progress = getProgress();
  const key = `${state.currentBook.id}-${state.chapters[state.current]?.id || 0}`;
  progress[key] = state.currentPage;
  progress.last = {
    book: state.currentBook.id,
    chapter: state.current,
    page: state.currentPage
  };
  localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
}

function getSavedPage(bookId, chapterId) {
  const progress = getProgress();
  return progress[`${bookId}-${chapterId}`] || 0;
}

async function init() {
  applyTheme(state.theme);

  const isFile = location.protocol === "file:";

  if (isFile && window.CHAPTERS_DATA && window.CHAPTERS_DATA.books) {
    state.books = window.CHAPTERS_DATA.books;
    state.contentMap = window.CHAPTERS_DATA.content || {};
    state.useEmbedded = true;
  } else {
    try {
      const res = await fetch("books.json");
      if (!res.ok) throw new Error("Could not load books.json");
      state.books = await res.json();

      for (const book of state.books) {
        const chRes = await fetch(book.file);
        if (!chRes.ok) throw new Error("Could not load " + book.file);
        book.chapters = await chRes.json();
      }
    } catch (err) {
      document.getElementById("content").innerHTML =
        `<p class="loading">Could not load book data.<br><br>${err.message}<br><br>
         Make sure all files were uploaded to GitHub and Pages is serving the correct folder.</p>`;
      console.error(err);
      return;
    }
  }

  const select = document.getElementById("book-select");
  select.innerHTML = state.books
    .map(b => `<option value="${b.id}">${b.title}</option>`)
    .join("");

  const saved = localStorage.getItem("currentBook");
  const startBook = state.books.find(b => b.id === saved) || state.books[0];
  select.value = startBook.id;

  bindEvents();
  await switchBook(startBook.id);
}

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  state.theme = theme;
  localStorage.setItem("theme", theme);
  const icon = document.querySelector(".theme-icon");
  if (icon) icon.textContent = theme === "dark" ? "☽" : "☀";
}

async function switchBook(bookId) {
  const book = state.books.find(b => b.id === bookId);
  if (!book) return;

  state.currentBook = book;
  state.chapters = book.chapters || [];
  localStorage.setItem("currentBook", bookId);

  document.title = `Chains of Fate – ${book.title}`;
  renderChapterList();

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
  await loadChapter(start);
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

  if (state.useEmbedded && state.contentMap[ch.file]) {
    md = state.contentMap[ch.file];
  } else {
    try {
      const res = await fetch(ch.file);
      if (!res.ok) throw new Error(`Failed to load ${ch.file} (${res.status})`);
      md = await res.text();
    } catch (err) {
      content.innerHTML = `<p class="loading">Error loading chapter: ${err.message}</p>`;
      console.error(err);
      updateNav();
      return;
    }
  }

  if (typeof marked === "undefined") {
    content.innerHTML = `<p class="loading">Markdown renderer failed to load. Check your internet connection.</p>`;
    return;
  }

  const html = marked.parse(md);
  content.innerHTML = html;

  // Paginate after layout
  requestAnimationFrame(() => {
    paginate();
    // Restore saved page for this chapter
    const savedPage = getSavedPage(state.currentBook.id, ch.id);
    showPage(Math.min(savedPage, Math.max(0, state.pages.length - 1)));
    updateNav();
    updateActiveLink();
    window.scrollTo({ top: 0, behavior: "smooth" });
    history.replaceState(null, "", `#${state.currentBook.id}-${ch.id}`);
  });
}

function paginate() {
  const content = document.getElementById("content");
  const elements = Array.from(content.children).filter(el => el.tagName !== "DIV" || !el.classList.contains("loading"));

  if (!elements.length) {
    state.pages = [[]];
    return;
  }

  // Available height for one page
  const available = window.innerHeight - 72 - 110; // header + nav approx
  const maxHeight = Math.max(280, available);

  state.pages = [];
  let currentPageEls = [];
  let currentHeight = 0;

  // Measure by temporarily placing elements
  const measure = document.createElement("div");
  measure.style.cssText = "position:absolute;visibility:hidden;width:" + content.clientWidth + "px;font-family:inherit;font-size:inherit;line-height:inherit;";
  document.body.appendChild(measure);

  elements.forEach(el => {
    const clone = el.cloneNode(true);
    measure.appendChild(clone);
    const h = measure.offsetHeight;
    measure.removeChild(clone);

    if (currentHeight + h > maxHeight && currentPageEls.length > 0) {
      state.pages.push(currentPageEls);
      currentPageEls = [el];
      currentHeight = h;
    } else {
      currentPageEls.push(el);
      currentHeight += h;
    }
  });

  if (currentPageEls.length) state.pages.push(currentPageEls);
  if (!state.pages.length) state.pages = [elements];

  document.body.removeChild(measure);

  // Wrap into page divs
  content.innerHTML = "";
  state.pages.forEach((els, i) => {
    const page = document.createElement("div");
    page.className = "page" + (i === 0 ? " active" : "");
    els.forEach(el => page.appendChild(el));
    content.appendChild(page);
  });
}

function showPage(n) {
  if (n < 0 || n >= state.pages.length) return;
  state.currentPage = n;

  document.querySelectorAll(".page").forEach((p, i) => {
    p.classList.toggle("active", i === n);
  });

  saveProgress();
  updateNav();
}

function updateNav() {
  const prev = document.getElementById("prev-btn");
  const next = document.getElementById("next-btn");
  const chapterInd = document.getElementById("chapter-indicator");
  const pageInd = document.getElementById("page-indicator");

  const atStart = state.currentPage <= 0 && state.current <= 0;
  const atEnd = state.currentPage >= state.pages.length - 1 && state.current >= state.chapters.length - 1;

  prev.disabled = atStart;
  next.disabled = atEnd;

  chapterInd.textContent = `Chapter ${state.current + 1} of ${state.chapters.length}`;
  pageInd.textContent = state.pages.length > 1
    ? `Page ${state.currentPage + 1} of ${state.pages.length}`
    : "Page 1 of 1";
}

function updateActiveLink() {
  document.querySelectorAll(".chapter-list a").forEach(a => {
    a.classList.toggle("active", Number(a.dataset.index) === state.current);
  });
}

function goPrev() {
  if (state.currentPage > 0) {
    showPage(state.currentPage - 1);
  } else if (state.current > 0) {
    loadChapter(state.current - 1);
  }
}

function goNext() {
  if (state.currentPage < state.pages.length - 1) {
    showPage(state.currentPage + 1);
  } else if (state.current < state.chapters.length - 1) {
    loadChapter(state.current + 1);
  }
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

  document.getElementById("prev-btn").addEventListener("click", goPrev);
  document.getElementById("next-btn").addEventListener("click", goNext);

  document.addEventListener("keydown", (e) => {
    if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA" || e.target.tagName === "SELECT") return;
    if (e.key === "ArrowLeft") goPrev();
    if (e.key === "ArrowRight") goNext();
  });

  // Re-paginate on resize (debounced)
  let resizeTimer;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (state.chapters.length && state.currentBook) {
        loadChapter(state.current);
      }
    }, 250);
  });
}

init();

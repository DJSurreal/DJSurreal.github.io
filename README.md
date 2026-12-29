# Chains of Fate

Static reader for Book 1 and Book 2. Works when opened locally and when hosted on GitHub Pages.

## Features

- Book selector in the header (Book 1 / Book 2)
- Chapter sidebar
- Next / Previous navigation
- Dark theme by default, light mode toggle
- Works offline (all content embedded in `chapters-data.js`)

## File structure

```
index.html
style.css
app.js
chapters-data.js          Embedded content for both books
books.json
chapters-book1.json
chapters-book2.json
chapters/
  book1/                  Book 1 Markdown files
  book2/                  Book 2 Markdown files
generate-data.py          Regenerates chapters-data.js
```

## Opening locally

Double-click `index.html`. It uses the embedded data so it works without a server.

## Hosting on GitHub Pages

Upload the entire folder to a public repository and enable Pages (Settings → Pages → main / root).

## Updating chapters

1. Edit the `.md` files in `chapters/book1/` or `chapters/book2/`.
2. Update the corresponding `chapters-book1.json` or `chapters-book2.json` if you add/remove chapters.
3. Run `python3 generate-data.py` to refresh the embedded data.
4. Commit and push.

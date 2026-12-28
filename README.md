# Chains of Fate – Book 1

Static reader site for the novel. Works when opened locally **and** when hosted on GitHub Pages.

## File structure

```
index.html          Main reader page
style.css           All styles
app.js              Loads chapters dynamically
chapters-data.js    Embedded chapter content (makes local file:// work)
chapters.json       Chapter list (title + filename)
chapters/           One Markdown file per chapter
  01-prologue-isaac.md
  02-chapter-one-chosen.md
  ...
```

## Opening locally

You can now double-click `index.html` and it will work.  
Browsers block `fetch()` on `file://` pages, so the site includes `chapters-data.js` which embeds all chapter text.

## Hosting on GitHub Pages

1. Create a new public repository on GitHub (or use an existing one).
2. Upload the entire contents of this folder to the root of the repository (or to a `docs/` folder if you prefer).
3. Go to **Settings → Pages**.
4. Under **Source**, choose the branch (usually `main`) and folder (`/` or `/docs`).
5. Save. Your site will be live at `https://<username>.github.io/<repo>/` within a minute or two.

No build step is required.

## Adding or updating chapters

1. Edit or create a `.md` file inside the `chapters/` folder.
2. Update `chapters.json` if you added/removed/renamed a chapter.
3. Regenerate the embedded data file so local opening still works:

```bash
python3 generate-data.py
```

(Or re-run the generator script that created `chapters-data.js`.)

4. Commit and push. The reader will pick up the change automatically.

The JavaScript uses [marked.js](https://marked.js.org/) from a CDN to render the Markdown.

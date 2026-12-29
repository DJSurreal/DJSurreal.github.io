#!/usr/bin/env python3
"""
Regenerate chapters-data.js from both books.
Run this after editing any chapter so local file:// opening still works.
"""
import json
from pathlib import Path

ROOT = Path(__file__).parent

books = json.loads((ROOT / "books.json").read_text(encoding="utf-8"))

all_data = {"books": books, "content": {}}

for book in books:
    chapters = json.loads((ROOT / book["file"]).read_text(encoding="utf-8"))
    book["chapters"] = chapters  # embed the list too
    for ch in chapters:
        path = ROOT / ch["file"]
        if not path.exists():
            print(f"Warning: missing {path}")
            continue
        all_data["content"][ch["file"]] = path.read_text(encoding="utf-8")

js = (
    "// Auto-generated chapter data — works offline / local file://\n"
    "// To update: edit the .md files and the json files, then run this script\n"
    "const CHAPTERS_DATA = "
    + json.dumps(all_data, ensure_ascii=False, indent=2)
    + ";\n\nwindow.CHAPTERS_DATA = CHAPTERS_DATA;\n"
)

(ROOT / "chapters-data.js").write_text(js, encoding="utf-8")
print(f"Wrote chapters-data.js ({len(js):,} bytes)")
print(f"Books: {len(books)}")
for b in books:
    print(f"  {b['title']}: {len(b.get('chapters', []))} chapters")

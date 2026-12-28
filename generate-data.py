#!/usr/bin/env python3
"""
Regenerate chapters-data.js from chapters.json + the .md files.
Run this after editing any chapter so local file:// opening still works.
"""
import json
from pathlib import Path

ROOT = Path(__file__).parent
chapters = json.loads((ROOT / "chapters.json").read_text(encoding="utf-8"))

content = {}
for ch in chapters:
    path = ROOT / ch["file"]
    if not path.exists():
        print(f"Warning: missing {path}")
        continue
    content[ch["file"]] = path.read_text(encoding="utf-8")

payload = {
    "chapters": chapters,
    "content": content
}

js = (
    "// Auto-generated chapter data — works offline / local file://\n"
    "// To update: edit the .md files and chapters.json, then run this script\n"
    "const CHAPTERS_DATA = "
    + json.dumps(payload, ensure_ascii=False, indent=2)
    + ";\n\nwindow.CHAPTERS_DATA = CHAPTERS_DATA;\n"
)

(ROOT / "chapters-data.js").write_text(js, encoding="utf-8")
print(f"Wrote chapters-data.js ({len(js):,} bytes) with {len(chapters)} chapters")

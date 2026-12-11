#!/usr/bin/env python3
"""List tracked files under docs/ that nothing in the repository references.

A file counts as used when its file name (plain or URL-encoded, so
"nrb skyline.webp" and "nrb%20skyline.webp" both match) appears in any other
tracked text file: HTML, CSS, JS, JSON, Markdown, Python, XML, SVG and so on.
HTML pages and Markdown files are skipped: pages are reached by URL, not by
reference, so check those against the sitemap and the link checker instead.

    python3 scripts/find_unused_assets.py

Read the list before deleting anything. The check is by file name, so it can
miss a path that code builds at runtime (for example `banners/${season}.webp`).
Search for the folder name too before removing a whole folder. Some files are
kept on purpose even though no page links them:

    docs/BingSiteAuth.xml       Bing Webmaster verification, fetched by Bing
    docs/games/fonts/OFL.txt    the pixel font's licence (named in subset_arcade_font.py)

Exit status is 1 when anything other than the known keepers is reported.
"""
import os
import subprocess
import sys
import urllib.parse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TEXT = ('.html', '.css', '.js', '.mjs', '.json', '.md', '.py', '.txt', '.xml',
        '.webmanifest', '.svg', '.yml')
KEEP = {'docs/BingSiteAuth.xml'}


def main():
    os.chdir(ROOT)
    files = [f for f in subprocess.check_output(['git', 'ls-files', '-z']).decode().split('\0') if f]
    corpus = {}
    for f in files:
        if f.endswith(TEXT):
            with open(f, encoding='utf-8', errors='ignore') as fh:
                corpus[f] = fh.read()

    unused = []
    for f in files:
        if not f.startswith('docs/') or f.endswith('.html'):
            continue
        if f.endswith('.md') and f != 'docs/sprite.md':
            continue
        base = os.path.basename(f)
        names = {base, urllib.parse.quote(base)}
        if not any(n in text for other, text in corpus.items() if other != f for n in names):
            unused.append(f)

    total = 0
    for f in sorted(unused, key=lambda p: -os.path.getsize(p)):
        size = os.path.getsize(f)
        total += size
        note = '  (kept on purpose)' if f in KEEP else ''
        print(f'{size / 1024:9.1f} KB  {f}{note}')
    print(f'{len(unused)} unreferenced file(s), {total / 1024 / 1024:.2f} MB')
    return 1 if set(unused) - KEEP else 0


if __name__ == '__main__':
    sys.exit(main())

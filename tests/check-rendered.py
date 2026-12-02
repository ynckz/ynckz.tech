#!/usr/bin/env python3
"""Smoke-test the generated page: python3 tests/check-rendered.py public/index.html"""
from html.parser import HTMLParser
from pathlib import Path
import sys


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.buttons = []
        self.soon = 0
        self.errors = []
        self.status = False

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        classes = attrs.get('class', '').split()
        if tag == 'a' and not attrs.get('href'):
            self.errors.append('link without a destination')
        if 'soon' in classes:
            self.soon += 1
            if tag == 'a':
                self.errors.append('unavailable item rendered as a link')
        if 'val' in classes:
            self.buttons.append(attrs)
            if tag != 'button' or attrs.get('type') != 'button' or not attrs.get('data-copy'):
                self.errors.append('invalid copy control')
        if 'badge' in classes and not attrs.get('aria-label'):
            self.errors.append('badge link without an accessible name')
        if attrs.get('id') == 'copy-status' and attrs.get('role') == 'status':
            self.status = True


page = Page()
page.feed(Path(sys.argv[1]).read_text(encoding='utf-8'))
if not page.buttons or not page.status:
    page.errors.append('missing copy controls or status')
if page.errors:
    sys.exit('\n'.join(page.errors))
print(f'rendered page OK: {len(page.buttons)} copy controls, {page.soon} unavailable items')

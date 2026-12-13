#!/usr/bin/env python3
"""Makes the bundled copy of NH Interactive's New Horizon words for Pino Kart (data/nh-snapshot.json).
Reads portal-data.js as JSON (it is `const PORTAL_DATA = {...};`); nothing in it is run.
Usage: python3 -I make-snapshot.py path/to/portal-data.js data/nh-snapshot.json "Dec 8, 2026"
Then rebuild with assemble13.py so the new copy is inside index.html."""
import json, sys, re
src, out, taken = sys.argv[1], sys.argv[2], sys.argv[3]
t = open(src, encoding='utf-8-sig').read()
m = re.match(r'\s*(?:const|var|let)\s+PORTAL_DATA\s*=\s*', t)
if not m: raise SystemExit('not a PORTAL_DATA file')
D = json.loads(t[m.end():].rstrip().rstrip(';').rstrip())
pair = lambda w: [w.get('english', ''), w.get('japanese', '')]
books, total = {}, 0
for g in ['nh1', 'nh2', 'nh3']:
    d = D[g]
    units = {k: {'t': u.get('subtitle', ''), 'w': [pair(w) for w in u.get('words', [])]} for k, u in d['units'].items()}
    extras = [{'t': e.get('title', ''), 's': e.get('subtitle', ''), 'w': [pair(w) for w in e.get('words', [])]} for e in d.get('extras', [])]
    total += sum(len(u['w']) for u in units.values()) + sum(len(e['w']) for e in extras)
    books[g] = {'title': d['title'], 'label': d['label'], 'units': units, 'extras': extras}
s = json.dumps({'taken': taken, 'source': 'NH Interactive portal-data.js', 'books': books}, ensure_ascii=False, separators=(',', ':'))
open(out, 'w', encoding='utf-8').write(s)
print('words', total, 'bytes', len(s.encode()))

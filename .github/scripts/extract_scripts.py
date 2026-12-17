"""Extract inline <script> blocks from every .html file into .js files so code scanners can read them."""
import pathlib, re, sys
out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
pat = re.compile(r'<script(?![^>]*\bsrc=)[^>]*>(.*?)</script>', re.S | re.I)
n = 0
for f in sorted(pathlib.Path('.').rglob('*.html')):
    if '.git' in f.parts: continue
    for i, m in enumerate(pat.finditer(f.read_text('utf-8', 'ignore'))):
        if m.group(1).strip():
            (out / f"{str(f).replace('/', '__')}__{i}.js").write_text(m.group(1), 'utf-8'); n += 1
for f in pathlib.Path('.').rglob('*.js'):
    if '.git' not in f.parts and out not in f.parents:
        (out / str(f).replace('/', '__')).write_text(f.read_text('utf-8', 'ignore'), 'utf-8'); n += 1
print(f"extracted {n} script files")

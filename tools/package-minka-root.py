"""Create a portable self-contained root-domain bundle for the four active pages."""
import pathlib,shutil,re,html,json,zipfile
ROOT=pathlib.Path(__file__).resolve().parents[1]
SOURCE=ROOT.parent/'toyfight-replica'/'dist'
OUT=ROOT.parent/'deployment'/'minka-root'
OUT.mkdir(parents=True,exist_ok=True)
for directory in ['portfolio','vendor']:
    shutil.copytree(SOURCE/directory,OUT/directory,dirs_exist_ok=True)
for directory in ['css','media']:
    shutil.copytree(SOURCE/'_next/static'/directory,OUT/'_next/static'/directory,dirs_exist_ok=True)
for route in ['','work','store','connect']:
    target=OUT/route/'index.html';target.parent.mkdir(parents=True,exist_ok=True)
    shutil.copy2(SOURCE/route/'index.html',target)
shutil.copy2(SOURCE/'favicon.ico',OUT/'favicon.ico')
errors=[]
for route in ['','work','store','connect']:
    text=(OUT/route/'index.html').read_text(encoding='utf8')
    for raw in re.findall(r'(?:src|href)=["\'](/[^"\']*)',text):
        raw=html.unescape(raw).split('?')[0].split('#')[0]
        target=OUT/raw.lstrip('/')
        if not target.is_file() and not (target/'index.html').is_file():
            errors.append('missing '+raw)
    assert '/toyfight/' not in text and '/minka/' not in text
config=json.loads((OUT/'portfolio/content.json').read_text(encoding='utf8'))
for work in config['works']:
    for key in ['src','poster','displayImage']:
        if work.get(key):
            from urllib.parse import unquote
            if not (OUT/unquote(work[key]).lstrip('/')).is_file():errors.append(work[key])
assert not errors,errors
files=[p for p in OUT.rglob('*') if p.is_file()]
maximum=max(p.stat().st_size for p in files)
assert maximum<25*1024*1024,'Provider single-file limit exceeded'
archive=ROOT.parent/'deployment'/'minka-root-ready.zip'
with zipfile.ZipFile(archive,'w') as zipped:
    for file in files:
        kind=zipfile.ZIP_STORED if file.suffix in ['.mp4','.webm'] else zipfile.ZIP_DEFLATED
        zipped.write(file,file.relative_to(OUT),compress_type=kind)
report={'directory':str(OUT),'archive':str(archive),'files':len(files),'bytes':sum(p.stat().st_size for p in files),'largestFileBytes':maximum,'personalVideos':len(config['works']),'status':'ready; hosting account and custom domain not configured'}
(archive.parent/'minka-deployment-status.json').write_text(json.dumps(report,indent=2),encoding='utf8')
print(json.dumps(report,indent=2))

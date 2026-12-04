import {readdir,readFile,stat} from 'node:fs/promises';
import {resolve,extname,relative} from 'node:path';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import assert from 'node:assert/strict';

const base=resolve('dist/minka');
async function walk(dir){return (await Promise.all((await readdir(dir,{withFileTypes:true})).map(e=>e.isDirectory()?walk(resolve(dir,e.name)):resolve(dir,e.name)))).flat();}
const files=await walk(base),scripts=files.filter(p=>['.js','.mjs'].includes(extname(p))),pages=files.filter(p=>extname(p)==='.html');
const run=promisify(execFile);let next=0;
await Promise.all(Array.from({length:8},async()=>{while(next<scripts.length){const p=scripts[next++];await run(process.execPath,['--check',p]);}}));
for(const p of scripts.filter(p=>extname(p)==='.mjs')){
  for(const [,ref] of (await readFile(p,'utf8')).matchAll(/(?:\bfrom\s*|\bimport\s*\()\s*['"](\.[^'"]+)/g)){
    assert.ok((await stat(resolve(p,'..',ref.split('?')[0]))).isFile(),`Missing module import: ${relative(base,p)}: ${ref}`);
  }
}
for(const p of pages){
  const source=await readFile(p,'utf8');
  for(const [,raw] of source.matchAll(/(?:src|href)=["'](\/[^"'#]*)/g)){
    if(raw.startsWith('//'))continue;
    assert.ok(raw.startsWith('/minka/'),`${relative(base,p)} leaves its namespace: ${raw}`);
    const file=resolve('dist',decodeURIComponent(raw.split('?')[0].replace(/&amp;/g,'&')).slice(1));
    let info=await stat(file);if(info.isDirectory())info=await stat(resolve(file,'index.html'));
    assert.ok(info.isFile(),raw);
  }
}
const home=await readFile(resolve(base,'index.html'),'utf8'),config=JSON.parse(await readFile(resolve(base,'portfolio/content.json'),'utf8'));
assert.equal((home.match(/class="work-section"/g)||[]).length,0);
assert.ok(home.includes('data-one-page'));
assert.ok(home.includes('id="cabinet"'));
assert.ok(home.includes('data-default-view="grid"'));
assert.ok(home.includes('id="exhibition-viewport"'));
assert.equal((home.match(/class="exhibition-group"/g)||[]).length,2);
assert.equal((home.match(/data-exhibit-project=/g)||[]).length,config.works.length*2);
for(const work of config.works)for(const path of [work.src,work.poster,work.displayImage].filter(Boolean))assert.ok((await stat(resolve('dist',path.slice(1)))).isFile(),path);
assert.ok(home.includes('/minka/portfolio/main.mjs'));
assert.ok((await readFile(resolve(base,'portfolio/page-wipe.js'),'utf8')).includes("url.pathname='/minka'+url.pathname"));
const map=await readFile(resolve(base,'replica/video-map.js'),'utf8');
assert.ok(!map.includes('https://'),'Reference videos must remain on the same origin');
assert.equal((map.match(/\/minka\/assets\/video\//g)||[]).length,93);
assert.equal(pages.length,60);
assert.ok(!files.includes(resolve(base,'services/index.html')));
console.log(`Verified ${pages.length} relocated pages, ${scripts.length} scripts, 11 personal videos and 93 same-origin reference videos.`);

for(const page of ['index.html','work/index.html','store/index.html','connect/index.html']){
 const shim=await readFile(resolve('dist/toyfight',page),'utf8');
 assert.ok(shim.includes('location.replace("/minka/'));
 assert.ok(!shim.includes('<video')&&!shim.includes('src='));
}
assert.ok(!home.includes('/toyfight/'));
assert.ok(home.includes('class="hero portrait-cover"'));
assert.ok(home.includes('/minka/portfolio/cover/portrait.png'));
assert.equal((home.match(/class="portrait-hand /g)||[]).length,8);
assert.equal((home.match(/class="portrait-eye"/g)||[]).length,22);
assert.equal((home.match(/id="character-stage"/g)||[]).length,1);
assert.equal((home.match(/class="portrait-eye-pair"/g)||[]).length,11);
for(const id of ['home','work','video','connect'])assert.ok(home.includes(`id="${id}"`));
for(const [route,anchor] of [['work','work'],['store','video'],['connect','connect']]){
 const page=await readFile(resolve(base,route,'index.html'),'utf8');
 assert.ok(page.includes(`target.hash='${anchor}'`));assert.ok(page.includes('target.search=location.search'));
}

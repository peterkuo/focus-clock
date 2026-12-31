import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { fixedHTML } from './history.mjs';
import { offlineHTML } from './offline.mjs';
import { validateDirectoryNames } from './directory-names.mjs';

const { messages, detectLanguage } = createRequire(import.meta.url)('../locales.js');
const read = file => readFileSync(file,'utf8').replaceAll('\r\n','\n');

test('manual update instructions require a visible update control', () => {
  const page = read('index.html');
  assert.match(page, /id="update"[^>]*hidden[^>]*>[^<]*<\/button>\s*<p data-text="browserUpdates"/);
  assert.match(read('style.css'), /#update\[hidden\]\s*\{\s*display:\s*none/);
  assert.match(page, /id="offline"[\s\S]*?<\/a>\s*<p data-text="downloadHelp"/);
  assert.doesNotMatch(read('offline.html'), /data-text="(?:updates|browserUpdates|downloadHelp)"/);
});

test('18 languages, complete labels and primary language fallback', () => {
  assert.equal(Object.keys(messages).length,18);
  for (const [lang, t] of Object.entries(messages)) {
    assert.equal(detectLanguage([lang]),lang);
    for (const field of Object.keys(messages.en)) assert.ok(t[field]?.trim(),lang+' '+field);
    for (const [,field] of read('index.html').matchAll(/data-text="([^"]+)"/g)) assert.ok(t[field],field);
  }
  assert.equal(detectLanguage(['pl-PL','pt-BR']),'en');
  assert.equal(detectLanguage(['zh-Hant-CN']),'zh-TW');
  assert.equal(detectLanguage(['zh-Hans-HK']),'zh-CN');
  assert.equal(detectLanguage([], 'fr-CA'),'fr');
});

const moreAppsLink = /<a id="moreApps" href="https:\/\/peterkuo\.github\.io\/webApps\/" target="_blank" rel="noopener noreferrer" data-text="moreApps" data-label="moreAppsLabel">[^<]*<\/a>/;

test('one portable file with same version and full license', () => {
  const html = read('offline.html');
  assert.equal(html,offlineHTML(),'Rebuild with node tools/offline.mjs');
  assert.ok(html.includes(read('LICENSE').trimEnd()));
  assert.match(read('version.js').trim(), /^const RELEASE = 'v(?:\d{3}|[1-9]\d{3,})';$/);
  assert.ok(html.includes(read('version.js').trim()));
  assert.match(html, moreAppsLink);
  assert.doesNotMatch(html.replace(moreAppsLink, '').replace(/<a\b[^>]*id="feedback"[^>]*href="https:\/\/peterkuo\.github\.io\/webApps\/feedback\/[^"]*"[^>]*>[^<]*<\/a>/g, ''), /(?:href|src)\s*=|goatcounter|google-site-verification/i);
  assert.doesNotMatch(read('style.css'),/@import\b|url\(/i);
  assert.match(read('index.html'), /href="\.\/offline.html" download=/);
});

test('keyboard shortcuts trigger the download link', () => {
  let keydown, calls = 0;
  runInNewContext(read('download.js'), {document:{
    addEventListener(type,fn) { if (type==='keydown') keydown=fn; },
    getElementById(id) { assert.equal(id,'offline');return {click(){calls++;}}; }
  }});
  for (const [ctrlKey,metaKey] of [[false,true],[true,false],[false,false]]) {
    keydown({ctrlKey,metaKey,key:'s',cancelable:true,preventDefault(){}});
  }
  assert.equal(calls,2);
});

test('cache and home screen assets are local', () => {
  const files = new Set();
  const self = {registration:{scope:'https://example.org/project/'},addEventListener(){}};
  runInNewContext(read('sw.js')+'\nfor (const f of files) seen.add(f);',
    { self, seen:files, importScripts(){}, RELEASE:'test' });
  for (const f of files) assert.ok(f.startsWith('./') && existsSync(f), f);
  for (const [,url] of read('index.html').matchAll(/(?:href|src)="(\.\/[^"]+)"/g)) assert.ok(files.has(url),url);
  const manifest=JSON.parse(read('manifest.webmanifest'));
  assert.equal(manifest.scope,'./');
  assert.equal(manifest.start_url,'./');
  for (const icon of manifest.icons) assert.ok(files.has(icon.src), icon.src);
});

test('Help distinguishes browser and installed updates from fixed offline files', () => {
  const page = read('index.html');
  const file = read('offline.html');
  assert.match(page, /id="update".*data-text="checkUpdate"/);
  assert.match(page, /id="update"[\s\S]*?data-text="browserUpdates"[\s\S]*?id="offline"[\s\S]*?data-text="downloadHelp"/);
  assert.match(file, /data-text="fixedVersion"/);
  assert.doesNotMatch(file, /data-text="updates"|serviceWorker|location\.reload|id="offline"|id="update"|\bfetch\(/);
  for (const t of Object.values(messages)) {
    for (const key of ['checking','latest','updated','updateFailed','checkUpdate']) assert.ok(t[key]?.trim());
    assert.ok(t.updates.includes(t.checkUpdate) && t.downloadHelp.includes('HTML'));
    assert.ok(t.updates && t.browserUpdates && t.updates !== t.browserUpdates && t.fixedVersion.includes('HTML'));
  }
  assert.equal(messages['zh-TW'].checkUpdate,'檢查更新並安裝');
  assert.match(page, /<dialog\b(?:(?!<\/dialog>)[\s\S])*id="update"/);
  assert.match(messages['zh-TW'].fixedVersion, /即使連網也不會自動更新/);
});

test('a download keeps the blank HTML for the displayed release', async () => {
  const file = read('offline.html');
  for (const match of [true,false]) {
    const link = {href:'./offline.html'};
    const urls = [];
    runInNewContext(read('version.js')+'\n'+read('download.js'), {
      document:{getElementById:()=>link,addEventListener(){}},
      installedMode:true, window:{caches:{}}, navigator:{serviceWorker:{ready:Promise.resolve({scope:'https://example.org/app/'})}},
      caches:{match:async (url, options) => {
        assert.equal(options.cacheName, 'webapp:https://example.org/app/:manual');
        return new Response(match ? file : file.replace(read('version.js').trim(), "const RELEASE = 'other';"));
      }},
      URL:{createObjectURL(blob) { urls.push(blob); return 'blob:snapshot'; }}
    });
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(link.href, match ? 'blob:snapshot' : './offline.html');
    if (match) assert.equal(await urls[0].text(), file);
  }
});

test('opening and worker replacement keep the installed release until a manual request', async () => {
  const events = {}, calls = [], replies = [];
  let online = 2, installed = 2;
  const version = n => new Response("const RELEASE = 'v00" + n + "';");
  const cache = {
    match:async () => version(installed),
    addAll:async requests => {
      calls.push('install');
      assert.ok(requests.length > 5);
      if (online === 4) throw Error('incomplete download');
      installed = online;
    }
  };
  const self = {registration:{scope:'https://example.org/app/'},
    addEventListener(type, fn) { events[type] = fn; }, skipWaiting(){}, clients:{claim(){}}};
  runInNewContext(read('sw.js'), {self, Request:class {},
    caches:{open:async () => cache, keys:async () => ['webapp:https://example.org/other/:manual']},
    fetch:async url => { calls.push(url); return version(online); }});
  let ready;
  const event = {waitUntil(p) { ready = p; }, ports:[{postMessage:n => replies.push(n)}]};
  for (const stage of ['install','activate']) {
    events[stage](event);
    await ready;
  }
  assert.deepEqual(calls, []);
  for (online of [2,3,4]) {
    events.message({...event, data:'check-and-update'});
    await ready;
  }
  assert.deepEqual(calls,['./version.js','./version.js','install','./version.js','install']);
  assert.deepEqual(replies,[2,3,null]);
  assert.equal(installed,3);
});

test('only a click checks for updates and work in progress prevents a reload', async () => {
  for (const busy of [false,true]) {
    let checks = 0, reloads = 0;
    const hint = {dataset:{text:"browserUpdates"}};
    const elements = {update:{}, updateStatus:{dataset:{}}, language:{addEventListener(){}},
      trash:{disabled:!busy}, undo:{disabled:true}};
    const document = {documentElement:{lang:'en'}, visibilityState:'visible',
      getElementById:id => elements[id], querySelector:q => q==='[data-text="browserUpdates"]' ? hint : q==='dialog' ? {open:true} : null};
    const active = {postMessage(message,[port]) {
      assert.equal(message,'check-and-update');
      checks++;
      port.postMessage(10);
    }};
    const navigator = {standalone:true,serviceWorker:{controller:active,register:async () => ({}), ready:Promise.resolve({active})}};
    runInNewContext(read('site.js'), {document, navigator, messages, RELEASE:'v009', state:{start:busy ? 1 : null,paused:false},
      matchLanguage:() => null, URLSearchParams, MessageChannel, setTimeout, clearTimeout,
      location:{protocol:'https:', search:'', reload:() => reloads++}});
    assert.equal(hint.dataset.text,'updates');
    assert.equal(hint.textContent,messages.en.updates);
    assert.equal(checks,0);
    await elements.update.onclick();
    assert.equal(checks,1);
    assert.equal(reloads,busy ? 0 : 1);
    assert.equal(elements.updateStatus.textContent,messages.en.updated);
  }
});

test('reserve extra space below the top inset', () => {
  assert.match(read('index.html'), /viewport-fit=cover/);
  const css = read('style.css');
  assert.match(css, /calc\(env\(safe-area-inset-top,\s*0px\) \+ var\(--top-gap\)\)/);
  assert.match(css, /--top-gap:\s*[1-9]\d*px/);
});

test('localized public directory names', t => {
  const names = JSON.parse(read('tools/directory-names.json'));
  assert.deepEqual(Object.keys(names).sort(), Object.keys(messages).sort());
  if (Object.values(names).every(name => name === '')) {
    return t.skip('Starter only. Fill all 18 names in tools/directory-names.json before publishing.');
  }
  validateDirectoryNames(names);
});

test('browser launches advance independently from installed windows, including offline retries',async()=>{
  const scope='https://example.org/app/';
  const events={}, state={manual:1,browser:1};
  let online=2, checks=0, broken=false;
  const version = n => new Response("const RELEASE = 'v00" + n + "';");
  const mode = key => key.split(':').at(-1);
  const caches = {
    open: async key=>({
      match:async()=>version(state[mode(key)]),
      addAll:async()=>{if(broken)throw Error('offline');state[mode(key)]=online;}
    }),
    match:async(file,{cacheName})=>new Response('<head></head><script src="./app.js"></script>'+state[mode(cacheName)])
  };
  const self={registration:{scope},addEventListener(k,fn){events[k]=fn;}};
  runInNewContext(read('sw.js'),{self,caches,Request:class {}, Response,URL,setTimeout,clearTimeout,
    fetch:async()=>{checks++;return version(online);}});
  async function open(search){
    let result;
    events.fetch({request:{url:scope+search,mode:'navigate',method:'GET'},respondWith(p){result=p;}});
    return (await result).text();
  }
  assert.match(await open('?lang=ja'),/navigator.standalone/);
  assert.match(await open('?__launch=installed'),/__assets=installed.*1$/);
  assert.equal(checks,0);
  assert.match(await open('?__launch=browser'),/__assets=browser.*2$/);
  assert.equal(checks,1);
  online=3;broken=true;
  assert.match(await open('?__launch=browser'),/__assets=browser.*2$/);
  assert.equal(checks,2);
  broken=false;
  assert.match(await open('?__launch=installed'),/__assets=installed.*1$/);
  assert.equal(checks,2);
  assert.match(await open('?__launch=browser'),/__assets=browser.*3$/);
  assert.deepEqual(state,{manual:1,browser:3});
  online=4;
  assert.match(await open('?from=webApps&lang=ja&__launch=installed'),/__assets=browser.*4$/);
  assert.deepEqual(state,{manual:1,browser:4});
});

test('one public GoatCounter visit, isolated from private URLs and offline use', () => {
  const entry = 'https://peterkuo.github.io/focus-clock/';
  const code = read('site.js').split('// Count public page visits only.')[1].split('// End page count.')[0];
  function simulate(url, online = true, frame = false) {
    const hits = [], handlers = new Set();
    const document = {
      visibilityState: 'hidden', title: 'private',
      addEventListener: (_, fn) => handlers.add(fn),
      removeEventListener: (_, fn) => handlers.delete(fn)
    };
    const self = {};
    runInNewContext(code.slice(code.indexOf('\n')), {
      location:new URL(url), navigator:{onLine:online}, window:{self,top:frame ? {} : self},
      document, fetch:(u,options) => { hits.push([new URL(u),options]); return Promise.reject(Error('blocked')); }
    });
    assert.equal(hits.length,0);
    document.visibilityState = 'visible';
    for (let i=0; i<2; i++) for (const fn of handlers) fn();
    return hits;
  }
  for (const suffix of ['?lang=ja&room=private#private','index.html']) {
    const hits = simulate(entry+suffix);
    assert.equal(hits.length,1);
    const [[u,options]] = hits;
    assert.equal(u.origin+u.pathname,'https://taione.goatcounter.com/count');
    assert.deepEqual([...u.searchParams.keys()],['p','t','rnd']);
    assert.equal(u.searchParams.get('p'),'/focus-clock/');
    assert.equal(u.searchParams.get('t'),'focus-clock');
    assert.equal(options.credentials,'omit');
    assert.equal(options.referrerPolicy,'origin');
  }
  for (const addr of ['file:///focus-clock/index.html','http://localhost/focus-clock/',
    'https://example.org/focus-clock/',entry+'other.html',entry+'offline.html',entry+'nested/']) {
    assert.equal(simulate(addr).length,0);
  }
  assert.equal(simulate(entry,false).length,0);
  assert.equal(simulate(entry,true,true).length,0);
});

test('history stays on demand, separate from offline files and automatic upgrades', () => {
  const page = read('index.html'), worker = read('sw.js');
  assert.match(page, /<dialog\b[^>]*aria-labelledby="guide"[\s\S]*?id="versions"[\s\S]*?<\/dialog>/);
  assert.match(page,/src="\.\/versions\.js"/);
  assert.ok(worker.includes("'./versions.js'"));
  assert.doesNotMatch(worker,/\.\/history\//);
  assert.doesNotMatch(read('offline.html'),/id="versions"|\.\/history\/|src="\.\/versions\.js"/);
  for (const t of Object.values(messages)) {
    for (const key of ['pastTitle','pastCurrent','pastHint','openPast','savePast','pastAll',
        'pastLoading','pastEmpty','pastUnavailable']) assert.ok(t[key]?.trim(),key);
  }
});

test('archive index is complete, newest first, with isolated, fixed, licensed copies', () => {
  const rows = JSON.parse(read('history/index.json'));
  const blocked = JSON.parse(read('tools/blocked-versions.json'));
  assert.ok(Array.isArray(rows) && Array.isArray(blocked));
  const files = ['index.json'];
  let previous = Infinity;
  for (const version of blocked) assert.match(version,/^v\d{3,}$/);
  for (const {version,date,commit} of rows) {
    assert.match(version,/^v\d{3,}$/);
    assert.ok(!blocked.includes(version),version+' is blocked');
    assert.match(date,/^\d{4}-\d{2}-\d{2}$/);
    assert.match(commit,/^[0-9a-f]{40}$/);
    const number = Number(version.slice(1));
    assert.ok(number>0 && number<previous);
    previous = number;
    const file = version+'.html';
    files.push(file);
    const html = read('history/'+file);
    assert.ok(html.includes("const RELEASE = '"+version+"';"));
    assert.match(html,/Content-Security-Policy.*default-src 'none'/);
    assert.match(html,/MIT License/);
    assert.doesNotMatch(html,/serviceWorker|goatcounter|indexedDB|sessionStorage|\bfetch\s*\(/i);
    for (const call of html.matchAll(/localStorage\.\w+\((.*)/g)) {
      assert.ok(call[1].startsWith("'archive:focus-clock:"+version+":' + "),file);
    }
  }
  assert.deepEqual(readdirSync('history').sort(),files.sort());
});

test('archive builder refuses networked, unlicensed or unsupported storage copies', () => {
  const html = read('offline.html'), license = read('LICENSE');
  const version = html.match(/const RELEASE = '(v\d+)';/)[1];
  assert.match(fixedHTML(html,version,license),/Content-Security-Policy/);
  assert.match(fixedHTML(html,version,license),moreAppsLink);
  assert.throws(()=>fixedHTML(html+html.match(moreAppsLink)[0],version,license));
  assert.throws(()=>fixedHTML(html.replace('https://peterkuo.github.io/webApps/','https://example.org/'),version,license));
  assert.throws(()=>fixedHTML(html+'fetch(url)',version,license));
  assert.throws(()=>fixedHTML(html,version,''));
  assert.throws(()=>fixedHTML(html+'localStorage.clear()',version,license));
});

test('R042 shows plain-text byline beside version and translated directory link in Help footer', () => {
  const page = read('index.html'), offline = read('offline.html');
  for (const doc of [page, offline]) {
    assert.match(doc, /<span class="release" dir="ltr"><small id="version"><\/small> <span class="byline">by TaiOne<\/span><\/span>/);
    assert.match(doc, /<footer>[\s\S]*?<a id="moreApps" href="https:\/\/peterkuo\.github\.io\/webApps\/" target="_blank" rel="noopener noreferrer" data-text="moreApps" data-label="moreAppsLabel">[\s\S]*?<\/footer>/);
  }
  for (const [lang, t] of Object.entries(messages)) {
    assert.ok(t.moreApps?.includes('TaiOne'), lang + ' moreApps');
    assert.ok(t.moreAppsLabel?.includes('TaiOne'), lang + ' moreAppsLabel');
    assert.ok(t.moreAppsLabel !== t.moreApps, lang + ' moreAppsLabel should mention new tab');
  }
});

test('R053 places share control at the top of Help without adding a main-screen button', () => {
  const page = read('index.html'), offline = read('offline.html');
  assert.doesNotMatch(page.split('</main>')[0], /id="shareApp"/);
  for (const doc of [page, offline]) {
    assert.match(doc, /<dialog\b[^>]*aria-labelledby="guide">[\s\S]*?<\/form>\s*<button id="shareApp"[\s\S]*?<span id="shareStatus"[^>]*><\/span>\s*<p class="instructions">/);
  }
  for (const [lang, t] of Object.entries(messages)) {
    for (const key of ['shareApp', 'shareCopied', 'shareFailed']) assert.ok(t[key]?.trim(), lang + ' ' + key);
  }
});

// Test the same pure state transitions used in both the app and its download.
const timer=runInNewContext(read('app.js').split('const el = id =>')[0]+
  '({advance,accumulated,loadState,remaining,settle,ready,midnight,minute,progress,adjustRemaining})');
const {minute,advance,accumulated,loadState,remaining,settle,ready}=timer;
test('each minute of focus spans six degrees, capped at one lap',()=>{
  const s=loadState(null);
  for (const m of [1,5,18.5,25,45,60]) {
    const value=timer.progress(s,m*minute);
    assert.equal(value.bar,false);
    assert.equal(value.until,m*minute);
    assert.ok(Math.abs(value.fraction*360-m*6)<1e-7);
  }
});
test('break bar is proportional to the current phase, independent of future presets',()=>{
  const s=loadState(null);
  s.start=1000;
  advance(s,1000+25*minute);
  s.rest=9;
  assert.equal(timer.progress(s,5*minute).fraction,1);
  assert.equal(timer.progress(s,200000).fraction,2/3);
  assert.equal(timer.progress(s,0).fraction,0);
  assert.ok(timer.progress(s,1).bar);
});
test('editing a paused session preserves elapsed time, presets and subsecond precision',()=>{
  const s=loadState(null), start=new Date(2026,11,21,10).getTime();
  s.start=start;
  assert.equal(timer.adjustRemaining(s,1,0),false);
  settle(s,start+90500);
  s.paused=true;
  const before=JSON.stringify(s);
  for (const [m,n] of [[0,0],[1,60],[-1,2],[3.5,0],[100,0],[0,-1]])
    assert.equal(timer.adjustRemaining(s,m,n),false);
  assert.ok(timer.adjustRemaining(s,23,30));
  assert.equal(JSON.stringify(s),before);
  assert.equal(timer.adjustRemaining(s,99,59),false);
  assert.equal(timer.adjustRemaining(s,58,31),false);
  assert.ok(timer.adjustRemaining(s,58,30));
  const copy=loadState(JSON.stringify(s));
  assert.equal(copy.left,60*minute-90500);
  assert.equal(copy.length,60*minute);
  assert.equal(copy.start,null);
  assert.ok(copy.paused);
  assert.ok(timer.adjustRemaining(copy,0,1));
  copy.start=start+3*minute;
  copy.paused=false;
  advance(copy,copy.start+1000);
  assert.equal(copy.total,91500);
  assert.equal(copy.phase,'rest');
  assert.equal(copy.focus,25);
  assert.equal(copy.rest,5);
});
test('changing a partially spent break does not credit focus or change the next round',()=>{
  const s=loadState(null),start=new Date(2026,11,21,10).getTime();
  s.start=start;
  advance(s,start+25*minute);
  settle(s,start+27*minute);
  s.paused=true;
  assert.ok(timer.adjustRemaining(s,6,0));
  assert.equal(timer.progress(s,s.left).fraction,.75);
  assert.equal(s.total,25*minute);
  assert.equal(s.rest,5);
  assert.equal(s.focus,25);
});
test('25 + 5, late callbacks and reload do not count breaks twice',()=>{
  const s=loadState(null);
  const start=new Date(2026,2,4,9).getTime();
  s.start=start;
  assert.equal(advance(s,start+25*minute-1),false);
  assert.equal(advance(s,start+27*minute),true);
  assert.equal(s.phase,'rest');
  assert.equal(remaining(s,start+27*minute),3*minute);
  const copy=loadState(JSON.stringify(s));
  assert.equal(advance(copy,start+30*minute),true);
  assert.equal(copy.start,null);
  assert.equal(copy.total,25*minute);
  assert.equal(advance(copy,start+32*minute),false);
  const stale=loadState(null);
  stale.start=start;
  advance(stale,start+90*minute);
  assert.equal(stale.total,25*minute);
  assert.equal(stale.start,null);
});
test('pause, resume and early finish count only elapsed focus including partial minutes',()=>{
  const s=loadState(null), start=new Date(2026,2,4,9).getTime();
  s.start=start;
  settle(s,start+90000);
  assert.equal(accumulated(s,start+150000),90000);
  s.start=start+150000;
  settle(s,start+165000);
  ready(s);
  assert.equal(s.total,105000);
  assert.equal(s.left,25*minute);
});
test('local midnight clips running and completed segments to the new day',()=>{
  const s=loadState(null), day=new Date(2026,3,1).getTime();
  s.start=day-10*minute;
  assert.equal(accumulated(s,day-1),10*minute-1);
  assert.equal(accumulated(s,day),0);
  assert.equal(accumulated(s,day+2*minute),2*minute);
  advance(s,day+19*minute);
  assert.equal(s.total,15*minute);
  assert.equal(accumulated(s,day+36*3600000),0);
});
test('bad local data falls back to a usable timer',()=>{
  for(const bad of ['{','null','{}', '{"focus":0}', '{"start":-1}']){
    const s=loadState(bad);
    assert.equal(s.focus,25);assert.equal(s.start,null);
  }
});
test('localized titles match directory names and the dial is 16% thick',()=>{
  const labels=JSON.parse(read('tools/directory-names.json'));
  for(const [code,t] of Object.entries(messages)){
    assert.equal(t.title,labels[code]);
    for(const [,id] of read('index.html').matchAll(/data-label="([^"]+)"/g))assert.ok(t[id]);
  }
  assert.match(read('index.html'),/viewBox="0 0 200 200"/);
  assert.match(read('style.css'),/stroke-width:32/);
});

test('legacy timers retain their elapsed time, daily total and sound under the new cap',()=>{
  const old={...loadState(null),focus:99,rest:75,phase:'rest',paused:true,total:654321,
    sound:'rain',length:75*minute,left:55*minute};
  const s=loadState(JSON.stringify(old));
  assert.deepEqual([s.focus,s.rest,s.left,s.total,s.sound],[60,60,40*minute,654321,'rain']);
  assert.equal(timer.adjustRemaining(s,40,1),false);
  assert.equal(timer.adjustRemaining(s,20,0),true);
  assert.equal(timer.adjustRemaining(s,40,0),true);
  assert.equal(s.length,60*minute);
  assert.equal(timer.progress(s,75*minute).fraction,1);
  const expired=loadState(JSON.stringify({...old,left:5*minute}));
  assert.equal(expired.paused,false);
  assert.equal(expired.total,old.total);
});
test('directory launch in an installed window uses automatic updates and removes only internal parameters',()=>{
  let cleaned;
  const href='https://example.org/focus-clock/?lang=ja&from=webApps&__launch=browser#x';
  const ctx={URL,URLSearchParams,location:new URL(href),navigator:{standalone:true},
    history:{replaceState(a,b,u){cleaned=String(u);}}};
  runInNewContext(read('site.js').split("if ('serviceWorker'")[0]+';this.manual=installedMode;',ctx);
  assert.equal(cleaned,'https://example.org/focus-clock/?lang=ja#x');
  assert.equal(ctx.manual,false);
});
test('palette, 60-minute inputs and language links agree with published assets',()=>{
  const css=read('style.css'),html=read('index.html');
  for(const color of ['#96b894','#ddb58c','#414541','#f2efe6'])assert.ok(css.includes(color));
  assert.equal(html.match(/max="60"/g).length,4);
  assert.equal(read('sitemap.xml').match(/<loc>/g).length,19);
  for(const lang of Object.keys(messages))assert.ok(html.includes('hreflang="'+lang+'"'));
});

test('R2 baseline: schemaVersion migration, error escape hatch, tokens, reduced motion and OG tags',()=>{
  const html=read('index.html'),offline=read('offline.html'),css=read('style.css'),app=read('app.js');
  // schemaVersion default, legacy migration, and corrupt schema fallback
  const fresh=loadState(null);
  assert.equal(fresh.schemaVersion,1);
  const legacy={focus:20,rest:5,phase:'focus',sound:'rain',total:60000,day:1,left:20*minute,length:20*minute,volume:50,chime:true,start:null};
  const migrated=loadState(JSON.stringify(legacy));
  assert.equal(migrated.schemaVersion,1);
  assert.equal(migrated.focus,20);
  for(const bad of ['[]','{"schemaVersion":0,"focus":25}','{"schemaVersion":"1","focus":25}','{"schemaVersion":1.5,"focus":25}']){
    const fallback=loadState(bad);
    assert.equal(fallback.schemaVersion,1);
    assert.equal(fallback.focus,25);
    assert.equal(fallback.start,null);
  }
  const coerced=loadState(JSON.stringify({...legacy,paused:'false',chime:'yes'}));
  assert.equal(coerced.paused,false);
  assert.equal(coerced.chime,true);

  // Open Graph metadata (no external URLs in offline.html)
  for(const prop of ['og:type','og:title','og:description'])
    assert.match(html,new RegExp('<meta property="'+prop+'" content="[^"]+">'));
  assert.match(html,/<meta property="og:url" content="https:\/\/peterkuo\.github\.io\/focus-clock\/">/);
  assert.match(html,/<meta property="og:image" content="https:\/\/peterkuo\.github\.io\/focus-clock\/icons\/app-512\.png">/);
  assert.doesNotMatch(offline,/property="og:(?:url|image)"/);

  // Shared CSS Design Tokens & reduced motion
  for(const token of ['--bg:','--surface:','--ink:','--accent:','--line:','--radius:','--tap-min:'])
    assert.ok(css.includes(token),token);
  assert.match(css,/prefers-reduced-motion:\s*reduce/);
  assert.match(css,/#shareStatus\.toast/);

  // Global escape hatch, ? shortcut, and 1800ms toast
  for(const id of ['errorBar','errorReload','errorReset','errorDismiss'])
    assert.ok(html.includes('id="'+id+'"'),id);
  assert.match(app,/addEventListener\('error'/);
  assert.match(app,/addEventListener\('unhandledrejection'/);
  assert.match(app,/e\.key==='\?'/);
  assert.match(app,/1800\);/);
  assert.match(html,/aria-keyshortcuts="\?"/);
});

test('v005 review fixes: quiet start, ring knob, Space shortcut, fullscreen hide, font & layout polish',()=>{
  const html=read('index.html'),css=read('style.css'),app=read('app.js');
  // Quiet start: audio warning gated by maybeWarnAudio (no unconditional notice(t.warning) on start)
  assert.match(app,/function maybeWarnAudio\(/);
  assert.match(app,/state\.sound !== 'silent' \|\| state\.chime/);
  assert.doesNotMatch(app,/state\.start=now;state\.paused=false;\s*notice\(t\.warning\)/);
  // Ring drag handle knob & Space shortcut & fullscreenEnabled guard
  assert.match(html,/id="knob"/);
  assert.match(html,/id="mainAction"[^>]*aria-keyshortcuts="Space"/);
  assert.match(app,/e\.code==='Space'/);
  assert.match(app,/document\.fullscreenEnabled === false/);
  // No hardcoded Arial, smooth quiet fade, static #finish with border, collapsible installGuide
  assert.doesNotMatch(css,/Arial/i);
  assert.match(css,/\.quiet header,\.quiet aside,\.quiet #digits svg\{opacity:0;visibility:hidden/);
  assert.match(css,/#finish\{position:static;/);
  assert.match(html,/<details id="installGuide">/);
});
import '../tests/constitution.test.mjs';

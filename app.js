'use strict';

// A running segment is settled exactly once, on pause or at its deadline.
// Only today's intersecting portion of a focus segment counts.
const minute = 60000;
const limit = 60;
const hour = limit * minute;
function midnight(now) {
  return new Date(now).setHours(0,0,0,0);
}
function remaining(s, now) {
  return s.left - (s.start == null ? 0 : Math.max(0,now - s.start));
}
// Six degrees per minute for focus. A break always starts with a full bar.
function progress(s, ms) {
  const bar = s.phase === 'rest';
  const span = bar ? s.length : hour;
  return {bar, until: ms, fraction: Math.min(1, Math.max(0, ms / span))};
}
function accumulated(s, now) {
  const day = midnight(now);
  let total = s.day === day ? s.total : 0;
  if (s.phase === 'focus' && s.start != null)
    total += Math.max(0,Math.min(now,s.start+s.left)-Math.max(day,s.start));
  return total;
}
function ready(s) {
  s.phase = 'focus';
  s.start = null;
  s.paused = false;
  s.left = s.length = s.focus * minute;
}
function settle(s,now) {
  s.total = accumulated(s,now);
  s.day = midnight(now);
  s.left = Math.max(0, remaining(s,now));
  s.start = null;
}
function available(s) {
  return hour - (s.length - s.left);
}
function adjustRemaining(s, minutes, seconds) {
  if (!s.paused || s.start !== null ||
      !Number.isInteger(minutes) || minutes<0 || minutes>limit ||
      !Number.isInteger(seconds) || seconds<0 || seconds>59) return false;
  const value = minutes*minute + seconds*1000;
  if (!value || value>Math.ceil(available(s)/1000)*1000) return false;
  // A pause already credited all elapsed focus time. Only the unspent
  // portion changes. Saving the displayed value keeps subsecond precision.
  if (value !== Math.ceil(s.left/1000)*1000) {
    const next = Math.min(value,available(s));
    s.length = s.length - s.left + next;
    s.left = next;
  }
  return true;
}
function advance(s,now) {
  if (s.start == null || remaining(s,now)>0) return false;
  const next = s.start+s.left;
  settle(s,now);
  if (s.phase==='focus' && now < next+s.rest*minute) {
    s.phase = 'rest';
    s.start = next;
    s.left = s.length = s.rest*minute;
  } else ready(s);
  return true;
}
function validMinutes(v) { return Number.isInteger(v) && v>=1 && v<=limit; }
const soundNames = ['silent','rain','cafe','sea'];
const SCHEMA_VERSION = 1;
function loadState(raw) {
  try {
    const s=JSON.parse(raw);
    if (!s || typeof s !== 'object' || Array.isArray(s)) throw Error('Invalid state');
    if (s.schemaVersion !== undefined && (!Number.isInteger(s.schemaVersion) || s.schemaVersion < 1)) {
      throw Error('Invalid schema');
    }
    // Keep preview users' preferences and earned time when migrating older timers.
    if (Number.isInteger(s.focus) && Number.isInteger(s.rest)) {
      s.focus=Math.min(s.focus,limit);
      s.rest=Math.min(s.rest,limit);
    }
    if (validMinutes(s.focus) && validMinutes(s.rest) &&
        ['focus','rest'].includes(s.phase) && soundNames.includes(s.sound) &&
        [s.total,s.day,s.left,s.length,s.volume].every(Number.isFinite) &&
        s.total>=0 && s.volume>=1 && s.volume<=100 && Number.isSafeInteger(s.length) &&
        s.left>0 && s.left<=s.length &&
        (s.start===null || Number.isFinite(s.start))) {
      s.paused = s.paused === true;
      s.chime = typeof s.chime === 'boolean' ? s.chime : true;
      if (s.schemaVersion == null) s.schemaVersion = SCHEMA_VERSION;
      if (s.length>hour) {
        const budget=available(s);
        if (budget<=0) ready(s);
        else { s.length=hour; s.left=budget; }
      }
      return s;
    }
  } catch {}
  const s={schemaVersion:SCHEMA_VERSION,focus:25,rest:5,total:0,day:0,sound:'silent',volume:35,chime:true};
  ready(s);
  return s;
}

const el = id => document.getElementById(id);
const main=document.querySelector('main');
const storageKey = 'focus-clock.language';
const key = 'focus-clock.session';
const language = el('language');
const dialog = document.querySelector('dialog');
const errorBar = el('errorBar');
function showErrorBar() {
  if (!errorBar) return;
  if (typeof t === 'object' && t?.errorNotice) {
    setText('errorText', t.errorNotice);
    setText('errorReload', t.reloadApp);
    setText('errorReset', t.resetApp);
  }
  errorBar.hidden = false;
}
window.addEventListener('error', event => {
  if (event?.message || event?.error) showErrorBar();
});
window.addEventListener('unhandledrejection', event => {
  if (event?.reason?.name === 'AbortError') return;
  showErrorBar();
});
if (el('errorReload')) el('errorReload').onclick = () => history.go(0);
if (el('errorReset')) el('errorReset').onclick = () => {
  try {
    localStorage.removeItem(key);
    localStorage.removeItem(storageKey);
  } catch {}
  history.go(0);
};
if (el('errorDismiss')) el('errorDismiss').onclick = () => { errorBar.hidden = true; };
let raw, choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try {
  choice ||= matchLanguage(localStorage.getItem(storageKey));
  raw=localStorage.getItem(key);
} catch {}
let state=loadState(raw), t, manifestURL, noticeTimeout, noticeClearTimeout, hideTimeout, tickTimeout, drag;
let progressAnimation, animationKey, audioWarned = false;
function maybeWarnAudio() {
  if (audioWarned) return;
  if (state.sound !== 'silent' || state.chime) {
    audioWarned = true;
    notice(t.warning);
  }
}
el('version').textContent = RELEASE;
language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name,code));
for (const sound of soundNames) {
  const b=document.createElement('button');
  b.dataset.text=sound;
  b.onclick=()=>chooseSound(sound);
  el('choices').append(b);
}

function translate() {
  const code = choice || detectLanguage(navigator.languages, navigator.language);
  t = messages[code];
  document.documentElement.lang = code;
  document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
  document.title=t.title;
  document.querySelector('meta[name=apple-mobile-web-app-title]').content=t.title;
  const link=document.querySelector('link[rel=manifest]');
  if(link && URL.createObjectURL){
    const root=new URL('./',location.href).toString();
    const manifest={name:t.title,short_name:t.title,lang:code,dir:document.documentElement.dir,
      id:root,start_url:root,scope:root,display:'standalone',background_color:'#000000',theme_color:'#000000',
      icons:[192,512].map(n=>({src:root+'icons/app-'+n+'.png',sizes:n+'x'+n,type:'image/png'}))};
    if(manifestURL) URL.revokeObjectURL(manifestURL);
    manifestURL=URL.createObjectURL(new Blob([JSON.stringify(manifest)],{type:'application/manifest+json'}));
    link.setAttribute('href',manifestURL);
  }
  language.options[0].textContent = t.auto;
  language.value = choice || 'auto';
  for (const id of ['language','help','close']) el(id).setAttribute('aria-label',t[id]);
  for (const node of document.querySelectorAll('[data-label]')) node.setAttribute('aria-label',t[node.dataset.label]);
  for (const node of document.querySelectorAll('[data-text]')) node.textContent = t[node.dataset.text];
  paint();
}
language.onchange = () => {
  choice = matchLanguage(language.value);
  try {
    if (choice) localStorage.setItem(storageKey, choice);
    else localStorage.removeItem(storageKey);
  } catch {}
  if (location.protocol !== 'file:') {
    try {
      const url = new URL(location.href);
      url.searchParams.delete('lang');
      history.replaceState(null,'',url);
    } catch {}
  }
  translate();
};
window.addEventListener('languagechange',()=>{ if (!choice) translate(); });
function save(){
  try {localStorage.setItem(key, JSON.stringify(state));}
  catch {if (t?.memory) notice(t.memory);}
}
function notice(message){
  clearTimeout(noticeTimeout);
  clearTimeout(noticeClearTimeout);
  const box = el('notice');
  box.textContent=message;
  box.hidden=false;
  void box.offsetWidth;
  box.classList.add('visible');
  noticeTimeout=setTimeout(()=>{
    box.classList.remove('visible');
    noticeClearTimeout=setTimeout(()=>{box.hidden=true;},220);
  },3800);
}
function duration(ms){
  const m=Math.floor(ms/minute), lang=document.documentElement.lang;
  const unit=(n,unit)=>new Intl.NumberFormat(lang,{style:'unit',unit,unitDisplay:'short'}).format(n);
  try {return [m>=60?unit(Math.floor(m/60),'hour'):'',m<60||m%60?unit(m%60,'minute'):''].filter(Boolean).join(' ');}
  catch {return Math.floor(m/60)+':'+String(m%60).padStart(2,'0');}
}
function setText(id,value){
  if(el(id).textContent!==value) el(id).textContent=value;
}
function clockText(seconds){
  const two=n=>String(n).padStart(2,'0');
  return two(Math.floor(seconds/60))+':'+two(seconds%60);
}
function phaseLabel(){
  const seconds = Math.floor(state.length/1000);
  if (seconds % 60) return t[state.phase]+' · '+clockText(seconds);
  const minutes = seconds/60;
  const lang = document.documentElement.lang;
  let label = String(minutes);
  if (lang === 'zh-TW' || lang === 'zh-CN') label += ' 分';
  else {
    try {
      label = new Intl.NumberFormat(lang,{style:'unit',unit:'minute',unitDisplay:'short'}).format(minutes);
    } catch { label += ' min'; }
  }
  return t[state.phase]+' · '+label;
}
function paintProgress(ms) {
  const {bar,until,fraction}=progress(state,ms);
  const target=el(bar?'fill':'arc');
  const property=bar?'width':'strokeDasharray';
  const value=bar ? fraction*100+'%' : fraction*100+' 100';
  const key=[state.phase,state.length,state.start,state.left].join('/');
  // The animation timeline can pause during sleep even while wall time advances.
  const drift = progressAnimation && progressAnimation.effect &&
    Math.abs(progressAnimation.effect.getTiming().duration-Number(progressAnimation.currentTime||0)-until);
  if(animationKey!==key || document.hidden || drift>250){
    progressAnimation?.cancel();
    progressAnimation=null;
    animationKey=key;
  }
  if (bar) target.style.width=value;
  else {
    if (fraction===1) target.removeAttribute('stroke-dasharray');
    else target.setAttribute('stroke-dasharray',value);
    const knob = el('knob');
    if (knob) knob.setAttribute('transform', 'rotate(' + (fraction * 360) + ' 100 100)');
  }

  // Animation stops at the next phase change. The numeric
  // clock remains authoritative when the browser throttles background work.
  if(!progressAnimation && !document.hidden && state.start!==null && until>0 &&
      target.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches){
    progressAnimation=target.animate(
      [{[property]:value},{[property]:bar?'0%':'0 100'}],
      {duration:until,fill:'forwards',easing:'linear'});
  }
}
function readout(now) {
  const ms=Math.max(0,remaining(state,now)), secs=Math.ceil(ms/1000);
  setText('time',clockText(secs));
  paintProgress(ms);
  setText('amount',duration(accumulated(state,now)));
}
function paint(){
  const running=state.start!==null, active=running||state.paused;
  main.classList.toggle('rest',state.phase==='rest');
  el('ring').hidden=state.phase==='rest';
  el('bar').hidden=state.phase!=='rest';
  el('paused').hidden=!state.paused;
  main.classList.toggle('running',running);
  el('finish').hidden=!state.paused;
  el('digits').disabled=running;
  el('digits').setAttribute('aria-label',state.paused?t.remaining:running?t[state.phase]:t.minutes);
  el('editHint').hidden=running;
  el('ring').tabIndex=active?-1:0;
  el('ring').setAttribute('aria-disabled',String(active));
  el('ring').setAttribute('aria-valuenow',state.focus);
  el('play').toggleAttribute('hidden',running);
  el('pause').toggleAttribute('hidden',!running);
  setText('action',t[running?'pause':state.paused?'resume':'start']);
  setText('phase',phaseLabel());
  setText('soundLabel',t[state.sound]);
  setText('preset',state.focus+' / '+state.rest);
  el('rhythm').setAttribute('aria-label',t.minutes+' '+el('preset').textContent);
  el('sounds').setAttribute('aria-label',t.sounds+' · '+t[state.sound]);
  el('volume').value=state.volume;
  el('chime').checked=state.chime;
  for(const b of el('choices').children)b.setAttribute('aria-pressed',b.dataset.text===state.sound);
  readout(Date.now());
}
function quiet(on){
  main.classList.toggle('quiet',on);
  el('reveal').hidden=!on;
  if(on && document.activeElement!==document.body) document.activeElement.blur();
}
function reveal(){
  quiet(false);
  clearTimeout(hideTimeout);
  if(state.start!==null) hideTimeout=setTimeout(()=>{
    if(!document.querySelector('dialog[open]') && state.start!==null) quiet(true);
  },4500);
}
el('reveal').onclick=reveal;
document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||e.key==='Escape')return;
  const openDialog = document.querySelector('dialog[open]');
  const inField = e.target?.matches?.('input,textarea,select,[contenteditable]');
  if(e.key==='?' && !openDialog && !inField){
    e.preventDefault();
    reveal();
    dialog.showModal();
    return;
  }
  if((e.code==='Space'||e.key===' ') && !openDialog && !inField){
    const interactive = e.target?.closest?.('button,a,summary');
    if(!interactive || interactive===el('reveal') || interactive===el('mainAction')){
      e.preventDefault();
      if(!e.repeat){
        if(main.classList.contains('quiet')) reveal();
        el('mainAction').click();
      }
      return;
    }
  }
  if(main.classList.contains('quiet')){
    reveal();e.preventDefault();el('mainAction').focus();
  } else if(state.start!==null) reveal();
});
main.addEventListener('pointerdown',()=>{if(!main.classList.contains('quiet')) reveal();});
for(const d of document.querySelectorAll('dialog')){
  d.addEventListener('close',()=>{reveal();ambient();});
  d.addEventListener('click',e=>{
    if(e.target.hasAttribute('data-close')) { d.close(); return; }
    if((d===dialog || d===el('audio')) && e.target===d){
      const r=d.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) d.close();
    }
  });
}
let shareTimeout, shareClearTimeout;
const shareURL = 'https://peterkuo.github.io/focus-clock/';
function setShareStatus(key, suffix = '') {
  clearTimeout(shareTimeout);
  clearTimeout(shareClearTimeout);
  const status = el('shareStatus');
  if (!key) {
    status.className = '';
    delete status.dataset.text;
    status.textContent = '';
    return;
  }
  if (suffix) {
    status.className = 'fallback';
    delete status.dataset.text;
    status.textContent = t[key] + suffix;
  } else {
    status.className = 'toast';
    status.dataset.text = key;
    status.textContent = t[key];
    void status.offsetWidth;
    status.classList.add('visible');
    shareTimeout = setTimeout(() => {
      status.classList.remove('visible');
      shareClearTimeout = setTimeout(() => setShareStatus(''), 240);
    }, 1800);
  }
}
el('shareApp').onclick = async () => {
  if (navigator.share) {
    try {
      await navigator.share({ title: t.title, url: shareURL });
      return;
    } catch (err) {
      if (err?.name === 'AbortError') return;
    }
  }
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(shareURL);
      setShareStatus('shareCopied');
      return;
    }
  } catch {}
  try {
    const box = document.createElement('textarea');
    box.value = shareURL;
    box.setAttribute('readonly', '');
    box.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
    dialog.append(box);
    box.select();
    const ok = document.execCommand('copy');
    box.remove();
    if (ok) { setShareStatus('shareCopied'); return; }
  } catch {}
  setShareStatus('shareFailed', ' ' + shareURL);
};
dialog.addEventListener('close', () => setShareStatus(''));
el('help').onclick=()=>dialog.showModal();
el('rhythm').onclick=()=>{
  if(drag)return;
  el('work').value=state.focus;
  el('rest').value=state.rest;
  el('next').hidden=state.start===null&&!state.paused;
  el('settings').showModal();
};
const leftMin=el('leftMin'),leftSec=el('leftSec');
el('digits').onclick=()=>{
  if(drag || state.start!==null)return;
  if(!state.paused){el('rhythm').click();return;}
  [leftMin.value,leftSec.value]=clockText(Math.ceil(state.left/1000)).split(':');
  const maxSeconds=Math.ceil(available(state)/1000);
  leftMin.max=Math.floor(maxSeconds/60);
  el('allowed').textContent='00:01 – '+clockText(maxSeconds);
  leftSec.setCustomValidity('');
  el('adjust').showModal();
};
el('editRemaining').oninput=()=>{
  const secs=leftMin.valueAsNumber*60+leftSec.valueAsNumber;
  leftSec.setCustomValidity(secs===0 || secs>Math.ceil(available(state)/1000) ? el('allowed').textContent : '');
};
el('editRemaining').onsubmit=e=>{
  e.preventDefault();
  if(!adjustRemaining(state,leftMin.valueAsNumber,leftSec.valueAsNumber))return;
  save();paint();el('adjust').close();
};
function fitKeyboard(){
  const sheet=document.querySelector('#settings[open],#adjust[open]');
  if(!sheet || !window.visualViewport)return;
  const {height,offsetTop}=window.visualViewport;
  sheet.style.setProperty('--available',Math.max(110,height-24)+'px');
  sheet.style.top=(offsetTop*2+height-innerHeight)+'px';
  if(sheet.contains(document.activeElement))
    document.activeElement.scrollIntoView({block:'nearest'});
}
window.visualViewport?.addEventListener('resize',fitKeyboard);
window.visualViewport?.addEventListener('scroll',fitKeyboard);
for (const sheet of [el('settings'),el('adjust')])
  sheet.addEventListener('close',()=>sheet.removeAttribute('style'));
el('edit').onsubmit=e=>{
  e.preventDefault();
  if(!validMinutes(el('work').valueAsNumber)||!validMinutes(el('rest').valueAsNumber))return;
  state.focus=el('work').valueAsNumber;
  state.rest=el('rest').valueAsNumber;
  if(state.start===null&&!state.paused) ready(state);
  save();paint();el('settings').close();
};
function turn(value){
  state.focus=Math.min(limit,Math.max(1,value));
  ready(state);paint();
}
const ring=el('ring');
ring.onkeydown=e=>{
  if(state.start!==null||state.paused)return;
  const delta={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1,Home:-limit,End:limit}[e.key];
  if(delta){e.preventDefault();turn(state.focus+delta);save();}
};
function angle(e){
  const r=ring.getBoundingClientRect();
  return Math.atan2(e.clientY-r.top-r.height/2,e.clientX-r.left-r.width/2);
}
ring.onpointerdown=e=>{
  if(state.start!==null||state.paused||drag||e.button!==0||!e.isPrimary)return;
  const r=ring.getBoundingClientRect();
  if(Math.hypot(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2)>r.width/2)return;
  ring.setPointerCapture(e.pointerId);
  ring.classList.add('dragging');
  drag={id:e.pointerId,angle:angle(e),value:state.focus,original:state.focus};
};
ring.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return;
  const a=angle(e), delta=a-drag.angle;
  drag.angle=a;
  drag.value=Math.max(1,Math.min(limit,drag.value+Math.atan2(Math.sin(delta),Math.cos(delta))*30/Math.PI));
  if(Math.round(drag.value)!==state.focus)turn(Math.round(drag.value));
};
ring.onlostpointercapture=ring.onpointercancel=ring.onpointerup=e=>{
  if(drag?.id!==e.pointerId)return;
  if(e.type==='pointercancel')turn(drag.original);
  ring.classList.remove('dragging');
  drag=null;save();
};
let wake,requesting=false;
async function screenOn(){
  if(state.start===null||document.hidden){wake?.release().catch(()=>{});wake=null;return;}
  if(wake||requesting||!navigator.wakeLock)return;
  requesting=true;
  try {
    const lock=await navigator.wakeLock.request('screen');
    wake=lock;
    lock.onrelease=()=>{if(wake===lock)wake=null;};
    if(document.hidden||state.start===null)await lock.release();
  } catch {}
  finally{requesting=false;}
}
if (document.fullscreenEnabled === false || !document.documentElement.requestFullscreen) {
  el('full').hidden = true;
}
el('full').onclick=async()=>{
  try{
    if(document.fullscreenElement)await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {notice(t.noFull);}
};
document.addEventListener('fullscreenchange',()=>el('full').setAttribute('aria-pressed',Boolean(document.fullscreenElement)));
function changed(){
  save();paint();reveal();screenOn();ambient();
}
function tick(){
  clearTimeout(tickTimeout);
  const now=Date.now();
  if(advance(state,now)){
    changed();
    if(state.chime&&!document.hidden)bell();
    if(state.start===null)notice(t.done);
  }else readout(now);
  const delay=state.start===null?minute-now%minute:
    (remaining(state,now)%1000||1000);
  tickTimeout=setTimeout(tick,delay+5);
}
el('mainAction').onclick=()=>{
  if(drag)return;
  clearTimeout(noticeTimeout);clearTimeout(noticeClearTimeout);
  el('notice').classList.remove('visible');el('notice').hidden=true;
  const now=Date.now();
  if(advance(state,now)){changed();tick();return;}
  if(state.start!==null){
    settle(state,now);state.paused=true;
  }else{
    if(state.sound!=='silent'||state.chime)enableAudio();
    state.start=now;state.paused=false;
    maybeWarnAudio();
  }
  changed();tick();
};
let held;
const finish=el('finish');
function cancelHold(){clearTimeout(held);held=null;finish.classList.remove('hold');}
function beginHold(){
  if(held||!state.paused)return;
  finish.classList.add('hold');
  held=setTimeout(()=>{
    cancelHold();if(!state.paused)return;
    ready(state);changed();tick();
  },1200);
}
finish.onpointerdown=e=>{if(e.button===0){finish.setPointerCapture(e.pointerId);beginHold();}};
finish.oncontextmenu=e=>e.preventDefault();
finish.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();beginHold();}};
finish.onpointerup=finish.onpointercancel=finish.onlostpointercapture=finish.onblur=finish.onkeyup=cancelHold;
window.addEventListener('blur',cancelHold);
document.addEventListener('visibilitychange',()=>{tick();screenOn();});
window.addEventListener('storage',e=>{
  if(e.key===key && e.newValue){
    if(el('adjust').open)el('adjust').close();
    drag=null;cancelHold();state=loadState(e.newValue);paint();reveal();screenOn();ambient();tick();
  }
});

// Offline soundscapes. Loop one generated buffer instead of continuously
// scheduling samples on the main thread. No silent keep-alive source.
let audio, gain, playing, previewTimeout;
const buffers=new Map();
function enableAudio(){
  try{
    if(!audio){
      audio=new (window.AudioContext||window.webkitAudioContext)();
      gain=audio.createGain();gain.gain.value=state.volume/100;
      gain.connect(audio.destination);
    }
    audio.resume().catch(()=>notice(t.warning));
  }catch{notice(t.warning);}
}
function bell(){
  if(!audio)return;
  for(const [index,hz] of [659,988].entries()){
    const start=audio.currentTime+index*.23;
    const osc=audio.createOscillator(), g=audio.createGain();
    osc.frequency.value=hz;
    g.gain.setValueAtTime(0,start);
    g.gain.linearRampToValueAtTime(.4,start+.02);
    g.gain.exponentialRampToValueAtTime(.0001,start+1.7);
    osc.connect(g).connect(gain);osc.start(start);osc.stop(start+1.8);
  }
}
function soundBuffer(kind){
  if(buffers.has(kind))return buffers.get(kind);
  const rate=24000, size=rate*16;
  const buffer=audio.createBuffer(2,size,rate);
  for(let ch=0;ch<2;ch++){
    const out=buffer.getChannelData(ch);
    let low=0,mid=0,high=0;
    for(let i=0;i<size;i++){
      const noise=Math.random()*2-1;
      low+=.025*(noise-low);mid+=.14*(noise-mid);high+=.63*(noise-high);
      if(kind==='sea'){
        const a=i/size*2*Math.PI;
        const wave=.56+.29*Math.sin(2*a)+.12*Math.cos(3*a+ch*.4);
        out[i]=(low*1.8+mid*.28+high*wave*.16)*wave;
      }else if(kind==='rain')out[i]=.63*low+.37*mid+.11*high;
      else out[i]=low*.8+mid*.12;
    }
    // Resonant droplets, or cup clinks over overlapping, wordless voices.
    function tone(at,hz,duration,level,voice=false){
      const f=hz*2*Math.PI/rate;
      for(let j=0;j<rate*duration;j++){
        const t=j/(rate*duration);
        const envelope=voice?Math.sin(t*Math.PI)**2:Math.min(1,t*35)*Math.exp(-6*t);
        const phase=f*j*(1+.045*t);
        out[(at+j)%size]+=level*envelope*(Math.sin(phase)+(voice ? .44*Math.sin(phase*3):0));
      }
    }
    if(kind==='rain'){
      for(let i=0;i<540;i++)tone(Math.floor(Math.random()*size),650+Math.random()*2400,.055,.07*Math.random());
    }
    if(kind==='cafe'){
      for(let i=0;i<56;i++){
        const at=Math.floor(Math.random()*size), hz=105+Math.random()*142;
        for(let j=0;j<5;j++)tone(at+j*5200,hz*(.95+Math.random()*.14),.28,.036*Math.random(),true);
      }
      for(const at of [1.4,1.52,6.2,10.3,10.6,14.1]){
        tone(Math.round(at*rate),1650+ch*5,.32,.053);
        tone(Math.round(at*rate),2790+ch*7,.2,.026);
      }
    }
    for(let i=0;i<240;i++){
      out[i]*=i/240;out[size-i-1]*=i/240;
    }
  }
  buffers.set(kind,buffer);
  return buffer;
}
function ambient(preview=false){
  clearTimeout(previewTimeout);
  const kind=state.sound;
  if(!audio)return;
  const play=(preview||state.start!==null)&&kind!=='silent';
  if(playing && (!play||playing.kind!==kind)){
    const {source,level}=playing;
    level.gain.setTargetAtTime(0,audio.currentTime,.05);
    source.stop(audio.currentTime+.3);playing=null;
  }
  if(play&&!playing){
    const source=audio.createBufferSource(),level=audio.createGain();
    source.buffer=soundBuffer(kind);source.loop=true;
    level.gain.value=0;level.gain.setTargetAtTime(.85,audio.currentTime,.12);
    source.connect(level).connect(gain);source.start();
    playing={kind,source,level};
  }
  if(preview)previewTimeout=setTimeout(()=>ambient(),5000);
}
function chooseSound(sound){
  state.sound=sound;
  if(sound!=='silent')enableAudio();
  save();paint();ambient(true);
}
el('sounds').onclick=()=>el('audio').showModal();
el('volume').oninput=e=>{
  state.volume=Number(e.target.value);
  if(gain)gain.gain.setTargetAtTime(state.volume/100,audio.currentTime,.03);
  save();
};
el('chime').onchange=e=>{
  state.chime=e.target.checked;
  if(state.chime){enableAudio();bell();}
  save();
};
translate();tick();screenOn();reveal();
if(state.start!==null){
  maybeWarnAudio();
  document.addEventListener('pointerup',()=>{
    if(state.start!==null&&(state.chime||state.sound!=='silent')){enableAudio();ambient();}
  },{once:true});
}

/* BPMN Procesværktøj: kerne (tilstand, hjælpere, skal, router, modal). Alle data gemmes lokalt i browseren. */
(function(){
'use strict';
const App = window.App = {};
const LS = 'bpmnruc.v1';

/* ---------------- ikoner ---------------- */
const I = {
  grid:'<rect x="3" y="3" width="7" height="9"/><rect x="14" y="3" width="7" height="5"/><rect x="14" y="12" width="7" height="9"/><rect x="3" y="16" width="7" height="5"/>',
  folder:'<path d="M3 6a1 1 0 0 1 1-1h5l2 2h9a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/>',
  flow:'<circle cx="5" cy="12" r="2.5"/><rect x="10" y="9" width="6" height="6" rx="1"/><path d="M7.5 12H10M16 12h2"/><path d="M20.5 9.5 23 12l-2.5 2.5L18 12z"/>',
  pen:'<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13 7l4 4"/>',
  doc:'<path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
  users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"/>',
  alert:'<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17h.01"/>',
  shield:'<path d="M9 12l2 2 4-4"/><path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/>',
  bulb:'<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
  book:'<path d="M4 4h11a3 3 0 0 1 3 3v14H7a3 3 0 0 1-3-3z"/><path d="M4 18a3 3 0 0 1 3-3h11"/>',
  play:'<circle cx="12" cy="12" r="10"/><path d="M10 8l6 4-6 4z"/>',
  cog:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
  plus:'<path d="M12 5v14M5 12h14"/>', minus:'<path d="M5 12h14"/>', x:'<path d="M6 6l12 12M18 6 6 18"/>', menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
  chev:'<path d="m9 6 6 6-6 6"/>', chevd:'<path d="m6 9 6 6 6-6"/>', chevu:'<path d="m6 15 6-6 6 6"/>', arrowr:'<path d="M5 12h14M13 6l6 6-6 6"/>', arrowl:'<path d="M19 12H5M11 6l-6 6 6 6"/>',
  download:'<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>', upload:'<path d="M12 21V9M7 14l5-5 5 5M5 3h14"/>',
  print:'<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8"/><path d="M6 14h12v7H6z"/>',
  trash:'<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>', edit:'<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>', check:'<path d="M5 12l5 5 9-10"/>',
  undo:'<path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>', redo:'<path d="m15 14 5-5-5-5"/><path d="M20 9H9a5 5 0 0 0 0 10h3"/>',
  fit:'<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>', magic:'<path d="m4 20 12-12M14 4l1 2 2 1-2 1-1 2-1-2-2-1 2-1zM19 11l.7 1.3L21 13l-1.3.7L19 15l-.7-1.3L17 13l1.3-.7z"/>',
  copy:'<rect x="8" y="8" width="13" height="13" rx="1"/><path d="M16 8V4a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h4"/>',
  pause:'<circle cx="12" cy="12" r="9"/><path d="M10 9v6M14 9v6"/>', step:'<path d="M6 5l8 7-8 7z"/><path d="M18 5v14"/>', refresh:'<path d="M20 11a8 8 0 0 0-14.5-4.5L4 8M4 4v4h4M4 13a8 8 0 0 0 14.5 4.5L20 16M20 20v-4h-4"/>',
  tag:'<path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9z"/><circle cx="8" cy="8" r="1.5"/>', layers:'<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',
  target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>', table:'<rect x="3" y="4" width="18" height="16"/><path d="M3 9h18M3 14h18M9 4v16"/>',
  star:'<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/>', file:'<path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z"/><path d="M14 3v5h5"/>',
  link:'<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>', lock:'<rect x="5" y="11" width="14" height="10" rx="1"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  monitor:'<rect x="3" y="4" width="18" height="12" rx="1"/><path d="M8 20h8M12 16v4"/>', mail:'<rect x="3" y="5" width="18" height="14" rx="1"/><path d="m3 7 9 6 9-6"/>',
  list:'<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>', more:'<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>', help:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 17h.01"/>',
  image:'<rect x="3" y="4" width="18" height="16" rx="1"/><circle cx="9" cy="10" r="2"/><path d="m21 17-6-6-9 9"/>', code:'<path d="m8 8-5 4 5 4M16 8l5 4-5 4M14 5l-4 14"/>'
};
const ic = App.ic = (n, cls) => `<svg class="ic${cls?' '+cls:''}" viewBox="0 0 24 24" aria-hidden="true">${I[n]||''}</svg>`;

/* ---------------- hjælpere ---------------- */
const $ = App.$ = (s, r) => (r||document).querySelector(s);
const $$ = App.$$ = (s, r) => [...(r||document).querySelectorAll(s)];
const esc = App.esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
App.nl = v => esc(v).replace(/\n/g, '<br>');
App.uid = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
const pad = n => String(n).padStart(2, '0');
App.fdate = s => { if(!s) return ''; const d = new Date(s); return `${d.getDate()}.${d.getMonth()+1}.${d.getFullYear()}`; };
App.ftime = s => { if(!s) return ''; const d = new Date(s); return `${App.fdate(s)} kl. ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
App.fh = h => { if(!h) return '0 t'; if(h < 1) return Math.round(h*60) + ' min'; if(h < 15) return (Math.round(h*10)/10).toString().replace('.', ',') + ' t'; return (Math.round(h/7.4*10)/10).toString().replace('.', ',') + ' arbejdsdage'; };
App.download = (name, data, type) => { const b = data instanceof Blob ? data : new Blob([data], {type:type||'text/plain'}); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 400); };
App.slug = s => String(s||'proces').toLowerCase().replace(/[æ]/g,'ae').replace(/[ø]/g,'oe').replace(/[å]/g,'aa').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'') || 'proces';

/* ---------------- tilstand ---------------- */
let S = null;
App.S = () => S;
App.P = () => S.procs.find(p => p.id === S.cur) || null;
function load(){
  try { S = JSON.parse(localStorage.getItem(LS) || 'null'); } catch(e){ S = null; }
  if(!S || !Array.isArray(S.procs)) S = {procs:[], cur:null, terms:false, seen:false, saved:null};
  if(!S.procs.length && !S.seeded){
    const p = App.fromTemplate('ide'); p.name = 'Fra idé til digitalt projekt (eksempel)'; p.example = true; p.status = 'Til godkendelse'; p.version = '0.3';
    App.log(p, 'Eksempel oprettet fra skabelon'); S.procs.push(p); S.cur = p.id; S.seeded = true; App.save(true);
  }
}
App.save = quiet => { S.saved = new Date().toISOString(); const p = App.P(); if(p && !quiet) p.updated = S.saved;
  try { localStorage.setItem(LS, JSON.stringify(S)); } catch(e){ App.toast('Kunne ikke gemme: browserens lager er fuldt', 'alert'); }
  if(App._booted) App.renderStatus(); };
App.log = (p, txt) => { p.log = p.log || []; p.log.unshift({t:new Date().toISOString(), txt}); if(p.log.length > 200) p.log.length = 200; };
App.addProc = (p, go) => { S.procs.unshift(p); S.cur = p.id; App.save(); if(go) App.go(go); };

/* ---------------- skal ---------------- */
const RAIL = [['oversigt','Processer','grid'], ['ny','Ny','plus'], ['hjaelp','Symboler','book'], ['velkommen','Om','info']];
const TABS = App.TABS = [['tegn','Tegn','pen'], ['afspil','Afspil','play'], ['tjek','Tjek','shield'], ['ord','I ord','doc'], ['roller','Roller','users'], ['versioner','Versioner','layers'], ['eksport','Del','download']];
App.tip = (text, title) => `<button type="button" class="tipb" data-tip="${esc(text)}"${title ? ` data-tip-t="${esc(title)}"` : ''} aria-label="Mere info">${ic('info')}</button>`;
App.renderShell = () => {
  const p = App.P(), cur = App._v || App.route().v, inProc = TABS.some(t => t[0] === cur);
  $('#side').innerHTML = `<div class="rail">${RAIL.map(([k,l,i]) => `<a href="${k === 'ny' ? '#/guide' : '#/' + k}" data-rail="${k}" class="${cur === k || (k === 'oversigt' && inProc) || (k === 'ny' && cur === 'guide') ? 'on' : ''}">${ic(i)}<span>${l}</span></a>`).join('')}</div>
    <div class="rail-foot"><a class="tipb" href="../prince/" data-tip="Åbn PRINCE2-prototypen">${ic('link')}</a>${App.tip('Prototype af Kasper Bergstrøm til RUC Digital, december 2026. Alt gemmes kun i din egen browser.')}</div>`;
  $('[data-rail=ny]').onclick = e => { e.preventDefault(); App.newProcDialog(); };
  const tabs = $('#ptabs'); tabs.hidden = !(p && inProc);
  if(p && inProc){
    const c = App.check(p), e = c.filter(x => x.lvl === 'e').length, w = c.filter(x => x.lvl === 'w').length;
    tabs.innerHTML = TABS.map(([k,l,i]) => `<a href="#/${k}" class="${cur === k ? 'on' : ''}">${ic(i)}<span>${l}</span>${k === 'tjek' ? (e ? `<em class="bdg r">${e}</em>` : w ? `<em class="bdg a">${w}</em>` : `<em class="bdg g">${ic('check')}</em>`) : ''}</a>`).join('');
  }
  $('#projsel').innerHTML = p ? `${ic('flow')}<span>${esc(p.name)}</span>${ic('chevd')}` : `${ic('flow')}<span>Vælg proces</span>${ic('chevd')}`;
  $('#terms').innerHTML = `<span class="sw${S.terms?' on':''}"><i></i></span><span class="tl">BPMN-navne</span>`;
  $('#terms').dataset.tip = S.terms ? 'Skjul de officielle BPMN-navne' : 'Vis de officielle BPMN-navne ved siden af de almindelige';
  App.renderStatus();
};
App.renderStatus = () => {
  const p = App.P(); const t = S.saved ? new Date(S.saved) : null;
  const e = p ? App.check(p).filter(x => x.lvl === 'e').length : 0;
  $('#statusbar').innerHTML = `<span><span class="led"></span>Gemt${t ? ' ' + pad(t.getHours()) + ':' + pad(t.getMinutes()) : ''}</span>` +
    (p ? `<span><b>${esc(p.name)}</b></span><span class="hide-m">${esc(p.status)} · v${esc(p.version)}</span><span class="hide-m">${e ? e + ' fejl' : 'Ingen fejl'}</span>` : '') +
    `<span class="sp hide-m">BPMN 2.0 · prototype</span>`;
};

/* ---------------- router ---------------- */
App.route = () => { const h = (location.hash || '#/oversigt').slice(2).split('/'); return {v:h[0] || 'oversigt', id:h[1] || null, x:h[2] || null}; };
App.go = h => { if(location.hash === h) App.render(); else location.hash = h; };
App.views = {}; App.titles = {};
App.render = () => {
  const r = App.route(); let p = App.P();
  App.hideTip();
  if(App.leave) { try { App.leave(); } catch(e){} App.leave = null; }
  const free = ['oversigt','guide','hjaelp','velkommen','del'];
  let v = App.views[r.v] ? r.v : 'oversigt';
  if(r.id && !free.includes(v) && S.procs.some(x => x.id === r.id) && S.cur !== r.id){ S.cur = r.id; App.save(true); p = App.P(); }
  if(!p && !free.includes(v)) v = 'oversigt';
  App._v = v; App.renderShell();
  const page = $('#page'), main = $('#main');
  main.classList.toggle('edfull', v === 'tegn');
  page.className = 'page' + (v === 'tegn' ? ' edfull' : '');
  try { page.innerHTML = ''; App.views[v](page, r, p); }
  catch(e){ console.error(e); page.innerHTML = `<div class="banner">${ic('alert')}<div><b>Der opstod en fejl i visningen.</b><br><span class="small mono">${esc(e.message)}</span></div></div>`; }
  if(App._lastView !== v) main.scrollTop = 0;
  App._lastView = v;
  document.title = (App.titles[v] || 'Procesværktøj') + (p && !free.includes(v) ? ' · ' + p.name : '') + ' · BPMN';
};

App.header = o => `<div class="ph">${o.icon ? `<span class="ph-ic">${ic(o.icon)}</span>` : ''}<h1>${o.title}</h1>${o.tip ? App.tip(o.tip) : ''}<div class="acts">${o.acts || ''}</div></div>`;

/* ---------------- hover-info ---------------- */
let tipEl = null, tipFor = null;
App.hideTip = () => { if(tipEl) tipEl.remove(); tipEl = tipFor = null; };
const showTip = el => {
  App.hideTip(); if(!el.dataset.tip && !el.dataset.tipT) return;
  tipFor = el; tipEl = document.createElement('div'); tipEl.className = 'tipbox';
  tipEl.innerHTML = (el.dataset.tipT ? `<b>${esc(el.dataset.tipT)}</b>` : '') + esc(el.dataset.tip || '');
  document.body.appendChild(tipEl);
  const r = el.getBoundingClientRect(), w = tipEl.offsetWidth, h = tipEl.offsetHeight, vw = innerWidth, vh = innerHeight;
  let x = Math.max(8, Math.min(vw - w - 8, r.left + r.width/2 - w/2)), y = r.bottom + 8;
  if(y + h > vh - 8) y = Math.max(8, r.top - h - 8);
  tipEl.style.left = x + 'px'; tipEl.style.top = y + 'px';
};
App.initTips = () => {
  document.addEventListener('mouseover', e => { const t = e.target.closest && e.target.closest('[data-tip],[data-tip-t]'); if(t !== tipFor){ if(t) showTip(t); else App.hideTip(); } });
  document.addEventListener('focusin', e => { const t = e.target.closest && e.target.closest('.tipb'); if(t) showTip(t); });
  document.addEventListener('focusout', App.hideTip);
  document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('.tipb'); if(t && t.tagName === 'BUTTON'){ e.preventDefault(); showTip(t); } });
  document.addEventListener('scroll', App.hideTip, true);
};

/* ---------------- toast og modal ---------------- */
App.toast = (msg, icon) => {
  $$('.toast').forEach(t => t.remove());
  const t = document.createElement('div'); t.className = 'toast'; t.innerHTML = ic(icon||'check') + esc(msg);
  document.body.appendChild(t); setTimeout(() => t.remove(), 2800);
};
App.modal = o => {
  App.closeModal();
  const w = document.createElement('div'); w.className = 'scrim'; w.id = 'scrim';
  w.innerHTML = `<div class="modal${o.wide?' wide':''}" role="dialog" aria-modal="true"><div class="m-h">${o.icon?ic(o.icon):''}<h3>${o.title}</h3><button class="btn ghost sm x" data-close aria-label="Luk">${ic('x')}</button></div>
    <div class="m-b">${o.body}</div>${o.foot !== false ? `<div class="m-f">${o.foot || '<span class="sp"></span><button class="btn" data-close>Luk</button>'}</div>` : ''}</div>`;
  w.addEventListener('mousedown', e => { if(e.target === w) App.closeModal(); });
  w.addEventListener('click', e => { if(e.target.closest('[data-close]')) App.closeModal(); });
  document.body.appendChild(w);
  const f = w.querySelector('input:not([type=checkbox]):not([type=file]),textarea'); if(f && !o.nofocus) setTimeout(() => f.focus(), 30);
  if(o.mount) o.mount(w);
  return w;
};
App.closeModal = () => { const m = $('#scrim'); if(m) m.remove(); };
App.confirm = (title, text, ok, label) => App.modal({title, icon:'alert', nofocus:true, body:`<p style="margin:0">${text}</p>`,
  foot:`<span class="sp"></span><button class="btn" data-close>Fortryd</button><button class="btn pri" id="okbtn">${label||'OK'}</button>`,
  mount: w => $('#okbtn', w).onclick = () => { App.closeModal(); ok(); }});

/* ---------------- vælg og opret proces ---------------- */
App.openProcs = () => {
  App.modal({title:'Vælg proces', icon:'flow', body: S.procs.length ? `<div class="list">${S.procs.map(p => `<div class="li pick" data-p="${p.id}"><span class="ref">v${esc(p.version)}</span><div class="grow"><b>${esc(p.name)}</b><div class="small muted">${esc(p.status)} · ${p.lanes.length} roller · ${p.nodes.filter(n => n.type==='task'||n.type==='sub').length} opgaver</div></div>${p.id===S.cur ? '<span class="pill g">Valgt</span>' : ''}</div>`).join('')}</div>` : '<div class="empty">Ingen processer endnu.</div>',
    foot:`<button class="btn" data-all>${ic('grid')}Alle processer</button><span class="sp"></span><button class="btn pri" data-new>${ic('plus')}Ny proces</button>`,
    mount: w => { $$('[data-p]', w).forEach(el => el.onclick = () => { S.cur = el.dataset.p; App.save(true); App.closeModal(); App.go('#/tegn'); });
      $('[data-new]', w).onclick = () => App.newProcDialog(); $('[data-all]', w).onclick = () => { App.closeModal(); App.go('#/oversigt'); }; }});
};
App.newProcDialog = () => {
  App.modal({title:'Ny proces', icon:'plus', wide:true, nofocus:true, foot:false, body:`
    <div class="ways">
      <button class="way" data-w="guide" data-tip="Svar på hvem der gør hvad. Systemet tegner diagrammet. Bedst, hvis du aldrig har tegnet en proces.">${ic('bulb')}<b>Byg med spørgsmål</b><span>Systemet tegner for dig</span></button>
      <button class="way" data-w="blank" data-tip="Start med et tomt tegnebræt og træk symbolerne ind.">${ic('pen')}<b>Tegn selv</b><span>Tomt tegnebræt</span></button>
    </div>
    <h4 class="mt">${ic('copy')}Skabeloner</h4>
    <div class="tpls">${App.TEMPLATES.map(t => `<button class="tpl" data-t="${t.k}" data-tip="${esc(t.d)}"><div class="tpl-img">${App.svg(App.fromTemplate(t.k), {fit:true, margin:6, idp:'t'+t.k})}</div><b>${esc(t.name)}</b></button>`).join('')}</div>`,
    mount: w => {
      $('[data-w=guide]', w).onclick = () => { App.closeModal(); App.startGuide(); };
      $('[data-w=blank]', w).onclick = () => { App.closeModal(); App.blankDialog(); };
      $$('[data-t]', w).forEach(b => b.onclick = () => { const p = App.fromTemplate(b.dataset.t); App.log(p, 'Oprettet fra skabelonen "' + p.name + '"'); App.closeModal(); App.addProc(p, '#/tegn'); App.toast('Skabelonen er klar. Ret den til, så den passer til jer.', 'flow'); });
    }});
};
App.blankDialog = () => {
  App.modal({title:'Tegn selv', icon:'pen', body:`<label class="f">Hvad hedder processen?<input class="in" id="bn" placeholder="Fx Indkøb af software"></label>
    <label class="f">Hvem er med? <span class="hint">Én rolle pr. linje</span><textarea class="in" id="br" rows="4" placeholder="Medarbejder&#10;Leder&#10;Økonomi"></textarea></label>`,
    foot:`<span class="sp"></span><button class="btn" data-close>Fortryd</button><button class="btn pri" id="bok">${ic('arrowr')}Opret tegnebræt</button>`,
    mount: w => $('#bok', w).onclick = () => {
      const p = App.newProc({name:$('#bn', w).value.trim() || 'Ny proces'});
      const roles = $('#br', w).value.split('\n').map(x => x.trim()).filter(Boolean); (roles.length ? roles : ['Rolle 1']).forEach(r => p.lanes.push(App.newLane(r)));
      p.nodes.push(App.newNode('start', {name:'Start', lane:p.lanes[0].id, x:App.X0 + 60, ly:75}));
      App.log(p, 'Oprettet som tomt tegnebræt'); App.closeModal(); App.addProc(p, '#/tegn');
    }});
};

/* ---------------- start ---------------- */
App.start = () => {
  load();
  if(S.cur && !App.P()) S.cur = S.procs[0] ? S.procs[0].id : null;
  window.addEventListener('hashchange', App.render);
  $('#projsel').onclick = App.openProcs;
  $('#terms').onclick = () => { S.terms = !S.terms; App.save(true); App.hideTip(); App.toast(S.terms ? 'Viser nu de officielle BPMN-navne' : 'Viser kun almindelige navne', 'tag'); App.render(); };
  App.initTips();
  document.addEventListener('keydown', e => { if(e.key === 'Escape') App.closeModal(); });
  if(!location.hash) location.replace('#/' + (S.seen ? 'oversigt' : 'velkommen'));
  App._booted = true;
  App.render();
  setInterval(App.renderStatus, 60000);
};
})();

/* BPMN Procesværktøj: tegnebrættet (træk og slip, forbind, egenskaber, fortryd, zoom). */
(function(){
'use strict';
const App = window.App;
const {$, $$, esc, ic} = App;
const T = App.T, K = App.K;
const E = App.E = {sel:null, views:{}, hist:{}, drag:null};
const snap10 = v => Math.round(v / 10) * 10;

/* ---------------- fortryd ---------------- */
const H = p => E.hist[p.id] || (E.hist[p.id] = {u:[], r:[]});
const pack = p => JSON.stringify({name:p.name, lanes:p.lanes, nodes:p.nodes, flows:p.flows, owner:p.owner, purpose:p.purpose, trigger:p.trigger, outcome:p.outcome});
const unpack = (p, s) => Object.assign(p, JSON.parse(s));
App.snap = p => { const h = H(p); h.u.push(pack(p)); if(h.u.length > 80) h.u.shift(); h.r = []; };
const undo = () => { const p = App.P(), h = H(p); if(!h.u.length) return App.toast('Der er intet at fortryde', 'info'); h.r.push(pack(p)); unpack(p, h.u.pop()); E.sel = null; App.save(); refresh(true); };
const redo = () => { const p = App.P(), h = H(p); if(!h.r.length) return; h.u.push(pack(p)); unpack(p, h.r.pop()); E.sel = null; App.save(); refresh(true); };

/* ---------------- handlinger på modellen ---------------- */
const P = () => App.P();
const node = id => App.node(P(), id);
const addFlow = (from, to, label) => {
  const p = P(); if(from === to) return null;
  const a = node(from), b = node(to); if(!a || !b) return null;
  const assoc = ['doc','note'].includes(a.type) || ['doc','note'].includes(b.type);
  if(!assoc){
    if(a.type === 'end') { App.toast('Efter "Slut" sker der ikke mere', 'info'); return null; }
    if(b.type === 'start') { App.toast('Der kan ikke gå en pil ind i "Start"', 'info'); return null; }
  }
  if(p.flows.some(f => f.from === from && f.to === to)) { App.toast('Der er allerede en pil her', 'info'); return null; }
  const f = {id:App.uid(), from, to, label:label||'', assoc};
  if(!assoc && a.type === 'xor' && !label){ const n = App.flowsFrom(p, from).length; f.label = n === 0 ? 'Ja' : n === 1 ? 'Nej' : ''; }
  p.flows.push(f); return f;
};
const free = (p, n) => { /* skub ned, hvis pladsen er optaget */
  const G = App.geo(p); let guard = 0;
  while(guard++ < 12 && p.nodes.some(m => m !== n && m.lane === n.lane && Math.abs(m.x - n.x) < (T[m.type].w + T[n.type].w)/2 + 10 && Math.abs(m.ly - n.ly) < (T[m.type].h + T[n.type].h)/2 + 24)){
    n.ly += 110; const l = p.lanes.find(l => l.id === n.lane); l.h = Math.max(l.h || 150, n.ly + T[n.type].h/2 + 50);
  }
};
const addAfter = (type, fromId) => {
  const p = P(), a = node(fromId); App.snap(p);
  const n = App.newNode(type, {lane:a.lane, ly:a.ly});
  if(type === 'doc' || type === 'note'){ n.x = a.x + T[a.type].w/2 + 40; n.ly = Math.max(App.minLy(n), a.ly - 74); n.name = type === 'doc' ? 'Dokument' : ''; p.nodes.push(n); free(p, n); p.flows.push({id:App.uid(), from:n.id, to:a.id, label:'', assoc:true}); }
  else {
    n.x = snap10(a.x + T[a.type].w/2 + 70 + T[type].w/2);
    const outs = App.flowsFrom(p, a.id).length;
    if(outs) n.ly = a.ly + outs * 110;
    if(type === 'end') n.name = a.type === 'xor' && outs ? 'Afsluttet' : 'Færdig';
    p.nodes.push(n); free(p, n); addFlow(a.id, n.id);
  }
  E.sel = {k:'n', id:n.id}; App.save(); refresh(true);
  if(type === 'task' || type === 'xor') setTimeout(() => inline(n.id), 30);
};
const addAt = (type, wx, wy) => {
  const p = P(), G = App.geo(p); App.snap(p);
  const lane = App.laneAt(p, G, wy); const L = G.L[lane.id];
  const n = App.newNode(type, {lane:lane.id, x:snap10(Math.max(App.X0 + T[type].w/2 + 12, wx))});
  n.ly = Math.max(App.minLy(n), Math.min(snap10(wy - L.top), L.h - T[type].h/2 - 12));
  if(type === 'start') n.name = 'Start'; if(type === 'end') n.name = 'Færdig';
  p.nodes.push(n); E.sel = {k:'n', id:n.id}; App.save(); refresh(true);
  if(['task','xor','sub','note'].includes(type)) setTimeout(() => inline(n.id), 30);
  return n;
};
const del = () => {
  const p = P(); if(!E.sel) return; App.snap(p);
  if(E.sel.k === 'n'){ p.nodes = p.nodes.filter(n => n.id !== E.sel.id); p.flows = p.flows.filter(f => f.from !== E.sel.id && f.to !== E.sel.id); }
  else p.flows = p.flows.filter(f => f.id !== E.sel.id);
  E.sel = null; App.save(); refresh(true); App.toast('Slettet. Fortryd med Ctrl+Z', 'trash');
};

/* ---------------- visning ---------------- */
let svg, vp, cv;
const view = () => E.views[P().id] || (E.views[P().id] = {x:30, y:30, k:1, fit:true});
const toWorld = e => { const r = svg.getBoundingClientRect(), v = view(); return [(e.clientX - r.left - v.x) / v.k, (e.clientY - r.top - v.y) / v.k]; };
const applyView = () => { const v = view(); vp.setAttribute('transform', `translate(${v.x},${v.y}) scale(${v.k})`); const z = $('#zv'); if(z) z.textContent = Math.round(v.k * 100) + '%'; };
const fit = () => {
  const p = P(), G = App.geo(p), r = cv.getBoundingClientRect(), v = view();
  const k = Math.max(0.3, Math.min(1.15, (r.width - 40) / (G.W + 20), (r.height - 40) / (G.H + 20)));
  v.k = k; v.x = Math.max(10, (r.width - G.W * k) / 2); v.y = Math.max(14, Math.min(40, (r.height - G.H * k) / 2)); v.fit = false; applyView();
};
const zoomAt = (f, cx, cy) => { const v = view(); const nk = Math.max(0.25, Math.min(2.5, v.k * f)); const r = svg.getBoundingClientRect(); const px = cx - r.left, py = cy - r.top; v.x = px - (px - v.x) * nk / v.k; v.y = py - (py - v.y) * nk / v.k; v.k = nk; applyView(); };
let issues = {};
const draw = () => {
  const p = P(); if(!vp) return;
  const o = {sel:E.sel && E.sel.k === 'n' ? E.sel.id : null, selF:E.sel && E.sel.k === 'f' ? E.sel.id : null, pad:!E.drag || E.drag.mode !== 'move', ed:true, idp:'e', issues, meta:true};
  if(E.drag && E.drag.mode === 'conn'){ const a = App.pos(p, node(E.drag.from), App.geo(p)); o.preview = [a.x, a.y, E.drag.p[0], E.drag.p[1]]; o.pad = false; }
  vp.innerHTML = App.diagram(p, o).body;
  applyView();
};
const refresh = full => { issues = App.issueMap(P()); draw(); if(full) props(); bar(); };

/* ---------------- tegnebræt ---------------- */
App.titles.tegn = 'Tegnebræt';
App.views.tegn = (page, r, p) => {
  const focus = E.focus && App.node(p, E.focus) ? E.focus : null; E.focus = null;
  E.sel = focus ? {k:'n', id:focus} : null;
  const pal = App.TORDER.map(t => `<div class="pal-i" data-t="${t}" title="${esc(T[t].help)}"><span class="pal-ic">${palIcon(t)}</span><span class="pal-l"><b>${T[t].plain}</b>${App.S().terms ? `<small>${T[t].bpmn}</small>` : ''}</span></div>`).join('');
  page.innerHTML = `<div class="ed">
    <div class="ed-bar" id="edbar"></div>
    <div class="ed-body">
      <aside class="ed-pal"><h6>Træk ind <span class="hide-m">eller klik</span></h6>${pal}<div class="pal-tip hide-m">${ic('info')}<span>Klik på et element for at sætte det ind efter det valgte. Dobbeltklik på tegnebrættet for en ny opgave.</span></div></aside>
      <div class="ed-canvas" id="cv"><svg id="esvg" class="bp ed-svg" xmlns="http://www.w3.org/2000/svg"><g id="vp"></g></svg>
        <div class="ed-zoom"><button class="btn sm" id="zo" title="Zoom ud">${ic('minus')}</button><span id="zv" class="mono">100%</span><button class="btn sm" id="zi" title="Zoom ind">${ic('plus')}</button><button class="btn sm" id="zf" title="Tilpas til skærmen">${ic('fit')}</button></div>
        <div class="ed-help" id="edhelp"${App.S().edHelpSeen ? ' hidden' : ''}><b>Sådan tegner du</b><ol><li>Træk et symbol fra venstre ind i en bane.</li><li>Vælg et element og brug knapperne ved siden af det til at sætte næste trin ind.</li><li>Træk i pilen ${ic('arrowr')} for at forbinde to elementer.</li><li>Dobbeltklik for at skrive tekst.</li></ol><button class="btn sm pri" id="edhelpok">Forstået</button></div>
      </div>
      <aside class="ed-props" id="props"></aside>
    </div></div>`;
  svg = $('#esvg'); vp = $('#vp'); cv = $('#cv');
  issues = App.issueMap(p);
  bind();
  draw(); props(); bar();
  requestAnimationFrame(() => { if(view().fit || focus) fit(); else applyView();
    if(focus){ const q = App.pos(p, App.node(p, focus), App.geo(p)), v = view(), rc = cv.getBoundingClientRect(); v.k = Math.max(v.k, 0.9); v.x = rc.width/2 - q.x * v.k - 120; v.y = rc.height/2 - q.y * v.k; applyView(); } });
  $('#edhelpok').onclick = () => { App.S().edHelpSeen = true; App.save(true); $('#edhelp').hidden = true; };
  App.leave = () => { document.removeEventListener('keydown', onKey); svg = vp = cv = null; };
  document.addEventListener('keydown', onKey);
};
const palIcon = t => {
  const s = (inner, vb='0 0 40 30') => `<svg viewBox="${vb}" class="pal-svg">${inner}</svg>`;
  switch(t){
    case 'start': return s('<circle cx="20" cy="15" r="11" fill="#F2FAF6" stroke="#2D9B74" stroke-width="2.4"/>');
    case 'end': return s('<circle cx="20" cy="15" r="10" fill="#fff" stroke="#2C2C2C" stroke-width="4"/>');
    case 'task': return s('<rect x="4" y="5" width="32" height="20" rx="5" fill="#fff" stroke="#2C2C2C" stroke-width="1.6"/>');
    case 'sub': return s('<rect x="4" y="5" width="32" height="20" rx="5" fill="#fff" stroke="#2C2C2C" stroke-width="2.4"/><rect x="16" y="16" width="8" height="8" fill="#fff" stroke="#2C2C2C"/><path d="M20 17.5v5M17.5 20h5" stroke="#2C2C2C"/>');
    case 'xor': return s('<path d="M20 2l13 13-13 13L7 15z" fill="#fff" stroke="#2C2C2C" stroke-width="1.6"/><path d="M16 11l8 8M24 11l-8 8" stroke="#2C2C2C" stroke-width="2.4" stroke-linecap="round"/>');
    case 'and': return s('<path d="M20 2l13 13-13 13L7 15z" fill="#fff" stroke="#2C2C2C" stroke-width="1.6"/><path d="M20 9v12M14 15h12" stroke="#2C2C2C" stroke-width="2.4" stroke-linecap="round"/>');
    case 'timer': return s('<circle cx="20" cy="15" r="12" fill="#fff" stroke="#2C2C2C" stroke-width="1.4"/><circle cx="20" cy="15" r="9" fill="#fff" stroke="#2C2C2C" stroke-width="1.2"/><path d="M20 10v5l3 2" stroke="#2C2C2C" fill="none" stroke-width="1.3"/>');
    case 'msg': return s('<circle cx="20" cy="15" r="12" fill="#fff" stroke="#2C2C2C" stroke-width="1.4"/><circle cx="20" cy="15" r="9" fill="#fff" stroke="#2C2C2C" stroke-width="1.2"/><rect x="14.5" y="11" width="11" height="8" fill="#fff" stroke="#2C2C2C"/><path d="M14.5 11l5.5 4 5.5-4" fill="none" stroke="#2C2C2C"/>');
    case 'doc': return s('<path d="M13 3h10l5 5v19H13z" fill="#fff" stroke="#2C2C2C" stroke-width="1.5"/><path d="M23 3v5h5" fill="none" stroke="#2C2C2C"/>');
    case 'note': return s('<path d="M14 5H8v20h6" fill="none" stroke="#5C5C5C" stroke-width="1.8"/><path d="M12 11h18M12 16h14M12 21h16" stroke="#AAA" stroke-width="1.5"/>');
  }
};

/* ---------------- værktøjslinje ---------------- */
const bar = () => {
  const p = P(), b = $('#edbar'); if(!b) return;
  const c = App.check(p), e = c.filter(x => x.lvl === 'e').length, w = c.filter(x => x.lvl === 'w').length, h = H(p);
  b.innerHTML = `<div class="ed-title"><input class="ed-name" id="pname" value="${esc(p.name)}" aria-label="Processens navn"><span class="pill ${p.status==='Godkendt'?'g':p.status==='Til godkendelse'?'a':''}">${esc(p.status)} · v${esc(p.version)}</span></div>
    <div class="ed-tools">
      <button class="btn sm" id="bu" title="Fortryd (Ctrl+Z)"${h.u.length?'':' disabled'}>${ic('undo')}<span class="hide-m">Fortryd</span></button>
      <button class="btn sm" id="br" title="Gentag (Ctrl+Y)"${h.r.length?'':' disabled'}>${ic('redo')}</button>
      <span class="sep"></span>
      <button class="btn sm" id="blay" title="Placér alle elementer pænt automatisk">${ic('magic')}<span class="hide-m">Ryd op</span></button>
      <button class="btn sm ${e?'danger':w?'':'okb'}" id="bchk" title="Tjek processen">${ic(e?'alert':'shield')}<span>${e ? e + ' fejl' : w ? w + ' råd' : 'Klar'}</span></button>
      <button class="btn sm" id="bplay">${ic('play')}<span class="hide-m">Afspil</span></button>
      <button class="btn sm pri" id="bexp">${ic('download')}<span class="hide-m">Del</span></button>
    </div>`;
  $('#bu').onclick = undo; $('#br').onclick = redo;
  $('#blay').onclick = () => { App.snap(p); App.layout(p); App.save(); refresh(true); fit(); App.toast('Ryddet op. Fortryd med Ctrl+Z, hvis du foretrak det før', 'magic'); };
  $('#bchk').onclick = () => App.go('#/tjek'); $('#bplay').onclick = () => App.go('#/afspil'); $('#bexp').onclick = () => App.go('#/eksport');
  const pn = $('#pname'); pn.onfocus = () => App.snap(p); pn.oninput = () => { p.name = pn.value; App.save(); draw(); App.renderShell(); };
};

/* ---------------- hændelser ---------------- */
const bind = () => {
  svg.addEventListener('pointerdown', down);
  svg.addEventListener('pointermove', move);
  svg.addEventListener('pointerup', up);
  svg.addEventListener('pointercancel', up);
  svg.addEventListener('dblclick', dbl);
  svg.addEventListener('wheel', e => { e.preventDefault(); if(e.ctrlKey || e.metaKey) zoomAt(Math.exp(-e.deltaY * 0.0022), e.clientX, e.clientY); else { const v = view(); v.x -= e.deltaX; v.y -= e.deltaY; applyView(); } }, {passive:false});
  $('#zi').onclick = () => { const r = svg.getBoundingClientRect(); zoomAt(1.2, r.left + r.width/2, r.top + r.height/2); };
  $('#zo').onclick = () => { const r = svg.getBoundingClientRect(); zoomAt(1/1.2, r.left + r.width/2, r.top + r.height/2); };
  $('#zf').onclick = fit;
  /* palette: træk eller klik */
  $$('.pal-i').forEach(el => el.addEventListener('pointerdown', e => {
    e.preventDefault(); const t = el.dataset.t; const sx = e.clientX, sy = e.clientY; let ghost = null;
    const mv = ev => { if(!ghost && Math.hypot(ev.clientX - sx, ev.clientY - sy) > 6){ ghost = document.createElement('div'); ghost.className = 'pal-ghost'; ghost.innerHTML = palIcon(t) + `<span>${T[t].plain}</span>`; document.body.appendChild(ghost); }
      if(ghost){ ghost.style.left = ev.clientX + 'px'; ghost.style.top = ev.clientY + 'px'; } };
    const upf = ev => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', upf);
      if(ghost){ ghost.remove(); const r = svg.getBoundingClientRect(); if(ev.clientX > r.left && ev.clientX < r.right && ev.clientY > r.top && ev.clientY < r.bottom){ const [wx, wy] = toWorld(ev); addAt(t, wx, wy); } }
      else clickPal(t); };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', upf);
  }));
};
const clickPal = t => {
  const p = P();
  if(E.sel && E.sel.k === 'n'){ const a = node(E.sel.id); if(a && (!['end'].includes(a.type) || ['doc','note'].includes(t)) && !['doc','note'].includes(a.type) && t !== 'start') return addAfter(t, a.id); }
  const r = cv.getBoundingClientRect(); const v = view();
  const wx = (r.width/2 - v.x) / v.k, wy = (r.height/2 - v.y) / v.k;
  if(t === 'start'){ const G = App.geo(p); addAt(t, App.X0 + 60, G.L[p.lanes[0].id].top + 75); return; }
  addAt(t, wx, wy);
};
const hitNode = (wx, wy, except) => { const p = P(), G = App.geo(p); for(let i = p.nodes.length - 1; i >= 0; i--){ const n = p.nodes[i]; if(n.id === except) continue; const q = App.pos(p, n, G); if(wx >= q.l - 8 && wx <= q.r + 8 && wy >= q.t - 8 && wy <= q.b + 8) return n; } return null; };
const down = e => {
  if(e.button > 0) return;
  const t = e.target.closest('[data-pad],[data-n],[data-f]'); const pt = toWorld(e); const p = P();
  closeInline();
  if(t && t.dataset.pad){
    const act = t.dataset.pad, id = E.sel.id; e.stopPropagation();
    if(act === 'conn'){ E.drag = {mode:'conn', from:id, p:pt}; svg.setPointerCapture(e.pointerId); draw(); return; }
    if(act === 'del') return del();
    return addAfter(act, id);
  }
  if(t && t.dataset.n){
    const id = t.dataset.n, n = node(id), G = App.geo(p), q = App.pos(p, n, G);
    if(!E.sel || E.sel.id !== id){ E.sel = {k:'n', id}; props(); }
    E.drag = {mode:'move', id, ox:n.x - pt[0], oy:q.y - pt[1], moved:false, sx:e.clientX, sy:e.clientY};
    svg.setPointerCapture(e.pointerId); draw(); return;
  }
  if(t && t.dataset.f){ E.sel = {k:'f', id:t.dataset.f}; props(); draw(); return; }
  if(E.sel){ E.sel = null; props(); draw(); }
  const v = view(); E.drag = {mode:'pan', sx:e.clientX, sy:e.clientY, vx:v.x, vy:v.y}; svg.setPointerCapture(e.pointerId); svg.classList.add('panning');
};
let raf = 0;
const move = e => {
  if(!E.drag) return; const d = E.drag, p = P();
  if(d.mode === 'pan'){ const v = view(); v.x = d.vx + e.clientX - d.sx; v.y = d.vy + e.clientY - d.sy; applyView(); return; }
  const pt = toWorld(e);
  if(d.mode === 'conn'){ d.p = pt; if(!raf) raf = requestAnimationFrame(() => { raf = 0; draw(); }); return; }
  if(d.mode === 'move'){
    if(!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 4) return;
    if(!d.moved){ App.snap(p); d.moved = true; }
    const n = node(d.id), G = App.geo(p);
    n.x = snap10(Math.max(App.X0 + T[n.type].w/2 + 8, pt[0] + d.ox));
    const ay = pt[1] + d.oy; const lane = App.laneAt(p, G, ay); const L = G.L[lane.id];
    n.lane = lane.id; n.ly = Math.max(App.minLy(n), Math.min(snap10(ay - L.top), L.h - T[n.type].h/2 - 12));
    if(!raf) raf = requestAnimationFrame(() => { raf = 0; draw(); });
  }
};
const up = e => {
  const d = E.drag; E.drag = null; svg.classList.remove('panning');
  try { svg.releasePointerCapture(e.pointerId); } catch(x){}
  if(!d) return;
  if(d.mode === 'conn'){
    const pt = toWorld(e), t = hitNode(pt[0], pt[1], d.from), p = P();
    if(t){ App.snap(p); const f = addFlow(d.from, t.id); if(f){ App.save(); E.sel = {k:'f', id:f.id}; if(node(d.from).type === 'xor'){ refresh(true); setTimeout(() => { const i = $('#flabel'); if(i){ i.focus(); i.select(); } }, 30); return; } } else H(p).u.pop(); }
    else {
      const a = node(d.from); const q = App.pos(p, a, App.geo(p));
      if(Math.hypot(pt[0] - q.x, pt[1] - q.y) > 70 && !['end','doc','note'].includes(a.type)){
        const n = addAt('task', pt[0], pt[1]); addFlow(a.id, n.id); App.save(); refresh(true); return;
      }
    }
    refresh(true); return;
  }
  if(d.mode === 'move'){ if(d.moved){ App.save(); refresh(false); } else draw(); }
};
const dbl = e => {
  const t = e.target.closest('[data-n],[data-f],[data-lanelbl]'); const pt = toWorld(e);
  if(t && t.dataset.n){ const n = node(t.dataset.n); if(n.type === 'sub' && n.link && App.S().procs.some(x => x.id === n.link)) { App.confirm('Åbn delprocessen?', `"${esc(n.name)}" linker til en anden proces. Vil du åbne den?`, () => { App.S().cur = n.link; App.save(true); App.go('#/tegn'); }, 'Åbn'); return; } inline(n.id); return; }
  if(t && t.dataset.f){ E.sel = {k:'f', id:t.dataset.f}; props(); draw(); setTimeout(() => { const i = $('#flabel'); if(i) i.focus(); }, 20); return; }
  if(t && t.dataset.lanelbl){ renameLane(t.dataset.lanelbl); return; }
  if(pt[0] > App.X0) addAt('task', pt[0], pt[1]);
};
const renameLane = id => { const p = P(), l = p.lanes.find(l => l.id === id); E.sel = null; props(); setTimeout(() => { const i = $(`[data-lname="${id}"]`); if(i){ i.focus(); i.select(); } }, 30); };
const onKey = e => {
  const tag = (e.target.tagName || '').toLowerCase(); if(['input','textarea','select'].includes(tag) || e.target.isContentEditable || $('#scrim')) return;
  const k = e.key.toLowerCase();
  if((e.ctrlKey || e.metaKey) && k === 'z'){ e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
  if((e.ctrlKey || e.metaKey) && k === 'y'){ e.preventDefault(); redo(); return; }
  if((k === 'delete' || k === 'backspace') && E.sel){ e.preventDefault(); del(); return; }
  if(k === 'escape' && E.sel){ E.sel = null; props(); draw(); return; }
  if(k === 'enter' && E.sel && E.sel.k === 'n'){ e.preventDefault(); inline(E.sel.id); return; }
  if(E.sel && E.sel.k === 'n' && ['arrowleft','arrowright','arrowup','arrowdown'].includes(k)){
    e.preventDefault(); const p = P(), n = node(E.sel.id); App.snap(p); const st = e.shiftKey ? 50 : 10;
    if(k === 'arrowleft') n.x = Math.max(App.X0 + T[n.type].w/2 + 8, n.x - st); if(k === 'arrowright') n.x += st;
    if(k === 'arrowup') n.ly = Math.max(App.minLy(n), n.ly - st); if(k === 'arrowdown') n.ly += st;
    App.save(); draw();
  }
};

/* ---------------- skriv direkte i diagrammet ---------------- */
let inl = null;
const closeInline = () => { if(inl){ const f = inl; inl = null; f.commit(); } };
const inline = id => {
  closeInline();
  const p = P(), n = node(id); if(!n || !cv) return;
  E.sel = {k:'n', id}; props(); draw();
  const G = App.geo(p), q = App.pos(p, n, G), v = view();
  const box = ['task','sub','note'].includes(n.type) ? {x:q.l, y:q.t, w:q.w, h:q.h} : {x:q.x - 80, y:q.b + 2, w:160, h:44};
  const ta = document.createElement('textarea'); ta.className = 'inl'; ta.value = n.name;
  ta.placeholder = n.type === 'xor' ? 'Skriv spørgsmålet' : n.type === 'task' ? 'Hvad skal gøres?' : 'Skriv tekst';
  Object.assign(ta.style, {left:(v.x + box.x * v.k) + 'px', top:(v.y + box.y * v.k) + 'px', width:Math.max(150, box.w * v.k) + 'px', height:Math.max(44, box.h * v.k) + 'px', fontSize:Math.max(12, 13 * v.k) + 'px'});
  cv.appendChild(ta); ta.focus(); ta.select();
  const before = n.name; let done = false;
  const commit = () => { if(done) return; done = true; const val = ta.value.replace(/\s+/g, ' ').trim(); ta.remove(); if(val !== before){ App.snap(p); n.name = val; App.save(); refresh(true); } };
  inl = {commit};
  ta.addEventListener('keydown', e => { if(e.key === 'Enter' && !e.shiftKey){ e.preventDefault(); inl = null; commit(); } if(e.key === 'Escape'){ ta.value = before; inl = null; commit(); } e.stopPropagation(); });
  ta.addEventListener('blur', () => { if(inl && inl.commit === commit) inl = null; commit(); });
};

/* ---------------- egenskabspanel ---------------- */
const fld = (label, inner, hint) => `<label class="f">${label}${hint ? `<span class="hint">${hint}</span>` : ''}${inner}</label>`;
const opt = (v, l, cur) => `<option value="${esc(v)}"${String(v) === String(cur) ? ' selected' : ''}>${esc(l)}</option>`;
const props = () => {
  const el = $('#props'); if(!el) return; const p = P();
  $('.ed') && $('.ed').classList.toggle('has-sel', !!E.sel);
  if(!E.sel){ el.innerHTML = procProps(p); wireProc(el, p); return; }
  if(E.sel.k === 'f'){ const f = p.flows.find(f => f.id === E.sel.id); if(!f){ E.sel = null; return props(); } el.innerHTML = flowProps(p, f); wireFlow(el, p, f); return; }
  const n = node(E.sel.id); if(!n){ E.sel = null; return props(); }
  el.innerHTML = nodeProps(p, n); wireNode(el, p, n);
};
const head = (icon, title, sub) => `<div class="pp-h">${icon}<div><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</div><button class="btn ghost sm pp-x" data-desel title="Luk">${ic('x')}</button></div>`;
const procProps = p => `${head(ic('flow'), 'Processen', 'Klik på et element for at redigere det')}
  <div class="pp-b">
    ${fld('Navn', `<input class="in" data-p="name" value="${esc(p.name)}">`)}
    ${fld('Ejer', `<input class="in" data-p="owner" value="${esc(p.owner)}" placeholder="Hvem har ansvaret?">`)}
    ${fld('Formål', `<textarea class="in" rows="2" data-p="purpose" placeholder="Hvorfor findes processen?">${esc(p.purpose)}</textarea>`)}
    <div class="pp-sec"><h6>Roller (baner)</h6>
      ${p.lanes.map((l, i) => `<div class="lane-row"><input class="in" data-lname="${l.id}" value="${esc(l.name)}" aria-label="Rollens navn"><button class="btn ghost sm" data-lup="${l.id}" title="Flyt op"${i?'':' disabled'}>${ic('chevu')}</button><button class="btn ghost sm" data-ldn="${l.id}" title="Flyt ned"${i<p.lanes.length-1?'':' disabled'}>${ic('chevd')}</button><button class="btn ghost sm" data-ldel="${l.id}" title="Slet rollen">${ic('trash')}</button></div>
        <div class="lane-h"><span>Højde</span><button class="btn ghost sm" data-lh="${l.id}" data-d="-30">${ic('minus')}</button><button class="btn ghost sm" data-lh="${l.id}" data-d="30">${ic('plus')}</button><span class="muted small">${p.nodes.filter(n => n.lane === l.id).length} elementer</span></div>`).join('')}
      <button class="btn sm" id="ladd">${ic('plus')}Tilføj rolle</button>
    </div>
    ${App.guideBox('<b>Tip:</b> En rolle er en funktion, ikke en person. Skriv "Studievejleder", ikke "Mette".')}
  </div>`;
const wireProc = (el, p) => {
  $$('[data-p]', el).forEach(i => { i.onfocus = () => App.snap(p); i.oninput = () => { p[i.dataset.p] = i.value; App.save(); if(i.dataset.p === 'name'){ draw(); const pn = $('#pname'); if(pn) pn.value = p.name; App.renderShell(); } }; });
  $$('[data-lname]', el).forEach(i => { i.onfocus = () => App.snap(p); i.oninput = () => { p.lanes.find(l => l.id === i.dataset.lname).name = i.value; App.save(); draw(); }; });
  const mv = (id, d) => { App.snap(p); const i = p.lanes.findIndex(l => l.id === id); const j = i + d; [p.lanes[i], p.lanes[j]] = [p.lanes[j], p.lanes[i]]; App.save(); refresh(true); };
  $$('[data-lup]', el).forEach(b => b.onclick = () => mv(b.dataset.lup, -1));
  $$('[data-ldn]', el).forEach(b => b.onclick = () => mv(b.dataset.ldn, 1));
  $$('[data-lh]', el).forEach(b => b.onclick = () => { App.snap(p); const l = p.lanes.find(l => l.id === b.dataset.lh); l.h = Math.max(110, App.geo(p).L[l.id].h + +b.dataset.d); App.save(); draw(); });
  $$('[data-ldel]', el).forEach(b => b.onclick = () => {
    const l = p.lanes.find(l => l.id === b.dataset.ldel), cnt = p.nodes.filter(n => n.lane === l.id).length;
    if(p.lanes.length === 1) return App.toast('Der skal være mindst én rolle', 'info');
    const go = () => { App.snap(p); const other = p.lanes.find(x => x !== l); p.nodes.forEach(n => { if(n.lane === l.id) n.lane = other.id; }); p.lanes = p.lanes.filter(x => x !== l); App.save(); refresh(true); };
    cnt ? App.confirm('Slet rollen?', `"${esc(l.name)}" har ${cnt} elementer. De flyttes til "${esc(p.lanes.find(x => x !== l).name)}".`, go, 'Slet rollen') : go();
  });
  $('#ladd', el).onclick = () => { App.snap(p); const l = App.newLane('Ny rolle'); p.lanes.push(l); App.save(); refresh(true); setTimeout(() => { const i = $(`[data-lname="${l.id}"]`); if(i){ i.focus(); i.select(); } }, 20); };
  $$('[data-desel]', el).forEach(b => b.remove());
};
const typeSwitch = n => {
  const grp = T[n.type].grp; const types = App.TORDER.filter(t => T[t].grp === grp || (grp === 'ev' && T[t].grp === 'ev'));
  if(types.length < 2) return '';
  return fld('Type', `<select class="in" data-type>${types.map(t => opt(t, App.tname(t), n.type)).join('')}</select>`);
};
const nodeProps = (p, n) => {
  const t = T[n.type]; const lanes = p.lanes.map(l => opt(l.id, l.name, n.lane)).join('');
  let h = head(`<span class="pp-ic">${palIcon(n.type)}</span>`, App.tname(n.type), t.help) + '<div class="pp-b">';
  h += typeSwitch(n);
  const nl = n.type === 'xor' ? 'Spørgsmål' : n.type === 'note' ? 'Tekst' : n.type === 'start' ? 'Hvad sætter processen i gang?' : n.type === 'end' ? 'Hvordan er det endt?' : 'Navn';
  h += fld(nl, n.type === 'note' ? `<textarea class="in" rows="3" data-k="name">${esc(n.name)}</textarea>` : `<input class="in" data-k="name" value="${esc(n.name)}" placeholder="${n.type==='xor'?'Fx Er ansøgningen komplet?':n.type==='task'?'Fx Vurdér ansøgning':''}">`);
  if(n.type !== 'note') h += fld('Hvem?', `<select class="in" data-k="lane">${lanes}</select>`);
  if(n.type === 'task') h += fld('Slags opgave', `<select class="in" data-k="kind">${Object.entries(K).map(([k, v]) => opt(k, App.S().terms ? `${v.plain} · ${v.bpmn}` : v.plain, n.kind)).join('')}</select>`);
  if(n.type === 'start') h += fld('Hvordan starter den?', `<select class="in" data-k="kind">${Object.entries(App.SK).map(([k, v]) => opt(k, v, n.kind)).join('')}</select>`);
  if(n.type === 'end') h += fld('Sker der noget til sidst?', `<select class="in" data-k="kind">${Object.entries(App.EK).map(([k, v]) => opt(k, v, n.kind)).join('')}</select>`);
  if(n.type === 'sub') h += fld('Link til en anden proces', `<select class="in" data-k="link"><option value="">Ingen</option>${App.S().procs.filter(x => x.id !== p.id).map(x => opt(x.id, x.name, n.link)).join('')}</select>`, 'Dobbeltklik på delprocessen for at åbne den');
  if(['task','sub'].includes(n.type)){
    h += `<div class="grid2">${fld('Tidsforbrug', `<input class="in" type="number" min="0" step="any" data-k="dur" value="${esc(n.dur)}" placeholder="0">`)}${fld('Enhed', `<select class="in" data-k="unit">${Object.entries(App.UNITS).map(([k, v]) => opt(k, v, n.unit)).join('')}</select>`)}</div>`;
    h += fld('IT-system', `<input class="in" data-k="system" value="${esc(n.system)}" placeholder="Fx Workzone, STADS">`);
  }
  if(n.type !== 'note') h += fld('Beskrivelse', `<textarea class="in" rows="3" data-k="desc" placeholder="Hvad skal man vide for at gøre det rigtigt?">${esc(n.desc)}</textarea>`);
  if(['task','sub'].includes(n.type)){
    h += `<div class="pp-sec"><h6>Ansvar (RACI)</h6><p class="muted small" style="margin:0 0 8px">Rollen i banen <b>udfører</b> opgaven. Her kan du tilføje, hvem der godkender, høres og orienteres.</p>
      ${fld('Godkender', `<select class="in" data-raci="a"><option value="">Ingen</option>${p.lanes.map(l => opt(l.id, l.name, n.raci.a)).join('')}</select>`)}
      <div class="raci-cb"><span>Høres</span>${p.lanes.map(l => `<label><input type="checkbox" data-rc="c" value="${l.id}"${n.raci.c.includes(l.id)?' checked':''}>${esc(l.name)}</label>`).join('')}</div>
      <div class="raci-cb"><span>Orienteres</span>${p.lanes.map(l => `<label><input type="checkbox" data-rc="i" value="${l.id}"${n.raci.i.includes(l.id)?' checked':''}>${esc(l.name)}</label>`).join('')}</div></div>`;
  }
  const outs = App.flowsFrom(p, n.id);
  if(n.type === 'xor' && outs.length) h += `<div class="pp-sec"><h6>Svar på pilene</h6>${outs.map(f => `<div class="out-row"><input class="in" data-fl="${f.id}" value="${esc(f.label)}" placeholder="Fx Ja"><span class="muted small">${ic('arrowr')} ${esc((node(f.to)||{}).name || T[(node(f.to)||{}).type||'task'].plain)}</span></div>`).join('')}</div>`;
  if(!['end','doc','note'].includes(n.type)) h += `<div class="pp-sec"><h6>Sæt ind efter</h6><div class="quick">${['task','xor','and','timer','end'].map(t => `<button class="btn sm" data-add="${t}">${palIcon(t)}${T[t].plain}</button>`).join('')}</div></div>`;
  h += `<div class="pp-foot"><button class="btn sm danger" data-del>${ic('trash')}Slet</button><span class="muted small">Slet med Delete-tasten</span></div></div>`;
  return h;
};
const wireNode = (el, p, n) => {
  $('[data-desel]', el).onclick = () => { E.sel = null; props(); draw(); };
  $$('[data-k]', el).forEach(i => { i.onfocus = () => App.snap(p);
    const upd = () => { let v = i.value; if(i.dataset.k === 'dur') v = v === '' ? '' : Math.max(0, +v); n[i.dataset.k] = v; App.save(); draw(); if(['lane','kind'].includes(i.dataset.k)) bar(); };
    i.oninput = upd; if(i.tagName === 'SELECT') i.onchange = () => { App.snap(p); upd(); }; });
  const ts = $('[data-type]', el); if(ts) ts.onchange = () => { App.snap(p); n.type = ts.value; n.kind = n.type === 'task' ? 'std' : 'none'; if(n.type === 'start') p.flows = p.flows.filter(f => f.to !== n.id || f.assoc); if(n.type === 'end') p.flows = p.flows.filter(f => f.from !== n.id || f.assoc); App.save(); refresh(true); };
  $$('[data-raci]', el).forEach(s => s.onchange = () => { App.snap(p); n.raci.a = s.value; App.save(); });
  $$('[data-rc]', el).forEach(c => c.onchange = () => { App.snap(p); const arr = n.raci[c.dataset.rc]; if(c.checked){ if(!arr.includes(c.value)) arr.push(c.value); } else n.raci[c.dataset.rc] = arr.filter(x => x !== c.value); App.save(); });
  $$('[data-fl]', el).forEach(i => { i.onfocus = () => App.snap(p); i.oninput = () => { p.flows.find(f => f.id === i.dataset.fl).label = i.value; App.save(); draw(); }; });
  $$('[data-add]', el).forEach(b => b.onclick = () => addAfter(b.dataset.add, n.id));
  $('[data-del]', el).onclick = del;
};
const flowProps = (p, f) => {
  const a = node(f.from), b = node(f.to); const nm = x => esc(x.name || T[x.type].plain);
  return head(`<span class="pp-ic"><svg viewBox="0 0 40 30" class="pal-svg"><path d="M4 15h28" stroke="#2C2C2C" stroke-width="1.8" ${f.assoc ? 'stroke-dasharray="3 3"' : ''}/>${f.assoc ? '' : '<path d="M30 10l7 5-7 5z" fill="#2C2C2C"/>'}</svg></span>`, f.assoc ? 'Stiplet linje' : (App.S().terms ? 'Pil · Sekvensflow' : 'Pil'), f.assoc ? 'Viser, hvad et dokument eller en note hører til.' : 'Viser rækkefølgen: hvad der sker bagefter.') +
    `<div class="pp-b"><div class="flow-ft"><span>${nm(a)}</span>${ic('arrowr')}<span>${nm(b)}</span></div>
    ${f.assoc ? '' : fld(a.type === 'xor' ? 'Svar (hvornår går man denne vej?)' : 'Tekst på pilen', `<input class="in" id="flabel" value="${esc(f.label)}" placeholder="${a.type === 'xor' ? 'Fx Ja' : 'Valgfrit'}">`)}
    <div class="pp-foot">${f.assoc ? '' : `<button class="btn sm" data-rev>${ic('refresh')}Vend pilen</button>`}<button class="btn sm danger" data-del>${ic('trash')}Slet</button></div></div>`;
};
const wireFlow = (el, p, f) => {
  $('[data-desel]', el).onclick = () => { E.sel = null; props(); draw(); };
  const i = $('#flabel', el); if(i){ i.onfocus = () => App.snap(p); i.oninput = () => { f.label = i.value; App.save(); draw(); }; i.onkeydown = e => { if(e.key === 'Enter'){ i.blur(); E.sel = null; props(); draw(); } }; }
  const r = $('[data-rev]', el); if(r) r.onclick = () => { const a = node(f.from), b = node(f.to); if(b.type === 'end' || a.type === 'start') return App.toast('Pilen kan ikke vendes her', 'info'); App.snap(p); [f.from, f.to] = [f.to, f.from]; App.save(); refresh(true); };
  $('[data-del]', el).onclick = del;
};
App.palIcon = palIcon;
})();

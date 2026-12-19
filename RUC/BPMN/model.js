/* BPMN Procesværktøj: model, layout, tegning, tjek, tekst, skabeloner og BPMN 2.0 XML. */
(function(){
'use strict';
const App = window.App;
const esc = App.esc, uid = App.uid;

/* ---------------- typer ---------------- */
const T = App.T = {
  start:{plain:'Start', bpmn:'Startbegivenhed', en:'Start Event', w:38, h:38, grp:'ev', below:true,
    help:'Det, der sætter processen i gang. Skriv det som noget, der er sket, fx "Ansøgning modtaget".'},
  task:{plain:'Opgave', bpmn:'Aktivitet', en:'Task', w:128, h:78, grp:'act',
    help:'Noget en person eller et system gør. Brug udsagnsord + navneord, fx "Godkend ansøgning".'},
  xor:{plain:'Valg', bpmn:'Eksklusiv gateway', en:'Exclusive Gateway (XOR)', w:54, h:54, grp:'gw', below:true,
    help:'Et spørgsmål, hvor processen går ÉN af flere veje. Skriv spørgsmålet, og sæt svar (fx Ja/Nej) på pilene.'},
  and:{plain:'Samtidig', bpmn:'Parallel gateway', en:'Parallel Gateway (AND)', w:54, h:54, grp:'gw', below:true,
    help:'Deler processen i spor, der kører på samme tid, og samler dem igen bagefter.'},
  timer:{plain:'Vent på tid', bpmn:'Timerbegivenhed', en:'Intermediate Timer Event', w:38, h:38, grp:'ev', below:true,
    help:'Processen holder pause, fx "Vent 14 dage" eller "Første arbejdsdag".'},
  msg:{plain:'Vent på svar', bpmn:'Beskedbegivenhed', en:'Intermediate Message Event', w:38, h:38, grp:'ev', below:true,
    help:'Processen venter, til der kommer en besked udefra, fx et svar fra ansøgeren.'},
  end:{plain:'Slut', bpmn:'Slutbegivenhed', en:'End Event', w:38, h:38, grp:'ev', below:true,
    help:'Hvor processen er færdig. Der må gerne være flere slutninger, fx "Godkendt" og "Afvist".'},
  sub:{plain:'Delproces', bpmn:'Kaldaktivitet', en:'Call Activity', w:128, h:78, grp:'act',
    help:'En opgave, der selv er en hel proces. Kan linke til en anden proces i systemet.'},
  doc:{plain:'Dokument', bpmn:'Dataobjekt', en:'Data Object', w:38, h:48, grp:'art', below:true,
    help:'Et dokument eller en blanket, der bruges eller laves undervejs. Forbind det med en stiplet linje.'},
  note:{plain:'Note', bpmn:'Tekstannotation', en:'Text Annotation', w:160, h:58, grp:'art',
    help:'En forklaring til læseren. Påvirker ikke processen.'}
};
App.TORDER = ['start','task','xor','and','timer','msg','end','sub','doc','note'];
const K = App.K = {
  std:{plain:'Almindelig opgave', bpmn:'Task', tag:'task'},
  user:{plain:'Gøres i et IT-system', bpmn:'User Task', tag:'userTask'},
  auto:{plain:'Sker automatisk', bpmn:'Service Task', tag:'serviceTask'},
  send:{plain:'Send besked', bpmn:'Send Task', tag:'sendTask'},
  recv:{plain:'Modtag besked', bpmn:'Receive Task', tag:'receiveTask'},
  manual:{plain:'Manuelt arbejde', bpmn:'Manual Task', tag:'manualTask'},
  rule:{plain:'Afgøres efter regler', bpmn:'Business Rule Task', tag:'businessRuleTask'}
};
const SK = App.SK = {none:'Ingen bestemt udløser', msg:'En besked kommer ind', timer:'Et bestemt tidspunkt'};
const EK = App.EK = {none:'Almindelig slutning', msg:'Send besked til sidst'};
App.UNITS = {min:'minutter', t:'timer', d:'arbejdsdage'};
const toHours = App.toHours = n => !n.dur ? 0 : n.unit === 'min' ? n.dur/60 : n.unit === 'd' ? n.dur*7.4 : +n.dur;
App.tname = type => App.S().terms ? `${T[type].plain} · ${T[type].bpmn}` : T[type].plain;

/* ---------------- geometri ---------------- */
const POOL = 34, LANE = 34, X0 = App.X0 = POOL + LANE;
const BELOW = 32;
const ext = n => T[n.type].h/2 + (T[n.type].below && n.name && n.type !== 'doc' ? BELOW : 0);
App.minLy = n => T[n.type].h/2 + (T[n.type].grp === 'gw' ? 32 : 14);
App.newProc = (o = {}) => Object.assign({id:uid(), name:'Ny proces', owner:'', purpose:'', trigger:'', outcome:'', status:'Kladde', version:'0.1',
  created:new Date().toISOString(), updated:new Date().toISOString(), lanes:[], nodes:[], flows:[], versions:[], log:[]}, o);
App.newNode = (type, o = {}) => Object.assign({id:uid(), type, name:'', lane:null, x:200, ly:75, desc:'', kind:type==='task'?'std':'none', dur:'', unit:'min', system:'', docs:'', raci:{a:'', c:[], i:[]}, link:''}, o);
App.newLane = name => ({id:uid(), name, h:150});

/* lanes: tops and heights */
const geo = App.geo = p => {
  if(!p.lanes.length) p.lanes.push(App.newLane('Rolle 1'));
  const by = {}; p.lanes.forEach(l => by[l.id] = 0);
  const first = p.lanes[0].id;
  p.nodes.forEach(n => { if(!(n.lane in by)) n.lane = first; by[n.lane] = Math.max(by[n.lane], n.ly + ext(n) + 16); });
  let y = 0; const L = {};
  p.lanes.forEach(l => { const h = Math.max(l.h || 150, by[l.id] || 0, 110); L[l.id] = {top:y, h, l}; y += h; });
  let maxX = 0; p.nodes.forEach(n => maxX = Math.max(maxX, n.x + T[n.type].w/2 + (n.type==='note'?0:40)));
  return {L, H:y, W:Math.max(980, maxX + 90)};
};
const pos = App.pos = (p, n, G) => { const t = T[n.type]; const L = G.L[n.lane] || G.L[p.lanes[0].id]; const y = L.top + n.ly; return {x:n.x, y, w:t.w, h:t.h, l:n.x - t.w/2, r:n.x + t.w/2, t:y - t.h/2, b:y + t.h/2}; };
App.laneAt = (p, G, y) => { let best = p.lanes[0]; for(const l of p.lanes){ const L = G.L[l.id]; if(y >= L.top) best = l; } return best; };

/* ---------------- ruter for pile ---------------- */
const isGw = n => n.type === 'xor' || n.type === 'and';
/* hvilke hjørner af en gateway pilene bruger, så de ikke lægger sig oven i hinanden */
const ports = (p, P) => {
  const out = {};
  p.nodes.filter(isGw).forEach(n => {
    const a = P[n.id]; if(!a) return;
    const fl = App.flowsFrom(p, n.id).filter(f => P[f.to]);
    const fw = fl.filter(f => P[f.to].x - a.x >= 44), bk = fl.filter(f => !fw.includes(f));
    const up = fw.filter(f => P[f.to].y - a.y < -3).sort((x, y) => P[y.to].y - P[x.to].y);
    const dn = fw.filter(f => P[f.to].y - a.y > 3).sort((x, y) => P[x.to].y - P[y.to].y);
    if(up.length) out[up[0].id] = 'top'; if(dn.length) out[dn[0].id] = 'bot';
    bk.forEach(f => { out[f.id] = dn.length && !up.length ? 'up' : 'down'; });
  });
  return out;
};
App.path = (p, f, G, P, bi) => {
  const a = P[f.from], b = P[f.to], na = App.node(p, f.from), nb = App.node(p, f.to);
  if(!a || !b) return null;
  if(f.assoc){ // stiplet linje mellem midtpunkter, klippet til kanter
    const dx = b.x - a.x, dy = b.y - a.y;
    const cut = (q, sx, sy) => { const kx = Math.abs(sx) > 0.01 ? (q.w/2) / Math.abs(sx) : 1e9, ky = Math.abs(sy) > 0.01 ? (q.h/2) / Math.abs(sy) : 1e9; const k = Math.min(kx, ky, 1); return [q.x + sx*k, q.y + sy*k]; };
    return [cut(a, dx, dy), cut(b, -dx, -dy)];
  }
  const dx = b.x - a.x, dy = b.y - a.y, all = Object.values(P);
  const blocked = (x, y1, y2) => { const lo = Math.min(y1, y2), hi = Math.max(y1, y2); return all.some(q => q !== a && q !== b && q.l - 6 < x && q.r + 6 > x && q.b > lo && q.t < hi); };
  const hblocked = (x1, x2, y) => { const lo = Math.min(x1, x2) + 2, hi = Math.max(x1, x2) - 2; return all.some(q => q !== a && q !== b && q.r > lo && q.l < hi && q.t - 4 < y && q.b + 4 > y); };
  const port = (G._ports || (G._ports = ports(p, P)))[f.id];
  if(dx >= 44){
    if(Math.abs(dy) < 3) return [[a.r, a.y], [b.l, a.y]];
    if(isGw(na) && (port === 'top' || port === 'bot') && !blocked(a.x, a.y, b.y) && !hblocked(a.x, b.l, b.y)) return [[a.x, dy > 0 ? a.b : a.t], [a.x, b.y], [b.l, b.y]];
    const cands = [Math.round((a.r + b.l) / 2), b.l - 24, a.r + 24];
    const mx = cands.find(x => !blocked(x, a.y, b.y) && !hblocked(a.r, x, a.y) && !hblocked(x, b.l, b.y)) ?? cands[0];
    return [[a.r, a.y], [mx, a.y], [mx, b.y], [b.l, b.y]];
  }
  if(Math.abs(dx) < 44 && Math.abs(dy) > 10){
    if(dy > 0){ if(Math.abs(dx) < 3) return [[a.x, a.b], [b.x, b.t]]; const my = Math.round((a.b + b.t)/2); return [[a.x, a.b], [a.x, my], [b.x, my], [b.x, b.t]]; }
    if(Math.abs(dx) < 3) return [[a.x, a.t], [b.x, b.b]]; const my = Math.round((a.t + b.b)/2); return [[a.x, a.t], [a.x, my], [b.x, my], [b.x, b.b]];
  }
  /* tilbagepil: ud i bunden, under elementerne, op i mellemrummet foran målet og ind fra venstre */
  const cx = b.l - 22 - (bi||0) % 3 * 6, x1 = Math.min(cx, a.x) - 4, x2 = Math.max(cx, a.x) + 4;
  const tops = Object.values(G.L).map(L => L.top).concat([G.H]);
  const clear = (y, dir) => { for(let k = 0; k < 14; k++){ const bd = tops.find(t => Math.abs(t - y) < 9); if(bd != null){ y = bd + (dir > 0 ? 12 : -12); continue; } const h = all.find(q => q !== a && q !== b && q.r > x1 && q.l < x2 && y > q.t - 10 && y < q.b + 36); if(!h) return y; y = dir > 0 ? h.b + 40 : h.t - 14; } return y; };
  let yy = clear(Math.max(a.b, b.b) + 24 + (bi||0) * 10, 1);
  if(port === 'up'){ const yt = clear(Math.min(a.t, b.t) - 24 - (bi||0) * 10, -1); if(yt > 8) return [[a.x, a.t], [a.x, yt], [cx, yt], [cx, b.y], [b.l, b.y]]; }
  if(yy > G.H - 8){ const yt = clear(Math.min(a.t, b.t) - 24 - (bi||0) * 10, -1); if(yt > 8) return [[a.x, a.t], [a.x, yt], [cx, yt], [cx, b.y], [b.l, b.y]]; yy = G.H - 8; }
  return [[a.x, a.b], [a.x, yy], [cx, yy], [cx, b.y], [b.l, b.y]];
};
const plen = pts => { let s = 0; for(let i = 1; i < pts.length; i++) s += Math.hypot(pts[i][0]-pts[i-1][0], pts[i][1]-pts[i-1][1]); return s; };
const along = (pts, d) => { for(let i = 1; i < pts.length; i++){ const L = Math.hypot(pts[i][0]-pts[i-1][0], pts[i][1]-pts[i-1][1]); if(d <= L){ const t = L ? d/L : 0; return [pts[i-1][0] + (pts[i][0]-pts[i-1][0])*t, pts[i-1][1] + (pts[i][1]-pts[i-1][1])*t, pts[i][0] === pts[i-1][0]]; } d -= L; } const q = pts[pts.length-1]; return [q[0], q[1], false]; };

/* ---------------- tekst ---------------- */
const wrap = App.wrap = (s, max, lines) => {
  const words = String(s||'').trim().split(/\s+/).filter(Boolean); const out = []; let cur = '';
  for(const w of words){ if(!cur) cur = w; else if((cur + ' ' + w).length <= max) cur += ' ' + w; else { out.push(cur); cur = w; } }
  if(cur) out.push(cur);
  if(out.length > lines){ out.length = lines; out[lines-1] = out[lines-1].replace(/.{0,2}$/, '') + '…'; }
  return out.map(l => l.length > max + 3 ? l.slice(0, max) + '…' : l);
};
const tspans = (lines, x, y0, lh) => lines.map((l, i) => `<tspan x="${x}" y="${(y0 + i*lh).toFixed(1)}">${esc(l)}</tspan>`).join('');

/* små markører */
const M = {
  user:(x,y) => `<g transform="translate(${x},${y})" class="mk"><circle cx="6" cy="4" r="3"/><path d="M0 13c0-4 3-6 6-6s6 2 6 6z"/></g>`,
  auto:(x,y) => `<g transform="translate(${x},${y})" class="mk"><circle cx="6.5" cy="6.5" r="2.4"/><path d="M6.5 0v2.4M6.5 10.6V13M0 6.5h2.4M10.6 6.5H13M1.9 1.9l1.7 1.7M9.4 9.4l1.7 1.7M1.9 11.1l1.7-1.7M9.4 3.6l1.7-1.7"/></g>`,
  send:(x,y) => `<g transform="translate(${x},${y})"><rect width="15" height="10" fill="#2C2C2C"/><path d="M0 0l7.5 5.5L15 0" stroke="#fff" stroke-width="1.2" fill="none"/></g>`,
  recv:(x,y) => `<g transform="translate(${x},${y})" class="mk"><rect width="15" height="10"/><path d="M0 0l7.5 5.5L15 0"/></g>`,
  manual:(x,y) => `<g transform="translate(${x},${y})" class="mk"><path d="M1 12V6l3-4 1 3h7a1 1 0 0 1 0 2H8m4 0a1 1 0 0 1 0 2H8m3 0a1 1 0 0 1 0 2H3"/></g>`,
  rule:(x,y) => `<g transform="translate(${x},${y})" class="mk"><rect width="15" height="11"/><path d="M0 3.5h15M0 7.3h15M5 3.5V11"/></g>`
};
const envelope = (x, y, fill) => `<g transform="translate(${x-8},${y-5.5})"><rect width="16" height="11" fill="${fill?'#2C2C2C':'#fff'}" stroke="#2C2C2C" stroke-width="1.3"/><path d="M0 0l8 6 8-6" fill="none" stroke="${fill?'#fff':'#2C2C2C'}" stroke-width="1.3"/></g>`;
const clock = (x, y) => `<g><circle cx="${x}" cy="${y}" r="9" fill="#fff" stroke="#2C2C2C" stroke-width="1.3"/><path d="M${x} ${y-6}V${y}l4 3" fill="none" stroke="#2C2C2C" stroke-width="1.3" stroke-linecap="round"/></g>`;

/* ---------------- tegning ---------------- */
App.node = (p, id) => p.nodes.find(n => n.id === id);
App.flowsFrom = (p, id) => p.flows.filter(f => f.from === id && !f.assoc);
App.flowsTo = (p, id) => p.flows.filter(f => f.to === id && !f.assoc);

App.diagram = (p, o = {}) => {
  const G = geo(p), P = {}; const id = o.idp || 'd';
  p.nodes.forEach(n => P[n.id] = pos(p, n, G));
  const W = G.W, H = G.H;
  let s = `<defs><marker id="${id}-ar" viewBox="0 0 10 10" refX="9.5" refY="5" markerWidth="9" markerHeight="9" orient="auto-start-reverse"><path d="M0 1L10 5L0 9z" fill="#2C2C2C"/></marker>
    <marker id="${id}-arg" viewBox="0 0 10 10" refX="9.5" refY="5" markerWidth="9" markerHeight="9" orient="auto-start-reverse"><path d="M0 1L10 5L0 9z" fill="#22805F"/></marker>
    <marker id="${id}-dm" viewBox="0 0 12 12" refX="1" refY="6" markerWidth="10" markerHeight="10"><path d="M1 6l4-4M1 6l4 4" stroke="#2C2C2C" stroke-width="1.2" fill="none"/></marker></defs>`;
  /* pool og baner */
  s += `<g class="pool"><rect x="0" y="0" width="${W}" height="${H}" fill="#fff" stroke="#2C2C2C" stroke-width="1.5"/>
    <rect x="0" y="0" width="${POOL}" height="${H}" fill="#0E4D3B"/>
    <text transform="translate(${POOL/2+5},${H/2}) rotate(-90)" text-anchor="middle" class="pool-t">${esc(wrap(p.name, Math.max(12, Math.floor(H/8.5)), 1)[0] || 'Proces')}</text></g>`;
  p.lanes.forEach((l, i) => {
    const L = G.L[l.id];
    s += `<g class="lane" data-lane="${l.id}"><rect x="${POOL}" y="${L.top}" width="${W-POOL}" height="${L.h}" fill="${i%2?'#FAFBFA':'#FFFFFF'}" stroke="#2C2C2C" stroke-width="1"/>
      <rect x="${POOL}" y="${L.top}" width="${LANE}" height="${L.h}" fill="#EEF5F1" stroke="#2C2C2C" stroke-width="1" data-lanelbl="${l.id}" class="lanelbl"/>
      <text transform="translate(${POOL+LANE/2+5},${L.top+L.h/2}) rotate(-90)" text-anchor="middle" class="lane-t" data-lanelbl="${l.id}">${esc(wrap(l.name, Math.max(8, Math.floor(L.h/8)), 1)[0] || '')}</text></g>`;
  });
  /* pile */
  let back = 0; const fl = []; const lbl = []; const used = {};
  p.flows.forEach(f => {
    const a = P[f.from], b = P[f.to]; if(!a || !b) return;
    const isBack = !f.assoc && (b.x - a.x < 44) && !(Math.abs(b.x - a.x) < 44 && Math.abs(b.y - a.y) > 10);
    const pts = App.path(p, f, G, P, isBack ? back++ : 0); if(!pts) return;
    const near = (q, x, y) => Math.abs(q[0] - x) < 1 && Math.abs(q[1] - y) < 1, f0 = pts[0], f1 = pts[pts.length-1];
    if(near(f0, a.x, a.t)) (used[f.from] = used[f.from] || {}).top = 1; if(near(f0, a.x, a.b)) (used[f.from] = used[f.from] || {}).bot = 1;
    if(near(f1, b.x, b.t)) (used[f.to] = used[f.to] || {}).top = 1; if(near(f1, b.x, b.b)) (used[f.to] = used[f.to] || {}).bot = 1;
    const d = 'M' + pts.map(q => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L');
    const sel = o.selF === f.id, dn = o.fdone && o.fdone.has(f.id), cand = o.fcand && o.fcand.has(f.id);
    const cls = 'fl' + (f.assoc ? ' assoc' : '') + (sel ? ' sel' : '') + (dn ? ' done' : '') + (cand ? ' cand' : '');
    fl.push(`<g class="${cls}" data-f="${f.id}"><path d="${d}" class="hit"/><path d="${d}" class="ln" ${f.assoc ? '' : `marker-end="url(#${id}-${dn||sel||cand?'arg':'ar'})"`}/></g>`);
    if(f.label && !f.assoc){
      const L = plen(pts), q = along(pts, Math.min(30, L*0.45));
      const tx = q[2] ? q[0] + 6 : q[0] + 4, ty = q[2] ? q[1] + 4 : q[1] - 7;
      lbl.push(`<text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" class="fl-t${sel||cand?' on':''}" data-f="${f.id}">${esc(f.label)}</text>`);
    }
  });
  s += `<g class="flows">${fl.join('')}</g>`;
  /* elementer */
  const nd = [];
  p.nodes.forEach(n => {
    const q = P[n.id], t = T[n.type]; const x = q.x, y = q.y;
    const cls = ['nd', 'nd-' + n.type]; if(o.sel === n.id) cls.push('sel'); if(o.act && o.act.has(n.id)) cls.push('act'); if(o.done && o.done.has(n.id)) cls.push('done'); if(o.dim && !o.dim.has(n.id)) cls.push('dimmed');
    let g = '';
    const name = n.name || (o.ghost ? '' : '');
    if(n.type === 'task' || n.type === 'sub'){
      g += `<rect x="${q.l}" y="${q.t}" width="${t.w}" height="${t.h}" rx="10" class="shape"${n.type==='sub'?' stroke-width="2.6"':''}/>`;
      const lines = wrap(name || (o.ed ? 'Skriv opgaven' : ''), 18, 4);
      g += `<text class="nd-t${name?'':' ghost'}" text-anchor="middle">${tspans(lines, x, y - (lines.length-1)*7.5 + 4.5, 15)}</text>`;
      if(n.type === 'task' && M[n.kind]) g += M[n.kind](q.l + 8, q.t + 7);
      if(n.type === 'sub') g += `<g><rect x="${x-7}" y="${q.b-17}" width="14" height="14" fill="#fff" stroke="#2C2C2C" stroke-width="1.3"/><path d="M${x} ${q.b-14}v8M${x-4} ${q.b-10}h8" stroke="#2C2C2C" stroke-width="1.3"/></g>`;
      if(o.meta && n.type === 'task' && (n.dur || n.system)){
        const m = [n.dur ? n.dur + ' ' + ({min:'min', t:'t', d:'d'})[n.unit||'min'] : '', n.system].filter(Boolean).join(' · ');
        g += `<text x="${x}" y="${q.b+14}" text-anchor="middle" class="nd-m">${esc(m.length > 26 ? m.slice(0,25)+'…' : m)}</text>`;
      }
    } else if(n.type === 'xor' || n.type === 'and'){
      const r = t.w/2;
      g += `<path d="M${x} ${y-r}L${x+r} ${y}L${x} ${y+r}L${x-r} ${y}z" class="shape"/>`;
      g += n.type === 'xor' ? `<path d="M${x-8} ${y-8}l16 16M${x+8} ${y-8}l-16 16" class="gm"/>` : `<path d="M${x} ${y-11}v22M${x-11} ${y}h22" class="gm"/>`;
    } else if(n.type === 'doc'){
      g += `<path d="M${q.l} ${q.t}h${t.w-11}l11 11v${t.h-11}h-${t.w}z" class="shape"/><path d="M${q.r-11} ${q.t}v11h11" fill="none" stroke="#2C2C2C" stroke-width="1.3"/>`;
    } else if(n.type === 'note'){
      g += `<rect x="${q.l}" y="${q.t}" width="${t.w}" height="${t.h}" fill="transparent" stroke="none" class="shape-hit"/><path d="M${q.l+14} ${q.t}H${q.l}V${q.b}H${q.l+14}" fill="none" stroke="#5C5C5C" stroke-width="1.5"/>`;
      const lines = wrap(name || (o.ed ? 'Skriv en note' : ''), 24, 3);
      g += `<text class="nd-t note${name?'':' ghost'}">${tspans(lines, q.l + 8, y - (lines.length-1)*7 + 4, 14)}</text>`;
    } else { // events
      const r = t.w/2;
      if(n.type === 'start') g += `<circle cx="${x}" cy="${y}" r="${r}" class="shape ev-start"/>`;
      else if(n.type === 'end') g += `<circle cx="${x}" cy="${y}" r="${r-1.5}" class="shape ev-end"/>`;
      else g += `<circle cx="${x}" cy="${y}" r="${r}" class="shape"/><circle cx="${x}" cy="${y}" r="${r-4}" fill="none" stroke="#2C2C2C" stroke-width="1.3"/>`;
      if(n.type === 'timer' || (n.type === 'start' && n.kind === 'timer')) g += clock(x, y);
      if(n.type === 'msg' || (n.type === 'start' && n.kind === 'msg')) g += envelope(x, y, false);
      if(n.type === 'end' && n.kind === 'msg') g += envelope(x, y, true);
    }
    if(t.below && n.type !== 'task'){
      const lines = wrap(name, 20, 2), u = used[n.id] || {};
      if(n.type === 'doc'){ if(lines.length) g += `<text class="nd-t sm">${tspans(lines, q.r + 6, y - (lines.length-1)*6.75 + 4, 13.5)}</text>`; }
      else {
      const gw = T[n.type].grp === 'gw', above = gw ? !u.top : (u.bot && !u.top), side = gw && u.top && u.bot;
      if(lines.length) g += side ? `<text class="nd-t sm" text-anchor="end">${tspans(lines, x - 10, q.t + 4 - (lines.length-1)*13.5, 13.5)}</text>`
        : `<text class="nd-t sm" text-anchor="middle">${tspans(lines, x, above ? q.t - 9 - (lines.length-1)*13.5 : q.b + 15, 13.5)}</text>`;
      }
    }
    if(o.issues && o.issues[n.id]) g += `<g class="iss ${o.issues[n.id].lvl}" data-tip-t="${esc(o.issues[n.id].txt)}" data-tip="${esc(o.issues[n.id].why)}"><circle cx="${q.r-2}" cy="${q.t+2}" r="8"/><text x="${q.r-2}" y="${q.t+6}" text-anchor="middle">!</text></g>`;
    if(o.order && o.order[n.id]) g += `<g class="ordr"><circle cx="${q.l+2}" cy="${q.t+2}" r="10"/><text x="${q.l+2}" y="${q.t+6}" text-anchor="middle">${o.order[n.id]}</text></g>`;
    if(o.sel === n.id) g += `<rect x="${q.l-6}" y="${q.t-6}" width="${t.w+12}" height="${t.h+12}" class="selbox"/>`;
    let tip = '';
    if(o.tips && n.type !== 'and'){
      const ln = (p.lanes.find(l => l.id === n.lane) || {}).name || '';
      const l1 = [n.type === 'note' ? '' : ln, n.dur ? n.dur + ' ' + App.UNITS[n.unit || 'min'] : '', n.system].filter(Boolean).join(' · ');
      tip = ` data-tip-t="${esc(n.name || T[n.type].plain)}" data-tip="${esc([App.tname(n.type), l1, n.desc].filter(Boolean).join('\n'))}"`;
    }
    nd.push(`<g class="${cls.join(' ')}" data-n="${n.id}"${tip}>${g}</g>`);
  });
  s += `<g class="nodes">${nd.join('')}</g>`;
  s += `<g class="labels">${lbl.join('')}</g>`;
  if(o.preview) s += `<path d="M${o.preview[0]} ${o.preview[1]}L${o.preview[2]} ${o.preview[3]}" class="preview" marker-end="url(#${id}-arg)"/>`;
  /* kontekst-panel */
  if(o.pad && o.sel && P[o.sel]){
    const n = App.node(p, o.sel), q = P[o.sel];
    const items = [];
    if(!['end','doc','note'].includes(n.type)) items.push(['task','Tilføj opgave efter'], ['xor','Tilføj valg efter'], ['end','Tilføj slut efter']);
    items.push(['conn', 'Træk for at forbinde til et andet element']);
    if(['task','sub'].includes(n.type)) items.push(['doc','Tilføj dokument']);
    items.push(['del','Slet']);
    const px = q.r + 12, py = q.t - 4;
    s += `<g class="pad">` + items.map(([k, tt], i) => {
      const yy = py + i * 30;
      let ico = '';
      if(k === 'task') ico = `<rect x="${px+6}" y="${yy+8}" width="14" height="10" rx="2.5"/>`;
      if(k === 'xor') ico = `<path d="M${px+13} ${yy+6}l7 7-7 7-7-7z"/>`;
      if(k === 'end') ico = `<circle cx="${px+13}" cy="${yy+13}" r="5.5" stroke-width="2.6"/>`;
      if(k === 'conn') ico = `<path d="M${px+6} ${yy+19}L${px+19} ${yy+7}M${px+12} ${yy+7}h7v7"/>`;
      if(k === 'doc') ico = `<path d="M${px+8} ${yy+6}h7l4 4v10H${px+8}z"/>`;
      if(k === 'del') ico = `<path d="M${px+7} ${yy+9}h12M${px+9} ${yy+9}l1 11h6l1-11M${px+11} ${yy+9}V${yy+6}h4v3"/>`;
      return `<g data-pad="${k}" class="padb${k==='del'?' del':''}"><title>${tt}</title><rect x="${px}" y="${yy}" width="26" height="26" rx="4"/>${ico}</g>`;
    }).join('') + `</g>`;
  }
  return {W, H, body:s, G, P};
};
App.svg = (p, o = {}) => {
  const d = App.diagram(p, o), m = o.margin ?? 16;
  const w = d.W + m*2, h = d.H + m*2;
  const sz = o.fit ? `width="100%" style="max-width:${w}px" ` : `width="${w*(o.scale||1)}" height="${h*(o.scale||1)}" `;
  return `<svg xmlns="http://www.w3.org/2000/svg" class="bp" ${sz}viewBox="${-m} ${-m} ${w} ${h}" font-family="Inter,'Segoe UI',Arial,sans-serif">${o.style ? `<style>${App.SVGCSS}</style>` : ''}${d.body}</svg>`;
};
/* stil til eksport, så filen ser ens ud uden for systemet */
App.SVGCSS = `.pool-t{fill:#fff;font:700 14px Inter,Arial,sans-serif}.lane-t{fill:#0E4D3B;font:600 12.5px Inter,Arial,sans-serif}
.fl .hit{display:none}.fl .ln{fill:none;stroke:#2C2C2C;stroke-width:1.5}.fl.assoc .ln{stroke-dasharray:3 4;stroke:#5C5C5C}
.fl-t{font:600 11.5px Inter,Arial,sans-serif;fill:#2C2C2C;paint-order:stroke;stroke:#fff;stroke-width:4px;stroke-linejoin:round}
.shape{fill:#fff;stroke:#2C2C2C;stroke-width:1.6}.ev-start{stroke:#2D9B74;stroke-width:2.4;fill:#F2FAF6}.ev-end{stroke:#2C2C2C;stroke-width:4;fill:#fff}
.gm{stroke:#2C2C2C;stroke-width:3;fill:none;stroke-linecap:round}.mk{fill:none;stroke:#2C2C2C;stroke-width:1.2}
.nd-t{font:500 12.5px Inter,Arial,sans-serif;fill:#222}.nd-t.sm{font-size:12px}.nd-t.note{font-size:12px;fill:#444}.nd-t.ghost{fill:#AAA;font-style:italic}
.nd-m{font:500 10.5px Inter,Arial,sans-serif;fill:#6A6A6A}.selbox,.pad,.iss,.ordr{display:none}`;

/* ---------------- grafanalyse ---------------- */
App.order = p => {
  /* rækkefølge til nummerering: bredde-først fra start, naboer sorteret efter placering */
  const G = geo(p), P = {}; p.nodes.forEach(n => P[n.id] = pos(p, n, G));
  const seq = p.nodes.filter(n => !['doc','note'].includes(n.type));
  const starts = seq.filter(n => n.type === 'start').sort((a, b) => P[a.id].x - P[b.id].x);
  const seen = new Set(), out = [], q = [...starts];
  starts.forEach(s => seen.add(s.id));
  while(q.length){
    q.sort((a, b) => P[a.id].x - P[b.id].x || P[a.id].y - P[b.id].y);
    const n = q.shift(); out.push(n);
    App.flowsFrom(p, n.id).map(f => App.node(p, f.to)).filter(Boolean).forEach(m => { if(!seen.has(m.id)){ seen.add(m.id); q.push(m); } });
  }
  seq.filter(n => !seen.has(n.id)).sort((a, b) => P[a.id].x - P[b.id].x).forEach(n => out.push(n));
  return out;
};
const reach = (p, from, dir) => { const s = new Set(), st = [...from]; while(st.length){ const id = st.pop(); if(s.has(id)) continue; s.add(id); (dir > 0 ? App.flowsFrom(p, id).map(f => f.to) : App.flowsTo(p, id).map(f => f.from)).forEach(x => st.push(x)); } return s; };

/* ---------------- tjek ---------------- */
App.check = p => {
  const out = []; const nm = n => n.name ? `"${n.name}"` : `(${T[n.type].plain.toLowerCase()} uden navn)`;
  const add = (lvl, txt, why, id, fix) => out.push({lvl, txt, why, id, fix});
  const seq = p.nodes.filter(n => !['doc','note'].includes(n.type));
  const starts = seq.filter(n => n.type === 'start'), ends = seq.filter(n => n.type === 'end');
  if(!starts.length) add('e', 'Processen mangler en start.', 'Alle skal kunne se, hvad der sætter processen i gang. Træk "Start" ind fra venstre.', null);
  if(!ends.length) add('e', 'Processen mangler en slutning.', 'Uden "Slut" kan man ikke se, hvornår processen er færdig.', null);
  if(starts.length > 1) add('w', `Der er ${starts.length} starter.`, 'Det er tilladt, men oftest er én start lettest at forstå.', starts[1].id);
  const fromStart = reach(p, starts.map(s => s.id), 1);
  const toEnd = reach(p, ends.map(s => s.id), -1);
  seq.forEach(n => {
    const inn = App.flowsTo(p, n.id), out2 = App.flowsFrom(p, n.id);
    if(n.type !== 'start' && !inn.length) add('e', `${nm(n)} har ingen pil ind.`, 'Hvordan kommer man hertil? Træk en pil fra det, der sker lige før.', n.id);
    if(n.type !== 'end' && !out2.length) add('e', `${nm(n)} har ingen pil ud.`, 'Hvad sker der bagefter? Træk en pil videre, eller sæt en "Slut" efter.', n.id);
    if(n.type === 'start' && inn.length) add('e', `Starten ${nm(n)} har en pil ind.`, 'En start kan ikke have noget før sig. Brug en opgave i stedet.', n.id);
    if(n.type === 'end' && out2.length) add('e', `Slutningen ${nm(n)} har en pil ud.`, 'Efter en slutning sker der ikke mere. Flyt pilen eller brug en opgave.', n.id);
    if((n.type === 'task' || n.type === 'sub') && !n.name.trim()) add('e', 'En opgave mangler navn.', 'Skriv, hvad der skal gøres, fx "Vurdér ansøgning".', n.id);
    if(n.type === 'xor'){
      if(out2.length < 2 && inn.length < 2) add('e', `Valget ${nm(n)} har kun én vej ud.`, 'Et valg skal have mindst to veje, fx "Ja" og "Nej".', n.id);
      if(out2.length >= 2 && out2.some(f => !f.label)) add('w', `Pilene ud af valget ${nm(n)} mangler svar.`, 'Skriv svaret på hver pil (fx Ja / Nej), så alle kan se, hvilken vej der gælder hvornår.', n.id);
      if(out2.length >= 2 && n.name && !/\?\s*$/.test(n.name)) add('w', `Valget ${nm(n)} er ikke skrevet som et spørgsmål.`, 'Et spørgsmål gør det tydeligt, hvad der skal tages stilling til, fx "Er ansøgningen komplet?"', n.id);
      if(out2.length >= 2 && !n.name) add('w', 'Et valg mangler sit spørgsmål.', 'Skriv det spørgsmål, der afgør vejen, fx "Godkendt?"', n.id);
    }
    if(p.nodes.length && fromStart.size && n.type !== 'start' && !fromStart.has(n.id) && inn.length) add('e', `${nm(n)} kan ikke nås fra starten.`, 'Elementet hænger kun sammen med dele, der ikke er forbundet til starten.', n.id);
    if(ends.length && n.type !== 'end' && !toEnd.has(n.id) && out2.length) add('e', `Fra ${nm(n)} kan man aldrig nå en slutning.`, 'Processen kører i ring her. Sørg for, at mindst én vej fører til "Slut".', n.id);
    if((n.type === 'task' || n.type === 'sub') && n.name.trim().split(/\s+/).length > 8) add('i', `${nm(n)} har et langt navn.`, 'Hold navne på 2 til 5 ord. Skriv detaljerne i beskrivelsen.', n.id);
    if(n.type === 'and' && out2.length === 1 && inn.length === 1) add('w', `"Samtidig"-symbolet ${nm(n)} deler ikke i flere spor.`, 'Det skal enten dele i flere spor eller samle flere spor.', n.id);
  });
  const splits = seq.filter(n => n.type === 'and' && App.flowsFrom(p, n.id).length > 1).length;
  const joins = seq.filter(n => n.type === 'and' && App.flowsTo(p, n.id).length > 1).length;
  if(splits > joins) add('w', 'Samtidige spor bliver ikke samlet igen.', 'Når processen deler sig med "Samtidig", så saml sporene med endnu et "Samtidig", før processen fortsætter. Ellers kører resten af processen flere gange.', seq.find(n => n.type === 'and').id);
  p.nodes.filter(n => n.type === 'doc' || n.type === 'note').forEach(n => { if(!p.flows.some(f => f.from === n.id || f.to === n.id)) add('i', `${T[n.type].plain}en ${nm(n)} er ikke forbundet.`, 'Træk en stiplet linje til den opgave, den hører til.', n.id); });
  p.lanes.forEach(l => { if(!p.nodes.some(n => n.lane === l.id)) add('i', `Rollen "${l.name}" har ingen opgaver.`, 'Slet rollen, eller flyt de opgaver, rollen udfører, ned i dens bane.', null); });
  if(!p.owner) add('i', 'Processen har ingen ejer.', 'Skriv, hvem der har ansvaret for, at processen virker og bliver opdateret.', null, 'meta');
  if(!p.purpose) add('i', 'Processen har intet formål.', 'Én sætning om, hvorfor processen findes, hjælper nye kolleger.', null, 'meta');
  if(seq.filter(n => n.type === 'task').length > 25) add('i', 'Processen er stor.', 'Over 25 opgaver er svært at overskue. Overvej at dele den op i delprocesser.', null);
  const rank = {e:0, w:1, i:2}, late = x => /aldrig nå|kan ikke nås/.test(x.txt) ? 1 : 0; out.sort((a, b) => rank[a.lvl] - rank[b.lvl] || late(a) - late(b));
  return out;
};
App.issueMap = p => { const m = {}; App.check(p).forEach(x => { if(x.id && x.lvl !== 'i' && !m[x.id]) m[x.id] = {lvl:x.lvl, txt:x.txt, why:x.why}; }); return m; };

/* ---------------- auto-layout ---------------- */
App.layout = p => {
  const seq = p.nodes.filter(n => !['doc','note'].includes(n.type));
  const ids = new Set(seq.map(n => n.id));
  const out = {}; seq.forEach(n => out[n.id] = App.flowsFrom(p, n.id).filter(f => ids.has(f.to)).map(f => f.to));
  const starts = seq.filter(n => n.type === 'start'); const roots = starts.length ? starts : seq.filter(n => !App.flowsTo(p, n.id).length);
  /* find tilbagepile med dybde-først */
  const state = {}, backE = new Set(), dfsOrder = [];
  const dfs = id => { state[id] = 1; dfsOrder.push(id); for(const t of out[id]){ if(state[t] === 1) backE.add(id + '>' + t); else if(!state[t]) dfs(t); } state[id] = 2; };
  roots.forEach(r => { if(!state[r.id]) dfs(r.id); });
  seq.forEach(n => { if(!state[n.id]) dfs(n.id); });
  const ordIdx = {}; dfsOrder.forEach((id, i) => ordIdx[id] = i);
  /* lag = længste vej */
  const layer = {}; seq.forEach(n => layer[n.id] = 0);
  const indeg = {}; seq.forEach(n => indeg[n.id] = 0);
  seq.forEach(n => out[n.id].forEach(t => { if(!backE.has(n.id + '>' + t)) indeg[t]++; }));
  const q = seq.filter(n => !indeg[n.id]).map(n => n.id);
  while(q.length){ const id = q.shift(); out[id].forEach(t => { if(backE.has(id + '>' + t)) return; layer[t] = Math.max(layer[t], layer[id] + 1); if(--indeg[t] === 0) q.push(t); }); }
  /* x per lag med plads efter elementernes bredde */
  const maxL = Math.max(0, ...Object.values(layer));
  const colW = []; for(let i = 0; i <= maxL; i++) colW[i] = 60;
  seq.forEach(n => colW[layer[n.id]] = Math.max(colW[layer[n.id]], T[n.type].w));
  const colX = []; let x = X0 + 40;
  for(let i = 0; i <= maxL; i++){ colX[i] = x + colW[i]/2; x += colW[i] + 52; }
  /* rækker i hver bane */
  const groups = {};
  seq.slice().sort((a, b) => ordIdx[a.id] - ordIdx[b.id]).forEach(n => { const k = n.lane + '|' + layer[n.id]; (groups[k] = groups[k] || []).push(n); });
  const rows = {}; p.lanes.forEach(l => rows[l.id] = 1);
  Object.values(groups).forEach(g => g.forEach((n, i) => { n.x = colX[layer[n.id]]; n._row = i; rows[n.lane] = Math.max(rows[n.lane] || 1, i + 1); }));
  const RH = 118, TOPS = {};
  const docOf = n => { const f = p.flows.find(f => f.assoc && (f.from === n.id || f.to === n.id)); return f && App.node(p, f.from === n.id ? f.to : f.from); };
  p.lanes.forEach(l => TOPS[l.id] = p.nodes.some(n => n.type === 'doc' && (docOf(n) || n).lane === l.id) ? 150 : 74);
  seq.forEach(n => { n.ly = (TOPS[n.lane] || 74) + n._row * RH; delete n._row; });
  p.lanes.forEach(l => l.h = Math.max(150, TOPS[l.id] + (rows[l.id]-1) * RH + 76));
  /* dokumenter og noter ved siden af det, de hører til */
  p.nodes.filter(n => ['doc','note'].includes(n.type)).forEach((n, i) => {
    const f = p.flows.find(f => f.from === n.id || f.to === n.id); const m = f && App.node(p, f.from === n.id ? f.to : f.from);
    if(m && n.type === 'doc'){ n.lane = m.lane; n.x = m.x - 30; n.ly = Math.max(App.minLy(n), m.ly - 84); }
    else if(m){ n.lane = m.lane; n.x = m.x + 120; n.ly = Math.max(App.minLy(n), m.ly - 70); }
    else { n.x = X0 + 60 + i * 60; n.ly = 40; }
  });
};

/* ---------------- guide (trin for trin) til model ---------------- */
/* steps: {who, what, type: task|user|auto|send|decision|timer|msg|sub, par, yes, no, noTo:'end'|'step:k', noEnd, next:''|'end'|'step:k', endName} */
App.fromSteps = (info, roles, steps) => {
  const p = App.newProc({name:info.name || 'Ny proces', owner:info.owner||'', purpose:info.purpose||'', trigger:info.trigger||'', outcome:info.outcome||''});
  const lanes = {}; (roles.length ? roles : ['Rolle 1']).forEach(r => { const l = App.newLane(r); p.lanes.push(l); lanes[r] = l.id; });
  const laneOf = w => lanes[w] || p.lanes[0].id;
  const add = (type, o) => { const n = App.newNode(type, o); p.nodes.push(n); return n; };
  const link = (a, b, label) => { if(a && b) p.flows.push({id:uid(), from:a, to:b, label:label||''}); };
  const keep = []; steps.forEach((s, i) => { if((s.what||'').trim()) keep.push(i); });
  const st = keep.map(i => steps[i]);
  const idxOf = ref => { const k = String(ref).split(':')[1]; let oi = steps.findIndex(s => s.id && s.id === k); if(oi < 0) oi = +k; let fi = keep.indexOf(oi); if(fi < 0 && !isNaN(oi)) fi = keep.findIndex(x => x > oi); return fi; };
  /* enheder: parallelle grupper samles */
  const units = [];
  st.forEach((s, i) => { const prev = units[units.length-1]; if(s.par && s.type !== 'decision' && prev && st[prev.steps[0]].type !== 'decision'){ prev.kind = 'par'; prev.steps.push(i); } else units.push({kind:'one', steps:[i]}); });
  const start = add('start', {name:info.trigger || 'Start', lane:laneOf(st[0] && st[0].who), kind:info.startKind||'none'});
  const unitOf = {}; units.forEach((u, ui) => u.steps.forEach(i => unitOf[i] = ui));
  const mk = s => {
    if(s.type === 'decision') return add('xor', {name:s.what.trim().replace(/\?*$/, '?'), lane:laneOf(s.who)});
    if(s.type === 'timer') return add('timer', {name:s.what, lane:laneOf(s.who)});
    if(s.type === 'msg') return add('msg', {name:s.what, lane:laneOf(s.who)});
    if(s.type === 'sub') return add('sub', {name:s.what, lane:laneOf(s.who), desc:s.desc||''});
    const kind = {user:'user', auto:'auto', send:'send', manual:'manual'}[s.type] || 'std';
    const n = add('task', {name:s.what, lane:laneOf(s.who), kind, desc:s.desc||'', dur:s.dur||'', unit:s.unit||'min', system:s.system||''});
    if(s.raci) n.raci = {a:s.raci.a ? laneOf(s.raci.a) : '', c:(s.raci.c||[]).map(laneOf), i:(s.raci.i||[]).map(laneOf)};
    if(s.doc){ const d = add('doc', {name:s.doc, lane:n.lane}); p.flows.push({id:uid(), from:d.id, to:n.id, label:'', assoc:true}); }
    return n;
  };
  const nodeOf = {};
  units.forEach((u, ui) => {
    if(u.kind === 'par'){ const pw = u.steps[0] > 0 ? st[u.steps[0]-1].who : st[u.steps[0]].who; u.split = add('and', {name:'', lane:laneOf(pw)}); u.steps.forEach(i => nodeOf[i] = mk(st[i])); u.join = add('and', {name:'', lane:units[ui+1] ? laneOf(st[units[ui+1].steps[0]].who) : u.split.lane}); u.entry = u.split.id; u.exit = u.join.id; u.steps.forEach(i => { link(u.split.id, nodeOf[i].id); link(nodeOf[i].id, u.join.id); }); }
    else { const n = nodeOf[u.steps[0]] = mk(st[u.steps[0]]); u.entry = u.exit = n.id; }
  });
  let finalEnd = null; const endFor = () => finalEnd || (finalEnd = add('end', {name:info.outcome || 'Færdig', lane:laneOf(st.length ? st[st.length-1].who : null)}));
  const target = (to, fallbackLane, endName) => {
    if(to === 'end'){ return endName ? add('end', {name:endName, lane:fallbackLane}).id : endFor().id; }
    const k = idxOf(to); const ui = k < 0 ? null : unitOf[k];
    return ui == null ? endFor().id : units[ui].entry;
  };
  link(start.id, units[0] ? units[0].entry : endFor().id);
  units.forEach((u, ui) => {
    const s = st[u.steps[u.steps.length-1]]; const nextEntry = () => units[ui+1] ? units[ui+1].entry : endFor().id;
    if(u.kind === 'one' && s.type === 'decision'){
      link(u.exit, s.next && s.next !== '' ? target(s.next, laneOf(s.who), s.endName) : nextEntry(), s.yes || 'Ja');
      link(u.exit, target(s.noTo || 'end', laneOf(s.who), s.noTo === 'end' || !s.noTo ? (s.noEnd || 'Afsluttet') : ''), s.no || 'Nej');
    } else {
      const nx = u.kind === 'one' ? s.next : '';
      link(u.exit, nx ? target(nx, laneOf(s.who), s.endName) : nextEntry());
    }
  });
  if(!p.nodes.some(n => n.type === 'end')) endFor();
  App.layout(p);
  return p;
};

/* ---------------- skabeloner ---------------- */
App.TEMPLATES = [
  {k:'ide', name:'Fra idé til digitalt projekt', d:'Et fagmiljø har et behov. RUC Digital vurderer det, og styregruppen godkender, før projektet starter.',
    info:{name:'Fra idé til digitalt projekt', owner:'RUC Digital, Projekter og Metoder', purpose:'Sikre, at nye digitale behov bliver vurderet ens og prioriteret på et oplyst grundlag.', trigger:'Behov for ny digital løsning', outcome:'Projekt sat i gang', startKind:'msg'},
    roles:['Fagmiljø','RUC Digital','Styregruppe'],
    steps:[
      {who:'Fagmiljø', what:'Beskriv behovet i idéskemaet', type:'user', dur:2, unit:'t', system:'Idéportal', doc:'Idéskema', raci:{i:['RUC Digital']}},
      {who:'RUC Digital', what:'Vurdér behov og arkitektur', type:'task', dur:1, unit:'d', raci:{c:['Fagmiljø']}},
      {who:'RUC Digital', what:'Passer behovet i porteføljen', type:'decision', yes:'Ja', no:'Nej', noTo:'end', noEnd:'Behov afvist med begrundelse'},
      {who:'RUC Digital', what:'Udarbejd business case', type:'task', dur:3, unit:'d', doc:'Business case', raci:{a:'Styregruppe', c:['Fagmiljø']}},
      {who:'Styregruppe', what:'Godkendes business casen', type:'decision', yes:'Ja', no:'Nej, justér', noTo:'step:3'},
      {who:'RUC Digital', what:'Udpeg projektleder og lav plan', type:'task', dur:2, unit:'d', raci:{a:'Styregruppe', i:['Fagmiljø']}},
      {who:'Fagmiljø', what:'Afsæt fagpersoner til projektet', type:'task', dur:1, unit:'t'},
      {who:'RUC Digital', what:'Opret projektet i porteføljen', type:'user', par:true, dur:30, unit:'min', system:'Porteføljeværktøj', raci:{i:['Styregruppe']}},
      {who:'Styregruppe', what:'Hold opstartsmøde', type:'task', dur:2, unit:'t'}
    ]},
  {k:'onb', name:'Onboarding af ny medarbejder', d:'HR, leder og IT gør den nye kollega klar, så første dag fungerer.',
    info:{name:'Onboarding af ny medarbejder', owner:'HR', purpose:'Nye medarbejdere har adgang, udstyr og en plan fra første dag.', trigger:'Kontrakt underskrevet', outcome:'Medarbejder er godt i gang'},
    roles:['HR','Leder','IT-support','Ny medarbejder'],
    steps:[
      {who:'HR', what:'Opret medarbejder i HR-systemet', type:'user', dur:30, unit:'min', system:'HR-system'},
      {who:'IT-support', what:'Opret konti og adgange', type:'user', dur:1, unit:'t', system:'Brugeradministration'},
      {who:'Leder', what:'Planlæg den første uge', type:'task', par:true, dur:2, unit:'t'},
      {who:'IT-support', what:'Klargør computer', type:'manual', par:true, dur:1, unit:'t'},
      {who:'Leder', what:'Første arbejdsdag', type:'timer'},
      {who:'Leder', what:'Byd velkommen og vis rundt', type:'task', dur:2, unit:'t'},
      {who:'Ny medarbejder', what:'Gennemfør introforløb', type:'task', dur:3, unit:'d'},
      {who:'Leder', what:'Er introduktionen gennemført', type:'decision', yes:'Ja', no:'Nej', noTo:'step:6'},
      {who:'Leder', what:'Hold opfølgningssamtale', type:'task', dur:1, unit:'t'}
    ]},
  {k:'sup', name:'Supportsag i IT-servicedesk', d:'En bruger melder en fejl. Servicedesk løser den, eller sender den videre.',
    info:{name:'Supportsag i IT-servicedesk', owner:'IT-servicedesk', purpose:'Brugere får hurtig og ensartet hjælp.', trigger:'Bruger oplever et problem', outcome:'Sag lukket'},
    roles:['Bruger','Servicedesk','2nd level'],
    steps:[
      {who:'Bruger', what:'Opret sag i portalen', type:'user', dur:10, unit:'min', system:'Serviceportal'},
      {who:'Servicedesk', what:'Kategorisér og prioritér sagen', type:'user', dur:10, unit:'min', system:'Sagssystem'},
      {who:'Servicedesk', what:'Kan servicedesk løse sagen', type:'decision', yes:'Ja', no:'Nej', noTo:'step:4'},
      {who:'Servicedesk', what:'Løs sagen', type:'task', next:'step:5', dur:30, unit:'min'},
      {who:'2nd level', what:'Undersøg og løs sagen', type:'task', dur:4, unit:'t'},
      {who:'Servicedesk', what:'Send løsning til brugeren', type:'send', dur:5, unit:'min'},
      {who:'Servicedesk', what:'Svar fra brugeren', type:'msg'},
      {who:'Bruger', what:'Er problemet løst', type:'decision', yes:'Ja', no:'Nej', noTo:'step:1'}
    ]},
  {k:'klage', name:'Klage over eksamen', d:'Fra den studerende klager, til der er en afgørelse.',
    info:{name:'Klage over eksamen', owner:'Studieservice', purpose:'Klager behandles korrekt og inden for fristerne.', trigger:'Klage modtaget', outcome:'Afgørelse sendt', startKind:'msg'},
    roles:['Studerende','Studieservice','Bedømmere'],
    steps:[
      {who:'Studerende', what:'Indsend klage', type:'user', dur:1, unit:'t', system:'Selvbetjening'},
      {who:'Studieservice', what:'Er klagen indsendt til tiden', type:'decision', yes:'Ja', no:'Nej', noTo:'end', noEnd:'Klage afvist (for sent)'},
      {who:'Studieservice', what:'Send klagen til bedømmerne', type:'send', dur:15, unit:'min'},
      {who:'Bedømmere', what:'Skriv udtalelse', type:'task', dur:2, unit:'t'},
      {who:'Studieservice', what:'Send udtalelsen til den studerende', type:'send', dur:10, unit:'min'},
      {who:'Studerende', what:'Frist på en uge til kommentarer', type:'timer'},
      {who:'Bedømmere', what:'Ændres karakteren', type:'decision', yes:'Ja', no:'Nej', noTo:'step:8'},
      {who:'Studieservice', what:'Registrér ny karakter', type:'user', dur:10, unit:'min', system:'STADS'},
      {who:'Studieservice', what:'Send afgørelse', type:'send', dur:15, unit:'min'}
    ]}
];
App.fromTemplate = k => { const t = App.TEMPLATES.find(x => x.k === k); const p = App.fromSteps(t.info, t.roles, t.steps); p.template = k; return p; };

/* ---------------- processen i ord ---------------- */
App.narrative = p => {
  const ord = App.order(p); const num = {}; let i = 0;
  ord.forEach(n => { if(!['start','end','and'].includes(n.type)) num[n.id] = ++i; });
  const lane = id => (p.lanes.find(l => l.id === id) || {}).name || '';
  const ref = id => { const n = App.node(p, id); if(!n) return ''; if(n.type === 'end') return `slut: ${n.name || 'processen er færdig'}`; if(n.type === 'and') return num[id] ? `trin ${num[id]}` : 'næste trin'; return `trin ${num[id]}${n.name ? ' (' + n.name + ')' : ''}`; };
  return {num, ord, steps: ord.map(n => {
    const outs = App.flowsFrom(p, n.id);
    const docs = p.flows.filter(f => f.assoc && (f.from === n.id || f.to === n.id)).map(f => App.node(p, f.from === n.id ? f.to : f.from)).filter(x => x && x.type === 'doc').map(x => x.name);
    const r = {n, no:num[n.id], who:lane(n.lane), outs:outs.map(f => ({label:f.label, to:f.to, ref:ref(f.to)})), docs};
    if(n.type === 'start') r.text = `Processen starter, når: ${n.name || 'noget sætter den i gang'}${n.kind==='msg' ? ' (en besked kommer ind)' : n.kind==='timer' ? ' (på et bestemt tidspunkt)' : ''}.`;
    else if(n.type === 'end') r.text = `Processen slutter: ${n.name || 'færdig'}${n.kind==='msg' ? ' (der sendes en besked)' : ''}.`;
    else if(n.type === 'xor') r.text = `Beslutning: ${n.name || 'Hvilken vej?'}`;
    else if(n.type === 'and') r.text = outs.length > 1 ? 'Nu sker flere ting samtidig:' : 'Vent, til alle samtidige spor er færdige.';
    else if(n.type === 'timer') r.text = `Vent: ${n.name || 'et stykke tid'}.`;
    else if(n.type === 'msg') r.text = `Vent på besked: ${n.name || 'svar udefra'}.`;
    else if(n.type === 'sub'){ const l = App.S().procs.find(x => x.id === n.link); r.text = `${n.name || 'Delproces'}${l ? ` (se processen "${l.name}")` : ''}.`; }
    else r.text = `${n.name || 'Opgave uden navn'}.`;
    return r;
  })};
};

/* ---------------- BPMN 2.0 XML ---------------- */
const xid = (pre, id) => pre + '_' + String(id).replace(/[^A-Za-z0-9_-]/g, '');
const xa = v => esc(v).replace(/\n/g, '&#10;');
App.toXML = p => {
  const G = geo(p), P = {}; p.nodes.forEach(n => P[n.id] = pos(p, n, G));
  const PID = xid('Process', p.id), CID = xid('Collaboration', p.id), PART = xid('Participant', p.id);
  const fid = f => xid(f.assoc ? 'Association' : 'Flow', f.id), nid = n => xid(n.type === 'doc' ? 'DataObjectReference' : n.type === 'note' ? 'TextAnnotation' : 'Node', n.id);
  const L = []; const doc = n => n.desc ? `<documentation>${esc(n.desc)}</documentation>` : '';
  const io = n => App.flowsTo(p, n.id).map(f => `<incoming>${fid(f)}</incoming>`).join('') + App.flowsFrom(p, n.id).map(f => `<outgoing>${fid(f)}</outgoing>`).join('');
  L.push(`<?xml version="1.0" encoding="UTF-8"?>`);
  L.push(`<definitions xmlns="http://www.omg.org/spec/BPMN/20100524/MODEL" xmlns:bpmndi="http://www.omg.org/spec/BPMN/20100524/DI" xmlns:dc="http://www.omg.org/spec/DD/20100524/DC" xmlns:di="http://www.omg.org/spec/DD/20100524/DI" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" id="${xid('Definitions', p.id)}" targetNamespace="https://projectmanagement.dk/RUC/BPMN" exporter="RUC BPMN procesværktøj (prototype)" exporterVersion="1.0">`);
  const calls = p.nodes.filter(n => n.type === 'sub' && n.link && App.S().procs.some(x => x.id === n.link));
  L.push(`  <collaboration id="${CID}"><participant id="${PART}" name="${xa(p.name)}" processRef="${PID}"/></collaboration>`);
  L.push(`  <process id="${PID}" name="${xa(p.name)}" isExecutable="false">`);
  if(p.purpose || p.owner) L.push(`    <documentation>${esc([p.purpose, p.owner ? 'Ejer: ' + p.owner : ''].filter(Boolean).join('\n'))}</documentation>`);
  L.push(`    <laneSet id="${xid('LaneSet', p.id)}">`);
  p.lanes.forEach(l => L.push(`      <lane id="${xid('Lane', l.id)}" name="${xa(l.name)}">${p.nodes.filter(n => n.lane === l.id && n.type !== 'note').map(n => `<flowNodeRef>${nid(n)}</flowNodeRef>`).join('')}</lane>`));
  L.push(`    </laneSet>`);
  p.nodes.forEach(n => {
    const a = `id="${nid(n)}" name="${xa(n.name)}"`;
    switch(n.type){
      case 'start': L.push(`    <startEvent ${a}>${doc(n)}${io(n)}${n.kind==='msg' ? `<messageEventDefinition id="${xid('Def', n.id)}"/>` : n.kind==='timer' ? `<timerEventDefinition id="${xid('Def', n.id)}"/>` : ''}</startEvent>`); break;
      case 'end': L.push(`    <endEvent ${a}>${doc(n)}${io(n)}${n.kind==='msg' ? `<messageEventDefinition id="${xid('Def', n.id)}"/>` : ''}</endEvent>`); break;
      case 'timer': L.push(`    <intermediateCatchEvent ${a}>${doc(n)}${io(n)}<timerEventDefinition id="${xid('Def', n.id)}"/></intermediateCatchEvent>`); break;
      case 'msg': L.push(`    <intermediateCatchEvent ${a}>${doc(n)}${io(n)}<messageEventDefinition id="${xid('Def', n.id)}"/></intermediateCatchEvent>`); break;
      case 'xor': L.push(`    <exclusiveGateway ${a}>${doc(n)}${io(n)}</exclusiveGateway>`); break;
      case 'and': L.push(`    <parallelGateway ${a}>${doc(n)}${io(n)}</parallelGateway>`); break;
      case 'sub': { const l = calls.includes(n) ? ` calledElement="${xid('Process', n.link)}"` : ''; L.push(`    <callActivity ${a}${l}>${doc(n)}${io(n)}</callActivity>`); break; }
      case 'task': { const tag = (K[n.kind] || K.std).tag; L.push(`    <${tag} ${a}>${doc(n)}${io(n)}</${tag}>`); break; }
      case 'doc': L.push(`    <dataObject id="${xid('DataObject', n.id)}"/>`); L.push(`    <dataObjectReference id="${nid(n)}" name="${xa(n.name)}" dataObjectRef="${xid('DataObject', n.id)}"/>`); break;
      case 'note': L.push(`    <textAnnotation id="${nid(n)}"><text>${esc(n.name)}</text></textAnnotation>`); break;
    }
  });
  p.flows.forEach(f => { const a = App.node(p, f.from), b = App.node(p, f.to); if(!a || !b) return;
    if(f.assoc) L.push(`    <association id="${fid(f)}" sourceRef="${nid(a)}" targetRef="${nid(b)}"/>`);
    else L.push(`    <sequenceFlow id="${fid(f)}"${f.label ? ` name="${xa(f.label)}"` : ''} sourceRef="${nid(a)}" targetRef="${nid(b)}"/>`); });
  L.push(`  </process>`);
  /* tegning */
  const OX = 160, OY = 80; const r = v => Math.round(v);
  L.push(`  <bpmndi:BPMNDiagram id="${xid('Diagram', p.id)}"><bpmndi:BPMNPlane id="${xid('Plane', p.id)}" bpmnElement="${CID}">`);
  L.push(`    <bpmndi:BPMNShape id="${PART}_di" bpmnElement="${PART}" isHorizontal="true"><dc:Bounds x="${OX}" y="${OY}" width="${r(G.W)}" height="${r(G.H)}"/></bpmndi:BPMNShape>`);
  p.lanes.forEach(l => { const g = G.L[l.id]; L.push(`    <bpmndi:BPMNShape id="${xid('Lane', l.id)}_di" bpmnElement="${xid('Lane', l.id)}" isHorizontal="true"><dc:Bounds x="${OX + POOL}" y="${OY + r(g.top)}" width="${r(G.W - POOL)}" height="${r(g.h)}"/></bpmndi:BPMNShape>`); });
  p.nodes.forEach(n => { const q = P[n.id];
    const lab = T[n.type].below && n.name ? `<bpmndi:BPMNLabel><dc:Bounds x="${OX + r(q.x - 50)}" y="${OY + r(q.b + 4)}" width="100" height="28"/></bpmndi:BPMNLabel>` : '';
    L.push(`    <bpmndi:BPMNShape id="${nid(n)}_di" bpmnElement="${nid(n)}"${n.type==='xor' ? ' isMarkerVisible="true"' : ''}><dc:Bounds x="${OX + r(q.l)}" y="${OY + r(q.t)}" width="${q.w}" height="${q.h}"/>${lab}</bpmndi:BPMNShape>`); });
  let bi = 0;
  p.flows.forEach(f => { const a = P[f.from], b = P[f.to]; if(!a || !b) return;
    const isBack = !f.assoc && (b.x - a.x < 44) && !(Math.abs(b.x - a.x) < 44 && Math.abs(b.y - a.y) > 10);
    const pts = App.path(p, f, G, P, isBack ? bi++ : 0);
    L.push(`    <bpmndi:BPMNEdge id="${fid(f)}_di" bpmnElement="${fid(f)}">${pts.map(q => `<di:waypoint x="${OX + r(q[0])}" y="${OY + r(q[1])}"/>`).join('')}</bpmndi:BPMNEdge>`); });
  L.push(`  </bpmndi:BPMNPlane></bpmndi:BPMNDiagram>`);
  L.push(`</definitions>`);
  return L.join('\n');
};

App.fromXML = text => {
  const dom = new DOMParser().parseFromString(text, 'application/xml');
  if(dom.getElementsByTagName('parsererror').length) throw new Error('Filen kunne ikke læses som XML.');
  const all = name => [...dom.getElementsByTagNameNS('*', name)];
  const procs = all('process'); if(!procs.length) throw new Error('Filen indeholder ingen BPMN-proces.');
  const proc = procs.find(x => x.getElementsByTagNameNS('*', 'sequenceFlow').length) || procs[0];
  const kids = [...proc.children]; const ln = e => e.localName;
  const part = all('participant').find(x => x.getAttribute('processRef') === proc.getAttribute('id'));
  const p = App.newProc({name: proc.getAttribute('name') || (part && part.getAttribute('name')) || 'Importeret proces'});
  const d = kids.find(e => ln(e) === 'documentation'); if(d) p.purpose = d.textContent.trim();
  /* former */
  const B = {}; all('BPMNShape').forEach(s => { const b = s.getElementsByTagNameNS('*', 'Bounds')[0]; if(b) B[s.getAttribute('bpmnElement')] = {x:+b.getAttribute('x'), y:+b.getAttribute('y'), w:+b.getAttribute('width'), h:+b.getAttribute('height')}; });
  /* baner */
  const laneEls = [...proc.getElementsByTagNameNS('*', 'lane')];
  const laneMap = {};
  laneEls.forEach(le => { const l = App.newLane(le.getAttribute('name') || 'Rolle'); l._x = le.getAttribute('id'); p.lanes.push(l); [...le.getElementsByTagNameNS('*', 'flowNodeRef')].forEach(r => laneMap[r.textContent.trim()] = l.id); });
  if(!p.lanes.length) p.lanes.push(App.newLane((part && part.getAttribute('name')) || 'Alle'));
  const ids = {};
  const tagType = {startEvent:'start', endEvent:'end', exclusiveGateway:'xor', inclusiveGateway:'xor', eventBasedGateway:'xor', complexGateway:'xor', parallelGateway:'and', callActivity:'sub', subProcess:'sub', dataObjectReference:'doc', textAnnotation:'note', intermediateCatchEvent:'timer', intermediateThrowEvent:'msg', boundaryEvent:'timer'};
  Object.entries(K).forEach(([k, v]) => tagType[v.tag] = 'task');
  kids.forEach(e => {
    const t = tagType[ln(e)]; if(!t) return;
    const has = nm => e.getElementsByTagNameNS('*', nm).length > 0;
    let type = t, kind = 'none';
    if(ln(e) === 'intermediateCatchEvent' || ln(e) === 'intermediateThrowEvent' || ln(e) === 'boundaryEvent') type = has('timerEventDefinition') ? 'timer' : 'msg';
    if(type === 'start') kind = has('messageEventDefinition') ? 'msg' : has('timerEventDefinition') ? 'timer' : 'none';
    if(type === 'end') kind = has('messageEventDefinition') ? 'msg' : 'none';
    if(type === 'task') kind = (Object.entries(K).find(([k, v]) => v.tag === ln(e)) || ['std'])[0];
    const name = type === 'note' ? ((e.getElementsByTagNameNS('*', 'text')[0] || {}).textContent || '') : (e.getAttribute('name') || '');
    const dc = [...e.children].find(c => ln(c) === 'documentation');
    const n = App.newNode(type, {name:name.trim(), kind, desc:dc ? dc.textContent.trim() : '', lane:laneMap[e.getAttribute('id')] || null});
    n._x = e.getAttribute('id'); ids[n._x] = n.id; p.nodes.push(n);
  });
  kids.filter(e => ln(e) === 'sequenceFlow' || ln(e) === 'association').forEach(e => { const a = ids[e.getAttribute('sourceRef')], b = ids[e.getAttribute('targetRef')]; if(a && b) p.flows.push({id:uid(), from:a, to:b, label:e.getAttribute('name') || '', assoc:ln(e) === 'association'}); });
  /* dataassociationer inde i opgaver */
  kids.forEach(e => { const me = ids[e.getAttribute('id')]; if(!me) return; [...e.getElementsByTagNameNS('*', 'sourceRef')].forEach(s => { const o = ids[s.textContent.trim()]; if(o && App.node(p, o).type === 'doc') p.flows.push({id:uid(), from:o, to:me, label:'', assoc:true}); }); [...e.getElementsByTagNameNS('*', 'targetRef')].forEach(s => { if(s.parentNode && ln(s.parentNode) === 'dataOutputAssociation'){ const o = ids[s.textContent.trim()]; if(o) p.flows.push({id:uid(), from:me, to:o, label:'', assoc:true}); } }); });
  /* placering */
  const haveDI = p.nodes.filter(n => B[n._x]).length >= p.nodes.length * 0.8 && p.nodes.length;
  if(haveDI){
    const lb = p.lanes.map(l => ({l, b:B[l._x]})).filter(x => x.b);
    if(lb.length === p.lanes.length) lb.sort((a, b) => a.b.y - b.b.y), p.lanes = lb.map(x => { x.l.h = Math.max(110, x.b.h); return x.l; });
    const minX = Math.min(...p.nodes.filter(n => B[n._x]).map(n => B[n._x].x));
    const top = lb.length === p.lanes.length ? null : Math.min(...p.nodes.filter(n => B[n._x]).map(n => B[n._x].y)) - 60;
    p.nodes.forEach(n => { const b = B[n._x]; if(!b) { n.x = X0 + 60; n.ly = 60; return; }
      const cx = b.x + b.w/2, cy = b.y + b.h/2;
      n.x = Math.round(cx - minX + X0 + 50);
      if(top == null){ const L = lb.find(x => x.l.id === n.lane) || lb.find(x => cy >= x.b.y && cy <= x.b.y + x.b.h) || lb[0]; n.lane = L.l.id; n.ly = Math.max(App.minLy(n), Math.round(cy - L.b.y)); }
      else { n.lane = n.lane || p.lanes[0].id; n.ly = Math.max(App.minLy(n), Math.round(cy - top)); }
    });
  } else { p.nodes.forEach(n => { if(!n.lane) n.lane = p.lanes[0].id; }); App.layout(p); }
  p.nodes.forEach(n => { delete n._x; if(!n.lane) n.lane = p.lanes[0].id; }); p.lanes.forEach(l => delete l._x);
  return p;
};
})();

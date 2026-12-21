/* PRINCE2 Projektstyring: kerne (tilstand, hjælpere, skal, formularer, registre). Alle data gemmes lokalt i browseren. */
(function(){
'use strict';
const App = window.App = {};
const LS = 'p2ruc.v1';

/* ---------------- ikoner ---------------- */
const I = {
  grid:'<rect x="3" y="3" width="7" height="9"/><rect x="14" y="3" width="7" height="5"/><rect x="14" y="12" width="7" height="9"/><rect x="3" y="16" width="7" height="5"/>',
  folder:'<path d="M3 6a1 1 0 0 1 1-1h5l2 2h9a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/>',
  flow:'<circle cx="5" cy="6" r="2"/><circle cx="19" cy="6" r="2"/><circle cx="12" cy="18" r="2"/><path d="M7 6h10M6 8l5 8M18 8l-5 8"/>',
  doc:'<path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
  briefcase:'<rect x="3" y="7" width="18" height="13" rx="1"/><path d="M8 7V5a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M3 13h18"/>',
  users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="1"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  box:'<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
  kanban:'<rect x="3" y="4" width="5" height="16"/><rect x="10" y="4" width="5" height="10"/><rect x="17" y="4" width="4" height="13"/>',
  alert:'<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17h.01"/>',
  issue:'<circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16h.01"/>',
  shield:'<path d="M9 12l2 2 4-4"/><path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/>',
  bulb:'<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
  book:'<path d="M4 4h11a3 3 0 0 1 3 3v14H7a3 3 0 0 1-3-3z"/><path d="M4 18a3 3 0 0 1 3-3h11"/>',
  report:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  landmark:'<path d="M3 21h18M5 21V10M19 21V10M9.5 21V10M14.5 21V10M2 10l10-6 10 6z"/>',
  play:'<circle cx="12" cy="12" r="10"/><path d="M10 8l6 4-6 4z"/>',
  cog:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
  search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  bell:'<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/>',
  plus:'<path d="M12 5v14M5 12h14"/>', x:'<path d="M6 6l12 12M18 6 6 18"/>', menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
  chev:'<path d="m9 6 6 6-6 6"/>', chevd:'<path d="m6 9 6 6 6-6"/>', arrowr:'<path d="M5 12h14M13 6l6 6-6 6"/>', arrowl:'<path d="M19 12H5M11 6l-6 6 6 6"/>',
  download:'<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>', upload:'<path d="M12 21V9M7 14l5-5 5 5M5 3h14"/>',
  print:'<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8"/><path d="M6 14h12v7H6z"/>',
  trash:'<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>', edit:'<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  coins:'<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6"/>',
  scope:'<rect x="3" y="3" width="18" height="18"/><path d="M3 9h18M9 21V9"/>',
  star:'<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/>',
  leaf:'<path d="M5 19c0-9 6-14 15-15-1 9-6 15-15 15z"/><path d="M5 19 13 11"/>',
  trend:'<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
  flag:'<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>', info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  check:'<path d="M5 12l5 5 9-10"/>', refresh:'<path d="M20 11a8 8 0 0 0-14.5-4.5L4 8M4 4v4h4M4 13a8 8 0 0 0 14.5 4.5L20 16M20 20v-4h-4"/>',
  video:'<rect x="3" y="6" width="13" height="12" rx="1"/><path d="m16 10 5-3v10l-5-3z"/>', lock:'<rect x="5" y="11" width="14" height="10" rx="1"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  copy:'<rect x="8" y="8" width="13" height="13" rx="1"/><path d="M16 8V4a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h4"/>',
  pause:'<circle cx="12" cy="12" r="9"/><path d="M10 9v6M14 9v6"/>', stop:'<rect x="6" y="6" width="12" height="12"/>'
};
const ic = App.ic = (n, cls) => `<svg class="ic${cls?' '+cls:''}" viewBox="0 0 24 24" aria-hidden="true">${I[n]||''}</svg>`;

/* ---------------- hjælpere ---------------- */
const $ = App.$ = (s, r) => (r||document).querySelector(s);
const $$ = App.$$ = (s, r) => [...(r||document).querySelectorAll(s)];
const esc = App.esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nl = App.nl = v => esc(v).replace(/\n/g, '<br>');
const uid = App.uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3);
const pad = n => String(n).padStart(2, '0');
const iso = App.iso = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const today = App.today = () => iso(new Date());
const pd = App.pd = s => { if(!s) return null; const [y,m,d] = String(s).split('-').map(Number); return new Date(y, (m||1)-1, d||1); };
const addDays = App.addDays = (s, n) => { const d = pd(s) || new Date(); d.setDate(d.getDate()+n); return iso(d); };
const days = App.days = (a, b) => Math.round((pd(b) - pd(a)) / 864e5);
const MON = ['jan.','feb.','mar.','apr.','maj','jun.','jul.','aug.','sep.','okt.','nov.','dec.'];
const fd = App.fd = s => { const d = pd(s); return d ? `${d.getDate()}. ${MON[d.getMonth()]} ${d.getFullYear()}` : '·'; };
const fds = App.fds = s => { const d = pd(s); return d ? `${d.getDate()}. ${MON[d.getMonth()]}` : '·'; };
const kr = App.kr = n => (n==null || n==='' || isNaN(n)) ? '·' : Math.round(Number(n)).toLocaleString('da-DK') + ' kr.';
const tkr = App.tkr = n => (n==null || n==='' || isNaN(n)) ? '·' : (Math.round(Number(n)/1000)).toLocaleString('da-DK') + ' t.kr.';
const num = v => { const n = parseFloat(String(v).replace(',', '.')); return isNaN(n) ? 0 : n; };
App.num = num;
const timeAgo = App.timeAgo = ts => { const m = Math.round((Date.now()-ts)/6e4); if(m<1) return 'lige nu'; if(m<60) return m+' min'; const h=Math.round(m/60); if(h<24) return h+' t'; const d=Math.round(h/24); return d+' d'; };

/* ---------------- PRINCE2-begreber ---------------- */
App.ROLES = {
  executive:{l:'Executive', d:'Projektejer. Ejer business casen og har det endelige ansvar for projektet.', board:true},
  senioruser:{l:'Senior user', d:'Repræsenterer brugerne. Specificerer behov og sikrer, at gevinsterne kan realiseres.', board:true, multi:true},
  seniorsupplier:{l:'Senior supplier', d:'Repræsenterer leverandørerne. Står inde for, at løsningen kan leveres i den aftalte kvalitet.', board:true, multi:true},
  assurance:{l:'Projektkvalitetssikring', d:'Uafhængig kontrol på vegne af styregruppen (business, bruger og leverandør).', multi:true},
  changeauth:{l:'Change authority', d:'Har mandat til at godkende ændringer inden for et ændringsbudget.'},
  pm:{l:'Projektleder', d:'Leder projektet fra dag til dag inden for de tolerancer, styregruppen har sat.'},
  tm:{l:'Teamleder', d:'Leverer produkterne i de arbejdspakker, projektlederen autoriserer.', multi:true},
  support:{l:'Projektsupport', d:'Administration, registre, konfigurationsstyring og værktøjer.', multi:true}
};
App.VIEWAS = [['pm','Projektleder'],['executive','Executive (styregruppe)'],['senioruser','Senior user'],['seniorsupplier','Senior supplier'],['tm','Teamleder'],['support','Projektsupport']];
App.PHASES = {
  su:{code:'SU', l:'Opstart', proc:'SU'}, ip:{code:'IP', l:'Initiering', proc:'IP'}, cs:{code:'CS', l:'Styring af fase', proc:'CS'},
  sb:{code:'SB', l:'Faseovergang', proc:'SB'}, cp:{code:'CP', l:'Afslutning', proc:'CP'}, closed:{code:'✓', l:'Lukket', proc:null}
};
App.TOLS = [
  {k:'time', l:'Tid', i:'clock'}, {k:'cost', l:'Omkostning', i:'coins'}, {k:'scope', l:'Omfang', i:'scope'},
  {k:'quality', l:'Kvalitet', i:'star'}, {k:'risk', l:'Risiko', i:'alert'}, {k:'benefits', l:'Gevinster', i:'trend'}, {k:'sust', l:'Bæredygtighed', i:'leaf'}
];
App.PRINCIPLES = [
  ['Løbende forretningsmæssig begrundelse','Projektet skal hele tiden kunne svare på, hvorfor det stadig er værd at gennemføre.'],
  ['Lær af erfaringer','Erfaringer søges, registreres og bruges i hele projektets levetid.'],
  ['Definerede roller, ansvar og relationer','Business, brugere og leverandører er repræsenteret, og alle ved, hvem der beslutter hvad.'],
  ['Styring i faser','Projektet planlægges, overvåges og styres fase for fase.'],
  ['Ledelse ved undtagelse','Tolerancer for tid, omkostning, omfang, kvalitet, risiko, gevinster og bæredygtighed giver hvert niveau mandat.'],
  ['Fokus på produkter','Planlægning tager udgangspunkt i, hvad der skal leveres, og hvilken kvalitet det skal have.'],
  ['Tilpasning til projektet','Metoden skaleres efter projektets størrelse, kompleksitet, risiko og organisation.']
];

/* ---------------- tilstand ---------------- */
let S;
App.blank = () => ({projects:[], cur:null, role:'pm', user:'Kasper Bergstrøm', saved:null});
function load(){
  try { const raw = localStorage.getItem(LS); S = raw ? JSON.parse(raw) : App.blank(); }
  catch(e){ S = App.blank(); }
  if(!S || !Array.isArray(S.projects)) S = App.blank();
  S.projects.forEach(normalize);
}
const normalize = App.normalize = p => {
  const d = {
    people:[], stages:[], products:[], wps:[], risks:[], issues:[], quality:[], lessons:[], dailylog:[], benefits:[], reports:[], decisions:[], activity:[],
    checks:{}, seq:{}, approaches:{}, bc:{options:[], appraisal:[], rate:4}, tol:{timeDays:14, costPct:10, riskMax:15, scope:'', quality:'', benefits:'', sust:'', scopeRag:'g', sustRag:'g'},
    phase:'su', changeBudget:0, tailoring:''
  };
  for(const k in d) if(p[k] == null) p[k] = d[k];
  for(const k in d.tol) if(p.tol[k] == null) p.tol[k] = d.tol[k];
  if(!p.bc.options) p.bc.options = []; if(!p.bc.appraisal) p.bc.appraisal = [];
  return p;
};
App.state = () => S;
App.P = () => S.projects.find(p => p.id === S.cur) || null;
let saveT;
App.save = (quiet) => {
  S.saved = Date.now();
  try { localStorage.setItem(LS, JSON.stringify(S)); } catch(e){ App.toast('Kunne ikke gemme: browserens lager er fuldt', 'alert'); }
  App.renderStatus();
};
App.log = (text, p) => { p = p || App.P(); if(!p) return; p.activity.unshift({ts:Date.now(), text, by:App.roleLabel()}); if(p.activity.length > 300) p.activity.length = 300; };
App.nextRef = (p, prefix) => { p.seq[prefix] = (p.seq[prefix]||0) + 1; return prefix + '-' + String(p.seq[prefix]).padStart(3, '0'); };
App.roleLabel = () => (App.VIEWAS.find(r => r[0] === S.role)||[])[1] || 'Projektleder';
App.isBoard = () => ['executive'].includes(S.role);
App.people = p => (p||App.P()).people.filter(x => x.name).map(x => x.name);
App.personByRole = (p, r) => p.people.find(x => x.role === r && x.name);
App.stage = (p, id) => p.stages.find(s => s.id === id);
App.activeStage = p => p.stages.find(s => s.status === 'Aktiv') || null;
App.stageIndex = (p, s) => p.stages.indexOf(s);

/* ---------------- tolerancer og sundhed ---------------- */
App.riskScore = r => num(r.prob) * num(r.impact);
App.stageHealth = (p, s) => {
  const res = {};
  if(!s){ return {time:{rag:'n', v:'·', d:'Ingen aktiv fase'}, cost:{rag:'n', v:'·', d:'Ingen aktiv fase'}}; }
  const tolD = s.tolDays !== '' && s.tolDays != null ? num(s.tolDays) : Math.round(num(p.tol.timeDays)/2);
  const tolP = s.tolPct !== '' && s.tolPct != null ? num(s.tolPct) : num(p.tol.costPct);
  let fe = s.forecastEnd || s.end; let dev = s.end && fe ? days(s.end, fe) : 0;
  if(s.status === 'Aktiv' && s.end && today() > s.end && fe <= s.end) dev = days(s.end, today());
  res.time = {dev, tol:tolD, rag: dev <= 0 ? 'g' : dev <= tolD ? 'a' : 'r', v: dev <= 0 ? (dev === 0 ? 'Til tiden' : Math.abs(dev)+' d foran') : '+'+dev+' d', d:`Tolerance ±${tolD} dage · slut ${fds(s.end)}`};
  const b = num(s.budget), f = s.forecast !== '' && s.forecast != null ? num(s.forecast) : b;
  const pct = b ? (f - b) / b * 100 : 0;
  res.cost = {pct, tol:tolP, rag: pct <= 0.5 ? 'g' : pct <= tolP ? 'a' : 'r', v: (pct>0?'+':'') + pct.toFixed(1).replace('.', ',') + ' %', d:`Prognose ${tkr(f)} af ${tkr(b)} · tol. ${tolP} %`};
  return res;
};
App.health = p => {
  const s = App.activeStage(p), sh = App.stageHealth(p, s), h = {time:sh.time, cost:sh.cost};
  const rfc = p.issues.filter(i => i.type === 'Ændringsønske' && i.status === 'Godkendt').length;
  h.scope = {rag:p.tol.scopeRag||'g', v:rfc + ' ændr.', d:p.tol.scope || 'Godkendte ændringsønsker'};
  const failed = p.quality.filter(q => q.result === 'Ikke bestået').length, passed = p.quality.filter(q => /^Bestået/.test(q.result||'')).length;
  h.quality = {rag: failed === 0 ? 'g' : failed <= 2 ? 'a' : 'r', v: passed + '/' + (passed+failed||0) + ' best.', d: failed ? failed + ' kontrol(ler) ikke bestået' : (p.tol.quality || 'Alle kontroller bestået')};
  const act = p.risks.filter(r => r.status !== 'Lukket' && r.type !== 'Mulighed'), mx = Math.max(0, ...act.map(App.riskScore)), rm = num(p.tol.riskMax)||15;
  h.risk = {rag: mx > rm ? 'r' : mx >= rm - 3 ? 'a' : 'g', v:'Maks ' + mx, d:`Risikoappetit: score ≤ ${rm} · ${act.length} aktive trusler`};
  const via = p.bc.viability || 'Levedygtig';
  h.benefits = {rag: via === 'Levedygtig' ? 'g' : via === 'Tvivlsom' ? 'a' : 'r', v:via, d: p.bc.lastReviewed ? 'Business case gennemgået ' + fds(p.bc.lastReviewed) : 'Business case ikke gennemgået'};
  h.sust = {rag:p.tol.sustRag||'g', v:{g:'Inden for', a:'Tæt på', r:'Uden for'}[p.tol.sustRag||'g'], d:p.tol.sust || 'Bæredygtighedsmål'};
  return h;
};
App.exceptions = p => { const h = App.health(p); return App.TOLS.filter(t => h[t.k] && h[t.k].rag === 'r'); };

/* ---------------- notifikationer ---------------- */
App.notifications = p => {
  if(!p) return [];
  const n = [], t = today();
  App.exceptions(p).forEach(x => n.push({rag:'r', t:`Tolerance overskredet: ${x.l}`, s:'Udarbejd en undtagelsesrapport til styregruppen', go:'#/fremdrift'}));
  p.risks.filter(r => r.status !== 'Lukket' && r.type !== 'Mulighed' && App.riskScore(r) > (num(p.tol.riskMax)||15)).forEach(r => n.push({rag:'r', t:`${r.ref} ${r.title}`, s:`Over risikoappetit (score ${App.riskScore(r)}) · ${r.proximity||''}`, go:'#/risici/'+r.id}));
  p.issues.filter(i => i.status === 'Afventer beslutning').forEach(i => n.push({rag:'a', t:`${i.ref} afventer beslutning`, s:i.title, go:'#/issues/'+i.id}));
  p.wps.filter(w => w.end && w.end < t && !['Leveret','Accepteret'].includes(w.status)).forEach(w => n.push({rag:'a', t:`${w.ref} er forsinket`, s:w.title + ' · slut ' + fds(w.end), go:'#/arbejdspakker/'+w.id}));
  p.quality.filter(q => q.planned && q.planned < t && (!q.result || q.result === 'Planlagt')).forEach(q => n.push({rag:'a', t:`Kvalitetskontrol ${q.ref} overskredet`, s:'Planlagt ' + fds(q.planned), go:'#/kvalitet/'+q.id}));
  p.dailylog.filter(d => d.status !== 'Lukket' && d.target && d.target < t).forEach(d => n.push({rag:'a', t:`Dagbog ${d.ref}: frist overskredet`, s:(d.entry||'').slice(0,70), go:'#/dagbog/'+d.id}));
  const pend = App.pendingDecision(p); if(pend) n.push({rag:'g', t:'Styregruppen: ' + pend.l, s:pend.s, go:'#/styregruppe'});
  return n;
};

/* ---------------- styregruppens næste beslutning ---------------- */
App.pendingDecision = p => {
  const s = App.activeStage(p), i = s ? p.stages.indexOf(s) : -1;
  if(p.requested){
    const r = p.requested;
    return {k:r.k, l:r.l, s:r.s || 'Anmodet af projektleder ' + fds(r.date)};
  }
  return null;
};

/* ---------------- DOM-skal ---------------- */
const NAV = [
  ['Overblik', [['overblik','Kontrolpanel','grid'],['proces','Procesmodel','flow'],['styregruppe','Styregruppe','landmark']]],
  ['Grundlag', [['pid','Projektgrundlag (PID)','doc'],['business','Business case','briefcase'],['organisation','Organisation','users']]],
  ['Planer og leverancer', [['planer','Faser og tidsplan','calendar'],['produkter','Produkter','box'],['arbejdspakker','Arbejdspakker','kanban']]],
  ['Registre', [['risici','Risici','alert'],['issues','Issues og ændringer','issue'],['kvalitet','Kvalitet','shield'],['erfaringer','Erfaringer','bulb'],['dagbog','Dagbog','book']]],
  ['Fremdrift', [['fremdrift','Tolerancer og rapporter','report']]],
  ['System', [['projekter','Alle projekter','folder'],['hjaelp','Hjælp og videoer','play'],['indstillinger','Indstillinger','cog']]]
];
App.NAV = NAV;
function navCounts(p){
  if(!p) return {};
  const open = a => a.filter(x => !['Lukket','Afvist','Godkendt'].includes(x.status)).length;
  return {
    risici:[p.risks.filter(r => r.status !== 'Lukket').length, p.risks.some(r => r.status !== 'Lukket' && r.type !== 'Mulighed' && App.riskScore(r) > (num(p.tol.riskMax)||15))],
    issues:[open(p.issues), p.issues.some(i => i.status === 'Afventer beslutning')],
    kvalitet:[p.quality.filter(q => !q.result || q.result === 'Planlagt').length],
    dagbog:[p.dailylog.filter(d => d.status !== 'Lukket').length],
    arbejdspakker:[p.wps.filter(w => w.status !== 'Accepteret').length],
    fremdrift:[App.exceptions(p).length || '', App.exceptions(p).length > 0],
    styregruppe:[App.pendingDecision(p) ? 1 : '', !!App.pendingDecision(p)]
  };
}
App.renderShell = () => {
  const p = App.P(), cur = App.route().v, cnt = navCounts(p);
  $('#side').innerHTML = NAV.map(([h, items]) => `<h6>${h}</h6><div class="nav">${items.map(([k,l,i]) => {
    const c = cnt[k]; const badge = c && c[0] !== '' && c[0] !== 0 ? `<span class="cnt${c[1]?' hot':''}">${c[0]}</span>` : '';
    return `<a href="#/${k}" class="${cur===k?'on':''}">${ic(i)}<span>${l}</span>${badge}</a>`; }).join('')}</div>`).join('') +
    `<label class="side-role">Rolle<select class="in" id="role2">${App.VIEWAS.map(([k,l]) => `<option value="${k}"${S.role===k?' selected':''}>${l}</option>`).join('')}</select></label><div class="side-foot">Prototype af Kasper Bergstrøm.<br>Data gemmes kun i din browser.<br><a class="backlink" href="/">Til projectmanagement.dk</a></div>`;
  $('#role2').onchange = e => { S.role = e.target.value; App.save(); App.toast('Du ser nu systemet som ' + App.roleLabel(), 'users'); App.render(); };
  $('#projsel').innerHTML = p ? `${ic('folder')}<span>${esc(p.name)}</span><small>${esc(p.code||'')}</small>${ic('chevd')}` : `${ic('folder')}<span>Intet projekt valgt</span>${ic('chevd')}`;
  $('#searchbtn').innerHTML = `${ic('search')}<em style="font-style:normal">Søg i projektet</em><kbd>Ctrl K</kbd>`;
  const nn = App.notifications(p).length;
  $('#bell').innerHTML = ic('bell') + (nn ? `<span class="dot">${nn}</span>` : '');
  $('#burger').innerHTML = ic('menu');
  $('#expbtn').innerHTML = ic('download');
  const rs = $('#role'); rs.innerHTML = App.VIEWAS.map(([k,l]) => `<option value="${k}"${S.role===k?' selected':''}>${l}</option>`).join('');
  $('#me').textContent = (S.user||'KB').split(' ').map(x => x[0]).join('').slice(0,2).toUpperCase();
  App.renderStatus();
};
App.renderStatus = () => {
  const p = App.P(), s = p && App.activeStage(p), ph = p && App.PHASES[p.phase];
  const t = S.saved ? new Date(S.saved) : null;
  $('#statusbar').innerHTML = `<span><span class="led"></span>Gemt lokalt${t ? ' kl. ' + pad(t.getHours()) + ':' + pad(t.getMinutes()) : ''}</span>` +
    (p ? `<span>Projekt <b>${esc(p.code||p.name)}</b></span><span class="hide-m">Proces <b>${ph ? ph.code + ' ' + ph.l : ''}</b></span><span class="hide-m">Fase <b>${s ? (p.stages.indexOf(s)+1) + '/' + p.stages.length + ' ' + esc(s.name) : 'ingen aktiv'}</b></span>` : '<span>Intet projekt</span>') +
    `<span class="hide-m">Rolle <b>${esc(App.roleLabel())}</b></span><span class="sp hide-m">PRINCE2® 7 · v0.9 prototype</span>`;
};

/* ---------------- router ---------------- */
App.route = () => { const h = (location.hash || '#/overblik').slice(2).split('/'); return {v:h[0] || 'overblik', id:h[1] || null, x:h[2] || null}; };
App.go = h => { if(location.hash === h) App.render(); else location.hash = h; };
App.render = () => {
  const r = App.route(), p = App.P();
  document.body.classList.remove('nav-open');
  App.closePops();
  App.renderShell();
  const free = ['projekter','hjaelp','indstillinger','velkommen'];
  let v = App.views[r.v] ? r.v : 'overblik';
  if(!p && !free.includes(v)) v = 'velkommen';
  const page = $('#page');
  try { page.innerHTML = ''; App.views[v](page, r, p); }
  catch(e){ console.error(e); page.innerHTML = `<div class="banner">${ic('alert')}<div><b>Der opstod en fejl i visningen.</b><br><span class="small mono">${esc(e.message)}</span></div></div>`; }
  if(App._lastView !== v) $('#main').scrollTop = 0;
  App._lastView = v;
  document.title = (App.titles[v] || 'Projektstyring') + (p ? ' · ' + p.name : '') + ' · PRINCE2';
};
App.titles = {};
App.views = {};

/* ---------------- sidehoved ---------------- */
App.header = (o) => {
  const p = App.P();
  return `<div class="ph"><div><div class="crumb">${p ? esc(p.name) + ' ' + ic('chev') : ''}${o.proc ? `<span class="pchip">${o.proc}</span>` : ''}</div>
    <h1>${o.title}${o.sub ? `<button class="why" title="Hvad er det?" aria-label="Forklaring" onclick="this.closest('.ph').classList.toggle('show-sub')">${ic('info')}</button>` : ''}</h1>${o.sub ? `<div class="sub">${o.sub}</div>` : ''}</div>
    <div class="acts">${o.acts || ''}</div></div>`;
};
App.guide = html => `<div class="pguide">${ic('info','')} ${html}</div>`;

/* ---------------- toast og modal ---------------- */
App.toast = (msg, icon) => {
  $$('.toast').forEach(t => t.remove());
  const t = document.createElement('div'); t.className = 'toast'; t.innerHTML = ic(icon||'check') + esc(msg);
  document.body.appendChild(t); setTimeout(() => t.remove(), 2600);
};
App.modal = o => {
  App.closeModal();
  const w = document.createElement('div'); w.className = 'scrim'; w.id = 'scrim';
  w.innerHTML = `<div class="modal${o.wide?' wide':''}" role="dialog" aria-modal="true"><div class="m-h">${o.icon?ic(o.icon):''}<h3>${o.title}</h3><button class="btn ghost sm x" data-close aria-label="Luk">${ic('x')}</button></div>
    <div class="m-b">${o.body}</div>${o.foot !== false ? `<div class="m-f">${o.foot || '<span class="sp"></span><button class="btn" data-close>Luk</button>'}</div>` : ''}</div>`;
  w.addEventListener('mousedown', e => { if(e.target === w) App.closeModal(); });
  w.addEventListener('click', e => { if(e.target.closest('[data-close]')) App.closeModal(); });
  document.body.appendChild(w);
  const f = w.querySelector('input:not([type=checkbox]),textarea,select'); if(f && !o.nofocus) setTimeout(() => f.focus(), 30);
  if(o.mount) o.mount(w);
  return w;
};
App.closeModal = () => { const m = $('#scrim'); if(m){ m.remove(); const r = App.route(); if(r.id && ['risici','issues','kvalitet','erfaringer','dagbog','produkter','arbejdspakker','organisation','planer','business'].includes(r.v)) history.replaceState(null, '', '#/' + r.v); } };
App.confirm = (title, text, ok, label) => {
  App.modal({title, icon:'alert', body:`<p style="margin:0">${text}</p>`, foot:`<span class="sp"></span><button class="btn" data-close>Fortryd</button><button class="btn pri" id="okbtn">${label||'OK'}</button>`,
    mount: w => $('#okbtn', w).onclick = () => { App.closeModal(); ok(); }});
};

/* ---------------- formularer ---------------- */
const opts = (f, p) => (typeof f.opts === 'function' ? f.opts(p) : f.opts || []).map(o => Array.isArray(o) ? o : [o, o]);
App.field = (f, val, p) => {
  const id = 'f_' + f.k, req = f.req ? ' req' : '', v = val ?? f.def ?? '';
  const lab = `<span class="${req}">${f.l}</span>${f.hint ? `<span class="hint">${f.hint}</span>` : ''}`;
  const cls = f.half ? '' : (f.t === 'textarea' || f.full) ? ' full' : '';
  let inp;
  switch(f.t){
    case 'textarea': inp = `<textarea class="in" id="${id}" name="${f.k}" rows="${f.rows||3}" placeholder="${esc(f.ph||'')}">${esc(v)}</textarea>`; break;
    case 'select': inp = `<select class="in" id="${id}" name="${f.k}">${f.blank ? '<option value="">Vælg…</option>' : ''}${opts(f, p).map(([a,b]) => `<option value="${esc(a)}"${String(a)===String(v)?' selected':''}>${esc(b)}</option>`).join('')}</select>`; break;
    case 'person': inp = `<input class="in" id="${id}" name="${f.k}" list="dl_people" value="${esc(v)}" placeholder="Navn" autocomplete="off">`; break;
    case 'number': inp = `<input class="in" id="${id}" name="${f.k}" type="number" step="${f.step||'any'}" value="${esc(v)}" placeholder="${esc(f.ph||'')}">`; break;
    case 'date': inp = `<input class="in" id="${id}" name="${f.k}" type="date" value="${esc(v)}">`; break;
    case 'range': inp = `<div style="display:flex;gap:10px;align-items:center"><input id="${id}" name="${f.k}" type="range" min="0" max="100" step="5" value="${esc(v||0)}" style="flex:1;accent-color:var(--green)" oninput="this.nextElementSibling.textContent=this.value+' %'"><b class="mono" style="min-width:48px">${esc(v||0)} %</b></div>`; break;
    case 'multi': { const sel = Array.isArray(v) ? v : []; const o = opts(f, p);
      inp = o.length ? `<div style="display:grid;gap:4px;max-height:160px;overflow:auto;border:1px solid #CDD4DF;padding:8px 10px;font-weight:400">${o.map(([a,b]) => `<label style="display:flex;gap:8px;align-items:center;color:var(--ink)"><input type="checkbox" name="${f.k}" value="${esc(a)}"${sel.includes(a)?' checked':''} style="accent-color:var(--green)">${esc(b)}</label>`).join('')}</div>` : `<div class="small muted" style="font-weight:400">${f.none||'Ingen at vælge imellem endnu.'}</div>`; break; }
    default: inp = `<input class="in" id="${id}" name="${f.k}" value="${esc(v)}" placeholder="${esc(f.ph||'')}" autocomplete="off">`;
  }
  return `<label class="f${cls}">${lab}${inp}</label>`;
};
App.formHtml = (fields, item, p) => `<div class="grid2">${fields.filter(f => !f.show || f.show(item, p)).map(f => f.sep ? `<div class="full" style="font:600 12px var(--f-b);letter-spacing:.08em;text-transform:uppercase;color:var(--green-d);border-top:1px solid var(--line);padding-top:12px;margin-top:4px">${f.sep}</div>` : App.field(f, item[f.k], p)).join('')}</div>
  <datalist id="dl_people">${App.people(p).map(n => `<option value="${esc(n)}">`).join('')}</datalist>`;
App.readForm = (root, fields) => {
  const o = {};
  fields.filter(f => !f.sep).forEach(f => {
    if(f.t === 'multi'){ o[f.k] = $$(`input[name="${f.k}"]:checked`, root).map(x => x.value); return; }
    const el = $(`[name="${f.k}"]`, root); if(!el) return;
    o[f.k] = f.t === 'number' ? (el.value === '' ? '' : num(el.value)) : el.value.trim();
  });
  return o;
};
App.validate = (root, fields, o) => {
  const miss = fields.filter(f => f.req && !String(o[f.k] ?? '').trim());
  if(miss.length){ const el = $(`[name="${miss[0].k}"]`, root); if(el){ el.focus(); el.style.outline = '2px solid var(--r)'; } App.toast('Udfyld: ' + miss.map(f => f.l).join(', '), 'alert'); return false; }
  return true;
};

/* ---------------- registre ---------------- */
App.REG = {};
App.openItem = (key, item, opt) => {
  const R = App.REG[key], p = App.P(); opt = opt || {};
  const isNew = !item; item = item || Object.assign({}, typeof R.defaults === 'function' ? R.defaults(p) : (R.defaults||{}), opt.preset||{});
  App.modal({
    title: (isNew ? 'Ny ' + R.sing : esc((item.ref ? item.ref + ' · ' : '') + (item[R.titleKey||'title']||R.sing))), icon:R.icon, wide:R.wide,
    body: (R.guide ? App.guide(R.guide) : '') + (R.extra && !isNew ? R.extra(item, p) : '') + `<form id="regform" onsubmit="return false">${App.formHtml(R.fields, item, p)}</form>`,
    foot: `${!isNew ? `<button class="btn danger" id="delbtn">${ic('trash')}Slet</button>` : ''}<span class="sp"></span><button class="btn" data-close>Annullér</button><button class="btn pri" id="savebtn">${ic('check')}${isNew?'Opret':'Gem'}</button>`,
    mount: w => {
      $('#savebtn', w).onclick = () => {
        const o = App.readForm(w, R.fields); if(!App.validate(w, R.fields, o)) return;
        const list = p[R.list];
        if(isNew){ item = Object.assign(item, o, {id:uid(), created:today()}); if(R.prefix) item.ref = App.nextRef(p, R.prefix); list.push(item); App.log(`Oprettede ${R.sing} ${item.ref||''} ${item[R.titleKey||'title']||''}`.trim()); }
        else { const before = Object.assign({}, item); Object.assign(item, o); if(R.onChange) R.onChange(item, before, p); App.log(`Opdaterede ${R.sing} ${item.ref||''} ${item[R.titleKey||'title']||''}`.trim()); }
        if(R.afterSave) R.afterSave(item, p, isNew);
        App.save(); App.closeModal(); App.toast(isNew ? `${R.Sing||R.sing} oprettet` : 'Ændringer gemt');
        if(opt.back) App.go(opt.back); else App.render();
      };
      const d = $('#delbtn', w); if(d) d.onclick = () => App.confirm('Slet ' + R.sing + '?', `${esc(item.ref||'')} ${esc(item[R.titleKey||'title']||'')} slettes permanent fra registret.`, () => {
        p[R.list] = p[R.list].filter(x => x !== item); App.log(`Slettede ${R.sing} ${item.ref||''}`); App.save(); App.toast('Slettet', 'trash'); App.render(); }, 'Slet');
      if(R.mount) R.mount(w, item, p);
    }
  });
};
App.register = (key, items, o) => {
  const R = App.REG[key], p = App.P(); o = o || {};
  const st = App._rs = App._rs || {}; const s = st[key] = st[key] || {q:'', f:'', sort:R.sort||null, dir:1};
  const filters = R.filter ? opts({opts:R.filter.opts}, p) : [];
  let rows = items.filter(x => {
    if(s.q){ const hay = R.cols.map(c => typeof c.v === 'function' ? c.v(x, p) : x[c.k]).concat(x.ref, x.desc, x.cause, x.what).join(' ').toLowerCase(); if(!hay.includes(s.q.toLowerCase())) return false; }
    if(s.f && R.filter && String(R.filter.get ? R.filter.get(x) : x[R.filter.k]) !== s.f) return false;
    if(o.where && !o.where(x)) return false;
    return true;
  });
  if(s.sort){ const c = R.cols.find(c => c.k === s.sort); if(c){ const val = x => c.sv ? c.sv(x, p) : (typeof c.v === 'function' ? c.v(x, p) : x[c.k]); rows.sort((a,b) => { const A = val(a), B = val(b); return (A > B ? 1 : A < B ? -1 : 0) * s.dir; }); } }
  const id = 'reg_' + key;
  const html = `<div class="toolbar noprint" id="${id}_tb">
      <input class="in grow" placeholder="Søg i ${R.plural||'registret'}…" value="${esc(s.q)}" data-q>
      ${R.filter ? `<select class="in" data-f><option value="">${R.filter.l}: alle</option>${filters.map(([a,b]) => `<option value="${esc(a)}"${s.f===String(a)?' selected':''}>${esc(b)}</option>`).join('')}</select>` : ''}
      ${o.chips || ''}
      <span style="flex:1"></span>
      <button class="btn sm" data-csv>${ic('download')}CSV</button>
      ${R.noAdd ? '' : `<button class="btn pri" data-new>${ic('plus')}Ny ${R.sing}</button>`}
    </div>
    <div class="tbl-wrap">${rows.length ? `<table class="tbl"><thead><tr>${R.cols.map(c => `<th data-s="${c.k}" class="${c.num?'num':''}">${c.l}${s.sort===c.k ? (s.dir>0?' ▲':' ▼') : ''}</th>`).join('')}</tr></thead>
      <tbody>${rows.map(x => `<tr data-id="${x.id}" class="${R.dim && R.dim(x) ? 'dim' : ''}">${R.cols.map(c => `<td class="${c.cls||''}${c.num?' num':''}">${c.h ? c.h(x, p) : esc(typeof c.v === 'function' ? c.v(x, p) : x[c.k])}</td>`).join('')}</tr>`).join('')}</tbody></table>
      <div class="tbl-foot"><span>${rows.length} af ${items.length} ${R.plural||'poster'}</span>${R.foot ? R.foot(items, p) : ''}</div>`
      : `<div class="empty">${items.length ? 'Ingen poster matcher søgningen.' : (R.empty || 'Registret er tomt.')}${R.noAdd||items.length ? '' : `<div style="margin-top:12px"><button class="btn pri" data-new>${ic('plus')}Opret den første</button></div>`}</div>`}</div>`;
  const wrap = document.createElement('div'); wrap.innerHTML = html;
  const q = $('[data-q]', wrap); if(q){ let t; q.oninput = () => { clearTimeout(t); t = setTimeout(() => { s.q = q.value; App.render(); setTimeout(() => { const n = $(`#${id}_tb [data-q]`); if(n){ n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 0); }, 220); }; }
  const f = $('[data-f]', wrap); if(f) f.onchange = () => { s.f = f.value; App.render(); };
  $$('[data-new]', wrap).forEach(b => b.onclick = () => App.openItem(key, null, {preset:o.preset}));
  $('[data-csv]', wrap).onclick = () => App.csv(key, rows);
  $$('th[data-s]', wrap).forEach(th => th.onclick = () => { const k = th.dataset.s; if(s.sort === k) s.dir *= -1; else { s.sort = k; s.dir = 1; } App.render(); });
  $$('tbody tr', wrap).forEach(tr => tr.onclick = () => App.openItem(key, items.find(x => x.id === tr.dataset.id)));
  return wrap;
};
App.csv = (key, rows) => {
  const R = App.REG[key], p = App.P();
  const fields = R.fields.filter(f => !f.sep);
  const head = ['Ref'].concat(fields.map(f => f.l));
  const val = (f, x) => { let v = x[f.k]; if(Array.isArray(v)) v = v.join('; '); if(f.t === 'select' && typeof f.opts === 'function'){ const o = opts(f, p).find(o => String(o[0]) === String(v)); if(o) v = o[1]; } return v ?? ''; };
  const lines = [head].concat(rows.map(x => [x.ref||''].concat(fields.map(f => val(f, x)))));
  const csv = '\ufeff' + lines.map(l => l.map(c => `"${String(c).replace(/"/g,'""')}"`).join(';')).join('\r\n');
  App.download(`${(p.code||'projekt')}-${R.plural||key}.csv`, csv, 'text/csv');
};
App.download = (name, text, type) => {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], {type:type||'application/octet-stream'})); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
};

/* ---------------- søgning ---------------- */
App.openSearch = () => {
  const p = App.P(); App.closePops();
  const box = document.createElement('div'); box.className = 'pop srch'; box.id = 'srch';
  box.innerHTML = `<input placeholder="${p ? 'Søg efter risici, issues, produkter, arbejdspakker, personer…' : 'Opret eller vælg et projekt først'}" aria-label="Søg"><div class="res"></div>`;
  const scrim = document.createElement('div'); scrim.className = 'scrim'; scrim.id = 'scrim2'; scrim.style.background = 'rgba(20,20,20,.35)'; scrim.style.display = 'block';
  scrim.onclick = App.closePops; document.body.append(scrim, box);
  const inp = $('input', box), res = $('.res', box); let k = 0, hits = [];
  const KIND = [['risks','Risiko','risici'],['issues','Issue','issues'],['products','Produkt','produkter'],['wps','Arbejdspakke','arbejdspakker'],['quality','Kvalitet','kvalitet'],['lessons','Erfaring','erfaringer'],['dailylog','Dagbog','dagbog'],['benefits','Gevinst','business'],['people','Person','organisation'],['stages','Fase','planer']];
  const run = () => {
    const q = inp.value.trim().toLowerCase(); hits = [];
    if(p){
      if(!q){ hits = App.NAV.flatMap(n => n[1]).map(([v,l,i]) => ({ref:'Gå til', t:l, k:'', go:'#/'+v})); }
      else KIND.forEach(([list, lab, v]) => (p[list]||[]).forEach(x => { const t = x.title || x.name || x.desc || x.entry || ''; const hay = [x.ref, t, x.desc, x.cause, x.owner, x.unit, x.role && App.ROLES[x.role] && App.ROLES[x.role].l].join(' ').toLowerCase(); if(hay.includes(q)) hits.push({ref:x.ref||'', t, k:lab, go:`#/${v}/${x.id}`}); }));
    }
    hits = hits.slice(0, 40); k = 0;
    res.innerHTML = hits.length ? hits.map((h,i) => `<div class="it${i===0?' k':''}" data-i="${i}"><span class="k1">${esc(h.ref)}</span><span>${esc(h.t)}</span><span class="k2">${esc(h.k)}</span></div>`).join('') : `<div class="it" style="cursor:default;color:var(--ink-3)">Ingen resultater</div>`;
    $$('.it[data-i]', res).forEach(el => el.onclick = () => { App.closePops(); App.go(hits[+el.dataset.i].go); });
  };
  inp.oninput = run;
  inp.onkeydown = e => {
    const items = $$('.it[data-i]', res);
    if(e.key === 'ArrowDown' || e.key === 'ArrowUp'){ e.preventDefault(); if(!items.length) return; items[k].classList.remove('k'); k = (k + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length; items[k].classList.add('k'); items[k].scrollIntoView({block:'nearest'}); }
    if(e.key === 'Enter' && hits[k]){ App.closePops(); App.go(hits[k].go); }
    if(e.key === 'Escape') App.closePops();
  };
  run(); inp.focus();
};
App.openNotif = () => {
  const p = App.P(); const was = $('#notif'); App.closePops(); if(was) return;
  const n = App.notifications(p);
  const box = document.createElement('div'); box.className = 'pop notif'; box.id = 'notif';
  box.innerHTML = `<h4>Notifikationer${n.length ? ` (${n.length})` : ''}</h4>` + (n.length ? n.map((x,i) => `<div class="ni" data-i="${i}"><span class="rag ${x.rag}"></span><div><b>${esc(x.t)}</b><div class="muted small">${esc(x.s)}</div></div></div>`).join('') : `<div class="ni" style="cursor:default">Alt er inden for tolerancerne. Intet kræver din handling.</div>`);
  document.body.appendChild(box);
  $$('.ni[data-i]', box).forEach(el => el.onclick = () => { App.closePops(); App.go(n[+el.dataset.i].go); });
  setTimeout(() => document.addEventListener('click', function h(e){ if(!box.contains(e.target) && !e.target.closest('#bell')){ App.closePops(); document.removeEventListener('click', h); } }), 0);
};
App.closePops = () => { ['#srch','#scrim2','#notif'].forEach(s => { const e = $(s); if(e) e.remove(); }); };
App.openProjects = () => {
  const ps = S.projects;
  App.modal({title:'Skift projekt', icon:'folder', body: (ps.length ? `<div class="list">${ps.map(p => `<div class="li" style="cursor:pointer" data-p="${p.id}"><span class="ref">${esc(p.code||'')}</span><div class="grow"><b>${esc(p.name)}</b><div class="small muted">${App.PHASES[p.phase].l}${App.activeStage(p) ? ' · ' + esc(App.activeStage(p).name) : ''}</div></div>${p.id===S.cur ? '<span class="pill g">Aktivt</span>' : ''}</div>`).join('')}</div>` : '<div class="empty">Ingen projekter endnu.</div>'),
    foot:`<button class="btn" data-goall>${ic('folder')}Alle projekter</button><span class="sp"></span><button class="btn pri" data-newp>${ic('plus')}Nyt projekt</button>`,
    mount: w => { $$('[data-p]', w).forEach(el => el.onclick = () => { S.cur = el.dataset.p; App.save(); App.closeModal(); App.go('#/overblik'); });
      $('[data-newp]', w).onclick = () => App.newProject(); $('[data-goall]', w).onclick = () => { App.closeModal(); App.go('#/projekter'); }; }});
};

/* ---------------- start ---------------- */
App.start = () => {
  load();
  if(S.cur && !App.P()) S.cur = S.projects[0] ? S.projects[0].id : null;
  window.addEventListener('hashchange', App.render);
  $('#projsel').onclick = App.openProjects;
  $('#searchbtn').onclick = App.openSearch;
  $('#bell').onclick = e => { e.stopPropagation(); App.openNotif(); };
  $('#expbtn').onclick = () => App.openExport();
  $('#burger').onclick = () => document.body.classList.toggle('nav-open');
  $('#role').onchange = e => { S.role = e.target.value; App.save(); App.toast('Du ser nu systemet som ' + App.roleLabel(), 'users'); App.render(); };
  document.addEventListener('keydown', e => {
    if((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k'){ e.preventDefault(); App.openSearch(); }
    if(e.key === 'Escape'){ App.closePops(); App.closeModal(); }
  });
  if(!location.hash) location.replace('#/' + (App.P() ? 'overblik' : 'velkommen'));
  App.render();
  setInterval(App.renderStatus, 60000);
};
})();

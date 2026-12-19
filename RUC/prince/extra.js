/* PRINCE2 Projektstyring: AI-overblik, visuelle ringe og eksport (PDF, Word, PowerPoint, Excel) */
(function(){
'use strict';
const {ic, esc, fd, fds, tkr, today, days, num, $, $$} = App;

/* ================= hjælpere ================= */
const totals = p => {
  const B = p.stages.reduce((a,x) => a + num(x.budget), 0), A = p.stages.reduce((a,x) => a + num(x.actual), 0);
  const F = p.stages.reduce((a,x) => a + (x.status === 'Afsluttet' ? num(x.actual) : (x.forecast !== '' && x.forecast != null ? num(x.forecast) : num(x.budget))), 0);
  return {B, A, F};
};
App.totals = totals;
const loaded = {};
App.loadLib = (name, file) => loaded[name] || (loaded[name] = new Promise((ok, no) => {
  if(window[name]) return ok(window[name]);
  const s = document.createElement('script'); s.src = 'lib/' + file; s.onload = () => ok(window[name]); s.onerror = () => no(new Error('Kunne ikke hente ' + file)); document.head.appendChild(s);
}));
const safeName = s => String(s||'projekt').replace(/[^A-Za-z0-9æøåÆØÅ_ -]+/g, '').trim().replace(/\s+/g, ' ');
const RAGN = {g:'Grøn', a:'Gul', r:'Rød', n:'Ingen'};
const HEX = {g:'2D9B74', a:'D99A00', r:'C6432B', n:'9A9A9A', b:'2F6FA8'};

/* ================= ring (donut) ================= */
App.ring = (pct, rag, big, small, label) => {
  const r = 42, c = 2 * Math.PI * r, v = Math.max(0, Math.min(100, pct||0));
  const col = {g:'var(--g)', a:'var(--a)', r:'var(--r)', n:'#B5B5B5', b:'var(--b)'}[rag] || 'var(--g)';
  return `<div class="ring"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="${r}" fill="none" stroke="#E9E9E9" stroke-width="10"/><circle cx="50" cy="50" r="${r}" fill="none" stroke="${col}" stroke-width="10" stroke-dasharray="${(c*v/100).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 50 50)"/></svg>
    <div class="ring-c"><b>${big}</b><small>${small||''}</small></div><span class="ring-l"><span class="rag ${rag}"></span>${label}</span></div>`;
};

/* ================= AI-overblik (lokalt udkast) ================= */
App.brief = p => {
  const h = App.health(p), s = App.activeStage(p), ex = App.exceptions(p), pend = p.requested, it = [], acts = [], t = today();
  let tone = 'g', head = 'På sporet. Alt er inden for tolerancerne.';
  const amber = ['time','cost','risk','quality'].some(k => h[k] && h[k].rag === 'a');
  if(p.phase === 'closed'){ head = 'Projektet er afsluttet.'; }
  else if(p.phase === 'su'){ tone = 'b'; head = 'Opstart. Gør projektet klar til styregruppen.'; }
  else if(p.phase === 'ip'){ tone = 'b'; head = 'Initiering. Byg projektgrundlaget (PID) færdigt.'; }
  else if(ex.length){ tone = 'r'; head = 'Kræver handling. ' + ex.map(x => x.l).join(' og ') + ' er uden for tolerance.'; }
  else if(amber){ tone = 'a'; head = 'Hold øje. Inden for tolerance, men tæt på grænsen.'; }
  if(s){
    const sh = App.stageHealth(p, s), b = num(s.budget), f = s.forecast !== '' && s.forecast != null ? num(s.forecast) : b;
    it.push({k:sh.cost.rag === 'g' ? 'good' : sh.cost.rag === 'a' ? 'warn' : 'bad', i:'coins', t:`Økonomi: prognose ${tkr(f)} mod budget ${tkr(b)} (${sh.cost.v}).`, go:'#/fremdrift'});
    it.push({k:sh.time.rag === 'g' ? 'good' : sh.time.rag === 'a' ? 'warn' : 'bad', i:'clock', t:sh.time.dev > 0 ? `Tid: fasen ventes ${sh.time.dev} dage forsinket (tolerance ${sh.time.tol} dage).` : 'Tid: fasen følger planen.', go:'#/planer'});
  }
  if(pend) it.push({k:'warn', i:'landmark', t:`Styregruppen skal beslutte: ${pend.l}.`, go:'#/styregruppe'});
  const thr = p.risks.filter(x => x.status !== 'Lukket' && x.type !== 'Mulighed').sort((a,b) => App.riskScore(b) - App.riskScore(a));
  if(thr[0]) it.push({k:h.risk.rag === 'r' ? 'bad' : h.risk.rag === 'a' ? 'warn' : 'good', i:'alert', t:`Største risiko: ${thr[0].title} (score ${App.riskScore(thr[0])}).`, go:'#/risici/' + thr[0].id});
  const late = p.wps.filter(w => w.end && w.end < t && !['Leveret','Accepteret'].includes(w.status));
  if(late.length) it.push({k:'warn', i:'kanban', t:`${late.length} arbejdspakke${late.length>1?'r':''} er forsinket: ${late.map(w => w.ref).join(', ')}.`, go:'#/arbejdspakker/' + late[0].id});
  const qf = p.quality.filter(q => q.result === 'Ikke bestået');
  if(qf.length) it.push({k:'warn', i:'shield', t:`${qf.length} kvalitetskontrol${qf.length>1?'ler':''} er ikke bestået.`, go:'#/kvalitet/' + qf[0].id});
  const prods = p.products.filter(x => x.kind !== 'Ledelsesprodukt'), done = prods.filter(x => x.status === 'Godkendt').length;
  if(prods.length) it.push({k:'good', i:'box', t:`${done} af ${prods.length} produkter er godkendt${s ? ', og fasen er ' + (s.progress||0) + ' % færdig' : ''}.`, go:'#/produkter'});
  if(p.bc.viability) it.push({k:p.bc.viability === 'Levedygtig' ? 'good' : p.bc.viability === 'Tvivlsom' ? 'warn' : 'bad', i:'briefcase', t:`Business casen er ${p.bc.viability.toLowerCase()}.`, go:'#/business'});
  // næste skridt
  const repIn = (type, days14) => p.reports.some(r => r.type === type && (!s || r.stageId === s.id) && (!days14 || App.days(r.date, t) <= 14));
  if(p.phase === 'su' || p.phase === 'ip') acts.push({l:'Se hvad der mangler', go:'#/proces', i:'flow'});
  if(ex.length && s && !repIn('exception')) acts.push({l:'Lav undtagelsesrapport', rep:'exception', i:'alert'});
  if(pend) acts.push({l:App.isBoard() ? 'Træf beslutningen' : 'Se beslutningen', go:'#/styregruppe', i:'landmark'});
  if(late[0]) acts.push({l:'Følg op på ' + late[0].ref, go:'#/arbejdspakker/' + late[0].id, i:'kanban'});
  if(s && p.phase === 'cs' && !repIn('highlight', true)) acts.push({l:'Lav fremdriftsrapport', rep:'highlight', i:'report'});
  if(s) acts.push({l:'Opdatér prognosen', go:'#/fremdrift', i:'refresh'});
  return {tone, head, items:it.slice(0, 6), acts:acts.slice(0, 3)};
};
const KI = {good:['g','check'], warn:['a','alert'], bad:['r','alert'], info:['b','info']};
App.aiPrompt = p => {
  const h = App.health(p), s = App.activeStage(p), T = totals(p), br = App.brief(p);
  const L = [];
  L.push('Du er en erfaren projektleder og PRINCE2-ekspert. Giv mig et kort overblik over projektet nedenfor, på dansk:');
  L.push('1. Status i tre sætninger.\n2. De tre vigtigste risici eller problemer, og hvad jeg skal gøre ved dem.\n3. Hvad styregruppen bør beslutte, og hvorfor.\n4. Mine tre vigtigste opgaver i denne uge.\nSkriv kort og konkret. Brug ikke tankestreger.');
  L.push(`\nPROJEKT: ${p.name} (${p.code||''}). Proces: ${App.PHASES[p.phase].l}. ${s ? `Aktiv fase ${p.stages.indexOf(s)+1} af ${p.stages.length}: ${s.name}, ${s.progress||0} % færdig.` : ''} Dato: ${fd(today())}.`);
  if(p.objectives) L.push('MÅL: ' + p.objectives.replace(/\n/g, ' · '));
  L.push('TOLERANCER: ' + App.TOLS.map(t => `${t.l} ${h[t.k].v} (${RAGN[h[t.k].rag]})`).join('; '));
  L.push(`ØKONOMI: budget ${tkr(T.B)}, forbrugt ${tkr(T.A)}, prognose ${tkr(T.F)}.`);
  L.push('FASER: ' + p.stages.map((x,i) => `${i+1}. ${x.name} ${fds(x.start)} til ${fds(x.end)}, budget ${tkr(x.budget)}, ${x.status}${x.forecast ? ', prognose ' + tkr(x.forecast) : ''}${x.forecastEnd ? ', forventet slut ' + fds(x.forecastEnd) : ''}`).join(' | '));
  L.push('RISICI: ' + p.risks.filter(x => x.status !== 'Lukket').sort((a,b) => App.riskScore(b) - App.riskScore(a)).slice(0,6).map(x => `${x.ref} ${x.title} (${x.type}, score ${App.riskScore(x)}, ${x.response||''}, ejer ${x.owner||'ingen'})`).join(' | '));
  L.push('ÅBNE ISSUES: ' + p.issues.filter(x => !['Lukket','Afvist'].includes(x.status)).map(x => `${x.ref} ${x.title} (${x.type}, ${x.status}${x.costImpact ? ', ' + tkr(x.costImpact) : ''})`).join(' | '));
  L.push('ARBEJDSPAKKER I FASEN: ' + p.wps.filter(w => !s || w.stageId === s.id).map(w => `${w.ref} ${w.title} (${w.status}, ${w.progress||0} %, slut ${fds(w.end)})`).join(' | '));
  const q = p.quality.filter(x => x.result === 'Ikke bestået'); if(q.length) L.push('KVALITET IKKE BESTÅET: ' + q.map(x => `${x.ref} ${x.notes||''}`).join(' | '));
  L.push(`BUSINESS CASE: ${p.bc.viability||'Levedygtig'}. ${p.benefits.length} gevinster beskrevet.`);
  if(p.requested) L.push(`AFVENTER STYREGRUPPEN: ${p.requested.l}. ${p.requested.s||''}`);
  L.push('SYSTEMETS EGET UDKAST: ' + br.head + ' ' + br.items.map(x => x.t).join(' '));
  return L.join('\n').slice(0, 7000);
};
App.askClaude = text => { window.open('https://claude.ai/new?q=' + encodeURIComponent(text), '_blank', 'noopener'); };
App.copyText = text => { (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(() => App.toast('Kopieret. Indsæt i din AI.'), () => { const t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); App.toast('Kopieret. Indsæt i din AI.'); }); };
App.aiCard = (p, compact) => {
  const br = App.brief(p);
  return `<div class="card ai-card"><div class="card-h"><span class="ai-badge">${ic('star')}AI</span><h3>AI-overblik</h3><span class="more small" style="cursor:default;color:var(--ink-3);font-weight:500">Opdateret ${new Date().toLocaleTimeString('da-DK',{hour:'2-digit',minute:'2-digit'})}</span></div>
    <div class="ai-list">${br.items.slice(0, compact ? 4 : 6).map(x => `<a class="ai-it ${KI[x.k][0]}" href="${x.go}"><span class="ai-ic">${ic(x.i)}</span><span>${esc(x.t)}</span>${ic('chev')}</a>`).join('') || '<div class="empty">Ikke nok data endnu. Udfyld faser, risici og prognoser.</div>'}</div>
    <div class="ai-foot"><button class="btn pri sm" data-ai="claude">${ic('star')}Spørg Claude om mere</button><button class="btn sm" data-ai="copy">${ic('copy')}Kopiér til AI</button><span class="small muted">Udkastet laves i browseren ud fra dine data.</span></div></div>`;
};
App.bindAi = (el, p, textFn) => {
  $$('[data-ai]', el).forEach(b => b.onclick = () => { const t = textFn ? textFn() : App.aiPrompt(p); if(b.dataset.ai === 'claude') App.askClaude(t); else App.copyText(t); });
  $$('[data-rep]', el).forEach(b => b.onclick = () => App.createReport(b.dataset.rep));
};
App.heroCard = p => {
  const br = App.brief(p), col = {g:'var(--deep)', a:'#8A6100', r:'#9B2F1B', b:'#1F4F7C'}[br.tone];
  return `<div class="hero-st" style="background:${col}"><div class="hero-ic">${ic(br.tone === 'g' ? 'check' : br.tone === 'b' ? 'flag' : 'alert')}</div>
    <div class="hero-t"><span class="lbl">Status lige nu</span><h2>${esc(br.head)}</h2></div>
    <div class="hero-a">${br.acts.map((a,i) => a.rep ? `<button class="btn ${i===0?'pri':'out'}" data-rep="${a.rep}">${ic(a.i)}${esc(a.l)}</button>` : `<a class="btn ${i===0?'pri':'out'}" href="${a.go}">${ic(a.i)}${esc(a.l)}</a>`).join('')}</div></div>`;
};
App.ringsRow = p => {
  const h = App.health(p), s = App.activeStage(p), T = totals(p);
  const st = p.stages[0] && p.stages[0].start, en = p.stages.length ? p.stages[p.stages.length-1].end : p.end;
  const tot = st && en ? Math.max(1, days(st, en)) : 1, el = st ? Math.max(0, Math.min(tot, days(st, today()))) : 0;
  const prods = p.products.filter(x => x.kind !== 'Ledelsesprodukt'), done = prods.filter(x => x.status === 'Godkendt').length;
  const thr = p.risks.filter(x => x.status !== 'Lukket' && x.type !== 'Mulighed'), mx = Math.max(0, ...thr.map(App.riskScore));
  return `<div class="rings">
    <a href="#/planer" class="ringbox">${App.ring(el/tot*100, h.time.rag, Math.round(el/tot*100) + '%', 'af tiden', 'Tid')}<span class="ring-s">${s ? esc(h.time.v) : 'Dag ' + el + ' af ' + tot}</span></a>
    <a href="#/fremdrift" class="ringbox">${App.ring(T.B ? T.A/T.B*100 : 0, h.cost.rag, T.B ? Math.round(T.A/T.B*100) + '%' : '·', 'brugt', 'Økonomi')}<span class="ring-s">${s ? 'Fase ' + esc(h.cost.v) : tkr(T.A)}</span></a>
    <a href="#/produkter" class="ringbox">${App.ring(prods.length ? done/prods.length*100 : 0, 'g', done + '/' + prods.length, 'godkendt', 'Produkter')}<span class="ring-s">${s ? 'Fasen ' + (s.progress||0) + ' % færdig' : ''}</span></a>
    <a href="#/risici" class="ringbox">${App.ring(mx/25*100, h.risk.rag, String(thr.length), 'trusler', 'Risiko')}<span class="ring-s">Højeste score ${mx}</span></a></div>`;
};

/* ================= eksportcenter ================= */
App.openExport = () => {
  const p = App.P(); if(!p){ App.toast('Vælg et projekt først', 'alert'); return; }
  const T = [
    ['pptx','PowerPoint','Styregruppemøde','8 slides med status, faser, økonomi, risici og beslutning.','video','D24726'],
    ['pdf','PDF','Statusrapport','Én visuel side, klar til at sende eller printe.','print','C6432B'],
    ['docx','Word','Statusrapport','Samme rapport som redigerbart dokument.','doc','2B579A'],
    ['xlsx','Excel','Alle registre','Risici, issues, produkter, faser og mere i hver sit ark.','grid','217346'],
    ['ai','Claude','AI-analyse','Åbn Claude med projektets data og få en analyse.','star','2D9B74'],
    ['json','JSON','Backup','Hele projektet som fil, der kan importeres igen.','download','555555']
  ];
  App.modal({title:'Eksportér', icon:'download', wide:true, body:`<div class="exp-grid">${T.map(([k,f,t,d,i,c]) => `<button class="exp" data-x="${k}"><span class="exp-ic" style="background:#${c}">${ic(i)}</span><b>${t}</b><span class="exp-f">${f}</span><span class="small muted">${d}</span></button>`).join('')}</div>`,
    mount: w => $$('[data-x]', w).forEach(b => b.onclick = async () => {
      const k = b.dataset.x; b.classList.add('busy');
      try {
        if(k === 'pptx') await App.exportPptx(p);
        if(k === 'pdf') App.printHtml(App.statusDoc(p), p.name);
        if(k === 'docx') await App.exportDocx(App.statusDoc(p), `${safeName(p.code||p.name)} Statusrapport ${today()}.docx`);
        if(k === 'xlsx') await App.exportXlsx(p);
        if(k === 'ai') App.askClaude(App.aiPrompt(p));
        if(k === 'json') App.download(`${safeName(p.code||p.name)}.json`, JSON.stringify({format:'prince2-ruc', version:1, project:p}, null, 2), 'application/json');
        App.log('Eksporterede ' + b.querySelector('b').textContent.toLowerCase() + ' (' + b.querySelector('.exp-f').textContent + ')'); App.save();
      } catch(e){ console.error(e); App.toast('Eksporten fejlede: ' + e.message, 'alert'); }
      b.classList.remove('busy');
    })});
};

/* ---------- statusrapport (bruges til PDF og Word) ---------- */
App.statusDoc = p => {
  const h = App.health(p), s = App.activeStage(p), br = App.brief(p), T = totals(p);
  const dot = r => `<span style="display:inline-block;width:11px;height:11px;border-radius:50%;background:#${HEX[r]||HEX.n}"></span>`;
  const risks = p.risks.filter(x => x.status !== 'Lukket').sort((a,b) => App.riskScore(b) - App.riskScore(a)).slice(0,5);
  return `<h1>${esc(p.name)}</h1><p class="meta">Statusrapport · ${fd(today())} · ${esc(p.code||'')} · ${s ? 'Fase ' + (p.stages.indexOf(s)+1) + ' af ' + p.stages.length + ': ' + esc(s.name) : esc(App.PHASES[p.phase].l)} · Projektleder ${esc((App.personByRole(p,'pm')||{}).name||'')}</p>
    <div class="verdict v${br.tone}">${esc(br.head)}</div>
    <h2>Overblik</h2><ul>${br.items.map(x => `<li>${esc(x.t)}</li>`).join('')}</ul>
    <h2>Tolerancer</h2><table><tr><th>Tolerance</th><th>Status</th><th>Værdi</th></tr>${App.TOLS.map(t => `<tr><td>${t.l}</td><td>${dot(h[t.k].rag)} ${RAGN[h[t.k].rag]}</td><td>${esc(h[t.k].v)}</td></tr>`).join('')}</table>
    <h2>Faser</h2><table><tr><th>#</th><th>Fase</th><th>Periode</th><th>Budget</th><th>Prognose</th><th>Status</th></tr>${p.stages.map((x,i) => `<tr><td>${i+1}</td><td>${esc(x.name)}</td><td>${fds(x.start)} til ${fd(x.end)}</td><td>${tkr(x.budget)}</td><td>${x.status === 'Afsluttet' ? tkr(x.actual) : tkr(x.forecast !== '' && x.forecast != null ? x.forecast : x.budget)}</td><td>${esc(x.status)}</td></tr>`).join('')}<tr><th></th><th>I alt</th><th></th><th>${tkr(T.B)}</th><th>${tkr(T.F)}</th><th></th></tr></table>
    <h2>Største risici</h2>${risks.length ? `<table><tr><th>Ref</th><th>Risiko</th><th>Score</th><th>Respons</th><th>Ejer</th></tr>${risks.map(x => `<tr><td>${esc(x.ref)}</td><td>${esc(x.title)}</td><td>${App.riskScore(x)}</td><td>${esc(x.response||'')}</td><td>${esc(x.owner||'')}</td></tr>`).join('')}</table>` : '<p>Ingen aktive risici.</p>'}
    ${p.requested ? `<h2>Til styregruppens beslutning</h2><p><b>${esc(p.requested.l)}.</b> ${esc(p.requested.s||'')}</p>` : ''}`;
};
const DOC_CSS = `body{font-family:Arial,Helvetica,sans-serif;color:#222;margin:32px 40px;font-size:12.5px;line-height:1.45}h1{font-size:24px;margin:0 0 4px;color:#0E4D3B}h2{font-size:15px;color:#0E4D3B;border-bottom:2px solid #2D9B74;padding-bottom:4px;margin:20px 0 8px}.meta{color:#666;margin:0 0 14px}table{width:100%;border-collapse:collapse}td,th{border:1px solid #ddd;padding:5px 8px;text-align:left;vertical-align:top}th{background:#F4F4F4}.verdict{padding:12px 16px;color:#fff;font-weight:700;font-size:15px}.vg{background:#0E4D3B}.va{background:#8A6100}.vr{background:#9B2F1B}.vb{background:#1F4F7C}.brand{display:flex;align-items:center;gap:10px;border-bottom:4px solid #0E4D3B;padding-bottom:10px;margin-bottom:14px;font-weight:700;color:#555;font-size:11px;letter-spacing:.08em;text-transform:uppercase}.brand i{font-style:normal;background:#2D9B74;color:#fff;padding:6px 8px;font-size:14px;letter-spacing:0}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}`;
App.printHtml = (html, title) => {
  const w = window.open('', '_blank'); if(!w){ App.toast('Tillad pop op-vinduer for at lave PDF', 'alert'); return; }
  w.document.write(`<!doctype html><html lang="da"><head><meta charset="utf-8"><title>${esc(title)} statusrapport</title><style>${DOC_CSS}</style></head><body><div class="brand"><i>P2</i>Projektstyring efter PRINCE2</div>${html}<script>setTimeout(function(){print()},300)<\/script></body></html>`);
  w.document.close();
};

/* ---------- Word ---------- */
App.exportDocx = async (html, filename) => {
  const D = await App.loadLib('docx', 'docx.umd.js');
  const box = document.createElement('div'); box.innerHTML = html;
  const kids = [];
  const runs = el => { const out = []; el.childNodes.forEach(n => { if(n.nodeType === 3){ if(n.textContent) out.push(new D.TextRun({text:n.textContent})); } else if(n.nodeName === 'BR') out.push(new D.TextRun({break:1})); else if(n.nodeType === 1){ const t = n.innerText || n.textContent; if(t) out.push(new D.TextRun({text:t, bold:['B','STRONG','TH'].includes(n.nodeName)})); } }); return out; };
  const cellTxt = td => { const t = (td.innerText || td.textContent || '').trim(); const dot = td.querySelector('span[style*="border-radius"]'); return (dot ? '● ' : '') + t; };
  [...box.children].forEach(n => {
    const tag = n.nodeName;
    if(tag === 'H1') kids.push(new D.Paragraph({text:n.textContent, heading:D.HeadingLevel.TITLE}));
    else if(tag === 'H2' || tag === 'H3') kids.push(new D.Paragraph({text:n.textContent, heading:D.HeadingLevel.HEADING_2, spacing:{before:240}}));
    else if(tag === 'UL') [...n.querySelectorAll('li')].forEach(li => kids.push(new D.Paragraph({text:li.innerText || li.textContent, bullet:{level:0}})));
    else if(tag === 'TABLE'){
      const rows = [...n.querySelectorAll('tr')].map(tr => new D.TableRow({children:[...tr.children].map(td => new D.TableCell({shading: td.nodeName === 'TH' ? {fill:'F4F4F4', type:D.ShadingType.CLEAR, color:'auto'} : undefined,
        children:[new D.Paragraph({children:[new D.TextRun({text:cellTxt(td), bold:td.nodeName === 'TH', color: (() => { const s = td.querySelector('span[style*="background"]'); if(!s) return undefined; const m = (s.getAttribute('style')||'').match(/#([0-9A-Fa-f]{6})/); return m ? m[1] : undefined; })()})]})]}))}));
      kids.push(new D.Table({rows, width:{size:100, type:D.WidthType.PERCENTAGE}}));
    }
    else if(n.classList && n.classList.contains('verdict')) kids.push(new D.Paragraph({children:[new D.TextRun({text:n.textContent, bold:true, size:28, color:'0E4D3B'})], spacing:{before:120, after:120}}));
    else { const t = (n.innerText || n.textContent || '').trim(); if(t) kids.push(new D.Paragraph({children:runs(n), spacing:{after:120}})); }
  });
  const doc = new D.Document({creator:App.state().user, title:filename, styles:{default:{document:{run:{font:'Calibri', size:22}}}, paragraphStyles:[]},
    sections:[{children:[new D.Paragraph({children:[new D.TextRun({text:'PROJEKTSTYRING EFTER PRINCE2', bold:true, color:'2D9B74', size:18})]})].concat(kids)}]});
  const blob = await D.Packer.toBlob(doc);
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800);
  App.toast('Word-dokumentet er hentet', 'download');
};
App.reportHtml = (x, p) => {
  const RT = App.RT[x.type]; const box = document.createElement('div'); box.innerHTML = x.snap;
  let html = `<h1>${esc(x.title)}</h1><p class="meta">${esc(RT.l)} (${esc(RT.en)}) · ${esc(p.name)} · ${esc(x.ref)} · ${fd(x.date)} · ${esc(x.author||'')}</p>`;
  const ed = k => `<h2>${esc((x.ed.find(e => e[0] === k)||[])[1]||'')}</h2><p>${esc(x.texts[k]||'').replace(/\n/g,'<br>')}</p>`;
  if(x.ed[0]) html += ed(x.ed[0][0]);
  html += [...box.children].map(n => n.nodeName === 'H3' ? `<h2>${esc(n.textContent)}</h2>` : n.outerHTML).join('');
  x.ed.slice(1).forEach(e => html += ed(e[0]));
  return html;
};

/* ---------- Excel ---------- */
App.exportXlsx = async p => {
  const X = await App.loadLib('XLSX', 'xlsx.full.min.js');
  const wb = X.utils.book_new(), h = App.health(p), T = totals(p);
  const add = (name, rows) => { const ws = X.utils.aoa_to_sheet(rows); ws['!cols'] = (rows[0]||[]).map((c,i) => ({wch: Math.min(60, Math.max(8, ...rows.map(r => String(r[i] ?? '').length)))})); X.utils.book_append_sheet(wb, ws, name.slice(0,31)); };
  add('Overblik', [['Projekt', p.name], ['Kode', p.code||''], ['Proces', App.PHASES[p.phase].l], ['Aktiv fase', (App.activeStage(p)||{}).name||''], ['Dato', today()], [], ['Status', App.brief(p).head], [], ['Tolerance','Status','Værdi','Bemærkning']].concat(App.TOLS.map(t => [t.l, RAGN[h[t.k].rag], h[t.k].v, h[t.k].d])).concat([[], ['Budget i alt', T.B], ['Forbrugt', T.A], ['Prognose', T.F]]));
  add('Faser', [['#','Fase','Start','Slut','Status','Budget','Forbrugt','Prognose','Forventet slut','Færdig %','Mål']].concat(p.stages.map((s,i) => [i+1, s.name, s.start, s.end, s.status, num(s.budget), num(s.actual), s.forecast === '' || s.forecast == null ? num(s.budget) : num(s.forecast), s.forecastEnd||'', num(s.progress), s.objective||''])));
  const reg = (key, name) => { const R = App.REG[key]; const F = R.fields.filter(f => !f.sep); const o = f => (typeof f.opts === 'function' ? f.opts(p) : f.opts||[]).map(x => Array.isArray(x) ? x : [x,x]);
    const val = (f, x) => { let v = x[f.k]; if(Array.isArray(v)) v = v.map(id => (o(f).find(z => z[0] === id)||[id,id])[1]).join('; '); else if(f.t === 'select' && typeof f.opts === 'function'){ const m = o(f).find(z => String(z[0]) === String(v)); if(m) v = m[1]; } return v ?? ''; };
    const rows = [['Ref'].concat(key === 'risks' ? ['Score'] : []).concat(F.map(f => f.l))].concat(p[R.list].map(x => [x.ref||''].concat(key === 'risks' ? [App.riskScore(x)] : []).concat(F.map(f => val(f, x)))));
    add(name, rows); };
  reg('risks','Risici'); reg('issues','Issues'); reg('products','Produkter'); reg('wps','Arbejdspakker'); reg('quality','Kvalitet'); reg('benefits','Gevinster'); reg('lessons','Erfaringer'); reg('dailylog','Dagbog'); reg('people','Personer');
  add('Beslutninger', [['Dato','Beslutning','Udfald','Bemærkning','Af']].concat(p.decisions.map(d => [d.date, d.l, d.k === 'adhoc' ? 'Retning' : d.approved ? 'Godkendt' : 'Sendt tilbage', d.comment||'', d.by||''])));
  X.writeFile(wb, `${safeName(p.code||p.name)} registre ${today()}.xlsx`);
  App.toast('Excel-filen er hentet', 'download');
};

/* ---------- PowerPoint ---------- */
App.exportPptx = async p => {
  const PG = await App.loadLib('PptxGenJS', 'pptxgen.bundle.js');
  const ppt = new PG(); ppt.layout = 'LAYOUT_WIDE'; ppt.author = App.state().user; ppt.title = p.name + ' statusrapport';
  const F = 'Calibri', DEEP = '0E4D3B', GREEN = '2D9B74', INK = '222222', MUT = '666666', BG = 'F2F2F2';
  const h = App.health(p), s = App.activeStage(p), br = App.brief(p), T = totals(p), W = 13.333;
  const frame = (title, kicker) => { const sl = ppt.addSlide(); sl.background = {color:'FFFFFF'};
    sl.addShape(ppt.ShapeType.rect, {x:0, y:0, w:W, h:0.12, fill:{color:GREEN}, line:{color:GREEN}});
    sl.addText(kicker||'', {x:0.6, y:0.35, w:9, h:0.3, fontFace:F, fontSize:11, bold:true, color:GREEN, charSpacing:2});
    sl.addText(title, {x:0.6, y:0.62, w:12, h:0.7, fontFace:F, fontSize:28, bold:true, color:INK});
    sl.addText(`${p.name} · ${fd(today())}`, {x:0.6, y:7.0, w:9, h:0.3, fontFace:F, fontSize:10, color:MUT});
    sl.addText('P2', {x:12.25, y:6.95, w:0.5, h:0.38, fontFace:F, fontSize:12, bold:true, color:'FFFFFF', fill:{color:GREEN}, align:'center', valign:'middle'});
    return sl; };
  // 1 titel
  let sl = ppt.addSlide(); sl.background = {color:DEEP};
  sl.addText('STATUS TIL STYREGRUPPEN', {x:0.8, y:1.6, w:11, h:0.4, fontFace:F, fontSize:14, bold:true, color:'9FD9C2', charSpacing:3});
  sl.addText(p.name, {x:0.8, y:2.1, w:11.5, h:1.6, fontFace:F, fontSize:44, bold:true, color:'FFFFFF', valign:'top'});
  sl.addText(`${p.code||''} · ${fd(today())} · Projektleder ${(App.personByRole(p,'pm')||{}).name||''}`, {x:0.8, y:4.0, w:11, h:0.4, fontFace:F, fontSize:16, color:'CDE7DC'});
  sl.addText(s ? `Fase ${p.stages.indexOf(s)+1} af ${p.stages.length}: ${s.name}` : App.PHASES[p.phase].l, {x:0.8, y:4.6, w:6, h:0.5, fontFace:F, fontSize:16, bold:true, color:'FFFFFF', fill:{color:GREEN}, margin:8});
  // 2 status på et blik
  sl = frame('Status på ét blik', 'OVERBLIK');
  const vcol = {g:DEEP, a:'8A6100', r:'9B2F1B', b:'1F4F7C'}[br.tone];
  sl.addText(br.head, {x:0.6, y:1.5, w:12.1, h:0.9, fontFace:F, fontSize:22, bold:true, color:'FFFFFF', fill:{color:vcol}, margin:14});
  App.TOLS.forEach((t, i) => { const x = 0.6 + i * 1.75, r = h[t.k].rag;
    sl.addShape(ppt.ShapeType.rect, {x, y:2.75, w:1.6, h:1.9, fill:{color:'FFFFFF'}, line:{color:HEX[r]||'CCCCCC', width:2}});
    sl.addShape(ppt.ShapeType.ellipse, {x:x+0.15, y:2.95, w:0.32, h:0.32, fill:{color:HEX[r]||'AAAAAA'}, line:{color:HEX[r]||'AAAAAA'}});
    sl.addText(t.l, {x:x+0.1, y:3.35, w:1.45, h:0.35, fontFace:F, fontSize:13, bold:true, color:INK});
    sl.addText(h[t.k].v, {x:x+0.1, y:3.75, w:1.45, h:0.7, fontFace:F, fontSize:15, color:INK, valign:'top', fit:'shrink'}); });
  sl.addText(br.items.slice(0,4).map(x => ({text:x.t, options:{bullet:true}})), {x:0.6, y:4.95, w:12.1, h:1.9, fontFace:F, fontSize:15, color:INK, valign:'top', paraSpaceAfter:6});
  // 3 faser
  sl = frame('Faser og tidsplan', 'PLAN');
  const st0 = p.stages[0] ? App.pd(p.stages[0].start) : new Date(), en0 = p.stages.length ? App.pd(p.stages[p.stages.length-1].end) : new Date(), span = Math.max(1, (en0 - st0) / 864e5);
  const X0 = 3.4, XW = 9.3, xp = d => X0 + XW * Math.max(0, Math.min(1, ((App.pd(d) - st0) / 864e5) / span));
  p.stages.forEach((x, i) => { const y = 1.7 + i * 0.85, col = x.status === 'Afsluttet' ? '9FCDBA' : x.status === 'Aktiv' ? GREEN : 'C9C9C9';
    sl.addText(`${i+1}. ${x.name}`, {x:0.6, y, w:2.7, h:0.55, fontFace:F, fontSize:14, bold:x.status === 'Aktiv', color:INK, valign:'middle'});
    sl.addShape(ppt.ShapeType.rect, {x:X0, y:y+0.08, w:XW, h:0.4, fill:{color:BG}, line:{color:BG}});
    const x1 = xp(x.start), x2 = xp(App.addDays(x.end, 1)); sl.addShape(ppt.ShapeType.rect, {x:x1, y:y+0.08, w:Math.max(0.1, x2-x1), h:0.4, fill:{color:col}, line:{color:col}});
    if(x.forecastEnd && x.forecastEnd > x.end){ const x3 = xp(x.forecastEnd); sl.addShape(ppt.ShapeType.rect, {x:x2, y:y+0.08, w:Math.max(0.05, x3-x2), h:0.4, fill:{color:'C6432B', transparency:40}, line:{color:'C6432B'}}); }
    sl.addText(`${fds(x.start)} til ${fds(x.end)}${x.status === 'Aktiv' ? ' · ' + (x.progress||0) + ' %' : ''}`, {x:x1, y:y+0.5, w:3, h:0.3, fontFace:F, fontSize:10, color:MUT}); });
  const tx = xp(today()); sl.addShape(ppt.ShapeType.line, {x:tx, y:1.55, w:0, h:Math.max(1, p.stages.length*0.85+0.1), line:{color:'C6432B', width:2, dashType:'dash'}});
  sl.addText('I DAG', {x:tx-0.4, y:1.25, w:0.8, h:0.3, fontFace:F, fontSize:10, bold:true, color:'C6432B', align:'center'});
  // 4 økonomi
  sl = frame('Økonomi pr. fase', 'ØKONOMI');
  sl.addChart(ppt.ChartType.bar, [
    {name:'Budget', labels:p.stages.map(x => x.name), values:p.stages.map(x => Math.round(num(x.budget)/1000))},
    {name:'Prognose / faktisk', labels:p.stages.map(x => x.name), values:p.stages.map(x => Math.round((x.status === 'Afsluttet' ? num(x.actual) : (x.forecast !== '' && x.forecast != null ? num(x.forecast) : num(x.budget)))/1000))}
  ], {x:0.6, y:1.5, w:8.4, h:5.2, barDir:'col', barGrouping:'clustered', chartColors:['C9C9C9', GREEN], showLegend:true, legendPos:'b', legendFontFace:F, legendFontSize:12, catAxisLabelFontFace:F, catAxisLabelFontSize:11, valAxisLabelFontFace:F, valAxisLabelFontSize:10, valAxisTitle:'t.kr.', showValAxisTitle:true, showValue:true, dataLabelFontSize:9, dataLabelFormatCode:'#,##0', valGridLine:{color:'EEEEEE', size:1}});
  const kpi = (y, l, v, c) => { sl.addText(l, {x:9.4, y, w:3.3, h:0.3, fontFace:F, fontSize:12, bold:true, color:MUT}); sl.addText(v, {x:9.4, y:y+0.3, w:3.3, h:0.6, fontFace:F, fontSize:26, bold:true, color:c||INK}); };
  kpi(1.6, 'BUDGET I ALT', tkr(T.B)); kpi(2.7, 'FORBRUGT', tkr(T.A)); kpi(3.8, 'PROGNOSE', tkr(T.F), T.F > T.B ? 'C6432B' : DEEP);
  kpi(4.9, 'AFVIGELSE', (T.F >= T.B ? '+' : '') + (T.B ? ((T.F-T.B)/T.B*100).toFixed(1).replace('.', ',') : '0') + ' %', T.F > T.B ? 'C6432B' : DEEP);
  // 5 risici (heatmap + top 5)
  sl = frame('Risici', 'RISIKO');
  const act = p.risks.filter(x => x.status !== 'Lukket' && x.type !== 'Mulighed'), cs = 0.82;
  for(let pr = 5; pr >= 1; pr--) for(let im = 1; im <= 5; im++){ const sc = pr*im, n = act.filter(x => num(x.prob) === pr && num(x.impact) === im).length, col = sc >= 16 ? 'E8836C' : sc >= 8 ? 'F3C95E' : 'A7D8C3';
    sl.addText(n ? String(n) : '', {x:1.0 + (im-1)*cs, y:1.55 + (5-pr)*cs, w:cs-0.06, h:cs-0.06, fill:{color:col}, align:'center', valign:'middle', fontFace:F, fontSize:16, bold:true, color:'333333'}); }
  sl.addText('Sandsynlighed ↑   Konsekvens →', {x:1.0, y:5.7, w:4.1, h:0.3, fontFace:F, fontSize:10, color:MUT});
  const top = p.risks.filter(x => x.status !== 'Lukket').sort((a,b) => App.riskScore(b) - App.riskScore(a)).slice(0,6);
  sl.addTable([[{text:'Ref', options:{bold:true, fill:{color:BG}}}, {text:'Risiko', options:{bold:true, fill:{color:BG}}}, {text:'Score', options:{bold:true, fill:{color:BG}}}, {text:'Ejer', options:{bold:true, fill:{color:BG}}}]].concat(top.map(x => { const sc = App.riskScore(x), c = x.type === 'Mulighed' ? 'AECDEA' : sc >= 16 ? 'E8836C' : sc >= 8 ? 'F3C95E' : 'A7D8C3'; return [x.ref, x.title, {text:String(sc), options:{fill:{color:c}, bold:true, align:'center'}}, x.owner||'']; })),
    {x:5.6, y:1.55, w:7.1, colW:[0.8, 4.2, 0.7, 1.4], fontFace:F, fontSize:11, color:INK, border:{type:'solid', color:'DDDDDD', pt:1}, valign:'middle', rowH:0.45});
  // 6 issues og ændringer
  sl = frame('Issues og ændringer', 'ISSUES');
  const iss = p.issues.filter(x => !['Lukket','Afvist'].includes(x.status));
  ['Ændringsønske','Afvigelse fra specifikation','Problem eller bekymring'].forEach((t, i) => { const n = iss.filter(x => x.type === t).length;
    sl.addText([{text:String(n), options:{fontSize:40, bold:true, color:DEEP, breakLine:true}}, {text:t, options:{fontSize:13, color:MUT}}], {x:0.6 + i*4.1, y:1.5, w:3.9, h:1.4, fontFace:F, fill:{color:BG}, margin:14, valign:'middle'}); });
  sl.addTable([[{text:'Ref', options:{bold:true, fill:{color:BG}}}, {text:'Issue', options:{bold:true, fill:{color:BG}}}, {text:'Status', options:{bold:true, fill:{color:BG}}}, {text:'Omkostning', options:{bold:true, fill:{color:BG}}}]].concat(iss.slice(0,7).map(x => [x.ref, x.title, {text:x.status, options:{bold:x.status === 'Afventer beslutning', color:x.status === 'Afventer beslutning' ? '8A6100' : INK}}, x.costImpact ? tkr(x.costImpact) : ''])),
    {x:0.6, y:3.2, w:12.1, colW:[0.9, 7.2, 2.3, 1.7], fontFace:F, fontSize:12, color:INK, border:{type:'solid', color:'DDDDDD', pt:1}, rowH:0.42});
  // 7 til beslutning
  sl = frame('Til styregruppens beslutning', 'BESLUTNING');
  if(p.requested){
    sl.addText(p.requested.l, {x:0.6, y:1.6, w:12.1, h:0.8, fontFace:F, fontSize:26, bold:true, color:'FFFFFF', fill:{color:DEEP}, margin:16});
    sl.addText(p.requested.s||'', {x:0.6, y:2.6, w:12.1, h:1.2, fontFace:F, fontSize:18, color:INK, valign:'top'});
    const ex = p.reports.filter(r => r.type === 'exception').sort((a,b) => b.date.localeCompare(a.date))[0];
    if(ex && ex.texts.rec) sl.addText([{text:'Anbefaling: ', options:{bold:true}}, {text:ex.texts.rec}], {x:0.6, y:3.9, w:12.1, h:1.4, fontFace:F, fontSize:16, color:INK, fill:{color:BG}, margin:14, valign:'top'});
    sl.addText('Godkend   ·   Send tilbage   ·   Luk projektet', {x:0.6, y:5.6, w:12.1, h:0.6, fontFace:F, fontSize:16, bold:true, color:GREEN});
  } else sl.addText('Ingen beslutninger kræves på dette møde. Projektet fortsætter inden for tolerancerne.', {x:0.6, y:1.7, w:12.1, h:1, fontFace:F, fontSize:22, color:INK});
  // 8 næste skridt
  sl = frame('Næste skridt', 'HANDLING');
  br.acts.concat([{l:'Næste fremdriftsrapport om 14 dage'}]).slice(0,4).forEach((a, i) => {
    sl.addText(String(i+1), {x:0.6, y:1.6 + i*1.2, w:0.8, h:0.8, fontFace:F, fontSize:26, bold:true, color:'FFFFFF', fill:{color:GREEN}, align:'center', valign:'middle'});
    sl.addText(a.l, {x:1.6, y:1.6 + i*1.2, w:11, h:0.8, fontFace:F, fontSize:22, color:INK, valign:'middle'}); });
  await ppt.writeFile({fileName:`${safeName(p.code||p.name)} styregruppe ${today()}.pptx`});
  App.toast('PowerPoint-filen er hentet', 'download');
};
})();

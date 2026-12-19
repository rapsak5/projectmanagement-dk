/* BPMN Procesværktøj: oversigt, guide, afspil, tjek, processen i ord, roller, versioner, eksport, hjælp. */
(function(){
'use strict';
const App = window.App;
const {$, $$, esc, ic} = App;
const T = App.T;
const S = () => App.S();
const STATUS = ['Kladde', 'Til godkendelse', 'Godkendt', 'Udgået'];
const stCls = s => s === 'Godkendt' ? 'g' : s === 'Til godkendelse' ? 'a' : s === 'Udgået' ? '' : 'b';
const tasks = p => p.nodes.filter(n => n.type === 'task' || n.type === 'sub');
const totalH = p => tasks(p).reduce((s, n) => s + App.toHours(n), 0);

/* ======================= OVERSIGT ======================= */
App.titles.oversigt = 'Alle processer';
App.views.oversigt = page => {
  const ps = S().procs;
  const cnt = s => ps.filter(p => p.status === s).length;
  page.innerHTML = App.header({crumb:false, title:'Alle processer', sub:'Her ligger organisationens processer. Åbn en proces for at tegne, afspille eller dele den.',
    acts:`<button class="btn" id="imp">${ic('upload')}Indlæs fil</button><button class="btn pri" id="newp">${ic('plus')}Ny proces</button>`}) +
    `<div class="cards c4">
      <div class="card kpi"><span class="lbl">Processer</span><span class="val">${ps.length}</span><span class="foot">i alt i systemet</span></div>
      <div class="card kpi"><span class="lbl">Godkendt</span><span class="val">${cnt('Godkendt')}</span><span class="foot">i brug som fælles praksis</span></div>
      <div class="card kpi"><span class="lbl">Til godkendelse</span><span class="val">${cnt('Til godkendelse')}</span><span class="foot">venter på procesejer</span></div>
      <div class="card kpi deepcard"><span class="lbl">Kladder</span><span class="val">${cnt('Kladde')}</span><span class="foot">under udarbejdelse</span></div>
    </div>
    <div class="sec"><div class="toolbar"><input class="in grow" id="q" placeholder="Søg efter navn, ejer eller rolle"><select class="in" id="fs"><option value="">Alle statusser</option>${STATUS.map(s => `<option>${s}</option>`).join('')}</select></div>
    <div class="pgrid" id="pgrid"></div></div>`;
  const list = () => {
    const q = $('#q').value.toLowerCase(), fs = $('#fs').value;
    const rows = ps.filter(p => (!fs || p.status === fs) && (!q || [p.name, p.owner, ...p.lanes.map(l => l.name)].join(' ').toLowerCase().includes(q)));
    $('#pgrid').innerHTML = rows.length ? rows.map(p => { const c = App.check(p), e = c.filter(x => x.lvl === 'e').length;
      return `<div class="pcard${p.id === S().cur ? ' cur' : ''}" data-p="${p.id}">
        <div class="pthumb">${App.svg(p, {fit:true, margin:8, idp:'o' + p.id})}</div>
        <div class="pbody"><div class="ptop"><span class="pill ${stCls(p.status)}">${esc(p.status)}</span><span class="mono small muted">v${esc(p.version)}</span>${e ? `<span class="pill r">${ic('alert')}${e} fejl</span>` : `<span class="pill g">${ic('check')}Tjekket</span>`}</div>
        <h3>${esc(p.name)}</h3><div class="small muted">${p.owner ? 'Ejer: ' + esc(p.owner) + ' · ' : ''}${p.lanes.length} roller · ${tasks(p).length} opgaver · opdateret ${App.fdate(p.updated)}</div>
        <div class="pacts"><button class="btn sm pri" data-open="${p.id}">${ic('pen')}Åbn</button><button class="btn sm" data-play="${p.id}">${ic('play')}Afspil</button><button class="btn sm ghost" data-dup="${p.id}" title="Kopiér">${ic('copy')}</button><button class="btn sm ghost" data-del="${p.id}" title="Slet">${ic('trash')}</button></div></div></div>`; }).join('')
      : `<div class="empty">Ingen processer matcher. <button class="btn sm" id="newp2">${ic('plus')}Lav en ny</button></div>`;
    $$('[data-open]').forEach(b => b.onclick = e => { e.stopPropagation(); S().cur = b.dataset.open; App.save(true); App.go('#/tegn'); });
    $$('[data-play]').forEach(b => b.onclick = e => { e.stopPropagation(); S().cur = b.dataset.play; App.save(true); App.go('#/afspil'); });
    $$('.pcard').forEach(c => c.onclick = () => { S().cur = c.dataset.p; App.save(true); App.go('#/tegn'); });
    $$('[data-dup]').forEach(b => b.onclick = e => { e.stopPropagation(); const o = ps.find(p => p.id === b.dataset.dup); const c = JSON.parse(JSON.stringify(o)); c.id = App.uid(); c.name = o.name + ' (kopi)'; c.status = 'Kladde'; c.version = '0.1'; c.versions = []; c.log = []; c.example = false; App.log(c, 'Kopieret fra "' + o.name + '"'); App.addProc(c); App.render(); App.toast('Kopi oprettet'); });
    $$('[data-del]').forEach(b => b.onclick = e => { e.stopPropagation(); const o = ps.find(p => p.id === b.dataset.del); App.confirm('Slet processen?', `"${esc(o.name)}" og alle dens versioner slettes fra denne browser. Det kan ikke fortrydes.`, () => { S().procs = ps.filter(p => p !== o); if(S().cur === o.id) S().cur = S().procs[0] ? S().procs[0].id : null; App.save(true); App.render(); App.toast('Processen er slettet', 'trash'); }, 'Slet'); });
    const n2 = $('#newp2'); if(n2) n2.onclick = App.newProcDialog;
  };
  $('#q').oninput = list; $('#fs').onchange = list; list();
  $('#newp').onclick = App.newProcDialog; $('#imp').onclick = App.importFile;
};

/* ======================= IMPORT ======================= */
App.importFile = () => {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.bpmn,.xml,.json,application/xml,application/json';
  inp.onchange = () => { const f = inp.files[0]; if(!f) return; const r = new FileReader();
    r.onload = () => { try {
      const txt = String(r.result);
      if(/^\s*[{[]/.test(txt)){
        const d = JSON.parse(txt); const list = Array.isArray(d.procs) ? d.procs : d.nodes ? [d] : [];
        if(!list.length) throw new Error('Filen indeholder ingen processer.');
        list.forEach(p => { if(S().procs.some(x => x.id === p.id)) p.id = App.uid(); p.versions = p.versions || []; p.log = p.log || []; App.log(p, 'Indlæst fra backup'); S().procs.unshift(p); });
        S().cur = list[0].id; App.save(); App.toast(list.length === 1 ? 'Processen er indlæst' : list.length + ' processer er indlæst', 'upload'); App.go('#/oversigt'); App.render();
      } else {
        const p = App.fromXML(txt); App.log(p, 'Indlæst fra BPMN-filen ' + f.name); App.addProc(p, '#/tegn'); App.toast('BPMN-filen er indlæst', 'upload');
      }
    } catch(e){ App.modal({title:'Filen kunne ikke indlæses', icon:'alert', body:`<p>${esc(e.message)}</p><p class="muted small">Systemet kan læse BPMN 2.0-filer (.bpmn eller .xml) og backupfiler fra systemet (.json).</p>`}); } };
    r.readAsText(f); };
  inp.click();
};

/* ======================= GUIDE ======================= */
const STYPES = [['task','Opgave'], ['user','Opgave i et IT-system'], ['auto','Sker automatisk'], ['send','Send besked'], ['decision','Beslutning (ja/nej)'], ['timer','Vent på tid'], ['msg','Vent på svar'], ['sub','Delproces']];
const SUGG = ['Studerende','Underviser','Studieadministration','Leder','HR','Økonomi','IT-support','RUC Digital','Ekstern leverandør','Styregruppe'];
App.startGuide = () => { S().draft = {stage:1, info:{name:'', owner:'', purpose:'', trigger:'', outcome:''}, roles:[], steps:[]}; App.save(true); App.go('#/guide'); };
App.titles.guide = 'Byg med spørgsmål';
App.views.guide = page => {
  if(!S().draft) S().draft = {stage:1, info:{name:'', owner:'', purpose:'', trigger:'', outcome:''}, roles:[], steps:[]};
  const D = S().draft; const save = () => App.save(true);
  const stages = ['Om processen', 'Hvem er med?', 'Trin for trin', 'Se resultatet'];
  const go = n => { D.stage = n; save(); App.render(); };
  let body = '';
  if(D.stage === 1) body = `<div class="fieldset gq">
      <label class="f big">Hvad hedder processen?<span class="hint">Kort og klart. Fx "Indkøb af software" eller "Klage over eksamen".</span><input class="in" data-i="name" value="${esc(D.info.name)}" placeholder="Processens navn"></label>
      <label class="f big">Hvad sætter den i gang?<span class="hint">Det, der sker lige før første trin. Fx "Ansøgning modtaget".</span><input class="in" data-i="trigger" value="${esc(D.info.trigger)}" placeholder="Fx Ansøgning modtaget"></label>
      <label class="f big">Hvornår er den færdig?<span class="hint">Det gode resultat. Fx "Software er installeret".</span><input class="in" data-i="outcome" value="${esc(D.info.outcome)}" placeholder="Fx Afgørelse sendt"></label>
      <div class="grid2"><label class="f">Hvorfor findes processen? <span class="hint">Valgfrit</span><input class="in" data-i="purpose" value="${esc(D.info.purpose)}"></label>
      <label class="f">Hvem ejer den? <span class="hint">Valgfrit</span><input class="in" data-i="owner" value="${esc(D.info.owner)}"></label></div></div>`;
  if(D.stage === 2) body = `<div class="fieldset gq">
      <label class="f big">Hvem er med i processen?<span class="hint">Skriv roller, ikke navne. Tryk Enter efter hver. Hver rolle bliver en bane i diagrammet.</span>
      <div class="chips" id="chips">${D.roles.map((r, i) => `<span class="chip">${esc(r)}<button data-rm="${i}" aria-label="Fjern">${ic('x')}</button></span>`).join('')}<input class="in chip-in" id="rin" placeholder="${D.roles.length ? 'Tilføj en rolle mere' : 'Fx Studerende'}"></div></label>
      <div><div class="muted small" style="margin-bottom:6px">Forslag:</div><div class="sugg">${SUGG.filter(s => !D.roles.includes(s)).map(s => `<button class="btn sm" data-sg="${esc(s)}">${ic('plus')}${esc(s)}</button>`).join('')}</div></div></div>`;
  if(D.stage === 3) body = `<div class="g3"><div><div class="steps-g" id="srows"></div><button class="btn" id="sadd">${ic('plus')}Tilføj et trin</button>
      ${App.guideBox('Skriv hvert trin som <b>udsagnsord + ting</b>, fx "Vurdér ansøgningen". Brug <b>Beslutning</b>, når processen kan gå to veje.')}</div>
      <div class="g3-prev"><div class="muted small" style="margin-bottom:6px">${ic('flow')} Sådan ser det ud indtil nu</div><div id="lprev" class="lprev"></div></div></div>`;
  if(D.stage === 4) body = `<div class="card"><div id="fprev" class="fprev"></div></div>
      <div class="banner g" style="margin-top:16px">${ic('check')}<div><b>Diagrammet er tegnet for dig.</b> Når du opretter processen, kan du rette alt på tegnebrættet, afspille en sag og dele den som BPMN-fil.</div></div>`;
  page.innerHTML = App.header({crumb:false, chip:'Guide', title:'Byg med spørgsmål', sub:'Svar på fire korte spørgsmål. Systemet tegner BPMN-diagrammet for dig.',
    acts:`<button class="btn ghost" id="greset">${ic('refresh')}Start forfra</button>`}) +
    `<div class="stepper">${stages.map((s, i) => `<button class="stp${D.stage === i+1 ? ' on' : D.stage > i+1 ? ' done' : ''}" data-st="${i+1}"><span>${D.stage > i+1 ? ic('check') : i+1}</span>${s}</button>`).join('')}</div>
    ${body}
    <div class="gnav">${D.stage > 1 ? `<button class="btn" id="gprev">${ic('arrowl')}Tilbage</button>` : ''}<span class="sp"></span>${D.stage < 4 ? `<button class="btn pri" id="gnext">Næste ${ic('arrowr')}</button>` : `<button class="btn pri" id="gmake">${ic('check')}Opret processen</button>`}</div>`;
  $('#greset').onclick = () => App.confirm('Start forfra?', 'Dine svar i guiden bliver slettet.', App.startGuide, 'Start forfra');
  $$('[data-st]').forEach(b => b.onclick = () => { const n = +b.dataset.st; if(n <= D.stage || valid(D, n)) go(n); });
  const prev = $('#gprev'); if(prev) prev.onclick = () => go(D.stage - 1);
  const next = $('#gnext'); if(next) next.onclick = () => { if(valid(D, D.stage + 1, true)) go(D.stage + 1); };
  if(D.stage === 1) $$('[data-i]').forEach(i => i.oninput = () => { D.info[i.dataset.i] = i.value; save(); });
  if(D.stage === 2){
    const rin = $('#rin');
    const addR = v => { v = v.trim(); if(v && !D.roles.includes(v)){ D.roles.push(v); save(); App.render(); setTimeout(() => $('#rin') && $('#rin').focus(), 10); } };
    rin.onkeydown = e => { if(e.key === 'Enter' || e.key === ','){ e.preventDefault(); addR(rin.value); } if(e.key === 'Backspace' && !rin.value && D.roles.length){ D.roles.pop(); save(); App.render(); setTimeout(() => $('#rin').focus(), 10); } };
    rin.onblur = () => { if(rin.value.trim()) addR(rin.value); };
    $$('[data-rm]').forEach(b => b.onclick = () => { D.roles.splice(+b.dataset.rm, 1); save(); App.render(); });
    $$('[data-sg]').forEach(b => b.onclick = () => addR(b.dataset.sg));
    setTimeout(() => rin.focus(), 20);
  }
  if(D.stage === 3){
    if(!D.steps.length) D.steps.push(newStep(D));
    drawRows(D);
    $('#sadd').onclick = () => { D.steps.push(newStep(D)); save(); drawRows(D); const ins = $$('[data-w="what"]'); ins[ins.length-1].focus(); };
  }
  if(D.stage === 4) $('#fprev').innerHTML = App.svg(App.fromSteps(D.info, D.roles, D.steps), {fit:true, idp:'gf', meta:true});
  const mk = $('#gmake'); if(mk) mk.onclick = () => {
    const p = App.fromSteps(D.info, D.roles, D.steps); App.log(p, 'Oprettet med guiden "Byg med spørgsmål"');
    S().draft = null; App.addProc(p, '#/tegn'); App.toast('Processen er oprettet. Ret den til på tegnebrættet.', 'check');
  };
};
const newStep = D => { const last = D.steps[D.steps.length-1]; return {id:App.uid(), who:last ? last.who : (D.roles[0] || ''), what:'', type:'task', par:false, yes:'Ja', no:'Nej', noTo:'end', noEnd:'', next:'', endName:''}; };
const valid = (D, to, loud) => {
  const say = m => { if(loud) App.toast(m, 'info'); return false; };
  if(to >= 2 && !D.info.name.trim()) return say('Giv processen et navn først');
  if(to >= 3 && !D.roles.length) return say('Tilføj mindst én rolle');
  if(to >= 4 && !D.steps.some(s => s.what.trim())) return say('Skriv mindst ét trin');
  return true;
};
let prevT = 0;
const livePrev = D => { clearTimeout(prevT); prevT = setTimeout(() => { const el = $('#lprev'); if(el) el.innerHTML = D.steps.some(s => s.what.trim()) ? App.svg(App.fromSteps(D.info, D.roles, D.steps), {fit:true, idp:'gl', margin:6}) : '<div class="empty small">Skriv det første trin, så tegner jeg det her.</div>'; }, 250); };
const drawRows = D => {
  const el = $('#srows'); const save = () => App.save(true);
  const stepLbl = (s, i) => `Trin ${i+1}${s.what ? ': ' + (s.what.length > 34 ? s.what.slice(0, 33) + '…' : s.what) : ''}`;
  el.innerHTML = D.steps.map((s, i) => {
    const roles = (D.roles.length ? D.roles : ['Rolle 1']).map(r => `<option${r === s.who ? ' selected' : ''}>${esc(r)}</option>`).join('');
    const jump = (cur, withNext) => (withNext ? `<option value=""${!cur ? ' selected' : ''}>Fortsæt til næste trin</option>` : '') + `<option value="end"${cur === 'end' ? ' selected' : ''}>Processen slutter</option>` +
      D.steps.map((t, j) => j === i ? '' : `<option value="step:${t.id}"${cur === 'step:' + t.id ? ' selected' : ''}>${j < i ? 'Tilbage til' : 'Spring til'} ${esc(stepLbl(t, j))}</option>`).join('');
    const prevDec = i > 0 && D.steps[i-1].type === 'decision';
    const ph = s.type === 'decision' ? 'Spørgsmålet, fx Er ansøgningen komplet?' : s.type === 'timer' ? 'Hvad venter man på? Fx Frist på 14 dage' : s.type === 'msg' ? 'Hvilket svar? Fx Svar fra ansøgeren' : 'Hvad gør de? Fx Vurdér ansøgningen';
    let opts = '';
    if(s.type === 'decision') opts = `<div class="sopts"><span class="yn ja">Svar 1</span><input class="in sm" data-w="yes" value="${esc(s.yes)}" placeholder="Ja"><span class="muted small">fortsætter til næste trin</span></div>
      <div class="sopts"><span class="yn nej">Svar 2</span><input class="in sm" data-w="no" value="${esc(s.no)}" placeholder="Nej"><select class="in sm" data-w="noTo">${jump(s.noTo || 'end', false)}</select>${(s.noTo || 'end') === 'end' ? `<input class="in sm" data-w="noEnd" value="${esc(s.noEnd)}" placeholder="Hvordan slutter det? Fx Afvist">` : ''}</div>`;
    else opts = `<div class="sopts">${i > 0 && !prevDec ? `<label class="cb"><input type="checkbox" data-w="par"${s.par ? ' checked' : ''}>Sker samtidig med trinnet før</label>` : ''}<span class="muted small">Bagefter:</span><select class="in sm" data-w="next">${jump(s.next || '', true)}</select>${s.next === 'end' ? `<input class="in sm" data-w="endName" value="${esc(s.endName)}" placeholder="Hvordan slutter det?">` : ''}</div>`;
    return `<div class="srow${s.par ? ' par' : ''}${s.type === 'decision' ? ' dec' : ''}" data-r="${i}">
      <div class="sline"><span class="sno">${i+1}</span><select class="in sm who" data-w="who" aria-label="Hvem">${roles}</select>
      <input class="in what" data-w="what" value="${esc(s.what)}" placeholder="${esc(ph)}" aria-label="Hvad sker der">
      <select class="in sm typ" data-w="type" aria-label="Slags trin">${STYPES.map(([k, l]) => `<option value="${k}"${k === s.type ? ' selected' : ''}>${l}</option>`).join('')}</select>
      <span class="sbtn"><button class="btn ghost sm" data-mv="-1" title="Flyt op"${i ? '' : ' disabled'}>${ic('chevu')}</button><button class="btn ghost sm" data-mv="1" title="Flyt ned"${i < D.steps.length-1 ? '' : ' disabled'}>${ic('chevd')}</button><button class="btn ghost sm" data-rmv title="Slet trinnet">${ic('trash')}</button></span></div>
      ${opts}</div>`;
  }).join('');
  $$('.srow', el).forEach(row => {
    const i = +row.dataset.r, s = D.steps[i];
    $$('[data-w]', row).forEach(inp => {
      const k = inp.dataset.w;
      const rerender = ['type','noTo','next','par'].includes(k);
      const h = () => { s[k] = inp.type === 'checkbox' ? inp.checked : inp.value; if(k === 'type' && s.type === 'decision') s.par = false; save(); livePrev(D); if(rerender) drawRows(D); };
      if(inp.tagName === 'SELECT' || inp.type === 'checkbox') inp.onchange = h; else { inp.oninput = h; if(k === 'what') inp.onkeydown = e => { if(e.key === 'Enter'){ e.preventDefault(); if(i === D.steps.length-1){ D.steps.push(newStep(D)); save(); drawRows(D); } const ins = $$('[data-w="what"]'); ins[Math.min(i+1, ins.length-1)].focus(); } }; }
    });
    $$('[data-mv]', row).forEach(b => b.onclick = () => { const j = i + +b.dataset.mv; [D.steps[i], D.steps[j]] = [D.steps[j], D.steps[i]]; save(); drawRows(D); });
    $('[data-rmv]', row).onclick = () => { D.steps.splice(i, 1); D.steps.forEach(t => { if(t.noTo === 'step:' + s.id) t.noTo = 'end'; if(t.next === 'step:' + s.id) t.next = ''; }); if(!D.steps.length) D.steps.push(newStep(D)); save(); drawRows(D); };
  });
  livePrev(D);
};

/* ======================= AFSPIL ======================= */
let SIM = null, simTimer = 0;
const simReset = p => {
  const starts = p.nodes.filter(n => n.type === 'start');
  SIM = {pid:p.id, tokens:starts.map(s => ({k:App.uid(), at:s.id})), done:new Set(), fdone:new Set(), log:[], joins:{}, wait:null, hours:0, steps:0, fin:false, chosen:[]};
  starts.forEach(s => SIM.log.push({kind:'start', who:laneName(p, s.lane), txt:s.name || 'Start', id:s.id}));
  if(!starts.length) SIM.fin = true;
};
const laneName = (p, id) => (p.lanes.find(l => l.id === id) || {}).name || '';
const simArrive = (p, f, out) => {
  SIM.fdone.add(f.id); const t = App.node(p, f.to); if(!t) return;
  const inc = App.flowsTo(p, t.id).length;
  if(t.type === 'and' && inc > 1){ SIM.joins[t.id] = (SIM.joins[t.id] || 0) + 1; if(SIM.joins[t.id] < inc) return; SIM.joins[t.id] = 0; }
  if(out.some(x => x.at === t.id) && t.type === 'xor') return;
  out.push({k:App.uid(), at:t.id});
  const who = laneName(p, t.lane);
  if(t.type === 'task' || t.type === 'sub'){ SIM.hours += App.toHours(t); SIM.log.push({kind:'task', who, txt:t.name || 'Opgave', id:t.id, h:App.toHours(t)}); }
  else if(t.type === 'end') SIM.log.push({kind:'end', who, txt:t.name || 'Slut', id:t.id});
  else if(t.type === 'timer') SIM.log.push({kind:'wait', who, txt:'Venter: ' + (t.name || 'tid'), id:t.id});
  else if(t.type === 'msg') SIM.log.push({kind:'wait', who, txt:'Venter på besked: ' + (t.name || 'svar'), id:t.id});
  else if(t.type === 'xor') SIM.log.push({kind:'q', who, txt:t.name || 'Beslutning', id:t.id});
  else if(t.type === 'and' && App.flowsFrom(p, t.id).length > 1) SIM.log.push({kind:'par', who, txt:'Flere spor starter samtidig', id:t.id});
  else if(t.type === 'and') SIM.log.push({kind:'par', who, txt:'Alle samtidige spor er færdige', id:t.id});
};
const simStep = p => {
  if(!SIM || SIM.fin || SIM.wait) return;
  if(++SIM.steps > 400){ SIM.fin = true; SIM.log.push({kind:'warn', txt:'Afspilningen er stoppet efter 400 trin. Processen kører måske i ring.'}); return; }
  const out = [];
  for(const t of SIM.tokens){
    const n = App.node(p, t.at); if(!n) continue; SIM.done.add(n.id);
    if(n.type === 'end') continue;
    const outs = App.flowsFrom(p, n.id);
    if(!outs.length){ SIM.log.push({kind:'warn', who:laneName(p, n.lane), txt:`Sagen sidder fast ved "${n.name || T[n.type].plain}". Der er ingen pil videre.`, id:n.id}); continue; }
    if(n.type === 'xor' && outs.length > 1){ if(!SIM.wait) SIM.wait = {tok:t.k, at:n.id}; out.push(t); continue; }
    outs.forEach(f => simArrive(p, f, out));
  }
  SIM.tokens = out;
  if(!out.length){ SIM.fin = true; const anyEnd = SIM.log.some(l => l.kind === 'end'); SIM.log.push({kind:'fin', txt:anyEnd ? 'Sagen er færdig.' : 'Sagen stoppede uden at nå en slutning.'}); }
};
const simChoose = (p, fid) => {
  const f = p.flows.find(f => f.id === fid); if(!SIM.wait || !f) return;
  const n = App.node(p, SIM.wait.at); SIM.done.add(n.id);
  SIM.chosen.push(f.label || '');
  SIM.log.push({kind:'ans', txt:`Svar: ${f.label || 'videre'}`, id:n.id});
  const out = SIM.tokens.filter(t => t.k !== SIM.wait.tok); SIM.wait = null;
  simArrive(p, f, out); SIM.tokens = out;
  const others = SIM.tokens.filter(t => { const m = App.node(p, t.at); return m && m.type === 'xor' && App.flowsFrom(p, m.id).length > 1; });
  if(others.length) SIM.wait = {tok:others[0].k, at:others[0].at};
};
App.titles.afspil = 'Afspil en sag';
App.views.afspil = (page, r, p) => {
  clearInterval(simTimer); simTimer = 0;
  if(!SIM || SIM.pid !== p.id) simReset(p);
  page.innerHTML = App.header({title:'Afspil en sag', sub:'Følg én sag gennem processen, trin for trin. Ved hvert valg bestemmer du, hvad der sker. Så opdager I huller, før processen bliver brugt i virkeligheden.',
    acts:`<button class="btn" id="srst">${ic('refresh')}Start forfra</button><button class="btn" id="sauto">${ic('play')}Afspil automatisk</button><button class="btn pri" id="snext">${ic('step')}Næste trin</button>`}) +
    `<div class="simg"><div class="card simd" id="simd"></div><aside class="simside"><div class="card" id="snow"></div><div class="card"><div class="card-h">${ic('clock')}<h3>Forløb</h3><span class="more" id="stot"></span></div><div class="slog" id="slog"></div></div></aside></div>`;
  const draw = () => {
    const act = new Set(SIM.tokens.map(t => t.at)); const fcand = new Set(SIM.wait ? App.flowsFrom(p, SIM.wait.at).map(f => f.id) : []);
    $('#simd').innerHTML = App.svg(p, {idp:'s', act, done:SIM.done, fdone:SIM.fdone, fcand, meta:true, scale:.82});
    const now = $('#snow');
    if(SIM.wait){
      const n = App.node(p, SIM.wait.at);
      now.innerHTML = `<div class="card-h">${ic('target')}<h3>Du bestemmer</h3></div><div class="sq">${esc(n.name || 'Hvilken vej?')}</div><div class="muted small" style="margin:4px 0 10px">${esc(laneName(p, n.lane))} skal tage stilling. Vælg et svar:</div>
        <div class="sans">${App.flowsFrom(p, n.id).map(f => `<button class="btn pri" data-ch="${f.id}">${esc(f.label || '(uden svar) ' + ((App.node(p, f.to)||{}).name || ''))}</button>`).join('')}</div>`;
      $$('[data-ch]', now).forEach(b => b.onclick = () => { simChoose(p, b.dataset.ch); draw(); });
    } else if(SIM.fin){
      now.innerHTML = `<div class="card-h">${ic('check')}<h3>Sagen er afsluttet</h3></div><p class="muted" style="margin:0 0 10px">${SIM.log.filter(l => l.kind === 'task').length} opgaver er udført. Samlet arbejdstid ca. <b>${App.fh(SIM.hours)}</b>.</p><button class="btn pri" id="sagain">${ic('refresh')}Prøv en anden vej</button>`;
      $('#sagain').onclick = () => { simReset(p); draw(); };
    } else {
      const cur = SIM.tokens.map(t => App.node(p, t.at)).filter(Boolean);
      now.innerHTML = `<div class="card-h">${ic('play')}<h3>Lige nu</h3></div>${cur.map(n => `<div class="snow-i"><span class="pill d">${esc(laneName(p, n.lane))}</span><b>${esc(n.name || T[n.type].plain)}</b>${n.desc ? `<div class="small muted">${App.nl(n.desc)}</div>` : ''}${n.system ? `<div class="small">${ic('cog')} ${esc(n.system)}</div>` : ''}</div>`).join('')}<div class="muted small">Tryk <b>Næste trin</b> for at gå videre.</div>`;
    }
    let no = 0;
    $('#slog').innerHTML = SIM.log.map(l => `<div class="sl ${l.kind}">${l.kind === 'task' ? `<span class="slno">${++no}</span>` : `<span class="slic">${ic({start:'play', end:'check', fin:'check', q:'target', ans:'arrowr', wait:'clock', par:'layers', warn:'alert'}[l.kind] || 'info')}</span>`}<div>${l.who ? `<small>${esc(l.who)}</small>` : ''}<span>${esc(l.txt)}</span>${l.h ? `<em>${App.fh(l.h)}</em>` : ''}</div></div>`).join('');
    $('#slog').scrollTop = 1e6;
    $('#stot').textContent = SIM.hours ? 'Arbejdstid ' + App.fh(SIM.hours) : '';
    $('#snext').disabled = SIM.fin || !!SIM.wait;
    const a = $('#simd .nd.act'); if(a){ const box = $('#simd'), rb = box.getBoundingClientRect(), ra = a.getBoundingClientRect(); if(ra.left < rb.left + 40 || ra.right > rb.right - 40) box.scrollLeft += ra.left - rb.left - rb.width/2; }
    if(SIM.fin && simTimer) stopAuto();
  };
  const stopAuto = () => { clearInterval(simTimer); simTimer = 0; $('#sauto').innerHTML = `${ic('play')}Afspil automatisk`; };
  $('#snext').onclick = () => { simStep(p); draw(); };
  $('#srst').onclick = () => { stopAuto(); simReset(p); draw(); };
  $('#sauto').onclick = () => { if(simTimer) return stopAuto(); if(SIM.fin) simReset(p); $('#sauto').innerHTML = `${ic('pause')}Pause`; simTimer = setInterval(() => { if(!SIM.wait){ simStep(p); draw(); } }, 1100); };
  App.leave = () => { clearInterval(simTimer); simTimer = 0; };
  draw();
};

/* ======================= TJEK ======================= */
App.titles.tjek = 'Tjek processen';
App.views.tjek = (page, r, p) => {
  const c = App.check(p), e = c.filter(x => x.lvl === 'e'), w = c.filter(x => x.lvl === 'w'), inf = c.filter(x => x.lvl === 'i');
  const seq = p.nodes.filter(n => !['doc','note'].includes(n.type));
  const ok = [
    [seq.some(n => n.type === 'start'), 'Processen har en start'], [seq.some(n => n.type === 'end'), 'Processen har mindst én slutning'],
    [!c.some(x => /pil (ind|ud)/.test(x.txt)), 'Alle elementer hænger sammen med pile'], [!c.some(x => /aldrig nå|kan ikke nås/.test(x.txt)), 'Alle veje fører til en slutning'],
    [!c.some(x => /Valget|valg/.test(x.txt)), 'Alle valg har spørgsmål og svar'], [!!p.owner, 'Processen har en ejer']
  ];
  const item = x => `<div class="iss-i ${x.lvl}"><span class="iss-ic">${ic(x.lvl === 'e' ? 'alert' : x.lvl === 'w' ? 'info' : 'bulb')}</span><div class="grow"><b>${esc(x.txt)}</b><div class="small muted">${esc(x.why)}</div></div>${x.id ? `<button class="btn sm" data-show="${x.id}">${ic('target')}Vis</button>` : x.fix ? `<button class="btn sm" data-meta>${ic('edit')}Ret</button>` : ''}</div>`;
  page.innerHTML = App.header({title:'Tjek processen', sub:'Systemet gennemgår diagrammet for typiske fejl. Alt er skrevet i almindeligt sprog, så du ikke behøver kende reglerne i BPMN.',
    acts:`<button class="btn pri" id="topen">${ic('pen')}Til tegnebrættet</button>`}) +
    (e.length ? `<div class="banner">${ic('alert')}<div><b>${e.length} ${e.length === 1 ? 'ting skal' : 'ting skal'} rettes,</b> før processen kan bruges.${w.length ? ` Derudover ${w.length} råd.` : ''}</div></div>`
      : w.length ? `<div class="banner a">${ic('info')}<div><b>Ingen fejl.</b> Der er ${w.length} råd, som gør processen lettere at forstå.</div></div>`
      : `<div class="banner g">${ic('check')}<div><b>Processen er klar.</b> Den hænger sammen og følger reglerne i BPMN 2.0.</div></div>`) +
    `<div class="tgrid"><div>
      ${e.length ? `<h3 class="ttl">Skal rettes</h3>${e.map(item).join('')}` : ''}
      ${w.length ? `<h3 class="ttl">Godt at rette</h3>${w.map(item).join('')}` : ''}
      ${inf.length ? `<h3 class="ttl">Overvej</h3>${inf.map(item).join('')}` : ''}
      ${!c.length ? '<div class="empty">Ingen bemærkninger. Flot.</div>' : ''}
    </div><aside>
      <div class="card"><div class="card-h">${ic('shield')}<h3>Grundtjek</h3></div>${ok.map(([b, t]) => `<div class="okr ${b ? 'y' : 'n'}">${ic(b ? 'check' : 'x')}<span>${t}</span></div>`).join('')}</div>
      <div class="card" style="margin-top:16px"><div class="card-h">${ic('table')}<h3>Nøgletal</h3></div>
        <div class="kv"><span>Opgaver</span><b>${tasks(p).length}</b><span>Beslutninger</span><b>${seq.filter(n => n.type === 'xor').length}</b><span>Roller</span><b>${p.lanes.length}</b><span>Slutninger</span><b>${seq.filter(n => n.type === 'end').length}</b><span>Arbejdstid i alt</span><b>${App.fh(totalH(p))}</b><span>Overdragelser</span><b>${p.flows.filter(f => { const a = App.node(p, f.from), b = App.node(p, f.to); return !f.assoc && a && b && a.lane !== b.lane; }).length}</b></div>
        <p class="small muted" style="margin:10px 0 0">En overdragelse er, når en pil går fra én rolle til en anden. Mange overdragelser giver ofte ventetid.</p></div>
    </aside></div>
    <div class="sec"><h2>Fejl vist i diagrammet</h2><div class="card simd">${App.svg(p, {idp:'c', issues:App.issueMap(p)})}</div></div>`;
  $('#topen').onclick = () => App.go('#/tegn');
  $$('[data-show]').forEach(b => b.onclick = () => { App.E.focus = b.dataset.show; App.go('#/tegn'); });
  $$('[data-meta]').forEach(b => b.onclick = () => App.go('#/tegn'));
};

/* ======================= PROCESSEN I ORD ======================= */
App.titles.ord = 'Processen i ord';
App.views.ord = (page, r, p) => {
  const N = App.narrative(p);
  const lanes = p.lanes;
  const stepHtml = N.steps.map(s => {
    const n = s.n;
    if(n.type === 'start' || n.type === 'end') return `<li class="ns ${n.type}"><span class="nsb">${ic(n.type === 'start' ? 'play' : 'check')}</span><div>${esc(s.text)}</div></li>`;
    if(n.type === 'and') return `<li class="ns and"><span class="nsb">${ic('layers')}</span><div><b>${esc(s.text)}</b>${s.outs.length > 1 ? `<ul class="nsa">${s.outs.map(o => `<li>${esc(o.ref)}</li>`).join('')}</ul>` : ''}</div></li>`;
    let extra = '';
    if(n.type === 'xor') extra = `<ul class="nsa">${s.outs.map(o => `<li><b>${esc(o.label || 'Ellers')}:</b> gå til ${esc(o.ref)}</li>`).join('')}</ul>`;
    if(n.type === 'and' && s.outs.length > 1) extra = `<ul class="nsa">${s.outs.map(o => `<li>${esc(o.ref)}</li>`).join('')}</ul>`;
    const nextOne = s.outs.length === 1 && !['xor'].includes(n.type) ? s.outs[0] : null;
    const jump = nextOne && N.num[nextOne.to] && N.num[nextOne.to] !== s.no + 1 ? `<div class="small muted">Gå derefter til ${esc(nextOne.ref)}.</div>` : '';
    return `<li class="ns ${n.type}"><span class="nsn">${s.no}</span><div><div class="nsh">${['task','sub','xor','timer','msg'].includes(n.type) ? `<span class="pill d">${esc(s.who)}</span>` : ''}<b>${esc(s.text)}</b></div>
      ${n.desc ? `<div class="nsd">${App.nl(n.desc)}</div>` : ''}
      ${(n.system || n.dur || s.docs.length) ? `<div class="nsm">${n.system ? `<span>${ic('cog')}${esc(n.system)}</span>` : ''}${n.dur ? `<span>${ic('clock')}${esc(n.dur)} ${App.UNITS[n.unit || 'min']}</span>` : ''}${s.docs.length ? `<span>${ic('file')}${s.docs.map(esc).join(', ')}</span>` : ''}</div>` : ''}
      ${extra}${jump}</div></li>`;
  }).join('');
  const who = lanes.map(l => { const ts = N.steps.filter(s => s.n.lane === l.id && ['task','sub'].includes(s.n.type)); return `<tr><td><b>${esc(l.name)}</b></td><td>${ts.length ? ts.map(s => `${s.no}. ${esc(s.n.name)}`).join('<br>') : '<span class="muted">Ingen opgaver</span>'}</td><td class="num">${App.fh(ts.reduce((a, s) => a + App.toHours(s.n), 0))}</td></tr>`; }).join('');
  page.innerHTML = App.header({title:'Processen i ord', sub:'Den samme proces som tekst. God til nye kolleger, til en vejledning eller til at få processen godkendt af nogen, der ikke læser diagrammer.',
    acts:`<button class="btn" id="ocopy">${ic('copy')}Kopiér som tekst</button><button class="btn pri" id="oprint">${ic('print')}Udskriv eller gem som PDF</button>`}) +
    `<div class="doc nar"><div class="doc-head"><span class="logo-mark">BP</span><div><h2>${esc(p.name)}</h2><div class="muted small">Procesbeskrivelse · version ${esc(p.version)} · ${esc(p.status)} · ${App.fdate(p.updated)}</div></div></div>
      <table class="meta-t"><tr><th>Ejer</th><td>${esc(p.owner) || '<span class="muted">Ikke angivet</span>'}</td></tr><tr><th>Formål</th><td>${esc(p.purpose) || '<span class="muted">Ikke angivet</span>'}</td></tr><tr><th>Roller</th><td>${lanes.map(l => esc(l.name)).join(', ')}</td></tr><tr><th>Arbejdstid</th><td>ca. ${App.fh(totalH(p))} i alt, hvis alle opgaver udføres én gang</td></tr></table>
      <h3>Diagram</h3><div class="nar-d">${App.svg(p, {fit:true, idp:'n', order:N.num})}</div>
      <h3>Trin for trin</h3><ol class="nsl">${stepHtml}</ol>
      <h3>Hvem gør hvad</h3><table><tr><th>Rolle</th><th>Opgaver</th><th class="num">Tid</th></tr>${who}</table></div>`;
  $('#oprint').onclick = () => window.print();
  $('#ocopy').onclick = () => {
    const lines = [p.name, '', p.purpose ? 'Formål: ' + p.purpose : '', p.owner ? 'Ejer: ' + p.owner : '', ''].filter((x, i) => x || i < 2);
    N.steps.forEach(s => { const n = s.n;
      if(!s.no){ lines.push(s.text); if(n.type === 'and' && s.outs.length > 1) s.outs.forEach(o => lines.push(`   - ${o.ref}`)); return; }
      lines.push(`${s.no}. ${['task','sub','xor','timer','msg'].includes(n.type) ? s.who + ': ' : ''}${s.text}`);
      if(n.desc) lines.push('   ' + n.desc.replace(/\n/g, '\n   '));
      if(n.type === 'xor') s.outs.forEach(o => lines.push(`   - ${o.label || 'Ellers'}: gå til ${o.ref}`));
      if(n.type === 'and' && s.outs.length > 1) s.outs.forEach(o => lines.push(`   - ${o.ref}`));
    });
    const txt = lines.join('\n');
    (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => App.toast('Teksten er kopieret', 'copy'), () => App.modal({title:'Kopiér teksten', body:`<textarea class="in" rows="16">${esc(txt)}</textarea>`}));
  };
};

/* ======================= ROLLER (RACI) ======================= */
App.titles.roller = 'Roller og ansvar';
App.views.roller = (page, r, p) => {
  const N = App.narrative(p); const ts = N.steps.filter(s => ['task','sub'].includes(s.n.type));
  const cell = (n, l) => { if(n.lane === l.id) return 'U'; if(n.raci.a === l.id) return 'G'; if(n.raci.c.includes(l.id)) return 'H'; if(n.raci.i.includes(l.id)) return 'O'; return ''; };
  const load = p.lanes.map(l => ({l, n:ts.filter(s => s.n.lane === l.id).length, h:ts.filter(s => s.n.lane === l.id).reduce((a, s) => a + App.toHours(s.n), 0), inv:ts.filter(s => cell(s.n, l)).length}));
  const maxH = Math.max(0.01, ...load.map(x => x.h));
  page.innerHTML = App.header({title:'Roller og ansvar', sub:'Hvem udfører, godkender, høres og orienteres i hver opgave? Klik på en celle for at skifte. Den, der udfører, er altid rollen i banen.'}) +
    `<div class="raci-leg"><span><b class="rc U">U</b>Udfører</span><span><b class="rc G">G</b>Godkender</span><span><b class="rc H">H</b>Høres</span><span><b class="rc O">O</b>Orienteres</span><span class="muted small">${S().terms ? 'Svarer til RACI: Responsible, Accountable, Consulted, Informed.' : ''}</span></div>
    <div class="tbl-wrap"><table class="tbl raci"><thead><tr><th class="nosort">Opgave</th>${p.lanes.map(l => `<th class="nosort c">${esc(l.name)}</th>`).join('')}</tr></thead><tbody>
    ${ts.length ? ts.map(s => `<tr><td class="t">${s.no}. ${esc(s.n.name || 'Opgave uden navn')}</td>${p.lanes.map(l => { const v = cell(s.n, l); return `<td class="c"><button class="rc ${v}${v === 'U' ? ' lock' : ''}" data-n="${s.n.id}" data-l="${l.id}" title="${v === 'U' ? 'Udfører (flyt opgaven til en anden bane for at ændre)' : 'Klik for at skifte'}">${v || '·'}</button></td>`; }).join('')}</tr>`).join('') : `<tr><td colspan="${p.lanes.length+1}"><div class="empty">Ingen opgaver endnu.</div></td></tr>`}
    </tbody></table></div>
    <div class="sec"><h2>Belastning pr. rolle</h2><div class="cards c3">${load.map(x => `<div class="card"><div class="card-h">${ic('users')}<h3>${esc(x.l.name)}</h3></div><div class="kv"><span>Udfører</span><b>${x.n} opgaver</b><span>Involveret i</span><b>${x.inv} opgaver</b><span>Arbejdstid pr. sag</span><b>${App.fh(x.h)}</b></div><div class="bar" style="margin-top:10px"><i style="width:${Math.round(x.h / maxH * 100)}%"></i></div></div>`).join('')}</div></div>`;
  $$('button.rc[data-n]').forEach(b => b.onclick = () => {
    const n = App.node(p, b.dataset.n), l = b.dataset.l; const v = cell(n, {id:l});
    if(v === 'U') return App.toast('Den, der udfører, er rollen i banen. Flyt opgaven på tegnebrættet for at ændre det.', 'info');
    App.snap(p);
    n.raci.c = n.raci.c.filter(x => x !== l); n.raci.i = n.raci.i.filter(x => x !== l); if(n.raci.a === l) n.raci.a = '';
    if(v === '') n.raci.c.push(l); else if(v === 'H') n.raci.i.push(l); else if(v === 'O') n.raci.a = l;
    App.save(); App.render();
  });
};

/* ======================= VERSIONER ======================= */
App.titles.versioner = 'Versioner og status';
const bump = (v, major) => { const [a, b] = String(v || '0.1').split('.').map(x => parseInt(x) || 0); return major ? (a + 1) + '.0' : a + '.' + (b + 1); };
const snapshot = (p, note) => { p.versions = p.versions || []; p.versions.unshift({id:App.uid(), v:p.version, t:new Date().toISOString(), note, status:p.status, data:JSON.stringify({lanes:p.lanes, nodes:p.nodes, flows:p.flows, name:p.name, owner:p.owner, purpose:p.purpose})}); };
App.views.versioner = (page, r, p) => {
  page.innerHTML = App.header({title:'Versioner og status', sub:'Gem en version, når processen er klar til at blive vist for andre. Så kan I altid se, hvad der er ændret, og gå tilbage.'}) +
    `<div class="cards c2"><div class="fieldset"><h3>Status</h3>
      <div class="stflow">${STATUS.slice(0, 3).map((s, i) => `<button class="stb${p.status === s ? ' on' : ''}${STATUS.indexOf(p.status) > i && p.status !== 'Udgået' ? ' done' : ''}" data-s="${s}"><span>${i+1}</span>${s}</button>`).join(`<i>${ic('chev')}</i>`)}</div>
      <p class="small muted" style="margin:0">Nuværende version: <b class="mono">${esc(p.version)}</b>. Når du godkender, bliver det automatisk til version ${bump(p.version, true)}.</p>
      <button class="btn sm ghost" data-s="Udgået" style="justify-self:start">${ic('x')}Markér som udgået</button></div>
      <div class="fieldset"><h3>Gem en version</h3><label class="f">Hvad er ændret?<input class="in" id="vnote" placeholder="Fx Tilføjet godkendelse hos økonomi"></label><button class="btn pri" id="vsave" style="justify-self:start">${ic('layers')}Gem som version ${bump(p.version)}</button></div></div>
    <div class="cards c2 sec"><div class="card"><div class="card-h">${ic('layers')}<h3>Versioner</h3></div>
      ${(p.versions || []).length ? `<div class="list">${p.versions.map(v => `<div class="li"><span class="ref">v${esc(v.v)}</span><div class="grow"><b>${esc(v.note || 'Uden kommentar')}</b><div class="small muted">${App.ftime(v.t)} · ${esc(v.status)}</div></div><button class="btn sm" data-see="${v.id}">Se</button><button class="btn sm" data-res="${v.id}">Gendan</button></div>`).join('')}</div>` : '<div class="empty">Ingen gemte versioner endnu.</div>'}</div>
      <div class="card"><div class="card-h">${ic('clock')}<h3>Aktivitet</h3></div><div class="act">${(p.log || []).slice(0, 30).map(l => `<time>${App.ftime(l.t)}</time><span>${esc(l.txt)}</span>`).join('') || '<span class="muted">Ingen aktivitet endnu.</span>'}</div></div></div>`;
  $$('[data-s]').forEach(b => b.onclick = () => {
    const s = b.dataset.s; if(s === p.status) return;
    if(s === 'Godkendt'){ App.confirm('Godkend processen?', `Processen bliver version ${bump(p.version, true)} og gemmes, så I altid kan se den godkendte udgave.`, () => { p.version = bump(p.version, true); p.status = s; snapshot(p, 'Godkendt'); App.log(p, `Godkendt som version ${p.version}`); App.save(); App.render(); App.toast('Processen er godkendt'); }, 'Godkend'); return; }
    p.status = s; App.log(p, 'Status ændret til ' + s); App.save(); App.render(); App.toast('Status: ' + s, 'tag');
  });
  $('#vsave').onclick = () => { const note = $('#vnote').value.trim(); p.version = bump(p.version); snapshot(p, note); App.log(p, `Version ${p.version} gemt${note ? ': ' + note : ''}`); App.save(); App.render(); App.toast('Version ' + p.version + ' er gemt', 'layers'); };
  $$('[data-see]').forEach(b => b.onclick = () => { const v = p.versions.find(x => x.id === b.dataset.see); const q = Object.assign({}, p, JSON.parse(v.data)); App.modal({title:`Version ${esc(v.v)}`, icon:'layers', wide:true, body:`<div class="muted small">${App.ftime(v.t)} · ${esc(v.note || '')}</div><div class="simd">${App.svg(q, {fit:true, idp:'v'})}</div>`}); });
  $$('[data-res]').forEach(b => b.onclick = () => { const v = p.versions.find(x => x.id === b.dataset.res);
    App.confirm('Gendan version?', `Tegningen bliver som i version ${esc(v.v)}. Den nuværende tegning gemmes først som en version, så intet går tabt.`, () => { p.version = bump(p.version); snapshot(p, 'Automatisk gemt før gendannelse'); App.snap(p); Object.assign(p, JSON.parse(v.data)); App.log(p, `Gendannet fra version ${v.v}`); App.save(); App.render(); App.toast('Version ' + v.v + ' er gendannet', 'refresh'); }, 'Gendan'); });
};

/* ======================= DEL OG EKSPORT ======================= */
App.titles.eksport = 'Del og eksportér';
const b64u = buf => { let s = ''; const b = new Uint8Array(buf); for(let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64u = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while(s.length % 4) s += '='; const bin = atob(s); const b = new Uint8Array(bin.length); for(let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i); return b; };
App.shareLink = async p => {
  const json = JSON.stringify({name:p.name, owner:p.owner, purpose:p.purpose, trigger:p.trigger, outcome:p.outcome, status:p.status, version:p.version, lanes:p.lanes, nodes:p.nodes, flows:p.flows});
  const bytes = new TextEncoder().encode(json);
  let code;
  if(window.CompressionStream){ const cs = new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw')); code = 'z' + b64u(await new Response(cs).arrayBuffer()); }
  else code = 'j' + b64u(bytes);
  return location.origin + location.pathname + '#/del/' + code;
};
const readLink = async code => {
  const raw = unb64u(code.slice(1));
  if(code[0] === 'z'){ const ds = new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw')); return JSON.parse(await new Response(ds).text()); }
  return JSON.parse(new TextDecoder().decode(raw));
};
App.titles.del = 'Delt proces';
App.views.del = (page, r) => {
  page.innerHTML = `<div class="empty">Henter den delte proces …</div>`;
  readLink(location.hash.split('/').slice(2).join('/')).then(d => {
    const p = App.newProc(d); p.id = App.uid(); p.versions = []; p.log = []; App.log(p, 'Modtaget via delt link');
    page.innerHTML = App.header({crumb:false, chip:'Delt med dig', title:esc(p.name), sub:'Nogen har delt denne proces med dig. Den bliver først gemt, når du tilføjer den til dine processer.',
      acts:`<button class="btn" id="dno">Nej tak</button><button class="btn pri" id="dyes">${ic('plus')}Tilføj til mine processer</button>`}) + `<div class="card simd">${App.svg(p, {idp:'dl', meta:true})}</div>`;
    $('#dyes').onclick = () => { App.addProc(p, '#/tegn'); App.toast('Processen er tilføjet', 'check'); };
    $('#dno').onclick = () => App.go('#/oversigt');
  }).catch(() => { page.innerHTML = `<div class="banner">${ic('alert')}<div><b>Linket kunne ikke læses.</b> Det er måske blevet klippet over, da det blev kopieret.</div></div>`; });
};
const svgFile = p => App.svg(p, {style:true, idp:'x', margin:24});
const pngBlob = p => new Promise((res, rej) => {
  const s = svgFile(p); const m = s.match(/viewBox="([-\d.]+) ([-\d.]+) ([\d.]+) ([\d.]+)"/); const w = +m[3], h = +m[4], k = 2;
  const img = new Image(); const url = URL.createObjectURL(new Blob([s.replace('<svg ', `<svg width="${w}" height="${h}" `)], {type:'image/svg+xml'}));
  img.onload = () => { const c = document.createElement('canvas'); c.width = w * k; c.height = h * k; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.scale(k, k); x.drawImage(img, 0, 0, w, h); URL.revokeObjectURL(url); c.toBlob(b => b ? res(b) : rej(), 'image/png'); };
  img.onerror = rej; img.src = url;
});
App.views.eksport = (page, r, p) => {
  const fn = App.slug(p.name) + '-v' + String(p.version).replace('.', '-');
  const card = (id, icon, title, txt, btn) => `<div class="card xcard"><div class="card-h">${ic(icon)}<h3>${title}</h3></div><p class="muted small">${txt}</p><button class="btn${id === 'xbpmn' || id === 'xlink' ? ' pri' : ''}" id="${id}">${btn}</button></div>`;
  page.innerHTML = App.header({title:'Del og eksportér', sub:'Få processen ud af systemet: som standardfil, som billede, som tekst eller som et link, du kan sende til en kollega.'}) +
    `<div class="cards c3">
      ${card('xlink', 'arrowr', 'Del et link', 'Hele processen pakkes ned i et link. Den, der åbner det, kan se processen og tilføje den til sine egne. Intet sendes til en server.', `${ic('copy')}Kopiér link`)}
      ${card('xbpmn', 'code', 'BPMN-fil (.bpmn)', 'Standardformatet BPMN 2.0 med roller, pile og placering. Kan åbnes i andre BPMN-værktøjer, fx Camunda Modeler og bpmn.io.', `${ic('download')}Hent BPMN-fil`)}
      ${card('xpng', 'image', 'Billede (PNG)', 'Til PowerPoint, Word, intranet eller en mail. I høj opløsning.', `${ic('download')}Hent PNG`)}
      ${card('xsvg', 'image', 'Vektorbillede (SVG)', 'Skarpt i alle størrelser. Godt til plakater og trykte vejledninger.', `${ic('download')}Hent SVG`)}
      ${card('xprint', 'print', 'Udskriv diagrammet', 'Diagrammet på én side i liggende format. Vælg "Gem som PDF" i udskriftsvinduet for at få en PDF.', `${ic('print')}Udskriv`)}
      ${card('xword', 'doc', 'Processen i ord', 'En trin-for-trin beskrivelse med roller, systemer og tid. Kan udskrives eller kopieres.', `${ic('doc')}Åbn beskrivelsen`)}
    </div>
    <div class="sec"><h2>Backup og indlæsning</h2><div class="cards c2">
      ${card('xjson', 'download', 'Backup af alle processer', `Alt ligger kun i denne browser. Tag en backup, før du rydder browseren eller skifter computer. ${S().procs.length} processer.`, `${ic('download')}Hent backup (.json)`)}
      ${card('ximp', 'upload', 'Indlæs en fil', 'En BPMN-fil fra et andet værktøj eller en backup fra dette system.', `${ic('upload')}Vælg fil`)}
    </div></div>
    <div class="sec"><h2>Sådan ser BPMN-filen ud</h2><details class="card"><summary>Vis de første linjer af XML-filen</summary><pre class="xml">${esc(App.toXML(p).split('\n').slice(0, 26).join('\n'))}\n…</pre></details></div>
    <div id="printarea" class="printarea"></div>`;
  $('#xbpmn').onclick = () => { App.download(fn + '.bpmn', App.toXML(p), 'application/xml'); App.toast('BPMN-filen er hentet', 'download'); };
  $('#xsvg').onclick = () => App.download(fn + '.svg', svgFile(p), 'image/svg+xml');
  $('#xpng').onclick = () => pngBlob(p).then(b => App.download(fn + '.png', b), () => App.toast('Billedet kunne ikke laves i denne browser', 'alert'));
  $('#xjson').onclick = () => App.download('procesvaerktoej-backup-' + new Date().toISOString().slice(0, 10) + '.json', JSON.stringify({app:'RUC BPMN', saved:new Date().toISOString(), procs:S().procs}, null, 1), 'application/json');
  $('#ximp').onclick = App.importFile;
  $('#xword').onclick = () => App.go('#/ord');
  $('#xprint').onclick = () => { $('#printarea').innerHTML = `<h2>${esc(p.name)}</h2><div class="muted small">Version ${esc(p.version)} · ${esc(p.status)}${p.owner ? ' · Ejer: ' + esc(p.owner) : ''}</div>` + App.svg(p, {fit:true, idp:'pr', meta:true}); document.body.classList.add('print-dia'); window.print(); setTimeout(() => document.body.classList.remove('print-dia'), 500); };
  $('#xlink').onclick = async () => {
    const url = await App.shareLink(p);
    const done = () => App.toast('Linket er kopieret. Send det til en kollega.', 'copy');
    (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(done, () => App.modal({title:'Kopiér linket', icon:'arrowr', body:`<textarea class="in" rows="5" onclick="this.select()">${esc(url)}</textarea><p class="small muted" style="margin:0">Linket er ${url.length} tegn langt.</p>`}));
  };
};

/* ======================= SYMBOLGUIDE ======================= */
App.titles.hjaelp = 'Symbolguide';
App.views.hjaelp = page => {
  const ex = {start:'Ansøgning modtaget', task:'Vurdér ansøgning', xor:'Er ansøgningen komplet?', and:'Bestil computer og opret konti på samme tid', timer:'Vent 14 dage', msg:'Svar fra ansøger', end:'Ansøgning afgjort', sub:'Ansættelsesproces', doc:'Ansøgningsskema', note:'Gælder kun for ph.d.-ansøgninger'};
  page.innerHTML = App.header({crumb:false, chip:'Hjælp', title:'Symbolguide', sub:'BPMN er et fælles tegnesprog for processer. Du behøver kun fem symboler for at komme langt. Resten kan du lære, når du får brug for det.'}) +
    `<div class="five">${['start','task','xor','and','end'].map((t, i) => `<div class="five-i"><span class="five-n">${i+1}</span>${App.palIcon(t)}<b>${T[t].plain}</b><small>${T[t].en}</small></div>`).join(`<i class="five-a">${ic('arrowr')}</i>`)}</div>
    <div class="sec"><h2>Alle symboler</h2><div class="symg">${App.TORDER.map(t => `<div class="card sym"><div class="sym-ic">${App.palIcon(t)}</div><div><h3>${T[t].plain}</h3><div class="mono small muted">${T[t].bpmn} · ${T[t].en}</div><p>${esc(T[t].help)}</p><div class="small"><span class="muted">Eksempel:</span> <i>${esc(ex[t])}</i></div></div></div>`).join('')}
      <div class="card sym"><div class="sym-ic"><svg viewBox="0 0 40 30" class="pal-svg"><path d="M4 15h28" stroke="#2C2C2C" stroke-width="1.8"/><path d="M30 10l7 5-7 5z" fill="#2C2C2C"/></svg></div><div><h3>Pil</h3><div class="mono small muted">Sekvensflow · Sequence Flow</div><p>Viser rækkefølgen. Pilen peger på det, der sker bagefter. Efter et valg skriver du svaret på pilen.</p></div></div>
      <div class="card sym"><div class="sym-ic"><svg viewBox="0 0 40 30" class="pal-svg"><rect x="3" y="4" width="34" height="22" fill="#fff" stroke="#2C2C2C"/><rect x="3" y="4" width="7" height="22" fill="#EEF5F1" stroke="#2C2C2C"/><path d="M3 15h34" stroke="#2C2C2C"/></svg></div><div><h3>Bane</h3><div class="mono small muted">Svømmebane · Lane / Pool</div><p>Hver vandret bane er en rolle. Alt, der står i banen, gøres af den rolle. Hele rammen er processen.</p></div></div>
    </div></div>
    <div class="cards c2 sec"><div class="card"><div class="card-h">${ic('star')}<h3>Seks tommelfingerregler</h3></div><ol class="rules">
      <li><b>Én start, mindst én slutning.</b> Gerne flere slutninger, fx "Godkendt" og "Afvist".</li>
      <li><b>Opgaver er udsagnsord + ting.</b> "Godkend ansøgning", ikke "Godkendelse".</li>
      <li><b>Valg er spørgsmål.</b> "Er ansøgningen komplet?" Skriv svaret på hver pil.</li>
      <li><b>En bane er en rolle, ikke en person.</b> Så holder diagrammet, når folk skifter job.</li>
      <li><b>Læs fra venstre mod højre.</b> Brug "Ryd op", hvis tegningen bliver rodet.</li>
      <li><b>Hold det på én side.</b> Bliver det for stort, så lav en delproces.</li></ol></div>
    <div class="card"><div class="card-h">${ic('cog')}<h3>Genveje på tegnebrættet</h3></div><div class="kv keys">
      <span><kbd>Dobbeltklik</kbd></span><b>Skriv tekst, eller lav en ny opgave</b><span><kbd>Enter</kbd></span><b>Skriv i det valgte element</b><span><kbd>Delete</kbd></span><b>Slet det valgte</b><span><kbd>Ctrl</kbd>+<kbd>Z</kbd></span><b>Fortryd</b><span><kbd>Ctrl</kbd>+<kbd>Y</kbd></span><b>Gentag</b><span><kbd>Piletaster</kbd></span><b>Flyt det valgte (Shift for større skridt)</b><span><kbd>Ctrl</kbd>+hjul</span><b>Zoom</b><span>Træk i baggrunden</span><b>Flyt rundt på tegnebrættet</b></div></div></div>
    <div class="sec card"><div class="card-h">${ic('book')}<h3>Ordliste</h3></div><div class="gloss">
      ${[['Proces','Process','En fast måde at nå et resultat på, fra noget sætter i gang, til det er færdigt.'],['Rolle / bane','Lane','En funktion, der udfører en del af processen.'],['Pulje','Pool','Rammen om hele processen.'],['Begivenhed','Event','Noget, der sker: en start, en pause eller en slutning. Tegnes som en cirkel.'],['Aktivitet','Activity / Task','Noget, der bliver gjort. Tegnes som en kasse med runde hjørner.'],['Gateway','Gateway','Et sted, hvor processen deler sig eller samles. Tegnes som en rombe.'],['Sekvensflow','Sequence Flow','Pilen, der viser rækkefølgen.'],['Overdragelse','Hand-off','Når arbejdet går fra én rolle til en anden.'],['Sag','Token / Instance','Ét konkret forløb gennem processen, fx én bestemt ansøgning.'],['RACI','RACI','Udfører, godkender, høres og orienteres for hver opgave.']].map(([a, b, c]) => `<div><b>${a}</b><i>${b}</i><br><span class="small muted">${c}</span></div>`).join('')}</div></div>`;
};

/* ======================= VELKOMMEN ======================= */
App.titles.velkommen = 'Sådan virker det';
App.views.velkommen = page => {
  S().seen = true; App.save(true);
  const ex = App.fromTemplate('sup');
  const feats = [['pen','Tegn','Træk symboler ind, forbind dem med pile, og skriv direkte i diagrammet.'], ['bulb','Byg med spørgsmål','Svar på hvem, hvad og hvornår. Systemet tegner selv BPMN-diagrammet.'], ['play','Afspil en sag','Følg en sag trin for trin og find huller, før processen tages i brug.'], ['shield','Tjek','Fejl og råd i almindeligt sprog. Klik, og systemet viser, hvor problemet er.'], ['doc','Processen i ord','Diagrammet bliver automatisk til en trin-for-trin vejledning.'], ['users','Roller og ansvar','RACI-skema og belastning pr. rolle, direkte fra diagrammet.'], ['layers','Versioner','Kladde, til godkendelse, godkendt. Gem versioner og gå tilbage.'], ['code','BPMN 2.0','Eksportér og indlæs standardfiler, så processen kan bruges i andre værktøjer.']];
  page.innerHTML = `<div class="hero"><div><div class="pchip">Prototype til RUC Digital</div><h1 style="margin-top:14px">Tegn jeres processer, så alle kan forstå dem</h1>
    <p>Et procesværktøj bygget på standarden BPMN 2.0, men lavet til folk, der aldrig har hørt om BPMN. Almindelige ord, en guide der tegner for dig, og et tjek der fanger fejlene.</p>
    <div class="btns"><button class="btn pri" id="wg">${ic('bulb')}Byg med spørgsmål</button><button class="btn out" id="we">${ic('pen')}Se eksemplet</button></div></div>
    <div class="hero-d">${App.svg(ex, {fit:true, idp:'w', margin:8})}</div></div>
    <div class="sec"><h2>Tre måder at komme i gang</h2><div class="cards c3">
      <div class="step3"><span>1</span><div><b>Byg med spørgsmål</b><p class="muted small">Skriv trinnene som en liste. Diagrammet tegner sig selv, mens du skriver.</p></div></div>
      <div class="step3"><span>2</span><div><b>Start fra en skabelon</b><p class="muted small">Fire færdige processer fra en uddannelsesinstitution, du kan rette til.</p></div></div>
      <div class="step3"><span>3</span><div><b>Tegn selv</b><p class="muted small">Et tomt tegnebræt med de ti symboler, forklaret i almindelige ord.</p></div></div></div></div>
    <div class="sec"><h2>Det kan systemet</h2><div class="feats">${feats.map(([i, t, d]) => `<div class="feat">${ic(i)}<b>${t}</b><span class="muted small">${d}</span></div>`).join('')}</div></div>
    <div class="sec banner g">${ic('info')}<div>Alt, du laver, gemmes kun i din egen browser. Intet sendes nogen steder hen. Brug <b>Del og eksportér</b> til at tage en backup.</div><button class="btn" id="wo">${ic('grid')}Til processerne</button></div>`;
  $('#wg').onclick = App.startGuide;
  $('#we').onclick = () => { const p = S().procs.find(x => x.example) || S().procs[0]; if(p){ S().cur = p.id; App.save(true); App.go('#/tegn'); } else App.newProcDialog(); };
  $('#wo').onclick = () => App.go('#/oversigt');
};
})();

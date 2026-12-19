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
App.titles.oversigt = 'Processer';
App.views.oversigt = page => {
  const ps = S().procs; let fs = '';
  const chips = [['', 'Alle', 'grid'], ['Kladde', 'Kladder', 'edit'], ['Til godkendelse', 'Til godkendelse', 'clock'], ['Godkendt', 'Godkendt', 'check']];
  page.innerHTML = App.header({icon:'grid', title:'Processer', tip:'Klik på en proces for at åbne den. Hold musen over ikonerne for at se, hvad de betyder.',
    acts:`<button class="btn icb" id="imp" data-tip="Indlæs en BPMN-fil eller en backup">${ic('upload')}</button><button class="btn pri" id="newp">${ic('plus')}Ny proces</button>`}) +
    `<div class="fbar"><div class="fchips" id="fchips"></div><label class="srch-in">${ic('search')}<input id="q" placeholder="Søg" aria-label="Søg"></label></div><div class="pgrid" id="pgrid"></div>`;
  const list = () => {
    $('#fchips').innerHTML = chips.map(([k, l, i]) => `<button class="fchip${fs === k ? ' on' : ''}" data-fs="${k}">${ic(i)}<span>${l}</span><em>${ps.filter(p => !k || p.status === k).length}</em></button>`).join('');
    $$('[data-fs]').forEach(b => b.onclick = () => { fs = b.dataset.fs; list(); });
    const q = $('#q').value.toLowerCase();
    const rows = ps.filter(p => (!fs || p.status === fs) && (!q || [p.name, p.owner, ...p.lanes.map(l => l.name)].join(' ').toLowerCase().includes(q)));
    $('#pgrid').innerHTML = rows.map(p => { const e = App.check(p).filter(x => x.lvl === 'e').length, nt = tasks(p).length;
      return `<div class="pcard${p.id === S().cur ? ' cur' : ''}" data-p="${p.id}">
        <div class="pthumb">${App.svg(p, {fit:true, margin:8, idp:'o' + p.id})}
          <div class="phov"><button data-play="${p.id}" data-tip="Afspil en sag">${ic('play')}</button><button data-dup="${p.id}" data-tip="Lav en kopi">${ic('copy')}</button><button data-del="${p.id}" data-tip="Slet">${ic('trash')}</button></div></div>
        <div class="pbody"><h3>${esc(p.name)}</h3>
          <div class="pmeta"><span class="pill ${stCls(p.status)}">${esc(p.status)}</span><span data-tip="${p.lanes.length} roller: ${esc(p.lanes.map(l => l.name).join(', '))}">${ic('users')}${p.lanes.length}</span><span data-tip="${nt} opgaver · ca. ${App.fh(totalH(p))} arbejdstid">${ic('list')}${nt}</span><span class="${e ? 'bad' : 'good'}" data-tip="${e ? e + ' fejl skal rettes' : 'Tjekket: ingen fejl'}">${ic(e ? 'alert' : 'shield')}${e || ''}</span><span class="pv" data-tip="Version ${esc(p.version)} · opdateret ${App.fdate(p.updated)}${p.owner ? ' · ejer: ' + esc(p.owner) : ''}">v${esc(p.version)}</span></div></div></div>`; }).join('') +
      `<button class="pcard pnew" id="newp2">${ic('plus')}<b>Ny proces</b></button>`;
    $$('[data-play]').forEach(b => b.onclick = e => { e.stopPropagation(); S().cur = b.dataset.play; App.save(true); App.go('#/afspil'); });
    $$('.pcard[data-p]').forEach(c => c.onclick = () => { S().cur = c.dataset.p; App.save(true); App.go('#/tegn'); });
    $$('[data-dup]').forEach(b => b.onclick = e => { e.stopPropagation(); const o = ps.find(p => p.id === b.dataset.dup); const c = JSON.parse(JSON.stringify(o)); c.id = App.uid(); c.name = o.name + ' (kopi)'; c.status = 'Kladde'; c.version = '0.1'; c.versions = []; c.log = []; c.example = false; App.log(c, 'Kopieret fra "' + o.name + '"'); App.addProc(c); App.render(); App.toast('Kopi oprettet'); });
    $$('[data-del]').forEach(b => b.onclick = e => { e.stopPropagation(); const o = ps.find(p => p.id === b.dataset.del); App.confirm('Slet processen?', `"${esc(o.name)}" slettes fra denne browser. Det kan ikke fortrydes.`, () => { S().procs = ps.filter(p => p !== o); if(S().cur === o.id) S().cur = S().procs[0] ? S().procs[0].id : null; App.save(true); App.render(); App.toast('Processen er slettet', 'trash'); }, 'Slet'); });
    $('#newp2').onclick = App.newProcDialog;
  };
  $('#q').oninput = list; list();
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
const sIcon = k => ({task:App.palIcon('task'), user:ic('monitor'), auto:ic('cog'), send:ic('mail'), decision:App.palIcon('xor'), timer:App.palIcon('timer'), msg:App.palIcon('msg'), sub:App.palIcon('sub')})[k];
const SUGG = ['Studerende','Underviser','Studieadministration','Leder','HR','Økonomi','IT-support','RUC Digital','Ekstern leverandør','Styregruppe'];
App.startGuide = () => { S().draft = {stage:1, info:{name:'', owner:'', purpose:'', trigger:'', outcome:''}, roles:[], steps:[]}; App.save(true); App.go('#/guide'); };
App.titles.guide = 'Byg med spørgsmål';
App.views.guide = page => {
  if(!S().draft) S().draft = {stage:1, info:{name:'', owner:'', purpose:'', trigger:'', outcome:''}, roles:[], steps:[]};
  const D = S().draft; const save = () => App.save(true);
  const stages = [['Processen', 'tag'], ['Roller', 'users'], ['Trin', 'list'], ['Færdig', 'check']];
  const go = n => { D.stage = n; save(); App.render(); };
  const q = (icon, label, key, ph, tip) => `<label class="gf"><span class="gf-ic">${ic(icon)}</span><span class="gf-l">${label}${App.tip(tip)}</span><input class="in" data-i="${key}" value="${esc(D.info[key])}" placeholder="${ph}"></label>`;
  let body = '';
  if(D.stage === 1) body = `<div class="gq">
      ${q('tag', 'Hvad hedder processen?', 'name', 'Fx Indkøb af software', 'Kort og klart, så alle kan genkende den.')}
      ${q('play', 'Hvad sætter den i gang?', 'trigger', 'Fx Ansøgning modtaget', 'Det, der sker lige før første trin.')}
      ${q('check', 'Hvornår er den færdig?', 'outcome', 'Fx Afgørelse sendt', 'Det gode resultat, når alt er gået, som det skal.')}
      <details class="gmore"><summary>${ic('plus')}Ejer og formål (valgfrit)</summary><div class="grid2"><label class="f">Ejer<input class="in" data-i="owner" value="${esc(D.info.owner)}"></label><label class="f">Formål<input class="in" data-i="purpose" value="${esc(D.info.purpose)}"></label></div></details></div>`;
  if(D.stage === 2) body = `<div class="gq">
      <div class="gf"><span class="gf-ic">${ic('users')}</span><span class="gf-l">Hvem er med?${App.tip('Skriv roller, ikke navne. Tryk Enter efter hver. Hver rolle bliver en bane i diagrammet.')}</span>
      <div class="chips" id="chips">${D.roles.map((r, i) => `<span class="chip">${esc(r)}<button data-rm="${i}" aria-label="Fjern">${ic('x')}</button></span>`).join('')}<input class="in chip-in" id="rin" placeholder="${D.roles.length ? 'En rolle mere' : 'Fx Studerende'}"></div></div>
      <div class="sugg">${SUGG.filter(s => !D.roles.includes(s)).map(s => `<button class="btn sm" data-sg="${esc(s)}">${ic('plus')}${esc(s)}</button>`).join('')}</div></div>`;
  if(D.stage === 3) body = `<div class="g3"><div><div class="steps-g" id="srows"></div><button class="btn" id="sadd">${ic('plus')}Trin</button></div>
      <div class="g3-prev"><div id="lprev" class="lprev"></div></div></div>`;
  if(D.stage === 4) body = `<div class="card"><div id="fprev" class="fprev"></div></div>`;
  page.innerHTML = App.header({icon:'bulb', title:'Byg med spørgsmål', tip:'Svar på fire korte spørgsmål. Systemet tegner diagrammet for dig, og du kan rette alt bagefter.',
    acts:`<button class="btn icb" id="greset" data-tip="Start forfra">${ic('refresh')}</button>`}) +
    `<div class="stepper">${stages.map(([s, i], k) => `<button class="stp${D.stage === k+1 ? ' on' : D.stage > k+1 ? ' done' : ''}" data-st="${k+1}"><span>${ic(D.stage > k+1 ? 'check' : i)}</span>${s}</button>`).join('')}</div>
    ${body}
    <div class="gnav">${D.stage > 1 ? `<button class="btn" id="gprev">${ic('arrowl')}Tilbage</button>` : ''}<span class="sp"></span>${D.stage < 4 ? `<button class="btn pri big" id="gnext">Næste ${ic('arrowr')}</button>` : `<button class="btn pri big" id="gmake">${ic('check')}Opret processen</button>`}</div>`;
  $('#greset').onclick = () => App.confirm('Start forfra?', 'Dine svar i guiden bliver slettet.', App.startGuide, 'Start forfra');
  $$('[data-st]').forEach(b => b.onclick = () => { const n = +b.dataset.st; if(n <= D.stage || valid(D, n, true)) go(n); });
  const prev = $('#gprev'); if(prev) prev.onclick = () => go(D.stage - 1);
  const next = $('#gnext'); if(next) next.onclick = () => { if(valid(D, D.stage + 1, true)) go(D.stage + 1); };
  if(D.stage === 1){ $$('[data-i]').forEach(i => { i.oninput = () => { D.info[i.dataset.i] = i.value; save(); }; i.onkeydown = e => { if(e.key === 'Enter' && valid(D, 2, true)) go(2); }; }); }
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
  if(D.stage === 4) $('#fprev').innerHTML = App.svg(App.fromSteps(D.info, D.roles, D.steps), {fit:true, idp:'gf', meta:true, tips:true});
  const mk = $('#gmake'); if(mk) mk.onclick = () => {
    const p = App.fromSteps(D.info, D.roles, D.steps); App.log(p, 'Oprettet med guiden "Byg med spørgsmål"');
    S().draft = null; App.addProc(p, '#/tegn'); App.toast('Processen er oprettet', 'check');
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
const livePrev = D => { clearTimeout(prevT); prevT = setTimeout(() => { const el = $('#lprev'); if(el) el.innerHTML = D.steps.some(s => s.what.trim()) ? App.svg(App.fromSteps(D.info, D.roles, D.steps), {fit:true, idp:'gl', margin:6}) : `<div class="empty small">${ic('flow')}</div>`; }, 250); };
const drawRows = D => {
  const el = $('#srows'); const save = () => App.save(true);
  const stepLbl = (s, i) => `trin ${i+1}${s.what ? ': ' + (s.what.length > 30 ? s.what.slice(0, 29) + '…' : s.what) : ''}`;
  el.innerHTML = D.steps.map((s, i) => {
    const roles = (D.roles.length ? D.roles : ['Rolle 1']).map(r => `<option${r === s.who ? ' selected' : ''}>${esc(r)}</option>`).join('');
    const jump = (cur, withNext) => (withNext ? `<option value=""${!cur ? ' selected' : ''}>Næste trin</option>` : '') + `<option value="end"${cur === 'end' ? ' selected' : ''}>Slut</option>` +
      D.steps.map((t, j) => j === i ? '' : `<option value="step:${t.id}"${cur === 'step:' + t.id ? ' selected' : ''}>${j < i ? 'Tilbage til' : 'Spring til'} ${esc(stepLbl(t, j))}</option>`).join('');
    const prevDec = i > 0 && D.steps[i-1].type === 'decision', dec = s.type === 'decision';
    const ph = dec ? 'Fx Er ansøgningen komplet?' : s.type === 'timer' ? 'Fx Frist på 14 dage' : s.type === 'msg' ? 'Fx Svar fra ansøgeren' : 'Fx Vurdér ansøgningen';
    const tname = STYPES.find(x => x[0] === s.type)[1];
    let opts = '';
    if(dec) opts = `<div class="sopts"><span class="yn ja">${ic('check')}</span><input class="in sm" data-w="yes" value="${esc(s.yes)}" placeholder="Ja">${ic('arrowr')}<span class="muted small">Næste trin</span></div>
      <div class="sopts"><span class="yn nej">${ic('x')}</span><input class="in sm" data-w="no" value="${esc(s.no)}" placeholder="Nej">${ic('arrowr')}<select class="in sm" data-w="noTo">${jump(s.noTo || 'end', false)}</select>${(s.noTo || 'end') === 'end' ? `<input class="in sm" data-w="noEnd" value="${esc(s.noEnd)}" placeholder="Fx Afvist">` : ''}</div>`;
    const more = s._open ? `<div class="sopts more">${!dec && i > 0 && !prevDec ? `<label class="cb"><input type="checkbox" data-w="par"${s.par ? ' checked' : ''}>Samtidig med trinnet før</label>` : ''}${dec ? '' : `<span class="muted small">Bagefter</span><select class="in sm" data-w="next">${jump(s.next || '', true)}</select>${s.next === 'end' ? `<input class="in sm" data-w="endName" value="${esc(s.endName)}" placeholder="Hvordan slutter det?">` : ''}`}
      <span class="sp"></span><button class="btn ghost sm" data-mv="-1" data-tip="Flyt op"${i ? '' : ' disabled'}>${ic('chevu')}</button><button class="btn ghost sm" data-mv="1" data-tip="Flyt ned"${i < D.steps.length-1 ? '' : ' disabled'}>${ic('chevd')}</button><button class="btn ghost sm" data-rmv data-tip="Slet trinnet">${ic('trash')}</button></div>` : '';
    return `<div class="srow${s.par ? ' par' : ''}${dec ? ' dec' : ''}" data-r="${i}">
      <div class="sline"><span class="sno">${i+1}</span>
      <label class="typ-b" data-tip="${esc(tname)}. Klik for at skifte.">${sIcon(s.type)}<select data-w="type" aria-label="Slags trin">${STYPES.map(([k, l]) => `<option value="${k}"${k === s.type ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
      <input class="in what" data-w="what" value="${esc(s.what)}" placeholder="${esc(ph)}" aria-label="Hvad sker der">
      <select class="in sm who" data-w="who" aria-label="Hvem">${roles}</select>
      <button class="btn ghost sm${s._open ? ' on' : ''}" data-more data-tip="Flere valg: samtidig, spring, flyt, slet">${ic('more')}</button></div>
      ${opts}${more}</div>`;
  }).join('');
  $$('.srow', el).forEach(row => {
    const i = +row.dataset.r, s = D.steps[i];
    $$('[data-w]', row).forEach(inp => {
      const k = inp.dataset.w;
      const rerender = ['type','noTo','next','par'].includes(k);
      const h = () => { s[k] = inp.type === 'checkbox' ? inp.checked : inp.value; if(k === 'type' && s.type === 'decision') s.par = false; save(); livePrev(D); if(rerender){ App.hideTip(); drawRows(D); } };
      if(inp.tagName === 'SELECT' || inp.type === 'checkbox') inp.onchange = h; else { inp.oninput = h; if(k === 'what') inp.onkeydown = e => { if(e.key === 'Enter'){ e.preventDefault(); if(i === D.steps.length-1){ D.steps.push(newStep(D)); save(); drawRows(D); } const ins = $$('[data-w="what"]'); ins[Math.min(i+1, ins.length-1)].focus(); } }; }
    });
    $('[data-more]', row).onclick = () => { App.hideTip(); s._open = !s._open; drawRows(D); };
    $$('[data-mv]', row).forEach(b => b.onclick = () => { App.hideTip(); const j = i + +b.dataset.mv; [D.steps[i], D.steps[j]] = [D.steps[j], D.steps[i]]; save(); drawRows(D); });
    const rm = $('[data-rmv]', row); if(rm) rm.onclick = () => { App.hideTip(); D.steps.splice(i, 1); D.steps.forEach(t => { if(t.noTo === 'step:' + s.id) t.noTo = 'end'; if(t.next === 'step:' + s.id) t.next = ''; }); if(!D.steps.length) D.steps.push(newStep(D)); save(); drawRows(D); };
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
  if(!out.length){ SIM.fin = true; const anyEnd = SIM.log.some(l => l.kind === 'end'); if(anyEnd) App.mark(p, 'played'); SIM.log.push({kind:'fin', txt:anyEnd ? 'Sagen er færdig.' : 'Sagen stoppede uden at nå en slutning.'}); }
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
  page.innerHTML = App.header({icon:'play', title:'Afspil en sag', tip:'Følg én sag gennem processen. Ved hvert valg bestemmer du selv svaret. Hold musen over et element for at se detaljer.',
    acts:`<button class="btn icb" id="srst" data-tip="Start forfra">${ic('refresh')}</button><button class="btn" id="sauto">${ic('play')}Auto</button><button class="btn pri big" id="snext">${ic('step')}Næste trin</button>`}) +
    `<div class="simg"><div class="card simd" id="simd"></div><aside class="simside"><div class="card" id="snow"></div><div class="card"><div class="card-h">${ic('clock')}<h3>Forløb</h3><span class="more" id="stot"></span></div><div class="slog" id="slog"></div></div></aside></div>`;
  const draw = () => {
    const act = new Set(SIM.tokens.map(t => t.at)); const fcand = new Set(SIM.wait ? App.flowsFrom(p, SIM.wait.at).map(f => f.id) : []);
    $('#simd').innerHTML = App.svg(p, {idp:'s', act, done:SIM.done, fdone:SIM.fdone, fcand, meta:true, scale:.82, tips:true});
    const now = $('#snow');
    if(SIM.wait){
      const n = App.node(p, SIM.wait.at);
      now.innerHTML = `<div class="card-h">${ic('target')}<h3>Du bestemmer</h3></div><div class="sq">${esc(n.name || 'Hvilken vej?')}</div><div class="snow-who"><span class="pill d">${esc(laneName(p, n.lane))}</span></div>
        <div class="sans">${App.flowsFrom(p, n.id).map(f => `<button class="btn pri" data-ch="${f.id}">${esc(f.label || '(uden svar) ' + ((App.node(p, f.to)||{}).name || ''))}</button>`).join('')}</div>`;
      $$('[data-ch]', now).forEach(b => b.onclick = () => { simChoose(p, b.dataset.ch); draw(); });
    } else if(SIM.fin){
      now.innerHTML = `<div class="card-h">${ic('check')}<h3>Færdig</h3></div><div class="sfin"><span data-tip="Antal opgaver udført i denne sag">${ic('list')}<b>${SIM.log.filter(l => l.kind === 'task').length}</b></span><span data-tip="Samlet arbejdstid i denne sag">${ic('clock')}<b>${App.fh(SIM.hours)}</b></span></div><button class="btn pri" id="sagain">${ic('refresh')}Prøv en anden vej</button>`;
      $('#sagain').onclick = () => { simReset(p); draw(); };
    } else {
      const cur = SIM.tokens.map(t => App.node(p, t.at)).filter(Boolean);
      now.innerHTML = `<div class="card-h">${ic('play')}<h3>Lige nu</h3></div>${cur.map(n => `<div class="snow-i"><span class="pill d">${esc(laneName(p, n.lane))}</span><b>${esc(n.name || T[n.type].plain)}</b>${n.desc ? `<div class="small muted">${App.nl(n.desc)}</div>` : ''}${n.system ? `<div class="small">${ic('cog')} ${esc(n.system)}</div>` : ''}</div>`).join('')}`;
    }
    let no = 0;
    $('#slog').innerHTML = SIM.log.map(l => `<div class="sl ${l.kind}">${l.kind === 'task' ? `<span class="slno">${++no}</span>` : `<span class="slic">${ic({start:'play', end:'check', fin:'check', q:'target', ans:'arrowr', wait:'clock', par:'layers', warn:'alert'}[l.kind] || 'info')}</span>`}<div>${l.who ? `<small>${esc(l.who)}</small>` : ''}<span>${esc(l.txt)}</span>${l.h ? `<em>${App.fh(l.h)}</em>` : ''}</div></div>`).join('');
    $('#slog').scrollTop = 1e6;
    $('#stot').textContent = SIM.hours ? App.fh(SIM.hours) : '';
    $('#snext').disabled = SIM.fin || !!SIM.wait;
    const a = $('#simd .nd.act'); if(a){ const box = $('#simd'), rb = box.getBoundingClientRect(), ra = a.getBoundingClientRect(); if(ra.left < rb.left + 40 || ra.right > rb.right - 40) box.scrollLeft += ra.left - rb.left - rb.width/2; }
    if(SIM.fin && simTimer) stopAuto();
  };
  const stopAuto = () => { clearInterval(simTimer); simTimer = 0; $('#sauto').innerHTML = `${ic('play')}Auto`; };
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
    [seq.some(n => n.type === 'start'), 'Start', 'play', 'Processen har en start'], [seq.some(n => n.type === 'end'), 'Slut', 'check', 'Processen har mindst én slutning'],
    [!c.some(x => /pil (ind|ud)/.test(x.txt)), 'Pile', 'arrowr', 'Alle elementer hænger sammen med pile'], [!c.some(x => /aldrig nå|kan ikke nås/.test(x.txt)), 'Veje', 'flow', 'Alle veje fører til en slutning'],
    [!c.some(x => /Valget|valg/.test(x.txt)), 'Valg', 'target', 'Alle valg har spørgsmål og svar'], [!!p.owner, 'Ejer', 'users', 'Processen har en ejer']
  ];
  const th = totalH(p);
  const hand = p.flows.filter(f => { const a = App.node(p, f.from), b = App.node(p, f.to); return !f.assoc && a && b && a.lane !== b.lane; }).length;
  const stats = [['list', tasks(p).length, 'Opgaver', 'Antal opgaver og delprocesser'], ['target', seq.filter(n => n.type === 'xor').length, 'Valg', 'Steder, hvor processen kan gå flere veje'], ['users', p.lanes.length, 'Roller', p.lanes.map(l => l.name).join(', ')],
    ['refresh', hand, 'Overdragelser', 'Når en pil går fra én rolle til en anden. Mange overdragelser giver ofte ventetid.'], ['clock', th >= 15 ? String(Math.round(th / 7.4 * 10) / 10).replace('.', ',') : App.fh(th), th >= 15 ? 'Arbejdsdage' : 'Arbejdstid', 'Samlet arbejdstid, hvis alle opgaver udføres én gang'], ['check', seq.filter(n => n.type === 'end').length, 'Slutninger', 'Antal måder, processen kan ende på']];
  const item = x => `<details class="iss-i ${x.lvl}"><summary><span class="iss-ic">${ic(x.lvl === 'e' ? 'alert' : x.lvl === 'w' ? 'info' : 'bulb')}</span><b>${esc(x.txt)}</b>${x.id ? `<button class="btn sm" data-show="${x.id}">${ic('target')}Vis</button>` : x.fix ? `<button class="btn sm" data-meta>${ic('edit')}Ret</button>` : ''}${ic('chevd', 'chv')}</summary><p>${esc(x.why)}</p></details>`;
  const st = e.length ? ['r', 'alert', e.length + ' fejl', 'skal rettes'] : w.length ? ['a', 'info', w.length + ' råd', 'ingen fejl'] : ['g', 'check', 'Klar', 'ingen fejl'];
  page.innerHTML = App.header({icon:'shield', title:'Tjek processen', tip:'Systemet finder typiske fejl og forklarer dem i almindeligt sprog. Klik på en linje for at se hvorfor, og på Vis for at finde stedet.'}) +
    `<div class="thero"><div class="tstat ${st[0]}"><span>${ic(st[1])}</span><div><b>${st[2]}</b><small>${st[3]}</small></div></div>
      <div class="tchk">${ok.map(([b, l, i, tip]) => `<span class="tck ${b ? 'y' : 'n'}" data-tip="${esc(tip)}${b ? '' : ' (mangler)'}">${ic(i)}<b>${l}</b>${ic(b ? 'check' : 'x', 'mark')}</span>`).join('')}</div></div>
    <div class="stats">${stats.map(([i, v, l, tip]) => `<div class="stat" data-tip="${esc(tip)}">${ic(i)}<b>${v}</b><span>${l}</span></div>`).join('')}</div>
    ${c.length ? `<div class="sec isl">${e.map(item).join('')}${w.map(item).join('')}${inf.map(item).join('')}</div>` : ''}
    <div class="sec"><div class="card simd">${App.svg(p, {idp:'c', issues:App.issueMap(p), tips:true, scale:.82})}</div></div>`;
  $$('[data-show]').forEach(b => b.onclick = ev => { ev.preventDefault(); App.E.focus = b.dataset.show; App.go('#/tegn'); });
  $$('[data-meta]').forEach(b => b.onclick = ev => { ev.preventDefault(); App.E.open.om = true; App.go('#/tegn'); });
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
  page.innerHTML = App.header({icon:'doc', title:'Processen i ord', tip:'Den samme proces som tekst. God til nye kolleger, til en vejledning eller til dem, der ikke læser diagrammer.',
    acts:`<button class="btn icb" id="ocopy" data-tip="Kopiér som tekst">${ic('copy')}</button><button class="btn pri" id="oprint">${ic('print')}Udskriv / PDF</button>`}) +
    `<div class="doc nar"><div class="doc-head"><span class="logo-mark">BP</span><div><h2>${esc(p.name)}</h2><div class="muted small">Procesbeskrivelse · version ${esc(p.version)} · ${esc(p.status)} · ${App.fdate(p.updated)}</div></div></div>
      <table class="meta-t"><tr><th>Ejer</th><td>${esc(p.owner) || '<span class="muted">Ikke angivet</span>'}</td></tr><tr><th>Formål</th><td>${esc(p.purpose) || '<span class="muted">Ikke angivet</span>'}</td></tr><tr><th>Roller</th><td>${lanes.map(l => esc(l.name)).join(', ')}</td></tr><tr><th>Arbejdstid</th><td>ca. ${App.fh(totalH(p))} i alt, hvis alle opgaver udføres én gang</td></tr></table>
      <h3>Diagram</h3><div class="nar-d">${App.svg(p, {fit:true, idp:'n', order:N.num, tips:true})}</div>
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
  App.mark(p, 'roles');
  const N = App.narrative(p); const ts = N.steps.filter(s => ['task','sub'].includes(s.n.type));
  const cell = (n, l) => { if(n.lane === l.id) return 'U'; if(n.raci.a === l.id) return 'G'; if(n.raci.c.includes(l.id)) return 'H'; if(n.raci.i.includes(l.id)) return 'O'; return ''; };
  const load = p.lanes.map(l => ({l, n:ts.filter(s => s.n.lane === l.id).length, h:ts.filter(s => s.n.lane === l.id).reduce((a, s) => a + App.toHours(s.n), 0), inv:ts.filter(s => cell(s.n, l)).length}));
  const maxH = Math.max(0.01, ...load.map(x => x.h));
  page.innerHTML = App.header({icon:'users', title:'Roller og ansvar', tip:'Klik på en celle for at skifte mellem høres, orienteres og godkender. Den, der udfører, er altid rollen i banen.'}) +
    `<div class="raci-leg"><span data-tip="Gør arbejdet (Responsible)"><b class="rc U">U</b>Udfører</span><span data-tip="Har det endelige ansvar og siger god for resultatet (Accountable)"><b class="rc G">G</b>Godkender</span><span data-tip="Bliver spurgt, før opgaven løses (Consulted)"><b class="rc H">H</b>Høres</span><span data-tip="Får besked bagefter (Informed)"><b class="rc O">O</b>Orienteres</span></div>
    <div class="tbl-wrap"><table class="tbl raci"><thead><tr><th class="nosort">Opgave</th>${p.lanes.map(l => `<th class="nosort c">${esc(l.name)}</th>`).join('')}</tr></thead><tbody>
    ${ts.length ? ts.map(s => `<tr><td class="t">${s.no}. ${esc(s.n.name || 'Opgave uden navn')}</td>${p.lanes.map(l => { const v = cell(s.n, l); return `<td class="c"><button class="rc ${v}${v === 'U' ? ' lock' : ''}" data-n="${s.n.id}" data-l="${l.id}" title="${v === 'U' ? 'Udfører (flyt opgaven til en anden bane for at ændre)' : 'Klik for at skifte'}">${v || '·'}</button></td>`; }).join('')}</tr>`).join('') : `<tr><td colspan="${p.lanes.length+1}"><div class="empty">Ingen opgaver endnu.</div></td></tr>`}
    </tbody></table></div>
    <div class="sec"><div class="cards c3">${load.map(x => `<div class="card lcard"><div class="card-h">${ic('users')}<h3>${esc(x.l.name)}</h3></div><div class="lst"><span data-tip="Opgaver, rollen selv udfører">${ic('list')}<b>${x.n}</b></span><span data-tip="Opgaver, rollen er involveret i (udfører, godkender, høres eller orienteres)">${ic('link')}<b>${x.inv}</b></span><span data-tip="Arbejdstid pr. sag">${ic('clock')}<b>${App.fh(x.h)}</b></span></div><div class="bar"><i style="width:${Math.round(x.h / maxH * 100)}%"></i></div></div>`).join('')}</div></div>`;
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
App.saveVersion = (p, note) => { p.version = bump(p.version); snapshot(p, note); App.log(p, `Version ${p.version} gemt${note ? ': ' + note : ''}`); App.save(); };
App.views.versioner = (page, r, p) => {
  const SI = {Kladde:'edit', 'Til godkendelse':'clock', Godkendt:'check'};
  page.innerHTML = App.header({icon:'layers', title:'Versioner og status', tip:'Gem en version, når processen er klar til at blive vist for andre. Så kan I altid se, hvad der er ændret, og gå tilbage.'}) +
    `<div class="cards c2"><div class="card"><div class="card-h">${ic('tag')}<h3>Status</h3><span class="more mono">v${esc(p.version)}</span></div>
      <div class="stflow">${STATUS.slice(0, 3).map((s, i) => `<button class="stb${p.status === s ? ' on' : ''}${STATUS.indexOf(p.status) > i && p.status !== 'Udgået' ? ' done' : ''}" data-s="${s}"${s === 'Godkendt' ? ` data-tip="Godkendelse gør den til version ${bump(p.version, true)}"` : ''}><span>${ic(SI[s])}</span>${s}</button>`).join(`<i>${ic('chev')}</i>`)}
      <button class="btn icb ghost" data-s="Udgået" data-tip="Markér som udgået">${ic('x')}</button></div></div>
      <div class="card"><div class="card-h">${ic('layers')}<h3>Gem version</h3></div><div class="vsave"><input class="in" id="vnote" placeholder="Hvad er ændret?"><button class="btn pri" id="vsave">${ic('plus')}v${bump(p.version)}</button></div></div></div>
    <div class="cards c2 sec"><div class="card"><div class="card-h">${ic('clock')}<h3>Versioner</h3></div>
      ${(p.versions || []).length ? `<div class="list">${p.versions.map(v => `<div class="li"><span class="ref">v${esc(v.v)}</span><div class="grow"><b>${esc(v.note || 'Uden kommentar')}</b><div class="small muted">${App.ftime(v.t)} · ${esc(v.status)}</div></div><button class="btn sm icb" data-see="${v.id}" data-tip="Se versionen">${ic('search')}</button><button class="btn sm icb" data-res="${v.id}" data-tip="Gendan versionen">${ic('undo')}</button></div>`).join('')}</div>` : `<div class="empty">${ic('layers')}</div>`}</div>
      <div class="card"><div class="card-h">${ic('list')}<h3>Aktivitet</h3></div><div class="act">${(p.log || []).slice(0, 30).map(l => `<time>${App.ftime(l.t)}</time><span>${esc(l.txt)}</span>`).join('') || '<span class="muted">Ingen aktivitet endnu.</span>'}</div></div></div>`;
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
    page.innerHTML = App.header({icon:'link', title:esc(p.name), tip:'Nogen har delt denne proces med dig. Den bliver først gemt, når du tilføjer den.',
      acts:`<button class="btn" id="dno">Nej tak</button><button class="btn pri" id="dyes">${ic('plus')}Tilføj</button>`}) + `<div class="card simd">${App.svg(p, {idp:'dl', meta:true, tips:true})}</div>`;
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
  const tile = (id, icon, title, fmt, tip, pri) => `<button class="xtile${pri ? ' pri' : ''}" id="${id}" data-tip="${esc(tip)}"><span class="xic">${ic(icon)}</span><b>${title}</b><small>${fmt}</small></button>`;
  page.innerHTML = App.header({icon:'download', title:'Del og eksportér', tip:'Klik på en flise. Hold musen over den for at se, hvad du får.'}) +
    `<div class="xgrid">
      ${tile('xlink', 'link', 'Link', 'Send til en kollega', 'Hele processen pakkes ned i et link. Den, der åbner det, kan se processen og tilføje den til sine egne. Intet sendes til en server.', true)}
      ${tile('xbpmn', 'code', 'BPMN-fil', '.bpmn', 'Standardformatet BPMN 2.0 med roller, pile og placering. Kan åbnes i andre BPMN-værktøjer, fx Camunda Modeler og bpmn.io.', true)}
      ${tile('xpng', 'image', 'Billede', '.png', 'Til PowerPoint, Word, intranet eller en mail. I høj opløsning.')}
      ${tile('xsvg', 'image', 'Vektor', '.svg', 'Skarpt i alle størrelser. Godt til plakater og trykte vejledninger.')}
      ${tile('xprint', 'print', 'Udskriv', 'PDF / papir', 'Diagrammet på én side. Vælg "Gem som PDF" i udskriftsvinduet for at få en PDF.')}
      ${tile('xword', 'doc', 'I ord', 'Vejledning', 'En trin-for-trin beskrivelse med roller, systemer og tid.')}
      ${tile('xjson', 'lock', 'Backup', `${S().procs.length} processer`, 'Alt ligger kun i denne browser. Tag en backup, før du rydder browseren eller skifter computer.')}
      ${tile('ximp', 'upload', 'Indlæs', '.bpmn / .json', 'En BPMN-fil fra et andet værktøj eller en backup fra dette system.')}
    </div>
    <details class="card sec xmld"><summary>${ic('code')}Se BPMN-koden${ic('chevd', 'chv')}</summary><pre class="xml">${esc(App.toXML(p).split('\n').slice(0, 26).join('\n'))}\n…</pre></details>
    <div id="printarea" class="printarea"></div>`;
  $('#xbpmn').onclick = () => { App.mark(p, 'shared'); App.download(fn + '.bpmn', App.toXML(p), 'application/xml'); App.toast('BPMN-filen er hentet', 'download'); };
  $('#xsvg').onclick = () => App.mark(p, 'shared') || App.download(fn + '.svg', svgFile(p), 'image/svg+xml');
  $('#xpng').onclick = () => App.mark(p, 'shared') || pngBlob(p).then(b => App.download(fn + '.png', b), () => App.toast('Billedet kunne ikke laves i denne browser', 'alert'));
  $('#xjson').onclick = () => App.download('procesvaerktoej-backup-' + new Date().toISOString().slice(0, 10) + '.json', JSON.stringify({app:'RUC BPMN', saved:new Date().toISOString(), procs:S().procs}, null, 1), 'application/json');
  $('#ximp').onclick = App.importFile;
  $('#xword').onclick = () => App.go('#/ord');
  $('#xprint').onclick = () => { $('#printarea').innerHTML = `<h2>${esc(p.name)}</h2><div class="muted small">Version ${esc(p.version)} · ${esc(p.status)}${p.owner ? ' · Ejer: ' + esc(p.owner) : ''}</div>` + App.svg(p, {fit:true, idp:'pr', meta:true}); document.body.classList.add('print-dia'); window.print(); setTimeout(() => document.body.classList.remove('print-dia'), 500); };
  $('#xlink').onclick = async () => {
    const url = await App.shareLink(p);
    const done = () => { App.mark(p, 'shared'); App.toast('Linket er kopieret. Send det til en kollega.', 'copy'); };
    (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(done, () => App.modal({title:'Kopiér linket', icon:'arrowr', body:`<textarea class="in" rows="5" onclick="this.select()">${esc(url)}</textarea><p class="small muted" style="margin:0">Linket er ${url.length} tegn langt.</p>`}));
  };
};

/* ======================= SYMBOLGUIDE ======================= */
App.titles.hjaelp = 'Symboler';
App.views.hjaelp = page => {
  const ex = {start:'Ansøgning modtaget', task:'Vurdér ansøgning', xor:'Er ansøgningen komplet?', and:'Bestil computer og opret konti på samme tid', timer:'Vent 14 dage', msg:'Svar fra ansøger', end:'Ansøgning afgjort', sub:'Ansættelsesproces', doc:'Ansøgningsskema', note:'Gælder kun for ph.d.-ansøgninger'};
  const SY = App.TORDER.map(t => ({k:t, icon:App.palIcon(t), plain:T[t].plain, off:T[t].bpmn + ' · ' + T[t].en, help:T[t].help, ex:ex[t]}));
  SY.push({k:'pil', icon:'<svg viewBox="0 0 40 30" class="pal-svg"><path d="M4 15h28" stroke="#2C2C2C" stroke-width="1.8"/><path d="M30 10l7 5-7 5z" fill="#2C2C2C"/></svg>', plain:'Pil', off:'Sekvensflow · Sequence Flow', help:'Viser rækkefølgen. Pilen peger på det, der sker bagefter. Efter et valg skriver du svaret på pilen.', ex:'Ja / Nej'});
  SY.push({k:'bane', icon:'<svg viewBox="0 0 40 30" class="pal-svg"><rect x="3" y="4" width="34" height="22" fill="#fff" stroke="#2C2C2C"/><rect x="3" y="4" width="7" height="22" fill="#EEF5F1" stroke="#2C2C2C"/><path d="M3 15h34" stroke="#2C2C2C"/></svg>', plain:'Bane', off:'Svømmebane · Lane / Pool', help:'Hver vandret bane er en rolle. Alt, der står i banen, gøres af den rolle. Hele rammen er processen.', ex:'Studieservice'});
  const rules = [['play', 'Én start', 'Én start og mindst én slutning. Gerne flere slutninger, fx "Godkendt" og "Afvist".'], ['edit', 'Udsagnsord + ting', 'Opgaver hedder "Godkend ansøgning", ikke "Godkendelse".'], ['help', 'Valg er spørgsmål', '"Er ansøgningen komplet?" Skriv svaret på hver pil.'], ['users', 'Roller, ikke navne', 'En bane er en rolle, ikke en person. Så holder diagrammet, når folk skifter job.'], ['arrowr', 'Venstre mod højre', 'Læs fra venstre mod højre. Brug "Ryd op", hvis tegningen bliver rodet.'], ['fit', 'Én side', 'Bliver processen for stor, så lav en delproces.']];
  const keys = [['Dobbeltklik', 'Skriv tekst, eller lav en ny opgave'], ['Enter', 'Skriv i det valgte'], ['Delete', 'Slet det valgte'], ['Ctrl + Z', 'Fortryd'], ['Ctrl + Y', 'Gentag'], ['Piletaster', 'Flyt det valgte'], ['Ctrl + hjul', 'Zoom'], ['Træk i baggrunden', 'Flyt rundt']];
  const gloss = [['Proces','Process','En fast måde at nå et resultat på, fra noget sætter i gang, til det er færdigt.'],['Rolle / bane','Lane','En funktion, der udfører en del af processen.'],['Pulje','Pool','Rammen om hele processen.'],['Begivenhed','Event','Noget, der sker: en start, en pause eller en slutning. Tegnes som en cirkel.'],['Aktivitet','Activity / Task','Noget, der bliver gjort. Tegnes som en kasse med runde hjørner.'],['Gateway','Gateway','Et sted, hvor processen deler sig eller samles. Tegnes som en rombe.'],['Sekvensflow','Sequence Flow','Pilen, der viser rækkefølgen.'],['Overdragelse','Hand-off','Når arbejdet går fra én rolle til en anden.'],['Sag','Token / Instance','Ét konkret forløb gennem processen, fx én bestemt ansøgning.'],['RACI','RACI','Udfører, godkender, høres og orienteres for hver opgave.']];
  page.innerHTML = App.header({icon:'book', title:'Symboler', tip:'BPMN er et fælles tegnesprog for processer. Klik på et symbol for at se, hvad det betyder. Du behøver kun de fem markerede for at komme langt.'}) +
    `<div class="symw"><div class="symt">${SY.map(x => `<button class="symb${['start','task','xor','and','end'].includes(x.k) ? ' core' : ''}" data-sy="${x.k}">${x.icon}<b>${x.plain}</b></button>`).join('')}</div><div class="card symd" id="symd"></div></div>
    <div class="sec rules">${rules.map(([i, t, d]) => `<span class="rule" data-tip="${esc(d)}">${ic(i)}<b>${t}</b></span>`).join('')}</div>
    <div class="sec hd"><details class="card"><summary>${ic('cog')}Genveje${ic('chevd', 'chv')}</summary><div class="kv keys">${keys.map(([k, v]) => `<span><kbd>${k}</kbd></span><b>${v}</b>`).join('')}</div></details>
      <details class="card"><summary>${ic('list')}Ordliste${ic('chevd', 'chv')}</summary><div class="gloss">${gloss.map(([a, b, c]) => `<div><b>${a}</b><i>${b}</i><br><span class="small muted">${c}</span></div>`).join('')}</div></details></div>`;
  const show = k => { const x = SY.find(y => y.k === k); $$('.symb').forEach(b => b.classList.toggle('on', b.dataset.sy === k));
    $('#symd').innerHTML = `<div class="symd-ic">${x.icon}</div><h2>${x.plain}</h2><div class="mono small muted">${x.off}</div><p>${esc(x.help)}</p><div class="symd-ex">${ic('bulb')}<i>${esc(x.ex)}</i></div>`; };
  $$('.symb').forEach(b => { b.onclick = () => show(b.dataset.sy); b.onmouseenter = () => show(b.dataset.sy); });
  show('task');
};

/* ======================= VELKOMMEN ======================= */
App.titles.velkommen = 'Sådan virker det';
App.views.velkommen = page => {
  S().seen = true; App.save(true);
  const ex = App.fromTemplate('sup');
  const feats = [['pen','Tegn','tegn','Træk symboler ind, forbind dem med pile, og skriv direkte i diagrammet.'], ['play','Afspil','afspil','Følg en sag trin for trin og find huller, før processen tages i brug.'], ['shield','Tjek','tjek','Fejl og råd i almindeligt sprog. Klik, og systemet viser, hvor problemet er.'], ['doc','I ord','ord','Diagrammet bliver automatisk til en trin-for-trin vejledning.'], ['users','Roller','roller','RACI-skema og belastning pr. rolle, direkte fra diagrammet.'], ['layers','Versioner','versioner','Kladde, til godkendelse, godkendt. Gem versioner og gå tilbage.'], ['download','Del','eksport','Link, billede, udskrift og standardfiler i BPMN 2.0.'], ['book','Symboler','hjaelp','De ti symboler forklaret i almindelige ord.']];
  page.innerHTML = `<div class="hero"><div><h1>Tegn jeres processer, så alle kan forstå dem</h1>
    <p>BPMN uden at kunne BPMN.</p>
    <div class="btns"><button class="btn pri" id="wg">${ic('bulb')}Byg med spørgsmål</button><button class="btn out" id="we">${ic('play')}Se et eksempel</button></div></div>
    <div class="hero-d">${App.svg(ex, {fit:true, idp:'w', margin:8})}</div></div>
    <div class="starts sec">
      <button class="wstart" id="w1" data-tip="Skriv trinnene som en liste. Diagrammet tegner sig selv, mens du skriver.">${ic('bulb')}<b>Svar på spørgsmål</b></button>
      <button class="wstart" id="w2" data-tip="Fire færdige processer fra en uddannelsesinstitution, som du kan rette til.">${ic('copy')}<b>Brug en skabelon</b></button>
      <button class="wstart" id="w3" data-tip="Et tomt tegnebræt med ti symboler i almindelige ord.">${ic('pen')}<b>Tegn selv</b></button></div>
    <div class="feats sec">${feats.map(([i, t, v, d]) => `<button class="feat" data-go="${v}" data-tip="${esc(d)}">${ic(i)}<b>${t}</b></button>`).join('')}</div>
    <div class="priv sec">${ic('lock')}Gemmes kun i din browser</div>`;
  const open = v => { const p = S().procs.find(x => x.example) || S().procs[0]; if(p){ S().cur = p.id; App.save(true); App.go('#/' + v); } else App.newProcDialog(); };
  $('#wg').onclick = $('#w1').onclick = App.startGuide;
  $('#we').onclick = () => open('afspil');
  $('#w2').onclick = App.newProcDialog; $('#w3').onclick = App.blankDialog;
  $$('[data-go]').forEach(b => b.onclick = () => b.dataset.go === 'hjaelp' ? App.go('#/hjaelp') : open(b.dataset.go));
};
})();

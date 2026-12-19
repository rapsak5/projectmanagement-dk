/* PRINCE2 Projektstyring: processer, styregruppe, fremdrift, rapporter, projekter, hjælp, indstillinger */
(function(){
'use strict';
const {ic, esc, nl, fd, fds, kr, tkr, today, days, addDays, num, uid, $, $$} = App;
const V = App.views, T = App.titles;
const stageName = (p, id) => (App.stage(p, id)||{}).name || '·';
const hasRole = (p, r) => p.people.some(x => x.role === r && x.name);
const filled = v => String(v||'').trim().length > 3;
const rep = (p, t, sid) => p.reports.some(x => x.type === t && (!sid || x.stageId === sid));
const dec = (p, k) => p.decisions.some(d => d.k === k && d.approved);

/* ================= de 7 processer ================= */
const PROC = App.PROC = [
  {c:'SU', l:'Opstart af et projekt', en:'Starting up a project', who:'Executive og projektleder', why:'Sikrer, at forudsætningerne for at igangsætte initieringen er på plats: Er projektet levedygtigt og værd at bruge tid på?',
    out:['Projektbeskrivelse','Overordnet business case','Plan for initieringsfasen','Erfaringslog'],
    acts:[
      ['Udpeg Executive og projektleder', p => hasRole(p,'executive') && hasRole(p,'pm'), '#/organisation'],
      ['Registrér erfaringer fra tidligere projekter', p => p.lessons.length > 0, '#/erfaringer'],
      ['Udpeg og design projektledelsesteamet', p => hasRole(p,'senioruser') && hasRole(p,'seniorsupplier'), '#/organisation'],
      ['Udarbejd den overordnede business case', p => filled(p.bc.reasons), '#/business'],
      ['Vælg projekttilgang og saml projektbeskrivelsen', p => filled(p.objectives) && filled(p.scope), '#/pid'],
      ['Planlæg initieringsfasen', p => !!(p.stages[0] && p.stages[0].start && p.stages[0].end), '#/planer']
    ]},
  {c:'DP', l:'Styring af et projekt', en:'Directing a project', who:'Styregruppen', why:'Styregruppen træffer de vigtige beslutninger og har det samlede ansvar, mens projektlederen styrer i hverdagen. Ledelse ved undtagelse.',
    out:['Godkendelser','Ad hoc-retning','Projektets tolerancer til projektlederen'],
    acts:[
      ['Godkend initiering', p => dec(p,'initiering'), '#/styregruppe'],
      ['Godkend projektet', p => dec(p,'projekt'), '#/styregruppe'],
      ['Godkend en fase- eller undtagelsesplan', p => dec(p,'fase') || dec(p,'undtagelse'), '#/styregruppe'],
      ['Giv ad hoc-retning', p => p.decisions.some(d => d.k === 'adhoc'), '#/styregruppe'],
      ['Godkend projektafslutning', p => dec(p,'afslutning'), '#/styregruppe']
    ]},
  {c:'IP', l:'Initiering af et projekt', en:'Initiating a project', who:'Projektleder', why:'Lægger et solidt fundament: Alle forstår, hvad der skal leveres, hvorfor, hvordan og til hvilken pris, før de store investeringer foretages.',
    out:['Projektinitieringsdokumentation (PID)','Projektplan','Detaljeret business case','Styringstilgange','Registre'],
    acts:[
      ['Aftal tilgang til risikostyring', p => filled(p.approaches.risk), '#/pid'],
      ['Aftal tilgang til issue- og ændringsstyring', p => filled(p.approaches.change), '#/pid'],
      ['Aftal tilgang til kvalitetsstyring', p => filled(p.approaches.quality), '#/pid'],
      ['Aftal kommunikationstilgang', p => filled(p.approaches.comm), '#/pid'],
      ['Etablér projektkontroller og tolerancer', p => num(p.tol.timeDays) > 0 && num(p.tol.costPct) > 0, '#/indstillinger'],
      ['Lav projektplanen', p => p.stages.length > 1 && p.stages.every(s => s.start && s.end && num(s.budget) > 0), '#/planer'],
      ['Forfin business casen med gevinster og investeringsanalyse', p => p.benefits.length > 0 && p.bc.appraisal.length > 1, '#/business'],
      ['Saml projektinitieringsdokumentationen (PID)', p => rep(p,'pid'), '#/pid']
    ]},
  {c:'CS', l:'Styring af en fase', en:'Controlling a stage', who:'Projektleder', why:'Den daglige styring: arbejde tildeles og følges op, issues og risici håndteres, og styregruppen holdes orienteret, så fasen holdes inden for tolerancerne.',
    out:['Arbejdspakker','Fremdriftsrapporter','Issue- og risikoregister','Undtagelsesrapport ved behov'],
    acts:[
      ['Autorisér arbejdspakker', p => { const s = App.activeStage(p); return !!s && p.wps.some(w => w.stageId === s.id); }, '#/arbejdspakker'],
      ['Gennemgå arbejdspakkernes status', p => p.wps.some(w => w.status === 'I gang' || num(w.progress) > 0), '#/arbejdspakker'],
      ['Modtag færdige arbejdspakker', p => { const s = App.activeStage(p); return !!s && p.wps.some(w => w.stageId === s.id && w.status === 'Accepteret'); }, '#/arbejdspakker'],
      ['Registrér og vurdér issues og risici', p => p.issues.length > 0 && p.risks.length > 0, '#/issues'],
      ['Rapportér fremdrift til styregruppen', p => { const s = App.activeStage(p); return !!s && rep(p, 'highlight', s.id); }, '#/fremdrift'],
      ['Eskalér issues og risici uden for tolerance', p => App.exceptions(p).length === 0 || (App.activeStage(p) && rep(p, 'exception', App.activeStage(p).id)), '#/fremdrift'],
      ['Tag korrigerende handlinger', null, '#/dagbog']
    ]},
  {c:'MP', l:'Styring af produktleverance', en:'Managing product delivery', who:'Teamleder', why:'Kontrollerer forbindelsen mellem projektleder og teamleder: Arbejdet accepteres, udføres og leveres efter aftalen.',
    out:['Teamplan','Statusrapporter (checkpoint)','Godkendte produkter'],
    acts:[
      ['Acceptér en arbejdspakke', p => p.wps.some(w => w.status !== 'Autoriseret'), '#/arbejdspakker'],
      ['Udfør arbejdspakken og send statusrapporter', p => rep(p, 'checkpoint'), '#/fremdrift'],
      ['Lever arbejdspakken', p => p.wps.some(w => ['Leveret','Accepteret'].includes(w.status)), '#/arbejdspakker']
    ]},
  {c:'SB', l:'Styring af en faseovergang', en:'Managing a stage boundary', who:'Projektleder', why:'Giver styregruppen overblik over fasen, en opdateret business case og planen for næste fase, så den kan beslutte, om projektet skal fortsætte.',
    out:['Faseafslutningsrapport','Faseplan for næste fase','Opdateret business case','Undtagelsesplan ved behov'],
    acts:[
      ['Planlæg næste fase', p => { const s = App.activeStage(p); const n = s && p.stages[p.stages.indexOf(s)+1]; return !!n && filled(n.objective) && num(n.budget) > 0; }, '#/planer'],
      ['Opdatér projektplanen', null, '#/planer'],
      ['Opdatér business casen', p => !!p.bc.lastReviewed && (!App.activeStage(p) || p.bc.lastReviewed >= App.activeStage(p).start), '#/business'],
      ['Rapportér faseafslutning', p => { const s = App.activeStage(p); return !!s && rep(p, 'endstage', s.id); }, '#/fremdrift'],
      ['Udarbejd undtagelsesplan (kun ved undtagelse)', null, '#/fremdrift']
    ]},
  {c:'CP', l:'Afslutning af et projekt', en:'Closing a project', who:'Projektleder', why:'Et fast punkt, hvor det bekræftes, at slutproduktet er accepteret, at målene er nået, og at ansvaret for gevinsterne overdrages.',
    out:['Slutrapport','Erfaringsrapport','Plan for gevinstopfølgning'],
    acts:[
      ['Forbered planlagt afslutning: alle produkter godkendt', p => p.products.length > 0 && p.products.every(x => x.status === 'Godkendt'), '#/produkter'],
      ['Overdrag produkter til drift', null, '#/produkter'],
      ['Evaluér projektet: slutrapport', p => rep(p, 'endproject'), '#/fremdrift'],
      ['Evaluér projektet: erfaringsrapport', p => rep(p, 'lessons'), '#/erfaringer'],
      ['Anbefal projektafslutning til styregruppen', p => !!(p.requested && p.requested.k === 'afslutning') || p.phase === 'closed', '#/styregruppe']
    ]}
];
const procProg = (p, P) => { const n = P.acts.length; const d = P.acts.filter((a,i) => a[1] ? a[1](p) : p.checks[P.c+i]).length; return {d, n, pct:Math.round(d/n*100)}; };
const PH_ORDER = ['su','ip','cs','sb','cp','closed'];
const procState = (p, c) => {
  const ph = p.phase, i = PH_ORDER.indexOf(ph);
  const now = {SU:ph==='su', IP:ph==='ip', CS:ph==='cs', MP:ph==='cs', SB:ph==='sb', CP:ph==='cp', DP:!!p.requested}[c];
  const done = {SU:i>0, IP:i>1, CS:ph==='closed', MP:ph==='closed', SB:ph==='closed', CP:ph==='closed', DP:ph==='closed'}[c];
  return now ? 'now' : done ? 'done' : '';
};

/* ================= handlinger: projektleder anmoder, styregruppen beslutter ================= */
const REQ = {
  initiering:{l:'Godkend initiering', s:'Projektbeskrivelsen og planen for initieringsfasen er klar til styregruppen.'},
  projekt:{l:'Godkend projektet', s:'PID, projektplan og business case er klar. Godkendelse sætter første leverancefase i gang.'},
  fase:{l:'Godkend faseplan for næste fase', s:'Faseafslutningsrapport, opdateret business case og plan for næste fase er klar.'},
  undtagelse:{l:'Godkend undtagelsesplan', s:'Fasen er uden for tolerance. Undtagelsesrapporten indeholder muligheder og en anbefaling.'},
  afslutning:{l:'Godkend projektafslutning', s:'Slutrapport og erfaringsrapport er klar, og produkterne er overdraget.'}
};
App.request = k => {
  const p = App.P(); p.requested = {k, l:REQ[k].l, s:REQ[k].s, date:today(), by:App.state().user};
  App.log('Anmodede styregruppen: ' + REQ[k].l); App.save(); App.toast('Anmodningen er sendt til styregruppen'); App.render();
};
App.startBoundary = () => { const p = App.P(); p.phase = 'sb'; App.log('Faseovergang påbegyndt (SB)'); App.save(); App.toast('Faseovergangen er startet'); App.go('#/proces/SB'); };
App.startClosing = () => { const p = App.P(); p.phase = 'cp'; App.log('Afslutning påbegyndt (CP)'); App.save(); App.toast('Projektafslutningen er startet'); App.go('#/proces/CP'); };
App.decide = (ok, comment) => {
  const p = App.P(), rq = p.requested; if(!rq) return;
  const s = App.activeStage(p), i = s ? p.stages.indexOf(s) : -1, exec = (App.personByRole(p, 'executive')||{}).name || 'Executive';
  if(ok){
    if(rq.k === 'initiering'){ p.phase = 'ip'; if(p.stages[0]) p.stages[0].status = 'Aktiv'; }
    if(rq.k === 'projekt' || rq.k === 'fase'){
      if(s){ s.status = 'Afsluttet'; s.progress = 100; if(s.forecast !== '' && s.forecast != null && !num(s.actual)) s.actual = s.forecast; }
      const n = p.stages[i+1]; if(n){ n.status = 'Aktiv'; p.phase = 'cs'; } else p.phase = 'cp';
    }
    if(rq.k === 'undtagelse' && s){ if(s.forecastEnd && s.forecastEnd > s.end){ const dl = days(s.end, s.forecastEnd); p.stages.slice(i+1).forEach(x => { if(x.start) x.start = addDays(x.start, dl); if(x.end) x.end = addDays(x.end, dl); }); } if(s.forecastEnd) s.end = s.forecastEnd; if(s.forecast !== '' && s.forecast != null) s.budget = s.forecast; s.forecast = ''; s.forecastEnd = ''; }
    if(rq.k === 'afslutning'){ p.stages.forEach(x => { if(x.status === 'Aktiv'){ x.status = 'Afsluttet'; x.progress = 100; } }); p.phase = 'closed'; }
  }
  p.decisions.unshift({id:uid(), date:today(), k:rq.k, l:rq.l, approved:ok, comment, by:exec});
  App.log(`Styregruppen ${ok ? 'godkendte' : 'afviste'}: ${rq.l}`);
  p.requested = null; App.save(); App.toast(ok ? 'Beslutningen er registreret: godkendt' : 'Beslutningen er registreret: sendt tilbage', ok ? 'check' : 'x'); App.render();
};
const pmActions = p => {
  const s = App.activeStage(p), last = s && p.stages.indexOf(s) === p.stages.length-1, ex = App.exceptions(p).length > 0;
  if(p.requested) return `<span class="pill a">Afventer styregruppen: ${esc(p.requested.l)}</span>`;
  const b = (fn, l, cls, icn) => `<button class="btn ${cls||''}" data-act="${fn}">${ic(icn||'arrowr')}${l}</button>`;
  switch(p.phase){
    case 'su': return b('req:initiering', 'Anmod om godkendelse af initiering', 'pri', 'landmark');
    case 'ip': return b('req:projekt', 'Anmod om godkendelse af projektet', 'pri', 'landmark');
    case 'cs': return (ex ? b('req:undtagelse', 'Anmod om godkendelse af undtagelsesplan', 'pri', 'alert') : '') + (last ? b('closing', 'Start afslutning (CP)', ex ? '' : 'pri', 'flag') : b('boundary', 'Start faseovergang (SB)', ex ? '' : 'pri', 'arrowr'));
    case 'sb': return b('req:fase', 'Anmod om godkendelse af næste fase', 'pri', 'landmark') + b('back', 'Tilbage til fasen', '', 'arrowl');
    case 'cp': return b('req:afslutning', 'Anmod om godkendelse af afslutning', 'pri', 'landmark');
    default: return '<span class="pill d">Projektet er lukket</span>';
  }
};
const bindActs = el => $$('[data-act]', el).forEach(b => b.onclick = () => { const a = b.dataset.act;
  if(a.startsWith('req:')) App.request(a.slice(4)); if(a === 'boundary') App.startBoundary(); if(a === 'closing') App.startClosing();
  if(a === 'back'){ const p = App.P(); p.phase = 'cs'; App.save(); App.render(); } });

/* ================= procesmodel ================= */
T.proces = 'Procesmodel';
V.proces = (el, r, p) => {
  const cur = App.PHASES[p.phase].proc || 'CP';
  const sel = (r.id && PROC.find(x => x.c === r.id.toUpperCase())) ? r.id.toUpperCase() : (p.requested ? 'DP' : cur);
  const box = (c, style) => { const P = PROC.find(x => x.c === c), st = procState(p, c), pr = procProg(p, P);
    return `<div class="proc ${st} ${sel===c?'sel':''}" data-c="${c}" style="${style||''}"><span class="code">${c}</span><b>${P.l}</b><small>${P.en}</small><div class="prog"><i style="width:${pr.pct}%"></i></div></div>`; };
  const P = PROC.find(x => x.c === sel), pr = procProg(p, P);
  el.innerHTML = App.header({title:'Procesmodel', proc:App.PHASES[p.phase].code + ' · ' + App.PHASES[p.phase].l, sub:'De 7 PRINCE2-processer. Klik på en proces for at se aktiviteterne. Afkrydsningen sker automatisk, når registrene indeholder det, aktiviteten kræver.',
      acts:pmActions(p)}) +
    `<div class="pmap"><div class="pmap-grid">
      <div class="lane">Styring<br>styregruppe</div><div></div>${box('DP', 'grid-column:3/8')}
      <div class="lane">Ledelse<br>projektleder</div>${box('SU')}${box('IP')}${box('CS', 'grid-column:4/6')}${box('SB')}${box('CP')}
      <div class="lane">Levering<br>teams</div><div></div><div></div>${box('MP', 'grid-column:4/6')}<div></div><div></div>
    </div></div>
    <div class="sec cards c2" style="align-items:start">
      <div class="card"><div class="card-h"><span class="pchip">${P.c}</span><h3>${P.l}</h3><span class="more" style="cursor:default">${pr.d}/${pr.n} aktiviteter</span></div>
        <p class="muted small" style="margin-top:-6px">${P.why}</p>
        <div class="checks">${P.acts.map((a,i) => { const auto = !!a[1], ok = auto ? a[1](p) : !!p.checks[P.c+i];
          return `<label class="chk ${ok?'done':''}"><input type="checkbox" ${ok?'checked':''} ${auto?'disabled':''} data-chk="${P.c+i}"><span>${a[0]}</span><span class="auto">${auto ? 'AUTO' : 'MANUEL'}</span><a href="${a[2]}" class="small" style="white-space:nowrap" onclick="event.stopPropagation()">Åbn ${ic('chev')}</a></label>`; }).join('')}</div></div>
      <div style="display:grid;gap:16px">
        <div class="card"><div class="card-h">${ic('users')}<h3>Ansvarlig</h3></div><p style="margin:0">${P.who}</p></div>
        <div class="card"><div class="card-h">${ic('doc')}<h3>Ledelsesprodukter</h3></div><div class="list">${P.out.map(o => `<div class="li">${ic('check')}<div class="grow">${o}</div></div>`).join('')}</div></div>
        <div class="card"><div class="card-h">${ic('flag')}<h3>Næste skridt</h3></div><div style="display:flex;gap:8px;flex-wrap:wrap">${pmActions(p)}</div></div>
      </div>
    </div>`;
  $$('.proc', el).forEach(b => b.onclick = () => App.go('#/proces/' + b.dataset.c));
  $$('[data-chk]', el).forEach(c => c.onchange = () => { p.checks[c.dataset.chk] = c.checked; App.save(); App.render(); });
  bindActs(el);
};

/* ================= styregruppe ================= */
T.styregruppe = 'Styregruppe';
V.styregruppe = (el, r, p) => {
  const board = p.people.filter(x => App.ROLES[x.role] && App.ROLES[x.role].board), can = App.isBoard(), pend = p.requested;
  el.innerHTML = App.header({title:'Styregruppe', proc:'DP · Styring af et projekt', sub:'Styregruppen leder ved undtagelse. Den godkender ved de faste beslutningspunkter og griber kun ind, når tolerancerne er i fare.'}) +
    (!can ? `<div class="banner a">${ic('lock')}<div>Du ser siden som <b>${esc(App.roleLabel())}</b>. Kun Executive kan træffe styregruppens beslutninger. Skift rolle øverst til højre.</div><button class="btn" id="sg_role">Skift til Executive</button></div>` : '') +
    App.exceptionBanner(p) +
    `<div class="cards c2" style="align-items:start">
      <div class="card"><div class="card-h">${ic('landmark')}<h3>Til beslutning</h3></div>
        ${pend ? `<div style="display:grid;gap:12px"><div><span class="pill a">Afventer</span> <span class="small muted">Anmodet ${fd(pend.date)} af ${esc(pend.by||'projektleder')}</span></div><h2 style="font-size:22px">${esc(pend.l)}</h2><p class="muted" style="margin:0">${esc(pend.s)}</p>
          ${App.guide(boardHint(pend.k))}
          <label class="f">Styregruppens bemærkning<textarea class="in" id="sg_c" rows="3" placeholder="Begrundelse, betingelser eller retning til projektlederen" ${can?'':'disabled'}></textarea></label>
          <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn pri" id="sg_ok" ${can?'':'disabled'}>${ic('check')}Godkend</button><button class="btn danger" id="sg_no" ${can?'':'disabled'}>${ic('x')}Send tilbage</button></div></div>`
        : `<div class="empty">Ingen anmodninger fra projektlederen lige nu.</div><div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap">${pmActions(p)}</div>`}
      </div>
      <div class="card"><div class="card-h">${ic('users')}<h3>Medlemmer</h3><a class="more" href="#/organisation">Organisation ${ic('chev')}</a></div>
        ${board.length ? `<div class="list">${board.map(x => `<div class="li"><div class="grow"><b>${esc(x.name)}</b><div class="small muted">${App.ROLES[x.role].l}${x.unit ? ' · ' + esc(x.unit) : ''}</div></div></div>`).join('')}</div>` : '<div class="empty">Ingen styregruppemedlemmer udpeget.</div>'}
        <div style="margin-top:14px;display:grid;gap:8px"><label class="f">Ad hoc-retning til projektlederen<textarea class="in" id="sg_adhoc" rows="2" placeholder="Rådgivning, retning eller svar på et eskaleret issue" ${can?'':'disabled'}></textarea></label>
        <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" id="sg_adbtn" ${can?'':'disabled'}>${ic('arrowr')}Giv retning</button>${p.phase !== 'closed' ? `<button class="btn danger" id="sg_kill" ${can?'':'disabled'}>${ic('stop')}Luk projektet før tid</button>` : ''}</div></div>
      </div>
    </div>
    <div class="sec">${App.aiCard(p, true)}</div>
    <div class="sec"><h2>Beslutningslog</h2>${p.decisions.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th class="nosort">Dato</th><th class="nosort">Beslutning</th><th class="nosort">Udfald</th><th class="nosort">Bemærkning</th><th class="nosort">Af</th></tr></thead><tbody>${p.decisions.map(d => `<tr style="cursor:default"><td class="small mono">${fds(d.date)}</td><td class="t">${esc(d.l)}</td><td>${d.k === 'adhoc' ? '<span class="pill b">Retning</span>' : d.approved ? '<span class="pill g">Godkendt</span>' : '<span class="pill r">Sendt tilbage</span>'}</td><td class="small">${nl(d.comment||'')}</td><td class="small">${esc(d.by||'')}</td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">Ingen beslutninger endnu.</div>'}</div>`;
  const ro = $('#sg_role', el); if(ro) ro.onclick = () => { App.state().role = 'executive'; App.save(); App.toast('Du ser nu systemet som Executive', 'users'); App.render(); };
  const ok = $('#sg_ok', el); if(ok) ok.onclick = () => App.decide(true, $('#sg_c').value.trim());
  const no = $('#sg_no', el); if(no) no.onclick = () => { const c = $('#sg_c').value.trim(); if(!c){ App.toast('Skriv en begrundelse, når du sender tilbage', 'alert'); $('#sg_c').focus(); return; } App.decide(false, c); };
  $('#sg_adbtn', el).onclick = () => { const t = $('#sg_adhoc').value.trim(); if(!t) return; p.decisions.unshift({id:uid(), date:today(), k:'adhoc', l:'Ad hoc-retning', approved:true, comment:t, by:(App.personByRole(p,'executive')||{}).name || 'Executive'}); App.log('Styregruppen gav ad hoc-retning'); App.save(); App.toast('Retningen er registreret'); App.render(); };
  const kill = $('#sg_kill', el); if(kill) kill.onclick = () => App.confirm('Luk projektet før tid?', 'Projektet afsluttes for tidligt. Projektlederen skal stadig lave en slutrapport og overdrage det, der er nyttigt.', () => { p.requested = null; p.phase = 'cp'; p.decisions.unshift({id:uid(), date:today(), k:'premature', l:'Projektet lukkes før tid', approved:true, comment:'', by:(App.personByRole(p,'executive')||{}).name || 'Executive'}); App.log('Styregruppen besluttede at lukke projektet før tid'); App.save(); App.render(); }, 'Luk projektet');
  bindActs(el); App.bindAi(el, p);
};
const boardHint = k => ({
  initiering:'<b>Tjek:</b> Er projektbeskrivelsen klar, og er der et realistisk grundlag i den overordnede business case? Er planen for initieringen rimelig?',
  projekt:'<b>Tjek:</b> Er PID’en komplet? Er business casen levedygtig, og er projektplanen og tolerancerne acceptable? Godkendelse sætter næste fase i gang.',
  fase:'<b>Tjek:</b> Blev fasen leveret som aftalt? Er business casen stadig levedygtig? Er planen for næste fase og dens tolerancer acceptable?',
  undtagelse:'<b>Tjek:</b> Læs undtagelsesrapporten. Godkendelse gør prognosen til ny baseline for fasen (ny slutdato og nyt budget).',
  afslutning:'<b>Tjek:</b> Er produkterne accepteret og overdraget? Er der en plan for at måle gevinsterne efter projektet?'
}[k] || '');

/* ================= fremdrift og rapporter ================= */
const RT = App.RT = {
  highlight:{l:'Fremdriftsrapport', en:'Highlight report', i:'report', who:'Projektleder til styregruppe'},
  checkpoint:{l:'Statusrapport', en:'Checkpoint report', i:'kanban', who:'Teamleder til projektleder'},
  endstage:{l:'Faseafslutningsrapport', en:'End stage report', i:'flag', who:'Projektleder til styregruppe'},
  exception:{l:'Undtagelsesrapport', en:'Exception report', i:'alert', who:'Projektleder til styregruppe'},
  endproject:{l:'Slutrapport', en:'End project report', i:'check', who:'Projektleder til styregruppe'},
  lessons:{l:'Erfaringsrapport', en:'Lessons report', i:'bulb', who:'Projektleder til styregruppe og organisationen'},
  pid:{l:'Projektinitieringsdokumentation', en:'PID', i:'doc', who:'Projektleder til styregruppe'}
};
T.fremdrift = 'Fremdrift';
V.fremdrift = (el, r, p) => {
  if(r.id){ const x = p.reports.find(y => y.id === r.id); if(x) return reportView(el, x, p); }
  const s = App.activeStage(p), sh = App.stageHealth(p, s), h = App.health(p);
  el.innerHTML = App.header({title:'Tolerancer og rapporter', proc:'Praksis · Fremdrift', sub:'Ledelse ved undtagelse: så længe prognoserne er inden for tolerancerne, rapporterer projektlederen med fremdriftsrapporter. Ellers udløses en undtagelsesrapport.',
      acts:`<button class="btn" id="rp_exp">${ic('download')}Eksportér</button><button class="btn pri" id="rp_new">${ic('plus')}Ny rapport</button>`}) +
    App.exceptionBanner(p).replace('<a class="btn pri" href="#/fremdrift">Til fremdrift</a>', `<button class="btn pri" id="ex_rep">${ic('alert')}Lav undtagelsesrapport</button>`) +
    `<div class="cards c2" style="align-items:start">
      <div class="card"><div class="card-h">${ic('calendar')}<h3>Aktiv fase${s ? ': ' + esc(s.name) : ''}</h3>${s ? `<a class="more" href="#/planer/${s.id}">Faseplan ${ic('chev')}</a>` : ''}</div>
        ${s ? `<div class="grid2" style="margin-bottom:14px">
            <div class="tol ${sh.time.rag}"><div class="t"><span class="rag ${sh.time.rag}"></span>${ic('clock')}Tid</div><div class="v">${esc(sh.time.v)}</div><div class="d">${esc(sh.time.d)}</div></div>
            <div class="tol ${sh.cost.rag}"><div class="t"><span class="rag ${sh.cost.rag}"></span>${ic('coins')}Omkostning</div><div class="v">${esc(sh.cost.v)}</div><div class="d">${esc(sh.cost.d)}</div></div></div>
          <form id="fc" onsubmit="return false"><div class="grid2">
            <label class="f">Forbrugt til dato (kr.)<input class="in" type="number" name="actual" value="${esc(s.actual)}"></label>
            <label class="f">Prognose ved fasens slut (kr.)<input class="in" type="number" name="forecast" value="${esc(s.forecast)}" placeholder="${esc(s.budget)}"></label>
            <label class="f">Forventet slutdato<input class="in" type="date" name="forecastEnd" value="${esc(s.forecastEnd||'')}"></label>
            <label class="f">Færdiggørelse<div style="display:flex;gap:10px;align-items:center"><input type="range" name="progress" min="0" max="100" step="5" value="${esc(s.progress||0)}" style="flex:1;accent-color:var(--green)" oninput="this.nextElementSibling.textContent=this.value+' %'"><b class="mono">${esc(s.progress||0)} %</b></div></label>
          </div><div style="margin-top:12px;display:flex;gap:8px"><button class="btn pri" id="fc_ok">${ic('refresh')}Opdatér prognose</button></div></form>` : `<div class="empty">Ingen aktiv fase. ${p.phase === 'su' ? 'Projektet er i opstart.' : ''}</div>`}
      </div>
      <div class="card"><div class="card-h">${ic('target')}<h3>Projektets tolerancer</h3><a class="more" href="#/indstillinger">Ret ${ic('chev')}</a></div>
        <div class="list">${App.TOLS.map(t => `<div class="li"><span class="rag ${h[t.k].rag}" style="margin-top:5px"></span><div class="grow"><b>${t.l}</b> <span class="small mono">${esc(h[t.k].v)}</span><div class="small muted">${esc(h[t.k].d)}</div></div></div>`).join('')}</div></div>
    </div>
    <div class="sec"><h2>Rapporter</h2>${p.reports.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th class="nosort">Ref</th><th class="nosort">Rapport</th><th class="nosort">Fase</th><th class="nosort">Dato</th><th class="nosort">Fra og til</th></tr></thead><tbody>${p.reports.slice().sort((a,b) => (b.date+b.ref).localeCompare(a.date+a.ref)).map(x => `<tr data-r="${x.id}"><td class="ref">${esc(x.ref)}</td><td class="t">${ic(RT[x.type].i)} ${esc(x.title)}<span class="sub">${RT[x.type].en}</span></td><td>${esc(stageName(p, x.stageId))}</td><td class="small mono">${fds(x.date)}</td><td class="small">${RT[x.type].who}</td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">Ingen rapporter endnu. Rapporterne bygges automatisk ud fra registrene, og du tilføjer selv vurderingerne.</div>'}</div>`;
  $('#rp_new').onclick = () => App.newReportDialog();
  $('#rp_exp').onclick = () => App.openExport();
  const exr = $('#ex_rep', el); if(exr) exr.onclick = () => App.createReport('exception');
  $$('tr[data-r]', el).forEach(tr => tr.onclick = () => App.go('#/fremdrift/' + tr.dataset.r));
  const ok = $('#fc_ok', el); if(ok) ok.onclick = () => { const f = $('#fc'); ['actual','forecast','forecastEnd','progress'].forEach(k => { const v = f.elements[k].value; s[k] = (k === 'forecastEnd') ? v : (v === '' ? '' : num(v)); }); App.log(`Prognose for ${s.name} opdateret`); App.save(); App.toast('Prognosen er opdateret'); App.render(); };
};
App.newReportDialog = () => {
  const p = App.P();
  App.modal({title:'Ny rapport', icon:'doc', body:`<div style="display:grid;gap:10px">${Object.entries(RT).filter(([k]) => k !== 'pid').map(([k,v]) => `<button class="bc-opt" data-t="${k}" style="text-align:left;font:inherit"><div style="display:flex;gap:10px;align-items:center">${ic(v.i)}<b>${v.l}</b><span class="small muted" style="margin-left:auto">${v.en}</span></div><span class="small muted">${v.who}</span></button>`).join('')}</div>`,
    mount: w => $$('[data-t]', w).forEach(b => b.onclick = () => {
      const t = b.dataset.t;
      if(t === 'checkpoint'){
        if(!p.wps.length){ App.toast('Opret en arbejdspakke først', 'alert'); return; }
        App.modal({title:'Statusrapport for arbejdspakke', icon:'kanban', body:`<label class="f">Arbejdspakke<select class="in" id="cp_wp">${p.wps.map(x => `<option value="${x.id}">${esc(x.ref)} ${esc(x.title)}</option>`).join('')}</select></label>`, foot:`<span class="sp"></span><button class="btn" data-close>Annullér</button><button class="btn pri" id="cp_ok">Lav rapport</button>`,
          mount: w2 => $('#cp_ok', w2).onclick = () => { const id = $('#cp_wp', w2).value; App.closeModal(); App.createReport('checkpoint', {wp:id}); }});
        return;
      }
      App.closeModal(); App.createReport(t);
    })});
};

/* ---------- rapportindhold ---------- */
const tbl = (head, rows) => rows.length ? `<table><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</table>` : '<p class="muted">Ingen.</p>';
const ragTxt = r => `<span class="rag ${r}"></span> ${({g:'Grøn',a:'Gul',r:'Rød',n:'·'})[r]||''}`;
const tolTable = p => { const h = App.health(p); return tbl(['Tolerance','Status','Værdi','Bemærkning'], App.TOLS.map(t => [t.l, ragTxt(h[t.k].rag), esc(h[t.k].v), esc(h[t.k].d)])); };
const prodRows = L => L.map(x => [esc(x.ref), esc(x.title), esc(x.status), fds(x.due)]);
const riskRows = (p, n) => p.risks.filter(x => x.status !== 'Lukket').sort((a,b) => App.riskScore(b) - App.riskScore(a)).slice(0, n||6).map(x => [esc(x.ref), esc(x.title), App.riskScore(x), esc(x.response||''), esc(x.owner||'')]);
const issRows = p => p.issues.filter(x => !['Lukket','Afvist'].includes(x.status)).map(x => [esc(x.ref), esc(x.title), esc(x.type), esc(x.status)]);
const buildReport = (type, p, o) => {
  const s = o.stage || App.activeStage(p), i = s ? p.stages.indexOf(s) : -1, next = s ? p.stages[i+1] : p.stages[0];
  const sh = App.stageHealth(p, s), H = App.health(p), sec = [], ed = [];
  const inStage = s ? p.products.filter(x => x.stageId === s.id) : [];
  const last = p.reports.filter(x => x.type === 'highlight').sort((a,b) => b.date.localeCompare(a.date))[0];
  const from = last ? last.date : (s ? s.start : p.created);
  const status = App.exceptions(p).length ? 'Fasen er uden for tolerance, og der udarbejdes en undtagelsesrapport.' : (sh.time && sh.time.rag === 'a') || (sh.cost && sh.cost.rag === 'a') ? 'Fasen er inden for tolerance, men tæt på grænsen. Projektlederen følger det tæt.' : 'Fasen forløber efter planen og inden for tolerancerne.';
  if(type === 'highlight'){
    sec.push(['Periode', `<p>${fd(from)} til ${fd(today())}${s ? ' · fase ' + (i+1) + ': ' + esc(s.name) : ''}</p>`]);
    { const br = App.brief(p); ed.push(['summary', 'Samlet status', br.head + '\n' + br.items.map(x => '• ' + x.t).join('\n')]); }
    sec.push(['Tolerancestatus', tolTable(p)]);
    sec.push(['Produkter færdige i perioden', tbl(['Ref','Produkt','Status','Planlagt'], prodRows(inStage.filter(x => x.status === 'Godkendt')))]);
    sec.push(['Produkter i næste periode', tbl(['Ref','Produkt','Status','Planlagt'], prodRows(inStage.filter(x => x.status !== 'Godkendt')))]);
    sec.push(['Arbejdspakker', tbl(['Ref','Arbejdspakke','Teamleder','Status','Færdig'], p.wps.filter(w => s && w.stageId === s.id).map(w => [esc(w.ref), esc(w.title), esc(w.tm||''), esc(w.status), (w.progress||0) + ' %']))]);
    sec.push(['Væsentligste risici', tbl(['Ref','Risiko','Score','Respons','Ejer'], riskRows(p, 5))]);
    sec.push(['Åbne issues', tbl(['Ref','Issue','Type','Status'], issRows(p))]);
    ed.push(['attention', 'Til styregruppens opmærksomhed', 'Ingen beslutninger kræves i denne periode.']);
  }
  if(type === 'checkpoint'){
    const w = p.wps.find(x => x.id === o.wp) || {};
    sec.push(['Arbejdspakke', `<p><b>${esc(w.ref)} ${esc(w.title)}</b><br>Teamleder: ${esc(w.tm||'')} · ${fds(w.start)} til ${fd(w.end)} · ${esc(w.status)} · ${w.progress||0} % færdig</p>`]);
    sec.push(['Produkter', tbl(['Ref','Produkt','Status'], (w.products||[]).map(id => p.products.find(x => x.id === id)).filter(Boolean).map(x => [esc(x.ref), esc(x.title), esc(x.status)]))]);
    sec.push(['Kvalitetskontroller', tbl(['Ref','Produkt','Resultat','Dato'], p.quality.filter(q => (w.products||[]).includes(q.productId)).map(q => [esc(q.ref), esc((p.products.find(x => x.id === q.productId)||{}).title||''), esc(q.result||''), fds(q.actual||q.planned)]))]);
    ed.push(['done', 'Udført i perioden', '']); ed.push(['next', 'Planlagt i næste periode', '']); ed.push(['issues', 'Issues og risici', 'Ingen nye.']);
    o.title = 'Statusrapport ' + (w.ref||'');
  }
  if(type === 'endstage'){
    sec.push(['Fasens resultat', s ? tbl(['','Plan','Faktisk/prognose'], [['Periode', fds(s.start) + ' til ' + fd(s.end), s.forecastEnd ? fd(s.forecastEnd) : fd(s.end)], ['Omkostning', tkr(s.budget), tkr(s.forecast !== '' && s.forecast != null ? s.forecast : s.actual)], ['Færdiggørelse', '100 %', (s.progress||0) + ' %']]) : '<p>Ingen aktiv fase.</p>']);
    sec.push(['Leverede produkter', tbl(['Ref','Produkt','Status','Planlagt'], prodRows(inStage))]);
    sec.push(['Kvalitet i fasen', tbl(['Ref','Produkt','Metode','Resultat'], p.quality.filter(q => inStage.some(x => x.id === q.productId)).map(q => [esc(q.ref), esc((p.products.find(x => x.id === q.productId)||{}).title||''), esc(q.method), esc(q.result||'')]))]);
    sec.push(['Business case', `<p>Levedygtighed: <b>${esc(p.bc.viability||'Levedygtig')}</b>${p.bc.lastReviewed ? ' · gennemgået ' + fd(p.bc.lastReviewed) : ' · ikke gennemgået i fasen'}</p>`]);
    sec.push(['Risici og issues', tbl(['Ref','Risiko','Score','Respons','Ejer'], riskRows(p, 6)) + '<br>' + tbl(['Ref','Issue','Type','Status'], issRows(p))]);
    sec.push(['Næste fase', next ? `<p><b>${esc(next.name)}</b> · ${fds(next.start)} til ${fd(next.end)} · budget ${tkr(next.budget)}</p><p>${nl(next.objective||'')}</p>` : '<p>Dette er den sidste fase. Næste skridt er afslutning.</p>']);
    ed.push(['review', 'Projektlederens vurdering af fasen', status]);
    ed.push(['lessons', 'Erfaringer fra fasen', p.lessons.slice(0,3).map(l => '• ' + l.title).join('\n')]);
    ed.push(['rec', 'Anbefaling til styregruppen', next ? 'Det anbefales, at styregruppen godkender planen for ' + next.name + '.' : 'Det anbefales at gå videre til afslutning.']);
  }
  if(type === 'exception'){
    const ex = App.exceptions(p);
    sec.push(['Undtagelse', ex.length ? `<p>${ex.map(x => `<b>${x.l}</b>: ${esc(H[x.k].v)} (${esc(H[x.k].d)})`).join('<br>')}</p>` : '<p>Ingen tolerancer er overskredet lige nu. Rapporten kan bruges, hvis en overskridelse forventes.</p>']);
    sec.push(['Tolerancestatus', tolTable(p)]);
    ed.push(['cause', 'Årsag til afvigelsen', '']); ed.push(['consequence', 'Konsekvenser for fasen, projektet og business casen', '']);
    ed.push(['options', 'Muligheder', '1. Acceptér forsinkelsen og merforbruget som ny baseline.\n2. Reducér omfanget i fasen, så tolerancen overholdes.\n3. Tilfør ekstra ressourcer.']);
    ed.push(['rec', 'Anbefaling', '']);
    sec.push(['Relevante risici og issues', tbl(['Ref','Risiko','Score','Respons','Ejer'], riskRows(p, 4)) + '<br>' + tbl(['Ref','Issue','Type','Status'], issRows(p))]);
  }
  if(type === 'endproject'){
    const B = p.stages.reduce((a,x) => a + num(x.budget), 0), A = p.stages.reduce((a,x) => a + (num(x.actual) || (x.status==='Afsluttet' ? num(x.budget) : 0)), 0);
    sec.push(['Projektets mål', `<p>${nl(p.objectives||'Ikke beskrevet.')}</p>`]);
    sec.push(['Resultat mod plan', tbl(['','Plan','Faktisk'], [['Slutdato', fd(p.stages.length ? p.stages[p.stages.length-1].end : p.end), fd(today())], ['Omkostning', tkr(B), tkr(A)], ['Produkter', p.products.length, p.products.filter(x => x.status === 'Godkendt').length + ' godkendt']])]);
    sec.push(['Gevinster', tbl(['Ref','Gevinst','Mål','Status','Realiseres'], p.benefits.map(b => [esc(b.ref), esc(b.title), esc(b.target||''), esc(b.status), fds(b.due)]))]);
    sec.push(['Åbne punkter til overdragelse', tbl(['Ref','Issue','Type','Status'], issRows(p)) + '<br>' + tbl(['Ref','Risiko','Score','Respons','Ejer'], riskRows(p, 6))]);
    ed.push(['review', 'Projektlederens vurdering', '']); ed.push(['followup', 'Opfølgning efter projektet', 'Gevinstejerne måler gevinsterne efter planen i business casen.']);
  }
  if(type === 'lessons'){
    sec.push(['Registrerede erfaringer', tbl(['Ref','Erfaring','Type','Anbefaling'], p.lessons.map(l => [esc(l.ref), esc(l.title), esc(l.kind||''), esc(l.recommendation||'')]))]);
    ed.push(['what', 'Hvad gik godt, og hvad gik mindre godt?', '']); ed.push(['rec', 'Anbefalinger til organisationen', '']);
  }
  if(type === 'pid'){
    const people = p.people.map(x => [esc(App.ROLES[x.role] ? App.ROLES[x.role].l : x.role), esc(x.name), esc(x.unit||'')]);
    sec.push(['1. Projektdefinition', `<p><b>Baggrund</b><br>${nl(p.background||'·')}</p><p><b>Mål</b><br>${nl(p.objectives||'·')}</p><p><b>Ønskede resultater</b><br>${nl(p.outcomes||'·')}</p><p><b>Omfang</b><br>${nl(p.scope||'·')}</p><p><b>Afgrænsning</b><br>${nl(p.exclusions||'·')}</p><p><b>Rammer</b><br>${nl(p.constraints||'·')}</p><p><b>Antagelser</b><br>${nl(p.assumptions||'·')}</p><p><b>Projekttilgang</b><br>${nl(p.approach||'·')}</p>`]);
    sec.push(['2. Business case', `<p>${nl(p.bc.reasons||'·')}</p>` + tbl(['Mulighed','Omkostning','Gevinst/år','Valgt'], p.bc.options.map(o => [esc(o.name), tkr(o.cost), tkr(o.benefit), o.chosen ? 'Ja' : ''])) + '<br>' + tbl(['Ref','Gevinst','Fra','Til','Ejer'], p.benefits.map(b => [esc(b.ref), esc(b.title), esc(b.baseline||''), esc(b.target||''), esc(b.owner||'')]))]);
    sec.push(['3. Organisation', tbl(['Rolle','Navn','Enhed'], people)]);
    sec.push(['4. Projektplan', tbl(['#','Fase','Periode','Budget'], p.stages.map((s,j) => [j+1, esc(s.name), fds(s.start) + ' til ' + fd(s.end), tkr(s.budget)]))]);
    sec.push(['5. Tolerancer', tbl(['Tolerance','Niveau'], [['Tid', '± ' + p.tol.timeDays + ' dage'], ['Omkostning', '± ' + p.tol.costPct + ' %'], ['Omfang', esc(p.tol.scope||'·')], ['Kvalitet', esc(p.tol.quality||'·')], ['Risiko', 'Ingen trusler over score ' + p.tol.riskMax], ['Gevinster', esc(p.tol.benefits||'·')], ['Bæredygtighed', esc(p.tol.sust||'·')]])]);
    sec.push(['6. Styringstilgange', ['risk','change','quality','comm','benefits','data'].map(k => `<p><b>${{risk:'Risiko',change:'Issues og ændringer',quality:'Kvalitet',comm:'Kommunikation',benefits:'Gevinster',data:'Data og GDPR'}[k]}</b><br>${nl(p.approaches[k]||'·')}</p>`).join('')]);
    sec.push(['7. Tilpasning af PRINCE2', `<p>${nl(p.tailoring||'·')}</p>`]);
  }
  return {sec, ed};
};
App.makeReport = (p, type, o) => {
  o = o || {}; const s = o.stage || App.activeStage(p);
  const b = buildReport(type, p, o);
  return {id:uid(), ref:App.nextRef(p, 'RP'), type, date:o.date || today(), stageId:s ? s.id : '', title:o.title || (RT[type].l + (s && type !== 'pid' && type !== 'endproject' && type !== 'lessons' ? ' · ' + s.name : '')), author:o.author || App.state().user,
    snap:b.sec.map(([h, c]) => `<h3>${h}</h3>${c}`).join(''), ed:b.ed.map(([k, h]) => [k, h]), texts:Object.assign(Object.fromEntries(b.ed.map(([k, h, d]) => [k, d])), o.texts || {})};
};
App.createReport = (type, o) => {
  const p = App.P(); const x = App.makeReport(p, type, o);
  p.reports.push(x); App.log(`Oprettede ${RT[type].l.toLowerCase()} ${x.ref}`); App.save(); App.toast(RT[type].l + ' oprettet');
  App.go('#/fremdrift/' + x.id);
};
const reportView = (el, x, p) => {
  const RTx = RT[x.type];
  const edBlock = ([k, h]) => `<h3>${esc(h)}</h3><div class="edit" contenteditable="true" data-e="${k}">${nl(x.texts[k]||'')}</div>`;
  const first = x.ed.slice(0, 1), rest = x.ed.slice(1);
  el.innerHTML = `<div class="ph noprint"><div><div class="crumb"><a href="#/fremdrift">Fremdrift</a> ${ic('chev')} ${esc(x.ref)}</div><h1>${esc(RTx.l)}</h1><div class="sub">Tal og tabeller er fastfrosset ${fd(x.date)}. De stiplede felter kan redigeres direkte og gemmes automatisk.</div></div>
      <div class="acts"><a class="btn" href="#/fremdrift">${ic('arrowl')}Tilbage</a><button class="btn danger" id="r_del">${ic('trash')}Slet</button><button class="btn" id="r_ai">${ic('star')}Spørg Claude</button><button class="btn" id="r_doc">${ic('doc')}Word</button><button class="btn pri" onclick="window.print()">${ic('print')}PDF</button></div></div>
    <article class="doc"><div class="doc-head"><span class="logo-mark" style="width:42px;height:42px">P2</span><div><b style="font:700 13px var(--f-b);letter-spacing:.06em;text-transform:uppercase;color:var(--ink-2)">${esc(RTx.en)}</b><h2>${esc(x.title)}</h2></div></div>
      <div class="meta"><span><b>Projekt:</b> ${esc(p.name)} (${esc(p.code||'')})</span><span><b>Ref:</b> ${esc(x.ref)}</span><span><b>Dato:</b> ${fd(x.date)}</span><span><b>Udarbejdet af:</b> ${esc(x.author||'')}</span><span><b>Til:</b> ${esc(RTx.who)}</span></div>
      ${first.map(edBlock).join('')}${x.snap}${rest.map(edBlock).join('')}</article>`;
  $$('[data-e]', el).forEach(d => { let t; d.oninput = () => { clearTimeout(t); t = setTimeout(() => { x.texts[d.dataset.e] = d.innerText; App.save(); }, 400); }; });
  $('#r_doc').onclick = () => App.exportDocx(App.reportHtml(x, p), `${x.ref} ${RTx.l} ${x.date}.docx`).catch(e => App.toast('Eksporten fejlede: ' + e.message, 'alert'));
  $('#r_ai').onclick = () => App.askClaude('Du er erfaren PRINCE2-projektleder. Læs rapporten nedenfor og giv mig: 1) et resumé i tre sætninger til styregruppen, 2) hvad der mangler eller er uklart, 3) forslag til bedre formuleringer. Skriv på dansk, kort og uden tankestreger.\n\n' + $('.doc', el).innerText.slice(0, 6500));
  $('#r_del').onclick = () => App.confirm('Slet rapport?', `${esc(x.ref)} ${esc(x.title)} slettes.`, () => { p.reports = p.reports.filter(y => y !== x); App.log('Slettede rapport ' + x.ref); App.save(); App.go('#/fremdrift'); }, 'Slet');
};

/* ================= alle projekter ================= */
T.projekter = 'Alle projekter';
V.projekter = (el) => {
  const S = App.state();
  el.innerHTML = App.header({title:'Alle projekter', sub:'Projektporteføljen. Data ligger kun i denne browser. Eksportér et projekt som fil for at dele det eller tage backup.',
      acts:`<button class="btn" id="pj_imp">${ic('upload')}Importér</button><button class="btn" id="pj_demo">${ic('play')}Indlæs demoprojekt</button><button class="btn pri" id="pj_new">${ic('plus')}Nyt projekt</button>`}) +
    (S.projects.length ? `<div class="cards c3">${S.projects.map(p => { const h = App.health(p), s = App.activeStage(p);
      return `<div class="card" style="display:grid;gap:10px;${p.id===S.cur?'outline:2px solid var(--green)':''}"><div style="display:flex;gap:8px;align-items:center"><span class="pchip">${App.PHASES[p.phase].code}</span><span class="small mono muted">${esc(p.code||'')}</span>${p.demo ? '<span class="pill b">Demo</span>' : ''}${p.id===S.cur ? '<span class="pill g" style="margin-left:auto">Aktivt</span>' : ''}</div>
        <h3 style="font-size:19px">${esc(p.name)}</h3><div class="small muted">${App.PHASES[p.phase].l}${s ? ' · fase ' + (p.stages.indexOf(s)+1) + ' af ' + p.stages.length + ': ' + esc(s.name) : ''}</div>
        <div style="display:flex;gap:6px">${App.TOLS.map(t => `<span class="rag ${h[t.k].rag}" title="${t.l}: ${esc(h[t.k].v)}"></span>`).join('')}</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px"><button class="btn pri sm" data-open="${p.id}">Åbn</button><button class="btn sm" data-exp="${p.id}">${ic('download')}Eksportér</button><button class="btn sm" data-dup="${p.id}">${ic('copy')}Kopiér</button><button class="btn sm danger" data-del="${p.id}">${ic('trash')}</button></div></div>`; }).join('')}</div>`
      : `<div class="empty">Ingen projekter endnu.<div style="margin-top:12px;display:flex;gap:8px;justify-content:center"><button class="btn pri" data-n>${ic('plus')}Nyt projekt</button></div></div>`) +
    `<input type="file" id="pj_file" accept="application/json,.json" hidden>`;
  const find = id => S.projects.find(p => p.id === id);
  $$('[data-open]', el).forEach(b => b.onclick = () => { S.cur = b.dataset.open; App.save(); App.go('#/overblik'); });
  $$('[data-exp]', el).forEach(b => b.onclick = () => { const p = find(b.dataset.exp); App.download(`${(p.code||'projekt').replace(/[^A-Za-z0-9_-]+/g,'-')}.json`, JSON.stringify({format:'prince2-ruc', version:1, project:p}, null, 2), 'application/json'); });
  $$('[data-dup]', el).forEach(b => b.onclick = () => { const c = JSON.parse(JSON.stringify(find(b.dataset.dup))); c.id = uid(); c.name += ' (kopi)'; c.demo = false; S.projects.push(c); App.save(); App.toast('Projektet er kopieret'); App.render(); });
  $$('[data-del]', el).forEach(b => b.onclick = () => { const p = find(b.dataset.del); App.confirm('Slet projekt?', `<b>${esc(p.name)}</b> og alle registre, rapporter og beslutninger slettes fra browseren. Det kan ikke fortrydes.`, () => { S.projects = S.projects.filter(x => x !== p); if(S.cur === p.id) S.cur = S.projects[0] ? S.projects[0].id : null; App.save(); App.render(); }, 'Slet projekt'); });
  $('#pj_new').onclick = () => App.newProject(); const n = $('[data-n]', el); if(n) n.onclick = () => App.newProject();
  $('#pj_demo').onclick = () => App.loadDemo();
  const file = $('#pj_file', el); $('#pj_imp').onclick = () => file.click();
  file.onchange = () => { const f = file.files[0]; if(!f) return; const rd = new FileReader(); rd.onload = () => { try { const d = JSON.parse(rd.result); const list = d.project ? [d.project] : (d.projects || []); if(!list.length) throw new Error('Ingen projekter i filen');
      list.forEach(p => { p.id = uid(); App.normalize(p); S.projects.push(p); S.cur = p.id; }); App.save(); App.toast(list.length + ' projekt(er) importeret'); App.render(); } catch(e){ App.toast('Filen kunne ikke læses: ' + e.message, 'alert'); } }; rd.readAsText(f); };
};

/* ================= hjælp og videoer ================= */
T.hjaelp = 'Hjælp og videoer';
V.hjaelp = (el) => {
  const map = [['Business case','Business case','briefcase','business'],['Organisering','Organisation og styregruppe','users','organisation'],['Kvalitet','Produkter og kvalitetsregister','shield','kvalitet'],['Planer','Faser, tidsplan og arbejdspakker','calendar','planer'],['Risiko','Risikoregister med heatmap','alert','risici'],['Issues','Issues og ændringsbudget','issue','issues'],['Fremdrift','Tolerancer, rapporter og beslutninger','report','fremdrift']];
  const gl = [['Business case','Business case','Begrundelsen for projektet: muligheder, gevinster, omkostninger og risici.'],['Executive','Executive','Projektejer og formand for styregruppen.'],['Fase','Management stage','En del af projektet, som styregruppen godkender for sig.'],['Fremdriftsrapport','Highlight report','Projektlederens løbende rapport til styregruppen.'],['Faseafslutningsrapport','End stage report','Rapport ved fasens afslutning med anbefaling om næste fase.'],['Undtagelsesrapport','Exception report','Rapport, når en tolerance er overskredet eller forventes overskredet.'],['Undtagelsesplan','Exception plan','Ny plan, der erstatter den plan, der ikke kan overholdes.'],['Tolerance','Tolerance','Den tilladte afvigelse, før det næste ledelsesniveau skal involveres.'],['Arbejdspakke','Work package','Aftale mellem projektleder og teamleder om at levere produkter.'],['Produktbeskrivelse','Product description','Formål, sammensætning og kvalitetskriterier for et produkt.'],['PID','Project initiation documentation','Samlet grundlag for projektet, som styregruppen godkender.'],['Change authority','Change authority','Den, der må godkende ændringer inden for et ændringsbudget.'],['Projektkvalitetssikring','Project assurance','Uafhængig kontrol på vegne af styregruppen.'],['Statusrapport','Checkpoint report','Teamlederens rapport om en arbejdspakke.']];
  el.innerHTML = App.header({title:'Hjælp og videoer', sub:'Se, hvordan systemet bruges, og hvordan det følger PRINCE2.'}) +
    `<div class="cards c2">${App.videoSlot('demo')}${App.videoSlot('tutorial')}</div>
    <div class="cards c2 small muted" style="margin-top:8px"><div>${esc(App.VIDEOS.demo.d)}</div><div>${esc(App.VIDEOS.tutorial.d)}</div></div>
    <div class="sec cards c2" style="align-items:start">
      <div><h2 style="font-size:20px;margin-bottom:12px">Kom i gang</h2><div class="steps">
        <div class="step"><div><b>Opret et projekt</b> under Alle projekter, eller indlæs demoprojektet for at se et projekt midt i forløbet.</div></div>
        <div class="step"><div><b>Følg procesmodellen.</b> Den viser, hvilken proces projektet er i, og hvilke aktiviteter der mangler.</div></div>
        <div class="step"><div><b>Udfyld registrene</b> løbende: risici, issues, kvalitet, erfaringer og dagbog.</div></div>
        <div class="step"><div><b>Opdatér prognosen</b> under Fremdrift. Tolerancerne beregnes automatisk, og systemet varsler ved undtagelser.</div></div>
        <div class="step"><div><b>Skift rolle</b> til Executive for at træffe styregruppens beslutninger.</div></div>
      </div>
      <h2 style="font-size:20px;margin:22px 0 12px">Genveje</h2><div class="card small"><div class="list"><div class="li"><b class="mono">Ctrl K</b><div class="grow">Søg i hele projektet</div></div><div class="li"><b class="mono">Esc</b><div class="grow">Luk vindue eller søgning</div></div><div class="li"><b class="mono">CSV</b><div class="grow">Eksportér et register til Excel</div></div></div></div></div>
      <div><h2 style="font-size:20px;margin-bottom:12px">PRINCE2 i systemet</h2><div class="card"><div class="list">${map.map(([a,b,i,v]) => `<a class="li" href="#/${v}" style="text-decoration:none;color:inherit">${ic(i)}<div class="grow"><b>${a}</b><div class="small muted">${b}</div></div>${ic('chev')}</a>`).join('')}</div></div>
      <div class="card" style="margin-top:16px"><div class="card-h">${ic('info')}<h3>De 7 principper</h3></div><div class="list">${App.PRINCIPLES.map(([a,b],i) => `<div class="li"><span class="ref">${i+1}</span><div class="grow"><b>${a}</b><div class="small muted">${b}</div></div></div>`).join('')}</div></div></div>
    </div>
    <div class="sec"><h2>Ordliste</h2><div class="card gloss">${gl.map(([a,b,c]) => `<div><b>${a}</b><i>${b}</i><div class="small muted">${c}</div></div>`).join('')}</div></div>
    <p class="small muted" style="margin-top:24px">PRINCE2® er et registreret varemærke tilhørende PeopleCert. Dette er en uafhængig prototype lavet af Kasper Bergstrøm som en del af en ansøgning til RUC Digital, og den er ikke tilknyttet RUC eller PeopleCert.</p>`;
  App.bindVideos(el);
};

/* ================= indstillinger ================= */
T.indstillinger = 'Indstillinger';
V.indstillinger = (el, r, p) => {
  const S = App.state();
  el.innerHTML = App.header({title:'Indstillinger', sub:'Projektets tolerancer, ændringsbudget og data.'}) +
    `<div class="cards c2" style="align-items:start">
      ${p ? `<div class="fieldset"><h3>Projekttolerancer for ${esc(p.name)}</h3>${App.guide('Projekttolerancerne fastsættes af ledelsen over styregruppen. Styregruppen giver fasetolerancer videre til projektlederen.')}
        <div class="grid2">
          <label class="f">Tid (± dage)<input class="in" type="number" data-k="tol.timeDays" value="${esc(p.tol.timeDays)}"></label>
          <label class="f">Omkostning (± %)<input class="in" type="number" data-k="tol.costPct" value="${esc(p.tol.costPct)}"></label>
          <label class="f">Risikoappetit (maks. score 1 til 25)<input class="in" type="number" data-k="tol.riskMax" value="${esc(p.tol.riskMax)}"></label>
          <label class="f">Ændringsbudget (kr.)<input class="in" type="number" data-k="changeBudget" value="${esc(p.changeBudget)}"></label>
          <label class="f">Omfang<input class="in" data-k="tol.scope" value="${esc(p.tol.scope)}" placeholder="F.eks. alle Must-krav leveres"></label>
          <label class="f">Omfang: status<select class="in" data-k="tol.scopeRag">${[['g','Inden for'],['a','Tæt på'],['r','Uden for']].map(([a,b]) => `<option value="${a}"${p.tol.scopeRag===a?' selected':''}>${b}</option>`).join('')}</select></label>
          <label class="f">Kvalitet<input class="in" data-k="tol.quality" value="${esc(p.tol.quality)}"></label>
          <label class="f">Gevinster<input class="in" data-k="tol.benefits" value="${esc(p.tol.benefits)}"></label>
          <label class="f">Bæredygtighed<input class="in" data-k="tol.sust" value="${esc(p.tol.sust)}"></label>
          <label class="f">Bæredygtighed: status<select class="in" data-k="tol.sustRag">${[['g','Inden for'],['a','Tæt på'],['r','Uden for']].map(([a,b]) => `<option value="${a}"${p.tol.sustRag===a?' selected':''}>${b}</option>`).join('')}</select></label>
        </div><span class="saved-note">Gemmes automatisk.</span></div>` : '<div class="empty">Vælg et projekt for at se projektindstillinger.</div>'}
      <div style="display:grid;gap:16px">
        <div class="fieldset"><h3>Bruger</h3><label class="f">Dit navn<input class="in" id="st_user" value="${esc(S.user||'')}"></label></div>
        <div class="fieldset"><h3>Data</h3><p class="small muted" style="margin:0">Alt gemmes i browserens lokale lager på denne enhed. Intet sendes til en server.</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" id="st_exp">${ic('download')}Eksportér alt</button><button class="btn" id="st_demo">${ic('play')}Indlæs demoprojekt</button><button class="btn danger" id="st_reset">${ic('trash')}Nulstil alt</button></div></div>
      </div></div>`;
  if(p) App.autosave(el, p, () => App.renderShell());
  $('#st_user').onchange = e => { S.user = e.target.value.trim() || 'Bruger'; App.save(); App.renderShell(); };
  $('#st_exp').onclick = () => App.download('prince2-alle-projekter.json', JSON.stringify({format:'prince2-ruc', version:1, projects:S.projects}, null, 2), 'application/json');
  $('#st_demo').onclick = () => App.loadDemo();
  $('#st_reset').onclick = () => App.confirm('Nulstil alt?', 'Alle projekter i denne browser slettes. Eksportér først, hvis du vil beholde dem.', () => { localStorage.removeItem('p2ruc.v1'); location.hash = '#/velkommen'; location.reload(); }, 'Nulstil');
};
})();

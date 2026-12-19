/* Proces-bot: husker hvad der er gennemgået, foreslår næste skridt og kan udføre dem. Samme design som Prince-bot. */
(function(){
'use strict';
const {ic, esc, $, $$} = App; const T = App.T; const S = () => App.S();
const seqOf = p => p.nodes.filter(n => !['doc','note'].includes(n.type));
const errsOf = p => App.check(p).filter(x => x.lvl === 'e');

/* ---------- hukommelse: hvad er gennemgået ---------- */
App.mark = (p, k) => { if(!p) return; p.rev = p.rev || {}; if(!p.rev[k]){ p.rev[k] = new Date().toISOString(); App.save(true); badge(); } };
App.review = p => {
  const seq = seqOf(p), rev = p.rev || {}, ne = errsOf(p).length;
  return [
    {k:'draw', l:'Tegnet', i:'pen', ok:seq.some(n => n.type === 'start') && seq.some(n => n.type === 'end') && seq.filter(n => n.type === 'task' || n.type === 'sub').length >= 2, todo:'Tegn processen færdig.', why:'Den skal have en start, en slutning og mindst to opgaver.', a:['Åbn tegnebrættet', '#/tegn']},
    {k:'check', l:'Uden fejl', i:'shield', ok:!ne, todo:`Ret ${ne === 1 ? 'fejlen' : 'de ' + ne + ' fejl'}.`, why:'Så hænger processen sammen fra start til slut.', a:['Se fejlene', '#/tjek']},
    {k:'played', l:'Afspillet', i:'play', ok:!!rev.played, todo:'Afspil en sag fra start til slut.', why:'Så opdager I huller, før processen bliver brugt.', a:['Afspil en sag', '#/afspil']},
    {k:'roles', l:'Ansvar set igennem', i:'users', ok:!!rev.roles, todo:'Se ansvaret igennem.', why:'Hvem godkender, høres og orienteres?', a:['Åbn roller', '#/roller']},
    {k:'own', l:'Ejer og formål', i:'tag', ok:!!(p.owner && p.purpose), todo:'Skriv ejer og formål.', why:'Så ved alle, hvem der har ansvaret, og hvorfor processen findes.', a:['Udfyld nu', 'own']},
    {k:'ver', l:'Version gemt', i:'layers', ok:(p.versions || []).length > 0, todo:'Gem en version.', why:'Så kan I altid gå tilbage.', a:['Gem version', 'ver']},
    {k:'shared', l:'Delt', i:'download', ok:!!rev.shared, todo:'Del processen med en kollega.', why:'Et link er nok. Intet sendes til en server.', a:['Kopiér link', 'link']}
  ];
};

/* ---------- ting, botten selv kan gøre ---------- */
const FIX = {
  labels:p => { let n = 0; p.nodes.filter(x => x.type === 'xor').forEach(g => { const outs = App.flowsFrom(p, g.id); if(outs.length < 2) return; const used = outs.map(f => f.label); outs.forEach(f => { if(!f.label){ f.label = !used.includes('Ja') ? 'Ja' : !used.includes('Nej') ? 'Nej' : 'Ellers'; used.push(f.label); n++; } }); }); return `${n} ${n === 1 ? 'pil har' : 'pile har'} fået et svar. Ret dem, hvis de ikke passer.`; },
  q:p => { let n = 0; p.nodes.filter(x => x.type === 'xor' && x.name && !/\?\s*$/.test(x.name) && App.flowsFrom(p, x.id).length > 1).forEach(g => { g.name = g.name.trim() + '?'; n++; }); return `${n} valg er nu skrevet som spørgsmål.`; },
  end:p => { let n = 0; p.nodes.filter(x => !['end','doc','note'].includes(x.type) && !App.flowsFrom(p, x.id).length).forEach(a => { const e = App.newNode('end', {name:'Færdig', lane:a.lane, x:a.x + T[a.type].w/2 + 70, ly:a.ly}); p.nodes.push(e); p.flows.push({id:App.uid(), from:a.id, to:e.id, label:''}); n++; }); return n ? `${n} ${n === 1 ? 'slutning er' : 'slutninger er'} sat ind. Giv ${n === 1 ? 'den' : 'dem'} et navn, der siger, hvordan det endte.` : 'Jeg fandt ikke et sted at sætte en slutning. Træk "Slut" ind på tegnebrættet.'; },
  layout:p => { App.layout(p); return 'Diagrammet er ryddet op.'; }
};
const fixFor = x => /mangler svar/.test(x.txt) ? ['Sæt Ja og Nej på', 'fix:labels'] : /ikke skrevet som et spørgsmål/.test(x.txt) ? ['Lav det til et spørgsmål', 'fix:q'] : /ingen pil ud|mangler en slutning/.test(x.txt) ? ['Sæt en slutning ind', 'fix:end'] : null;

/* ---------- næste skridt ---------- */
App.nextSteps = p => {
  if(!p) return [{t:'Lav din første proces.', why:'Guiden tegner diagrammet for dig.', b:[['Byg med spørgsmål', 'guide'], ['Brug en skabelon', 'new']]}];
  const out = [], c = App.check(p), e = c.filter(x => x.lvl === 'e'), w = c.filter(x => x.lvl === 'w');
  const root = e.filter(x => !/aldrig nå|kan ikke nås/.test(x.txt)), e2 = root.length ? root : e;
  [...e2.slice(0, 2), ...(e.length ? [] : w.slice(0, 1))].forEach(x => { const b = []; const f = fixFor(x); if(f) b.push(f); if(x.id) b.push(['Vis mig', 'show:' + x.id]); if(!b.length) b.push(['Åbn tegnebrættet', '#/tegn']); out.push({t:x.txt, why:x.why, b}); });
  const rv = App.review(p).filter(x => !x.ok && x.k !== 'check');
  if(rv[0] && out.length < 3) out.push({t:rv[0].todo, why:rv[0].why, b:[rv[0].a]});
  if(!out.length) out.push(p.status === 'Kladde' ? {t:'Alt er gennemgået. Send processen til godkendelse.', why:'Så kan procesejeren sige god for den.', b:[['Send til godkendelse', 'status:Til godkendelse']]}
    : p.status === 'Til godkendelse' ? {t:'Alt er gennemgået. Processen venter på godkendelse.', why:'Procesejeren godkender under Versioner.', b:[['Åbn versioner', '#/versioner']]}
    : {t:'Alt er på plads.', why:'Gennemgå processen igen, når noget ændrer sig.', b:[['Afspil en sag', '#/afspil']]});
  return out;
};
const stepsMsg = p => { const st = App.nextSteps(p).slice(0, 3);
  return {h:`<b>${st.length > 1 ? 'Det vil være godt at gøre nu:' : 'Det næste skridt:'}</b>` + st.map((x, i) => `<div class="pb-step"><span>${i+1}</span><div>${esc(x.t)}<small>${esc(x.why)}</small></div></div>`).join(''), b:st.flatMap(x => x.b).slice(0, 4)}; };
const reviewMsg = p => { const r = App.review(p), done = r.filter(x => x.ok).length, nx = r.find(x => !x.ok);
  return {h:`<b>Gennemgang: ${done} af ${r.length}</b><div class="pb-bar"><i style="width:${Math.round(done / r.length * 100)}%"></i></div>` + r.map(x => `<div class="pb-chk ${x.ok ? 'y' : 'n'}">${ic(x.ok ? 'check' : x.i)}<span>${x.l}</span></div>`).join('') + (nx ? '' : '<div class="pb-done">Alt er gennemgået.</div>'), b:nx ? [nx.a, ['Hvad er næste skridt?', 'ask:Hvad er næste skridt?']] : []}; };

/* ---------- viden ---------- */
const G = [
  [/\bbpmn\b/, 'BPMN', 'Business Process Model and Notation. Et fælles tegnesprog for processer, så alle læser et diagram på samme måde.', '#/hjaelp'],
  [/start/, 'Start', T.start.help, '#/hjaelp'], [/slut|ende/, 'Slut', T.end.help, '#/hjaelp'], [/delproces/, 'Delproces', T.sub.help, '#/hjaelp'],
  [/opgave|aktivitet|task/, 'Opgave', T.task.help, '#/hjaelp'], [/valg|beslutning|xor|eksklusiv/, 'Valg', T.xor.help, '#/hjaelp'],
  [/samtidig|parallel/, 'Samtidig', T.and.help, '#/hjaelp'], [/gateway|rombe/, 'Gateway', 'Et sted, hvor processen deler sig eller samles. "Valg" går én vej. "Samtidig" går alle veje på samme tid.', '#/hjaelp'],
  [/vent på tid|timer|frist/, 'Vent på tid', T.timer.help, '#/hjaelp'], [/vent på svar|besked/, 'Vent på svar', T.msg.help, '#/hjaelp'],
  [/dokument|dataobjekt/, 'Dokument', T.doc.help, '#/hjaelp'], [/note|annotation/, 'Note', T.note.help, '#/hjaelp'],
  [/bane|rolle|lane|svømme/, 'Bane', 'Hver vandret bane er en rolle. Alt i banen gøres af den rolle. Skriv en funktion, ikke en person.', '#/hjaelp'],
  [/pulje|pool/, 'Pulje', 'Rammen om hele processen.', '#/hjaelp'], [/pil|sekvens|flow/, 'Pil', 'Viser rækkefølgen. Efter et valg skriver du svaret på pilen.', '#/hjaelp'],
  [/raci|ansvar/, 'RACI', 'Hvem udfører, godkender, høres og orienteres for hver opgave.', '#/roller'],
  [/overdragelse|hand.?off/, 'Overdragelse', 'Når arbejdet går fra én rolle til en anden. Mange overdragelser giver ofte ventetid.', '#/tjek'],
  [/\bsag\b|token|instans/, 'Sag', 'Ét konkret forløb gennem processen, fx én bestemt ansøgning.', '#/afspil']
];
const PAGE = {
  oversigt:'Her ligger alle processer. Klik på en for at åbne den. Hold musen over et billede for at afspille, kopiere eller slette.',
  guide:'Svar på spørgsmålene ét ad gangen. Diagrammet tegner sig selv, og du kan rette alt bagefter.',
  tegn:'Træk et symbol ind fra venstre. Vælg et element, og brug knapperne ved siden af det til at sætte næste trin ind. Dobbeltklik for at skrive.',
  afspil:'Tryk Næste trin for at følge sagen. Ved hvert valg bestemmer du svaret. Prøv flere veje.',
  tjek:'Klik på en linje for at se hvorfor. Vis springer hen til stedet i diagrammet.',
  ord:'Det samme diagram som tekst. Udskriv det, eller kopiér teksten til en vejledning.',
  roller:'Klik på en celle for at skifte mellem høres, orienteres og godkender.',
  versioner:'Gem en version, før du laver store ændringer. Godkend, når processen er klar.',
  eksport:'Klik på en flise. Linket er hurtigst til en kollega. BPMN-filen kan åbnes i andre værktøjer.',
  hjaelp:'Klik på et symbol for at se, hvad det betyder. De fem markerede er nok til de fleste processer.',
  velkommen:'Start med Byg med spørgsmål, hvis du aldrig har tegnet en proces før.'
};
App.aiPrompt = p => { if(!p) return 'Jeg vil tegne en arbejdsproces i BPMN. Hjælp mig i gang.';
  const N = App.narrative(p);
  return `Du hjælper med en arbejdsproces tegnet i BPMN 2.0. Svar kort og på dansk.\n\nPROCES: ${p.name}\nEJER: ${p.owner || 'ikke angivet'}\nFORMÅL: ${p.purpose || 'ikke angivet'}\nROLLER: ${p.lanes.map(l => l.name).join(', ')}\n\nTRIN:\n` +
    N.steps.map(s => `${s.no ? s.no + '. ' : '- '}${s.who && s.no ? s.who + ': ' : ''}${s.text}${s.n.type === 'xor' ? ' ' + s.outs.map(o => `[${o.label || 'ellers'} -> ${o.ref}]`).join(' ') : ''}`).join('\n') +
    `\n\nTJEK: ${App.check(p).map(x => x.txt).join(' ') || 'ingen bemærkninger'}`; };

/* ---------- svar ---------- */
const answer = (q, p) => {
  const s = q.toLowerCase().trim(), r = App.route().v; const has = re => re.test(s);
  if(has(/^(hej|hejsa|goddag|hallo|hi)\b/)) return {h:'Hej. Jeg husker, hvad I har gennemgået, og fortæller, hvad der er klogt at gøre nu.', b:[['Hvad skal jeg nu?', 'ask:Hvad er næste skridt?']]};
  if(has(/\btak\b|super|fedt/)) return {h:'Det var så lidt. Spørg bare igen, når du er videre.'};
  if(has(/hvad er|forklar|betyder|what is/)){ const g = G.find(x => x[0].test(s)); if(g) return {h:`<b>${esc(g[1])}.</b> ${esc(g[2])}`, b:[['Vis i systemet', g[3]]]}; }
  if(has(/denne side|siden|\bher\b/) && PAGE[r]) return {h:esc(PAGE[r])};
  if(!p) return stepsMsg(null);
  if(has(/gennemg|tjekliste|mangler|er vi klar|klar til|husk/)) return reviewMsg(p);
  if(has(/næste|hvad (nu|skal jeg)|gøre nu|hvor starter|kom i gang|hjælp mig|what next/)) return stepsMsg(p);
  if(has(/ryd(de)? op|\brod|layout|pæn/)) return {h:'Jeg kan placere alle elementer pænt automatisk. Du kan fortryde bagefter.', b:[['Ryd op nu', 'fix:layout']]};
  if(has(/fejl|tjek|forkert|virker ikke/)){ const c = App.check(p), e = c.filter(x => x.lvl === 'e'), w = c.filter(x => x.lvl === 'w');
    if(!e.length && !w.length) return {h:'<b>Ingen fejl.</b> Processen hænger sammen og følger reglerne i BPMN 2.0.', b:[['Afspil en sag', '#/afspil']]};
    const L = (e.length ? e : w).slice(0, 4), f = L.map(fixFor).find(Boolean);
    return {h:`<b>${e.length ? e.length + ' fejl' : w.length + ' råd'}:</b><ul>${L.map(x => `<li>${esc(x.txt)}</li>`).join('')}</ul>`, b:[...(f ? [f] : []), ...(L[0].id ? [['Vis den første', 'show:' + L[0].id]] : []), ['Åbn tjek', '#/tjek']]}; }
  if(has(/forbind|pil/)) return {h:'Vælg et element. Træk i pilen ved siden af det hen til det næste element. Slipper du på et tomt sted, laver jeg en ny opgave.', b:[['Åbn tegnebrættet', '#/tegn']]};
  if(has(/slet|fjern|fortryd/)) return {h:'Vælg elementet, og tryk Delete. Fortryd med Ctrl+Z.', b:[['Åbn tegnebrættet', '#/tegn']]};
  if(has(/rolle|hvem|ansvar|belast/)){ const ts = p.nodes.filter(n => n.type === 'task' || n.type === 'sub'); const L = p.lanes.map(l => [l.name, ts.filter(n => n.lane === l.id).length]).sort((a, b) => b[1] - a[1]);
    return {h:`<b>${p.lanes.length} roller.</b> ${esc(L[0][0])} har flest opgaver (${L[0][1]}).` + (L.some(x => !x[1]) ? `<br>${esc(L.filter(x => !x[1]).map(x => x[0]).join(', '))} har ingen opgaver.` : ''), b:[['Roller og ansvar', '#/roller']]}; }
  if(has(/tid|timer|varer|lang/)){ const ts = p.nodes.filter(n => n.type === 'task' || n.type === 'sub'), h = ts.reduce((a, n) => a + App.toHours(n), 0), no = ts.filter(n => !n.dur).length;
    return {h:`Samlet arbejdstid er ca. <b>${App.fh(h)}</b>, hvis alle opgaver udføres én gang.` + (no ? `<br>${no} ${no === 1 ? 'opgave mangler' : 'opgaver mangler'} tidsforbrug.` : ''), b:[['Afspil en sag', '#/afspil']]}; }
  if(has(/del\b|dele|link|eksport|png|billede|pdf|print|udskriv|fil/)) return {h:'Du kan sende et link, hente et billede, udskrive eller hente en BPMN-fil.', b:[['Kopiér link', 'link'], ['Åbn Del', '#/eksport']]};
  if(has(/version|godkend|status|kladde/)) return {h:`Processen er <b>${esc(p.status.toLowerCase())}</b>, version ${esc(p.version)}. ${(p.versions || []).length} gemte versioner.`, b:[['Gem version', 'ver'], ['Åbn versioner', '#/versioner']]};
  if(has(/hvordan går|overblik|går det/)){ const seq = seqOf(p); return {h:`<b>${esc(p.name)}</b><ul><li>${seq.filter(n => n.type === 'task' || n.type === 'sub').length} opgaver og ${seq.filter(n => n.type === 'xor').length} valg</li><li>${p.lanes.length} roller</li><li>${errsOf(p).length || 'Ingen'} fejl</li></ul>`, b:[['Hvad mangler vi?', 'ask:Hvad mangler vi?']]}; }
  if(has(/tekst|vejledning|ord\b/)) return {h:'Diagrammet findes også som en trin-for-trin vejledning.', b:[['Processen i ord', '#/ord']]};
  const g = G.find(x => x[0].test(s)); if(g) return {h:`<b>${esc(g[1])}.</b> ${esc(g[2])}`, b:[['Vis i systemet', g[3]]]};
  return {h:'Det kan jeg ikke svare sikkert på ud fra processen. Claude kan tage spørgsmålet med hele processen.', b:[['Spørg Claude', 'claude:' + q]]};
};

/* ---------- UI ---------- */
let open = false, log = [], logFor = null;
const CHIPS = ['Hvad er næste skridt?', 'Hvad mangler vi?', 'Er der fejl?', 'Hvad kan jeg her?', 'Hvad er et valg?'];
const render = () => {
  const box = $('#pb-msgs'); if(!box) return;
  box.innerHTML = log.map(m => m.me ? `<div class="pb-m me">${esc(m.h)}</div>` : `<div class="pb-m">${m.h}${m.b && m.b.length ? `<div class="pb-btns">${m.b.map(([l, a]) => `<button data-a="${esc(a)}">${esc(l)}</button>`).join('')}</div>` : ''}</div>`).join('');
  box.scrollTop = box.scrollHeight;
  $$('[data-a]', box).forEach(b => b.onclick = () => act(b.dataset.a));
};
const say = (m, delay) => { const box = $('#pb-msgs'); const t = document.createElement('div'); t.className = 'pb-m typing'; t.innerHTML = '<i></i><i></i><i></i>'; box.appendChild(t); box.scrollTop = box.scrollHeight; setTimeout(() => { log.push(m); render(); }, delay == null ? 450 : delay); };
const ask = q => { if(!q.trim()) return; log.push({me:true, h:q}); render(); say(answer(q, App.P())); };
const did = txt => { App.render(); say({h:`${ic('check')} ${esc(txt)}`, b:[['Hvad nu?', 'ask:Hvad er næste skridt?']]}, 250); };
const act = a => {
  const p = App.P();
  if(a.startsWith('#/')){ App.go(a); if(innerWidth < 700) toggle(false); return; }
  if(a.startsWith('ask:')) return ask(a.slice(4));
  if(a.startsWith('claude:')) return window.open('https://claude.ai/new?q=' + encodeURIComponent(App.aiPrompt(p) + '\n\nMIT SPØRGSMÅL: ' + a.slice(7)), '_blank', 'noopener');
  if(a === 'guide'){ App.startGuide(); if(innerWidth < 700) toggle(false); return; }
  if(a === 'new') return App.newProcDialog();
  if(!p) return;
  if(a.startsWith('show:')){ App.E.focus = a.slice(5); App.go('#/tegn'); if(innerWidth < 700) toggle(false); return; }
  if(a.startsWith('fix:')){ App.snap(p); const msg = FIX[a.slice(4)](p); App.log(p, 'Proces-bot: ' + msg); App.save(); return did(msg); }
  if(a.startsWith('status:')){ p.status = a.slice(7); App.log(p, 'Status ændret til ' + p.status); App.save(); return did('Status er nu: ' + p.status + '.'); }
  if(a === 'ver'){ App.saveVersion(p, 'Gemt af Proces-bot'); return did('Version ' + p.version + ' er gemt.'); }
  if(a === 'link') return App.shareLink(p).then(url => (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(() => { App.mark(p, 'shared'); did('Linket er kopieret. Send det til en kollega.'); }, () => App.go('#/eksport')));
  if(a === 'own') return App.modal({title:'Ejer og formål', icon:'tag', body:`<label class="f">Hvem ejer processen?<input class="in" id="bo" value="${esc(p.owner)}" placeholder="Fx Studieservice"></label><label class="f">Hvorfor findes den?<input class="in" id="bp" value="${esc(p.purpose)}" placeholder="Én sætning"></label>`,
    foot:`<span class="sp"></span><button class="btn" data-close>Fortryd</button><button class="btn pri" id="bok">${ic('check')}Gem</button>`,
    mount:w => $('#bok', w).onclick = () => { App.snap(p); p.owner = $('#bo', w).value.trim(); p.purpose = $('#bp', w).value.trim(); App.save(); App.closeModal(); did(p.owner && p.purpose ? 'Ejer og formål er gemt.' : 'Gemt. Der mangler stadig ' + (!p.owner ? 'en ejer' : 'et formål') + '.'); }});
};
const toggle = v => {
  open = v == null ? !open : v; document.body.classList.toggle('pb-open', open);
  const cur = S().cur || 'none'; if(open && logFor !== cur){ log = []; logFor = cur; }
  if(open && !log.length){ const p = App.P(); log.push({h:`Hej. Jeg er Proces-bot. Jeg husker, hvad I har gennemgået i ${p ? 'processen' : 'systemet'}, og fortæller, hvad der er klogt at gøre nu.`}); log.push(p ? reviewMsg(p) : stepsMsg(null)); render(); }
  if(open) setTimeout(() => { const i = $('#pb-in'); if(i && innerWidth > 700) i.focus(); }, 50);
  badge();
};
function badge(){ const b = $('#pb-badge'); if(!b) return; const p = App.P(); const n = p ? errsOf(p).length + App.review(p).filter(x => !x.ok && x.k !== 'check').length : 1; b.textContent = n; b.hidden = open || !n; }
App.bot = {toggle, ask, badge};
const mount = () => {
  const w = document.createElement('div'); w.id = 'pb';
  w.innerHTML = `<button id="pb-fab" aria-label="Åbn Proces-bot">${ic('flow')}<span id="pb-badge" class="dot" hidden></span><b>Hvad nu?</b></button>
    <section id="pb-panel" aria-label="Proces-bot"><header><span class="pb-av">BP</span><div><b>Proces-bot</b><small>Husker, vejleder og hjælper med at gøre det</small></div><button id="pb-x" aria-label="Luk">${ic('x')}</button></header>
      <div id="pb-msgs"></div><div class="pb-chips">${CHIPS.map(c => `<button data-c="${esc(c)}">${esc(c)}</button>`).join('')}</div>
      <form id="pb-f"><input id="pb-in" placeholder="Spørg om din proces…" autocomplete="off"><button aria-label="Send">${ic('arrowr')}</button></form></section>`;
  document.body.appendChild(w);
  $('#pb-fab').onclick = () => toggle(); $('#pb-x').onclick = () => toggle(false);
  $('#pb-f').onsubmit = e => { e.preventDefault(); const i = $('#pb-in'); ask(i.value); i.value = ''; };
  $$('[data-c]', w).forEach(b => b.onclick = () => ask(b.dataset.c));
  const r0 = App.renderShell; App.renderShell = function(){ r0.apply(this, arguments); badge(); };
  badge();
};
const st0 = App.start; App.start = function(){ st0.apply(this, arguments); mount(); };
})();

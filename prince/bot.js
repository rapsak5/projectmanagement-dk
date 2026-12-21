/* Prince-bot: vejleder om næste skridt ud fra projektets data og PRINCE2. Svarer lokalt; svære spørgsmål kan sendes til Claude. */
(function(){
'use strict';
const {ic, esc, fd, fds, tkr, today, num, $, $$} = App;
const strip = h => String(h||'').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const PROC_OF = {su:'SU', ip:'IP', cs:'CS', sb:'SB', cp:'CP'};

/* ---------- viden: begreber ---------- */
const G = [
  [/business ?case/, 'Business case', 'Begrundelsen for projektet: muligheder, gevinster, omkostninger og risici. Den opdateres ved hver faseovergang, så styregruppen kan se, om projektet stadig er værd at gennemføre.', '#/business'],
  [/\bpid\b|initieringsdok|projektgrundlag/, 'PID', 'Projektinitieringsdokumentationen samler hvad, hvorfor, hvem, hvordan og hvornår. Styregruppen godkender projektet på grundlag af den.', '#/pid'],
  [/toleranc/, 'Tolerance', 'Den afvigelse, et niveau må have, før det næste niveau skal involveres. PRINCE2 har 7: tid, omkostning, omfang, kvalitet, risiko, gevinster og bæredygtighed.', '#/fremdrift'],
  [/undtagelsesrap|exception rep/, 'Undtagelsesrapport', 'Laves, når en fasetolerance er (eller ventes) overskredet. Den beskriver årsag, konsekvens, muligheder og en anbefaling til styregruppen.', '#/fremdrift'],
  [/undtagelsesplan|exception plan/, 'Undtagelsesplan', 'En ny plan, der erstatter den plan, der ikke kan overholdes. Når styregruppen godkender den, bliver prognosen den nye baseline.', '#/styregruppe'],
  [/ledelse ved undtagelse|manage by exception/, 'Ledelse ved undtagelse', 'Styregruppen giver tolerancer og griber kun ind, når de er i fare. Så bruger ledelsen kun tid, hvor det tæller.', '#/fremdrift'],
  [/fremdriftsrap|highlight/, 'Fremdriftsrapport', 'Projektlederens faste rapport til styregruppen, typisk hver 14. dag: status, tolerancer, færdige og kommende produkter, risici og issues.', '#/fremdrift'],
  [/statusrap|checkpoint/, 'Statusrapport', 'Teamlederens rapport til projektlederen om en arbejdspakke.', '#/fremdrift'],
  [/faseafslutningsrap|end stage/, 'Faseafslutningsrapport', 'Laves ved fasens afslutning: hvordan gik fasen, er business casen stadig levedygtig, og hvad er planen for næste fase.', '#/fremdrift'],
  [/slutrap|end project/, 'Slutrapport', 'Projektets evaluering mod PID’en: mål, økonomi, tid, produkter og plan for gevinsterne.', '#/fremdrift'],
  [/arbejdspakk|work package/, 'Arbejdspakke', 'Aftalen mellem projektleder og teamleder om at levere bestemte produkter med tolerancer og rapportering.', '#/arbejdspakker'],
  [/produktbeskriv|product desc/, 'Produktbeskrivelse', 'Formål, sammensætning, kvalitetskriterier og kvalitetsmetode for et produkt. Skrives før arbejdet går i gang.', '#/produkter'],
  [/faseovergang|stage boundary|\bsb\b/, 'Faseovergang (SB)', 'Projektlederen afslutter fasen, opdaterer business case og projektplan og laver planen for næste fase, som styregruppen godkender.', '#/proces/SB'],
  [/\bsu\b|opstart/, 'Opstart (SU)', 'Før projektet: udpeg Executive og projektleder, find erfaringer, skriv projektbeskrivelse og overordnet business case.', '#/proces/SU'],
  [/\bip\b|initiering/, 'Initiering (IP)', 'Første fase: aftal styringstilgange, lav projektplan, detaljeret business case og saml PID’en.', '#/proces/IP'],
  [/\bcs\b|styring af (en )?fase/, 'Styring af fase (CS)', 'Den daglige styring: arbejdspakker, opfølgning, issues, risici og fremdriftsrapporter.', '#/proces/CS'],
  [/\bmp\b|produktleverance/, 'Produktleverance (MP)', 'Teamlederen accepterer, udfører og leverer arbejdspakker.', '#/proces/MP'],
  [/\bcp\b|afslutning/, 'Afslutning (CP)', 'Bekræft at produkterne er accepteret, evaluér projektet og overdrag ansvaret for gevinsterne.', '#/proces/CP'],
  [/\bdp\b|styregrupp/, 'Styregruppe (DP)', 'Executive, senior user og senior supplier. Godkender ved de faste beslutningspunkter og leder ved undtagelse.', '#/styregruppe'],
  [/executive/, 'Executive', 'Projektejer og formand for styregruppen. Ejer business casen og har det endelige ansvar.', '#/organisation'],
  [/senior user/, 'Senior user', 'Repræsenterer brugerne. Specificerer behov og sikrer, at gevinsterne kan realiseres.', '#/organisation'],
  [/senior supplier/, 'Senior supplier', 'Repræsenterer leverandørerne og står inde for, at løsningen kan leveres i den aftalte kvalitet.', '#/organisation'],
  [/change authority/, 'Change authority', 'Har mandat til at godkende ændringer inden for et ændringsbudget, så styregruppen ikke skal tage alle små beslutninger.', '#/issues'],
  [/assurance|kvalitetssikring/, 'Projektkvalitetssikring', 'Uafhængig kontrol på vegne af styregruppen. Er ikke det samme som kvalitetskontrol af produkter.', '#/organisation'],
  [/risikoappetit|risk appetite/, 'Risikoappetit', 'Hvor meget risiko organisationen vil acceptere. Her: trusler med højere score end grænsen skal eskaleres.', '#/risici'],
  [/moscow/, 'MoSCoW', 'Prioritering: Must, Should, Could og Won’t. Bruges til ændringsønsker og krav.', '#/issues'],
  [/dagbog|daily log/, 'Dagbog', 'Projektlederens uformelle log til små issues, handlinger og observationer.', '#/dagbog'],
  [/erfaring|lesson/, 'Erfaringslog', 'Erfaringer fra tidligere projekter og fra dette projekt. PRINCE2 starter med at kigge bagud.', '#/erfaringer'],
  [/tilpasning|tailor/, 'Tilpasning', 'Metoden skaleres til projektet. Skriv i PID’en, hvordan I gør.', '#/pid'],
  [/princip/, 'De 7 principper', 'Løbende begrundelse, lær af erfaringer, definerede roller, styring i faser, ledelse ved undtagelse, fokus på produkter og tilpasning.', '#/hjaelp']
];
const PAGE = {
  overblik:'Kontrolpanelet viser status lige nu. Start med den farvede boks: den fortæller, hvad du skal gøre.',
  proces:'Procesmodellen viser, hvor projektet er. Afkrydsningerne sker automatisk, når registrene er udfyldt.',
  styregruppe:'Her træffer Executive styregruppens beslutninger. Projektlederen anmoder, styregruppen godkender eller sender tilbage.',
  pid:'PID’en er projektets grundlag. Udfyld projektdefinition og styringstilgange, og tryk Generér PID-dokument.',
  business:'Business casen svarer på, hvorfor projektet er værd at gennemføre. Gennemgå den ved hver faseovergang.',
  organisation:'Klik på en tom boks for at udpege en rolle. Styregruppen skal have Executive, senior user og senior supplier.',
  planer:'Klik på en fase for at rette datoer, budget og tolerancer. Prognoserne driver kontrolpanelets farver.',
  produkter:'Start med slutproduktet, og bryd det ned. Hvert produkt skal have kvalitetskriterier.',
  arbejdspakker:'Flyt pakkerne med pilene. Røde kanter betyder forsinket.',
  risici:'Klik på en celle i heatmappet for at filtrere. Alt i det røde felt er over risikoappetitten.',
  issues:'Hold øje med ændringsbudgettet. Store ændringer går til styregruppen.',
  kvalitet:'Når en kontrol er bestået og har en godkendelsesdato, bliver produktet godkendt.',
  erfaringer:'Registrér både det, der virkede, og det, der skal gøres anderledes.',
  dagbog:'Til små handlinger. Vokser noget sig stort, så flyt det til risici eller issues.',
  fremdrift:'Opdatér prognosen her. Er en tolerance rød, så lav en undtagelsesrapport.'
};

/* ---------- næste skridt ---------- */
App.nextSteps = p => {
  const out = [], t = today();
  if(!p) return [{t:'Opret dit første projekt, eller indlæs demoprojektet.', why:'Alt i PRINCE2 starter med et mandat.', b:[['Nyt projekt','new:project'],['Indlæs demo','demo']]}];
  if(p.phase === 'closed') return [{t:'Projektet er lukket. Følg op på gevinsterne efter planen.', why:'Gevinster realiseres ofte efter projektet.', b:[['Se gevinster','#/business']]}];
  const s = App.activeStage(p), ex = App.exceptions(p);
  if(ex.length && s && !p.reports.some(r => r.type === 'exception' && r.stageId === s.id))
    out.push({t:`Lav en undtagelsesrapport. ${ex.map(x => x.l).join(' og ')} er uden for tolerance.`, why:'Ledelse ved undtagelse: styregruppen skal vide det med det samme.', b:[['Lav undtagelsesrapport','rep:exception']]});
  if(ex.length && s && !p.requested && p.reports.some(r => r.type === 'exception' && r.stageId === s.id))
    out.push({t:'Send undtagelsesplanen til styregruppen.', why:'Rapporten er klar. Nu skal styregruppen beslutte.', b:[['Anmod styregruppen','req:undtagelse']]});
  if(p.requested){
    out.push(App.isBoard() ? {t:`Træf beslutningen: ${p.requested.l}.`, why:'Du er Executive. Projektlederen venter på dig.', b:[['Gå til beslutningen','#/styregruppe']]}
      : {t:`Styregruppen skal beslutte: ${p.requested.l}. Arbejd videre inden for de nuværende rammer imens.`, why:'Du kan skifte rolle til Executive for at prøve beslutningen.', b:[['Se beslutningen','#/styregruppe']]});
  }
  const code = PROC_OF[p.phase], P = code && App.PROC.find(x => x.c === code);
  if(P){
    const miss = P.acts.map((a,i) => ({a, i, ok:a[1] ? a[1](p) : !!p.checks[P.c+i]})).filter(x => !x.ok && x.a[1]);
    if(miss[0]) out.push({t:`Næste aktivitet i ${P.l.toLowerCase()}: ${miss[0].a[0].toLowerCase()}.`, why:`${miss.length} aktivitet${miss.length>1?'er':''} mangler i ${P.c}.`, b:[['Gør det',miss[0].a[2]],['Se procesmodellen','#/proces/'+P.c]]});
    else if(!p.requested && !ex.length){
      const nx = {su:['Anmod om godkendelse af initiering','req:initiering'], ip:['Anmod om godkendelse af projektet','req:projekt'], sb:['Anmod om godkendelse af næste fase','req:fase'], cp:['Anmod om godkendelse af afslutning','req:afslutning']}[p.phase];
      if(nx) out.push({t:`Alt i ${P.c} er på plads. Send det til styregruppen.`, why:'Styregruppen godkender ved hvert beslutningspunkt.', b:[[nx[0], nx[1]]]});
      if(p.phase === 'cs' && s){ const last = p.stages.indexOf(s) === p.stages.length-1;
        if((s.progress||0) >= 80) out.push({t:last ? 'Fasen er næsten færdig. Start afslutningen.' : 'Fasen er næsten færdig. Start faseovergangen.', why:'Styring i faser: næste fase skal planlægges, før den starter.', b:[[last ? 'Start afslutning' : 'Start faseovergang', last ? 'closing' : 'boundary']]}); }
    }
  }
  const late = p.wps.filter(w => w.end && w.end < t && !['Leveret','Accepteret'].includes(w.status));
  if(late[0]) out.push({t:`Følg op på ${late[0].ref} ${late[0].title}. Den er forsinket.`, why:'Arbejdspakker uden for tolerance skal eskaleres til projektlederen.', b:[['Åbn '+late[0].ref,'#/arbejdspakker/'+late[0].id]]});
  const dl = p.dailylog.filter(d => d.status !== 'Lukket' && d.target && d.target < t);
  if(dl[0]) out.push({t:`Luk dagbogspunkt ${dl[0].ref}: ${(dl[0].entry||'').slice(0,60)}`, why:'Fristen er overskredet.', b:[['Åbn '+dl[0].ref,'#/dagbog/'+dl[0].id]]});
  if(s && p.phase === 'cs' && !p.reports.some(r => r.type === 'highlight' && r.stageId === s.id && App.days(r.date, t) <= 14))
    out.push({t:'Lav en fremdriftsrapport. Der er ikke rapporteret de sidste 14 dage.', why:'Styregruppen holdes orienteret med faste rapporter.', b:[['Lav fremdriftsrapport','rep:highlight']]});
  if(!out.length) out.push({t:'Alt er inden for tolerancerne. Opdatér prognosen, og gennemgå risikoregistret.', why:'Fast rytme: prognose, risici, issues, rapport.', b:[['Opdatér prognose','#/fremdrift'],['Risici','#/risici']]});
  return out;
};

/* ---------- svar ---------- */
const stepsMsg = (p, n) => { const st = App.nextSteps(p).slice(0, n||3);
  return {h:`<b>${st.length > 1 ? 'Det vil være godt at gøre nu:' : 'Det næste skridt:'}</b>` + st.map((x,i) => `<div class="pb-step"><span>${i+1}</span><div>${esc(x.t)}<small>${esc(x.why)}</small></div></div>`).join(''), b:st.flatMap(x => x.b).slice(0, 4)}; };
const answer = (q, p) => {
  const s = q.toLowerCase().trim(), r = App.route().v;
  const has = re => re.test(s);
  if(!p && !has(/hvad er|forklar/)) return stepsMsg(null);
  if(has(/^(hej|hejsa|goddag|hallo|hi)\b/)) return {h:'Hej. Jeg kan fortælle dig, hvad du skal gøre nu, og forklare PRINCE2 undervejs.', b:[['Hvad skal jeg nu?','ask:Hvad er næste skridt?']]};
  if(has(/tak\b|super|fedt/)) return {h:'Det var så lidt. Spørg bare igen, når du er videre.'};
  if(has(/hvordan (skriver|udfylder|laver|opretter) jeg (en |et )?(risiko|issue|ændring|produkt|arbejdspakke|kvalitet|erfaring|gevinst)/)){
    const map = {risiko:'risks', issue:'issues', 'ændring':'issues', produkt:'products', arbejdspakke:'wps', kvalitet:'quality', erfaring:'lessons', gevinst:'benefits'};
    const k = Object.keys(map).find(x => s.includes(x)), R = App.REG[map[k]];
    const fl = R.fields.filter(f => f.req || ['cause','event','effect','prob','impact','response','owner','criteria','purpose','tm','products','type','decisionBy','recommendation','measure','target'].includes(f.k)).map(f => f.l);
    return {h:`${esc(strip(R.guide||''))}<br><br><b>Udfyld især:</b> ${esc(fl.join(', '))}.`, b:[[`Opret ${R.sing}`,'new:'+map[k]]]};
  }
  if(has(/næste|hvad (nu|skal jeg)|gøre nu|hvor starter|kom i gang|hjælp mig|what next/)) return stepsMsg(p);
  if(has(/mangler|tjekliste|er vi klar|klar til/)){
    const code = PROC_OF[p.phase], P = App.PROC.find(x => x.c === code);
    if(!P) return {h:'Projektet er lukket. Der mangler ikke noget i processerne.'};
    const miss = P.acts.filter((a,i) => !(a[1] ? a[1](p) : p.checks[P.c+i]));
    return {h:miss.length ? `<b>Det mangler i ${P.c} ${esc(P.l.toLowerCase())}:</b><ul>${miss.map(a => `<li>${esc(a[0])}</li>`).join('')}</ul>` : `Alt i ${P.c} er på plads.`, b:[['Se procesmodellen','#/proces/'+P.c]]};
  }
  if(has(/hvad er|forklar|betyder|what is/)){
    const g = G.find(x => x[0].test(s));
    if(g) return {h:`<b>${esc(g[1])}.</b> ${esc(g[2])}`, b:[['Vis i systemet', g[3]]]};
  }
  if(has(/denne side|siden|her\b|hvad kan jeg her/) && PAGE[r]) return {h:esc(PAGE[r])};
  if(has(/risi/)){ const t = p.risks.filter(x => x.status !== 'Lukket' && x.type !== 'Mulighed').sort((a,b) => App.riskScore(b) - App.riskScore(a)), mx = num(p.tol.riskMax)||15, over = t.filter(x => App.riskScore(x) > mx), noOwn = t.filter(x => !x.owner);
    if(!t.length) return {h:'Der er ingen aktive trusler. Start med de risici, der kan true business casen.', b:[['Opret risiko','new:risks']]};
    return {h:`<b>${t.length} aktive trusler.</b> Største: ${esc(t[0].ref)} ${esc(t[0].title)} (score ${App.riskScore(t[0])}).` + (over.length ? `<br>${over.length} er over risikoappetitten på ${mx}. Eskalér dem til styregruppen.` : `<br>Ingen er over risikoappetitten på ${mx}.`) + (noOwn.length ? `<br>${noOwn.length} mangler en ejer.` : ''), b:[['Åbn '+t[0].ref,'#/risici/'+t[0].id],['Risikoregister','#/risici']]}; }
  if(has(/issue|ændring|change|afvig/)){ const o = p.issues.filter(x => !['Lukket','Afvist'].includes(x.status)), w = o.filter(x => x.status === 'Afventer beslutning');
    return {h:`<b>${o.length} åbne issues.</b>` + (w.length ? `<br>${w.length} venter på en beslutning: ${w.map(x => esc(x.ref + ' ' + x.title)).join(', ')}.` : '') + '<br>Små ændringer kan change authority godkende inden for ændringsbudgettet. Store går til styregruppen.', b:w[0] ? [['Åbn '+w[0].ref,'#/issues/'+w[0].id]] : [['Issues','#/issues']]}; }
  if(has(/budget|økonomi|penge|omkost|pris|kroner/)){ const T = App.totals(p), st = App.activeStage(p), sh = App.stageHealth(p, st);
    return {h:`Samlet budget ${tkr(T.B)}, forbrugt ${tkr(T.A)}, prognose ${tkr(T.F)}` + (st ? `<br>Fasen: <b>${esc(sh.cost.v)}</b> mod tolerancen på ${sh.cost.tol} %.` + (sh.cost.rag === 'r' ? ' Det er en undtagelse.' : '') : ''), b:[['Opdatér prognose','#/fremdrift']]}; }
  if(has(/tid|forsink|deadline|dato|slut/)){ const st = App.activeStage(p), sh = App.stageHealth(p, st);
    return {h:st ? `Fasen ${esc(st.name)} slutter ${fd(st.end)}. ${sh.time.dev > 0 ? `Den ventes <b>${sh.time.dev} dage forsinket</b> (tolerance ${sh.time.tol} dage).` : 'Den følger planen.'}` : 'Der er ingen aktiv fase.', b:[['Tidsplan','#/planer']]}; }
  if(has(/styregrupp|beslut|godkend|executive/)) return p.requested ? {h:`Styregruppen skal beslutte: <b>${esc(p.requested.l)}</b>. ${esc(p.requested.s||'')}`, b:[['Gå til styregruppen','#/styregruppe']]} : {h:'Der ligger ikke noget til beslutning. Projektlederen anmoder fra procesmodellen, når en proces er klar.', b:[['Procesmodel','#/proces']]};
  if(has(/rapport/)){ const ns = App.nextSteps(p).find(x => x.b.some(b => b[1].startsWith('rep:')));
    return {h:(ns ? `Lav nu: <b>${esc(ns.t)}</b><br>` : '') + 'Fremdriftsrapport hver 14. dag. Faseafslutningsrapport ved faseovergang. Undtagelsesrapport når en tolerance er rød. Slutrapport ved afslutning.', b:[['Fremdriftsrapport','rep:highlight'],['Faseafslutning','rep:endstage'],['Alle rapporter','#/fremdrift']]}; }
  if(has(/kvalitet|test/)){ const f = p.quality.filter(x => x.result === 'Ikke bestået'), pl = p.quality.filter(x => !x.result || x.result === 'Planlagt').sort((a,b) => (a.planned||'').localeCompare(b.planned||''));
    return {h:`${f.length} kontrol${f.length===1?'':'ler'} ikke bestået. ${pl.length} planlagt${pl[0] ? `, den næste ${fds(pl[0].planned)}` : ''}.<br>Et produkt er først godkendt, når kontrollen er bestået og godkendt.`, b:[['Kvalitetsregister','#/kvalitet']]}; }
  if(has(/arbejdspakk|\bwp\b|team/)){ const st = App.activeStage(p), L = p.wps.filter(w => !st || w.stageId === st.id), late = L.filter(w => w.end && w.end < today() && !['Leveret','Accepteret'].includes(w.status));
    return {h:`${L.length} arbejdspakker i fasen. ${late.length ? `${late.length} er forsinket: ${late.map(w => esc(w.ref)).join(', ')}.` : 'Ingen er forsinket.'}`, b:[['Tavlen','#/arbejdspakker'],['Ny arbejdspakke','new:wps']]}; }
  if(has(/produkt/)){ const d = p.products.filter(x => x.status === 'Godkendt').length; return {h:`${d} af ${p.products.length} produkter er godkendt. Husk kvalitetskriterier i hver produktbeskrivelse.`, b:[['Produkter','#/produkter']]}; }
  if(has(/business|gevinst|npv|værd/)) return {h:`Business casen er <b>${esc((p.bc.viability||'Levedygtig').toLowerCase())}</b>${p.bc.lastReviewed ? ', gennemgået ' + fd(p.bc.lastReviewed) : ', men ikke gennemgået endnu'}. ${p.benefits.length} gevinster er beskrevet.`, b:[['Business case','#/business']]};
  if(has(/status|hvordan går|overblik|går det/)){ const br = App.brief(p); return {h:`<b>${esc(br.head)}</b><ul>${br.items.slice(0,5).map(x => `<li>${esc(x.t)}</li>`).join('')}</ul>`, b:[['Kontrolpanel','#/overblik']]}; }
  if(has(/eksport|powerpoint|excel|word|pdf|slides/)) return {h:'Du kan hente styregruppe-slides, statusrapport som PDF eller Word, og alle registre i Excel.', b:[['Åbn eksport','export']]};
  if(has(/rolle|hvem/)) return {h:'Skift rolle øverst til højre. Som Executive kan du træffe styregruppens beslutninger.', b:[['Organisation','#/organisation']]};
  const g = G.find(x => x[0].test(s)); if(g) return {h:`<b>${esc(g[1])}.</b> ${esc(g[2])}`, b:[['Vis i systemet', g[3]]]};
  return {h:'Det kan jeg ikke svare sikkert på ud fra projektets data. Claude kan tage spørgsmålet med alle data.', b:[['Spørg Claude','claude:' + q]], miss:true};
};

/* ---------- UI ---------- */
let open = false, log = [], logFor = null;
const CHIPS = ['Hvad er næste skridt?','Hvordan går det?','Hvad mangler vi?','Hvilken rapport skal jeg lave?','Hvad er en tolerance?'];
const render = () => {
  const box = $('#pb-msgs'); if(!box) return;
  box.innerHTML = log.map(m => m.me ? `<div class="pb-m me">${esc(m.h)}</div>` : `<div class="pb-m">${m.h}${m.b && m.b.length ? `<div class="pb-btns">${m.b.map(([l, a]) => `<button data-a="${esc(a)}">${esc(l)}</button>`).join('')}</div>` : ''}</div>`).join('');
  box.scrollTop = box.scrollHeight;
  $$('[data-a]', box).forEach(b => b.onclick = () => act(b.dataset.a));
};
const say = (m, delay) => { const box = $('#pb-msgs'); const t = document.createElement('div'); t.className = 'pb-m typing'; t.innerHTML = '<i></i><i></i><i></i>'; box.appendChild(t); box.scrollTop = box.scrollHeight; setTimeout(() => { log.push(m); render(); }, delay == null ? 450 : delay); };
const ask = q => { if(!q.trim()) return; log.push({me:true, h:q}); render(); say(answer(q, App.P())); };
const act = a => {
  const p = App.P();
  if(a.startsWith('#/')){ App.go(a); if(innerWidth < 700) toggle(false); return; }
  if(a.startsWith('ask:')) return ask(a.slice(4));
  if(a.startsWith('rep:')) return App.createReport(a.slice(4));
  if(a.startsWith('new:')) return a === 'new:project' ? App.newProject() : App.openItem(a.slice(4));
  if(a.startsWith('req:')) return App.request(a.slice(4));
  if(a.startsWith('claude:')) return App.askClaude(App.aiPrompt(p) + '\n\nMIT SPØRGSMÅL: ' + a.slice(7));
  if(a === 'demo') return App.loadDemo();
  if(a === 'export') return App.openExport();
  if(a === 'boundary') return App.startBoundary();
  if(a === 'closing') return App.startClosing();
};
const toggle = v => {
  open = v == null ? !open : v; document.body.classList.toggle('pb-open', open);
  const cur = App.state().cur || 'none'; if(open && logFor !== cur){ log = []; logFor = cur; }
  if(open && !log.length){ const p = App.P(); log.push({h:`Hej${App.state().user ? ' ' + esc(App.state().user.split(' ')[0]) : ''}. Jeg er Prince-bot. Jeg kigger på ${p ? 'projektet' : 'systemet'} og fortæller dig, hvad der er klogt at gøre nu.`}); log.push(stepsMsg(p)); render(); }
  if(open) setTimeout(() => { const i = $('#pb-in'); if(i && innerWidth > 700) i.focus(); }, 50);
  badge();
};
const badge = () => { const b = $('#pb-badge'); if(!b) return; const p = App.P(); const n = p ? App.nextSteps(p).filter(x => !/inden for tolerancerne/.test(x.t)).length : 1; b.textContent = n; b.hidden = open || !n; };
App.bot = {toggle, ask, badge};
const mount = () => {
  const w = document.createElement('div'); w.id = 'pb';
  w.innerHTML = `<button id="pb-fab" aria-label="Åbn Prince-bot">${ic('flow')}<span id="pb-badge" class="dot" hidden></span><b>Hvad nu?</b></button>
    <section id="pb-panel" aria-label="Prince-bot"><header><span class="pb-av">P2</span><div><b>Prince-bot</b><small>Vejleder ud fra projektet og PRINCE2</small></div><button id="pb-x" aria-label="Luk">${ic('x')}</button></header>
      <div id="pb-msgs"></div><div class="pb-chips">${CHIPS.map(c => `<button data-c="${esc(c)}">${esc(c)}</button>`).join('')}</div>
      <form id="pb-f"><input id="pb-in" placeholder="Spørg om dit projekt…" autocomplete="off"><button aria-label="Send">${ic('arrowr')}</button></form></section>`;
  document.body.appendChild(w);
  $('#pb-fab').onclick = () => toggle(); $('#pb-x').onclick = () => toggle(false);
  $('#pb-f').onsubmit = e => { e.preventDefault(); const i = $('#pb-in'); ask(i.value); i.value = ''; };
  $$('[data-c]', w).forEach(b => b.onclick = () => ask(b.dataset.c));
  const r0 = App.render; App.render = function(){ r0.apply(this, arguments); badge(); };
  badge();
};
const st0 = App.start; App.start = function(){ st0.apply(this, arguments); mount(); };
})();

/* PRINCE2 Projektstyring: registre og hovedvisninger */
(function(){
'use strict';
const {ic, esc, nl, fd, fds, kr, tkr, today, days, addDays, num, uid, $, $$} = App;
const V = App.views, R = App.REG, T = App.titles;

/* ================= registre (skemaer) ================= */
const LV = [[1,'1 · Meget lav'],[2,'2 · Lav'],[3,'3 · Middel'],[4,'4 · Høj'],[5,'5 · Meget høj']];
const stageOpts = p => p.stages.map(s => [s.id, s.name]);
const prodOpts = p => p.products.map(x => [x.id, (x.ref ? x.ref + ' ' : '') + x.title]);
const stageName = (p, id) => (App.stage(p, id)||{}).name || '·';
const pill = (v, map) => `<span class="pill ${map[v]||''}">${esc(v||'·')}</span>`;
App.pill = pill;
const ST_RISK = {'Aktiv':'a','Lukket':''}, ST_ISS = {'Ny':'b','Under vurdering':'b','Afventer beslutning':'a','Godkendt':'g','Afvist':'r','Udsat':'','Lukket':''};
const ST_PROD = {'Ikke startet':'','Under udvikling':'b','Til kvalitetskontrol':'a','Godkendt':'g'};
const ST_WP = {'Autoriseret':'b','I gang':'a','Leveret':'g','Accepteret':'d'};
const ST_Q = {'Planlagt':'b','Bestået':'g','Bestået med rettelser':'a','Ikke bestået':'r'};
App.ST = {ST_RISK, ST_ISS, ST_PROD, ST_WP, ST_Q};
const scoreCls = s => s >= 16 ? 'r' : s >= 8 ? 'a' : 'g';
App.scoreCls = scoreCls;

R.risks = {list:'risks', prefix:'R', sing:'risiko', Sing:'Risiko', plural:'risici', icon:'alert', sort:'score', wide:true,
  guide:'<b>PRINCE2:</b> Beskriv risikoen som årsag, hændelse og effekt. Vurdér sandsynlighed og konsekvens, og vælg en respons. Risikoejeren overvåger, aktøren udfører tiltaget.',
  defaults:{type:'Trussel', status:'Aktiv', prob:3, impact:3, response:'Reducér', proximity:'1 til 3 måneder', raised:App.today()},
  fields:[
    {k:'title', l:'Titel', req:true, full:true, ph:'Kort, sigende navn'},
    {k:'type', l:'Type', t:'select', opts:['Trussel','Mulighed'], half:true},
    {k:'category', l:'Kategori', t:'select', blank:true, opts:['Strategisk','Teknisk','Organisatorisk','Økonomisk','Juridisk og GDPR','Leverandør','Mennesker og kompetencer','Kommunikation'], half:true},
    {k:'cause', l:'Årsag', t:'textarea', rows:2, ph:'Fordi …'},
    {k:'event', l:'Hændelse', t:'textarea', rows:2, ph:'… kan det ske, at …'},
    {k:'effect', l:'Effekt', t:'textarea', rows:2, ph:'… hvilket vil betyde, at …'},
    {sep:'Vurdering'},
    {k:'prob', l:'Sandsynlighed', t:'select', opts:LV, half:true}, {k:'impact', l:'Konsekvens', t:'select', opts:LV, half:true},
    {k:'proximity', l:'Nærhed', t:'select', opts:['Inden for 1 måned','1 til 3 måneder','3 til 6 måneder','Senere end 6 måneder'], half:true},
    {k:'status', l:'Status', t:'select', opts:['Aktiv','Lukket'], half:true},
    {sep:'Respons'},
    {k:'response', l:'Responstype', t:'select', opts:[['Undgå','Undgå (trussel)'],['Reducér','Reducér (trussel)'],['Fallback','Fallback (trussel)'],['Overfør','Overfør (trussel)'],['Del','Del'],['Acceptér','Acceptér (trussel)'],['Udnyt','Udnyt (mulighed)'],['Forstærk','Forstærk (mulighed)'],['Afvis','Afvis (mulighed)']], half:true},
    {k:'raised', l:'Registreret', t:'date', half:true},
    {k:'action', l:'Planlagte tiltag', t:'textarea', rows:2},
    {k:'owner', l:'Risikoejer', t:'person', half:true}, {k:'actionee', l:'Risikoaktør', t:'person', half:true}
  ],
  cols:[
    {k:'ref', l:'Ref', cls:'ref'},
    {k:'title', l:'Risiko', cls:'t', h:x => `${esc(x.title)}<span class="sub">${esc(x.category||'')}${x.event ? ' · ' + esc(x.event.slice(0,90)) : ''}</span>`},
    {k:'type', l:'Type', h:x => x.type === 'Mulighed' ? '<span class="pill b">Mulighed</span>' : '<span class="pill">Trussel</span>'},
    {k:'score', l:'Score', num:true, v:x => App.riskScore(x), sv:x => -App.riskScore(x), h:x => `<span class="pill ${scoreCls(App.riskScore(x))}">${App.riskScore(x)}</span> <span class="small muted">${x.prob}×${x.impact}</span>`},
    {k:'proximity', l:'Nærhed'}, {k:'response', l:'Respons'}, {k:'owner', l:'Ejer'},
    {k:'status', l:'Status', h:x => pill(x.status, ST_RISK)}
  ],
  filter:{k:'status', l:'Status', opts:['Aktiv','Lukket']}, dim:x => x.status === 'Lukket',
  empty:'Ingen risici registreret endnu. Start med de risici, der kan true business casen.'
};

R.issues = {list:'issues', prefix:'I', sing:'issue', Sing:'Issue', plural:'issues', icon:'issue', wide:true,
  guide:'<b>PRINCE2:</b> Et issue er et ændringsønske, en afvigelse fra specifikationen eller et problem. Vurdér konsekvensen for business case, tid, omkostning og risiko, før der træffes beslutning på det rigtige niveau.',
  defaults:p => ({type:'Ændringsønske', status:'Ny', priority:'Should', severity:'Middel', date:App.today(), decisionBy:'Projektleder', raisedBy:App.state().user}),
  fields:[
    {k:'title', l:'Titel', req:true, full:true},
    {k:'type', l:'Type', t:'select', opts:['Ændringsønske','Afvigelse fra specifikation','Problem eller bekymring'], half:true},
    {k:'status', l:'Status', t:'select', opts:['Ny','Under vurdering','Afventer beslutning','Godkendt','Afvist','Udsat','Lukket'], half:true},
    {k:'desc', l:'Beskrivelse', t:'textarea', rows:3},
    {k:'priority', l:'Prioritet (MoSCoW)', t:'select', opts:['Must','Should','Could','Won\'t'], half:true},
    {k:'severity', l:'Alvorlighed', t:'select', opts:['Lav','Middel','Høj','Kritisk'], half:true},
    {k:'raisedBy', l:'Rejst af', t:'person', half:true}, {k:'date', l:'Dato', t:'date', half:true},
    {sep:'Konsekvensanalyse'},
    {k:'impact', l:'Konsekvens for business case, plan og risici', t:'textarea', rows:2},
    {k:'costImpact', l:'Omkostning (kr.)', t:'number', half:true}, {k:'timeImpact', l:'Tidsforskydning (dage)', t:'number', half:true},
    {sep:'Beslutning'},
    {k:'decisionBy', l:'Beslutningsniveau', t:'select', opts:['Projektleder','Change authority','Styregruppe'], half:true},
    {k:'decisionDate', l:'Besluttet', t:'date', half:true},
    {k:'decision', l:'Beslutning og begrundelse', t:'textarea', rows:2}
  ],
  cols:[
    {k:'ref', l:'Ref', cls:'ref'},
    {k:'title', l:'Issue', cls:'t', h:x => `${esc(x.title)}<span class="sub">${esc(x.type)}</span>`},
    {k:'priority', l:'Prioritet'}, {k:'severity', l:'Alvor'},
    {k:'costImpact', l:'Omkostning', num:true, sv:x => num(x.costImpact), h:x => x.costImpact ? tkr(x.costImpact) : '·'},
    {k:'decisionBy', l:'Niveau'}, {k:'date', l:'Dato', h:x => fds(x.date)},
    {k:'status', l:'Status', h:x => pill(x.status, ST_ISS)}
  ],
  filter:{k:'type', l:'Type', opts:['Ændringsønske','Afvigelse fra specifikation','Problem eller bekymring']}, dim:x => ['Lukket','Afvist'].includes(x.status),
  onChange:(x, b) => { if(x.status !== b.status && ['Godkendt','Afvist'].includes(x.status) && !x.decisionDate) x.decisionDate = App.today(); },
  empty:'Ingen issues endnu. Ændringsønsker, afvigelser og problemer registreres her.'
};

R.products = {list:'products', prefix:'P', sing:'produkt', Sing:'Produkt', plural:'produkter', icon:'box', wide:true,
  guide:'<b>PRINCE2:</b> En produktbeskrivelse fastlægger formål, sammensætning, kvalitetskriterier og kvalitetsmetode, før arbejdet går i gang. Det er grundlaget for at kunne godkende produktet bagefter.',
  defaults:p => ({status:'Ikke startet', kind:'Specialistprodukt', stageId:(App.activeStage(p)||{}).id||''}),
  fields:[
    {k:'title', l:'Produkt', req:true, full:true},
    {k:'parentId', l:'Del af (overordnet produkt)', t:'select', blank:true, opts:prodOpts, half:true},
    {k:'kind', l:'Type', t:'select', opts:['Specialistprodukt','Ledelsesprodukt','Ekstern leverance'], half:true},
    {k:'stageId', l:'Leveres i fase', t:'select', blank:true, opts:stageOpts, half:true},
    {k:'status', l:'Status', t:'select', opts:['Ikke startet','Under udvikling','Til kvalitetskontrol','Godkendt'], half:true},
    {k:'purpose', l:'Formål', t:'textarea', rows:2},
    {k:'composition', l:'Sammensætning', t:'textarea', rows:2},
    {k:'criteria', l:'Kvalitetskriterier og tolerancer', t:'textarea', rows:2},
    {k:'method', l:'Kvalitetsmetode', half:true, ph:'F.eks. review, test, brugeraccepttest'},
    {k:'owner', l:'Produktejer', t:'person', half:true},
    {k:'due', l:'Planlagt færdig', t:'date', half:true}
  ],
  cols:[
    {k:'ref', l:'Ref', cls:'ref'},
    {k:'title', l:'Produkt', cls:'t', h:(x,p) => `${esc(x.title)}<span class="sub">${x.parentId ? 'Del af ' + esc((p.products.find(y => y.id === x.parentId)||{}).title||'') : esc(x.kind||'')}</span>`},
    {k:'stageId', l:'Fase', v:(x,p) => stageName(p, x.stageId)}, {k:'owner', l:'Ejer'}, {k:'due', l:'Færdig', h:x => fds(x.due), sv:x => x.due||'9'},
    {k:'status', l:'Status', h:x => pill(x.status, ST_PROD)}
  ],
  filter:{k:'status', l:'Status', opts:['Ikke startet','Under udvikling','Til kvalitetskontrol','Godkendt']},
  empty:'Ingen produkter endnu. Start med slutproduktet, og bryd det ned i delprodukter.'
};

R.wps = {list:'wps', prefix:'WP', sing:'arbejdspakke', Sing:'Arbejdspakke', plural:'arbejdspakker', icon:'kanban', wide:true,
  guide:'<b>PRINCE2:</b> Projektlederen autoriserer arbejdspakker til teamlederne. Pakken aftaler produkter, tolerancer, rapportering og hvordan leverancen godkendes.',
  defaults:p => ({status:'Autoriseret', progress:0, stageId:(App.activeStage(p)||{}).id||'', start:App.today(), end:App.addDays(App.today(), 21), products:[]}),
  fields:[
    {k:'title', l:'Arbejdspakke', req:true, full:true},
    {k:'tm', l:'Teamleder', t:'person', half:true, req:true},
    {k:'stageId', l:'Fase', t:'select', blank:true, opts:stageOpts, half:true},
    {k:'products', l:'Produkter i pakken', t:'multi', opts:prodOpts, full:true, none:'Opret produkter under Produkter for at knytte dem til pakken.'},
    {k:'start', l:'Start', t:'date', half:true}, {k:'end', l:'Slut', t:'date', half:true},
    {k:'effort', l:'Indsats (timer)', t:'number', half:true}, {k:'cost', l:'Budget (kr.)', t:'number', half:true},
    {k:'status', l:'Status', t:'select', opts:['Autoriseret','I gang','Leveret','Accepteret'], half:true},
    {k:'progress', l:'Færdiggørelse', t:'range', half:true},
    {k:'tolerance', l:'Tolerancer', t:'textarea', rows:2, ph:'F.eks. ±3 dage og ±10 % af budgettet'},
    {k:'reporting', l:'Rapporteringsaftale', t:'textarea', rows:2, ph:'F.eks. statusrapport hver fredag'},
    {k:'notes', l:'Noter', t:'textarea', rows:2}
  ],
  cols:[
    {k:'ref', l:'Ref', cls:'ref'}, {k:'title', l:'Arbejdspakke', cls:'t'}, {k:'tm', l:'Teamleder'},
    {k:'end', l:'Slut', h:x => fds(x.end)}, {k:'progress', l:'Færdig', num:true, h:x => (x.progress||0) + ' %'},
    {k:'status', l:'Status', h:x => pill(x.status, ST_WP)}
  ],
  filter:{k:'status', l:'Status', opts:['Autoriseret','I gang','Leveret','Accepteret']}
};

R.quality = {list:'quality', prefix:'Q', sing:'kvalitetskontrol', Sing:'Kvalitetskontrol', plural:'kvalitetskontroller', icon:'shield', sort:'planned',
  guide:'<b>PRINCE2:</b> Kvalitetsregistret dokumenterer, at hvert produkt er kontrolleret mod sine kvalitetskriterier, af hvem, og med hvilket resultat.',
  defaults:{result:'Planlagt', method:'Gennemgang (review)', planned:App.addDays(App.today(), 7)},
  fields:[
    {k:'productId', l:'Produkt', t:'select', blank:true, opts:prodOpts, req:true, full:true},
    {k:'method', l:'Metode', t:'select', opts:['Gennemgang (review)','Test','Inspektion','Demonstration','Brugeraccepttest','Pilotafprøvning'], half:true},
    {k:'result', l:'Resultat', t:'select', opts:['Planlagt','Bestået','Bestået med rettelser','Ikke bestået'], half:true},
    {k:'producer', l:'Producent', t:'person', half:true}, {k:'reviewer', l:'Kontrollant', t:'person', half:true},
    {k:'approver', l:'Godkender', t:'person', half:true}, {k:'planned', l:'Planlagt dato', t:'date', half:true},
    {k:'actual', l:'Faktisk dato', t:'date', half:true}, {k:'approval', l:'Godkendt dato', t:'date', half:true},
    {k:'notes', l:'Fund og opfølgning', t:'textarea', rows:2}
  ],
  cols:[
    {k:'ref', l:'Ref', cls:'ref'}, {k:'productId', l:'Produkt', cls:'t', v:(x,p) => (p.products.find(y => y.id === x.productId)||{}).title || '·'},
    {k:'method', l:'Metode'}, {k:'reviewer', l:'Kontrollant'}, {k:'planned', l:'Planlagt', h:x => fds(x.planned)}, {k:'actual', l:'Udført', h:x => fds(x.actual)},
    {k:'result', l:'Resultat', h:x => pill(x.result, ST_Q)}
  ],
  filter:{k:'result', l:'Resultat', opts:['Planlagt','Bestået','Bestået med rettelser','Ikke bestået']},
  afterSave:(q, p) => { const pr = p.products.find(x => x.id === q.productId); if(pr && /^Bestået/.test(q.result) && q.approval){ pr.status = 'Godkendt'; App.log(`Produkt ${pr.ref} godkendt efter kvalitetskontrol ${q.ref}`); } else if(pr && q.result === 'Planlagt' && pr.status === 'Under udvikling'){} },
  empty:'Ingen kvalitetskontroller planlagt endnu.'
};

R.lessons = {list:'lessons', prefix:'L', sing:'erfaring', Sing:'Erfaring', plural:'erfaringer', icon:'bulb',
  guide:'<b>PRINCE2:</b> Lær af erfaringer. Registrér både det, der virkede, og det, der skal gøres anderledes, så næste fase og næste projekt bliver bedre.',
  defaults:{date:App.today(), status:'Registreret', kind:'Bør gentages'},
  fields:[
    {k:'title', l:'Erfaring', req:true, full:true},
    {k:'kind', l:'Type', t:'select', opts:['Bør gentages','Bør undgås'], half:true},
    {k:'category', l:'Kategori', t:'select', blank:true, opts:['Proces','Teknik','Organisation','Leverandør','Kommunikation','Estimering','Brugerinddragelse'], half:true},
    {k:'what', l:'Hvad skete der?', t:'textarea', rows:2}, {k:'effect', l:'Effekt', t:'textarea', rows:2},
    {k:'recommendation', l:'Anbefaling', t:'textarea', rows:2},
    {k:'source', l:'Kilde', half:true, ph:'F.eks. tidligere projekt, fase 2'}, {k:'date', l:'Dato', t:'date', half:true},
    {k:'by', l:'Registreret af', t:'person', half:true}, {k:'status', l:'Status', t:'select', opts:['Registreret','Delt','Indarbejdet'], half:true}
  ],
  cols:[{k:'ref', l:'Ref', cls:'ref'}, {k:'title', l:'Erfaring', cls:'t', h:x => `${esc(x.title)}<span class="sub">${esc(x.recommendation||'')}</span>`}, {k:'kind', l:'Type', h:x => `<span class="pill ${x.kind==='Bør undgås'?'r':'g'}">${esc(x.kind)}</span>`}, {k:'category', l:'Kategori'}, {k:'date', l:'Dato', h:x => fds(x.date)}, {k:'status', l:'Status'}],
  filter:{k:'kind', l:'Type', opts:['Bør gentages','Bør undgås']},
  empty:'Ingen erfaringer endnu. PRINCE2 starter med at kigge på erfaringer fra tidligere projekter.'
};

R.dailylog = {list:'dailylog', prefix:'D', sing:'dagbogsnotat', Sing:'Notat', plural:'notater', icon:'book', titleKey:'entry', sort:'date',
  guide:'<b>PRINCE2:</b> Projektlederens dagbog bruges til uformelle issues, handlinger og observationer, der ikke behøver et formelt register.',
  defaults:{date:App.today(), status:'Åben'},
  fields:[{k:'entry', l:'Notat eller handling', t:'textarea', req:true, rows:3}, {k:'date', l:'Dato', t:'date', half:true}, {k:'resp', l:'Ansvarlig', t:'person', half:true}, {k:'target', l:'Frist', t:'date', half:true}, {k:'status', l:'Status', t:'select', opts:['Åben','Lukket'], half:true}, {k:'result', l:'Resultat', t:'textarea', rows:2}],
  cols:[{k:'ref', l:'Ref', cls:'ref'}, {k:'date', l:'Dato', h:x => fds(x.date), sv:x => x.date}, {k:'entry', l:'Notat', cls:'t', h:x => nl(x.entry)}, {k:'resp', l:'Ansvarlig'}, {k:'target', l:'Frist', h:x => x.target ? `<span class="${x.status!=='Lukket' && x.target < App.today() ? 'pill r' : ''}">${fds(x.target)}</span>` : '·'}, {k:'status', l:'Status', h:x => pill(x.status, {'Åben':'b','Lukket':''})}],
  filter:{k:'status', l:'Status', opts:['Åben','Lukket']}, dim:x => x.status === 'Lukket',
  empty:'Dagbogen er tom.'
};

R.benefits = {list:'benefits', prefix:'B', sing:'gevinst', Sing:'Gevinst', plural:'gevinster', icon:'trend',
  defaults:{status:'Forventet'},
  fields:[{k:'title', l:'Gevinst', req:true, full:true}, {k:'measure', l:'Måling', half:true, ph:'Hvordan måles den?'}, {k:'owner', l:'Gevinstejer', t:'person', half:true}, {k:'baseline', l:'Udgangspunkt', half:true}, {k:'target', l:'Mål', half:true}, {k:'due', l:'Forventet realiseret', t:'date', half:true}, {k:'value', l:'Værdi pr. år (kr.)', t:'number', half:true}, {k:'status', l:'Status', t:'select', opts:['Forventet','Delvist realiseret','Realiseret','Ikke realiseret'], half:true}],
  cols:[{k:'ref', l:'Ref', cls:'ref'}, {k:'title', l:'Gevinst', cls:'t', h:x => `${esc(x.title)}<span class="sub">${esc(x.measure||'')}</span>`}, {k:'baseline', l:'Fra'}, {k:'target', l:'Til'}, {k:'value', l:'Værdi/år', num:true, h:x => x.value ? tkr(x.value) : '·', sv:x => num(x.value)}, {k:'owner', l:'Ejer'}, {k:'due', l:'Realiseres', h:x => fds(x.due)}, {k:'status', l:'Status', h:x => pill(x.status, {'Forventet':'b','Delvist realiseret':'a','Realiseret':'g','Ikke realiseret':'r'})}],
  empty:'Ingen gevinster beskrevet endnu.'
};

R.people = {list:'people', sing:'person', Sing:'Person', plural:'personer', icon:'users', titleKey:'name',
  defaults:{role:'tm'},
  fields:[{k:'name', l:'Navn', req:true, half:true}, {k:'role', l:'Rolle i projektet', t:'select', opts:Object.entries(App.ROLES).map(([k,v]) => [k, v.l]), half:true}, {k:'unit', l:'Enhed', half:true, ph:'F.eks. RUC Digital'}, {k:'email', l:'E-mail', half:true}, {k:'phone', l:'Telefon', half:true}, {k:'note', l:'Ansvar og mandat', t:'textarea', rows:2}],
  cols:[{k:'name', l:'Navn', cls:'t'}, {k:'role', l:'Rolle', v:x => (App.ROLES[x.role]||{}).l||x.role}, {k:'unit', l:'Enhed'}, {k:'email', l:'E-mail'}],
  filter:{k:'role', l:'Rolle', opts:Object.entries(App.ROLES).map(([k,v]) => [k, v.l])}
};

R.stages = {list:'stages', sing:'fase', Sing:'Fase', plural:'faser', icon:'calendar', titleKey:'name', noAdd:false,
  guide:'<b>PRINCE2:</b> Faser er ledelsesfaser. Ved hver faseovergang tager styregruppen stilling til, om projektet fortsat er forretningsmæssigt begrundet.',
  defaults:p => { const last = p.stages[p.stages.length-1]; const st = last && last.end ? App.addDays(last.end, 1) : App.today(); return {status:'Planlagt', start:st, end:App.addDays(st, 60), budget:0, actual:0}; },
  fields:[{k:'name', l:'Fasenavn', req:true, half:true}, {k:'status', l:'Status', t:'select', opts:['Planlagt','Aktiv','Afsluttet'], half:true},
    {k:'objective', l:'Fasens mål', t:'textarea', rows:2},
    {k:'start', l:'Start', t:'date', half:true}, {k:'end', l:'Planlagt slut', t:'date', half:true},
    {k:'budget', l:'Budget (kr.)', t:'number', half:true}, {k:'actual', l:'Forbrugt til dato (kr.)', t:'number', half:true},
    {sep:'Prognose og tolerancer'},
    {k:'forecast', l:'Prognose ved fasens afslutning (kr.)', t:'number', half:true, hint:'Tom = budget'}, {k:'forecastEnd', l:'Forventet slutdato', t:'date', half:true, hint:'Tom = planlagt slut'},
    {k:'tolDays', l:'Tidstolerance (± dage)', t:'number', half:true, hint:'Tom = halvdelen af projektets'}, {k:'tolPct', l:'Omkostningstolerance (± %)', t:'number', half:true, hint:'Tom = projektets'},
    {k:'progress', l:'Færdiggørelse', t:'range', full:true}],
  afterSave:(s, p) => { if(s.status === 'Aktiv') p.stages.forEach(x => { if(x !== s && x.status === 'Aktiv') x.status = 'Planlagt'; }); }
};

/* ================= fælles komponenter ================= */
const tolTiles = (p, h) => `<div class="tols">${App.TOLS.map(t => { const x = h[t.k]; return `<div class="tol ${x.rag}" title="${esc(x.d)}"><div class="t"><span class="rag ${x.rag}"></span>${ic(t.i)}${t.l}</div><div class="v">${esc(x.v)}</div><div class="d">${esc(x.d)}</div></div>`; }).join('')}</div>`;
App.tolTiles = tolTiles;
const stageTimeline = p => `<div class="timeline">${p.stages.map((s,i) => `<div class="st ${s.status==='Afsluttet'?'done':s.status==='Aktiv'?'active':''}"><i></i><small>${i+1}. ${esc(s.name)}<br>${fds(s.start)} til ${fds(s.end)}</small></div>`).join('')}</div>`;
App.stageTimeline = stageTimeline;
const exceptionBanner = p => { const ex = App.exceptions(p); return ex.length ? `<div class="banner">${ic('alert')}<div><b>Undtagelse: ${ex.map(x => x.l.toLowerCase()).join(' og ')} er uden for fasens tolerance.</b><br>Ledelse ved undtagelse: projektlederen skal straks orientere styregruppen med en undtagelsesrapport.</div><a class="btn pri" href="#/fremdrift">Til fremdrift</a></div>` : ''; };
App.exceptionBanner = exceptionBanner;
const autosave = (root, obj, after) => $$('[data-k]', root).forEach(el => {
  const k = el.dataset.k; const set = () => { const path = k.split('.'); let o = obj; while(path.length > 1) o = o[path.shift()]; const v = el.type === 'number' ? (el.value === '' ? '' : num(el.value)) : el.value; if(o[path[0]] === v) return; o[path[0]] = v; App.save(); if(after) after(k); const n = root.querySelector('.saved-note'); if(n){ n.textContent = 'Gemt ' + new Date().toLocaleTimeString('da-DK', {hour:'2-digit', minute:'2-digit'}); } };
  el.addEventListener('change', set); if(el.tagName === 'TEXTAREA') el.addEventListener('blur', set);
});
App.autosave = autosave;
const ta = (k, v, ph, rows) => `<textarea class="in" data-k="${k}" rows="${rows||3}" placeholder="${esc(ph||'')}">${esc(v||'')}</textarea>`;
App.ta = ta;

/* ================= velkommen ================= */
T.velkommen = 'Velkommen';
V.velkommen = (el) => {
  el.innerHTML = `<div class="hero"><div>
      <span class="pchip" style="background:var(--green)">Prototype · PRINCE2 7</span>
      <h1 style="margin:16px 0 14px">Projektstyring, der følger projektet fra idé til afslutning</h1>
      <p>Et komplet styringssystem bygget på PRINCE2: business case, organisation, faser, produkter, arbejdspakker, risici, issues, kvalitet, rapporter og styregruppens beslutninger. Du indtaster selv dine projektdata, og de bliver i din browser.</p>
      <div class="btns"><button class="btn pri" id="w_new">${ic('plus')}Opret dit første projekt</button><button class="btn out" id="w_demo">${ic('play')}Indlæs demoprojekt</button></div>
    </div>${App.videoSlot('demo')}</div>
    <div class="sec cards c3">${[['flow','7 processer','Fra opstart og initiering til faseovergange og afslutning, med tjeklister og styregruppens godkendelser.'],['target','7 tolerancer','Tid, omkostning, omfang, kvalitet, risiko, gevinster og bæredygtighed overvåges automatisk.'],['doc','Rapporter med ét klik','Fremdrifts-, faseafslutnings-, undtagelses- og slutrapporter bygges ud fra registrene.']].map(([i,h,t]) => `<div class="card"><div class="card-h">${ic(i)}<h3>${h}</h3></div><p class="muted" style="margin:0">${t}</p></div>`).join('')}</div>
    <div class="sec"><h2>Sådan kommer du i gang</h2><div class="steps">
      <div class="step"><div><b>Opret projektet ud fra et mandat.</b><br><span class="muted">Navn, budget, periode og antal faser. Systemet laver en initieringsfase og leverancefaser for dig.</span></div></div>
      <div class="step"><div><b>Udfyld opstarten (SU).</b><br><span class="muted">Udpeg Executive og projektleder, beskriv business casen og projektbeskrivelsen. Procesmodellen viser, hvad der mangler.</span></div></div>
      <div class="step"><div><b>Få styregruppens godkendelse.</b><br><span class="muted">Skift rolle til Executive i toppen for at træffe beslutningerne og se systemet fra styregruppens side.</span></div></div>
    </div></div>`;
  $('#w_new').onclick = () => App.newProject();
  $('#w_demo').onclick = () => App.loadDemo();
  App.bindVideos(el);
};

/* ================= videopladser ================= */
App.VIDEOS = {
  demo:{tag:'DEMO', t:'Demo: et projekt halvvejs', d:'Rundtur i et projekt midt i fase 3: tolerancer, undtagelse, risici og styregruppens beslutning.', src:'video/demo.mp4'},
  tutorial:{tag:'TUTORIAL', t:'Tutorial: kom i gang på 5 minutter', d:'Opret et projekt, udfyld opstarten, og send det til styregruppen.', src:'video/tutorial.mp4'}
};
App.videoSlot = k => { const v = App.VIDEOS[k]; return `<div class="vid" data-vid="${k}"><span class="tag">${v.tag}</span><video src="${v.src}" controls playsinline preload="metadata" hidden></video><div class="ph">${ic('video')}<b>${esc(v.t)}</b><span class="small">${esc(v.d)}</span><span class="pill" style="background:#333;color:#ddd">Videoen kommer, når prototypen er færdig</span></div></div>`; };
App.bindVideos = root => $$('[data-vid]', root).forEach(b => { const v = $('video', b), ph = $('.ph', b); v.addEventListener('loadedmetadata', () => { v.hidden = false; ph.hidden = true; }); v.addEventListener('error', () => {}); });

/* ================= nyt projekt ================= */
App.newProject = () => {
  const st = App.today();
  const F = [
    {k:'name', l:'Projektnavn', req:true, full:true, ph:'F.eks. Ny digital eksamensplatform'},
    {k:'code', l:'Projektkode', half:true, ph:'F.eks. DIG-2027-04'},
    {k:'unit', l:'Ejer (enhed)', half:true, ph:'F.eks. RUC Digital'},
    {k:'mandate', l:'Projektmandat', t:'textarea', rows:3, ph:'Hvorfor skal projektet gennemføres, og hvad er forventningen? Mandatet kommer fra ledelsen eller programmet.'},
    {k:'exec', l:'Executive (projektejer)', half:true, ph:'Navn'}, {k:'pm', l:'Projektleder', half:true, def:App.state().user},
    {k:'start', l:'Start', t:'date', half:true, def:st}, {k:'end', l:'Forventet slut', t:'date', half:true, def:App.addDays(st, 270)},
    {k:'budget', l:'Samlet budget (kr.)', t:'number', half:true, ph:'F.eks. 2500000'},
    {k:'n', l:'Antal leverancefaser', t:'select', opts:[1,2,3,4,5,6], def:3, half:true, hint:'Plus en initieringsfase'}
  ];
  App.modal({title:'Nyt projekt ud fra mandat', icon:'plus', body:App.guide('<b>Opstart (SU):</b> Et projekt starter med et mandat. Systemet opretter initieringsfasen og leverancefaserne, så du kan finjustere dem bagefter.') + `<form onsubmit="return false">${App.formHtml(F, {}, {people:[]})}</form>`,
    foot:`<span class="sp"></span><button class="btn" data-close>Annullér</button><button class="btn pri" id="np_ok">${ic('check')}Opret projekt</button>`,
    mount: w => $('#np_ok', w).onclick = () => {
      const o = App.readForm(w, F); if(!App.validate(w, F, o)) return;
      const p = App.normalize({id:uid(), name:o.name, code:o.code || ('PRJ-' + new Date().getFullYear() + '-' + String(App.state().projects.length+1).padStart(2,'0')), unit:o.unit, mandate:o.mandate, created:today(), start:o.start, end:o.end, budget:num(o.budget)});
      const total = Math.max(30, days(o.start||today(), o.end||addDays(today(), 270))), n = num(o.n)||3, ini = Math.max(14, Math.round(total * .12)), per = Math.floor((total - ini) / n), B = num(o.budget);
      let cur = o.start || today();
      p.stages.push({id:uid(), name:'Initiering', status:'Planlagt', start:cur, end:addDays(cur, ini-1), budget:Math.round(B*.06), actual:0, objective:'Etablér projektgrundlaget (PID) og planen for hele projektet.'});
      cur = addDays(cur, ini);
      const names = ['Analyse og design','Udvikling og test','Pilot','Udrulning','Forankring','Overlevering'];
      for(let i = 0; i < n; i++){ const e = i === n-1 ? (o.end || addDays(cur, per)) : addDays(cur, per-1); p.stages.push({id:uid(), name:n===1 ? 'Levering' : names[i] || ('Fase ' + (i+2)), status:'Planlagt', start:cur, end:e, budget:Math.round(B*.94/n), actual:0}); cur = addDays(e, 1); }
      if(o.exec) p.people.push({id:uid(), name:o.exec, role:'executive', unit:o.unit||''});
      if(o.pm) p.people.push({id:uid(), name:o.pm, role:'pm', unit:o.unit||''});
      App.log('Oprettede projektet ud fra mandatet', p);
      App.state().projects.push(p); App.state().cur = p.id; App.save(); App.closeModal(); App.toast('Projektet er oprettet. Start med opstarten.');
      App.go('#/proces/SU');
    }});
};

/* ================= kontrolpanel ================= */
T.overblik = 'Kontrolpanel';
V.overblik = (el, r, p) => {
  const h = App.health(p), s = App.activeStage(p), ph = App.PHASES[p.phase];
  const B = p.stages.reduce((a,x) => a + num(x.budget), 0), A = p.stages.reduce((a,x) => a + num(x.actual), 0);
  const F = p.stages.reduce((a,x) => a + (x.status === 'Afsluttet' ? num(x.actual) : (x.forecast !== '' && x.forecast != null ? num(x.forecast) : num(x.budget))), 0);
  const prods = p.products.filter(x => x.kind !== 'Ledelsesprodukt'), done = prods.filter(x => x.status === 'Godkendt').length;
  const pct = prods.length ? Math.round(done / prods.length * 100) : 0;
  const end = p.stages.length ? p.stages[p.stages.length-1].end : p.end, left = end ? days(today(), end) : null;
  const risks = p.risks.filter(x => x.status !== 'Lukket').sort((a,b) => App.riskScore(b) - App.riskScore(a)).slice(0,5);
  const iss = p.issues.filter(x => !['Lukket','Afvist'].includes(x.status));
  const wpc = ['Autoriseret','I gang','Leveret','Accepteret'].map(st => [st, p.wps.filter(w => w.status === st && (!s || w.stageId === s.id)).length]);
  const upQ = p.quality.filter(q => !q.result || q.result === 'Planlagt').sort((a,b) => (a.planned||'').localeCompare(b.planned||'')).slice(0,4);
  const pend = App.pendingDecision(p);
  el.innerHTML = App.header({title:'Kontrolpanel', proc:ph.code + ' · ' + ph.l, sub:`${esc(p.code||'')} · ${p.unit ? esc(p.unit) + ' · ' : ''}${fd(p.stages[0] && p.stages[0].start)} til ${fd(end)}`,
      acts:`<a class="btn" href="#/proces">${ic('flow')}Procesmodel</a><a class="btn pri" href="#/fremdrift">${ic('report')}Ny fremdriftsrapport</a>`}) +
    exceptionBanner(p) +
    (pend ? `<div class="banner g">${ic('landmark')}<div><b>Afventer styregruppen: ${esc(pend.l)}</b><br>${esc(pend.s)}</div><a class="btn" href="#/styregruppe">Åbn</a></div>` : '') +
    `<div class="card" style="margin-bottom:16px"><div class="card-h">${ic('calendar')}<h3>Faser</h3><a class="more" href="#/planer">Tidsplan ${ic('chev')}</a></div>${p.stages.length ? stageTimeline(p) : '<div class="empty">Ingen faser planlagt.</div>'}</div>
    <div class="cards c4">
      <div class="card deepcard kpi"><span class="lbl">Aktiv fase</span><span class="val">${s ? (p.stages.indexOf(s)+1) + '<small> / ' + p.stages.length + '</small>' : '·'}</span><span class="foot">${s ? esc(s.name) + ' · ' + (s.progress||0) + ' % færdig' : ph.l}</span></div>
      <div class="card kpi"><span class="lbl">Produkter godkendt</span><span class="val">${pct} %</span><div class="bar"><i style="width:${pct}%"></i></div><span class="foot">${done} af ${prods.length} specialistprodukter</span></div>
      <div class="card kpi"><span class="lbl">Økonomi</span><span class="val">${tkr(F).replace(' t.kr.','')}<small> t.kr. prognose</small></span><div class="bar ${F > B*1.0001 ? (F > B*(1+num(p.tol.costPct)/100) ? 'r':'a') : ''}"><i style="width:${B ? Math.min(100, A/B*100) : 0}%"></i></div><span class="foot">Forbrugt ${tkr(A)} af budget ${tkr(B)}</span></div>
      <div class="card kpi"><span class="lbl">Tid tilbage</span><span class="val">${left == null ? '·' : left + '<small> dage</small>'}</span><span class="foot">Planlagt afslutning ${fd(end)}</span></div>
    </div>
    <div class="sec"><div class="card"><div class="card-h">${ic('target')}<h3>Tolerancer${s ? ' · fase ' + (p.stages.indexOf(s)+1) : ''}</h3><a class="more" href="#/fremdrift">Detaljer ${ic('chev')}</a></div>${tolTiles(p, h)}</div></div>
    <div class="sec cards c3">
      <div class="card"><div class="card-h">${ic('alert')}<h3>Største risici</h3><a class="more" href="#/risici">Alle ${ic('chev')}</a></div>${risks.length ? `<div class="list">${risks.map(x => `<a class="li" href="#/risici/${x.id}" style="text-decoration:none;color:inherit"><span class="ref">${x.ref}</span><div class="grow"><b>${esc(x.title)}</b><div class="small muted">${esc(x.owner||'Ingen ejer')} · ${esc(x.response||'')}</div></div><span class="pill ${scoreCls(App.riskScore(x))}">${App.riskScore(x)}</span></a>`).join('')}</div>` : '<div class="empty">Ingen aktive risici.</div>'}</div>
      <div class="card"><div class="card-h">${ic('issue')}<h3>Issues og ændringer</h3><a class="more" href="#/issues">Alle ${ic('chev')}</a></div>
        <div class="list">${['Ændringsønske','Afvigelse fra specifikation','Problem eller bekymring'].map(t => `<div class="li"><div class="grow">${t}</div><b class="mono">${iss.filter(x => x.type === t).length}</b></div>`).join('')}
        <div class="li"><div class="grow"><b>Afventer beslutning</b></div><span class="pill ${iss.some(x => x.status==='Afventer beslutning')?'a':''}">${iss.filter(x => x.status === 'Afventer beslutning').length}</span></div></div></div>
      <div class="card"><div class="card-h">${ic('kanban')}<h3>Arbejdspakker${s ? ' i fasen' : ''}</h3><a class="more" href="#/arbejdspakker">Tavle ${ic('chev')}</a></div>
        <div class="list">${wpc.map(([st,n]) => `<div class="li"><div class="grow">${pill(st, ST_WP)}</div><b class="mono">${n}</b></div>`).join('')}</div></div>
    </div>
    <div class="sec cards c2">
      <div class="card"><div class="card-h">${ic('shield')}<h3>Kommende kvalitetskontroller</h3><a class="more" href="#/kvalitet">Register ${ic('chev')}</a></div>${upQ.length ? `<div class="list">${upQ.map(q => `<a class="li" href="#/kvalitet/${q.id}" style="text-decoration:none;color:inherit"><span class="ref">${q.ref}</span><div class="grow"><b>${esc((p.products.find(x => x.id === q.productId)||{}).title||'')}</b><div class="small muted">${esc(q.method)} · ${esc(q.reviewer||'')}</div></div><span class="${q.planned < today() ? 'pill r' : 'small mono'}">${fds(q.planned)}</span></a>`).join('')}</div>` : '<div class="empty">Ingen planlagte kontroller.</div>'}</div>
      <div class="card"><div class="card-h">${ic('clock')}<h3>Seneste aktivitet</h3></div>${p.activity.length ? `<div class="act">${p.activity.slice(0,8).map(a => `<time>${App.timeAgo(a.ts)}</time><span>${esc(a.text)} <span class="muted">· ${esc(a.by||'')}</span></span>`).join('')}</div>` : '<div class="empty">Ingen aktivitet endnu.</div>'}</div>
    </div>`;
};

/* ================= projektgrundlag (PID) ================= */
T.pid = 'Projektgrundlag';
V.pid = (el, r, p) => {
  const tab = App._pidTab || 'def';
  const tabs = [['def','Projektdefinition'],['appr','Styringstilgange'],['tail','Tilpasning'],['mandat','Mandat og projektbeskrivelse']];
  let body = '';
  if(tab === 'def') body = `<div class="fieldset"><h3>Projektdefinition</h3><div class="grid2">
      <label class="f full">Baggrund ${ta('background', p.background, 'Hvorfor er projektet relevant nu?')}</label>
      <label class="f">Projektets mål ${ta('objectives', p.objectives, 'Mål for tid, omkostning, kvalitet, omfang, risiko og gevinster', 5)}</label>
      <label class="f">Ønskede resultater ${ta('outcomes', p.outcomes, 'Hvad er anderledes, når projektet er færdigt?', 5)}</label>
      <label class="f">Omfang ${ta('scope', p.scope, 'Hvad er med?', 4)}</label>
      <label class="f">Afgrænsning ${ta('exclusions', p.exclusions, 'Hvad er udtrykkeligt ikke med?', 4)}</label>
      <label class="f">Rammer og begrænsninger ${ta('constraints', p.constraints, '', 3)}</label>
      <label class="f">Antagelser ${ta('assumptions', p.assumptions, '', 3)}</label>
      <label class="f">Brugere og interessenter ${ta('stakeholders', p.stakeholders, '', 3)}</label>
      <label class="f">Grænseflader ${ta('interfaces', p.interfaces, 'Andre projekter, systemer og enheder', 3)}</label>
      <label class="f">Projekttilgang ${ta('approach', p.approach, 'F.eks. egenudvikling, standardsystem, agil levering i faserne', 3)}</label>
      <label class="f">Accepteres af ${ta('acceptance', p.acceptance, 'Hvem accepterer slutproduktet, og efter hvilke kriterier?', 3)}</label>
    </div><span class="saved-note">Felterne gemmes automatisk.</span></div>`;
  if(tab === 'appr') body = App.guide('I PRINCE2 7 beskriver tilgangene, hvordan projektet styrer de enkelte praksisområder. De er en del af PID’en og gennemgås ved hver faseovergang.') + `<div class="fieldset" style="margin-top:14px"><div class="grid2">${[
      ['risk','Tilgang til risikostyring','Procedure, skalaer for sandsynlighed og konsekvens, risikoappetit, roller, rapportering'],
      ['change','Tilgang til issue- og ændringsstyring','Hvem må godkende hvad, ændringsbudget, konfigurationsstyring'],
      ['quality','Tilgang til kvalitetsstyring','Standarder, kvalitetsmetoder, roller, kvalitetsregister'],
      ['comm','Tilgang til kommunikation','Interessenter, kanaler, frekvens, ansvarlige'],
      ['benefits','Tilgang til gevinstrealisering','Hvordan og hvornår måles gevinsterne, og hvem ejer dem?'],
      ['data','Data, sikkerhed og GDPR','Databehandling, risikovurdering, DPIA ved behov']
    ].map(([k,l,ph]) => `<label class="f">${l} ${ta('approaches.'+k, p.approaches[k], ph, 5)}</label>`).join('')}</div><span class="saved-note">Felterne gemmes automatisk.</span></div>`;
  if(tab === 'tail') body = `<div class="cards c2"><div class="fieldset"><h3>Tilpasning af PRINCE2</h3><label class="f">Hvordan er metoden skaleret til dette projekt? ${ta('tailoring', p.tailoring, 'F.eks. fremdriftsrapport hver 14. dag i stedet for ugentligt, samlet register for risici og issues i pilotfasen, styregruppe med tre medlemmer', 8)}</label><span class="saved-note">Gemmes automatisk.</span></div>
      <div class="card"><div class="card-h">${ic('info')}<h3>De 7 principper</h3></div><div class="list">${App.PRINCIPLES.map(([a,b],i) => `<div class="li"><span class="ref">${i+1}</span><div class="grow"><b>${a}</b><div class="small muted">${b}</div></div></div>`).join('')}</div></div></div>`;
  if(tab === 'mandat') body = `<div class="cards c2"><div class="fieldset"><h3>Projektmandat</h3><label class="f">Mandat fra ledelsen ${ta('mandate', p.mandate, '', 8)}</label><span class="saved-note">Gemmes automatisk.</span></div>
      <div class="fieldset"><h3>Stamdata</h3><div class="grid2"><label class="f">Projektnavn<input class="in" data-k="name" value="${esc(p.name)}"></label><label class="f">Projektkode<input class="in" data-k="code" value="${esc(p.code||'')}"></label><label class="f full">Ejer (enhed)<input class="in" data-k="unit" value="${esc(p.unit||'')}"></label></div></div></div>`;
  el.innerHTML = App.header({title:'Projektgrundlag (PID)', proc:'IP · Initiering', sub:'Projektinitieringsdokumentationen samler, hvad, hvorfor, hvem, hvordan og hvornår. Den er styregruppens grundlag for at godkende projektet.',
      acts:`<button class="btn pri" id="pid_gen">${ic('doc')}Generér PID-dokument</button>`}) +
    `<div class="tabs">${tabs.map(([k,l]) => `<button data-t="${k}" class="${tab===k?'on':''}">${l}</button>`).join('')}</div>` + body;
  $$('.tabs button', el).forEach(b => b.onclick = () => { App._pidTab = b.dataset.t; App.render(); });
  autosave(el, p, k => { if(['name','code','unit'].includes(k)) App.renderShell(); });
  $('#pid_gen').onclick = () => App.createReport('pid');
};

/* ================= business case ================= */
T.business = 'Business case';
V.business = (el, r, p) => {
  const bc = p.bc, rate = num(bc.rate||4)/100;
  const rows = bc.appraisal.length ? bc.appraisal : [];
  let cum = 0, npv = 0, payback = null;
  const calc = rows.map((y,i) => { const net = num(y.benefit) - num(y.cost); cum += net; npv += net / Math.pow(1+rate, i); if(payback == null && cum >= 0 && i > 0) payback = i; return {net, cum}; });
  const totC = rows.reduce((a,y) => a + num(y.cost), 0), totB = rows.reduce((a,y) => a + num(y.benefit), 0);
  const roi = totC ? Math.round((totB - totC) / totC * 100) : 0;
  const B = p.stages.reduce((a,x) => a + num(x.budget), 0);
  const topR = p.risks.filter(x => x.status !== 'Lukket').sort((a,b) => App.riskScore(b) - App.riskScore(a)).slice(0,4);
  const vCls = {'Levedygtig':'g','Tvivlsom':'a','Ikke levedygtig':'r'}[bc.viability||'Levedygtig'];
  el.innerHTML = App.header({title:'Business case', proc:'Praksis · Business case', sub:'Princippet om løbende forretningsmæssig begrundelse: business casen opdateres ved hver faseovergang, og styregruppen bekræfter, at projektet stadig er værd at gennemføre.',
      acts:`<button class="btn" id="bc_rev">${ic('refresh')}Markér som gennemgået i dag</button>`}) +
    `<div class="cards c4">
      <div class="card kpi ${vCls==='g'?'deepcard':''}"><span class="lbl">Levedygtighed</span><select class="in" data-k="bc.viability" style="margin-top:6px">${['Levedygtig','Tvivlsom','Ikke levedygtig'].map(v => `<option${(bc.viability||'Levedygtig')===v?' selected':''}>${v}</option>`).join('')}</select><span class="foot">${bc.lastReviewed ? 'Gennemgået ' + fd(bc.lastReviewed) : 'Ikke gennemgået endnu'}</span></div>
      <div class="card kpi"><span class="lbl">Nutidsværdi (NPV)</span><span class="val" style="color:${npv>=0?'var(--green-d)':'var(--r)'}">${tkr(npv).replace(' t.kr.','')}<small> t.kr.</small></span><span class="foot">Diskonteringsrente ${bc.rate||4} %</span></div>
      <div class="card kpi"><span class="lbl">Tilbagebetaling</span><span class="val">${payback == null ? '·' : 'År ' + payback}</span><span class="foot">ROI over perioden ${roi} %</span></div>
      <div class="card kpi"><span class="lbl">Projektbudget</span><span class="val">${tkr(B).replace(' t.kr.','')}<small> t.kr.</small></span><span class="foot">Sum af fasebudgetter</span></div>
    </div>
    <div class="sec cards c2">
      <div class="fieldset"><h3>Begrundelse</h3><label class="f">Hvorfor skal projektet gennemføres? ${ta('bc.reasons', bc.reasons, 'Forretningsmæssige årsager, strategisk kobling', 4)}</label><label class="f">Ulemper (dis-benefits) ${ta('bc.disbenefits', bc.disbenefits, 'Negative konsekvenser, som nogen vil opleve', 3)}</label><label class="f">Tidshorisont ${ta('bc.timescale', bc.timescale, 'Projektperiode og periode for gevinstrealisering', 2)}</label><span class="saved-note">Gemmes automatisk.</span></div>
      <div class="fieldset"><h3>Forretningsmæssige muligheder</h3><div class="small muted">PRINCE2 sammenligner som minimum: gør ingenting, gør det minimale og gør noget.</div><div style="display:grid;gap:10px">${bc.options.map((o,i) => `<div class="bc-opt ${o.chosen?'on':''}" data-o="${i}"><div style="display:flex;gap:8px;align-items:center"><b>${esc(o.name)}</b>${o.chosen ? '<span class="pill g" style="margin-left:auto">Valgt</span>' : ''}</div><span class="small muted">${esc(o.desc||'')}</span><span class="small mono">Omkostning ${tkr(o.cost)} · gevinst/år ${tkr(o.benefit)}</span></div>`).join('') || '<div class="empty">Ingen muligheder beskrevet.</div>'}</div><button class="btn sm" id="bc_addopt" style="justify-self:start">${ic('plus')}Tilføj mulighed</button></div>
    </div>
    <div class="sec"><h2>Forventede gevinster</h2></div><div id="bc_ben"></div>
    <div class="sec cards c2" style="align-items:start">
      <div class="card"><div class="card-h">${ic('coins')}<h3>Investeringsanalyse</h3><label class="small" style="margin-left:auto;display:flex;gap:6px;align-items:center">Rente % <input class="in" type="number" data-k="bc.rate" value="${esc(bc.rate||4)}" style="width:70px;height:30px"></label></div>
        <div class="tbl-wrap" style="box-shadow:none;border:1px solid var(--line)"><table class="tbl" id="bc_tbl"><thead><tr><th class="nosort">År</th><th class="nosort num">Omkostning</th><th class="nosort num">Gevinst</th><th class="nosort num">Netto</th><th class="nosort num">Akkumuleret</th><th class="nosort"></th></tr></thead><tbody>
        ${rows.map((y,i) => `<tr style="cursor:default"><td class="mono">${i}</td><td class="num"><input class="in" type="number" data-a="${i}.cost" value="${esc(y.cost)}" style="height:30px;width:110px;text-align:right"></td><td class="num"><input class="in" type="number" data-a="${i}.benefit" value="${esc(y.benefit)}" style="height:30px;width:110px;text-align:right"></td><td class="num">${tkr(calc[i].net)}</td><td class="num" style="color:${calc[i].cum>=0?'var(--green-d)':'var(--r)'}">${tkr(calc[i].cum)}</td><td><button class="btn ghost sm" data-del="${i}" aria-label="Fjern år">${ic('x')}</button></td></tr>`).join('')}
        </tbody></table><div class="tbl-foot"><button class="btn sm" id="bc_addyr">${ic('plus')}Tilføj år</button><span style="margin-left:auto">I alt: omkostning ${tkr(totC)} · gevinst ${tkr(totB)}</span></div></div></div>
      <div class="card"><div class="card-h">${ic('alert')}<h3>Væsentligste risici for business casen</h3><a class="more" href="#/risici">Register ${ic('chev')}</a></div>${topR.length ? `<div class="list">${topR.map(x => `<div class="li"><span class="ref">${x.ref}</span><div class="grow"><b>${esc(x.title)}</b><div class="small muted">${esc(x.effect||'')}</div></div><span class="pill ${scoreCls(App.riskScore(x))}">${App.riskScore(x)}</span></div>`).join('')}</div>` : '<div class="empty">Ingen aktive risici.</div>'}</div>
    </div>`;
  $('#bc_ben').appendChild(App.register('benefits', p.benefits));
  autosave(el, p, k => { if(k === 'bc.viability' || k === 'bc.rate') App.render(); });
  $$('[data-a]', el).forEach(inp => inp.onchange = () => { const [i,k] = inp.dataset.a.split('.'); bc.appraisal[+i][k] = inp.value === '' ? '' : num(inp.value); App.save(); App.render(); });
  $$('[data-del]', el).forEach(b => b.onclick = () => { bc.appraisal.splice(+b.dataset.del, 1); App.save(); App.render(); });
  $('#bc_addyr').onclick = () => { bc.appraisal.push({cost:0, benefit:0}); App.save(); App.render(); };
  $('#bc_rev').onclick = () => { bc.lastReviewed = today(); App.log('Business casen er gennemgået: ' + (bc.viability||'Levedygtig')); App.save(); App.toast('Business casen er markeret som gennemgået'); App.render(); };
  const optForm = (o, i) => { const F = [{k:'name', l:'Mulighed', req:true, full:true}, {k:'desc', l:'Beskrivelse', t:'textarea', rows:2}, {k:'cost', l:'Omkostning (kr.)', t:'number', half:true}, {k:'benefit', l:'Gevinst pr. år (kr.)', t:'number', half:true}, {k:'chosen', l:'Valgt mulighed', t:'select', opts:[['','Nej'],['1','Ja']], half:true}];
    App.modal({title: i == null ? 'Ny mulighed' : 'Rediger mulighed', icon:'briefcase', body:`<form onsubmit="return false">${App.formHtml(F, Object.assign({}, o, {chosen:o.chosen ? '1' : ''}), p)}</form>`,
      foot:`${i != null ? `<button class="btn danger" id="o_del">${ic('trash')}Slet</button>` : ''}<span class="sp"></span><button class="btn" data-close>Annullér</button><button class="btn pri" id="o_ok">Gem</button>`,
      mount: w => { $('#o_ok', w).onclick = () => { const v = App.readForm(w, F); if(!App.validate(w, F, v)) return; v.chosen = v.chosen === '1'; if(v.chosen) bc.options.forEach(x => x.chosen = false); if(i == null) bc.options.push(v); else Object.assign(bc.options[i], v); App.log('Opdaterede business casens muligheder'); App.save(); App.closeModal(); App.render(); };
        const d = $('#o_del', w); if(d) d.onclick = () => { bc.options.splice(i, 1); App.save(); App.closeModal(); App.render(); }; }}); };
  $('#bc_addopt').onclick = () => optForm({}, null);
  $$('[data-o]', el).forEach(c => c.onclick = () => optForm(bc.options[+c.dataset.o], +c.dataset.o));
};

/* ================= organisation ================= */
T.organisation = 'Organisation';
V.organisation = (el, r, p) => {
  const by = k => p.people.filter(x => x.role === k);
  const box = (k, cls) => { const L = by(k); const R0 = App.ROLES[k];
    if(!L.length) return `<div class="org-box empty-r ${cls||''}" data-new="${k}"><span class="r">${R0.l}</span><b>Ikke udpeget</b><small>Klik for at udpege</small></div>`;
    return L.map(x => `<div class="org-box ${cls||''}" data-p="${x.id}"><span class="r">${R0.l}</span><b>${esc(x.name)}</b><small>${esc(x.unit||'')}</small></div>`).join('') + (R0.multi ? `<div class="org-box add" data-new="${k}">${ic('plus')}</div>` : ''); };
  el.innerHTML = App.header({title:'Organisation', proc:'Praksis · Organisering', sub:'Princippet om definerede roller: business, brugere og leverandører er repræsenteret i styregruppen. Klik på en boks for at udpege eller redigere.',
      acts:`<button class="btn pri" id="org_new">${ic('plus')}Tilføj person</button>`}) +
    `<div class="org">
      <div class="org-box dashed" style="cursor:default"><span class="r">Virksomhed, program eller kunde</span><b>${esc(p.unit || 'Ledelsen')}</b><small>Udsteder mandatet og projekttolerancerne</small></div>
      <div class="vline"></div>
      <div class="org-side"><div class="org-group" style="display:grid;gap:14px;justify-items:center"><span>Styregruppe</span><div class="org-row">${box('executive','board')}</div><div class="org-row" style="gap:28px"><div class="org-row">${box('senioruser','board')}</div><div class="org-row">${box('seniorsupplier','board')}</div></div></div>
        <div style="display:grid;gap:10px">${box('assurance')}${box('changeauth')}</div></div>
      <div class="vline"></div>
      <div class="org-side">${box('pm')}<div style="display:grid;gap:10px">${box('support')}</div></div>
      <div class="vline"></div>
      <div class="org-row">${box('tm')}</div>
    </div>
    <div class="sec cards c2" style="align-items:start"><div><h2 style="font-size:20px;margin-bottom:12px">Personer</h2><div id="org_reg"></div></div>
      <div class="card"><div class="card-h">${ic('info')}<h3>Roller og ansvar</h3></div><div class="list">${Object.entries(App.ROLES).map(([k,v]) => `<div class="li"><div class="grow"><b>${v.l}</b>${v.board ? ' <span class="pill d">Styregruppe</span>' : ''}<div class="small muted">${v.d}</div></div><span class="mono small">${by(k).length}</span></div>`).join('')}</div></div></div>`;
  $('#org_reg').appendChild(App.register('people', p.people));
  $('#org_new').onclick = () => App.openItem('people');
  $$('[data-new]', el).forEach(b => b.onclick = () => App.openItem('people', null, {preset:{role:b.dataset.new}}));
  $$('[data-p]', el).forEach(b => b.onclick = () => App.openItem('people', p.people.find(x => x.id === b.dataset.p)));
};

/* ================= faser og tidsplan ================= */
T.planer = 'Faser og tidsplan';
V.planer = (el, r, p) => {
  const st = p.stages, all = st.concat(p.wps).filter(x => x.start && x.end);
  const min = all.length ? all.map(x => x.start).sort()[0] : today(), max = all.length ? all.map(x => x.forecastEnd && x.forecastEnd > x.end ? x.forecastEnd : x.end).sort().pop() : addDays(today(), 90);
  const t0 = App.pd(min); t0.setDate(1); const s0 = App.iso(t0); const t1 = App.pd(max); t1.setMonth(t1.getMonth()+1, 0); const s1 = App.iso(t1);
  const span = Math.max(1, days(s0, s1)), X = d => (days(s0, d) / span * 100);
  const months = []; const m = App.pd(s0); while(App.iso(m) <= s1){ months.push(App.iso(m)); m.setMonth(m.getMonth()+1); }
  const MN = ['jan','feb','mar','apr','maj','jun','jul','aug','sep','okt','nov','dec'];
  const tdy = today(), showT = tdy >= s0 && tdy <= s1;
  const rowsH = st.map((s,i) => {
    const cls = s.status === 'Afsluttet' ? 'done' : s.status === 'Aktiv' ? 'active' : 'plan';
    const wps = p.wps.filter(w => w.stageId === s.id && w.start && w.end);
    const fe = s.forecastEnd && s.forecastEnd > s.end ? `<div class="g-bar" style="left:${X(s.end)}%;width:${Math.max(.3, X(s.forecastEnd)-X(s.end))}%;background:var(--r);opacity:.55" title="Forventet forsinkelse til ${fd(s.forecastEnd)}"></div>` : '';
    return `<div class="g-row"><div class="g-lbl stage">${i+1}. ${esc(s.name)}</div><div class="g-track">${s.start && s.end ? `<div class="g-bar ${cls}" data-s="${s.id}" style="left:${X(s.start)}%;width:${Math.max(.5, X(addDays(s.end,1))-X(s.start))}%">${s.status==='Aktiv' ? `<i style="width:${s.progress||0}%"></i>` : ''}<em>${esc(s.name)}${s.status==='Aktiv' ? ' · ' + (s.progress||0) + ' %' : ''}</em></div>${fe}` : ''}</div></div>` +
      wps.map(w => `<div class="g-row"><div class="g-lbl wp">${esc(w.ref)} ${esc(w.title)}</div><div class="g-track"><div class="g-bar wp ${w.status==='Accepteret'?'ok':''}" data-w="${w.id}" style="left:${X(w.start)}%;width:${Math.max(.5, X(addDays(w.end,1))-X(w.start))}%"><i style="width:${w.progress||0}%"></i><em>${w.progress||0} %</em></div></div></div>`).join('');
  }).join('');
  el.innerHTML = App.header({title:'Faser og tidsplan', proc:'Praksis · Planer', sub:'Projektplanen er delt i ledelsesfaser. Fasebudgetter, tolerancer og prognoser her driver kontrolpanelets tolerancer.',
      acts:`<button class="btn pri" id="st_new">${ic('plus')}Ny fase</button>`}) +
    exceptionBanner(p) +
    `<div class="tbl-wrap"><table class="tbl"><thead><tr><th class="nosort">#</th><th class="nosort">Fase</th><th class="nosort">Periode</th><th class="nosort num">Budget</th><th class="nosort num">Forbrugt</th><th class="nosort num">Prognose</th><th class="nosort">Tid</th><th class="nosort">Omk.</th><th class="nosort">Færdig</th><th class="nosort">Status</th></tr></thead><tbody>
    ${st.map((s,i) => { const h = App.stageHealth(p, s); const act = s.status === 'Aktiv'; return `<tr data-s="${s.id}"><td class="ref">${i+1}</td><td class="t">${esc(s.name)}<span class="sub">${esc(s.objective||'')}</span></td><td class="small">${fds(s.start)} til ${fd(s.end)}</td><td class="num">${tkr(s.budget)}</td><td class="num">${tkr(s.actual)}</td><td class="num">${s.status==='Afsluttet' ? tkr(s.actual) : tkr(s.forecast !== '' && s.forecast != null ? s.forecast : s.budget)}</td><td>${act ? `<span class="pill ${h.time.rag}">${esc(h.time.v)}</span>` : '·'}</td><td>${act ? `<span class="pill ${h.cost.rag}">${esc(h.cost.v)}</span>` : '·'}</td><td style="min-width:90px"><div class="bar"><i style="width:${s.status==='Afsluttet'?100:(s.progress||0)}%"></i></div></td><td>${pill(s.status, {'Planlagt':'','Aktiv':'g','Afsluttet':'d'})}</td></tr>`; }).join('') || `<tr><td colspan="10"><div class="empty">Ingen faser.</div></td></tr>`}
    </tbody></table><div class="tbl-foot"><span>Samlet budget ${tkr(st.reduce((a,s) => a + num(s.budget), 0))}</span><span>Forbrugt ${tkr(st.reduce((a,s) => a + num(s.actual), 0))}</span></div></div>
    <div class="sec"><h2>Gantt-oversigt</h2><div class="gantt"><div class="g-inner">
      <div class="g-head"><div class="g-lbl" style="font-weight:600;font-size:12px;color:var(--ink-2)">FASER OG ARBEJDSPAKKER</div><div class="g-months">${months.map(d => `<span style="left:${X(d)}%">${MN[App.pd(d).getMonth()]} ${String(App.pd(d).getFullYear()).slice(2)}</span>`).join('')}</div></div>
      <div style="position:relative">${rowsH}<div style="position:absolute;top:0;bottom:0;left:240px;right:0;pointer-events:none">${showT ? `<div class="g-today" style="left:${X(tdy)}%"></div>` : ''}</div></div>
    </div></div><div class="small muted" style="margin-top:8px">Grøn: aktiv fase · lysegrøn: afsluttet · grå: planlagt · blå: arbejdspakker · rød skravering: forventet forsinkelse</div></div>`;
  $('#st_new').onclick = () => App.openItem('stages');
  $$('tr[data-s]', el).forEach(tr => tr.onclick = () => App.openItem('stages', App.stage(p, tr.dataset.s)));
  $$('.g-bar[data-s]', el).forEach(b => b.onclick = () => App.openItem('stages', App.stage(p, b.dataset.s)));
  $$('.g-bar[data-w]', el).forEach(b => b.onclick = () => App.openItem('wps', p.wps.find(w => w.id === b.dataset.w)));
};

/* ================= produkter ================= */
T.produkter = 'Produkter';
V.produkter = (el, r, p) => {
  const tab = App._prodTab || 'pbs';
  el.innerHTML = App.header({title:'Produkter', proc:'Princip · Fokus på produkter', sub:'Produktbaseret planlægning: nedbryd slutproduktet, beskriv hvert produkt og dets kvalitetskriterier, og planlæg derefter arbejdet.',
      acts:`<button class="btn pri" id="pr_new">${ic('plus')}Nyt produkt</button>`}) +
    `<div class="tabs"><button data-t="pbs" class="${tab==='pbs'?'on':''}">Produktnedbrydning</button><button data-t="list" class="${tab==='list'?'on':''}">Produktbeskrivelser</button></div><div id="pr_body"></div>`;
  const body = $('#pr_body', el);
  if(tab === 'list') body.appendChild(App.register('products', p.products));
  else {
    const kids = id => p.products.filter(x => (x.parentId||'') === (id||''));
    const node = (x, d) => `<div style="margin-left:${d*26}px;display:flex;gap:10px;align-items:center;padding:9px 12px;background:#fff;border-left:3px solid ${x.status==='Godkendt'?'var(--g)':x.status==='Ikke startet'?'#CFCFCF':'var(--b)'};margin-bottom:6px;cursor:pointer;box-shadow:var(--sh)" data-id="${x.id}">${ic(kids(x.id).length ? 'box' : 'doc')}<span class="mono small muted">${esc(x.ref)}</span><b style="font-weight:600">${esc(x.title)}</b><span class="small muted">${esc(stageName(p, x.stageId))}</span><span style="margin-left:auto">${pill(x.status, ST_PROD)}</span></div>` + kids(x.id).map(k => node(k, d+1)).join('');
    const roots = kids('').concat(p.products.filter(x => x.parentId && !p.products.find(y => y.id === x.parentId)));
    const c = s => p.products.filter(x => x.status === s).length;
    body.innerHTML = `<div class="cards c4" style="margin-bottom:16px">${['Ikke startet','Under udvikling','Til kvalitetskontrol','Godkendt'].map(s => `<div class="card kpi"><span class="lbl">${s}</span><span class="val">${c(s)}</span></div>`).join('')}</div>` +
      (roots.length ? roots.map(x => node(x, 0)).join('') : `<div class="empty">Ingen produkter endnu. Opret slutproduktet først, og tilføj derefter delprodukter med “Del af”.</div>`);
    $$('[data-id]', body).forEach(n => n.onclick = () => App.openItem('products', p.products.find(x => x.id === n.dataset.id)));
  }
  $$('.tabs button', el).forEach(b => b.onclick = () => { App._prodTab = b.dataset.t; App.render(); });
  $('#pr_new').onclick = () => App.openItem('products');
};

/* ================= arbejdspakker ================= */
T.arbejdspakker = 'Arbejdspakker';
V.arbejdspakker = (el, r, p) => {
  const s = App.activeStage(p); const f = App._wpStage == null ? (s ? s.id : '') : App._wpStage;
  const L = p.wps.filter(w => !f || w.stageId === f); const ORDER = ['Autoriseret','I gang','Leveret','Accepteret'];
  el.innerHTML = App.header({title:'Arbejdspakker', proc:'MP · Styring af produktleverance', sub:'Projektlederen autoriserer, teamlederen accepterer og leverer, projektlederen modtager. Flyt pakkerne med pilene.',
      acts:`<select class="in" id="wp_f" style="width:auto"><option value="">Alle faser</option>${p.stages.map(x => `<option value="${x.id}"${f===x.id?' selected':''}>${esc(x.name)}</option>`).join('')}</select><button class="btn pri" id="wp_new">${ic('plus')}Autorisér arbejdspakke</button>`}) +
    `<div class="kanban">${ORDER.map((st,ci) => { const W = L.filter(w => w.status === st); return `<div class="kcol"><h4>${pill(st, ST_WP)}<span class="n">${W.length}</span></h4>${W.map(w => { const late = w.end && w.end < today() && ci < 2; return `<div class="kcard ${late?'late':''}" data-id="${w.id}"><span class="ref">${esc(w.ref)} · ${esc(stageName(p, w.stageId))}</span><b>${esc(w.title)}</b><div class="meta">${ic('users')}${esc(w.tm||'·')} ${ic('calendar')}${fds(w.end)}${late ? ' <span class="pill r">Forsinket</span>' : ''}</div><div class="bar"><i style="width:${w.progress||0}%"></i></div><div class="meta"><span>${(w.products||[]).length} produkt(er)</span><span>${w.progress||0} %</span><span class="mv">${ci>0?`<button class="btn sm ghost" data-mv="-1" title="Tilbage">${ic('arrowl')}</button>`:''}${ci<3?`<button class="btn sm" data-mv="1" title="Næste trin">${ic('arrowr')}</button>`:''}</span></div></div>`; }).join('') || '<div class="small muted" style="padding:8px 4px">Ingen</div>'}</div>`; }).join('')}</div>
    <div class="small muted" style="margin-top:10px">Når en pakke flyttes til Accepteret, sættes dens produkter til Godkendt, hvis de har bestået kvalitetskontrol.</div>`;
  $('#wp_f').onchange = e => { App._wpStage = e.target.value; App.render(); };
  $('#wp_new').onclick = () => App.openItem('wps');
  $$('.kcard', el).forEach(c => c.onclick = e => { const w = p.wps.find(x => x.id === c.dataset.id); const mv = e.target.closest('[data-mv]');
    if(mv){ e.stopPropagation(); const i = ORDER.indexOf(w.status) + num(mv.dataset.mv); w.status = ORDER[Math.max(0, Math.min(3, i))];
      if(w.status === 'Leveret' || w.status === 'Accepteret') w.progress = 100; if(w.status === 'I gang' && !num(w.progress)) w.progress = 10;
      if(w.status === 'Accepteret') (w.products||[]).forEach(pid => { const pr = p.products.find(x => x.id === pid); if(pr && p.quality.some(q => q.productId === pid && /^Bestået/.test(q.result||''))) pr.status = 'Godkendt'; });
      App.log(`${w.ref} flyttet til ${w.status}`); App.save(); App.render(); return; }
    App.openItem('wps', w); });
};

/* ================= risici ================= */
T.risici = 'Risici';
V.risici = (el, r, p) => {
  const sel = App._heat || null; const act = p.risks.filter(x => x.status !== 'Lukket');
  const cellColor = (pr, im) => { const s = pr*im; return s >= 16 ? '#E8836C' : s >= 8 ? '#F3C95E' : '#A7D8C3'; };
  const heat = typ => { let h = ''; for(let pr = 5; pr >= 1; pr--){ h += `<div class="ax">${pr}</div>`; for(let im = 1; im <= 5; im++){ const n = act.filter(x => (x.type === 'Mulighed') === (typ === 'o') && num(x.prob) === pr && num(x.impact) === im).length; const k = typ + pr + im; h += `<div class="cell ${sel===k?'sel':''}" data-h="${k}" style="background:${typ==='o' ? (pr*im>=16?'#7FB2DE':pr*im>=8?'#AECDEA':'#DCE8F4') : cellColor(pr, im)}">${n || ''}</div>`; } } h += '<div></div>' + [1,2,3,4,5].map(i => `<div class="ax">${i}</div>`).join(''); return h; };
  const resp = {}; act.forEach(x => resp[x.response] = (resp[x.response]||0) + 1);
  el.innerHTML = App.header({title:'Risici', proc:'Praksis · Risiko', sub:`Risikoappetit: trusler med score over ${num(p.tol.riskMax)||15} er uden for tolerance og skal eskaleres til styregruppen.`}) +
    `<div class="cards c3" style="align-items:start">
      <div class="card"><div class="card-h">${ic('alert')}<h3>Trusler</h3></div><div class="heat-wrap"><span class="yl">Sandsynlighed</span><div class="heat">${heat('t')}</div></div><div class="heat-xl">Konsekvens</div></div>
      <div class="card"><div class="card-h">${ic('trend')}<h3>Muligheder</h3></div><div class="heat-wrap"><span class="yl">Sandsynlighed</span><div class="heat">${heat('o')}</div></div><div class="heat-xl">Konsekvens</div></div>
      <div class="card"><div class="card-h">${ic('flag')}<h3>Profil</h3></div><div class="list">
        <div class="li"><div class="grow">Aktive trusler</div><b class="mono">${act.filter(x => x.type !== 'Mulighed').length}</b></div>
        <div class="li"><div class="grow">Aktive muligheder</div><b class="mono">${act.filter(x => x.type === 'Mulighed').length}</b></div>
        <div class="li"><div class="grow">Over risikoappetit</div><span class="pill ${act.some(x => x.type!=='Mulighed' && App.riskScore(x) > (num(p.tol.riskMax)||15))?'r':'g'}">${act.filter(x => x.type!=='Mulighed' && App.riskScore(x) > (num(p.tol.riskMax)||15)).length}</span></div>
        <div class="li"><div class="grow">Nærhed under 1 måned</div><b class="mono">${act.filter(x => x.proximity === 'Inden for 1 måned').length}</b></div>
        <div class="li"><div class="grow">Uden ejer</div><span class="pill ${act.some(x => !x.owner)?'a':''}">${act.filter(x => !x.owner).length}</span></div>
        ${Object.entries(resp).map(([k,v]) => `<div class="li"><div class="grow small muted">Respons: ${esc(k)}</div><span class="mono small">${v}</span></div>`).join('')}
      </div></div>
    </div>
    <div class="sec">${sel ? `<div class="banner a">${ic('target')}<div>Viser kun risici i cellen sandsynlighed ${sel[1]} × konsekvens ${sel[2]}.</div><button class="btn sm" id="heat_clr">Vis alle</button></div>` : ''}<div id="rk_reg"></div></div>`;
  $('#rk_reg', el).appendChild(App.register('risks', p.risks, {where: sel ? x => (x.type === 'Mulighed') === (sel[0] === 'o') && num(x.prob) === +sel[1] && num(x.impact) === +sel[2] : null}));
  $$('.cell', el).forEach(c => c.onclick = () => { App._heat = App._heat === c.dataset.h ? null : c.dataset.h; App.render(); });
  const clr = $('#heat_clr', el); if(clr) clr.onclick = () => { App._heat = null; App.render(); };
  if(r.id){ const x = p.risks.find(y => y.id === r.id); if(x) setTimeout(() => App.openItem('risks', x, {back:'#/risici'}), 0); }
};

/* ================= issues ================= */
T.issues = 'Issues og ændringer';
V.issues = (el, r, p) => {
  const cb = num(p.changeBudget), used = p.issues.filter(i => i.type === 'Ændringsønske' && i.status === 'Godkendt' && i.decisionBy !== 'Styregruppe').reduce((a,i) => a + num(i.costImpact), 0);
  const cnt = (t, s) => p.issues.filter(i => (!t || i.type === t) && (!s || s.includes(i.status))).length;
  const open = ['Ny','Under vurdering','Afventer beslutning'];
  el.innerHTML = App.header({title:'Issues og ændringer', proc:'Praksis · Issues', sub:'Ændringsønsker, afvigelser og problemer. Change authority kan godkende ændringer inden for ændringsbudgettet; større ændringer går til styregruppen.'}) +
    `<div class="cards c4">
      <div class="card kpi"><span class="lbl">Ændringsønsker</span><span class="val">${cnt('Ændringsønske', open)}<small> åbne</small></span><span class="foot">${cnt('Ændringsønske',['Godkendt'])} godkendt · ${cnt('Ændringsønske',['Afvist'])} afvist</span></div>
      <div class="card kpi"><span class="lbl">Afvigelser</span><span class="val">${cnt('Afvigelse fra specifikation', open)}<small> åbne</small></span><span class="foot">Fra produktbeskrivelserne</span></div>
      <div class="card kpi"><span class="lbl">Problemer</span><span class="val">${cnt('Problem eller bekymring', open)}<small> åbne</small></span><span class="foot">${cnt('', ['Afventer beslutning'])} afventer beslutning</span></div>
      <div class="card kpi"><span class="lbl">Ændringsbudget</span><span class="val">${tkr(cb - used).replace(' t.kr.','')}<small> t.kr. tilbage</small></span><div class="bar ${used > cb ? 'r' : used > cb*.8 ? 'a' : ''}"><i style="width:${cb ? Math.min(100, used/cb*100) : 0}%"></i></div><span class="foot">Brugt ${tkr(used)} af ${tkr(cb)} · <a href="#/indstillinger">ret</a></span></div>
    </div><div class="sec" id="is_reg"></div>`;
  $('#is_reg', el).appendChild(App.register('issues', p.issues));
  if(r.id){ const x = p.issues.find(y => y.id === r.id); if(x) setTimeout(() => App.openItem('issues', x, {back:'#/issues'}), 0); }
};

/* ================= kvalitet, erfaringer, dagbog ================= */
T.kvalitet = 'Kvalitet';
V.kvalitet = (el, r, p) => {
  const c = s => p.quality.filter(q => (q.result||'Planlagt') === s).length;
  el.innerHTML = App.header({title:'Kvalitetsregister', proc:'Praksis · Kvalitet', sub:'Planlagte og gennemførte kvalitetskontroller. Når en kontrol er bestået og har en godkendelsesdato, bliver produktet automatisk godkendt.'}) +
    `<div class="cards c4">${[['Planlagt','b'],['Bestået','g'],['Bestået med rettelser','a'],['Ikke bestået','r']].map(([s,k]) => `<div class="card kpi"><span class="lbl">${s}</span><span class="val">${c(s)}</span><div class="bar ${k==='r'?'r':k==='a'?'a':''}"><i style="width:${p.quality.length ? c(s)/p.quality.length*100 : 0}%"></i></div></div>`).join('')}</div><div class="sec" id="q_reg"></div>`;
  $('#q_reg', el).appendChild(App.register('quality', p.quality));
  if(r.id){ const x = p.quality.find(y => y.id === r.id); if(x) setTimeout(() => App.openItem('quality', x, {back:'#/kvalitet'}), 0); }
};
T.erfaringer = 'Erfaringer';
V.erfaringer = (el, r, p) => {
  el.innerHTML = App.header({title:'Erfaringslog', proc:'Princip · Lær af erfaringer', sub:'Erfaringer fra tidligere projekter og fra dette projekt. Brug dem ved planlægning af næste fase.', acts:`<button class="btn" id="ls_rep">${ic('doc')}Lav erfaringsrapport</button>`}) + '<div id="l_reg"></div>';
  $('#l_reg', el).appendChild(App.register('lessons', p.lessons));
  $('#ls_rep').onclick = () => App.createReport('lessons');
  if(r.id){ const x = p.lessons.find(y => y.id === r.id); if(x) setTimeout(() => App.openItem('lessons', x, {back:'#/erfaringer'}), 0); }
};
T.dagbog = 'Dagbog';
V.dagbog = (el, r, p) => {
  el.innerHTML = App.header({title:'Dagbog', proc:'Projektlederens log', sub:'Uformelle issues, handlinger og observationer. Det, der vokser sig stort, flyttes til risiko- eller issueregistret.'}) + '<div id="d_reg"></div>';
  $('#d_reg', el).appendChild(App.register('dailylog', p.dailylog));
  if(r.id){ const x = p.dailylog.find(y => y.id === r.id); if(x) setTimeout(() => App.openItem('dailylog', x, {back:'#/dagbog'}), 0); }
};

/* deep links for products, wps, people, stages, benefits */
const deep = (v, list, key, back) => { const o = V[v]; V[v] = (el, r, p) => { o(el, r, p); if(r.id){ const x = p[list].find(y => y.id === r.id); if(x) setTimeout(() => App.openItem(key, x, {back}), 0); } }; };
deep('produkter','products','products','#/produkter'); deep('arbejdspakker','wps','wps','#/arbejdspakker'); deep('organisation','people','people','#/organisation'); deep('planer','stages','stages','#/planer'); deep('business','benefits','benefits','#/business');
})();

/* PRINCE2 Projektstyring: demoprojekt midt i fase 3 (fiktive data). Datoer regnes fra i dag, så projektet altid er halvvejs. */
(function(){
'use strict';
const {uid, addDays, today, num} = App;
App.loadDemo = () => {
  const S = App.state(), T = today(), d = n => addDays(T, n);
  S.projects = S.projects.filter(p => !p.demo);
  const id = uid();
  const p = App.normalize({id, demo:true, name:'AI-studieassistent i studievejledningen', code:'DEMO-2026-07', unit:'Uddannelse og Digital', created:d(-118), phase:'cs'});
  const P = (name, role, unit, email) => ({id:uid(), name, role, unit, email});
  p.people = [
    P('Anne Mørch','executive','Uddannelsesdirektør','anne.moerch@eksempel.dk'), P('Jonas Vestergaard','senioruser','Studievejledningen'), P('Line Holm','senioruser','Studenterrepræsentant'),
    P('Rasmus Krogh','seniorsupplier','Digital, drift og infrastruktur'), P('Sara Ibsen','seniorsupplier','Nordlys AI ApS (leverandør)'), P('Peter Brandt','assurance','Økonomi og jura'),
    P('Mia Juul','changeauth','Digital, porteføljekontor'), P(App.state().user || 'Kasper Bergstrøm','pm','Digital, projekter og metoder'), P('Emil Sand','tm','Udviklingsteamet'),
    P('Nanna Friis','tm','Indhold og vejledning'), P('Ida Kjær','support','Projektkontoret')
  ];
  const st = (name, a, b, status, budget, actual, extra) => Object.assign({id:uid(), name, start:d(a), end:d(b), status, budget, actual}, extra||{});
  p.stages = [
    st('Initiering', -110, -86, 'Afsluttet', 120000, 112000, {progress:100, objective:'Projektgrundlag (PID), projektplan og detaljeret business case.'}),
    st('Analyse og design', -85, -31, 'Afsluttet', 480000, 505000, {progress:100, objective:'Behovsanalyse, løsningsdesign, databehandleraftale og DPIA.'}),
    st('Udvikling og pilot', -30, 45, 'Aktiv', 900000, 410000, {progress:55, forecast:1010000, forecastEnd:d(51), tolDays:7, tolPct:10, objective:'Videnbase, integration i studieportalen og pilot med tre uddannelser.'}),
    st('Udrulning', 46, 120, 'Planlagt', 620000, 0, {objective:'Udrulning til alle uddannelser, træning af studievejledere og tilgængelighedstest.'}),
    st('Afslutning og overdragelse', 121, 150, 'Planlagt', 130000, 0, {objective:'Overdragelse til drift, evaluering og gevinstplan.'})
  ];
  const [s1, s2, s3, s4, s5] = p.stages;
  Object.assign(p, {
    start:s1.start, end:s5.end, budget:2250000, changeBudget:150000,
    mandate:'Studievejledningen får mange gentagne spørgsmål om studieordninger, frister og regler. Ledelsen ønsker at undersøge, om en AI-baseret studieassistent kan svare på rutinespørgsmål døgnet rundt, så vejlederne får mere tid til de svære samtaler. Løsningen skal overholde GDPR og universitetets retningslinjer for generativ AI.',
    background:'Studievejledningen modtager omkring 1.200 henvendelser om måneden. Op mod halvdelen er rutinespørgsmål, der kan besvares ud fra studieordninger og regler. Ventetiden er lang i studiestart og eksamensperioder.',
    objectives:'Tid: i drift senest ved næste studiestart.\nOmkostning: inden for 2,25 mio. kr.\nKvalitet: mindst 90 % korrekte svar i pilottest.\nOmfang: alle bachelor- og kandidatuddannelser på dansk.\nRisiko: ingen kritiske GDPR-fund.\nGevinster: 30 % færre rutinehenvendelser efter et år.',
    outcomes:'Studerende får svar på rutinespørgsmål med det samme. Vejlederne bruger mere tid på personlige samtaler. Studienævnene får data om, hvad de studerende er i tvivl om.',
    scope:'Videnbase med studieordninger og regler, chatassistent i studieportalen, integration med login, pilot, træning af vejledere, overdragelse til drift.',
    exclusions:'Personlig vejledning, sagsbehandling, dispensationer og adgang til den enkelte studerendes data.',
    constraints:'Hosting i EU. Universitetets retningslinjer for generativ AI. Tilgængelighedskrav (WCAG 2.1 AA).',
    assumptions:'Studieordningerne findes i opdateret, digital form. Studievejledningen kan afsætte 0,5 årsværk i projektperioden.',
    stakeholders:'Studerende, studievejledere, studienævn, uddannelsesledere, Digital, jura, studenterrådet.',
    interfaces:'Studieportalen, login (SSO), projektet om ny hjemmeside, universitetets AI-politik.',
    approach:'Standardplatform fra leverandør, tilpasset med egen videnbase. Agil udvikling i korte iterationer inden for PRINCE2-faserne.',
    acceptance:'Senior user accepterer efter brugeraccepttest i piloten. Kriterier: 90 % korrekte svar, svartid under 4 sekunder, WCAG 2.1 AA.',
    tailoring:'Styregruppe med Executive, to senior users og to senior suppliers. Fremdriftsrapport hver 14. dag. Change authority (porteføljekontoret) må godkende ændringer op til 50.000 kr. inden for et ændringsbudget på 150.000 kr. Kvalitetsregistret føres også for de agile leverancer, så hver iteration slutter med en review.',
    approaches:{
      risk:'Risici vurderes på en skala fra 1 til 5 for sandsynlighed og konsekvens. Risikoappetit: ingen trusler med score over 15. Risikoregistret gennemgås hver 14. dag og ved faseovergange.',
      change:'Ændringsønsker under 50.000 kr. og uden konsekvens for tolerancerne godkendes af change authority. Større ændringer går til styregruppen. Alle produkter versionsstyres i projektets dokumentarkiv.',
      quality:'Hvert produkt har en produktbeskrivelse med kvalitetskriterier. Svarkvalitet testes med 300 realistiske spørgsmål. Tilgængelighed testes af ekstern partner.',
      comm:'Fremdriftsrapport hver 14. dag til styregruppen. Nyhedsbrev til vejledere hver måned. Demo for interessenter ved slutningen af hver iteration.',
      benefits:'Henvendelser måles i vejledningens sagssystem før og efter. Tilfredshed måles i den årlige studentertilfredshedsundersøgelse. Gevinstejer: Jonas Vestergaard.',
      data:'DPIA gennemført i fase 2. Databehandleraftale med leverandøren. Samtaler logges uden personhenførbare oplysninger og slettes efter 90 dage.'
    },
    tol:{timeDays:14, costPct:10, riskMax:15, scope:'Alle Must-krav leveres. Should-krav kan flyttes til drift.', quality:'Mindst 90 % korrekte svar i pilottest', benefits:'Forventede gevinster må højst falde 10 %', sust:'Hosting i EU, ingen ny hardware', scopeRag:'g', sustRag:'g'},
    bc:{
      reasons:'Rutinespørgsmål fylder op mod halvdelen af studievejledningens tid. En AI-studieassistent kan svare med det samme og døgnet rundt, så vejlederne kan bruge tiden på de studerende, der har brug for en samtale. Projektet understøtter strategien om digital service og bedre studiemiljø.',
      disbenefits:'Nogle studerende vil foretrække at tale med et menneske og kan opleve assistenten som en barriere. Vejlederne skal bruge tid på at kvalitetssikre videnbasen.',
      timescale:'Projektet varer cirka 9 måneder. Gevinsterne forventes realiseret over 4 år efter idriftsættelse.',
      viability:'Levedygtig', lastReviewed:d(-31), rate:4,
      options:[
        {name:'Gør ingenting', desc:'Vejledningen fortsætter som i dag. Ventetiden forbliver lang i spidsbelastning.', cost:0, benefit:0},
        {name:'Udvid åbningstiden', desc:'To ekstra vejledere og aftenåbent i spidsbelastning.', cost:1100000, benefit:350000},
        {name:'AI-studieassistent med menneskelig opfølgning', desc:'Assistenten svarer på rutinespørgsmål og sender videre til en vejleder, når den er i tvivl.', cost:2250000, benefit:1100000, chosen:true}
      ],
      appraisal:[{cost:2250000, benefit:0},{cost:300000, benefit:900000},{cost:300000, benefit:1100000},{cost:320000, benefit:1200000},{cost:320000, benefit:1250000}]
    }
  });
  let n = 0; const ref = pre => { p.seq[pre] = (p.seq[pre]||0) + 1; return pre + '-' + String(p.seq[pre]).padStart(3, '0'); };
  const pr = (title, parent, stage, status, extra) => { const x = Object.assign({id:uid(), ref:ref('P'), title, parentId:parent ? parent.id : '', stageId:stage.id, status, kind:'Specialistprodukt'}, extra||{}); p.products.push(x); return x; };
  const root = pr('AI-studieassistent i drift', null, s5, 'Under udvikling', {purpose:'Den samlede løsning, der overdrages til drift.', owner:'Jonas Vestergaard', due:s5.end, criteria:'Accepteret af senior user efter pilot. Driftsaftale underskrevet.'});
  const p2 = pr('Behovsanalyse og brugerrejser', root, s2, 'Godkendt', {owner:'Nanna Friis', due:d(-55), method:'Review med vejledere og studerende', criteria:'Dækker de 20 hyppigste henvendelsestyper.'});
  const p3 = pr('Løsningsdesign og arkitektur', root, s2, 'Godkendt', {owner:'Emil Sand', due:d(-40), method:'Inspektion', criteria:'Godkendt af IT-sikkerhed og arkitektur.'});
  const p4 = pr('Databehandleraftale og DPIA', root, s2, 'Godkendt', {owner:'Peter Brandt', due:d(-35), method:'Juridisk review'});
  const p5 = pr('Videnbase med studieordninger og regler', root, s3, 'Under udvikling', {owner:'Nanna Friis', due:d(10), purpose:'Kildegrundlaget, assistenten svarer ud fra.', composition:'Studieordninger, eksamensregler, frister, FAQ fra vejledningen.', criteria:'Alle gældende studieordninger. Hver kilde har en ansvarlig og en revisionsdato.', method:'Review'});
  const p6 = pr('Chatassistent integreret i studieportalen', root, s3, 'Til kvalitetskontrol', {owner:'Emil Sand', due:d(-3), criteria:'Svartid under 4 sekunder ved 200 samtidige brugere. Login via SSO. WCAG 2.1 AA.', method:'Test'});
  const p7 = pr('Pilottest med tre uddannelser', root, s3, 'Under udvikling', {owner:'Jonas Vestergaard', due:d(38), method:'Brugeraccepttest', criteria:'Mindst 90 % korrekte svar på 300 testspørgsmål.'});
  const p8 = pr('Evaluering af pilot', root, s3, 'Ikke startet', {owner:'Nanna Friis', due:d(44)});
  const p9 = pr('Træning af studievejledere', root, s4, 'Ikke startet', {owner:'Nanna Friis', due:d(100)});
  const p10 = pr('Driftsaftale og overdragelse', root, s5, 'Ikke startet', {owner:'Rasmus Krogh', due:d(140)});
  const wp = (title, tm, stage, a, b, status, progress, prods, extra) => p.wps.push(Object.assign({id:uid(), ref:ref('WP'), title, tm, stageId:stage.id, start:d(a), end:d(b), status, progress, products:prods.map(x => x.id), reporting:'Statusrapport hver fredag', tolerance:'±3 dage, ±10 % af budgettet'}, extra||{}));
  wp('Behovsanalyse', 'Nanna Friis', s2, -84, -56, 'Accepteret', 100, [p2], {effort:220, cost:160000});
  wp('Arkitektur, sikkerhed og DPIA', 'Emil Sand', s2, -70, -35, 'Accepteret', 100, [p3, p4], {effort:300, cost:240000});
  wp('Videnbase og indhold', 'Nanna Friis', s3, -28, 10, 'I gang', 60, [p5], {effort:340, cost:210000});
  wp('Integration i studieportalen', 'Emil Sand', s3, -28, -3, 'Leveret', 100, [p6], {effort:420, cost:330000});
  wp('Ydelsestest og svartider', 'Emil Sand', s3, -10, -2, 'I gang', 40, [p6], {effort:80, cost:60000, notes:'Kontrol Q-004 ikke bestået. Leverandøren optimerer søgeindekset.'});
  wp('Pilotafvikling', 'Nanna Friis', s3, 8, 38, 'Autoriseret', 0, [p7], {effort:260, cost:180000});
  wp('Brugertest og tilgængelighed', 'Emil Sand', s3, 5, 25, 'Autoriseret', 0, [p7], {effort:90, cost:70000});
  const rk = (title, type, category, prob, impact, response, owner, proximity, extra) => p.risks.push(Object.assign({id:uid(), ref:ref('R'), title, type, category, prob, impact, response, owner, actionee:owner, proximity, status:'Aktiv', raised:d(-80)}, extra||{}));
  rk('Assistenten giver forkerte svar om studieordninger', 'Trussel', 'Teknisk', 3, 5, 'Reducér', 'Jonas Vestergaard', '1 til 3 måneder', {cause:'Sprogmodeller kan finde på svar, når kilderne er uklare.', event:'Assistenten svarer forkert på et spørgsmål om frister eller regler.', effect:'En studerende handler på et forkert svar og mister en frist. Tilliden til løsningen falder.', action:'Svar kun ud fra videnbasen, vis altid kilde, send videre til vejleder ved tvivl. Ugentlig stikprøve på 50 samtaler.'});
  rk('Studerende skriver personfølsomme oplysninger i chatten', 'Trussel', 'Juridisk og GDPR', 3, 4, 'Reducér', 'Peter Brandt', 'Inden for 1 måned', {cause:'Studerende er vant til at fortælle om deres situation.', event:'Helbreds- eller sociale oplysninger gemmes i samtaleloggen.', effect:'Brud på GDPR og DPIA’en.', action:'Advarsel før chat, automatisk maskering og sletning efter 90 dage.'});
  rk('Licensprisen stiger efter piloten', 'Trussel', 'Økonomisk', 3, 4, 'Overfør', 'Rasmus Krogh', '3 til 6 måneder', {action:'Fast pris for 3 år forhandlet ind i kontrakten. Afventer underskrift.'});
  rk('Vejledere oplever assistenten som en trussel mod deres arbejde', 'Trussel', 'Mennesker og kompetencer', 3, 3, 'Reducér', 'Anne Mørch', '1 til 3 måneder', {action:'Vejledere er med i design og test. Fokus på at frigive tid til samtaler, ikke at spare stillinger.'});
  rk('Svartiden er for lang i spidsbelastning', 'Trussel', 'Teknisk', 4, 3, 'Reducér', 'Emil Sand', 'Inden for 1 måned', {action:'Optimering af søgeindeks og caching. Ny test planlagt.'});
  rk('Lav brug i piloten', 'Trussel', 'Kommunikation', 2, 4, 'Reducér', 'Line Holm', '1 til 3 måneder', {action:'Kampagne via studenterrådet og studieportalens forside.'});
  rk('Nøgleperson i udviklingsteamet stopper', 'Trussel', 'Organisatorisk', 2, 3, 'Acceptér', 'Rasmus Krogh', 'Senere end 6 måneder');
  rk('Løsningen kan genbruges af studieservice til eksamensspørgsmål', 'Mulighed', 'Strategisk', 3, 4, 'Udnyt', 'Anne Mørch', '3 til 6 måneder');
  rk('Fælles indkøb med andre universiteter sænker licensprisen', 'Mulighed', 'Økonomisk', 2, 3, 'Forstærk', 'Mia Juul', 'Senere end 6 måneder');
  rk('Integration med SSO forsinkes', 'Trussel', 'Teknisk', 1, 3, 'Reducér', 'Emil Sand', 'Inden for 1 måned', {status:'Lukket'});
  const is = (title, type, status, priority, severity, decisionBy, extra) => p.issues.push(Object.assign({id:uid(), ref:ref('I'), title, type, status, priority, severity, decisionBy, date:d(-20), raisedBy:'Kasper Bergstrøm'}, extra||{}));
  is('Understøttelse af engelsk for internationale studerende', 'Ændringsønske', 'Afventer beslutning', 'Should', 'Middel', 'Styregruppe', {raisedBy:'Line Holm', date:d(-9), costImpact:95000, timeImpact:10, desc:'Internationale studerende har bedt om, at assistenten også kan svare på engelsk.', impact:'Kræver oversættelse af videnbasen og ekstra test. Over change authority’s mandat. Kan alternativt flyttes til udrulningsfasen.'});
  is('Svartid over 4 sekunder ved 200 samtidige brugere', 'Afvigelse fra specifikation', 'Under vurdering', 'Must', 'Høj', 'Projektleder', {date:d(-2), raisedBy:'Emil Sand', desc:'Kvalitetskontrol Q-004 viste svartider på 6 til 8 sekunder.', impact:'Leverandøren forventer at løse det inden for 6 dage. Påvirker fasens slutdato.', costImpact:40000, timeImpact:6});
  is('Pilotuddannelse har trukket sig', 'Problem eller bekymring', 'Lukket', 'Must', 'Middel', 'Projektleder', {date:d(-26), decision:'Erstattet af en anden uddannelse efter aftale med uddannelseslederen.', decisionDate:d(-22)});
  is('Log over spørgsmål til studienævnene', 'Ændringsønske', 'Godkendt', 'Could', 'Lav', 'Change authority', {date:d(-24), costImpact:30000, timeImpact:0, decision:'Godkendt inden for ændringsbudgettet.', decisionDate:d(-20), raisedBy:'Jonas Vestergaard'});
  is('Leverandøren er 2 uger forsinket med administrationsmodulet', 'Problem eller bekymring', 'Under vurdering', 'Should', 'Høj', 'Projektleder', {date:d(-6), raisedBy:'Sara Ibsen', impact:'Mertimer til leverandøren og intern test. Indgår i prognosen for fasen.', costImpact:70000, timeImpact:5});
  const q = (prod, method, result, planned, extra) => p.quality.push(Object.assign({id:uid(), ref:ref('Q'), productId:prod.id, method, result, planned:d(planned), producer:prod.owner, reviewer:'Peter Brandt', approver:'Jonas Vestergaard'}, extra||{}));
  q(p2, 'Gennemgang (review)', 'Bestået', -58, {actual:d(-57), approval:d(-55), reviewer:'Jonas Vestergaard'});
  q(p3, 'Inspektion', 'Bestået med rettelser', -42, {actual:d(-41), approval:d(-38), reviewer:'Rasmus Krogh', notes:'Logning skal flyttes til EU-region. Rettet.'});
  q(p4, 'Gennemgang (review)', 'Bestået', -36, {actual:d(-36), approval:d(-35)});
  q(p6, 'Test', 'Ikke bestået', -2, {actual:d(-2), reviewer:'Rasmus Krogh', notes:'Svartid 6 til 8 sekunder ved 200 samtidige brugere. Issue I-002 oprettet.'});
  q(p6, 'Test', 'Planlagt', 6, {reviewer:'Rasmus Krogh', notes:'Genkontrol efter optimering.'});
  q(p5, 'Gennemgang (review)', 'Planlagt', 8, {reviewer:'Jonas Vestergaard'});
  q(p7, 'Brugeraccepttest', 'Planlagt', 38, {reviewer:'Line Holm'});
  const ls = (title, kind, category, recommendation, source, date) => p.lessons.push({id:uid(), ref:ref('L'), title, kind, category, recommendation, source, date:d(date), status:'Delt', by:'Kasper Bergstrøm'});
  ls('Inddrag brugerne fra dag ét', 'Bør gentages', 'Brugerinddragelse', 'Sæt mindst én vejleder og én studerende i hvert team.', 'Projekt om ny studieportal', -112);
  ls('Juridisk afklaring tager længere tid end forventet', 'Bør undgås', 'Estimering', 'Start DPIA og databehandleraftale i initieringen, ikke i designfasen.', 'Projekt om ny studieportal', -112);
  ls('Korte demoer hver 14. dag skaber ejerskab', 'Bør gentages', 'Kommunikation', 'Fortsæt i udrulningsfasen.', 'Fase 2', -33);
  ls('Ydelseskrav skal stå i produktbeskrivelsen fra start', 'Bør undgås', 'Teknik', 'Tilføj krav til svartid og belastning i alle tekniske produktbeskrivelser.', 'Fase 3', -2);
  const dl = (entry, resp, date, target, status, result) => p.dailylog.push({id:uid(), ref:ref('D'), entry, resp, date:d(date), target:target == null ? '' : d(target), status, result:result||''});
  dl('Ring til leverandøren om administrationsmodulet og få en ny dato.', 'Kasper Bergstrøm', -3, 2, 'Åben');
  dl('Book lokale til pilotworkshop med vejlederne.', 'Ida Kjær', -12, -8, 'Lukket', 'Booket.');
  dl('Spørg jura, om samtaleloggen må bruges til forbedringer.', 'Peter Brandt', -9, -1, 'Åben');
  dl('Forbered styregruppemøde om undtagelsesplanen.', 'Kasper Bergstrøm', -1, 3, 'Åben');
  const bn = (title, measure, baseline, target, value, due, status) => p.benefits.push({id:uid(), ref:ref('B'), title, measure, baseline, target, value, owner:'Jonas Vestergaard', due:d(due), status});
  bn('Færre rutinehenvendelser til studievejledningen', 'Antal henvendelser pr. måned', 'ca. 1.200', '30 % færre', 420000, 300, 'Forventet');
  bn('Svar døgnet rundt', 'Andel spørgsmål besvaret uden for åbningstid', 'Kun i åbningstiden', '80 % besvaret', 0, 200, 'Forventet');
  bn('Bedre data om de studerendes spørgsmål', 'Rapport til studienævnene', 'Ingen', 'Kvartalsvis rapport', 60000, 240, 'Forventet');
  bn('Højere tilfredshed med vejledningen', 'Studentertilfredshedsundersøgelse', '3,6 af 5', '4,1 af 5', 0, 400, 'Forventet');
  p.decisions = [
    {id:uid(), date:d(-20), k:'adhoc', l:'Ad hoc-retning', approved:true, comment:'Change authority må godkende ændringer op til 50.000 kr. Større ændringer på næste møde.', by:'Anne Mørch'},
    {id:uid(), date:d(-31), k:'fase', l:'Godkend faseplan for næste fase', approved:true, comment:'Godkendt. Hold øje med svartider og leverandørens kapacitet.', by:'Anne Mørch'},
    {id:uid(), date:d(-86), k:'projekt', l:'Godkend projektet', approved:true, comment:'PID godkendt. Tolerancer: ±14 dage og ±10 % på projektniveau.', by:'Anne Mørch'},
    {id:uid(), date:d(-112), k:'initiering', l:'Godkend initiering', approved:true, comment:'Godkendt med krav om tidlig juridisk afklaring.', by:'Anne Mørch'}
  ];
  p.checks = {CS6:true, SB1:true};
  p.requested = {k:'undtagelse', l:'Godkend undtagelsesplan', s:'Omkostningsprognosen for fase 3 er 12 % over budget. Undtagelsesrapport RP-006 anbefaler en ny baseline og at flytte engelsk til udrulningsfasen.', date:d(-1), by:'Kasper Bergstrøm'};
  // rapporter (bygges ud fra registrene)
  const R = (type, o) => p.reports.push(App.makeReport(p, type, o));
  R('pid', {date:d(-87), stage:s1});
  R('highlight', {date:d(-60), stage:s2, title:'Fremdriftsrapport · Analyse og design', texts:{summary:'Fasen forløber efter planen. Behovsanalysen er godkendt.', attention:'Ingen beslutninger kræves.'}});
  R('endstage', {date:d(-32), stage:s2, texts:{review:'Fasen leverede alle produkter. Omkostningerne endte 5 % over budget på grund af ekstra juridisk arbejde, inden for tolerancen.', rec:'Det anbefales, at styregruppen godkender planen for Udvikling og pilot.'}});
  R('highlight', {date:d(-15), stage:s3, title:'Fremdriftsrapport · Udvikling og pilot', texts:{summary:'Integrationen er næsten færdig. Videnbasen følger planen. Leverandøren melder om forsinkelse på administrationsmodulet.', attention:'Ingen beslutninger kræves endnu. Projektlederen følger leverandørens plan tæt.'}});
  R('checkpoint', {date:d(-5), stage:s3, wp:p.wps[2].id, texts:{done:'120 af 160 studieordninger er lagt ind og gennemgået.', next:'De resterende studieordninger og FAQ fra vejledningen.', issues:'Nogle studieordninger findes kun som PDF med scannede tabeller.'}});
  R('exception', {date:d(-1), stage:s3, texts:{cause:'Kvalitetskontrol Q-004 viste for lange svartider (I-002), og leverandøren er to uger forsinket med administrationsmodulet (I-005). Det giver mertimer til leverandøren og intern test.', consequence:'Prognosen for fasen er 1,01 mio. kr. mod et budget på 0,90 mio. kr. (+12 %) og en forsinkelse på 6 dage. Projektets samlede tolerance på ±10 % holdes, hvis ændringsønsket om engelsk (I-001) flyttes til udrulningsfasen. Business casen er fortsat levedygtig.', options:'1. Acceptér prognosen som ny baseline for fasen.\n2. Udskyd pilotens tredje uddannelse og hold budgettet.\n3. Stop projektet efter piloten.', rec:'Mulighed 1. Godkend en undtagelsesplan med nyt fasebudget på 1,01 mio. kr. og ny slutdato. Engelsk flyttes til udrulningsfasen.'}});
  // aktivitetslog
  const now = Date.now(), H = 36e5;
  p.activity = [
    [1, 'Anmodede styregruppen: Godkend undtagelsesplan', 'Projektleder'], [2, 'Oprettede undtagelsesrapport RP-006', 'Projektleder'], [3, 'Prognose for Udvikling og pilot opdateret', 'Projektleder'],
    [26, 'Oprettede issue I-002 Svartid over 4 sekunder', 'Teamleder'], [27, 'Kvalitetskontrol Q-004: Ikke bestået', 'Teamleder'], [50, 'WP-004 flyttet til Leveret', 'Teamleder'],
    [75, 'Oprettede statusrapport RP-005', 'Teamleder'], [140, 'Oprettede issue I-005', 'Projektleder'], [220, 'Oprettede issue I-001', 'Projektleder'], [360, 'Oprettede fremdriftsrapport RP-004', 'Projektleder']
  ].map(([h, text, by]) => ({ts:now - h*H, text, by}));
  S.projects.push(p); S.cur = id; S.role = 'pm';
  App.save(); App.toast('Demoprojektet er indlæst: fase 3 af 5, med en undtagelse til styregruppen', 'play');
  App.go('#/overblik');
};
})();

# Evalueringsplan og evidens
Ingen målinger indsamlet endnu. Start log ved første task. Gem rå evidens som issue/PR URL, commit, n8n execution ID, loguddrag og screenshot uden secrets.

## Task log
| Issue/PR | Niveau | Model | Runs | Første run succes | Spørgsmål | Stuck | Tid | Tests/build | Intervention | Resultat/evidens |
|---|---|---|---|---|---|---|---|---|---|---|
| — | — | — | — | — | — | — | — | — | — | — |

Mindst fem reelle tasks. Registrér start/slut (skeln køretid fra ventetid), retries, human intervention, acceptance criteria, reviewer findings/afgørelser, Flagged og faktisk merge/close. Første-run succes = opfyldt krav uden ny agent-run; definér denominator og håndtér afbrudte tasks. Tokens/omkostninger kun hvor observerbare; abonnement og API skelnes. Ukendt er ukendt, ikke 0.

## Funktionelle og negative tests
- Basic A: idé → refinement → menneskelig godkendelse → manuel branch → PR → Done; kommentar-loop.
- Basic B: succes, spørgsmål/svar, retry, fejl, 30 min timeout (kort konfigureret testtimeout kan teste mekanisme), duplicate requests, samtidighed, uautoriseret issue/kommentar, genstart og tab af resultat.
- Validation: ingen diff, testfejl, eksisterende tests/.github/ ændres → Flagged; faktisk CI og main-beskyttelse.
- Reviewer: rådgivende kommentar én gang pr. revision; verificér findings; ingen write/approve/merge tools.
- Isolation: test at agent ikke ser host secrets, GitHub-token eller uautoriserede netværksmål; verificér modeladgang. Dokumentér faktisk netværksgrænse.

## Eksperiment: LLM Chain vs AI Agent
Hypotese: agentens repository-adgang kan forbedre kontekst og specifikation, men koster tid/tokens og øger kompleksitet. Brug samme rå issues, repo commit, template og model hvis muligt. Baseline får foruddefineret kontekst; agent vælger read-only tools. Gem begge outputs; ingen ændring af live issues under eksperimentet uden godkendelse. Brug fx 3 parrede cases som eksplorativt design (forslag). Score hver dimension 0–2 (0 mangler/fejl, 1 delvis, 2 tilfredsstillende): korrekthed, testbarhed, scope/constraints, kodekontekst, håndtering af uklarheder. Registrér hallucinationer, latency, tokens/pris hvis tilgængelige og menneskelige rettelser. Hvis implementation sammenlignes, brug samme udgangspunkt i isolerede branches og samme tests. Rapportér begrænset sample, modelstøj og eventuelle confounders; ingen påstand om generel kausal effekt.

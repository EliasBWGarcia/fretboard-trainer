# Evalueringsplan og evidens

## M0 – manuelle smoke-tests, 7. december 2026

Codex brugte n8n-mcp til at oprette, konfigurere, validere og eksportere workflows. Brugeren kørte dem manuelt og kontrollerede resultaterne. Tiderne nedenfor gælder de observerede kørsler. Nodemålinger indgår i workflowets samlede tid.

| Test | Resultat | Måling |
|---|---|---|
| n8n Smoke Test | Bestået | 1,123 sekunder samlet |
| n8n Code-node | Bestået | 981 ms |
| GitHub Write Test, første issue-oprettelse | Bestået | 1,582 sekunder |
| Codex CLI, ikke-interaktiv smoke-test | Forventet svar returneret | 8.741 rapporterede tokens |
| OpenAI API Test | Bestået | 4,777 sekunder samlet |
| Basic LLM Chain | Bestået | 4,531 sekunder |
| OpenAI-tokenforbrug | Observeret estimat | Ca. 25 tokens |
| Workflow-eksport | Bestået JSON-kontrol | 5 workflows, 14 noder |

GitHub-testene verificerede autentificering og fem operationer: GET af labels, POST af issue, POST af label, POST af kommentar og PATCH af issue. Alle ti aftalte labels blev verificeret. Test-issues #1–#4 blev oprettet og efterfølgende lukket. OpenAI-testen brugte den eksisterende credential og `gpt-4.1-mini`. Codex-testen brugte `gpt-6.1-terra` med lav reasoning effort og skrivebeskyttet sandbox. Tokenmålingerne vedrører to forskellige tests og giver ikke i sig selv et sammenligneligt prismål.

### Observationer og begrænsninger

1. **Credential management.** MCP-forbindelsen gav først `AUTHENTICATION_ERROR`. n8n-API-nøglen var udløbet den 4. december 2026. Udskiftning af nøglen genoprettede forbindelsen. Udløbsdatoen er derfor relevant ved fejlsøgning. Udviklingsmiljøets fulde MCP-adgang afviger bevidst fra least privilege og skal holdes uden for den automatiserede agents konfiguration (D14).
2. **Identitet og menneskelig godkendelse.** API-responsen for [kommentaren på issue #4](https://github.com/EliasBWGarcia/fretboard-trainer/issues/4#issuecomment-7492762047) viste ejeren som afsender, selv om n8n skrev kommentaren med ejerens PAT. Hverken brugernavn eller `author_association` kan alene afgøre, om ejeren personligt har godkendt noget. Det samme identitetsproblem gælder andre automatiserede GitHub-handlinger. Basic A skal kunne skelne menneskelige handlinger fra automation, før kommentarer får lov til at udløse tilstandsovergange. En separat bot-identitet er en mulig løsning.
3. **Automatisk validering og funktionstest.** MCP-validatoren meldte, at cleanup-workflowets Code-node ikke returnerede objekter med en `json`-egenskab. Ved kørsel leverede noden alle fire forventede items, og de efterfølgende PATCH-kald lukkede de fire issues. Valideringsfejlen var dermed en observeret falsk positiv. Den præcise årsag i validatorens implementation er ikke undersøgt.
4. **Idempotens.** Gentagne manuelle kørsler af write-testen oprettede flere issues. En gentagelse efter et afbrudt svar kan derfor også medføre dubletter. Idempotens er endnu ikke implementeret. I factoryen skal tilstanden for en opgave og allerede behandlede handlinger kunne genkendes på tværs af forsøg.
5. **Sandbox og isolation.** Codex CLI fungerede i en skrivebeskyttet sandbox. Begrænsning af filskrivning giver ikke fuldstændig isolation og begrænser ikke nødvendigvis eksterne MCP-værktøjer. En separat arbejdsmappe og en begrænset agentkonfiguration uden personlige credentials er planlagt for runneren. Den endelige sikkerhedskonfiguration udestår til Basic B. n8n-porten er publiceret på alle værtens netværksinterfaces, selv om dashboardet bruges via localhost. Binding til localhost bør undersøges for at begrænse eksponeringen.
6. **MCP som udviklingsværktøj.** MCP gjorde det muligt at gemme og kontrollere workflowkonfigurationer. Effekten på GitHub og OpenAI blev verificeret ved brugerens manuelle kørsler. M0 viser dermed, hvordan integrationerne er udviklet og afprøvet. MCP indgår ikke som en selvstændig Advanced-udvidelse af factoryen.
7. **Eksport og genbrug.** De [fem inaktive test-workflows](../factory/n8n/workflows/m0-tests/) er eksporteret og pushet til GitHub. JSON-kontrollen bestod, og der blev ikke fundet indlejrede credential-hemmeligheder. Genimport er ikke funktionstestet. På andre instanser kan credential-referencer kræve ny konfiguration. Cleanup har fast repository-URL og faste issue-numre. De skal kontrolleres før genbrug.

## Evaluering af reelle eksamensopgaver

Start opgaveloggen ved første reelle opgave. Test-issues #1–#4 indgår hverken i loggen eller i succesraten. Gem issue-/PR-link, commit, n8n-kørsels-ID, loguddrag og screenshots uden hemmeligheder.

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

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

## M1.3: GitHub App og autentificering, 8. december 2026

Resultaterne nedenfor stammer fra projektets manuelle funktionstests. Ved eksporten blev de gemte workflowdefinitioner, deres forbindelser og skærmbilleder gennemgået uden en ny kørsel.

| Funktionstest | Observeret resultat |
|---|---|
| JWT og installationstoken | GitHub accepterede det RS256-signerede JWT. Subworkflowet slog installationen op dynamisk og hentede et kortlivet installation access token. Test-workflowet kunne kalde subworkflowet og bruge det returnerede token. |
| Installationens afgrænsning | Repository-opslaget gav `total_count = 1` og `EliasBWGarcia/fretboard-trainer`. |
| Issues og identitet | Læsning af issues, oprettelse af kommentar samt tilføjelse og fjernelse af label lykkedes. På issue #4 kan man sammenligne [kommentaren fra ejerens PAT](https://github.com/EliasBWGarcia/fretboard-trainer/issues/4#issuecomment-7492762047) med [kommentaren fra appen](https://github.com/EliasBWGarcia/fretboard-trainer/issues/4#issuecomment-7516009017). Appen vises som `fretboard-factory[bot]`. Kommentartesten er dokumenteret på GitHub. Den eksporterede testdefinition indeholder ingen kommentarnode. |
| Læseadgang | Specifikationsskabelonen kunne læses fra repositoryet. Opslag af pull requests gav HTTP 200. |
| Negativ rettighedstest | Et PUT-forsøg på at oprette en fil gav HTTP 403 med beskeden `Resource not accessible by integration`. Afvisningen var det forventede resultat for Contents med læseadgang. |

### Evidens i repositoryet

| Skærmbillede | Hvad billedet viser |
|---|---|
| [02._basic-a-architecture.png](screenshots/02._basic-a-architecture.png) | Planlagt Basic A-forløb inklusive feedback og menneskelig QA. |
| [03._github-app-permissions.png](screenshots/03._github-app-permissions.png) | Appens rettigheder og det ene valgte repository. |
| [04._github-bot-test.png](screenshots/04._github-bot-test.png) | Ejerens og bottens kommentarer på samme issue. |
| [05._github-auth-subworkflow test.png](screenshots/05._github-auth-subworkflow%20test.png) | Manuel trigger, kald til subworkflow og efterfølgende repository-opslag. |
| [06._github-auth-subworkflow.png](screenshots/06._github-auth-subworkflow.png) | Den fungerende kæde fra subworkflow-trigger via JWT til installationstoken. |
| [07._github-auth-repository-access-output.png](screenshots/07._github-auth-repository-access-output.png) | API-svar med ét valgt repository. |
| [08._github-denied-write-access-output.png](screenshots/08._github-denied-write-access-output.png) | GitHubs begrundelse for afvist filoprettelse og status 403. |

### Fejlsøgning og grænser for resultaterne

- En manglende forbindelse fra subworkflow-triggeren til JWT-noden gav tomt output og derefter HTTP 401. Inspektion af workflowets JSON viste fejlen. Forbindelsen blev genskabt. Ved eksporten fandtes rettelsen i den gemte kladde, mens MCP stadig viste en publiceret version uden forbindelsen. Efter publiceringen af rettelsen viste MCP samme versions-ID for den gemte og den publicerede definition (`254878e8-75a5-48d6-a856-7b1de2ed3b3f`). Begge indeholdt forbindelsen `When Executed by Another Workflow → JWT`. Eksportens navn, noder inklusive expressions, forbindelser, indstillinger og aktive status matchede begge definitioner. Det lukker versionsforskellen. Den manuelle funktionstest og denne læsekontrol dokumenterer ikke en automatiseret produktionskørsel.
- Begge workflows har deaktiveret lagring af manuelle kørsler, fremdrift og data fra afsluttede kørsler. Det begrænser risikoen for at gemme JWT og installationstokens, men gjorde det vanskeligere at følge et fejlslagent kald bagefter. En eksplicit liste over tilladte kaldende workflows kunne ikke vælges i brugerfladen. Årsagen er uafklaret. Den gemte indstilling er `workflowsFromSameOwner`, som afgrænser efter ejer.
- Flere input-items gav gentagne API-kald under labeltesten. I den gemte test er **Execute Once** slået til på `Remove Test Label` og `Get Specification Template`. Forkerte HTTP-metoder gav også fejl under integrationen. Den eksporterede test tilføjer labelen med POST og fjerner den med DELETE.
- Bot-identiteten er verificeret. Autorisation af menneskelige godkendelser er endnu ikke implementeret eller testet. Læsning af skabelonen verificerer repository-adgang. Skabelon og prompt blev efterfølgende afprøvet sammen i M1.4.
- De to JSON-eksporter indeholder workflowdefinitioner og dynamiske tokenreferencer. JWT-credentialen er alene repræsenteret ved navn og ID. Begge M1-eksporter blev kontrolleret uden fund af private nøgler, signerede JWT’er, adgangstokens eller client secrets. Pinned data og kørselsdata er udeladt. Ved flytning til en anden instans skal JWT-credential og testens reference til subworkflowet knyttes til de tilsvarende lokale objekter. Genimport er ikke afprøvet.

## M1.4 – Refinement Workflow, 9. december 2026

[Workfloweksporten](../factory/n8n/workflows/m1-basic-a/refinement.json) indeholder 24 noder og 23 forbindelser. Ved den tidligere MCP-kontrol matchede eksporten både den gemte og den publicerede definition for workflow `sT0nLaBcfvJ5qKSR`, version `c8d2ae7c-3656-4916-ae78-ef74da7a4e04`. Eksporten indeholder ingen fundne indlejrede hemmeligheder eller pinned execution data.

Manual Trigger og Schedule Trigger starter samme forløb. Ved femminutters polling vælges højst ét issue blandt de hentede kandidater: det laveste nummer, der tilhører ejeren, er åbent, har `Ideas` som eneste tilstandslabel, er et issue frem for en PR og har både titel og beskrivelse. Efter dubletkontrol sættes `Refining`. Workflowet henter skabelon, prompt og udvalgt projektkontekst, genererer struktureret JSON og formaterer det til Markdown. GitHub App-botten publicerer kommentaren. Issue og tilstand kontrolleres igen før `Ready for approval`.

Workflowets timeout er 180 sekunder. Lagring af vellykkede, fejlede og manuelle kørsler er slået fra. Lagring af fremdrift arver instansindstillingen, der lokalt blev verificeret som `false`. Det begrænser den tilgængelige kørselshistorik ved fejlsøgning. Genimport er ikke funktionstestet.

### Første generering for #5 – Visual guitar fretboard

Målingerne og den foreløbige manuelle vurdering nedenfor gælder **udelukkende første generering**. Specifikationen blev senere genereret igen og publiceret. Den publicerede kommentar er evidens for publiceringen og er ikke grundlaget for scoren.

Modellen rapporterede `gpt-4.1-mini-2025-04-14`. Det estimerede forbrug var 1.394 inputtokens og 1.061 outputtokens, i alt 2.455. OpenAI Chat Model-noden tog 17,875 sekunder. Se [tokenforbrug](screenshots/09._llm-chain-token-usage-issue-5.png), [kørselstid](screenshots/10._llm-chain-time-success.png) og den første specifikation i [del 1](screenshots/11._first-generated-specification-1st-part.png) og [del 2](screenshots/12._first-generated-specificaion-2nd-part.png).

| Kriterium | Score | Observation ved første generering |
|---|---:|---|
| Korrekthed | 2/2 | Brugte standardstemning, seks strenge og bånd 0–12. |
| Testbarhed | 1/2 | Krævede ikke eksplicit præcis 78 identificerbare streng-/båndpositioner. “Visually clear” og “standard desktop viewport” gav ingen entydig testgrænse. |
| Afgrænsning | 2/2 | Funktionalitet fra senere opgaver blev holdt ude. |
| Brug af kontekst | 1/2 | Antog fejlagtigt, at Vite-projektet var initialiseret. Spurgte til SVG eller CSS Grid, selv om valget var overladt til implementøren. |
| Håndtering af uklarheder | 2/2 | Første vurdering gav fuldt point. Strengenes lodrette rækkefølge stod dog stadig uafklaret. |
| **Samlet** | **8/10** | Foreløbig manuel vurdering af én generering. |

Skemavalidering sikrer, at de krævede felter har den forventede struktur. Et gyldigt felt kan stadig rumme en forkert antagelse eller et acceptkriterium, der ikke kan testes entydigt.

### Funktionstest af publicering, dubletter og fejl

| Issue | Forløb og resultat |
|---|---|
| [#5 · Visual guitar fretboard](https://github.com/EliasBWGarcia/fretboard-trainer/issues/5#issuecomment-7552598505) | Normalforløbet bestod: botten publicerede specifikationen og flyttede issuet til `Ready for approval`. Gentagne udviklingskørsler krævede manuel oprydning i dubletkommentarer. Den negative test med den færdige kontrol fandt eksisterende kommentar `7552598505` og stoppede før et nyt LLM-kald. Issuet blev manuelt sat tilbage til `Ready for approval`. Se [workflow med dubletkontrol](screenshots/13._refinement-workflow-with-idempotency.png) og [fejlbesked](screenshots/14._duplicate-specification-prevention-error-message.png). |
| [#6 · Musical note calculation](https://github.com/EliasBWGarcia/fretboard-trainer/issues/6#issuecomment-7555073767) | Den positive test af dubletkontrollen bestod. Uden en eksisterende specifikation fortsatte workflowet og publicerede kommentar `7555073767`. |
| [#7 · Note Selection](https://github.com/EliasBWGarcia/fretboard-trainer/issues/7#issuecomment-7556356864) | Første forsøg på at fremprovokere en fejl ændrede ved en fejl Use Responses API frem for model-ID og gav ikke den tilsigtede fejl. Med `factory-invalid-model-test` fulgte kæden fejlgrenen. Issuet fik `Stuck` med nul specifikationskommentarer, og Stop and Error markerede kørslen som fejlet. Efter manuel gendannelse af model og `Ideas` lykkedes en ny kørsel med kommentar `7556356864`. Se [fejltesten](screenshots/15._refinement-fault-injection-test.png) og [Stuck på issuet](screenshots/16._issue-stuck-label-after-llm-failure.png). |
| [#8 · Interactive fretboard](https://github.com/EliasBWGarcia/fretboard-trainer/issues/8#issuecomment-7557693610) | Elias observerede automatisk refinement fra Schedule Trigger. Resultatet på GitHub blev verificeret uafhængigt, herunder kommentar `7557693610`. Efterfølgende polling uden egnede issues blev ikke særskilt funktionstestet. |

Ved seneste GitHub-kontrol var #5–#8 åbne, hver med præcis én specifikationskommentar og labelen `Ready for approval`. Det giver fire forfinede opgaver og nul afsluttede kode-PR’er. Testene dækker ikke alle negative scenarier for ejerskab og tilstand. Dubletkontrollen er ikke atomisk: to overlappende kørsler kan begge læse kommentarerne før første publicering. Feedback-loop, autorisation af menneskelig feedback og dynamiske revisioner udestår til M1.5.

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

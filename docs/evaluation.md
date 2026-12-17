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

M1.4-versionen havde 24 noder og 23 forbindelser. Eksportfilen er siden opdateret til M1.5. Ved den tidligere MCP-kontrol matchede eksporten både den gemte og den publicerede definition for workflow `sT0nLaBcfvJ5qKSR`, version `c8d2ae7c-3656-4916-ae78-ef74da7a4e04`. Eksporten indeholder ingen fundne indlejrede hemmeligheder eller pinned execution data.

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

Ved afslutningen af M1.4 var #5–#8 åbne, hver med præcis én specifikationskommentar og labelen `Ready for approval`. Det giver fire forfinede opgaver og nul afsluttede kode-PR’er. Testene dækker ikke alle negative scenarier for ejerskab og tilstand. Dubletkontrollen er ikke atomisk: to overlappende kørsler kan begge læse kommentarerne før første publicering. Feedback-loop, autorisation af feedback og dynamiske revisioner blev efterfølgende gennemført i M1.5.

## M1.5 – Feedback-loop

De syv tilbageværende funktionstests nåede det forventede slutresultat. Test 3 krævede manuel genopretning efter en HTTP-fejl. Testene vedrører refinement af specifikationer. Ved afslutningen af M1.5 var fem udviklingsopgaver (#5–#9) raffineret, men endnu ingen afsluttet med en kode-PR.

### Hvilken feedback behandles?

Workflowet vælger den seneste specifikation efter revisionsnummer blandt bottens kommentarer med gyldig markør for issuet. Første revision har eksempelvis markøren `<!-- factory:specification issue=6 revision=1 -->`. Næste revision kan have `<!-- factory:specification issue=6 revision=2 feedback_through=7560724085 -->`.

Feltet `feedback_through` er ID’et på den senest behandlede feedbackkommentar. Når feltet mangler på første revision, bruges specifikationskommentarens eget ID som grænse. Kun nyere, autoriserede kommentarer indgår, sorteret efter ID. Tidligere feedback medsendes ikke igen som feedback, men dens virkning videreføres i den seneste specifikation. Se [udvælgelsen i workflowet](screenshots/17._refinement-feedback-detection-workflow.png) og [output fra udvælgelsen](screenshots/18._refinement-feedback-detection-output.png).

### Syv funktionstests

1. **Første feedback-iteration på #6.** Revision 1 angav forkerte toneindeks for E og G. Tre af seks strengindeks var korrekte. Efter ejerens feedback var alle seks korrekte i revision 2. Kravene til heltalsinput, `RangeError` og unit tests med alle 78 gyldige positioner blev præciseret. Det er krav i specifikationen. Ingen kode eller beståede unit tests blev påvist ved denne test. Se [revision 1](https://github.com/EliasBWGarcia/fretboard-trainer/issues/6#issuecomment-7555073767), [feedback](https://github.com/EliasBWGarcia/fretboard-trainer/issues/6#issuecomment-7560724085), [publiceret revision 2](https://github.com/EliasBWGarcia/fretboard-trainer/issues/6#issuecomment-7562442292) og revisionsoutput [del 1](screenshots/19._refinement-revision-output.png) og [del 2](screenshots/19.1_refinement-revision-output.png).
2. **Genkørsel uden ny feedback på #6.** `Select Refinement Task` returnerede nul items. Der kom hverken et nyt LLM-kald eller en ny specifikationskommentar. Issuet beholdt tre kommentarer og `Ready for approval`. Det viser sekventiel dubletforebyggelse. To samtidige kørsler kan stadig læse samme historik inden publicering. Se [idempotenstesten](screenshots/23._feedback-loop.idempotency-test.png).
3. **Gentagen feedback på #6.** Revision 3 blev publiceret med nyt watermark, men `Set Ready for Approval` fik HTTP 404, fordi URL-feltet stod som Fixed. Efter skift til Expression blev alene sidste node kørt igen. Issuet kom tilbage til `Ready for approval` uden en ekstra kommentar. Kommentar og label kræver to ikke-atomiske API-kald, så det første kan lykkes, selv om det andet fejler. Revision 3 tillod minimal Vitest-opsætning under Technical Constraints, men udelukkede den stadig under Out of Scope. Se [ny feedback](https://github.com/EliasBWGarcia/fretboard-trainer/issues/6#issuecomment-7562832836) og [revision 3](https://github.com/EliasBWGarcia/fretboard-trainer/issues/6#issuecomment-7562858338).
4. **Regressionstest af Ideas på #9.** Førstegenereringen publicerede revision 1 uden feedback-watermark og returnerede issuet til `Ready for approval`. Strengene var nummereret 0–5, selv om #6 havde fastlagt 1–6. Konteksten for ét issue medtager ikke automatisk beslutninger fra andre issues. Se [revision 1](https://github.com/EliasBWGarcia/fretboard-trainer/issues/9#issuecomment-7565391463).
5. **Fremprovokeret parserfejl på #9.** Tokengrænsen blev midlertidigt sænket fra 3.000 til 1. OpenAI Chat Model gennemførte kaldet, men Structured Output Parser afviste resultatet. Kædens fejludgang førte til `Stuck`, og Stop and Error markerede kørslen som fejlslagen. Ingen ny specifikation blev publiceret. Se [fejlhåndteringen](screenshots/24.refinement-error-handling.png).
6. **Manuel genopretning på #9.** Tokengrænsen blev gendannet til 3.000. Ejeren fjernede `Stuck` og satte `Ready for approval`. Den ubehandlede feedback blev brugt ved næste kørsel. Revision 2 fik korrekt watermark, og issuet endte i `Ready for approval`. Strengnummereringen blev rettet, men modellen antog fortsat, at dele af applikationen og toneberegningsfunktionen fandtes, trods eksplicit feedback om det modsatte. Se [feedback](https://github.com/EliasBWGarcia/fretboard-trainer/issues/9#issuecomment-7565559633) og [revision 2](https://github.com/EliasBWGarcia/fretboard-trainer/issues/9#issuecomment-7565776210).
7. **Automatisk polling på #6.** Den 9. december 2026 blev feedback publiceret kl. 22:11:33 og revision 4 kl. 22:15:30. De **237 sekunder** omfatter ventetid på polling og behandling frem til publicering. Modelkaldets varighed kan ikke udledes heraf. Elias bekræftede, at der ikke var en manuel kørsel, og resultatet blev efterfølgende verificeret på GitHub. Revision 4 løste Vitest-modstriden og bevarede kravet om uafhængigt definerede forventede testværdier. Ved kontrollen havde issuet syv kommentarer og `Ready for approval`. Se [feedback](https://github.com/EliasBWGarcia/fretboard-trainer/issues/6#issuecomment-7565962565), [revision 4](https://github.com/EliasBWGarcia/fretboard-trainer/issues/6#issuecomment-7566062827) og [det samlede workflow](screenshots/22._feedback-loop-end-to-end.png).

### Faglig vurdering og testgrænser

JSON Schema fangede den strukturelle fejl i test 5. Et svar, der passerer parseren, kan stadig indeholde forkerte toneindeks, modstridende krav eller antagelser om kode, som ikke findes. Feedbacken på #6 viser, hvilke konkrete faglige fejl et menneske kunne få rettet. To genereringer med samme promptgrundlag gav forskellige formuleringer og afgrænsninger, selv ved temperatur 0,2. Udvælgelse, revisionsnummer og watermark beregnes derimod deterministisk i JavaScript.

GitHub bevarer revisionssporet mellem kald til den tilstandsløse kæde. Tidligere specifikation, ny feedback, skabelon og udvalgt projektkontekst gør en revision mulig uden separat hukommelsesdatabase. En længere prompt kan øge tokenforbruget. Merforbruget ved iteration er en forventet afvejning, og der er ikke opgjort en målt forskel. Se [registreret tokenforbrug](screenshots/20._refinement-revision-token-usage.png) og [kørselstid for en revision](screenshots/21._refinement-revision-execution-time.png).

Autorisationskontrollen for feedback er implementeret, og ejerens feedback er positivt funktionstestet. En særskilt negativ test med en anden menneskelig bruger er bevidst fravalgt i det individuelle projekt. Hverken watermark eller kontrol af issuets tilstand låser samtidige kørsler. Der findes heller ikke en særskilt mekanisme til genopretning efter alle API-fejl.

### Eksportkontrol

MCP bekræftede, at den gemte og den publicerede definition af `Factory - Refinement` matchede [eksporten](../factory/n8n/workflows/m1-basic-a/refinement.json), version `40f25565-d138-44c9-b6a6-1e1a84f98093`. Valideringen fandt 26 noder, 25 gyldige forbindelser, 25 validerede expressions og 0 fejl. De tre advarsler vedrørte Execute Once på noderne til projektkontekst, refinement-prompt og specifikationsskabelon.

Tokengrænsen var gendannet til 3.000, Schedule Trigger var sat til fem minutter, og URL’en i `Set Ready for Approval` var en expression. Eksportkontrollen fandt ingen indlejrede hemmeligheder, adgangstokens, private nøgler eller pinned execution data.

## M1.6 – Start Task

Fire manuelle integrationstests bestod. Uden godkendte kandidater blev ingen opgave startet. Da ejeren godkendte #6, leverede workflowet [revision 4](https://github.com/EliasBWGarcia/fretboard-trainer/issues/6#issuecomment-7566062827) og branch `issue-6` til manuel agentstart. En gentagelse startede ikke opgaven igen. Da #5 midlertidigt fik Approved, mens #6 var i Building, blev også denne start blokeret. Den efterfølgende automatiske start af #5 er tidsfæstet i M1.8. Se [Start Task](screenshots/25._start-task-workflow.png) og [kontrollen for en aktiv opgave](screenshots/26._single-active-task-guard.png).

[Start Task](../factory/n8n/workflows/m1-basic-a/start-task.json) kontrollerer først alle åbne issues for Building, bortset fra PR’er. Blandt egnede ejer-issues med titel, beskrivelse og Approved som eneste tilstandslabel vælger den højst ét, med laveste issue-nummer først. Ufuldstændig paginering stopper behandlingen. For hvert issue undersøges seneste tilføjelse eller fjernelse af Approved. Seneste hændelse skal være en tilføjelse fra bruger-ID `179688334`, type `User`, med `performed_via_github_app` lig null. Sammenfaldende tidspunkter for de seneste ændringer giver ingen start.

Specifikationen vælges efter højeste gyldige revision i kommentarer fra bot-ID `366469259` med markør for netop dette issue. Tvetydige revisionsnumre afvises. Godkendelsen skal ligge strengt efter specifikationens oprettelse og seneste redigering. Før labelopdateringen genlæses issue-nummer, ejer, åben tilstand, labels og `updated_at`. Øvrige labels bevares, og GitHubs svar kontrolleres. Overdragelsen indeholder `issueNumber`, `issueTitle`, `issueUrl`, `specificationRevision`, `specificationCommentId`, `specification`, `branchName` og `status: Building`. Elias starter coding agenten manuelt.

## M1.7 – PR Tracking

For [issue #6](https://github.com/EliasBWGarcia/fretboard-trainer/issues/6) fandt workflowet [PR #10](https://github.com/EliasBWGarcia/fretboard-trainer/pull/10) og flyttede Building til Your QA. En gentagelse med samme åbne PR gav nul items fra `Select PR Transition`. Elias kørte alle 95 tests med succes på 213 ms og mergede PR’en. Workflowet flyttede derefter issuet til Done. Merge-commit: `907346b123d96924f3d0e4ab299ccd318fffcd08`. Se [QA-overgangen](screenshots/27._pr-tracking-your-qa.png), [output for #6 og #10](screenshots/27.1_pr-tracking-your-qa-output.png), [Elias’ testresultat](screenshots/28._manual-qa-test-results.png) og [Done med merge som begrundelse](screenshots/29._pr-tracking-done.png).

[PR Tracking](../factory/n8n/workflows/m1-basic-a/pr-tracking.json) bruger tilstandshistorikken til at afgrænse den aktuelle Building-cyklus. PR’en skal være oprettet efter indgangen i Building, komme fra præcis `issue-N` i projektets repository og have `main` i samme repository som mål. Før Your QA kræves én entydig, åben PR uden draft-status. Før Done på et åbent issue kræves en PR oprettet før QA og et `merged_at` efter indgangen i QA. En blot lukket PR, en gammel PR eller en merge før observeret QA er utilstrækkelig. En lukket opgave med ejer og én gyldig fabrikstilstand kan derimod få Done uden tilknyttet PR. Det kan betyde annullering.

Workflowet vælger højst én overgang, genlæser relevante PR’er, labelhændelser og issuet og kontrollerer, at overgangen stadig er gyldig. Det bevarer andre labels og kontrollerer de returnerede labels. De syntetiske tests af bl.a. forældede og lukkede, umergede PR’er undersøger beslutningslogikken. Kørslerne på #6 og #5 afprøvede integrationen med levende GitHub-data. De sekventielle gentagelser dokumenterer dubletforebyggelse ved uændret tilstand. Der er fortsat et tidsrum mellem sidste læsning og skrivning, hvor en anden kørsel kan ændre tilstanden.

## M1.8 – automatisk end-to-end-test på #5

På [issue #5](https://github.com/EliasBWGarcia/fretboard-trainer/issues/5) modsagde rækkefølgen af stemningslabels i [revision 2](https://github.com/EliasBWGarcia/fretboard-trainer/issues/5#issuecomment-7580989657) kravet om øverste og nederste streng. Efter yderligere feedback fastlagde [revision 3](https://github.com/EliasBWGarcia/fretboard-trainer/issues/5#issuecomment-7581114247) rækkefølgen **High E, B, G, D, A, Low E** oppefra og ned. Sammen med de forkerte toneindeks på #6 og den manglende kontekst fra andre issues på #9 viser det, hvorfor selv en skemagyldig specifikation kræver fagligt review.

**Observeret forløb 10. december 2026 (CET).** Tiden i højre kolonne er afstanden til den foregående hændelse.

| Hændelse | Klokkeslæt | Forløbet tid |
|---|---:|---:|
| Første feedback | 10:08:11 | — |
| Revision 2 publiceret | 10:10:41 | 2 min 30 s |
| Anden feedback | 10:13:11 | 2 min 30 s |
| Revision 3 publiceret | 10:15:42 | 2 min 31 s |
| Elias sætter Approved | 10:17:15 | 1 min 33 s |
| Start Task sætter Building automatisk | 10:19:57 | 2 min 42 s |
| PR #11 oprettet | 10:32:53 | 12 min 56 s |
| PR Tracking sætter Your QA automatisk | 10:34:47 | 1 min 54 s |
| Elias merger | 10:41:08 | 6 min 21 s |
| PR Tracking sætter Done automatisk | 10:44:47 | 3 min 39 s |

Fra første feedback til Done gik **36 min 36 s**. Intervallerne frem til revision 2, revision 3, Building, Your QA og Done omfatter ventetid på femminutters polling samt API- og workflowbehandling. Hændelserne kan ikke isolere pollingventetid, modeltid eller n8ns faktiske eksekveringstid. Perioden fra Building til PR omfatter manuel agentstart og implementering. Fra Your QA til merge indgår menneskelig QA.

[PR #11](https://github.com/EliasBWGarcia/fretboard-trainer/pull/11) leverede en React/Vite-frontend med seks strenge, 13 båndkolonner og 78 identificerbare positioner. Implementeringscommit: `b3a5c1ed355791e002d8f142c3c1db1a45e971a6`. Merge-commit: `bf0bed0fed33b779c6b5d5d76f3bbb7760f0c9d1`. De 95 eksisterende tests var uændrede. Én ny renderingstest dækkede gribebrættet. Elias genkørte selv agentens tests: **96/96 bestod på 418 ms**. Han inspicerede også det [renderede gribebræt](screenshots/30._generated-fretboard-human-qa.png). Codex rapporterede et vellykket produktionsbuild og layoutkontrol ved 1024, 1280 og 1920 px. En særskilt menneskelig gentagelse af buildet og alle tre bredder er ikke dokumenteret. Skærmlæseradfærd er ikke manuelt testet. Der forelå intet skærmbillede nr. 31 ved gennemgangen.

Basic A har dermed bestået den tekniske end-to-end-test med planlagt polling, menneskelig godkendelse, manuel agentstart, QA og merge. Genkørsel af agentens tests er evidens for regressionstest. Ved afslutningen af Basic A udestod automatiseret uafhængig validering af ændringer, Docker-isolation og Basic B-runneren. Godkendelseshændelsen tilskrives ejerens GitHub-konto. Hændelsen alene kan ikke skelne et fysisk klik fra automatisering med ejerens personlige token.

### Kontrol af eksporter 10. december

| Publiceret workflow | Versions-ID (gemt og publiceret) | Noder / forbindelser | Fejl / advarsler |
|---|---|---:|---:|
| Refinement | `40f25565-d138-44c9-b6a6-1e1a84f98093` | 26 / 25 | 0 / 3 |
| Start Task | `2cfa17ba-d6ee-4129-9e6d-9e7a5c583db5` | 12 / 11 | 0 / 0 |
| PR Tracking | `8a271d64-eddf-46a5-b834-b3b479cca39d` | 14 / 13 | 0 / 0 |
| GitHub App Authentication | `254878e8-75a5-48d6-a856-7b1de2ed3b3f` | 4 / 3 | 0 / 0 |

MCP viste overensstemmelse mellem gemt og publiceret definition for alle fire. Refinements tre advarsler angik Execute Once ved hentning af skabelon, prompt og projektkontekst. De fire eksporter indeholder konfiguration, credential-referencer og dynamiske tokenudtryk. Der blev ikke fundet indlejrede adgangstokens, private nøgler, credential-hemmeligheder eller pinned data. Dette var en læse- og konfigurationskontrol. Genimport er ikke funktionstestet.

## M2.2 – Express Runner Foundation

Den 10. december 2026 afprøvede Elias runneren på MacBook’en med syntetiske opgaver. Testene vedrører HTTP, eksekveringstilstand og lagring. De tæller ikke med blandt de fem krævede udviklingsopgaver, og varigheden af en mock-kørsel siger intet om coding agentens ydelse.

### Manuelle funktionstests

| Nr. | Forsøg | Observeret resultat og evidens |
|---|---|---|
| 1 | Server og health | Express lyttede på `127.0.0.1:3001` i mock-tilstand. GET af `/health` gav 200 med `status: ok` og `executionEnabled: true`. |
| 2 | Autentificering | Både manglende og forkert Bearer-token gav 401 med samme generiske fejltekst. |
| 3 | Asynkron eksekvering | POST gav 202. Omgående polling gav 200 og `running`. Senere var samme kørsel `finished/done`. For `7e2c7678-1047-46ba-bc91-70cc75b34773` var start og slut `2026-12-10T16:27:33.421Z` og `2026-12-10T16:27:38.433Z`, en registreret varighed på **5012 ms**. Mock-eksekveringen ændrede ingen kode. [Gemt slutresultat](screenshots/39._runner-persistence-after-restarted-server.png) |
| 4 | Én aktiv kørsel | A fik 202. B fik 409 med `Another run is active`, mens A kørte, og derefter 202, da A var færdig. De manuelle kald kom lige efter hinanden. Testpakken starter også konkurrerende kald parallelt. [Reservation og frigivelse](screenshots/32._runner-concurrency-test.png) |
| 5 | Idempotens | Samme input og request-ID gav 200 med det oprindelige run-ID og `finished`. En anden specifikation med samme request-ID gav 409 med `requestId already used with different input`. [Gentagelse](screenshots/33._runner-idempotency-replay.png) og [konflikt](screenshots/34._runner-idempotency-conflict.png) |
| 6 | Inputvalidering og opslag | Branch `main` og tom specifikation gav hver 400. Opslag på et ukendt UUID i gyldigt format gav 404. [Branch](screenshots/35._runner-invalid-branch.png), [specifikation](screenshots/36._runner-empty-specification.png) og [run-ID](screenshots/37._runner-unknown-run.png) |
| 7 | Persistens | Efter de tre accepterede kørsler lå der præcis tre JSON-filer med rettighederne 0600. Ved genstart var run-ID, tidsstempler og resultat bevaret. Gentaget POST gav 200 med oprindeligt ID. [Filer og rettigheder](screenshots/38._runner-persisted-files.png), [opslag efter genstart](screenshots/39._runner-persistence-after-restarted-server.png) og [gentaget POST](screenshots/40._runner-idempotency-after-restarted-server.png) |
| 8 | Genopretning efter SIGKILL | Bestået. Den accepterede kørsel kunne efter genstart hentes med samme UUID, `finished` og `stuck`. Se evidensgennemgangen nedenfor. |
| 9 | Timeout | Ved en grænse på 1000 ms gav POST 202 og efterfølgende GET 200 med `finished/stuck` og `Execution timed out.`. Fra `2026-12-10T17:38:00.036Z` til `2026-12-10T17:38:01.043Z` gik **1007 ms**. Elias gendannede derefter 1800000 ms før netværkstesten. [Timeout](screenshots/44._runner-timeout-test.png) |
| 10 | Containerens netværksvej | Node.js `fetch` inde i `n8n-local-n8n-1` nåede `http://host.docker.internal:3001/health`. Svaret var 200 med `status: ok` og `executionEnabled: true`, mens runneren var bundet til loopback. Forsøget dækkede det offentlige endpoint. Autentificerede kald fra en HTTP Request-node og et samlet n8n-workflow udestår. [Kald fra containeren](screenshots/45._runner-docker-connectivity.png) |

**Evidens for test 8.** Nr. 41 viser 202, run-ID `31b5b64a-55e7-4607-9623-4c93878f92dc` i Location-headeren og kommandoen `kill -KILL` på runnerens PID. Nr. 42 viser, at runneren igen lytter på port 3001. Nr. 43 viser 200 for præcis samme ID med begrundelsen `Execution was interrupted by a runner restart.` Det dokumenterer, at posten var tilgængelig efter genstart. Den absolutte datasti og en kvittering for processtoppet er ikke begge udskrevet i billedserien. Der ses intet nyt forsøg. I den automatiserede test dræbes en særskilt Node-proces, og runneren åbner eksplicit samme midlertidige mappe igen. Testen kontrollerer slutresultatet på disk, genbrug af ID og én fil. Gennemgangen af opstartskoden viser, at den gemmer et afbrudt resultat uden at kalde eksekveringsfunktionen. Testen har ingen særskilt kaldetæller. Dens indsprøjtede assertion ved et uventet kald kan blive fanget af runnerens almindelige fejlhåndtering. [Accept og SIGKILL](screenshots/41._runner-interrupted-execution.png), [genstart](screenshots/42._runner-restart.png) og [genoprettet post](screenshots/43._runner-crash-recovery.png)

### Automatiserede tests og fejlhåndtering

| Kørsel fra `factory/runner` | Bestået | Fejlet | Sprunget over | Samlet tid |
|---|---:|---:|---:|---:|
| Elias, `npm ci` efterfulgt af `npm test` | 13 | 0 | 0 | 5511,64975 ms (tests) |
| Ny kørsel af `npm test` ved reviewet | 13 | 0 | 0 | 5513,377167 ms |

Elias observerede nul kendte sårbarheder i de auditerede afhængigheder ved installationen. Reviewet gentog testpakken. Den forventede fejlmeddelelse om lagring af slutresultatet kom under en bestået negativ test. Her flytter testen datamappen for at fremprovokere skrivefejlen. Runneren holder pladsen reserveret og svarer 503, så næste kørsel ikke overtager efter et resultat, der aldrig blev gemt. Fejler den første skrivning, returneres 503 før eksekvering, og pladsen frigives. Det er den afprøvede fail-closed-adfærd.

Inputkontrollen afviser ekstra felter, tomme strenge, ugyldige numre og uoverensstemmelse mellem issue, URL og branch. HTTP-laget begrænser JSON til 128 KiB og autentificerer før behandling af request body. Reservation og første skrivning foregår i samme synkrone forløb før `setImmediate` starter mock-eksekveringen. Det forklarer, hvorfor samtidige forsøg med forskellige ID'er kun får én accept, og hvorfor en identisk gentagelse kan få samme ID, mens kørslen er aktiv. Fejl i eksekveringsfunktionen bliver til et generisk `stuck`-resultat. Timeouttesten bekræfter, at et sent svar ikke overskriver dette resultat. [HTTP-ruter](../factory/runner/src/routes/runs.js), [kørselsstyring](../factory/runner/src/services/runService.js) og [testpakke](../factory/runner/tests/runner.test.js)

### Reviewfund og driftsgrænser

- **Genstart kræver eksklusiv adgang til datamappen.** Opstarten genopretter poster, før serveren binder porten. En ekstra proces kan derfor markere den første proces’ aktive kørsel som afbrudt, selv hvis den selv bagefter afvises på den optagne port. Det følger af kalderekkefølgen. Der er ikke udført en manuel test med to runnerprocesser. [Serverstart](../factory/runner/src/server.js)
- **Timeout sætter en grænse for svaret.** Runneren sender et abortsignal og kan frigive pladsen, når timeoutresultatet er gemt. En eksekveringsfunktion, der ignorerer signalet, kan fortsætte. Terminering af Codex og eventuelle underprocesser kræver særskilt verifikation, når de bliver integreret.
- **Datamappen er en tillidsgrænse.** Nye mapper oprettes med 0700, og nye filer med 0600. En allerede eksisterende mappes rettigheder strammes ikke. Input ligger i klartekst. Bearer-headeren gemmes ikke, men følsomme oplysninger indsat i selve specifikationen ville følge med. Opstarten kontrollerer bl.a. UUID, filnavn, request-ID og status, men genvaliderer ikke hele inputtet, resultatet eller tidsstemplerne i en eksisterende fil. Atomisk omdøbning beskytter udskiftningen af én fil. Der er ingen eksplicit `fsync`, transaktion på tværs af filer eller distribueret lås. Test 8 dækkede processtop, ikke strømsvigt. [Fillager](../factory/runner/src/services/runStore.js)
- **Identitet og eksponering.** Det delte token giver adgang til alle kørsler og identificerer ingen individuel klient. Runneren efterprøver heller ikke den menneskelige GitHub-godkendelse. Elias observerede, at n8n-containerens port 5678 var publiceret på alle værtens IPv4- og IPv6-interfaces. Eksponeringen skal vurderes separat fra runnerens binding til 127.0.0.1.
- **Driftssignaler og vækst.** Health viser valgt eksekveringstilstand. Ved en fejl i slutlagringen kan health stadig svare 200, selv om nye kørsler får 503. Alle gemte kørsler indlæses i hukommelsen ved opstart. Der er ingen automatisk sletning af ældre poster.
- **Dokumentation og privatliv.** Billederne 32–45 er gennemgået visuelt. Nr. 42 viser det syntetiske lokale testtoken. Terminalprompterne viser lokalt bruger- og maskinnavn, og nr. 38 viser også en midlertidig sti. Der blev ikke fundet synlige produktionscredentials.

M2.2 blev funktionelt verificeret for én runnerproces i mock-tilstand.

## M2.3 – live-verifikation

| Forsøg | Varighed | Observeret resultat |
|---|---:|---|
| Første Codex-kørsel | 29,861 s | `finished/done`. Elias kørte den genererede funktion og fik `hello OK`. Genstart med samme lager og Codex-hjem bevarede resultat og tidsstempler. |
| Første timeout | 60,087 s | `stuck` med ubekræftet processtop. Elias kvitterede efter manuel kontrol og bevarede den oprindelige fejl og tidsstemplerne. |
| Endelig timeout · `42085e49-b813-4359-91af-d7380a9bb3b8` | 60,224 s | `finished/stuck`, `Execution timed out.` De observerede processer og grupper ophørte. Ingen operatørkontrol krævet. |
| Efterfølgende kørsel · `4a72bbc8-6b19-4834-8d98-7fc725becbda` | 10,418 s | `finished/done` i samme miljø. |

Elias kørte 19/19 runner-tests før den sidste rettelse. På slutversionen rapporterede Codex 20/20 runner-tests og 96/96 applikationstests. Proceskontrollen er macOS-specifik. En efterkommer, som forlader træet før første observation, kan undslippe. Smoke-testene indgår alene som funktionel verifikation. Opgavetallet er 2/5.


## M2.4 – live-verifikation af Git-integration

Den godkendte smoke-test på [issue #12](https://github.com/EliasBWGarcia/fretboard-trainer/issues/12#issuecomment-7618530268) brugte specifikationsrevision 1. Kørsel `af6c2912-18f9-4d70-b602-2a282ed5bb16` endte `finished/done`. GitHub-autentificering via `RUNNER_GITHUB_TOKEN` og `GIT_ASKPASS` lykkedes. ChatGPT kontrollerede uafhængigt branchens tip, commit-SHA, forælder, filændring og indhold på GitHub. `issue-12` pegede på `7b13a676e28bbef2d2fd81867f871004318ca253`, som alene tilføjede `fretboard-trainer/git-smoke.md`. [GitHub-commit](https://github.com/EliasBWGarcia/fretboard-trainer/commit/7b13a676e28bbef2d2fd81867f871004318ca253)

Codex rapporterede 23/23 runner-tests og 96/96 applikationstests. Applikationstestene blev kørt før autentificeringsændringen. Agenten kunne ikke køre `git status`, fordi Git-metadata ligger uden for kildearbejdsområdet. Smoke-testen tæller alene som integrationsverifikation. Opgavetallet er fortsat 2/5.


## M2.5 – Basic B

Den 11. december 2026 stoppede #7 ved PR-oprettelsen med `Resource not accessible by integration`. Runneren havde allerede pushet `4c8d4ea3d101f5405c5567d7e5605352c4f22e42`. Efter godkendelse af GitHub App-installationens PR-skriverettighed genbrugte Elias committen til PR #13 uden endnu en agentkørsel. #8 og #9 gennemførte det automatiske Basic B-forløb frem til PR. Agenten kunne ikke køre Vitest i sit begrænsede miljø på disse tre opgaver, da afhængighederne manglede. Testtallene i opgaveloggen kommer fra Elias’ separate QA.

**Spørgsmål og genoptagelse.** På #16 returnerede kørsel `3192d278-00d1-4242-8c5f-ac19fa9fc025` et spørgsmål. n8n kommenterede og satte Waiting for you. Ved næste manuelle workflowkørsel godkendte n8n ejerens kørselsspecifikke svar og satte Approved. En efterfølgende kørsel genoptog opgaven og oprettede PR #17 automatisk. Den eneste ændring var `fretboard-trainer/question-smoke.md` med præcis `BASIC-B-RESUME-VERIFIED` uden afsluttende linjeskift. PR’en blev lukket uden merge.

**Stuck.** På #18 returnerede kørsel `3ab14ac6-4e54-4827-a374-b33973e77804` teksten “Controlled failure for Basic B integration testing.” n8n kommenterede og satte Stuck. Der blev ikke oprettet en PR. Begge integrationstests er udeladt fra udviklingsopgavernes antal.

**Planlagt polling.** Start Task kørte kl. 16:33:26 og 16:38:26 lokal tid på henholdsvis 2,667 og 2,04 s. PR Tracking kørte kl. 16:43:35 på 2,228 s. Disse målinger dokumenterer planlagt aktivering. Opgaveforløbene ovenfor brugte manuel start af workflowene. Eksekveringsdata blev midlertidigt gemt til kontrollen, hvorefter lagringen blev deaktiveret igen.

På det samlede main efter de tre merges genkørte Codex de model-fri checks. 23/23 runner-tests og 119/119 applikationstests bestod. n8n MCP validerede begge publicerede Basic B-workflows og den manuelle health-kontrol med nul fejl og advarsler.

### Evidensindeks for M2.5

- [51. #7 · Note Selection](screenshots/51._m25-issue7-note-selection-ui.png)
- [52. 98/98 i menneskelig QA](screenshots/52._m25-issue7-human-qa-tests.png)
- [53. PR Tracking](screenshots/53._m25-pr-tracking-basic-b-success.png)
- [54. Start Task](screenshots/54._m25-start-task-basic-b-success.png)
- [55. #8 · 102/102 i menneskelig QA](screenshots/55._m25-issue8-human-qa-tests.png)
- [56. #9 · valideringsvisning](screenshots/56._m25-issue9-validation-ui.png)
- [57. 119/119 i menneskelig QA](screenshots/57._m25-issue9-human-qa-tests.png)
- [58. #16 · spørgsmål](screenshots/58._m25-agent-question.png)
- [59. #18 · Stuck](screenshots/59._m25-agent-stuck.png)
- [60. Start Task · planlagte kald](screenshots/60._m25-scheduled-executions.png)
- [61. PR Tracking · planlagt kald](screenshots/61._m25-pr-tracking-scheduled-execution.png)

## Codex 0.178.0 – 17. december 2026

Afleveringsreviewet gav 22/23 beståede runner-tests uden den ydre sandbox. Genstartstesten fejlede med `Dedicated Codex home failed validation.` Den installerede CLI var opgraderet til 0.178.0, mens kontrollen kun kendte fingeraftrykket for 0.174.0. En ren initialisering uden credentials eller modelsession gav fingerprint `c120ae6b8f26e0a5373f48408e2cbcffc5e25ceb1268f666d8d55f119515f933`. Det er tilføjet til en fast allowlist efter gennemgang af bundlens skill-instruktioner og filoversigt. Det tidligere fingeraftryk bevares; runtime-indhold bliver ikke automatisk betroet.

Efter rettelsen bestod `npm test` i `factory/runner` **25/25 tests**, 0 fejl og 0 oversprungne, på **7641,76575 ms**. Den eksisterende genstartstest og dens assertions er bevaret. To nye tests kontrollerer den installerede CLI's faktiske MCP-preflight, afvisning af ændrede skills før næste eksekvering, manglende filer, hardlinks og et vilkårligt skills-træ ved første opstart. Eksisterende tests kontrollerer også ekstra mapper, symlinks og ændret skill-indhold ved serverstart. Meddelelsen om fejlet lagring kom fra den beståede negative persistens-test.

Kørslen foregik uden den ydre sandbox, fordi proceskontrollen bruger macOS libproc. System-skills initialiseres af den rigtige CLI, mens modelresultater i genstartstesten leveres af en lokal fixture. Ingen modelkald, GitHub-skrivninger eller n8n-livekørsel indgår i denne verifikation. Den fulde live-verifikation fra 11. december gælder fortsat 0.174.0.

## Lukkede issues til Done – 17. december 2026

Basic B's PR Tracking behandlede kun `Your QA` med en verificeret merge. Det efterlod eksempelvis #18 som lukket med `Stuck`. GitHub API bekræftede, at lukkehændelse `39035402712` den 11. december kl. 15:12:17 UTC blev udført af Elias' konto som `User` uden GitHub App. Tidspunktet matcher issuets `closed_at`.

Workflowet håndterer nu også ejerens lukkede issues fra alle gyldige, ikke-afsluttede fabrikstilstande. Lukning og merge har forskellige resultatbegrundelser. Den nye IF-node undgår et opslag på et ikke-eksisterende PR-nummer, og begge grene genkontrollerer issue og evidens før labelændringen. Identitet, entydig state-label, komplet pagination, genåbning, ændret historik og genkørsel er dækket af tests.

`node --test factory/n8n/tests/pr-tracking.test.mjs` bestod **20/20 tests**, 0 fejl og 0 oversprungne, på **110,581959 ms**. Testene eksekverer JavaScript direkte fra JSON-eksporten og følger dens IF-forbindelser med syntetiske REST-svar. Merge efter QA og kravet om Elias som merge-aktør er også testet. Der skrives ikke til GitHub fra testpakken.

MCP validerede både eksport og den opdaterede n8n-definition: **16 noder, 16 gyldige forbindelser, 16 expressions, 0 fejl og 0 advarsler**. Validatoren foreslog generel fejlhåndtering; workflowets eksisterende stop ved API-fejl bevares. Rettelsen blev publiceret på `OM8Oxk8qJsgbaqrB`; både `versionId` og `activeVersionId` var `252f8511-5c3b-4982-9634-dd4ec6271a4e`, og genlæsning viste samme noder, forbindelser og indstillinger som eksporten. Ved den umiddelbare efterkontrol stod #18 endnu som `Stuck`; overgangen afventer planlagt polling. Der vælges højst én opgave pr. kørsel, med laveste issue-nummer først. #16 var også lukket og afventede overgangen fra `Your QA`.

## Evaluering af reelle eksamensopgaver

Fem af fem krævede implementeringsopgaver er merget af Elias og har Done. Test-issues #1–#4 indgår hverken i loggen eller i succesraten. Gem issue-/PR-link, commit, n8n-kørsels-ID, loguddrag og screenshots uden hemmeligheder.

## Task log
| Issue/PR | Niveau | Model | Runs | Første run succes | Spørgsmål | Stuck | Tid | Tests/build | Intervention | Resultat/evidens |
|---|---|---|---|---|---|---|---|---|---|---|
| #6 Musical Note Calculation / [PR #10](https://github.com/EliasBWGarcia/fretboard-trainer/pull/10) | Basic A | — | — | — | — | — | — | 95/95, 213 ms (Elias) | Manuel QA og merge | Merget, Done |
| #5 Visual guitar fretboard / [PR #11](https://github.com/EliasBWGarcia/fretboard-trainer/pull/11) | Basic A | — | — | — | — | — | 36 min 36 s fra feedback til Done | 96/96, 418 ms (Elias). Build bestået (Codex) | Korrigerende feedback, visuel QA og merge | Merget, Done |
| #7 Note Selection / [PR #13](https://github.com/EliasBWGarcia/fretboard-trainer/pull/13) | Basic B | — | — | — | — | — | — | 98/98 (Elias) | Manuel PR-genopretning, QA og merge | Merget, Done |
| #8 Interactive fretboard / [PR #14](https://github.com/EliasBWGarcia/fretboard-trainer/pull/14) | Basic B | — | — | — | — | — | — | 102/102 (Elias) | Automatisk PR, menneskelig QA og merge | Merget, Done |
| #9 Validate Selected Positions / [PR #15](https://github.com/EliasBWGarcia/fretboard-trainer/pull/15) | Basic B | — | — | — | — | — | — | 119/119 (Elias) | Automatisk PR, menneskelig QA og merge | Merget, Done |

Mindst fem reelle tasks. Registrér start/slut (skeln køretid fra ventetid), retries, human intervention, acceptance criteria, reviewer findings/afgørelser, Flagged og faktisk merge/close. Første-run succes = opfyldt krav uden ny agent-run; definér denominator og håndtér afbrudte tasks. Tokens/omkostninger kun hvor observerbare; abonnement og API skelnes. Ukendt er ukendt, ikke 0.

## Funktionelle og negative tests
- Basic A: idé → refinement → menneskelig godkendelse → manuel branch → PR → Done; kommentar-loop.
- Basic B: succes, spørgsmål/svar, retry, fejl, 30 min timeout (kort konfigureret testtimeout kan teste mekanisme), duplicate requests, samtidighed, uautoriseret issue/kommentar, genstart og tab af resultat.
- Validation: ingen diff, testfejl, eksisterende tests/.github/ ændres → Flagged; faktisk CI og main-beskyttelse.
- Reviewer: rådgivende kommentar én gang pr. revision; verificér findings; ingen write/approve/merge tools.
- Isolation: test at agent ikke ser host secrets, GitHub-token eller uautoriserede netværksmål; verificér modeladgang. Dokumentér faktisk netværksgrænse.

## Eksperiment: LLM Chain vs AI Agent
Hypotese: agentens repository-adgang kan forbedre kontekst og specifikation, men koster tid/tokens og øger kompleksitet. Brug samme rå issues, repo commit, template og model hvis muligt. Baseline får foruddefineret kontekst; agent vælger read-only tools. Gem begge outputs; ingen ændring af live issues under eksperimentet uden godkendelse. Brug fx 3 parrede cases som eksplorativt design (forslag). Score hver dimension 0–2 (0 mangler/fejl, 1 delvis, 2 tilfredsstillende): korrekthed, testbarhed, scope/constraints, kodekontekst, håndtering af uklarheder. Registrér hallucinationer, latency, tokens/pris hvis tilgængelige og menneskelige rettelser. Hvis implementation sammenlignes, brug samme udgangspunkt i isolerede branches og samme tests. Rapportér begrænset sample, modelstøj og eventuelle confounders; ingen påstand om generel kausal effekt.

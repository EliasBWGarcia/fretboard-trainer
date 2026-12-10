# Software Factory – projektplan
Status pr. 10. december 2026: Basic A har bestået sin tekniske end-to-end-test. To af mindst fem implementeringsopgaver er merget. I Basic B er M2.1 besluttet, og M2.2 er funktionelt verificeret med en simuleret eksekvering. Reviewfundene er accepteret for prototypen med én runnerproces pr. datamappe. M2.2 afventer commit.
Aflevering: 18. december 2026 (oplyst af Elias); internt mål 17. december. Det oprindelige arbejdsgrundlag var 5–6 timer pr. dag inklusive weekend. Ved den reviderede planbeslutning var budgettet ca. 3 timer pr. dag og 25–30 timers resterende arbejdstid. Tallene beskriver den daværende kapacitet.

## Formål og scope
Individuelt eksamensprojekt i AI-agenter og automatisering. Byg, demonstrér og evaluér en fungerende Software Factory, ikke en ny coding agent. GitHub Issues er input og tilstand; n8n orkestrerer; runneren eksekverer Codex CLI; Elias godkender specifikation og kode. Den officielle version 2 af 25/11/2026 er autoritativ; se exam_requirements.md og sources.md.

## Case: Guitar Fretboard Trainer
React + Vite, JavaScript, CSS, Vitest. Ingen backend/database; localStorage kun ved behov. Inspiration: https://myfretboardtrainer.com/ (ikke krav om kopi). Interaktivt gribebræt med seks strenge, standard tuning E A D G B E, bånd 0–12 inkl. åbne strenge. Vælg en af 12 toner, klik alle korrekte positioner, få grøn/rød feedback, fremdrift og reset. SVG eller CSS Grid er åben implementeringsbeslutning. Toner beregnes med (openStringIndex + fret) % 12, C=0; A på dyb E ved bånd 5. Der er syv A-positioner i standard tuning 0–12. Test også oktaver, ugyldige positioner, dubletter og afslutning af øvelse.

### Foreløbig backlog (rå idéer, ikke færdige specifikationer)
1. Visual guitar fretboard.
2. Musical note calculation.
3. Note selection (2).
4. Interactive fretboard (1,2).
5. Validate selected positions (3,4).
6. Correct/incorrect feedback (5).
7. Progress and completion (5).
8. Reset and random note selection (7).
9. Configurable string/fret ranges (5, valgfri).
10. Timer and accuracy (7, valgfri).
11. Local statistics (10, valgfri).
Lad factoryen raffinere idéerne. Gennemfør mindst fem reelle opgaver med Issues og PRs. Tidlige opgaver kan også forbedre factoryen selv; mindst nogle skal være case-opgaver.

## Arkitektur
```mermaid
flowchart TD
  H[Elias] <--> G[GitHub Issues / PRs]
  G <-->|Polling / API| N[n8n]
  N <--> L[OpenAI LLM Chain]
  N <-->|HTTP task / result| R[Node.js Express runner]
  R --> C[Codex CLI]
  R -->|push issue-N| G
  G --> CI[GitHub Actions CI]
  G --> N
  N --> V[AI Reviewer read-only tools]
  V --> N
```
Diagrammet viser målarkitekturen. I Basic A starter Elias coding agenten manuelt. I M2.2 kører en lokal Express-server på MacBook’en med JavaScript-moduler og én aktiv mock-kørsel. Klienten sender `POST /runs` og henter resultatet med `GET /runs/:runId`. Lokal JSON-lagring gør det muligt at fortsætte polling efter genstart. Standardgrænsen er 30 minutter. Fra n8n-containeren nåede en Node.js-klient runnerens health-endpoint via `host.docker.internal:3001`. Kald af det beskyttede API fra en n8n-node udestår. Se [M2.2-evalueringen](evaluation.md#m22--express-runner-foundation).

I Basic A bruger n8n GitHub App-integrationen fra D17. I den aftalte Basic B-arkitektur starter runneren senere Codex CLI via `child_process.spawn` uden shell i en separat arbejdsmappe og håndterer Git, herunder push af `issue-N`. n8n skal vedligeholde issue-tilstande og oprette PR’en. Elias godkender specifikationen og merger efter QA. Adskilte rettigheder til Git og PR-oprettelse skal etableres, og agenten må ikke få adgang til n8ns API eller credentials.

I M1.5 henter n8n åbne issues og filtrerer på ejer, gyldigt issue-nummer, type (ingen PR), én gyldig tilstandslabel samt udfyldt titel og beskrivelse. For kandidater i `Ideas` eller `Ready for approval` læses kommentarhistorikken. Workflowet stopper ved ufuldstændig historik. Blandt de egnede opgaver vælges højst én pr. kørsel, med laveste issue-nummer først. Før overgangen til `Refining` genlæses issuet, og den forventede udgangstilstand kontrolleres.

For en revision henter workflowet den seneste botspecifikation og ny autoriseret feedback til prompten. JavaScript beregner næste revision og ID’et på den senest behandlede feedbackkommentar. Hver revision publiceres som en ny kommentar. Efter fornyet tilstandskontrol sættes `Ready for approval`. Den menneskelige beslutning om at starte kodearbejdet er et særskilt trin.

I den gennemførte Basic A-løsning poller Start Task efter `Approved`, kontrollerer godkendelsen mod den seneste specifikation og overdrager højst én opgave til manuel agentstart. PR Tracking følger PR’en fra `issue-N` til `main` i den aktuelle Building-cyklus. Elias står for QA og merge. Beslutningerne D28–D30 og [funktionstestene](evaluation.md) beskriver kontrol og begrænsninger. Automatiseret agentkørsel, uafhængig validering og Docker-isolation er fortsat planlagt.

## State machine
Ideas → Refining → Ready for approval → Approved → Building → Your QA → Done. Kommentar ved Ready for approval kan føre tilbage til Refining. Building kan give Waiting for you (spørgsmål, svar og genoptagelse) eller Stuck (fejl/timeout, retry eller lukning). Your QA kan sendes tilbage til Approved med menneskelig feedback. Kun mennesket godkender; n8n må kun genkøe efter en verificeret autoriseret menneskelig handling, aldrig en AI-kommentar. Se officiel beskrivelse for overgangene. Brug én state-label ad gangen; Flagged er separat advarselslabel. Kun Elias' opgaver må startes. Undgå dobbelteksekvering og dobbeltkommentarer med stabile run IDs, atomisk reservation og registrering af behandlede kommentarer/resultater.

## Milepæle og accept
- M0: repo, labels, credentials, miljø, dokumenter. Test GitHub-adgang og n8n. Ingen secrets i Git.
- M1 Basic A: tre workflows (refine inkl. kommentar-loop, start, PR tracking), egen template og prompt; manuelt Codex på issue-N; vis komplet flow til menneskelig QA og Done.
- M2 Basic B: runner HTTP API, start/collect-result workflows, branch og Git push, structured done/question/stuck, spørgsmål via issue og genoptagelse på samme branch, timeout 30 min, én aktiv opgave, kun ejerens issues. Test succes, spørgsmål, fejl og samtidige requests; ingen auto-merge.
  - **Acceptkriterium for M2.3 ved timeout:** Runneren skal afslutte den reelle Codex-proces og dens relevante underprocesser, før den frigiver pladsen til næste kørsel. En integrationstest skal udløse timeout under reel eksekvering og kontrollere i operativsystemet, at processerne er afsluttet inden frigivelsen. Sluttilstanden `finished/stuck` alene opfylder ikke kriteriet.
- M3 Advanced: runner verificerer faktisk diff og kører tests selv; ingen ændring eller fejl → Stuck; eksisterende tests eller .github/ ændret → Flagged med advarsel. GitHub Actions på PR: npm ci, Vitest, Vite build, relevante runner-tests; beskyt main hvor muligt. Beskyt valideringskode mod manipulation, kør ukendt kode med begrænsede rettigheder.
- M4 Advanced: AI Reviewer i separat n8n-workflow; læs spec, diff, kode og testresultater med read-only tools; strukturerede findings med fil/evidens; workflow poster rådgivende kommentar. Elias accepterer/afviser feedback; ingen write/approve/merge tools hos agenten. Brug anden model end coding agent hvis muligt.
- M5 Advanced: sammenlign LLM Chain med AI Agent med repository-tools. Samme model hvis muligt, samme issue, repo-revision, rubric og template; registrér forskelle i kontekst, tid, kvalitet, tokenforbrug og menneskelig rettelse. Ikke automatisk erstatte baseline.
- M6 Advanced: agent i egen container med isoleret workspace, lukket netværk og kontrolleret model-egress; ingen GitHub-token, SSH keys, host home eller Docker socket i agenten. Runner alene pusher. Undersøg Codex-auth og proxy/egress; dokumentér eventuelle begrænsninger, påstå ikke fuld isolation uden test. Docker alene er ikke netværksisolation.
- M7: mindst fem faktiske opgaver, issues/PR links, metrics og observationer; afsluttende rapport, diagram, setup guide, JSON workflows og offentlig repo. Se krav.

## Prioritering
Ved gennemgangen den 9. december af den officielle projektbeskrivelse (PDF, version 2 af 25. november 2026) blev omfanget justeret. Milepælsnumrene ovenfor bevares. Prioriteten afgør, hvad der gennemføres først.

| Prioritet | Leverance |
|---|---|
| P0 | Basic A med planlagt polling, AI-refinement, menneskelig feedback og godkendelse, manuel kørsel af coding agenten, PR-sporing og menneskelig QA. Basic B med automatiseret HTTP-runner, én kodeopgave ad gangen, kun ejerens opgaver, spørgsmål og svar via issues, automatisk PR og `Stuck` ved agentfejl eller 30 minutters timeout. Mindst fem afsluttede opgaver med issues og PR’er samt eksamensleverancerne. |
| P1 | De to grundelementer i Advanced: uafhængig validering og Docker-isolation med begrænset netværk og uden GitHub-credentials hos coding agenten. |
| P2 | AI Reviewer er en valgfri udvidelse. GitHub Actions CI og sammenligningen af LLM Chain med AI Agent er projektets egne tillæg. |

Metrics er en valgfri udvidelse. Vi indsamler evalueringsdata løbende fra de faktiske opgaver. Yderligere fejlgrene i refinement, fremprovokerede fejl ved konteksthentning, avanceret låsning og automatisk genopretning efter delvis publicering udskydes. RAG og selvstændig MCP ligger fortsat uden for scope. Se [eksamenskravene](exam_requirements.md).

### Revideret prioritering den 10. december 2026

Efter M2.2 er første mål et komplet og stabilt Basic B-forløb, som Elias kan demonstrere fra godkendt issue til PR og menneskelig QA. Gennemfør mindst fem reelle udviklingsopgaver med tilhørende issues og PR’er. Prioritér alle obligatoriske eksamensleverancer, og afsæt tid til evaluering, arkitekturdiagram og rapport sideløbende med implementeringen.

Uafhængig validering og Docker-isolation er fortsat de foretrukne Advanced-elementer. De må kun tage tid, hvis Basic B stadig kan gøres afleveringsklart til tiden. GitHub Actions CI, AI Reviewer, sammenligningen af LLM Chain og AI Agent samt særskilt automatisering af målinger udskydes, indtil alle obligatoriske leverancer er færdige. Registrér fortsat faktiske testresultater undervejs. Begræns nye funktioner, afhængigheder og arkitekturlag til det, de prioriterede leverancer kræver.

## Tidsplan (mål, ikke garanti)
| Dato | Mål |
|---|---|
| 7/12 | M0 |
| 8/12 | Refinement |
| 9/12 | M1, første tasks, online vejledning |
| 10/12 | Runner |
| 11/12 | M2 integration |
| 12/12 | M3 |
| 13/12 | M4 |
| 14/12 | M5 |
| 15/12 | M6 |
| 16/12 | M7 evaluering, online vejledning |
| 17/12 | Rapport og afleveringskontrol |
| 18/12 | WISEflow aflevering (klokkeslæt skal verificeres) |

## Foreslået repositorystruktur
```
software-factory/
  .github/workflows/
  factory/n8n/       # versionerede JSON-eksporter
  factory/runner/    # src/routes, services, tests
  factory/templates/ # specifikationsskabelon
  factory/prompts/   # refinement, senere agent/reviewer prompts
  fretboard-trainer/ # src, tests, Vite
  docs/             # disse context-filer, diagram, evidens
  README.md
  .gitignore
  .env.example
```
Opret kun mapper efter behov. Hold runnerens arbejdscheckout adskilt fra aktivt udviklingscheckout. Workflow-ændringer importeres manuelt efter review. Brug docs/ som versionsstyret kontekst; hold ChatGPT-projektets kopier opdateret.

## Arbejdsmetode
Praktisk, trinvis og screenshot-baseret n8n-vejledning. Angiv node, klik, felter, expressions, credentials-type, forventet output og test; afvent brugerens resultat før næste afhængige trin. Ingen krav om linje-for-linje kodegennemgang; forklar arkitektur, integration, relevante pensumbegreber og væsentlige kodevalg. Codex må hjælpe med større implementeringer. Efter hver milepæl: test, evidens, decisions/progress/evaluation, rapportprosa, commit. Se constitution.md.

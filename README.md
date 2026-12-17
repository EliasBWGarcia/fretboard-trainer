# AI-drevet Software Factory

Individuelt eksamensprojekt i valgfaget AI-agenter og automatisering på professionsbacheloren i IT-arkitektur, EK.

Jeg har udviklet en Software Factory for at undersøge, hvor meget af udviklingsprocessen fra idé til pull request der kan automatiseres med AI. Factoryen genererer specifikationer, starter en coding agent, håndterer Git-operationer og opretter pull requests. Jeg står selv for godkendelse af specifikationerne, kvalitetssikring og merge til main.

Som case har jeg valgt en Guitar Fretboard Trainer, hvor brugeren øver sig i at finde toner på et guitargribebræt.

Projektet omfatter Basic A og Basic B, hvor fem udviklingsopgaver er gennemført og merget til main.

## Arkitektur

![Software Factory - systemarkitektur](docs/diagrams/software-factory-systemarkitektur.png)

Software Factoryen består af fire primære komponenter:

| Komponent | Ansvar |
| --- | --- |
| GitHub | Opbevaring af kildekode, issues, specifikationer, labels og pull requests |
| n8n | Orkestrering af udviklingsprocessen, refinement og håndtering af agentens resultater |
| Runner | Eksekvering af Codex CLI, workspace, branches, Git-operationer og kørselsdata |
| Codex CLI | Implementering af godkendte specifikationer |

n8n kører lokalt i Docker, mens runneren og Codex CLI kører direkte på min MacBook. Kommunikationen mellem n8n og runneren foregår gennem et HTTP API udviklet i Node.js og Express.

Denne ansvarsfordeling bygger på Separation of Concerns. Runnerens eksekveringsmiljø kan eksempelvis ændres, uden at det nødvendigvis kræver ændringer i n8ns workflows, så længe API-kontrakten bevares.

## Teknologier

| Teknologi | Anvendelse |
| --- | --- |
| GitHub | Versionsstyring, opgavestyring og code review |
| n8n | Workflow automation og orchestration |
| GPT-4.1 mini | Generering og revision af specifikationer |
| Node.js og Express | Runner og HTTP API |
| Codex CLI | Coding agent i non-interactive mode |
| Docker | Lokalt eksekveringsmiljø for n8n |
| PostgreSQL | Database til n8n |
| React | Brugergrænseflade til Fretboard Trainer |
| Vite | Udviklingsmiljø og build |
| JavaScript og CSS | Implementering af applikationen |
| Vitest | Automatiserede applikationstests |

## Fra idé til pull request

1. Jeg opretter et issue på GitHub med labelen `Ideas`.
2. Refinement workflowet registrerer issuet gennem polling.
3. n8n henter issuets titel og beskrivelse, projektkontekst, specifikationsskabelon og refinement-prompt.
4. GPT-4.1 mini genererer en specifikation, som publiceres som kommentar på issuet. Issuet får labelen `Ready for approval`.
5. Jeg gennemgår specifikationen og giver enten feedback eller ændrer labelen til `Approved`.
6. Start Task workflowet registrerer godkendelsen, ændrer labelen til `Building` og sender specifikationen til runneren.
7. Runneren henter kildekoden, forbereder en issue-branch og starter Codex CLI i et separat workspace.
8. Codex implementerer specifikationen og returnerer et struktureret resultat.
9. Ved en vellykket implementering kontrollerer runneren ændringerne, committer og pusher koden til opgavens branch.
10. n8n indsamler resultatet fra runneren, opretter en pull request og ændrer labelen til `Your QA`.
11. Jeg gennemgår koden, kører tests og merger pull requesten til main.
12. PR Tracking workflowet registrerer min merge og ændrer issuets label til `Done`.

I Basic A startede jeg selv Codex CLI efter godkendelse af specifikationen. I Basic B er denne del automatiseret gennem runneren.

## n8n-workflows

| Workflow | Ansvar |
| --- | --- |
| [GitHub App Authentication](factory/n8n/workflows/m1-basic-a/github-app-authentication.json) | Genererer et midlertidigt installation access token til GitHub |
| [Refinement](factory/n8n/workflows/m1-basic-a/refinement.json) | Genererer specifikationer og behandler feedback fra udvikleren |
| [Start Task (Basic B)](factory/n8n/workflows/m2-basic-b/start-task.json) | Starter runneren, indsamler resultater, håndterer spørgsmål og opretter pull requests |
| [PR Tracking (Basic B)](factory/n8n/workflows/m2-basic-b/pr-tracking.json) | Registrerer merge og afslutter opgaver |
| [Runner Health](factory/n8n/workflows/m2-basic-b/runner-health.json) | Manuel kontrol af forbindelsen til runneren |

Collect Results er integreret i Start Task workflowet. Workflowet bruger det returnerede runId til at hente runnerens status hvert tiende sekund.

De oprindelige Basic A-workflows og M0-testworkflows er bevaret i repositoryet som dokumentation af udviklingsforløbet.

## Specifikationer og prompts

Projektet tager udgangspunkt i Spec-Driven Development, hvor kravene til en udviklingsopgave fastlægges inden implementeringen.

Til refinement anvendes en Basic LLM Chain med GPT-4.1 mini og en Structured Output Parser. Modellen får en foruddefineret kontekst, men har ikke direkte adgang til repositoryets kildekode.

Codex arbejder derimod med den eksisterende kildekode i sit lokale workspace.

| Dokument | Anvendelse |
| --- | --- |
| [Projektkontekst](docs/plan.md) | Beskrivelse af casen og dens tekniske konventioner |
| [Specifikationsskabelon](factory/templates/specification-template.md) | Fast struktur for specifikationer |
| [Refinement-prompt](factory/prompts/refinement-prompt.md) | Instruktioner til GPT-4.1 mini |
| [Coding agent-prompt](factory/prompts/coding-agent-prompt.md) | Instruktioner og begrænsninger til Codex |
| [Codex Result Schema](factory/runner/src/services/codex-result.schema.json) | Struktur for agentens output |

## Runner

Runneren er en lokal Express-server, som starter Codex CLI i non-interactive mode.

Kommunikationen mellem n8n og runneren foregår asynkront. Ved en ny opgave returnerer runneren statuskoden `202 Accepted` sammen med et runId, hvorefter n8n gennem polling undersøger, om kørslen er afsluttet.

### API endpoints

| Metode | Endpoint | Funktion |
| --- | --- | --- |
| GET | `/health` | Kontrollerer, om runneren er tilgængelig |
| POST | `/runs` | Starter en ny agentkørsel |
| GET | `/runs/:runId` | Henter status og resultat for en kørsel |

Endpoints under `/runs` er beskyttet med et Bearer-token.

Runneren håndterer desuden:

- Én aktiv agentkørsel ad gangen
- Timeout på 30 minutter
- Idempotency gennem requestId
- Persistens af kørselsdata i JSON-filer
- Separate workspaces og branches for udviklingsopgaver
- Kontrol af ændrede filer
- Git fetch, checkout, commit og push

### Håndtering af agentens output

Agenten returnerer ét af følgende resultater:

| Resultat | Håndtering |
| --- | --- |
| `done` | Runneren kontrollerer og publicerer ændringerne. n8n opretter en pull request, og issuet får `Your QA` |
| `question` | n8n publicerer agentens spørgsmål, og issuet får `Waiting for you` |
| `stuck` | n8n publicerer problemet, og issuet får `Stuck` |

Ved et spørgsmål kan jeg besvare agenten på issuet med følgende format:

```text
answer <runId>: <mit svar>
```

Start Task kontrollerer svaret og ændrer issuets label tilbage til `Approved`. Ved en efterfølgende kørsel genoptages opgaven i samme workspace.

## Guitar Fretboard Trainer

![Guitar Fretboard Trainer](docs/screenshots/56._m25-issue9-validation-ui.png)

Fretboard Trainer er en React-applikation til at øve tonernes placering på et guitargribebræt.

Applikationen indeholder:

- Et interaktivt gribebræt med seks strenge og bånd 0-12
- Beregning af toner i standard tuning
- Valg mellem 12 forskellige toner
- Valg og fravalg af positioner på gribebrættet
- Visuel feedback på korrekte og forkerte positioner
- Reset af øvelsen

Applikationen har ingen backend eller database og kan køres uafhængigt af Software Factoryen.

## Gennemførte udviklingsopgaver

| Issue | Niveau | Pull request | Beståede QA-tests |
| --- | --- | --- | --- |
| [#6 Musical Note Calculation](https://github.com/EliasBWGarcia/fretboard-trainer/issues/6) | Basic A | [PR #10](https://github.com/EliasBWGarcia/fretboard-trainer/pull/10) | 95/95 |
| [#5 Visual Guitar Fretboard](https://github.com/EliasBWGarcia/fretboard-trainer/issues/5) | Basic A | [PR #11](https://github.com/EliasBWGarcia/fretboard-trainer/pull/11) | 96/96 |
| [#7 Note Selection](https://github.com/EliasBWGarcia/fretboard-trainer/issues/7) | Basic B | [PR #13](https://github.com/EliasBWGarcia/fretboard-trainer/pull/13) | 98/98 |
| [#8 Interactive Fretboard](https://github.com/EliasBWGarcia/fretboard-trainer/issues/8) | Basic B | [PR #14](https://github.com/EliasBWGarcia/fretboard-trainer/pull/14) | 102/102 |
| [#9 Validate Selected Positions](https://github.com/EliasBWGarcia/fretboard-trainer/issues/9) | Basic B | [PR #15](https://github.com/EliasBWGarcia/fretboard-trainer/pull/15) | 119/119 |

Alle fem udviklingsopgaver er merget til main og har labelen `Done`.

Testresultaterne er kumulative og stammer fra min kvalitetssikring af applikationen.

Ved issue #7 krævede oprettelsen af pull requesten manuel intervention på grund af manglende rettigheder i GitHub Appens installation. Ved issue #8 og #9 blev pull requests oprettet automatisk.

Agenten kunne ikke køre Vitest under de tre Basic B-opgaver, da de nødvendige dependencies manglede i dens workspace. Jeg kørte derfor selv testene.

Håndtering af spørgsmål og fejl blev afprøvet særskilt:

- [Issue #16 – Question og genoptagelse](https://github.com/EliasBWGarcia/fretboard-trainer/issues/16)
- [Issue #18 – Stuck](https://github.com/EliasBWGarcia/fretboard-trainer/issues/18)

Disse testopgaver indgår ikke blandt de fem gennemførte udviklingsopgaver.

Se [evaluation.md](docs/evaluation.md) for yderligere testresultater, fejl og observationer.

---

## Lokal opsætning

Repositoryet indeholder både Fretboard Trainer og Software Factoryen.

Hvis du blot vil afprøve webapplikationen, er det tilstrækkeligt at følge del 1. Hvis du vil køre hele udviklingsprocessen med n8n og Codex, skal du også følge del 2.

# Del 1 – Kør Fretboard Trainer

### 1. Klon repositoryet

```bash
git clone https://github.com/EliasBWGarcia/fretboard-trainer.git
cd fretboard-trainer
```

### 2. Installér dependencies

Fra repositoryets rodmappe:

```bash
cd fretboard-trainer
npm ci
```

Node.js og npm skal være installeret.

### 3. Start applikationen

```bash
npm run dev
```

Åbn den lokale URL, som Vite viser i terminalen.

### 4. Kør applikationens tests

```bash
npm test
```

### 5. Lav et produktionsbuild

```bash
npm run build
```

Webapplikationen kræver ingen API-nøgler, GitHub-credentials, n8n eller Codex.

---

# Del 2 – Kør Software Factory

## 1. Forudsætninger

Software Factoryen er udviklet og testet på macOS med følgende miljø:

| Software | Version |
| --- | --- |
| Node.js | 26.14.0 |
| npm | 11.21.3 |
| n8n | 2.45.7 |
| n8n Task Runners | 2.45.7 |
| PostgreSQL | 17-alpine |
| Codex CLI | 0.174.0 / 0.178.0 |

Derudover kræves:

- Git
- Docker Desktop
- En GitHub-konto
- En GitHub App
- En fine-grained GitHub PAT
- En OpenAI API-nøgle til refinement
- Et Codex-login med adgang til coding agenten

Codex CLI 0.174.0 blev anvendt under de gennemførte Basic B-integrationstests. Understøttelse af version 0.178.0 blev efterfølgende verificeret gennem runnerens lokale tests.

> Runneren er tilpasset macOS og Homebrew. Opsætning på andre operativsystemer eller med andre Homebrew-versioner kræver tilpasning. En komplet geninstallation af factoryen på en anden maskine er ikke verificeret.

## 2. Klon repositoryet

Hvis repositoryet ikke allerede er hentet:

```bash
git clone https://github.com/EliasBWGarcia/fretboard-trainer.git
cd fretboard-trainer
```

Hvis du vil anvende factoryen med din egen GitHub-konto, skal du oprette en fork af repositoryet og tilpasse konfigurationen til denne.

Workflow-eksporterne og runneren indeholder repository-specifikke URL'er og identitetskontroller, som er tilpasset mit repository.

## 3. Klargør GitHub

Opret følgende labels på det repository, som factoryen skal arbejde med:

```text
Ideas
Refining
Ready for approval
Approved
Building
Waiting for you
Stuck
Your QA
Done
```

Labels repræsenterer udviklingsopgavernes tilstande.

Et issue må kun have én af disse tilstandslabels ad gangen. Andre labels, som ikke repræsenterer en fabrikstilstand, kan anvendes sideløbende.

## 4. Opret en GitHub App

GitHub Appen bruges af n8n til kommunikation med GitHubs REST API.

Gå til:

```text
GitHub
→ Settings
→ Developer settings
→ GitHub Apps
→ New GitHub App
```

Opret en GitHub App med følgende repository permissions:

| Permission | Adgang |
| --- | --- |
| Issues | Read and write |
| Pull requests | Read and write |
| Contents | Read-only |
| Metadata | Read-only |

Webhooks er ikke nødvendige, da factoryen bruger polling.

Installér appen på det repository, som factoryen skal arbejde med.

Generér derefter en private key til appen. App ID og private key bruges senere til at konfigurere GitHub App Authentication workflowet i n8n.

Hvis appens rettigheder ændres efter installation, skal ændringerne også godkendes på installationen.

## 5. Opret en GitHub PAT til runneren

Runneren bruger en separat fine-grained Personal Access Token til Git-operationer.

Gå til:

```text
GitHub
→ Settings
→ Developer settings
→ Personal access tokens
→ Fine-grained tokens
→ Generate new token
```

Begræns tokenens adgang til det relevante repository med følgende permission:

```text
Contents: Read and write
```

Denne token skal kun bruges af runneren og må ikke videregives til Codex.

## 6. Klargør runnerens workspace og datamapper

Runneren bruger tre adskilte mapper uden for udviklingsrepositoryet:

| Mappe | Formål |
| --- | --- |
| `work` | Separate workspaces med applikationens kildekode |
| `runs` | Kørselsdata og Git-metadata |
| `auth` | Dedikeret Codex-login |

På macOS kan mapperne eksempelvis oprettes med:

```bash
umask 077

mkdir -p "$HOME/software-factory-runtime/work"
mkdir -p "$HOME/software-factory-runtime/runs"
mkdir -p "$HOME/software-factory-runtime/auth"
```

Find den absolutte sti til mapperne:

```bash
cd "$HOME/software-factory-runtime"
pwd -P
```

Mapperne skal være adskilt fra dit normale Codex-home og dit udviklingsrepository.

## 7. Konfigurér miljøvariabler

Gå tilbage til repositoryets rodmappe.

Opret en lokal `.env` ud fra `.env.example`, hvis filen ikke allerede eksisterer:

```bash
test -e .env || (umask 077; cp .env.example .env)
chmod 600 .env
```

Generér et tilfældigt Bearer-token til runnerens API:

```bash
openssl rand -hex 32
```

Åbn `.env` i din editor, og udfyld følgende værdier:

```dotenv
RUNNER_HOST=127.0.0.1
RUNNER_PORT=3001
RUNNER_API_TOKEN=indsæt_dit_genererede_bearer_token
RUNNER_TIMEOUT_MS=1800000

RUNNER_EXECUTION_MODE=codex
RUNNER_GIT_MODE=issue

RUNNER_CODEX_BIN=/opt/homebrew/bin/codex

RUNNER_WORKSPACE=/absolut/sti/software-factory-runtime/work
RUNNER_DATA_DIR=/absolut/sti/software-factory-runtime/runs
RUNNER_CODEX_HOME=/absolut/sti/software-factory-runtime/auth

RUNNER_GITHUB_TOKEN=indsæt_din_github_pat
```

Erstat eksempelværdierne med dine egne værdier og faktiske absolutte stier.

Find om nødvendigt stien til Codex CLI med:

```bash
which codex
```

`RUNNER_API_TOKEN` bruges til autentificering af HTTP-kald fra n8n.

`RUNNER_GITHUB_TOKEN` bruges udelukkende til runnerens Git-operationer.

De to tokens skal være forskellige.

> Credentials må aldrig committes til GitHub. `.env.example` indeholder derfor kun konfigurationsfelter og ikke rigtige credentials.

## 8. Konfigurér Codex-login

Runneren anvender et dedikeret Codex-home, så agenten ikke bruger min almindelige lokale Codex-konfiguration.

På macOS kan login foretages med:

```bash
FACTORY_HOME="$HOME/software-factory-runtime"

cd "$FACTORY_HOME/work"

env -i \
  HOME="$FACTORY_HOME/auth" \
  CODEX_HOME="$FACTORY_HOME/auth" \
  PATH=/usr/bin:/bin:/opt/homebrew/bin \
  /opt/homebrew/bin/codex \
  -c 'cli_auth_credentials_store="file"' \
  login --device-auth
```

Gennemfør login i browseren.

Stierne i kommandoen skal matche dem, der er angivet i `.env`.

Runneren kontrollerer det dedikerede Codex-home ved opstart. Ukendte konfigurationer, MCP-servere og ændrede system-skills kan medføre, at runneren afviser eksekvering.

Runnerens Homebrew-toolchain er desuden konfigureret i:

[`factory/runner/src/services/homebrew-node.json`](factory/runner/src/services/homebrew-node.json)

Ved andre versioner af Homebrew, Node.js eller Codex kan denne konfiguration kræve gennemgang. Sikkerhedskontrollerne bør ikke deaktiveres for at omgå kompatibilitetsproblemer.

## 9. Installér og start runneren

Gå til runnerens mappe fra repositoryets rod:

```bash
cd factory/runner
npm ci
npm start
```

Runneren indlæser automatisk miljøvariablerne fra `.env` i repositoryets rod.

Test forbindelsen fra en anden terminal:

```bash
curl http://localhost:3001/health
```

Det forventede svar er:

```json
{
  "status": "ok",
  "executionEnabled": true
}
```

Dette bekræfter, at runneren er tilgængelig, og at eksekvering er aktiveret. En fuld agentkørsel skal stadig afprøves.

Lad runneren køre, mens Software Factoryen anvendes.

## 10. Klargør n8n

n8n skal køre lokalt i Docker.

Projektet er udviklet med n8n, separate Task Runners og PostgreSQL. Repositoryet indeholder de eksporterede workflows, men ikke en komplet Docker Compose-fil til n8n-miljøet.

Ved opsætning af et nyt n8n-miljø henvises til:

- [n8n Docker installation](https://docs.n8n.io/hosting/installation/docker/)
- [n8n Task Runners](https://docs.n8n.io/hosting/configuration/task-runners/)

Når n8n er startet, åbnes dashboardet på:

```text
http://localhost:5678
```

## 11. Importér n8n-workflows

Åbn workflow-editoren i n8n, og vælg `Import from File`.

Importér følgende JSON-filer:

| Workflow | Fil |
| --- | --- |
| GitHub App Authentication | [github-app-authentication.json](factory/n8n/workflows/m1-basic-a/github-app-authentication.json) |
| Refinement | [refinement.json](factory/n8n/workflows/m1-basic-a/refinement.json) |
| Start Task | [start-task.json](factory/n8n/workflows/m2-basic-b/start-task.json) |
| PR Tracking | [pr-tracking.json](factory/n8n/workflows/m2-basic-b/pr-tracking.json) |
| Runner Health | [runner-health.json](factory/n8n/workflows/m2-basic-b/runner-health.json) |

Behold workflows inaktive, indtil credentials og konfiguration er kontrolleret.

Basic A's Start Task og PR Tracking skal ikke være aktive samtidig med Basic B-versionerne.

## 12. Konfigurér credentials i n8n

### OpenAI

Opret en OpenAI credential med din egen API-nøgle.

Åbn Refinement workflowet, og vælg credentialen i OpenAI Chat Model-noden.

Modellen skal være:

```text
gpt-4.1-mini
```

OpenAI API-kald til refinement afregnes separat fra Codex-login.

### GitHub App

Opret en JWT credential i n8n med GitHub Appens private key og algoritmen RS256.

Åbn GitHub App Authentication workflowet:

1. Vælg JWT credentialen i JWT-noden.
2. Erstat `iss` med din egen GitHub App ID.
3. Tilpas repository-URL'en i Get Installation ID-noden.

Workflowet henter derefter et midlertidigt installation access token fra GitHub.

I Refinement, Start Task og PR Tracking skal Authenticate Github-noden referere til det importerede authentication-subworkflow.

### Runner Bearer Token

Opret en Header Auth credential i n8n med følgende værdier:

```text
Name: Factory Runner Bearer
Header Name: Authorization
Header Value: Bearer <RUNNER_API_TOKEN>
```

Brug samme token som i runnerens `.env`.

Vælg credentialen i følgende nodes i Start Task workflowet:

- Submit Approved Run
- Read Run
- Read Question Run

## 13. Tilpas repository-specifik konfiguration

Dette trin er nødvendigt, hvis factoryen sættes op med en anden GitHub-konto eller et andet repository.

Workflowene og runneren indeholder faste værdier, som skal tilpasses:

- Repositoryets navn og ejer
- GitHub User ID for den autoriserede udvikler
- GitHub Appens ID og bot-identitet
- GitHub API-adresser
- Repositoryets Git-URL i runneren
- Referencer til importerede n8n-subworkflows
- Lokale credential-referencer

Du kan finde relevante referencer fra repositoryets rodmappe med:

```bash
git grep -nE 'EliasBWGarcia|179688334|366469259|6114731' -- factory
```

Gennemgå resultaterne og tilpas de relevante værdier, inden workflows aktiveres.

Identitetskontrollerne er en del af factoryens sikkerhed og må ikke fjernes for at få opsætningen til at fungere.

## 14. Test forbindelsen mellem n8n og runneren

Da n8n kører i Docker, mens runneren kører på værtsmaskinen, anvendes følgende adresse i HTTP Request-noderne:

```text
http://host.docker.internal:3001
```

`localhost` inde i n8n-containeren refererer til containeren selv og ikke til værtsmaskinen.

Åbn Runner Health workflowet, og kør det manuelt.

Det forventede svar fra runneren er:

```json
{
  "status": "ok",
  "executionEnabled": true
}
```

Hvis forbindelsen fejler, skal runnerens port, Docker-netværk og lokale konfiguration kontrolleres.

## 15. Aktivér workflows

Når autentificering, credentials, repository-identiteter og forbindelser er verificeret, publiceres følgende workflows:

- GitHub App Authentication
- Refinement
- Start Task (Basic B)
- PR Tracking (Basic B)

Runner Health anvendes manuelt efter behov.

De centrale workflows bruger planlagt polling. I Start Task hentes runnerens status hvert tiende sekund under en aktiv agentkørsel.

## 16. Afprøv Software Factoryen

Opret et nyt issue i dit eget repository med en simpel og afgrænset udviklingsopgave.

Eksempel:

```text
Title: Add a reset button to the exercise

Description:
Add a button that resets the selected positions and returns
the exercise to its initial state.
```

Brug en opgave, som ikke allerede er implementeret i det aktuelle projekt.

Giv issuet labelen `Ideas`.

Følg derefter processen:

```text
Ideas
  ↓
Refining
  ↓
Ready for approval
  ↓  Manuel godkendelse
Approved
  ↓
Building
  ↓
Your QA
  ↓  Manuel QA og merge
Done
```

Kontrollér, at specifikationen bliver genereret, runneren starter, og en pull request bliver oprettet.

Gennemgå altid specifikationen, inden opgaven godkendes, og gennemgå kodeændringerne, inden pull requesten merges.

Se også:

- [Runnerens tekniske opsætningsvejledning](factory/runner/README.md)
- [Basic B – driftsvejledning og fejlhåndtering](factory/n8n/workflows/m2-basic-b/README.md)

---

## Sikkerhed

Software Factoryen tager udgangspunkt i Principle of Least Privilege og Human in the loop.

GitHub Appen har kun de rettigheder, som n8n skal bruge til opgavestyring og oprettelse af pull requests. Runneren har sin egen GitHub PAT til Git-operationer.

Codex køres i en sandbox med begrænsede rettigheder:

- Agenten arbejder i et separat workspace for hvert issue.
- Agenten får ikke adgang til runnerens GitHub-token.
- Netværksadgang for agentens terminalkommandoer er deaktiveret.
- Agenten må ikke selv committe, pushe, oprette pull requests eller merge.
- Git-metadata og credentials holdes adskilt fra agentens workspace.
- Runneren kontrollerer ændrede filers placering, filtype og indhold før publicering.

Kontrollen for credentials er baseret på deterministisk JavaScript og mønstergenkendelse. Den kan ikke garantere, at alle følsomme oplysninger opdages.

Codex startes først efter godkendelse af specifikationen, og den endelige kvalitetssikring og merge foretages manuelt.

Agenten kører direkte på værtsmaskinen. Docker-isolation af selve agenten er derfor ikke en del af den nuværende sikkerhedsarkitektur.

## Automatiserede tests

### Fretboard Trainer

Fra repositoryets rod:

```bash
cd fretboard-trainer
npm ci
npm test
```

### Runner

Fra repositoryets rod:

```bash
cd factory/runner
npm ci
npm test
```

### PR Tracking workflow

Fra repositoryets rod:

```bash
node --test factory/n8n/tests/pr-tracking.test.mjs
```

### Dokumenterede testresultater

| Testområde | Resultat |
| --- | --- |
| Fretboard Trainer | 119/119 |
| Runner | 25/25 |
| PR Tracking workflow | 20/20 |

Applikationens samlede tests blev verificeret den 11. december 2026. Runnerens tests og PR Tracking-tests blev senest verificeret den 17. december 2026.

PR Tracking-testene afprøver workflowets JavaScript-logik og forgreninger med simulerede GitHub-responser uden at foretage ændringer på GitHub.

De seneste kompatibilitetsrettelser og workflowændringer er verificeret gennem automatiserede tests og validering. Der er ikke gennemført en ny komplet livekørsel med modellen efter disse rettelser.

## Begrænsninger og videreudvikling

Software Factoryen er udviklet som en lokal prototype til eksamensprojektet.

Runneren udfører ikke uafhængig testvalidering af agentens kode. Agentens rapporterede resultat skal derfor ikke betragtes som dokumentation for, at alle krav er opfyldt.

Resultatindsamlingen er integreret i Start Task workflowet. Hvis workflowet afbrydes, findes der ikke et separat Collect Results workflow til automatisk at genoptage resultatindsamlingen.

Mulige videreudviklinger omfatter:

- Independent Validation af agentens kode og testresultater
- AI Reviewer Agent til gennemgang af kodeændringer
- Docker-isolation af coding agenten
- Udvidelse af refinement-modellens projektkontekst
- Sammenligning af Basic LLM Chain og en AI Agent med repository-tools
- Automatisk genopretning efter afbrudte workflows

## Repositorystruktur

```text
fretboard-trainer/
├── docs/
│   ├── diagrams/
│   ├── screenshots/
│   ├── decisions.md
│   ├── evaluation.md
│   └── plan.md
│
├── factory/
│   ├── n8n/
│   │   ├── workflows/
│   │   └── tests/
│   ├── prompts/
│   ├── runner/
│   │   ├── src/
│   │   └── tests/
│   └── templates/
│
├── fretboard-trainer/
│   ├── src/
│   └── tests/
│
├── .env.example
├── .gitignore
├── AGENTS.md
└── README.md
```

## Dokumentation

| Dokument | Indhold |
| --- | --- |
| [plan.md](docs/plan.md) | Projektkontekst til refinement workflowet |
| [decisions.md](docs/decisions.md) | Arkitekturbeslutninger og tekniske designvalg |
| [evaluation.md](docs/evaluation.md) | Evaluering, gennemførte opgaver, testresultater og fejl |
| [Screenshots](docs/screenshots/) | Dokumentation af n8n-workflows, agentkørsler og QA |
| [Diagrammer](docs/diagrams/) | Software Factoryens arkitektur |
| [AGENTS.md](AGENTS.md) | Instruktioner til coding agenten |


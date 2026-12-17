# Beslutningslog
D01–D11 fastlægger projektets scope pr. 7. december 2026. Implementeringsstatus fremgår af [progress.md](progress.md).

| ID | Beslutning | Begrundelse / tradeoff |
|---|---|---|
| D01 | Guitar Fretboard Trainer | Kendt musikdomæne, verificerbar logik; budgetapp bruges i anden eksamen. |
| D02 | React/Vite/JS/CSS/Vitest, ingen backend | Kendt stack, fokus på factory; localStorage kun ved behov. |
| D03 | Codex CLI | Brugeren har fungerende adgang; ikke-interaktiv kørsel verificeret i M0, integration med runneren udestår. |
| D04 | Node.js/Express runner | Kendt JavaScript, HTTP og child process; Python er ikke nødvendigt. |
| D05 | n8n + GitHub Issues | Orchestration adskilt fra execution, labels som state. |
| D06 | Lokal MacBook, n8n Docker, runner/Codex host | Lav opsætningsbyrde; sikkerhedsbegrænsning, senere isolation. |
| D07 | OpenAI API, Basic LLM Chain + Structured Output Parser | Kontrolleret baseline, senere agent-eksperiment. Modelvalget til M1.4 fremgår af D18. |
| D08 | CI, independent validation, manuel QA | Uafhængige kontroller; beståede tests er ikke bevis for korrekthed. |
| D09 | Separat rådgivende AI Reviewer | Read-only tools; mennesket afgør feedback. |
| D10 | Seks Advanced-udvidelser | Validation, CI, metrics, reviewer, chain vs agent, Docker. Den oprindelige prioritering er revideret i D24. RAG og MCP som selvstændige udvidelser ligger uden for scope. |
| D11 | 18/12 deadline, weekend muligt | Praktisk trinvis opsætning; rapport sideløbende, ikke alle kodelinjer gennemgås. |

## Beslutninger fra M0

| ID | Dato | Beslutning | Begrundelse og konsekvens |
|---|---|---|---|
| D12 | 07.12.2026 | Brug det offentlige repository `EliasBWGarcia/fretboard-trainer` med `main`. Hold rapporten lokalt. | Kode, eksporter og evidens kan deles til eksamen. Ignorering af rapporten beskytter fremtidige ændringer, men den tidligere version findes i historikken. |
| D13 | 07.12.2026 | Brug en fine-grained PAT til n8ns GitHub-kald med Issues read/write, Contents read-only, Pull requests read-only og Metadata read-only. | Rettighederne dækker de afprøvede issue-operationer. Ejerens PAT giver dog menneske og automatisering samme synlige afsender. |
| D14 | 07.12.2026 | Tillad fuld n8n-API-adgang for MCP-serveren i udviklingsmiljøet. Den automatiserede coding agent må ikke få denne credential. | Adgangen gør det muligt at administrere og eksportere workflows fra Codex. Fuld adgang er en bevidst afvigelse fra princippet om færrest mulige rettigheder og øger konsekvensen ved misbrug. |
| D15 | 07.12.2026 | Brug n8n-mcp som udviklingsværktøj. Lad brugeren køre og verificere testene manuelt, og versionsstyr de inaktive eksporter. | Det adskiller konfiguration fra eksekvering med eksterne skriveadgange. Eksporterne dokumenterer konfigurationen, men referencer kan kræve ny tilknytning ved import. MCP tæller ikke som en Advanced-udvidelse. |
| D16 | 07.12.2026 | Genbrug den eksisterende OpenAI-credential og brug `gpt-4.1-mini` til M0. | En kort test afprøver autentificering og Basic LLM Chain. Den måler ikke kvaliteten af specifikationsforfining og afgør derfor ikke modelvalget i D07. |

## D17 – GitHub App til factoryens n8n-integration, 8. december 2026

Factoryens n8n-workflows bruger GitHub App-identiteten `fretboard-factory[bot]`. D17 afløser valget af ejerens PAT i D13 for denne integration. En fortsættelse med ejerens PAT havde krævet mindre opsætning, men ville have givet automatiske kommentarer samme afsender som ejerens. En særskilt botkonto med egen PAT kunne også adskille afsenderne, men ville kræve administration af både en ekstra konto og dens token.

Appen er kun installeret på projektets repository. Issues har læse- og skriveadgang, mens Contents, Metadata og Pull requests kun har læseadgang. n8ns JWT-node bruger en privat nøgle fra credential store til at signere med RS256. Subworkflowet slår installationen op via repositoryet og bruger installationens token-URL til at hente et kortlivet installation access token. Det samler signering og tokenudstedelse ét sted (DRY) og holder autentificering adskilt fra de workflows, der behandler opgaver.

Den korte levetid begrænser brugen af et lækket installationstoken. Den private nøgle og adgangen til at kalde subworkflowet kræver fortsat beskyttelse, fordi begge kan give adgang til nye tokens. Den automatiserede coding agent må ikke få adgang til authentication-workflowet, n8ns API eller dets credentials. I Basic B skal runneren have separate rettigheder til at oprette branches og commits, pushe og oprette pull requests.

## M1.4 – beslutninger den 9. december 2026

| ID | Beslutning og begrundelse |
|---|---|
| D18 | Brug Basic LLM Chain med OpenAI Chat Model (`gpt-4.1-mini`) og Structured Output Parser. Temperatur 0,2 begrænser variation, men modellen kan give forskellige svar. Loftet på 3.000 outputtokens begrænser omfang og forbrug. Timeout på 60.000 ms og nul automatiske genforsøg afgrænser ventetid og gentagne kald. Responses API er slået fra for at fastholde den afprøvede kaldemåde. Parseren kræver faste felter og typer, så svaret kan behandles som JSON. Den faglige kvalitet kræver stadig review. |
| D19 | Giv modellen rollen som kravspecialist og angiv eksplicitte afgrænsninger for opgaven. Hent den versionsstyrede prompt, specifikationsskabelonen og det relevante caseafsnit fra planen. Backloggen giver kontekst uden at gøre senere opgaver til krav i det aktuelle issue. |
| D20 | Formatér det strukturerede svar til Markdown i JavaScript. Samme JSON giver samme kommentarformat. Efter publicering genlæses issuet: nummer og ejer skal stemme, issuet skal være åbent, må ikke være en PR og skal have `Refining` som eneste tilstandslabel før `Ready for approval`. |
| D21 | Brug GitHub-kommentarer som dubletkontrol før modelkaldet. Kontrollér bottens numeriske ID og markøren med issue- og revisionsnummer på første linje. Stop også ved ufuldstændig kommentarhistorik. Kontrollen sparer modelkald ved gentagelser, men opslag og publicering sker i to trin uden atomisk reservation. Første version skriver fast revision 1. |
| D22 | Led fejl fra LLM-kæden til en særskilt gren. Genlæs og kontrollér issuet, flyt det fra `Refining` til `Stuck`, og afslut med Stop and Error. Mennesket kan rette årsagen og sætte issuet tilbage til `Ideas`. Fejl uden for kæden og delvis publicering kan kræve manuel oprydning. |
| D23 | Poll hvert femte minut og begræns hele workflowet til tre minutter. Det giver tid til at afslutte et normalt forsøg før næste polling. Interval og timeout udgør ingen lås. Undgå manuel kørsel, mens tidsplanen er aktiv. |
| D24 | Reducér scope efter gennemgangen af eksamenskravene. Gennemfør Basic A/B og fem kodeopgaver med PR’er først. Prioritér dernæst uafhængig validering og Docker-isolation. Udskyd ekstra refinement-fejlhåndtering, så den ikke fortrænger feedback-loop, runner og aflevering. Se [prioriteringen](plan.md#prioritering). |

## M1.5 – beslutninger om feedback og revisioner

| ID | Beslutning og begrundelse |
|---|---|
| D25 | Brug issuehistorikken i GitHub som vedvarende lager. n8n sammensætter konteksten på ny ved hvert kald med issue, skabelon, prompt, udvalgt projektkontekst, seneste specifikation og ny feedback. Basic LLM Chain er tilstandsløs. Der bruges hverken en selvstændig AI Agent eller en separat hukommelsesdatabase. |
| D26 | Identificér en specifikation ved bottens numeriske GitHub-ID og en markør på kommentarens første linje. Vælg højeste revisionsnummer. Accepter kun ikke-tom feedback fra ejerens numeriske ID, når afsenderen har typen `User`, og kommentaren ikke er publiceret gennem en GitHub App. Kontrollen gælder input til en revision. Godkendelse af kodearbejde er en anden handling. |
| D27 | Gem revisionsnummer og senest behandlede feedback-ID i den nye specifikationskommentar. JavaScript beregner begge værdier. Det giver et læsbart revisionsspor og forebygger gentagelse ved sekventielle kørsler. Samtidige kørsler er ikke atomisk låst, og kommentar og label opdateres i separate API-kald. |

## Afslutning af Basic A – 10. december 2026

| ID | Beslutning og begrundelse |
|---|---|
| D28 | Knyt godkendelsen til både ejerens GitHub-konto og seneste specifikation. Start Task kræver en entydig `labeled`-hændelse for Approved, senere end specifikationens seneste redigering. Et åbent issue i Building blokerer næste start. Dette understøtter sekventiel drift, men læsning og opdatering er ikke en atomisk reservation. |
| D29 | Knyt PR’en til opgaven via repository, præcis branch, målbranch og tidspunktet for Building. En genåbnet eller uændret gammel PR dokumenterer ikke en ny implementeringscyklus. På et åbent issue kræver Done en verificeret merge efter Your QA. Et lukket, administreret issue kan også få Done ved annullering. Kun dokumenterede merges tæller i opgaveloggen. |
| D30 | Fasthold menneskelig QA og merge i Basic A. Registrér hvem der kørte hvilke tests og så hvilket resultat. En menneskelig genkørsel af agentens tests og en visuel inspektion er evidens for QA. Den særskilte automatiserede validering af diff og tests hører til Advanced. |

## M2.1 – arkitektur for Basic B

Elias og ChatGPT aftalte følgende arbejdsdeling. Status ved gennemgangen den 10. december 2026 fremgår af sidste kolonne.

| ID | Beslutning, alternativ og afvejning | Status |
|---|---|---|
| D31 | Brug Node.js, Express og JavaScript ES-moduler på MacBook’en. En containeriseret runner kunne give en særskilt driftsgrænse, men den lokale proces passer til det eksisterende CLI-miljø og kræver mindre opsætning. | HTTP-serveren er implementeret. |
| D32 | Brug HTTP på port 3001. Klienten afleverer opgaven med POST og poller resultatet med GET. Et enkelt langvarigt HTTP-kald ville knytte agentens levetid til forbindelsen. Polling kræver flere kald, men klienten kan vende tilbage med samme run-ID. | API'et er afprøvet med mock. Containerens netværksvej er verificeret. Workflowintegrationen udestår. |
| D33 | Lad højst én opgave køre ad gangen med 30 minutters standardtimeout. Parallelle opgaver ville kræve koordinering af arbejdsmapper og ressourcer. Gem kørsler lokalt som JSON, så klienten kan genoptage opslag efter genstart uden at drive en database. | Reservation, persistens og konfigurerbar timeout er testet med mock. |
| D34 | Runneren skal starte Codex CLI med separate argumenter via `child_process.spawn` uden shell og bruge en separat arbejdsmappe. Det begrænser fortolkning af argumenter og holder agentens ændringer ude af udviklingscheckoutet. Arbejdsmappen giver ikke i sig selv sikkerhedsisolation. | Besluttet. Processtart, processtop og arbejdsmappe er endnu ikke implementeret. |
| D35 | Runneren skal håndtere Git på opgavebranchen. n8n skal styre issue-tilstande og oprette PR'en efter push. Det præciserer ansvaret fra D17 og samler GitHub-orkestreringen i n8n. Til gengæld skal systemerne kunne korrelere resultat og branch på tværs af HTTP. Menneskelig godkendelse af specifikationen og menneskelig merge er obligatoriske. | Princippet om menneskelig kontrol er afprøvet i Basic A. Automatisk Git og PR-oprettelse i Basic B udestår. |
| D36 | Hold tre begreber adskilt. GitHub har f.eks. labelen `Building`, runneren har `running` eller `finished`, og en afsluttet kørsel har udfaldet `done`, `question` eller `stuck`. Det gør både et spørgsmål og en fejl til afsluttede kørsler, som n8n senere kan reagere på. | Kontrakten er implementeret. Mock returnerer normalt `done`. |

## M2.2 – implementeringsbeslutninger den 10. december 2026

| ID | Beslutning og konsekvens |
|---|---|
| D37 | Bind som standard til `127.0.0.1`. Hold `GET /health` offentligt og minimalt, og kræv delt Bearer-token på begge run-endpoints. Det giver enkel lokal adgangskontrol. Alle med tokenet kan starte og læse kørsler. Individuel klientidentitet og godkendelse af selve opgaven skal håndteres andetsteds. |
| D38 | Lad klienten vælge `requestId` for ét forsøg og serveren tildele et UUID som `runId`. Slå kendte forsøg op før kontrollen for optaget runner. En identisk gentagelse kan dermed få det oprindelige run-ID. Ændret input afvises med 409. Et nyt forsøg kræver et nyt request-ID. |
| D39 | Reservér pladsen synkront i én proces før første lagring. Start først eksekveringen asynkront efter vellykket lagring. Det lukker kapløbet mellem to HTTP-kald i samme proces. Der er ingen distribueret lås. Kun én proces må åbne datamappen, også under opstart. |
| D40 | Gem én JSON-fil pr. servergenereret UUID. Skriv først til en ny, privat fil i samme mappe og erstat målfilen med atomisk omdøbning. En fejlet første skrivning giver 503 og frigiver pladsen. Fejler den sidste skrivning, blokeres nye kørsler indtil genstart. En efterladt `running`-post afsluttes som `stuck` uden automatisk genforsøg, da et genforsøg senere kan gentage sideeffekter. |
| D41 | Deaktivér eksekvering som standard og kræv et eksplicit valg af `mock`. Valider tilladte felter, projektets issue-URL og branchen `issue-N` før reservation. Det afgrænser, hvad API'et kan sætte i gang, også når klienten er autentificeret. |
| D42 | Brug Nodes indbyggede testværktøjer, lokal HTTP og midlertidige datamapper. En udskiftelig eksekveringsfunktion gør det muligt at fremprovokere fejl, timeout og sene svar uden Codex eller eksterne tjenester. Effekten på rigtige underprocesser kræver en senere integrationstest. |

## D43 – afleveringsklart Basic B først, 10. december 2026

Elias og ChatGPT reviderede prioriteringen fra D24. Den resterende tid skal først sikre et komplet, stabilt Basic B, der kan demonstreres, mindst fem reelle udviklingsopgaver med issues og PR’er samt alle obligatoriske afleveringskrav, herunder evaluering, arkitekturdiagram og rapport.

Uafhængig validering og Docker-isolation har førsteprioritet blandt Advanced-elementerne, så længe de ikke forsinker et afleveringsklart Basic B. GitHub Actions CI, AI Reviewer, sammenligningen af LLM Chain og AI Agent samt særskilt automatisering af målinger må vente, til de obligatoriske leverancer er færdige. Det frigør tid til afprøvning og dokumentation og begrænser unødvendige funktioner, afhængigheder og arkitektonisk kompleksitet.

## M2.3 – lokal eksekvering på macOS, 11. december 2026

Codex bruger et dedikeret login og en separat arbejdsmappe. Runneren kontrollerer CLI’ens system-skills ved genstart og giver læseadgang til den afprøvede Homebrew-værktøjskæde. Ved timeout identificerer macOS-hjælperen observerede efterkommere på tværs af procesgrupper via systemets Python og libproc. PID-versionen beskytter mod genbrug af PID. Runneren holder pladsen indtil bekræftet ophør og lagret resultat. Uafklaret ophør kræver manuel kontrol.

## M2.4 – Git-integration

Runneren ejer Git-operationerne. Hvert issue har et vedvarende kildeområde under `RUNNER_WORKSPACE` og separat Git-metadata under `RUNNER_DATA_DIR`. Det bevarer Codex’ arbejdsområde uden `.git`. Under live-testen kunne agenten derfor ikke bruge `git status`. Git bruger HTTPS og `GIT_ASKPASS` med `RUNNER_GITHUB_TOKEN` fra den lokale, Git-ignorerede `.env`. Tokenet tilføjes miljøet for Git fetch og push. Codex får sit eget begrænsede miljø.

Ufærdige ændringer bliver i issue-arbejdsområdet. Divergerende historik og tvetydige pushes kræver manuel kontrol. Publicering er begrænset til understøttede tekstfiler under `fretboard-trainer/`, og kontrollen for credentials er heuristisk.

## M2.5 – ansvar og drift

n8n poller GitHub og den lokale Mac-runner. Det kræver ingen offentlig webhook, men giver ventetid og kræver en tilgængelig runner. Start Task ejer overgangen til Your QA efter verificeret PR. PR Tracking sætter Done efter Elias’ merge. Menneskelig godkendelse af specifikationen går forud for eksekveringen. GitHub App-installationen skal have godkendt **Pull requests: Read and write**. Efter verifikation af de planlagte kald blev lagring af succesfulde, fejlede og manuelle eksekveringer slået fra igen for at begrænse opbevaring af autentificeringsdata.

## D44 – Codex 0.178.0, 17. december 2026

Understøt den installerede CLI 0.178.0 ved at tilføje det gennemgåede, rene system-skills-fingeraftryk til en fast allowlist ved siden af 0.174.0. Bevar validering før opstart og før hver eksekvering. Automatisk registrering af runtime-fingeraftryk ville også godkende ukendte ændringer og er derfor fravalgt. Ingen rettighedsprofiler eller workflows ændres. Genstart, manipulation og den faktiske CLI's MCP-preflight verificeres uden modelkald; en ny livekørsel gennem n8n er ikke udført.

## D45 – lukkede issues til Done, 17. december 2026

Basic B's PR Tracking skal, ligesom det beskrevne tilstandsforløb, afslutte lukkede opgaver uden at kræve en merge. Kontrollér den seneste lukke-/genåbningshændelse, ejerens identitet og `closed_at`, og genlæs evidensen før labelændringen. Bevar andre labels og skeln i resultatet mellem lukning og merge. `Done` ved lukning dokumenterer færdigbehandling, ikke en implementeret eksamensopgave. En IF-node springer PR-detaljeopslaget over ved lukning; merge-forløbet bevarer kontrollen af Elias som den, der mergede. Rettelsen er testet og publiceret i det eksisterende Basic B-workflow.

## Åbne spørgsmål

- **Godkendelsens grænse:** GitHub-hændelsen identificerer en konto. Et kald med ejerens personlige token kan fremstå som samme bruger. Kontrollen alene beviser ikke, at et menneske fysisk satte labelen.
- **Basic B:** Undersøg også binding af n8n-porten til localhost.
- **Øvrige åbne valg:** Codex-autentificering i en container, testkommandoer, endelig bedømmelsesrubrik, præcist afleveringstidspunkt og faktisk tidsbudget. Backloggen er fortsat foreløbig. Grundstrukturen er oprettet og kan udbygges efter behov.

Registrér fremtidige beslutninger med dato, alternativer, begrundelse, konsekvenser og evidens.

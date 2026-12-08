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
| D07 | OpenAI API, Basic LLM Chain + Structured Output Parser | Kontrolleret baseline, senere agent-eksperiment. Model endnu ikke valgt. |
| D08 | CI, independent validation, manuel QA | Uafhængige kontroller; beståede tests er ikke bevis for korrekthed. |
| D09 | Separat rådgivende AI Reviewer | Read-only tools; mennesket afgør feedback. |
| D10 | Seks Advanced-udvidelser | Validation, CI, metrics, reviewer, chain vs agent, Docker. RAG og MCP som selvstændige udvidelser ligger uden for scope. |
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

## Åbne spørgsmål

- **Basic A:** Bot-identiteten er verificeret. Reglen, der autoriserer Elias’ menneskelige godkendelser, er endnu ikke implementeret eller testet.
- **Basic B:** Fastlæg sikkerhedskonfigurationen for den automatiserede agent, herunder separat arbejdsmappe og begrænset konfiguration uden personlige credentials. Afklar runnerens API-kontrakt og nødvendige rettigheder. Undersøg også binding af n8n-porten til localhost.
- **Øvrige åbne valg:** Refinement-model, Codex-autentificering i en container, testkommandoer, endelig bedømmelsesrubrik, præcist afleveringstidspunkt og faktisk tidsbudget. Port 3001 og backlog er fortsat forslag. Grundstrukturen er oprettet og kan udbygges efter behov.

Registrér fremtidige beslutninger med dato, alternativer, begrundelse, konsekvenser og evidens.

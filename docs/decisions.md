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

## Åbne spørgsmål

- **Basic A:** Hvordan skelnes en menneskelig godkendelse fra en handling udført med ejerens PAT? Separat bot-identitet er en mulighed. Løsningen er hverken valgt eller implementeret. Afklar dette før automatiske kommentarbaserede tilstandsovergange.
- **Basic B:** Fastlæg sikkerhedskonfigurationen for den automatiserede agent, herunder separat arbejdsmappe og begrænset konfiguration uden personlige credentials. Afklar runnerens API-kontrakt og nødvendige rettigheder. Undersøg også binding af n8n-porten til localhost.
- **Øvrige åbne valg:** Refinement-model, Codex-autentificering i en container, testkommandoer, endelig bedømmelsesrubrik, præcist afleveringstidspunkt og faktisk tidsbudget. Port 3001 og backlog er fortsat forslag. Grundstrukturen er oprettet og kan udbygges efter behov.

Registrér fremtidige beslutninger med dato, alternativer, begrundelse, konsekvenser og evidens.

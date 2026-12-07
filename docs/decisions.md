# Beslutningslog
Alle nedenstående er aftalt scope, ikke implementeringsstatus. 7/12/2026.
| ID | Beslutning | Begrundelse / tradeoff |
|---|---|---|
| D01 | Guitar Fretboard Trainer | Kendt musikdomæne, verificerbar logik; budgetapp bruges i anden eksamen. |
| D02 | React/Vite/JS/CSS/Vitest, ingen backend | Kendt stack, fokus på factory; localStorage kun ved behov. |
| D03 | Codex CLI | Brugeren har fungerende adgang; headless integration skal verificeres. |
| D04 | Node.js/Express runner | Kendt JavaScript, HTTP og child process; Python er ikke nødvendigt. |
| D05 | n8n + GitHub Issues | Orchestration adskilt fra execution, labels som state. |
| D06 | Lokal MacBook, n8n Docker, runner/Codex host | Lav opsætningsbyrde; sikkerhedsbegrænsning, senere isolation. |
| D07 | OpenAI API, Basic LLM Chain + Structured Output Parser | Kontrolleret baseline, senere agent-eksperiment. Model endnu ikke valgt. |
| D08 | CI, independent validation, manuel QA | Uafhængige kontroller; beståede tests er ikke bevis for korrekthed. |
| D09 | Separat rådgivende AI Reviewer | Read-only tools; mennesket afgør feedback. |
| D10 | Seks Advanced-udvidelser | Validation, CI, metrics, reviewer, chain vs agent, Docker. RAG/MCP ikke planlagt. |
| D11 | 18/12 deadline, weekend muligt | Praktisk trinvis opsætning; rapport sideløbende, ikke alle kodelinjer gennemgås. |

Åbent: præcis model, Codex-auth i container, API-kontrakt, token scopes, testkommandoer, konkret rubric, repository-navn, deadline-klokkeslæt, faktisk tidsbudget. Port 3001, mappestruktur og backlog er forslag, ikke låste krav. Registrér fremtidige beslutninger med dato, alternativer, begrundelse, konsekvenser og evidens.

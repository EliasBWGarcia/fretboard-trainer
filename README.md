# AI-drevet Software Factory

Dette individuelle eksamensprojekt skal føre udviklingsidéer fra GitHub Issues gennem specifikation, menneskelig godkendelse, implementering og QA til en pull request. Casen er Guitar Fretboard Trainer.

**Status 7. december 2026:** M0 har verificeret udviklingsmiljøet og de enkelte integrationer til GitHub, OpenAI og Codex CLI. Dokumentationsreview og privat rapport udestår. M1 Basic A er næste milepæl. Den sammenhængende Software Factory, runneren og webapplikationen er endnu ikke implementeret. Se [projektstatus](docs/progress.md) og [testresultater](docs/evaluation.md).

## Miljø og planlagt teknologi

| Verificeret lokalt | Version eller placering |
|---|---|
| n8n og n8n Task Runners i Docker | Begge 2.45.7 |
| PostgreSQL | 17-alpine |
| n8n-dashboard | `http://localhost:5678` |
| Node.js og npm | 26.14.0 og 11.21.3 |
| Codex CLI | 0.174.0 på `/opt/homebrew/bin/codex` |
| n8n-mcp | 2.106.0 |

I Basic A skal n8n styre opgaver via GitHub Issues, mens Elias godkender specifikationer og kode. I Basic B skal en Node.js/Express-runner starte Codex CLI. JavaScript med ES Modules, GitHub Actions til CI og senere Docker-isolation af runneren indgår i planen. Webapplikationen er planlagt med React, Vite, JavaScript, CSS og Vitest uden backend eller database.

## Mappestruktur

| Mappe | Indhold |
|---|---|
| [factory/n8n/workflows/m0-tests/](factory/n8n/workflows/m0-tests/) | Fem eksporterede M0-tests |
| `factory/runner/`, `factory/prompts/`, `factory/templates/` | Mapper til den kommende runner, prompts og skabeloner |
| `.github/ISSUE_TEMPLATE/`, `.github/workflows/` | Mapper til kommende issue-skabeloner og CI |
| `fretboard-trainer/src/`, `fretboard-trainer/tests/` | Mapper til case-applikationen og dens tests |
| [docs/](docs/) | Plan, beslutninger, evaluering og evidens. Rapportkladden holdes lokalt. |

## Foreløbig lokal opsætning

1. Klon det offentlige repository `EliasBWGarcia/fretboard-trainer` og brug `main`. Brug den eksisterende lokale Docker-installation med n8n, Task Runners og PostgreSQL, eller klargør et tilsvarende miljø med versionerne ovenfor. Repositoryet indeholder ingen Compose-fil til at starte miljøet.
2. Åbn dashboardet på `http://localhost:5678`. På en anden instans kan en eksport indlæses i workflow-editoren med **Import from File**. Behold workflowet inaktivt, og kontrollér måladresser og credential-referencer i noderne. Genimport er endnu ikke afprøvet.
3. Vælg en GitHub API-credential til GitHub-noderne. Lokalt bruges en fine-grained PAT med læse- og skriveadgang til Issues og læseadgang til Contents, Pull requests og Metadata. OpenAI Chat Model kræver en OpenAI-credential med adgang til `gpt-4.1-mini`. Vælg credentials i n8n. Eksporterne indeholder referencer og ingen fundne credential-hemmeligheder.
4. Afprøv først `smoke-test.json` manuelt. Code-noden skal returnere ét item med projekt, milepæl, status og tidsstempel. GitHub- og OpenAI-testene nedenfor kalder eksterne tjenester ved manuel kørsel.

## M0-workflows

| Eksport | Virkning ved manuel kørsel |
|---|---|
| `smoke-test.json` | Kører JavaScript og returnerer en lokal status med tidsstempel. |
| `github-api-test.json` | Henter repositoryets labels med GET. |
| `github-write-test.json` | Opretter et issue, tilføjer `Flagged` og skriver en kommentar. Hver gentagelse kan oprette endnu et issue. |
| `github-cleanup-test.json` | Sender PATCH med `state: closed` til de faste issues #1–#4 i `EliasBWGarcia/fretboard-trainer`. |
| `openai-api-test.json` | Kalder `gpt-4.1-mini` via Basic LLM Chain med det forventede svar `OPENAI_SMOKE_TEST_OK`. |

**Write og Cleanup ændrer GitHub ved manuel kørsel, også når workflowet er inaktivt.** Kontrollér repository og issue-numre først. Cleanup bruger ingen kontrol af titel eller oprindelse og finder ikke selv issues fra en ny Write-kørsel.

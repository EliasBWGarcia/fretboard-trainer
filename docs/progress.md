# Projektstatus – 9. december 2026

**M0: Den tekniske opsætning er verificeret.** Milepælen afventer gennemgang af dokumentationen og opdatering af den private rapport. **M1.1–M1.5 er gennemført.** Basic A er fortsat i gang. Fem reelle udviklingsopgaver (#5–#9) har fået en specifikation. Ingen kodeopgaver er afsluttet med en PR.

| Område | Verificeret i M0 |
|---|---|
| Repository | `EliasBWGarcia/fretboard-trainer` er offentligt med `main` som standardbranch. Mappestruktur og kontekstfiler er oprettet. `docs/report.md` holdes nu lokalt via `.gitignore`. Den tidligere version findes stadig i Git-historikken. |
| Miljø | n8n og Task Runners 2.45.7 i Docker, PostgreSQL 17-alpine og dashboard på `localhost:5678`. Node.js 26.14.0, npm 11.21.3, Codex CLI 0.174.0 og n8n-mcp 2.106.0. |
| GitHub | Alle ti aftalte labels er oprettet og verificeret. n8n kunne læse labels, oprette et issue, tilføje label og kommentar og lukke issues. Test-issues #1–#4 er lukket og tæller ikke med blandt de mindst fem reelle eksamensopgaver. |
| Modeller | Basic LLM Chain med `gpt-4.1-mini` og den eksisterende OpenAI-credential bestod den manuelle test. Codex CLI returnerede det forventede svar i en ikke-interaktiv test med skrivebeskyttet sandbox. |
| Eksport | Fem inaktive workflows med i alt 14 noder er eksporteret, JSON-kontrolleret og pushet til GitHub. Genimport er ikke funktionstestet. |

## M1 Basic A – 9. december 2026

| Delopgave | Leverance og status |
|---|---|
| M1.1 | Gennemført. [Specifikationsskabelonen](../factory/templates/specification-template.md) fastlægger bl.a. formål, krav, acceptkriterier og testkrav. |
| M1.2 | Gennemført. [Refinement-prompten](../factory/prompts/refinement-prompt.md) instruerer modellen i at omsætte et issue til en testbar specifikation efter skabelonen. |
| M1.3 | Gennemført. GitHub App, bot-identitet, rettigheder og kald af authentication-subworkflow er funktionstestet. De to [workflow-eksporter](../factory/n8n/workflows/m1-basic-a/) og dokumentationen er kontrolleret. |
| M1.4 | Gennemført 9. december. [Refinement-workflowet](../factory/n8n/workflows/m1-basic-a/refinement.json) behandler højst ét issue pr. kørsel, publicerer specifikationen som GitHub App-botten og flytter efter kontrol issuet til `Ready for approval`. |
| M1.5 | Gennemført, funktionstestet, eksporteret og dokumenteret. Ny ejerfeedback kan udløse en revision. Alle syv planlagte funktionstests nåede det forventede slutresultat. Revision 3 på #6 krævede manuel genopretning efter publicering. Se [M1.5-evalueringen](evaluation.md#m15--feedback-loop). |

**Versionsforskellen er løst.** Efter publiceringen bekræftede MCP, at både den gemte og den publicerede definition indeholder forbindelsen fra subworkflow-triggeren til JWT-noden. Eksporten matcher begge. Funktionaliteten er manuelt testet. M1.3-kontrollen var manuel. I M1.4 observerede Elias efterfølgende en planlagt kørsel for issue #8. Se [evalueringsloggen](evaluation.md#m13-github-app-og-autentificering-8-december-2026).

## Næste trin

Næste opgave er **M1.6 – Start Task Workflow**. Derefter følger **M1.7 – PR Tracking Workflow**, **M1.8 – samlet Basic A-test** og **M2 – Basic B og automatiseret runner**. Basic A og Basic B har fortsat forrang for yderligere Advanced-udvidelser. Se [projektplanen](plan.md).

# Projektstatus – 8. december 2026

**M0: Den tekniske opsætning er verificeret.** Milepælen afventer gennemgang af dokumentationen og opdatering af den private rapport. M1 Basic A er i gang. Factoryens refinement-flow, runner og case-applikation er fortsat planlagt.

| Område | Verificeret i M0 |
|---|---|
| Repository | `EliasBWGarcia/fretboard-trainer` er offentligt med `main` som standardbranch. Mappestruktur og kontekstfiler er oprettet. `docs/report.md` holdes nu lokalt via `.gitignore`. Den tidligere version findes stadig i Git-historikken. |
| Miljø | n8n og Task Runners 2.45.7 i Docker, PostgreSQL 17-alpine og dashboard på `localhost:5678`. Node.js 26.14.0, npm 11.21.3, Codex CLI 0.174.0 og n8n-mcp 2.106.0. |
| GitHub | Alle ti aftalte labels er oprettet og verificeret. n8n kunne læse labels, oprette et issue, tilføje label og kommentar og lukke issues. Test-issues #1–#4 er lukket og tæller ikke med blandt de mindst fem reelle eksamensopgaver. |
| Modeller | Basic LLM Chain med `gpt-4.1-mini` og den eksisterende OpenAI-credential bestod den manuelle test. Codex CLI returnerede det forventede svar i en ikke-interaktiv test med skrivebeskyttet sandbox. |
| Eksport | Fem inaktive workflows med i alt 14 noder er eksporteret, JSON-kontrolleret og pushet til GitHub. Genimport er ikke funktionstestet. |

## M1 Basic A – 8. december 2026

| Delopgave | Leverance og status |
|---|---|
| M1.1 | Gennemført. [Specifikationsskabelonen](../factory/templates/specification-template.md) fastlægger bl.a. formål, krav, acceptkriterier og testkrav. |
| M1.2 | Gennemført. [Refinement-prompten](../factory/prompts/refinement-prompt.md) instruerer modellen i at omsætte et issue til en testbar specifikation efter skabelonen. |
| M1.3 | Gennemført. GitHub App, bot-identitet, rettigheder og kald af authentication-subworkflow er funktionstestet. De to [workflow-eksporter](../factory/n8n/workflows/m1-basic-a/) og dokumentationen er kontrolleret. |

**Versionsforskellen er løst.** Efter publiceringen bekræftede MCP, at både den gemte og den publicerede definition indeholder forbindelsen fra subworkflow-triggeren til JWT-noden. Eksporten matcher begge. Funktionaliteten er manuelt testet. Automatiseret produktionseksekvering er endnu ikke verificeret. Se [evalueringsloggen](evaluation.md#m13-github-app-og-autentificering-8-december-2026).

## Næste trin

**M1.4 – Refinement Workflow.** Skabelon og prompt skal for første gang afprøves sammen i refinement-flowet. Menneskelig godkendelse skal autoriseres og testes, før kommentarer får lov til at udløse tilstandsovergange. De øvrige milepæle følger [projektplanen](plan.md).

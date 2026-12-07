# Projektstatus – 7. december 2026

**M0: Den tekniske opsætning er verificeret.** Milepælen afventer gennemgang af dokumentationen og opdatering af den private rapport. Næste milepæl er **M1 Basic A**. Factoryens refinement-flow, runner og case-applikation er fortsat planlagt.

| Område | Verificeret i M0 |
|---|---|
| Repository | `EliasBWGarcia/fretboard-trainer` er offentligt med `main` som standardbranch. Mappestruktur og kontekstfiler er oprettet. `docs/report.md` holdes nu lokalt via `.gitignore`. Den tidligere version findes stadig i Git-historikken. |
| Miljø | n8n og Task Runners 2.45.7 i Docker, PostgreSQL 17-alpine og dashboard på `localhost:5678`. Node.js 26.14.0, npm 11.21.3, Codex CLI 0.174.0 og n8n-mcp 2.106.0. |
| GitHub | Alle ti aftalte labels er oprettet og verificeret. n8n kunne læse labels, oprette et issue, tilføje label og kommentar og lukke issues. Test-issues #1–#4 er lukket og tæller ikke med blandt de mindst fem reelle eksamensopgaver. |
| Modeller | Basic LLM Chain med `gpt-4.1-mini` og den eksisterende OpenAI-credential bestod den manuelle test. Codex CLI returnerede det forventede svar i en ikke-interaktiv test med skrivebeskyttet sandbox. |
| Eksport | Fem inaktive workflows med i alt 14 noder er eksporteret, JSON-kontrolleret og pushet til GitHub. Genimport er ikke funktionstestet. |

## Næste trin

1. Gennemgå M0-dokumentationen og indarbejd målinger og begrænsninger i den private rapport. Se [evalueringsloggen](evaluation.md).
2. Gennemfør M1 Basic A med specifikationsskabelon, refinement-prompt og de tre planlagte workflows. Afklar hvordan menneskelige kommentarer genkendes, før kommentarbaserede tilstandsovergange aktiveres. Afprøv derefter forløbet fra idé til manuel QA og Done.
3. Følg [milepælsplanen](plan.md) for M2–M7. Registrér dato, ændring, issue/PR eller commit, testresultat, hindringer og næste trin. Gem workflow-eksporter efter verificerede ændringer, og opdatér evaluering og rapport løbende.

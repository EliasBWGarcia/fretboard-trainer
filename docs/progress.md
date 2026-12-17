# Projektstatus – 11. december 2026

**M0: Den tekniske opsætning er verificeret.** Milepælen afventer gennemgang af dokumentationen og opdatering af den private rapport. **Basic A (M1.1–M1.8) har bestået den tekniske end-to-end-test.** Fem udviklingsopgaver (#5–#9) har fået en specifikation. To af de mindst fem krævede implementeringsopgaver er merget: #6 via PR #10 og #5 via PR #11.

| Område | Verificeret i M0 |
|---|---|
| Repository | `EliasBWGarcia/fretboard-trainer` er offentligt med `main` som standardbranch. Mappestruktur og kontekstfiler er oprettet. `docs/report.md` holdes nu lokalt via `.gitignore`. Den tidligere version findes stadig i Git-historikken. |
| Miljø | n8n og Task Runners 2.45.7 i Docker, PostgreSQL 17-alpine og dashboard på `localhost:5678`. Node.js 26.14.0, npm 11.21.3, Codex CLI 0.174.0 og n8n-mcp 2.106.0. |
| GitHub | Alle ti aftalte labels er oprettet og verificeret. n8n kunne læse labels, oprette et issue, tilføje label og kommentar og lukke issues. Test-issues #1–#4 er lukket og tæller ikke med blandt de mindst fem reelle eksamensopgaver. |
| Modeller | Basic LLM Chain med `gpt-4.1-mini` og den eksisterende OpenAI-credential bestod den manuelle test. Codex CLI returnerede det forventede svar i en ikke-interaktiv test med skrivebeskyttet sandbox. |
| Eksport | Fem inaktive workflows med i alt 14 noder er eksporteret, JSON-kontrolleret og pushet til GitHub. Genimport er ikke funktionstestet. |

## M1 Basic A – 10. december 2026

| Delopgave | Leverance og status |
|---|---|
| M1.1 | Gennemført. [Specifikationsskabelonen](../factory/templates/specification-template.md) fastlægger bl.a. formål, krav, acceptkriterier og testkrav. |
| M1.2 | Gennemført. [Refinement-prompten](../factory/prompts/refinement-prompt.md) instruerer modellen i at omsætte et issue til en testbar specifikation efter skabelonen. |
| M1.3 | Gennemført. GitHub App, bot-identitet, rettigheder og kald af authentication-subworkflow er funktionstestet. De to [workflow-eksporter](../factory/n8n/workflows/m1-basic-a/) og dokumentationen er kontrolleret. |
| M1.4 | Gennemført 9. december. [Refinement-workflowet](../factory/n8n/workflows/m1-basic-a/refinement.json) behandler højst ét issue pr. kørsel, publicerer specifikationen som GitHub App-botten og flytter efter kontrol issuet til `Ready for approval`. |
| M1.5 | Gennemført, funktionstestet, eksporteret og dokumenteret. Ny ejerfeedback kan udløse en revision. Alle syv planlagte funktionstests nåede det forventede slutresultat. Revision 3 på #6 krævede manuel genopretning efter publicering. Se [M1.5-evalueringen](evaluation.md#m15--feedback-loop). |
| M1.6 | Start Task bestod fire manuelle funktionstests. Automatisk polling startede senere #5 på grundlag af ejerens godkendelse af revision 3. |
| M1.7 | PR Tracking knyttede #6 til PR #10 og flyttede issuet fra Building til Your QA og efter menneskelig merge til Done. |
| M1.8 | På #5 blev feedback, godkendelse, manuel agentstart, PR, menneskelig QA og merge fulgt helt til automatisk Done. Se [evalueringsloggen](evaluation.md#m18--automatisk-end-to-end-test-på-5). |

**Versionsforskellen er løst.** Efter publiceringen bekræftede MCP, at både den gemte og den publicerede definition indeholder forbindelsen fra subworkflow-triggeren til JWT-noden. Eksporten matcher begge. Funktionaliteten er manuelt testet. M1.3-kontrollen var manuel. I M1.4 observerede Elias efterfølgende en planlagt kørsel for issue #8. Se [evalueringsloggen](evaluation.md#m13-github-app-og-autentificering-8-december-2026).

## M2 Basic B – 11. december 2026

**M2.1 er besluttet. M2.2 er funktionelt verificeret i mock-tilstand.** Elias afprøvede HTTP-kontrakten, reservation af én kørsel, idempotens, persistens, genopretning efter SIGKILL og timeout. En forespørgsel fra den faktiske n8n-container nåede health-endpointet på MacBook’en. Alle 13 automatiserede tests bestod både hos Elias og ved reviewet. Se [beslutningerne](decisions.md#m21--arkitektur-for-basic-b) og [testprotokollen](evaluation.md#m22--express-runner-foundation).

**M2.3 er afsluttet.** Elias verificerede reel Codex-eksekvering, genstart med bevaret historik, processtop ved timeout og en ny gennemført opgave. Status er fortsat **2/5** reelle udviklingsopgaver (#5 og #6). Smoke-testene er registreret særskilt i [evalueringen](evaluation.md#m23--live-verifikation).

**M2.4 er afsluttet.** Runneren implementerede smoke-testen på #12 og publicerede `issue-12` med GitHub-token fra det lokale miljø. Smoke-testen indgår særskilt i evalueringen. Opgavetallet er fortsat **2/5**. Næste trin var n8n-integrationen. [Live-verifikation](evaluation.md#m24--live-verifikation-af-git-integration)

**11. december 2026 · M2.5 og Basic B er afsluttet.** Elias har merget fem udviklingsopgaver, og #5–#9 har alle Done. #7 krævede manuel PR-genopretning, mens #8 og #9 fik PR automatisk. Spørgsmål/genoptagelse og Stuck blev afprøvet separat. [Evaluering og evidens](evaluation.md#m25--basic-b) · [Driftsvejledning](../factory/n8n/workflows/m2-basic-b/README.md)

## 17. december 2026 – Codex 0.178.0

Runnerens kontrol af system-skills understøtter nu den installerede Codex CLI 0.178.0 via et eksplicit gennemgået fingeraftryk. Kontrollen afviser fortsat ukendte eller ændrede bundles og links. Alle 25 runner-tests bestod uden fejl eller oversprungne tests, inklusive genstart og den faktiske CLI's MCP-preflight. Ingen ny modelopgave eller n8n-livekørsel blev udført. [Detaljer og begrænsning](evaluation.md#codex-01780--17-december-2026)

## 17. december 2026 – lukkede issues til Done

Basic B's PR Tracking er rettet og publiceret, så ejerens lukkede issues også får `Done` uden en merget PR. 20/20 tests af den eksporterede logik og forgrening bestod; n8n-valideringen gav 0 fejl og 0 advarsler. Den gemte og publicerede version `252f8511-5c3b-4982-9634-dd4ec6271a4e` matcher eksportens noder, forbindelser og indstillinger. Lukning tæller ikke som en gennemført implementeringsopgave. [Verifikation](evaluation.md#lukkede-issues-til-done--17-december-2026)

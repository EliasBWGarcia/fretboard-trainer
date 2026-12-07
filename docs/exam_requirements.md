# Eksamenskrav – verificeret 7/12/2026
Kilde: https://vogelsang.github.io/AI-Agenter-E2026-public/projects/factory-project.html (version 2, 25/11/2026; version 1 forældet). Dette er en sammenfatning, ikke erstatning for kilden. Deadline 18/12 er oplyst af Elias; præcist tidspunkt i WISEflow ikke verificeret.

## Afleveringscheckliste
- [ ] Fungerende individuel factory med n8n-workflows og egen runner.
- [ ] Arkitekturdiagram.
- [ ] Egen specification template og refinement-prompt.
- [ ] Mindst fem faktisk gennemførte tasks med issues og PRs.
- [ ] Rapport højst fem sider.
- [ ] Offentligt repository med factory og case i separate mapper; workflow JSON versioneret.
- [ ] WISEflow: rapport og repo-link (ZIP accepteres ikke til eksamen).

Basic A: planlagt polling, tre workflows, AI-refinement og menneskelig godkendelse, manuel agent på egen branch, PR og QA. Basic B: automatiseret HTTP-runner, én opgave ad gangen fra ejeren, spørgsmål via issues, timeout på 30 min, automatisk PR. Se kildens state diagram, herunder kommentar- og retry-overgange. Advanced vælges efter stabil Basic B. Uafhængig diff/test-validering og Flagged ved ændrede eksisterende tests/.github/; isolation med agent-container uden GitHub-token og begrænset model-netværk; yderligere udvidelser er valgfrie.

Rapport: arkitektur, agent/modelvalg inkl. pris/evner/grænser, template og prompt med outputeksempel og designbegrundelse, implementeringsoversigt, evaluering af succes/stop/intervention, permissions/sikkerhed, refleksion og future work. Forslag: 1 + 1 + 1 + 1,5 + 0,5 side. Vurdering fokuserer på arkitektur, meningsfuld n8n, AI-step, fungerende loop, evaluering, kvalitet, sikkerhed og demonstration.

Mundtlig: https://vogelsang.github.io/AI-Agenter-E2026-public/web/final-exam.html — 11–14 januar, 10 min præsentation, 10–15 min Q&A, 5 min feedback/karakter, max 30 min; hele pensum. Demonstrér factory, workflows, prompt, en task og menneskelig kontrol.

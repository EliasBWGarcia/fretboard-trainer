# AI-drevet Software Factory – rapportkladde
Elias Garcia | AI-agenter og automatisering | December 2026

Arbejdsdokument. Maks. fem sider i endelig rapport. Teksten nedenfor beskriver planlagte valg, ikke gennemført arbejde. Erstat kladdemarkeringer med sammenhængende dansk prosa baseret på faktiske observationer. Indsæt relevante egne diagrammer og screenshots med figurnumre og forklaringer. Undgå punktopstillinger i den endelige rapport.

## Arkitektur og valg af coding agent (ca. 1 side)
Projektets formål er at udvikle en Software Factory, der automatiserer overgangen fra en udviklingsidé til en pull request, uden at overlade den endelige godkendelse til AI. Som case er der valgt en Guitar Fretboard Trainer, fordi den kombinerer en visuel brugergrænseflade med musikalsk logik, der kan testes automatisk. Den planlagte arkitektur adskiller orkestrering i n8n fra eksekvering i en selvudviklet Node.js-runner, mens GitHub fungerer som fælles grundlag for opgaver, tilstande og kodeændringer. Codex CLI er valgt som coding agent på baggrund af eksisterende adgang.

[Indsæt verificeret arkitekturdiagram, faktiske modeller, omkostninger, evner og begrænsninger.]

## Specification template og AI-refinement (ca. 1 side)
[Beskriv egen template og prompt, structured output, context engineering og designvalg. Indsæt et faktisk før/efter-eksempel fra en issue. Forklar menneskelig godkendelse.]

## Implementering (ca. 1 side)
[Beskriv faktisk Basic A/B, state transitions, HTTP/polling og valgte Advanced-udvidelser. Forklar permissions, isolation og kvalitetssikring; skeln mellem plan og realiseret sikkerhed.]

## Evaluering (ca. 1,5 side)
[Anvend faktiske tasks, målinger og fejlsituationer fra evaluation.md. Analysér interventioner og chain/agent-eksperimentet, hvis gennemført. Ingen hypotetiske resultater præsenteres som empiri.]

## Refleksion og videreudvikling (ca. 0,5 side)
[Diskutér faktiske begrænsninger, tradeoffs, autonomi, sikkerhed og fremtidige forbedringer.]

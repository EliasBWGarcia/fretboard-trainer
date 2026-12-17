# Projektkontekst – Software Factory

Individuelt eksamensprojekt i AI-agenter og automatisering. Projektet undersøger, hvordan udviklingsprocessen fra idé til pull request kan automatiseres med AI, samtidig med at udvikleren bevarer kontrollen over krav og kode.

Guitar Fretboard Trainer er valgt som case, fordi funktionaliteten kan afgrænses i mindre opgaver, og fordi tonernes placering kan verificeres med automatiserede tests. Formålet er at udvikle og evaluere Software Factoryen, ikke at bygge en ny coding agent.

Projektets implementerede scope er Basic A og Basic B. Fem udviklingsopgaver er gennemført og merget til `main`. Se [README](../README.md) for projektoversigten og [evalueringen](evaluation.md) for dokumentation.

## Case: Guitar Fretboard Trainer

Guitar Fretboard Trainer er en webapplikation, hvor brugeren øver sig i at finde toner på en guitars gribebræt. Brugeren vælger en tone og markerer positioner på gribebrættet. Applikationen giver feedback på, om de valgte positioner svarer til tonen.

### Teknologier og afgrænsning

Applikationen ligger i `fretboard-trainer/` og er udviklet med React, Vite, JavaScript (ES Modules) og CSS. Vitest bruges til automatiserede tests. Applikationen kører i browseren uden backend eller database. Nye krav skal som udgangspunkt bygge videre på denne struktur og undgå unødvendige dependencies og abstraktioner.

### Eksisterende funktionalitet

Følgende funktionalitet er implementeret i `main` pr. 17. december 2026:

- Beregning af toner ud fra streng og bånd.
- Visuelt gribebræt med seks strenge og bånd 0–12 (78 positioner).
- Valg af en af de 12 kromatiske toner.
- Markering og afmarkering af positioner på gribebrættet.
- Feedback på korrekte og forkerte valgte positioner.
- Nulstilling af øvelsen og markeringerne. Ved skift af tone nulstilles markeringerne også.

Dette er en dokumenteret kontekst, ikke et live-opslag i kildekoden. Der må ikke antages yderligere eksisterende funktionalitet.

### Tekniske konventioner

Guitaren anvender standard tuning. Strengene nummereres fra 1 (High E) til 6 (Low E) og vises i samme rækkefølge fra top til bund. Bånd nummereres fra 0 til 12, hvor 0 er den åbne streng.

| Streng | Åben tone | Toneindeks |
| --- | --- | ---: |
| 1 | E (High E) | 4 |
| 2 | B | 11 |
| 3 | G | 7 |
| 4 | D | 2 |
| 5 | A | 9 |
| 6 | E (Low E) | 4 |

De kromatiske toner repræsenteres af indeks 0–11: C, C#, D, D#, E, F, F#, G, G#, A, A#, B. Toneindekset beregnes som `(openStringIndex + fret) % 12`. Eksempelvis findes A på den dybe E-streng ved bånd 5. Der er syv A-positioner på gribebrættet inden for bånd 0–12.

`calculateNoteIndex(stringNumber, fret)` beregner toneindekset og afviser ugyldige strenge og bånd med en `RangeError`. `validatePosition(stringNumber, fretNumber, targetNoteIndex)` bruger toneberegningen og returnerer en boolean. `Fretboard` håndterer visning og markeringer, mens `TrainingExercise` håndterer valg af tone og nulstilling. Disse konventioner bør bevares, medmindre det aktuelle issue eksplicit kræver en ændring.

Tests skal være relevante for den enkelte opgave og tage højde for eksempelvis oktaver, ugyldige positioner, gentagne klik og skift af tone. Eksisterende tests må ikke ændres alene for at få nye ændringer til at bestå.

### Foreløbig backlog (kontekst, ikke godkendte krav)

1. Fremdrift og afslutning af en øvelse.
2. Tilfældigt valg af måltone.
3. Konfiguration af streng- og båndintervaller.
4. Tidtagning og måling af præcision.
5. Lokal statistik over øvelser.

Disse idéer er mulige udvidelser af casen. De er ikke en del af den implementerede funktionalitet og må ikke automatisk tilføjes til en specifikation. Det aktuelle issue og den efterfølgende menneskelige godkendelse afgrænser opgaven.

## Software Factoryens arkitektur

GitHub bruges til issues, labels, specifikationer, kildekode og pull requests. n8n kører lokalt i Docker og koordinerer udviklingsprocessen gennem polling og GitHubs REST API.

Refinement workflowet anvender GPT-4.1 mini gennem en Basic LLM Chain. Modellen får den relevante casekontekst fra dette dokument, specifikationsskabelonen, refinement-prompten, det aktuelle issue og eventuel tidligere revision og ny feedback for samme issue. Modellen får ikke automatisk applikationens kildekode eller andre issues' specifikationer.

Efter menneskelig godkendelse kalder Start Task workflowet en lokal Node.js/Express-runner. Runneren henter kildekoden, forbereder en issue-branch og et separat workspace og starter Codex CLI i non-interactive mode. Codex står for implementeringen, mens runneren kontrollerer ændrede filer og håndterer commit og push.

Start Task indsamler også runnerens resultater ved polling af `GET /runs/:runId`. n8n håndterer `done`, `question` og `stuck` og opretter en pull request ved vellykket publicering. Udvikleren gennemgår koden, kører tests og merger. PR Tracking registrerer menneskelig merge eller særskilt autoriseret lukning af et issue. Lukning uden merge tæller ikke som en gennemført implementeringsopgave.

## Rammer for udviklingsopgaver

- Specifikationen er grundlaget for implementeringen og skal godkendes af udvikleren.
- En opgave skal være afgrænset, have testbare acceptkriterier og beskrive relevante tekniske begrænsninger.
- Codex må ikke selv godkende specifikationer, oprette pull requests eller merge til `main`.
- Runneren håndterer højst én aktiv kørsel ad gangen. Standardtimeout er 30 minutter.
- Agentens workspace, Git-metadata og credentials holdes adskilt. Runneren har GitHub-tokenet, ikke agenten. Agentens terminalkommandoer er underlagt sandboxing med deaktiveret netværksadgang.
- Ændringer af factoryens workflows, runner, prompts eller sikkerhedskonfiguration kræver eksplicit godkendelse. Case-opgaver skal som udgangspunkt begrænses til `fretboard-trainer/`.

## Videreudvikling

Independent Validation, en AI Reviewer Agent, bedre kontekst til refinement og Docker-isolation af Codex er mulige udvidelser af Software Factoryen. De indgår ikke som implementerede dele af den afleverede Basic A/B-løsning.

## Dokumentation

- [README](../README.md) – introduktion, setup og projektoversigt.
- [Arkitekturbeslutninger](decisions.md) – designvalg og begrundelser.
- [Projektstatus](progress.md) – udviklingsforløb og milepæle.
- [Evaluering](evaluation.md) – testresultater, fejl og evidens.
- [Specifikationsskabelon](../factory/templates/specification-template.md).
- [Refinement-prompt](../factory/prompts/refinement-prompt.md) og [coding agent-prompt](../factory/prompts/coding-agent-prompt.md).
# Express-runner til Basic B

Runneren modtager Start Task-overdragelsen med et ekstra `requestId`. I M2.2 kan den simulere en kørsel lokalt. n8n har fortsat ansvaret for godkendelse, issue-labels og det senere PR-forløb. Git-arbejdsmappe og Codex-eksekvering hører til senere milepæle.

## Lokal start

Brug Node.js 22.9 eller nyere. Fra repositoryets rod:

```sh
cd factory/runner
npm ci
npm test
```

`npm start` indlæser repositoryets eventuelle `.env` med Nodes `--env-file-if-exists=../../.env`. Miljøvariabler fra shell har forrang. [Eksempelfilen](../../.env.example) angiver standarderne. Sæt det lokale token i miljøet eller den Git-ignorerede `.env`. Feltet i eksempelfilen er bevidst tomt.

| Variabel | Standard | Betydning |
|---|---|---|
| RUNNER_HOST | 127.0.0.1 | Lytteadresse på MacBook |
| RUNNER_PORT | 3001 | HTTP-port |
| RUNNER_API_TOKEN | Skal angives | Bearer-token uden mellemrum |
| RUNNER_TIMEOUT_MS | 1800000 | Tidsgrænse i millisekunder |
| RUNNER_DATA_DIR | factory/runner/runtime/runs | Absolut sti eller sti relativ til repositoryets rod |
| RUNNER_EXECUTION_MODE | disabled | Vælg mock for at aktivere simuleringen |

Start en isoleret manuel test fra `factory/runner`. Det syntetiske token her er kun til denne loopback-test. Den midlertidige mappe holder testkørslerne adskilt fra det normale driftslager.

```sh
RUNNER_HOST=127.0.0.1 RUNNER_PORT=3001 RUNNER_EXECUTION_MODE=mock \
RUNNER_TIMEOUT_MS=1800000 RUNNER_API_TOKEN=synthetic-local-test-only \
RUNNER_DATA_DIR="$(mktemp -d)" npm start
```

## Manuel HTTP-test

Kør i en anden terminal:

```sh
base=http://127.0.0.1:3001
auth='Authorization: Bearer synthetic-local-test-only'
payload='{"requestId":"manual-1","issueNumber":42,"issueTitle":"Synthetic task","issueUrl":"https://github.com/EliasBWGarcia/fretboard-trainer/issues/42","specificationRevision":1,"specificationCommentId":101,"specification":"Render a sample.","branchName":"issue-42","status":"Building"}'

curl -si "$base/health"
curl -si --json "$payload" "$base/runs"              # 401
accepted=$(curl -fsS -H "$auth" --json "$payload" "$base/runs")
printf '%s\n' "$accepted"                            # running
run_id=$(node -p 'JSON.parse(process.argv[1]).runId' "$accepted")
curl -si -H "$auth" "$base/runs/$run_id"             # running ved omgående opslag
curl -si -H "$auth" --json "$payload" "$base/runs"  # 200, samme runId
sleep 6
curl -si -H "$auth" "$base/runs/$run_id"             # finished, result.type = done
```

Ved første POST svarer serveren med 202 og Location-headeren `/runs/<runId>`. Ved præcis genafspilning returnerer POST 200 med det eksisterende ID og den aktuelle status. En ændring af input med samme `requestId` giver 409. Et nyt forsøg kræver nyt `requestId`. Genbrug samme datamappe for at afprøve genstart.

## API og drift

- `GET /health` er offentligt og returnerer `status` og `executionEnabled`. Sidstnævnte viser, om mock-tilstand er valgt. Et optaget slot kan stadig give 409.
- `POST /runs` og `GET /runs/:runId` kræver Bearer-token. POST validerer JSON op til 128 KiB. URL'en skal være projektets præcise issue-URL, og branchen skal være `issue-N`. Overdragelsens valgfrie `status` skal være `Building`, hvis den sendes. Andre felter afvises. Specifikation og titel behandles som tekst.
- En kørsel får et UUID samt `startedAt`, `finishedAt`, `input`, `status` og `result`. Ved start er status `running`, og sluttid og resultat er null. Ved afslutning er status `finished`, og resultatet indeholder `type` (done, question eller stuck) og `summary`. Tiderne er UTC. GET returnerer posten som gemt. Mock-eksekveringen venter ca. fem sekunder og returnerer `Mock execution completed. No code was changed.`
- Fejl returneres som `{"error":"…"}`. Ugyldigt input giver 400, manglende eller forkert token 401, ukendt run-ID 404 og for stor JSON 413. En optaget runner eller et genbrugt request-ID med ændret input giver 409. Deaktiveret eksekvering eller utilgængeligt lager giver 503. Eksisterende kørsler kan stadig læses og genafspilles i disabled-tilstand.
- Kun én runnerproces må bruge samme datamappe, også under opstart og genopretning. Stop den gamle proces, før en ny startes. Genopretningen læser og opdaterer kørsler, før serveren binder porten. Reservationen gælder inden for processen. Små synkrone filskrivninger gør reservation, første lagring og registrering af request-ID sammenhængende. Hver opdatering skriver en midlertidig fil og omdøber den atomisk i samme mappe. Et fejlet første skriveforsøg frigiver pladsen. Fejler den afsluttende skrivning, blokeres nye kørsler indtil lageret er rettet og processen genstartet.
- Ved opstart indlæses posterne og request-ID'erne igen. En efterladt `running`-post afsluttes som `stuck` med afbrydelsen som årsag. Timeout signalerer annullering til mock-eksekveringen. Fejl og timeout giver et læsbart slutresultat uden intern stacktrace eller automatisk genforsøg.
- Brug en lokal datamappe, som kun runnerens bruger har skriveadgang til. Poster gemmer titel og specifikation i klartekst. Hold credentials ude af disse felter. Authorization-header og miljøkonfiguration indgår ikke i posterne. Det normale runtime-lager er Git-ignoreret. Standardbindingen begrænser HTTP til loopback. Med runneren bundet til `127.0.0.1` gav et Node.js-kald fra `n8n-local-n8n-1` til `http://host.docker.internal:3001/health` HTTP 200. Kald til runneren fra en HTTP Request-node i et n8n-workflow udestår.

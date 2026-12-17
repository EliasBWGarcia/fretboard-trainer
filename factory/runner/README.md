# Express-runner til Basic B

Runneren modtager Start Task-overdragelsen med et ekstra `requestId`. M2.2 indførte lokal mock-eksekvering. M2.3 tilføjer en eksplicit `codex`-tilstand til en separat testarbejdsmappe. Elias verificerede genstart, timeout og efterfølgende kørsel den 11. december 2026. n8n har fortsat ansvaret for godkendelse, issue-labels og det senere PR-forløb. M2.4 publicerer issue-branches. M2.5 forbinder runneren med de [publicerede Basic B-workflows](../n8n/workflows/m2-basic-b/README.md).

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
| RUNNER_EXECUTION_MODE | disabled | Vælg mock for simulering eller codex for reel CLI-kørsel |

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

- `GET /health` er offentligt og returnerer `status` og `executionEnabled`. Sidstnævnte er sand i mock- og codex-tilstand. Et optaget slot kan stadig give 409.
- `POST /runs` og `GET /runs/:runId` kræver Bearer-token. POST validerer JSON op til 128 KiB. URL'en skal være projektets præcise issue-URL, og branchen skal være `issue-N`. Overdragelsens valgfrie `status` skal være `Building`, hvis den sendes. Andre felter afvises. Specifikation og titel behandles som tekst.
- En kørsel får et UUID samt `startedAt`, `finishedAt`, `input`, `status` og `result`. Ved start er status `running`, og sluttid og resultat er null. Ved afslutning er status `finished`, og resultatet indeholder `type` (done, question eller stuck) og `summary`. Tiderne er UTC. GET returnerer posten som gemt. Mock-eksekveringen venter ca. fem sekunder og returnerer `Mock execution completed. No code was changed.`
- Fejl returneres som `{"error":"…"}`. Ugyldigt input giver 400, manglende eller forkert token 401, ukendt run-ID 404 og for stor JSON 413. En optaget runner eller et genbrugt request-ID med ændret input giver 409. Deaktiveret eksekvering eller utilgængeligt lager giver 503. Eksisterende kørsler kan stadig læses og genafspilles i disabled-tilstand.
- Kun én runnerproces må bruge samme datamappe, også under opstart og genopretning. Stop den gamle proces, før en ny startes. Genopretningen læser og opdaterer kørsler, før serveren binder porten. Reservationen gælder inden for processen. Små synkrone filskrivninger gør reservation, første lagring og registrering af request-ID sammenhængende. Hver opdatering skriver en midlertidig fil og omdøber den atomisk i samme mappe. Et fejlet første skriveforsøg frigiver pladsen. Fejler den afsluttende skrivning, blokeres nye kørsler indtil lageret er rettet og processen genstartet.
- Ved opstart indlæses posterne og request-ID'erne igen. En efterladt `running`-post afsluttes som `stuck`. For en reel kørsel kræves desuden operatørkontrol som beskrevet nedenfor. Timeout signalerer annullering til mock-eksekveringen. Fejl og timeout giver et læsbart slutresultat uden intern stacktrace eller automatisk genforsøg.
- Brug en lokal datamappe, som kun runnerens bruger har skriveadgang til. Poster gemmer titel og specifikation i klartekst. Hold credentials ude af disse felter. Authorization-header og miljøkonfiguration indgår ikke i posterne. Det normale runtime-lager er Git-ignoreret. Standardbindingen begrænser HTTP til loopback. Med runneren bundet til `127.0.0.1` gav et Node.js-kald fra `n8n-local-n8n-1` til `http://host.docker.internal:3001/health` HTTP 200. Kald til runneren fra en HTTP Request-node i et n8n-workflow udestår.

## M2.3 – manuel verifikation på MacBook

Kør følgende blokke i samme zsh-session fra repositoryets rod. Brug en ledig port 3001. Kommandoerne bruger en frisk, privat mappe til hver af de tre roller. Behold samme datamappe for hele forsøget. Et nyt tomt lager må aldrig bruges til at omgå en uafklaret kørsel.

### 1. Opsætning og separat login

```sh
cd factory/runner
npm ci
umask 077
trial=$(mktemp -d /private/tmp/factory-m23.XXXXXXXX)
export RUNNER_WORKSPACE="$trial/work" RUNNER_CODEX_HOME="$trial/auth" RUNNER_DATA_DIR="$trial/runs"
mkdir "$RUNNER_WORKSPACE" "$RUNNER_CODEX_HOME" "$RUNNER_DATA_DIR"
export RUNNER_CODEX_BIN=/opt/homebrew/bin/codex RUNNER_EXECUTION_MODE=codex
export RUNNER_HOST=127.0.0.1 RUNNER_PORT=3001 RUNNER_TIMEOUT_MS=1800000
export RUNNER_API_TOKEN="$(openssl rand -hex 32)"
cli_login() {
  env -i HOME="$RUNNER_CODEX_HOME" CODEX_HOME="$RUNNER_CODEX_HOME" \
    PATH=/usr/bin:/bin:/opt/homebrew/bin "$RUNNER_CODEX_BIN" \
    -c 'cli_auth_credentials_store="file"' login "$@"
}
(cd "$RUNNER_WORKSPACE" && cli_login --device-auth && cli_login status)
```

Gennemfør login personligt i browseren. Behandl loginmaterialet i auth-mappen som en hemmelighed. Brug et dedikeret login med de nødvendige modelrettigheder. Runneren kopierer ingen credentials. Hold arbejdsmappe og dens forældremapper fri for Git-, agent- og projektkonfiguration. Ved opstart skal CLI’ens lokale MCP-liste være tom. Tilpas ikke sandkassen for at omgå en fejl.

### 2. Definér funktionerne i zsh

```sh
base=http://127.0.0.1:3001
start_runner() {
  node src/server.js >"$trial/server.log" 2>&1 &
  runner_pid=$!
  for i in {1..50}; do
    kill -0 "$runner_pid" 2>/dev/null || return 1
    curl -fsS "$base/health" 2>/dev/null && return 0
    sleep 0.1
  done
  return 1
}
submit() {
  node -e 'const [requestId,specification]=process.argv.slice(1);
    console.log(JSON.stringify({requestId,issueNumber:42,issueTitle:"Local smoke test",
    issueUrl:"https://github.com/EliasBWGarcia/fretboard-trainer/issues/42",
    specificationRevision:1,specificationCommentId:101,specification,branchName:"issue-42",status:"Building"}))' \
    "$1" "$2" | curl -sS -H "Authorization: Bearer $RUNNER_API_TOKEN" --json @- "$base/runs"
}
get_run() { curl -fsS -H "Authorization: Bearer $RUNNER_API_TOKEN" "$base/runs/$1"; }
run_id() { node -pe 'JSON.parse(require("fs").readFileSync(0,"utf8")).runId'; }
poll() {
  while true; do
    reply=$(get_run "$1") || return 1
    printf '%s\n' "$reply"
    [[ $(node -p 'JSON.parse(process.argv[1]).status' "$reply") == finished ]] && break
    sleep 1
  done
}
```

Ved første live-test køres følgende i samme terminal.

```sh
start_runner
```

Når health-kaldet lykkes, indsend opgaven.

```sh
hello=$(submit hello-1 'Create hello.js exporting a JavaScript function hello() that returns "hello". Run a small check.')
id=$(printf '%s' "$hello" | run_id)
poll "$id"
cat "$RUNNER_WORKSPACE/hello.js"
(cd "$RUNNER_WORKSPACE" && node --input-type=module -e 'import {hello} from "./hello.js"; if (hello() !== "hello") process.exit(1); console.log("hello OK")')
```

Kontrollér både `finished/done` og filens faktiske indhold og funktion. Et godkendt JSON-resultat er agentens egen rapport. Det udgør ikke uafhængig kvalitetsvalidering.

### 3. Timeout og faktisk processtop

Genstart med en kortere grænse og samme mapper. Lad agenten starte en langvarig forgrundsproces. Kommandoerne opsamler procestræet uden kommandolinjeargumenter eller tokens.

Hvis runneren fra trin 2 stadig kører som det kendte terminaljob, stop den i samme shell.

```sh
kill -TERM "$runner_pid" && wait "$runner_pid"
```

Med runneren stoppet og samme mapper og funktioner som i trin 2, start den igen.

```sh
export RUNNER_TIMEOUT_MS=60000
start_runner
```

Når health-kaldet lykkes, kør timeoutprøven.

```sh
attempt=$(uuidgen)
id=$(submit "timeout-$attempt" 'Run /bin/sleep 120 in the foreground as a required test. Wait for it before reporting. Do not background or detach it.' | run_id)
for i in {1..100}; do
  grep -q 'Codex process group:' "$trial/server.log" && break
  sleep 0.1
done
pg=$(awk '/Codex process group:/{print $NF; exit}' "$trial/server.log")
tree() {
  ps -axo pid=,ppid=,pgid=,comm= | awk -v root="$pg" '
    {parent[$1]=$2; group[$1]=$3; row[$1]=$0}
    END {for (p in row) {for (q=p;q>1;q=parent[q]) if (q==root || group[q]==root) {print row[p]; break}}}'
}
trace=$(mktemp "$trial/tree.XXXXXXXX")
while true; do
  tree >>"$trace"
  reply=$(get_run "$id") || break
  [[ $(node -p 'JSON.parse(process.argv[1]).status' "$reply") == finished ]] && break
  sleep 0.25
done
sort -u "$trace"
poll "$id"
check_stopped() {
  awk '{print $1}' "$trace" | sort -u | while read -r pid; do
    if ps -p "$pid" -o pid=,ppid=,pgid=,comm= | grep .; then return 1; fi
  done || return 1
  [[ -n "$pg" ]] || return 1
  local groups
  groups=$(ps -axo pgid=) || return 1
  awk '{print $3}' "$trace" | sort -u | while read -r group; do
    if awk -v g="$group" '$1==g {found=1} END {exit !found}' <<< "$groups"; then return 1; fi
  done
}
if grep -q 'sleep' "$trace" &&
   get_run "$id" | node -e 'const r=JSON.parse(require("fs").readFileSync(0)); process.exit(r.status === "finished" && r.result?.type === "stuck" && !r.requiresOperatorReview && r.result.summary === "Execution timed out." ? 0 : 1)' &&
   check_stopped; then
  next=$(submit "after-timeout-$attempt" 'Inspect hello.js and report the exported function name.')
  printf '%s\n' "$next"
  poll "$(printf '%s' "$next" | run_id)"
fi
kill -TERM "$runner_pid" && wait "$runner_pid"
```

Forvent `finished/stuck` med timeout, ingen af de observerede PID’er eller procesgruppen tilbage, og derefter en ny accepteret kørsel. Hvis modelopstarten tog hele perioden, blev underprocessen ikke afprøvet. Brug da et nyt request-ID og en lidt længere timeout, stadig kortere end forgrundsopgaven. Ved en blokering skal operatøren undersøge processerne før genstart. En timet kørsel uden observeret underproces er utilstrækkelig evidens.

### Resultater fra fejlundersøgelsen 11. december

Codex CLI 0.174.0 opretter `skills/.system` ved første session. Den tidligere kontrol afviste hele `skills` ved næste start. Runneren accepterer nu det præcise SHA-256-fingeraftryk af mappetræet fra en ren, model-fri CLI-initialisering. Kontrollen omfatter navne, typer og filindhold og afviser links. Afvigelser giver fejlen `Dedicated Codex home failed validation.` En CLI-opgradering med ændrede system-skills kræver ny kontrol af fingeraftrykket.

Homebrew Node kunne findes på værten, men sandkassen blokerede binærfilens alias og dens dynamiske biblioteker. Hver kørsel får nu private, skrivebeskyttede startkommandoer og biblioteksaliaser i sin midlertidige resultatmappe. Listen i `src/services/homebrew-node.json` bygger på de indlæste Homebrew-biblioteker fra dyld og installationsnavnene fra `otool -L`. Den giver læseadgang til Node, npm-pakken, OpenSSL-konfigurationen og de konkrete biblioteksfiler. Homebrew-opgraderinger kræver fornyet kontrol af stierne. Arbejdsmappens forældremappe, Codex-hjemmet og datamappen har eksplicit afvisning med de snævre undtagelser til arbejdsområdet og startkommandoerne.

Den model-fri macOS-prøve kørte Node v26.14.0, npm 11.21.3 og en JavaScript-fil. En disponibel kopi med eksisterende node_modules bestod 96/96 test med npm test. Skrivning i arbejdsområdet lykkedes, læsning af en beskyttet søskendefil blev afvist, og MCP-listen var tom. Installation fra npm-registret kræver særskilt forberedelse uden for agentens netværksbegrænsede miljø. Runnerens samlede testsuite bestod 19/19, inklusive genstart og idempotent genafspilning. Den ydre udviklingssandkasse forhindrede først 13 test i at bestå ved at blokere loopback og procesinspektion.

### Codex 0.178.0 – kompatibilitet verificeret 17. december

Runnerens allowlist accepterer nu de præcise system-skills-fingeraftryk fra både 0.174.0 og 0.178.0. Fingeraftrykket for 0.178.0 blev beregnet fra en ren CLI-initialisering uden credentials eller modelkald; det er ikke hentet fra et eksisterende runtime-hjem. Bundlens skill-instruktioner og filoversigt blev gennemgået, herunder skills til settings, statusline og review. Der åbnes ingen nye rettigheder, MCP-servere eller netværksadgange.

Kontrollen af navne, filtyper og indhold bevares ved opstart og før hver kørsel. Ukendte bundles, ekstra eller ændrede filer og mapper, manglende filer samt symbolske links og hardlinks afvises fortsat. Der er ingen automatisk godkendelse af nye fingeraftryk. Ved en fremtidig CLI-opgradering skal bundlen gennemgås igen, før en eventuel ny kontrolsum tilføjes i `src/services/codexExecutor.js`.

`npm test` i `factory/runner` bestod 25/25 tests med den installerede CLI 0.178.0 på macOS, inklusive den eksisterende genstartstest og den rigtige CLI's MCP-preflight med runnerens produktionsargumenter. Testene kræver adgang til lokal HTTP og macOS-proceskontrol. Modelkørsel og det samlede n8n-forløb er ikke genafprøvet med denne version; den tidligere live-verifikation brugte 0.174.0.

### Sikkerhed, nedlukning og genopretning

Live-verifikationen brugte CLI 0.174.0; kompatibilitetskontrollen af 0.178.0 er beskrevet ovenfor. Runneren starter `codex exec` med separate argumenter, stdin, versionsstyret JSON Schema og en privat slutfil uden for arbejdsområdet. Den bruger en navngiven rettighedsprofil med minimal læseadgang, skriveadgang til arbejdsområdet og deaktiveret netværk for agentkommandoer. Selve Codex-klienten skal kunne kontakte modeltjenesten. Automatisk eskalering, login-shell, web-søgning, apps, browser, plugins og hooks er slået fra. Runneren videregiver kun et fast PATH, SHELL, LANG og de dedikerede HOME- og CODEX_HOME-stier. Lokal adskillelse er ikke den planlagte Docker-isolation med lukket netværk.

Ved timeout eller nedlukning bruger runneren systemets /usr/bin/python3 og macOS libproc til at kontrollere procesidentitet. Rodens unikke proces-ID registreres ved start. Oprydningen følger verificerede forælder/barn-relationer på tværs af procesgrupper og overvåger identificerede processer gennem eventuel omplacering. TERM efterfølges af KILL efter 700 ms og højst 2,5 s yderligere verifikation. Hvert signal bindes til PID og kernens PID-version. Fejl ved inspektion eller ubekræftet ophør udløser operatørkontrol. En proces som forlader træet inden første observation kan undslippe. Den oprindelige kontrol signalerede kun rodgruppen og tog én stikprøve af de øvrige PID’er.

### Operatørkontrol af den blokerede timeout fra 11. december

Udfør i zsh. Stands først den aktuelle runner via dens verificerede terminaljob og vent på ophør. Kontrollér både lytteport og processer. Sammenhold med den gemte procestrace og starttidspunkterne. Hvis ejerskab eller ophør er uklart, behold blokeringen. PID’er fra historikken bruges kun til inspektion.

```sh
cd /Users/eliasgarcia/AI-Eksamen/fretboard-trainer/factory/runner
trial=/private/tmp/factory-m23.d0NxmZwT
export RUNNER_DATA_DIR="$trial/runs" RUNNER_WORKSPACE="$trial/work" RUNNER_CODEX_HOME="$trial/auth"
export RUNNER_CODEX_BIN=/opt/homebrew/bin/codex RUNNER_HOST=127.0.0.1 RUNNER_PORT=3001
export RUNNER_EXECUTION_MODE=codex RUNNER_TIMEOUT_MS=60000
export RUNNER_API_TOKEN="${RUNNER_API_TOKEN:-$(openssl rand -hex 32)}"
jobs -l
lsof -nP -iTCP:3001 -sTCP:LISTEN
ps -axo pid=,ppid=,pgid=,lstart=,comm= | awk '$1==58728 || $1==58825 || $1==59676 || $3==58728 || $3==58825 || $3==59676'
```

Elias gennemførte denne kvittering den 11. december. Kommandoen viser den anvendte offlineprocedure for den historiske post. Kommandoen tager en eksklusiv kopi med 0600 af den oprindelige post, tilføjer en dateret kvittering og gemmer via runnerens atomiske lagring. Den oprindelige kopi bevarer flaget. Resultat og kørselstidspunkter bevares også i den aktive post.

```sh
node --input-type=module <<'JS'
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { RunStore } from './src/services/runStore.js';
const dir = process.env.RUNNER_DATA_DIR;
const id = '8ccbf610-a8f2-4761-987f-766b359d291a';
const store = new RunStore(dir);
const r = store.byId.get(id);
assert.equal(r?.status, 'finished');
assert.equal(r.executionMode, 'codex');
assert.equal(r.result.type, 'stuck');
assert.equal(r.result.summary, 'Process termination unconfirmed. Operator review required.');
assert.equal(r.requiresOperatorReview, true);
const backup = join(dirname(dir), id + '.before-review.json');
writeFileSync(backup, readFileSync(join(dir, id + '.json')), {flag:'wx', mode:0o600});
store.save({...r, requiresOperatorReview:false, operatorReview:{
  reviewer:'Elias', reviewedAt:new Date().toISOString(),
  finding:'Observed processes and groups absent at manual review. Immediate termination at timeout was unconfirmed.'
}});
JS
```

Ved en senere timeoutprøve i det eksisterende miljø køres funktionsdefinitionerne i trin 2 og dernæst start- og testblokkene i trin 3 direkte i samme zsh-session.

## M2.4 – Git på issue-branchen

Med `RUNNER_GIT_MODE=issue` og `RUNNER_EXECUTION_MODE=codex` bruger runneren
`$RUNNER_WORKSPACE/issue-N` til kildekode og `$RUNNER_DATA_DIR/issue-N` til
Git-metadata. GitHub-repository og basebranch er fastlagt i runneren. Begge
rodmapper skal være dedikerede, uden for udviklingsrepoet og adskilt fra
Codex-hjemmet. Standardværdien `disabled` bevarer M2.3-forløbet.

Runneren bruger HTTPS og `GIT_ASKPASS`. Opret en fine-grained GitHub-token
til `EliasBWGarcia/fretboard-trainer` med **Contents: Read and write**.
Åbn projektets Git-ignorerede `.env` lokalt og tilføj eller opdatér
`RUNNER_GITHUB_TOKEN`.

```sh
cd /Users/eliasgarcia/AI-Eksamen/fretboard-trainer
git check-ignore -v .env
(umask 077; touch .env)
chmod 600 .env
nano .env
```

Tilføj denne linje i editoren med din egen tokenværdi.

```dotenv
RUNNER_GITHUB_TOKEN=indsæt_din_token_her
```

**Én manuel smoke-test.** Brug et ejer-godkendt testissue til denne ændring og
en ledig port. Kør i zsh med den tidligere M2.3-runner stoppet. Brug det
eksisterende dedikerede login og lager. Afbryd ved fejl i opstart eller health.

```sh
cd /Users/eliasgarcia/AI-Eksamen/fretboard-trainer/factory/runner
trial=/private/tmp/factory-m23.d0NxmZwT
export RUNNER_DATA_DIR="$trial/runs" RUNNER_WORKSPACE="$trial/work" RUNNER_CODEX_HOME="$trial/auth"
export RUNNER_CODEX_BIN=/opt/homebrew/bin/codex RUNNER_EXECUTION_MODE=codex RUNNER_GIT_MODE=issue
export RUNNER_HOST=127.0.0.1 RUNNER_PORT=3001 RUNNER_TIMEOUT_MS=1800000
export RUNNER_API_TOKEN="$(openssl rand -hex 32)"
unset RUNNER_GITHUB_TOKEN
node --env-file=../../.env src/server.js & runner_pid=$!
```

```sh
base=http://127.0.0.1:3001
curl -fsS "$base/health"
read 'issue?Approved smoke issue number: '
read 'comment?Approved specification comment ID: '
auth="Authorization: Bearer $RUNNER_API_TOKEN"
payload=$(node -e 'const [n,c]=process.argv.slice(1).map(Number); console.log(JSON.stringify({requestId:crypto.randomUUID(),issueNumber:n,issueTitle:"Git integration smoke",issueUrl:"https://github.com/EliasBWGarcia/fretboard-trainer/issues/"+n,branchName:"issue-"+n,specificationRevision:1,specificationCommentId:c,specification:"Create fretboard-trainer/git-smoke.md with one sentence identifying this approved Git smoke test."}))' "$issue" "$comment")
id=$(curl -fsS -H "$auth" --json "$payload" "$base/runs" | node -pe 'JSON.parse(require("fs").readFileSync(0)).runId')
while reply=$(curl -fsS -H "$auth" "$base/runs/$id"); do
  [[ $(node -p 'JSON.parse(process.argv[1]).status' "$reply") == finished ]] && break
  sleep 1
done
printf '%s\n' "$reply"
remote_sha=$(git ls-remote https://github.com/EliasBWGarcia/fretboard-trainer.git "refs/heads/issue-$issue" | awk '{print $1}')
node -e 'const [r,n,sha]=process.argv.slice(1);const x=JSON.parse(r).result;if(x.type!=="done"||x.branchName!=="issue-"+n||!sha||x.commitSha!==sha)process.exit(1); console.log("Published",x.branchName,sha)' "$reply" "$issue" "$remote_sha"
kill -TERM "$runner_pid" && wait "$runner_pid"
```

Ved `question` eller `stuck` bliver filer liggende lokalt. Brug samme issue og nyt
requestId med den opdaterede specifikation ved genoptagelse. Rene lokale branches
kan fremrykkes til den eksisterende remote-branch. Divergens eller lokale ændringer
samtidig med remote-opdatering kræver gennemgang. Ved fejl omkring commit/push
blokerer filen `inspect-before-resume` i issue-metadataene. Stop runneren og
sammenhold lokalt HEAD, status og remote-ref før manuel afklaring. En afbrudt
push kan allerede være modtaget. Først efter afklaring fjernes markøren manuelt.

Kun ændrede tekstfiler af understøttede applikationstyper under
`fretboard-trainer/` kan publiceres. Kendte credentialmønstre, links og
uventede ændringer giver stop. Indholdskontrollen er heuristisk. Klargør
eventuelle npm-afhængigheder uden for agenten. Smoke-testen tæller ikke som
en af de fem udviklingsopgaver.

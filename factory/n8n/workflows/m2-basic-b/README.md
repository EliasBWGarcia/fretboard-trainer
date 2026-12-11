# M2.5 · Basic B integration

M2.4 baseline: `4e1765bee41a1408d5376747221b8380c540ebcd`. The three exports in this directory capture the two published Basic B workflows and the manual health utility. Basic A exports remain under `m1-basic-a/`.

| Workflow | ID | Publication at handoff |
|---|---|---|
| Factory - Github App Authentication | W3lldCL2O3fuNCra | Published |
| Factory - Refinement | sT0nLaBcfvJ5qKSR | Published |
| Factory - Start Task | mxtuMw2A7rG70ETN | Unpublished |
| Factory - PR Tracking | EAR269jvDy26UCqZ | Unpublished |
| Factory - Start Task (Basic B) | tB7D1qWKvd4JFYDp | Published |
| Factory - PR Tracking (Basic B) | OM8Oxk8qJsgbaqrB | Published |
| Factory - Runner Health | cTsZHwKAKBNrkN1g | Manual, unpublished |

## Start the runner

Use the verified M2.4 environment on the Mac. Stop the previous runner through its own terminal job and confirm port 3001 is free. The local root `.env` already supplies `RUNNER_GITHUB_TOKEN`. Use a stable, private `RUNNER_API_TOKEN` in the same file for n8n. If it is missing, generate a value with `openssl rand -hex 32 | pbcopy` and paste it into the file in your editor. Keep the two tokens distinct.

```zsh
cd /Users/eliasgarcia/AI-Eksamen/fretboard-trainer/factory/runner
trial=/private/tmp/factory-m23.d0NxmZwT
export RUNNER_DATA_DIR="$trial/runs" RUNNER_WORKSPACE="$trial/work" RUNNER_CODEX_HOME="$trial/auth"
export RUNNER_CODEX_BIN=/opt/homebrew/bin/codex RUNNER_EXECUTION_MODE=codex RUNNER_GIT_MODE=issue
export RUNNER_HOST=127.0.0.1 RUNNER_PORT=3001 RUNNER_TIMEOUT_MS=1800000
unset RUNNER_API_TOKEN RUNNER_GITHUB_TOKEN
node --env-file=../../.env -e 'const t=process.env.RUNNER_API_TOKEN;if(!t||/\s/.test(t))process.exit(1);process.stdout.write("Bearer "+t)' | pbcopy
node --env-file=../../.env src/server.js
```

## Configure n8n and the GitHub App

1. In the n8n project open **Credentials → Create credential → Header Auth**. Name the credential **Factory Runner Bearer**. Set the header **Name** to `Authorization` and paste the clipboard into **Value**. Save. Clear the clipboard with `pbcopy < /dev/null`.
2. Open **Factory - Start Task (Basic B)**. In **Submit Approved Run**, **Read Run**, and **Read Question Run**, select **Generic Credential Type → Header Auth → Factory Runner Bearer** and save the draft. The header goes only to the fixed runner URL. GitHub nodes continue to use the installation token from the existing authentication subworkflow.
3. On GitHub open **Settings → Developer settings → GitHub Apps → Edit** beside the factory app. Under **Permissions & events → Repository permissions**, check **Pull requests**. If needed, choose **Read and write** and save. As installation owner, approve the updated permissions from the GitHub notification or installation settings. Keep the existing issue and contents permissions. Elias approved the installation update after #7. Automatic PR creation succeeded for #8 and #9. [GitHub instructions](https://docs.github.com/en/apps/maintaining-github-apps/modifying-a-github-app-registration)
4. On restore, keep the Basic A Start Task and PR Tracking workflows unpublished. Bind the runner credential and authentication subworkflow before enabling the Basic B schedules. The manual Runner Health workflow calls only GET /health.

## Verified operation

The published Basic B workflows disable successful, failed and manual execution storage. Start Task waits ten seconds between runner polls. The Mac runner must be reachable from Docker. Human approval and human merge are required. The five merged application tasks and the separate question and failure checks are recorded in the [evaluation](../../../../docs/evaluation.md#m25--basic-b).

## Failure and recovery

Runner polling waits ten seconds. Start Task has a 40-minute timeout. A transport error, 401, 409 or 503 stops the workflow. The Building label holds further starts. Inspect the runner record and issue/PR before intervening. The request ID uses the GitHub approval event and, for resumed work, the answer comment. Replay an ambiguous POST only with the identical Prepare Coding Task payload and requestId. If accepted previously, the runner returns the existing runId. Retry a failed GET with that runId. Inspect partial GitHub writes before any manual retry, especially a comment or PR created before a label update failed. Leave the runner's operator-review procedure in effect for unconfirmed termination.

The GitHub label update and runner reservation are separate operations. The state rechecks reduce races and the runner enforces one active execution. GitHub does not provide an atomic transaction across comments, PRs and labels. Ambiguous writes need manual inspection. Paginated candidate/history lists stop processing when evidence is incomplete.

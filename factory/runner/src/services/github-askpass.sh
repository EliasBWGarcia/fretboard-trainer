#!/bin/sh
case "$1" in
  "Username for 'https://github.com/EliasBWGarcia/fretboard-trainer.git':"*)
    printf '%s\n' 'x-access-token' ;;
  "Password for 'https://x-access-token@github.com/EliasBWGarcia/fretboard-trainer.git':"*)
    [ -n "$RUNNER_GITHUB_TOKEN" ] || exit 1
    printf '%s\n' "$RUNNER_GITHUB_TOKEN" ;;
  *) exit 1 ;;
esac

#!/usr/bin/env bash
#
# The repository gate, run as `pnpm verify`. CI runs the same script, so a green
# local run and a green CI run check the same things.
#
#   pnpm verify           every gate
#   pnpm verify static    everything except the browser suites
#   pnpm verify browser   only the browser suites (Playwright Chromium needed)
#
# CI splits the two parts into separate jobs so a browser-download outage cannot
# block the lint and type signal.
#
# Every gate runs even when an earlier one fails, and the run ends with the list
# of the failed ones, so a single run reports all of them. Turbo still skips a
# task whose dependency failed: its errors would only repeat the first ones.
#
# The last gate proves that the checks changed no file. A local checkout usually
# holds uncommitted work, so the working tree is compared before and after the
# checks rather than against HEAD, and a failure prints only the paths that
# changed during the run.

set -uo pipefail

mode="${1:-all}"

case "$mode" in
  all | static | browser) ;;
  *)
    echo "usage: bin/repository.verify.sh [all|static|browser]" >&2
    exit 2
    ;;
esac

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$repo_root"

failed=()

gate() {
  echo "verify: $*"

  if ! "$@"; then
    failed+=("$*")
  fi
}

# One line per path that differs from HEAD or is untracked: the hash of its
# content, `-` for a deleted file, then its `git status` entry. The content hash
# is what catches a rewrite of a file that was already modified or untracked.
tree_state() {
  git status --porcelain=v1 -z --untracked-files=all --no-renames | while IFS= read -r -d '' entry; do
    path="${entry:3}"

    if [ -f "$path" ]; then
      printf '%s %s\n' "$(git hash-object -- "$path")" "$entry"
    else
      printf '%s %s\n' '-' "$entry"
    fi
  done
}

before="$(tree_state)" || exit 1

if [ "$mode" != browser ]; then
  # `prepare` runs the subagent generator on every install, and the generator
  # rejects a malformed definition. Running it here fails a broken file under
  # .agents/agents before it reaches an install. It writes only to the
  # gitignored .claude/ and .codex/.
  gate node bin/agents.generate-subagents.mjs
  gate pnpm exec turbo run lint typecheck test build --continue=dependencies-successful
  gate pnpm deps:check
  # docs:generate also parses the root turbo.json as strict JSON. A reported line
  # and column for that task can therefore point into turbo.json, not docs code.
  gate pnpm docs:check
fi

if [ "$mode" != static ]; then
  # `turbo run test` does not imply `test:browser`; they are separate tasks.
  gate pnpm exec turbo run test:browser --continue=dependencies-successful
fi

after="$(tree_state)" || exit 1

if [ "$after" != "$before" ]; then
  echo "verify: these paths changed during the checks (< before, > after):" >&2
  diff <(printf '%s\n' "$before") <(printf '%s\n' "$after") >&2
  failed+=('the working tree changed during the checks')
fi

if [ "${#failed[@]}" -gt 0 ]; then
  echo 'verify: failed:' >&2
  printf '  %s\n' "${failed[@]}" >&2
  exit 1
fi

echo 'verify: all gates passed'

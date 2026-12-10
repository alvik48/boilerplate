---
name: merge
description: Open a PR for the current branch, wait for GitHub checks, merge it, update the base branch locally, and delete the merged local branch.
disable-model-invocation: true
argument-hint: "[squash|merge|rebase]"
allowed-tools: Bash(git:*), Bash(gh pr:*), Bash(gh repo view:*)
metadata:
  owner: project
  source: local
---

The user invoked this command and is thereby asking for the merge.
Merge method: `$ARGUMENTS`, default `squash`.

1. Check that `git status --porcelain` is empty and the current branch is not
   the base branch (`gh repo view --json defaultBranchRef -q .defaultBranchRef.name`).
   Otherwise stop and report.
2. `git push -u origin HEAD`.
3. If the branch has no open PR (`gh pr view --json number,state`), create one
   with `gh pr create --fill`. If a PR exists, use it.
4. Wait ~15 s for GitHub to register checks, then run
   `gh pr checks --watch --fail-fast` in the background.
   - "no checks reported": there are no checks, continue.
   - Any check failed: stop, show the failed checks and the PR link,
     do not merge.
5. `gh pr merge --<method> --delete-branch`. If GitHub refuses (review
   required, conflict, branch protection), stop and report the reason.
   Never use `--admin`.
6. `git switch <base>` and `git pull --ff-only`. If the local branch still
   exists, delete it with `git branch -D <branch>`, but only after
   `gh pr view <number> --json state` returns `MERGED`.
7. Report in one line: PR number, merge method, current branch and HEAD.

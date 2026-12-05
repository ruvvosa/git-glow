---
trigger: always_on
description: Always push changes to an active feature branch and ensure an open GitHub Pull Request exists for CodeRabbit review.
---

# GitHub PR & CodeRabbit Workflow Rule

Whenever you make code, UI, SVG, or configuration changes in this repository (`ruvvosa/git-glow`):

1. **Verify before committing**: Run `npx tsc --noEmit`, `npm test`, and `npm run build` first.
2. **Never push directly to `main` or to an already-merged PR branch**:
   - Check open PRs for the current branch with `gh pr list --state open --head <current-branch>`.
   - If the previous PR for the current branch was already `MERGED` or `CLOSED` (or if you are on `main`), fetch `origin/main` and create a fresh feature branch (`git checkout -b <type>/<topic> origin/main` or rebase your new commits onto `origin/main`).
3. **Always ensure an OPEN Pull Request exists**:
   - Push the branch (`git push -u origin <branch>`) and open a PR against `main` via `gh pr create --base main --head <branch>` if one is not already `OPEN`, so GitHub Actions CI and CodeRabbit automatically review every change.
   - Always include the open PR URL in your response to the user.
4. **Inspect and address CodeRabbit review comments**:
   - When an open PR has CodeRabbit review comments (`gh api repos/ruvvosa/git-glow/pulls/<pr>/comments`), read them, verify each finding against the current code, fix valid issues, and note any addressed findings in your reply.

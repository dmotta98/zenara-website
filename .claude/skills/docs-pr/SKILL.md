---
name: docs-pr
description: Ship a small docs-only change to zenara-website (docs/, CLAUDE.md, openspec/) through its own worktree, branch, PR and CI. Use when the user asks to update/record something in docs and open a PR, or to land a quick docs fix without touching the current working tree.
---

# Docs-only PR

Use for changes limited to `docs/`, `openspec/`, `CLAUDE.md` or similar text. For code changes, do not use this skill.

1. **Worktree from fresh main** (`<slug>` = short kebab-case topic):
   ```bash
   git fetch origin --prune
   WT=.claude/worktrees/docs-<slug>   # or a dir under the session scratchpad
   git worktree add -b docs/<slug> "$WT" origin/main
   ```
   Fail if the branch already exists: pick another slug or ask the user.

2. **Edit** only inside `$WT`. Keep docs consistent with `git log` (CLAUDE.md rule). English, no secret values.

3. **Commit** (conventional commit, no Co-Authored-By or AI attribution):
   ```bash
   git -C "$WT" add <paths>
   git -C "$WT" commit -m "docs: <what changed>"
   git -C "$WT" push -u origin docs/<slug>
   ```

4. **PR**:
   ```bash
   gh pr create --repo dmotta98/zenara-website --base main --head docs/<slug> \
     --title "docs: <what changed>" --body "<1-3 lines: what and why>"
   ```

5. **Checks**:
   ```bash
   gh pr checks <pr> --watch --interval 15
   ```
   Required: only the `checks` job (CI). The `Workers Builds: zenara-website-desa` PR check is known to be always red and is NOT required: ignore it. If `checks` fails, read `gh run view <id> --log-failed`, fix in `$WT`, push, re-watch.

6. **Merge only if the user asked for it** in a user message:
   ```bash
   gh pr merge <pr> --merge --delete-branch
   ```
   Otherwise report the PR URL and stop here (skip step 7 cleanup of the branch; the worktree can still be removed).

7. **Cleanup** (after merge):
   ```bash
   git worktree remove "$WT"
   git branch -D docs/<slug> 2>/dev/null || true
   git fetch origin --prune
   ```

8. **desa sync only if the user asks**: `git push origin origin/main:desa` (fast-forward only; never force). Docs-only pushes still trigger a desa Workers Build.

Report: PR URL, `checks` result, merged yes/no, worktree removed yes/no.

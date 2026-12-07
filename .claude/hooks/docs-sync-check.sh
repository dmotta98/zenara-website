#!/usr/bin/env bash
# Stop hook: reminds about the CLAUDE.md rule "keep docs/ in sync, every
# session" when code/infra paths changed but nothing under docs/ or openspec/.
# Offline (local git refs only), fast, fail-open: always exits 0 and never
# blocks. Output is a JSON systemMessage, shown to the user only; it does not
# force Claude to continue (no decision/additionalContext).

{
  cd "${CLAUDE_PROJECT_DIR:-.}" 2>/dev/null || exit 0
  git rev-parse --is-inside-work-tree >/dev/null 2>&1 || exit 0

  files=$(
    {
      # Uncommitted (staged, unstaged, untracked) changes.
      git status --porcelain --untracked-files=all 2>/dev/null | cut -c4- | awk '{ print $NF }'
      # Commits on this branch that are not on origin/main (local ref only).
      if base=$(git merge-base HEAD origin/main 2>/dev/null); then
        git diff --name-only "$base" HEAD 2>/dev/null
      fi
    } | sort -u
  )
  [ -z "$files" ] && exit 0

  code=0
  docs=0
  while IFS= read -r f; do
    case "$f" in
      docs/* | openspec/*) docs=1 ;;
      app/* | lib/* | components/* | scripts/* | supabase/* | .github/* | wrangler.jsonc | package.json) code=1 ;;
    esac
  done <<<"$files"

  if [ "$code" = 1 ] && [ "$docs" = 0 ]; then
    printf '%s\n' '{"systemMessage":"docs-sync: code/infra changed on this branch but nothing under docs/ or openspec/. CLAUDE.md rule: keep docs/ in sync, every session."}'
  fi
} 2>/dev/null
exit 0

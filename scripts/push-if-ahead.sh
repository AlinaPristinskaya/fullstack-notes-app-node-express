#!/bin/zsh
set -euo pipefail

export PATH="/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin"

REPO="/Users/alinaprystynska/Desktop/repo/notes-app-week7"
BRANCH="main"

cd "$REPO"

if ! git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  echo "[$(date '+%Y-%m-%d %H:%M:%S %Z')] Not a git repo: $REPO"
  exit 1
fi

git fetch origin "$BRANCH" --quiet || {
  echo "[$(date '+%Y-%m-%d %H:%M:%S %Z')] Fetch failed"
  exit 1
}

AHEAD_COUNT=$(git rev-list --count "origin/$BRANCH..$BRANCH")

if [ "$AHEAD_COUNT" -gt 0 ]; then
  git push origin "$BRANCH"
  echo "[$(date '+%Y-%m-%d %H:%M:%S %Z')] Pushed $AHEAD_COUNT commit(s) to origin/$BRANCH"
else
  echo "[$(date '+%Y-%m-%d %H:%M:%S %Z')] No commits to push"
fi

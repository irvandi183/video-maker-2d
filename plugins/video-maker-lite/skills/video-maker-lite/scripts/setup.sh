#!/usr/bin/env bash
# Unpacks the Remotion project of this skill and installs it with npm (once per chat).
# Usage: bash setup.sh [target folder]   (default: ~/video)
set -euo pipefail
skill="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
target="${1:-$HOME/video}"
mkdir -p "$target"
if [ -f "$target/package.json" ]; then
  echo "Project already in $target, files kept."
else
  tar -xzf "$skill/assets/project.tar.gz" -C "$target"
fi
mkdir -p "$target/chat"
cp "$skill"/scripts/*.mjs "$target/chat/"
cd "$target"
npm install --no-audit --no-fund --loglevel=error
echo "Ready: $target"

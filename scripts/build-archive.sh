#!/usr/bin/env bash
# Build dist/textcn-<version>.tar.gz. The same sources always give the same bytes.
set -euo pipefail
cd "$(dirname "$0")/.."
version=$(node -p "require('./package.json').version")
mkdir -p dist
# The S flag leaves the targets of the plugin's links alone.
tar --sort=name --mtime='2026-12-29 00:00Z' --owner=0 --group=0 --numeric-owner \
  --transform "s,^,textcn-$version/,S" -cf - \
  --exclude=__pycache__ --exclude=.venv --exclude=.pytest_cache \
  LICENSE README.md package.json .gitignore bin src test scripts catalog docs examples skills hermes play |
  gzip -n > "dist/textcn-$version.tar.gz"
echo "dist/textcn-$version.tar.gz"

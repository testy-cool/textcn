#!/usr/bin/env bash
# Build dist/textcn-<version>.tar.gz. The same sources always give the same bytes.
set -euo pipefail
cd "$(dirname "$0")/.."
version=$(node -p "require('./package.json').version")
mkdir -p dist
tar --sort=name --mtime='2026-12-29 00:00Z' --owner=0 --group=0 --numeric-owner \
  --transform "s,^,textcn-$version/," -cf - \
  LICENSE README.md package.json .gitignore bin src test scripts catalog docs examples skills |
  gzip -n > "dist/textcn-$version.tar.gz"
echo "dist/textcn-$version.tar.gz"

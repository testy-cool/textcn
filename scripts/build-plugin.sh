#!/usr/bin/env bash
# Build dist/hermes/textcn, the Hermes plugin with everything it needs and no links out of its folder.
set -euo pipefail
cd "$(dirname "$0")/.."
rm -rf dist/hermes/textcn
mkdir -p dist/hermes/textcn
tar --exclude=__pycache__ --exclude=rendered -C hermes/textcn -chf - . | tar -C dist/hermes/textcn -xf -
echo "dist/hermes/textcn"

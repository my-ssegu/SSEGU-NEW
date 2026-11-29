#!/usr/bin/env bash
set -euo pipefail

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
node_bin="$repo_root/.tools/node-v22.23.2-linux-x64/bin"

if [[ ! -x "$node_bin/node" || ! -x "$node_bin/npm" ]]; then
  echo "Bundled Node.js 22.23.2 was not found at $node_bin" >&2
  echo "Restore .tools/node-v22.23.2-linux-x64 or use the system Node.js 22.23.2." >&2
  exit 1
fi

export PATH="$node_bin:$PATH"

if [[ $# -eq 0 ]]; then
  echo "Usage: scripts/local-tooling.sh <command> [arguments...]" >&2
  echo "Example: scripts/local-tooling.sh npm run build" >&2
  exit 2
fi

exec "$@"

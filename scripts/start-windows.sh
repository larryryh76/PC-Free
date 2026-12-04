#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

bash scripts/check-host.sh

if [[ ! -f .env ]]; then
  cp .env.example .env
  chmod 600 .env
  echo "Created .env from .env.example. Edit it to set a strong Windows password before continuing."
  exit 1
fi

if grep -q '^WINDOWS_PASSWORD=CHANGE_ME$' .env; then
  echo "Set a strong WINDOWS_PASSWORD in .env before starting Windows."
  exit 1
fi

docker compose -f windows10.yml up -d
echo "Windows is starting. Open the forwarded private port 8006 in the Codespaces Ports tab."
echo "The first Windows installation can take several minutes. Keep this Codespace running."

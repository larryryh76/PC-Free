#!/usr/bin/env bash
set -Eeuo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

echo "[PC-Free] Automatic Windows startup started at $(date -Is)."

# Check virtualization before waiting for Docker. Missing host devices are a
# host capability issue, not a reason to put the whole Codespace in recovery.
if [[ ! -e /dev/kvm ]]; then
  echo "[PC-Free] BLOCKED: /dev/kvm is not exposed by this Codespaces host."
  echo "[PC-Free] A KVM-capable host is required to run the Windows virtual machine."
  exit 0
fi

if [[ ! -e /dev/net/tun ]]; then
  echo "[PC-Free] BLOCKED: /dev/net/tun is not exposed by this Codespaces host."
  echo "[PC-Free] The Windows VM networking device is unavailable."
  exit 0
fi

if ! command -v docker >/dev/null 2>&1; then
  echo "[PC-Free] BLOCKED: Docker CLI is unavailable in this Codespace."
  exit 0
fi

# Give Docker-in-Docker up to 60 seconds, without blocking Codespace startup.
for attempt in $(seq 1 12); do
  if docker info >/dev/null 2>&1; then
    break
  fi
  if [[ "$attempt" -eq 12 ]]; then
    echo "[PC-Free] BLOCKED: Docker did not become ready within 60 seconds."
    exit 0
  fi
  sleep 5
done

# Generate credentials only once. Never overwrite an existing .env or password.
if [[ ! -f .env ]]; then
  if ! command -v openssl >/dev/null 2>&1; then
    echo "[PC-Free] BLOCKED: openssl is unavailable; cannot generate a Windows password."
    exit 0
  fi
  password="$(openssl rand -base64 24 | tr -d '/+=' | cut -c1-24)"
  umask 077
  {
    echo "WINDOWS_USERNAME=PCFree"
    echo "WINDOWS_PASSWORD=$password"
    echo "WINDOWS_RAM_SIZE=4G"
    echo "WINDOWS_CPU_CORES=2"
  } > .env
  {
    echo "PC-Free Windows login"
    echo "Username: PCFree"
    echo "Password: $password"
    echo "Desktop: open the private forwarded port 8006 in the Codespaces Ports tab."
  } > .pc-free-credentials.txt
  chmod 600 .env .pc-free-credentials.txt
fi

echo "[PC-Free] Starting Windows with the saved Codespace configuration..."
if ! docker compose -f windows10.yml up -d; then
  echo "[PC-Free] Windows container launch failed. The Codespace remains available."
  echo "[PC-Free] Inspect this log and run: docker compose -f windows10.yml logs --tail=100"
  exit 0
fi

echo "[PC-Free] Windows container launch command completed."
echo "[PC-Free] Desktop endpoint: private forwarded port 8006."
echo "[PC-Free] Windows login is stored in .pc-free-credentials.txt."

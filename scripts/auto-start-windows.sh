#!/usr/bin/env bash
set -Eeuo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

echo "[PC-Free] Preparing your Windows desktop automatically..."

# Wait for the Docker-in-Docker service to become ready.
for attempt in $(seq 1 60); do
  if docker info >/dev/null 2>&1; then
    break
  fi
  if [[ "$attempt" -eq 60 ]]; then
    echo "[PC-Free] Docker did not become ready. Check the Codespace build logs."
    exit 1
  fi
  sleep 5
done

# Windows requires host KVM and TUN support. Do not attempt a slow, doomed boot.
if [[ ! -e /dev/kvm || ! -e /dev/net/tun ]]; then
  echo "[PC-Free] This Codespaces host does not expose the virtualization devices Windows needs."
  echo "[PC-Free] Windows cannot start on this host. Choose a host with KVM support."
  exit 2
fi

# Generate credentials once and retain them in the Codespace workspace.
if [[ ! -f .env ]]; then
  password="$(openssl rand -base64 24 | tr -d '/+=' | cut -c1-24)"
  umask 077
  {
    echo "WINDOWS_USERNAME=PCFree"
    echo "WINDOWS_PASSWORD=$password"
    echo "WINDOWS_RAM_SIZE=8G"
    echo "WINDOWS_CPU_CORES=4"
  } > .env
  {
    echo "PC-Free Windows login"
    echo "Username: PCFree"
    echo "Password: $password"
    echo "Desktop: open the private forwarded port 8006 in the Codespaces Ports tab."
  } > .pc-free-credentials.txt
  chmod 600 .env .pc-free-credentials.txt
fi

docker compose -f windows10.yml up -d

echo "[PC-Free] Windows is launching. Codespaces will forward private port 8006."
echo "[PC-Free] First installation may take several minutes."
echo "[PC-Free] Your generated Windows login is saved in .pc-free-credentials.txt in the Codespace workspace."

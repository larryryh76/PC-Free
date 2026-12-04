#!/usr/bin/env bash
set -euo pipefail

echo "Checking the Codespaces host for Docker and KVM..."
if ! command -v docker >/dev/null 2>&1; then
  echo "Docker is not available in this Codespace. Rebuild it using the repository devcontainer configuration."
  exit 1
fi

if ! docker info >/dev/null 2>&1; then
  echo "The Docker service is not ready. Wait for Codespaces setup to finish, then run this check again."
  exit 1
fi

if [[ ! -e /dev/kvm ]]; then
  echo "KVM is not exposed to this Codespace. The Windows VM cannot start on this host."
  echo "Use a Codespaces machine/host that exposes /dev/kvm, or run this repository on a Linux host with KVM enabled."
  exit 2
fi

if [[ ! -e /dev/net/tun ]]; then
  echo "The /dev/net/tun device is missing. The Windows VM networking requirements are not met."
  exit 2
fi

echo "Docker, /dev/kvm, and /dev/net/tun are available."

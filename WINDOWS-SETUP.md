# PC-Free Windows VM setup

This repository runs the Windows desktop through the `dockurr/windows` container inside a GitHub Codespace. Open the desktop in a browser through forwarded port **8006**. The optional RDP port is **3389**.

## Create the Codespace

1. Open this repository on GitHub.
2. Select **Code → Codespaces → Create codespace on main**. If you are testing this setup branch, select the `setup/codespaces-windows-vm` branch first.
3. Let Codespaces finish building the `.devcontainer` environment.
4. Open the Codespaces terminal.

## Check host support

Run:

```bash
bash scripts/check-host.sh
```

The Windows VM requires Docker, `/dev/kvm`, and `/dev/net/tun`. The `dockurr/windows` project documents KVM as a host requirement. If the check reports that `/dev/kvm` is missing, this Codespaces host cannot run this Windows VM; changing the Compose file will not fix missing host virtualization.

## Set a Windows password and start

```bash
cp .env.example .env
```

Edit `.env` and replace `CHANGE_ME` with a strong password. Then run:

```bash
bash scripts/start-windows.sh
```

The first boot downloads and installs Windows and can take several minutes. Keep the Codespace running while Windows is in use. Open the **Ports** tab and select the private forwarded port **8006** to open the Windows desktop in your browser.

## Install OpenCode

Once the Windows desktop has finished booting, use its browser to open the official OpenCode website and install the Windows version. OpenCode runs inside the Windows VM; your Android phone only needs a browser to access the forwarded desktop.

## Stop and resume

Stop Windows without deleting its disk:

```bash
docker stop pc-free-windows
```

Resume it:

```bash
docker start pc-free-windows
```

The Windows disk is stored in the named Docker volume `windows-data`, so it survives container restarts while the Codespace and its Docker volume remain. Deleting the Codespace deletes its local VM storage. Do not run `docker compose down -v` unless you intend to erase the Windows installation.

## Resource settings

The defaults are 8 GB RAM and 4 CPU cores for Windows. If the Codespace machine does not have enough memory, lower `WINDOWS_RAM_SIZE` and/or `WINDOWS_CPU_CORES` in `.env`. The host still needs enough memory for both the Codespace and Windows.

## Important

This setup does not bypass GitHub Codespaces usage limits. Keep the forwarded desktop private; do not change port 8006 or 3389 to public access. Use a valid Windows license and comply with Microsoft's licensing terms.


## Automatic startup (recommended)

The Codespaces devcontainer now runs `scripts/auto-start-windows.sh` automatically whenever the Codespace starts. It waits for Docker, checks for KVM/TUN support, creates a strong Windows password once, and starts the Windows container. No terminal commands are needed for normal startup.

When the Codespace is ready, use the automatically forwarded private port **8006** to open the Windows desktop in your browser. The generated Windows username and password are saved in the ignored `.pc-free-credentials.txt` file in the Codespace workspace. Keep that file private.

GitHub creates the forwarded desktop URL for the individual Codespace. It is not a permanent standalone URL, and the Codespace must be running for the desktop to be reachable.

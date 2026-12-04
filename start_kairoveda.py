import os
import re
import time
import subprocess
from pathlib import Path

APP_DIR = Path(r"E:\AI_Studio\projects\kairoveda_app")
CLOUDFLARED = Path(r"E:\AI_Studio\tools\cloudflared.exe")
TUNNEL_LOG = APP_DIR / "tunnel.log"
URL_FILE = APP_DIR / "mobile_url.txt"

env = os.environ.copy()
env["NODE_ENV"] = "production"
env["PORT"] = "5300"

npx_cmd = "npx.cmd" if os.name == "nt" else "npx"
server_proc = subprocess.Popen(
    [npx_cmd, "tsx", "server.ts"],
    cwd=str(APP_DIR),
    env=env,
    stdout=open(APP_DIR / "server.log", "w", encoding="utf-8"),
    stderr=subprocess.STDOUT,
)
print(f"[+] KairoVeda server started (PID {server_proc.pid}) on http://localhost:5300")

with open(TUNNEL_LOG, "w", encoding="utf-8") as log_f:
    tunnel_proc = subprocess.Popen(
        [str(CLOUDFLARED), "tunnel", "--url", "http://localhost:5300", "--no-autoupdate"],
        stdout=log_f,
        stderr=subprocess.STDOUT,
    )

url = None
for _ in range(30):
    time.sleep(1)
    if TUNNEL_LOG.exists():
        txt = TUNNEL_LOG.read_text(encoding="utf-8", errors="ignore")
        m = re.search(r"https://[a-z0-9-]+\.trycloudflare\.com", txt)
        if m:
            url = m.group(0)
            break

if url:
    URL_FILE.write_text(url, encoding="utf-8")
    print(f"[+] KairoVeda Mobile HTTPS URL: {url}", flush=True)
else:
    print("[!] Tunnel URL not captured yet; check tunnel.log", flush=True)

server_proc.wait()

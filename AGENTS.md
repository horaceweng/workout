# Workout App (IronLog) — Workspace Notes

## Preview Server & Tailscale Serve Setup

- **Tailscale Serve URL**: `https://horacemac-mini.tailcf37df.ts.net:4173` (HTTPS, tailnet only) proxies to `http://127.0.0.1:4173` (IPv4).
- **Correct Preview Command**: `npm run preview` (with `preview.host: '127.0.0.1'` and `preview.port: 4173` configured in `vite.config.ts`).
  - Do **NOT** pass `--host` (`0.0.0.0`), because Tailscale Serve already binds port `4173` on the Tailscale interface, causing `Port 4173 is in use`.
  - Do **NOT** let Vite bind only IPv6 `localhost` (`[::1]:4173`), because `tailscale serve` proxies to IPv4 `127.0.0.1:4173` and will return `HTTP/2 502`, causing mobile browsers to fall back to the stale PWA Service Worker cache.
- **Deploy / Update Flow**:
  1. Run `npm run build` to update `dist/`.
  2. Start/restart `npm run preview` (bound to `127.0.0.1:4173`).
  3. Verify `https://horacemac-mini.tailcf37df.ts.net:4173` returns `HTTP/2 200` (not `502`).
  4. On mobile, refresh twice so `vite-plugin-pwa` (`autoUpdate`) activates the new Service Worker.

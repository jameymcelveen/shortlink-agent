# ADR 0010: QikLog live logs on the deployed site

Date: 2026-12-14
Status: accepted (I asked for it). Replaces ADR 0009.

## Context
ADR 0009 kept QikLog live logs on a developer's machine. I want the same view of the deployed site: the API's
lines and the browser's calls under one correlation ID, from Azure, while I watch or demo it. A QikLog log link
can be read by anyone who has it, lasts 24 hours and holds 500 lines. Once a link is full, the QikLog package
stops sending for the rest of the process.

## Decision
- One setting turns it on everywhere: `QikLog__Link` on the API's Container App. I set and remove it by hand
  with `az containerapp update`. It is never committed, and the deploy workflow keeps it because it adds its
  own variables with `--set-env-vars` and never replaces the list.
- The API checks that the link is a `https://qiklog.com/l/...` link and refuses to start with anything else.
  At startup it logs whether live logs are on or off, never the link.
- `GET /live-logs` returns `{"link": "..."}` while a link is set and 404 otherwise, with `Cache-Control: no-store`
  so Cloudflare never keeps an old link. The production web app asks for it at startup, waits at most two
  seconds, and loads the QikLog browser script only on a 200. Swapping links never needs a web build.
- The site's Content-Security-Policy allows `https://qiklog.com` in `script-src` and `connect-src`.
- The Agent trace page shows a Live log panel with QikLog's `<qiklog-tail>` embed while a link is set. That adds
  `https://www.qiklog.com` to `script-src`, and `https://api.qiklog.com` and `wss://api.qiklog.com` to
  `connect-src`. The embed script loads only when the panel shows.
- The API allows the `x-correlation-id` header from the browser only while a link is set.
- Every request gets a correlation ID while a link is set: the browser's header if valid, else the
  `qiklog-correlation` session cookie, else the trace ID or a new GUID, which is then stored in that cookie. The
  API returns it in the `x-correlation-id` response header. IDs are letters, digits, `.`, `_` and `-` only,
  because QikLog drops anything else.
- In Production, EF Core SQL commands go to the link only at Warning (`appsettings.Production.json`), so SQL
  does not fill the 500 lines. `Logging__QikLog__LogLevel__Microsoft.EntityFrameworkCore.Database.Command=Information`
  on the Container App turns SQL back on. Development is unchanged.
- Local development still works as in ADR 0009, from user secrets and `apps/web/qiklog.local.json`.

## Consequences
- While a link is set, **anyone who opens the site can find the link** in the page and read every line on it
  until it expires. The lines hold the browser's method, path, status and timing, and the API's own
  Information messages: short codes and their status, agent verdicts, creator decisions, the host of a page
  the agent could not or would not fetch, and the simulated x402 facilitator's payer address and result. They hold no request
  bodies, creator tokens, payment signatures or SQL parameter values. I only set a link while I am watching,
  and remove it after.
- Anyone who has the link can also write lines to it, so the lines are not evidence of anything.
- The public bundle now includes the small QikLog loader. It does nothing more than one `GET /live-logs` while
  live logs are off.
- The QikLog package's calls to qiklog.com do not go through the SSRF guard. That is an accepted exception:
  the host is fixed, and the API refuses any link that is not `https://qiklog.com/l/<id>`.
- The site trusts a script from qiklog.com while it is on. That is a supply-chain dependency on a service I run.

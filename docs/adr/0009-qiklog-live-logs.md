# ADR 0009: QikLog live logs, for local debugging only

Date: 2026-12-14
Status: superseded by ADR 0010 (live logs may now run on the deployed site)

## Context
The rules say the code calls no outside service except the model API, and that new packages need my yes.
I wanted the demo to show QikLog, which shows a request's lines live, from the browser through the API to
the SQL, under one correlation ID. A QikLog log link can be read by anyone who has it.

## Decision
- Add `QikLog.Extensions.Logging` to the API and the QikLog browser script to the web app's development
  build. This is the one other outside service, and only on a developer's machine.
- Everything is off unless a link is set: `QikLog:Link` in user secrets or `QIKLOG_LINK` for Docker Compose,
  and the git-ignored `apps/web/qiklog.local.json`, which only the development build serves. Nothing is added or sent without it.
- The deployed API never gets a link, and the production web build swaps in a `startLiveLogs` that does nothing, so
  the public site never loads the script and its bundle has no QikLog code. Its Content Security Policy would block it anyway.
- The API allows the `x-correlation-id` header from the browser only while a link is set.
- The API only accepts a `https://qiklog.com/l/...` link and refuses to start with anything else.
- EF Core's sensitive data logging stays off, so SQL parameter values never reach the link.

## Consequences
- One request can be read end to end while debugging, with no account or setup beyond a link.
- A link that leaks shows that session's log lines for up to 24 hours. That is why it is local only.
- The live log panel on the Agent trace page is not built. QikLog's embed only allows framing from its own
  hosts and one fixed local port, so it needs a QikLog change first.

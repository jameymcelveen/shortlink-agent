# Live logs while debugging (QikLog)

[QikLog](https://www.qiklog.com) shows log lines live at one address, called a log link. This repo can send
the API's lines, the SQL that EF Core runs, and the web app's API calls to a link, all marked with one
`x-correlation-id` per request, so one click can be followed from the browser to the database.

It is off unless you give it a link, and it is for a developer's machine only. **Anyone with the link can
read the lines**, so never set it in Azure, never commit it, and do not paste it where others can see it.
Why this is allowed at all is in [ADR 0009](../adr/0009-qiklog-live-logs.md).

## Turn it on

1. Get a link. No account is needed. A link lasts 24 hours and holds 500 lines.

   ```bash
   curl -X POST https://qiklog.com/l
   ```

   Use the `url` value from the reply.

2. Give it to the API. For `dotnet run`, use user secrets. For `docker compose`, set `QIKLOG_LINK` in your
   shell before `docker compose up`.

   ```bash
   cd src/ShortlinkAgent.Api
   dotnet user-secrets set "QikLog:Link" "https://qiklog.com/l/your-link"
   ```

3. Give it to the web app. Put the link in `apps/web/qiklog.local.json`, which git ignores. Only the
   development build (`npx nx serve web`) serves that file and reads it. Production builds neither copy nor
   read it.

   ```json
   { "link": "https://qiklog.com/l/your-link" }
   ```

4. Open the link in a browser and use the app. Each line from a request ends with `correlation=<id>`, and
   `<link>/raw?correlation=<id>` shows only that request.

## What it sends

| Part | Where | Lines |
|------|-------|-------|
| API | `src/ShortlinkAgent.Api/Api/LiveLogs.cs` | The API's own `ILogger` lines at Information and up, and Microsoft lines at Warning and up |
| Database | `Logging:QikLog` in `appsettings.json` | Each SQL command EF Core runs. Parameter values show as `?`, because sensitive data logging stays off |
| Browser | `apps/web/src/live-logs.ts` | Method, path, status and time of each API call. Never query strings, headers or bodies |

The settings in `Logging:QikLog` choose what goes to the link without changing the console logs. The API sends
lines in the background: if QikLog cannot be reached, the API carries on and the lines are dropped. The web
app waits at most two seconds for the QikLog script, then starts without it.

The correlation ID comes from the browser, so anyone can send any value. It is only used to find lines,
never to decide anything. The API keeps only IDs of up to 64 letters, digits, dots, dashes, underscores and
colons, and accepts the header from the web app only while a link is set.

The API refuses to start if `QikLog:Link` is set to anything other than a `https://qiklog.com/l/...` link, so a
mistyped setting cannot send lines somewhere else.

## Turn it off

Remove the `QikLog:Link` user secret (`dotnet user-secrets remove "QikLog:Link"`), unset `QIKLOG_LINK`, and
delete `apps/web/qiklog.local.json`.

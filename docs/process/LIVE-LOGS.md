# Live logs (QikLog)

[QikLog](https://www.qiklog.com) shows log lines live at one address, called a log link. This repo can send
the API's lines, the SQL that EF Core runs, and the web app's API calls to a link, all marked with one
`x-correlation-id` per request, so one click can be followed from the browser to the database.

It is off unless you give it a link. It works on your machine and on the deployed site. **Anyone with the
link can read the lines**, and while it is on in Azure, anyone who opens the site can find the link in the page.
A link expires after 24 hours or 500 lines, whichever comes first, and once it is full the API stops sending
until it restarts with a new link. Never commit a link. Why this is allowed is in
[ADR 0010](../adr/0010-qiklog-live-logs-in-azure.md).

## Turn it on in Azure

1. Get a link with `curl -X POST https://qiklog.com/l` and use the `url` value from the reply.
2. Set it on the API's Container App. This starts a new revision; the deploy workflow keeps the setting.

   ```bash
   az containerapp update -g <rg> -n <api-app> --set-env-vars QikLog__Link=https://qiklog.com/l/<id>
   ```

3. Reload the site. It asks the API's `GET /live-logs` for the link at startup and loads the QikLog script, so
   there is nothing to rebuild. To swap links, run step 2 again with the new one.

In Production, SQL commands are not sent, so the 500 lines last longer. To send them too:

```bash
az containerapp update -g <rg> -n <api-app> \
  --set-env-vars Logging__QikLog__LogLevel__Microsoft.EntityFrameworkCore.Database.Command=Information
```

## Watch it on the site

While live logs are on, the Agent trace page shows a **Live log** panel at the bottom. It streams the same link
with QikLog's own `<qiklog-tail>` embed, in the site's light or dark mode, so you can review a link and watch its
lines arrive. While live logs are off, the panel is not shown and the embed script is never loaded. The site's
Content-Security-Policy allows the embed from `https://www.qiklog.com` and its stream from `https://api.qiklog.com`
and `wss://api.qiklog.com`.

## Turn it off in Azure

```bash
az containerapp update -g <rg> -n <api-app> --remove-env-vars QikLog__Link
```

`GET /live-logs` then answers 404 and the site starts without QikLog. The API's startup line says
`QikLog live logs are off`.

## Turn it on locally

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
| Database | `Logging:QikLog` in `appsettings.json` | Each SQL command EF Core runs. Parameter values show as `?`, because sensitive data logging stays off. Off in Production (`appsettings.Production.json`) unless you turn it on |
| Browser | `apps/web/src/live-logs.ts` | Method, path, status and time of each API call. Never query strings, headers or bodies |

While a link is set in Azure, anyone who opens the site can read these lines. Besides the rows above, the
API's Information lines include short codes and their status, agent verdicts, creator decisions, the host of
a page the agent could not or would not fetch, and the simulated x402 payer address. Creator tokens, payment signatures and
request bodies are never logged.

The API logs one line at startup saying whether live logs are on or off. It never logs the link.

The settings in `Logging:QikLog` choose what goes to the link without changing the console logs. The API sends
lines in the background: if QikLog cannot be reached, the API carries on and the lines are dropped. The web
app waits at most two seconds in all for the link and the QikLog script, then starts without them.

Every request gets a correlation ID while live logs are on, so its lines fold into one card in QikLog's live tail.
The API takes the first of these that is a valid ID (1 to 64 letters, digits, dots, dashes or underscores):

1. The browser's `x-correlation-id` header, so the browser's line and the API's lines share a card.
2. The `qiklog-correlation` session cookie, so a visitor's direct requests (such as opening a short link) stay
   together.
3. A new one: the request's trace ID, or a new GUID. The API stores it in the `qiklog-correlation` cookie
   (HttpOnly, Secure, SameSite=Lax, gone when the browser closes).

The API returns the ID in the `x-correlation-id` response header, so a caller such as an agent or `curl` can
look its request up with `<link>/raw?correlation=<id>`. The ID comes from the caller, so anyone can send any
value. It is only used to find lines, never to decide anything. The API accepts and exposes the header to the
web app, and sets the cookie, only while a link is set.

The API refuses to start if `QikLog:Link` is set to anything other than a `https://qiklog.com/l/...` link, so a
mistyped setting cannot send lines somewhere else.

Docker Compose runs the API as Production, so SQL lines are off there too unless you set the same
`Logging__QikLog__LogLevel__...` variable.

## Turn it off locally

Remove the `QikLog:Link` user secret (`dotnet user-secrets remove "QikLog:Link"`), unset `QIKLOG_LINK`, and
delete `apps/web/qiklog.local.json`.

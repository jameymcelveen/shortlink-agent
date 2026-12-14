# Setting up Azure for shortlink-agent

My walkthrough. I run every command myself, on my Mac, with the Azure CLI. Claude wrote it but ran nothing against Azure, so the first run is the real test. Lines marked **(guess)** are Claude's best reading of the docs and are worth checking as you go.

The script does the heavy lifting: [`infra/azure/setup.sh`](../../infra/azure/setup.sh). It is safe to run again. Every step checks whether the thing exists before it creates it, and it never prints a secret.

## What you end up with

```
                     Cloudflare (jamey.co)                        Vercel DNS (jameymcelveen.com)
              US-only rule, rate limit, TLS at the edge                     DNS only
                 |                            |                                |
      lnk.jamey.co (API, short links)   agents-for-good.jamey.co     agents-for-good.jameymcelveen.com
                 |                            |                                |
                 v                            +---------------+----------------+
    Azure Container Apps (always on)                          v
      .NET API, managed identity              Azure Static Web Apps (Free)
        |        |         |       |            SKY UX Angular UI
        v        v         v       v
   Azure SQL  Cosmos DB  Azure    Key Vault
   (free)     (free)     OpenAI   (connection strings)
        \        |        /
         Log Analytics + Application Insights

   GitHub Actions signs in with OIDC (no stored password) and deploys.
```

Everything lives in one resource group, `rg-shortlink`, in **East US 2**, except Azure SQL, which goes to the first region in `SQL_REGIONS` that accepts it (Central US by default). Its name ends with that region, for example `sql-shortlink-<suffix>-centralus`, so a failed try in one region never blocks the next. Deleting that group removes all of it.

| Piece | Azure resource | Tier | Rough monthly cost |
|---|---|---|---|
| API | Container Apps, consumption plan, 1 to 2 replicas (one stays up, so no cold starts) | Free monthly grant covers most of it; an idle replica bills at the lower idle rate | $0 to $5 **(guess)** |
| UI | Static Web Apps | Free (2 custom domains) | $0 |
| Links and approvals | Azure SQL Database | Free offer: 100,000 vCore seconds and 32 GB a month, pauses at the limit | $0 |
| Click events | Cosmos DB | Free tier: 1000 RU/s and 25 GB (one per subscription) | $0 |
| Agent model | Azure OpenAI, `gpt-5.4-mini`, Global Standard, 10K tokens a minute | Pay per token | $1 to $5 **(guess)** |
| Images | Container Registry | Basic | about $5 |
| Secrets | Key Vault | Standard | cents |
| Logs and traces | Log Analytics and Application Insights | First 5 GB a month free, daily cap 0.2 GB | $0 to $2 |
| **Total** | | | **about $6 to $12**, well inside the $10 to $30 budget |

A $30 budget alert emails you at 50% and 80% of actual spend, and when the forecast passes 100%.

## Step 1. Before you start

1. Install or update the tools:
   ```bash
   brew update && brew install azure-cli    # or: brew upgrade azure-cli
   az version                                # 2.60 or newer is fine
   ```
2. Sign in and pick the subscription:
   ```bash
   az login
   az account list -o table
   az account set --subscription "<name or id>"
   ```
3. Use a **pay-as-you-go** subscription. Free trial credit subscriptions often have no Azure OpenAI quota and cannot run ACR Tasks **(guess, based on reports)**. The script copes with the second one, but not the first.
4. You need **Owner** (or Contributor plus User Access Administrator) on the subscription, because the script grants roles to the managed identities.
5. Run it from an up-to-date clone. The script builds the API image from `src/ShortlinkAgent.Api/Dockerfile`. Without that file, the API starts with a placeholder image until CI deploys the real one.

## Step 2. Region and Azure OpenAI

**Region: East US 2.** Every service here is offered there, including Static Web Apps (which only has a handful of regions) and the newest small OpenAI models. As of the Microsoft model availability page I checked on 12 Dec 2026, `gpt-5.4-mini` (version `2026-03-17`), `gpt-5-mini` and `gpt-4.1-mini` are all available as Global Standard in East US 2.

**Access.** Azure OpenAI no longer needs an application form for these models; a pay-as-you-go subscription can create the resource straight away **(guess, check if the create step is refused)**.

**Quota.** Quota is per subscription, per region, per model, counted in tokens per minute (TPM). Check it before you run the script:

```bash
az cognitiveservices usage list -l eastus2 -o table | grep -i "gpt-5.4-mini\|gpt-5-mini"
```

The script asks for 10K TPM. That is plenty for a demo and works as a spend brake: even a runaway loop cannot burn more than 10K tokens a minute. If less is available, it takes what there is.

**When there is no quota.** New pay-as-you-go subscriptions often start with 0 quota for the newest models. The script works down a list until one deploys: `gpt-5.4-mini`, `gpt-5-mini`, `gpt-4.1-mini` and `gpt-4o-mini` on Global Standard, then the same on Data Zone Standard, then `gpt-4o-mini` Standard and `gpt-4.1-nano`. The deployment is always named `agent`, so the app's settings do not change with the model. If nothing deploys, it prints the quota you do have and stops; everything else is already in place.

To get quota:

1. Open [Azure AI Foundry](https://ai.azure.com), pick the `oai-shortlink-<suffix>` resource, then **Management center > Quota**.
2. Find the model and deployment type (for example *gpt-5.4-mini, Global Standard*) and choose **Request quota**. Ask for 10K TPM or more, and give a short reason such as "demo agent for a short-link service".
3. Approval for small amounts is usually quick, often within a business day **(guess)**. Then run the script again.

To force one model instead of the list:

```bash
OPENAI_MODEL=gpt-4.1-mini OPENAI_MODEL_VERSION=2025-04-14 OPENAI_SKU=GlobalStandard infra/azure/setup.sh
```

To change the list itself, set `OPENAI_CANDIDATES` to space-separated `model:version:sku` entries.

**Global Standard or Data Zone.** Global Standard can process a request in any Azure region and is the cheapest. `OPENAI_SKU=DataZoneStandard` keeps processing inside the US for a little more money. For a nonprofit data story, Data Zone is a nice talking point; for this demo either is fine.

**No OpenAI key.** The API signs in to Azure OpenAI with its managed identity (role *Cognitive Services OpenAI User*). There is no key to leak.

## Step 3. Run the core setup

From the repo root:

```bash
ALERT_EMAIL=<your email> infra/azure/setup.sh
```

It takes 15 to 25 minutes, mostly Cosmos DB and the Container Apps environment. You can change any setting with an environment variable; they are listed at the top of the script. The useful ones:

| Variable | Default | When to change it |
|---|---|---|
| `LOCATION` | `eastus2` | Quota or capacity trouble |
| `SQL_REGIONS` | `centralus eastus westus3 southcentralus northcentralus eastus2` | Regions tried in order for Azure SQL. East US 2 sometimes refuses new SQL servers, so SQL can live in a neighbouring region. The extra latency is a few milliseconds. |
| `COSMOS_MODE` | `free` | You already used the one free Cosmos account in this subscription: use `serverless` |
| `OPENAI_CANDIDATES` | nine small models, newest first | Quota, or you want a different order. `OPENAI_MODEL`, `OPENAI_MODEL_VERSION` and `OPENAI_SKU` force a single model |
| `BUDGET_AMOUNT` | `30` | |
| `SUFFIX` | 6 characters from your subscription id | A global name (registry, vault, SQL, Cosmos, OpenAI) is taken |

What it does, in order:

1. Registers the resource providers it needs and adds the `containerapp` and `application-insights` CLI extensions.
2. Creates the resource group, Log Analytics (30 day retention, daily cap) and Application Insights.
3. Creates two managed identities: one the API runs as, one GitHub Actions signs in as.
4. Creates the container registry. The API identity gets pull rights only.
5. Creates Key Vault with role-based access. You get *Secrets Officer* so the script can write; the API gets *Secrets User* so it can read.
6. Creates Azure SQL with the free offer and a random admin password that goes straight into Key Vault. The firewall allows Azure services only, because Container Apps on the consumption plan has no fixed outbound address.
7. Creates Cosmos DB on the free tier with the `shortlinks` database at 1000 RU/s shared and the `clicks` container partitioned on `/code`, matching what the API expects. The connection string goes into Key Vault.
8. Creates Azure OpenAI and the `agent` deployment.
9. Creates the Container Apps environment and the API app: 0.25 vCPU, 0.5 GB, 0 to 2 replicas. Connection strings come from Key Vault references, so they never appear in the app's settings.
10. Creates the Static Web App on the Free plan.
11. Adds the GitHub OIDC trust: only workflows on `main` in `jameymcelveen/shortlink-agent` can sign in. That identity gets Contributor on this one resource group and push rights on the registry, nothing more.
12. Creates the budget and prints the values GitHub needs.

At the end, check the API answers on its Azure address (the script prints it):

```bash
curl https://<api fqdn>/health
```

The first call after a quiet spell is slow: the app scales up from zero (a few seconds) and the free SQL database resumes from pause (up to a minute). That is the price of $0 idle. Say so in the demo rather than hide it.

## Step 4. Add the DNS records

```bash
infra/azure/setup.sh dns
```

It prints the exact records. They look like this:

**Cloudflare, zone `jamey.co`.** Add each as **DNS only (grey cloud)** for now. Azure has to see its own address behind the name to issue and check certificates.

| Type | Name | Value |
|---|---|---|
| CNAME | `lnk` | the API's `*.azurecontainerapps.io` address |
| TXT | `asuid.lnk` | the API's domain verification id |
| CNAME | `agents-for-good` | the Static Web App's `*.azurestaticapps.net` address |

**Vercel DNS, domain `jameymcelveen.com`.** In the Vercel dashboard under **Domains > jameymcelveen.com > DNS Records**, or with the Vercel CLI:

| Type | Name | Value |
|---|---|---|
| CNAME | `agents-for-good` | the Static Web App's `*.azurestaticapps.net` address |

```bash
vercel dns add jameymcelveen.com agents-for-good CNAME <swa default hostname>
```

Wait until `dig` shows the new records (the script prints the commands). Usually a minute or two.

## Step 5. Certificate for lnk.jamey.co, then bind the domains

`lnk.jamey.co` will sit behind the Cloudflare proxy. Azure's free managed certificate needs the name to point straight at Azure, so it cannot renew once the proxy is on **(the Container Apps docs name Cloudflare as a case that blocks issuance and renewal)**. The clean answer is a Cloudflare **Origin CA certificate**: free, valid for up to 15 years, and trusted by Cloudflare's edge.

1. In Cloudflare: **jamey.co > SSL/TLS > Origin Server > Create Certificate**. Keep the defaults (RSA, 15 years) and list only `lnk.jamey.co`.
2. Save the certificate as `lnk.pem` and the private key as `lnk.key`, somewhere outside the repo, for example `~/secure/`. The repo's `.gitignore` now refuses `*.pem`, `*.key` and `*.pfx` as a safety net.
3. Turn them into a PFX file:
   ```bash
   cd ~/secure
   openssl pkcs12 -export -out lnk.pfx -inkey lnk.key -in lnk.pem
   ```
   It asks for an export password. If Azure later rejects the file, rebuild it with `-certpbe PBE-SHA1-3DES -keypbe PBE-SHA1-3DES -macalg sha1` added **(guess, older PFX format)**.
4. Bind everything:
   ```bash
   API_CERT_PFX=~/secure/lnk.pfx API_CERT_PFX_PASSWORD='<export password>' infra/azure/setup.sh domains
   ```
   This adds `lnk.jamey.co` to the API with your origin certificate, and both UI names to the Static Web App, where Azure issues free certificates. The UI certificates can take up to an hour.

If you skip `API_CERT_PFX`, the script binds a free Azure managed certificate instead. That works only while the Cloudflare record stays grey.

## Step 6. Turn on Cloudflare: proxy, TLS, US-only, rate limit

1. **Proxy on.** Edit the `lnk` and `agents-for-good` CNAME records and switch them to **Proxied (orange cloud)**. Leave `asuid.lnk` as it is.
2. **TLS mode.** **SSL/TLS > Overview > Full (strict)**. This works because `lnk` has the origin certificate and the UI has Azure's certificate. If the UI ever shows Cloudflare error 526 (bad origin certificate) after a few months, Azure's renewal was blocked by the proxy: add a **Configuration Rule** for `agents-for-good.jamey.co` that sets SSL to **Full** **(guess, this may never happen)**.
3. **US only.** **Security > WAF > Custom rules > Create rule**:
   - Name: `US only for shortlink-agent`
   - Expression (Edit expression):
     ```
     (http.host in {"lnk.jamey.co" "agents-for-good.jamey.co"} and ip.src.country ne "US")
     ```
   - Action: **Block**

   The free plan includes 5 custom rules. If the editor does not recognise `ip.src.country`, the older name is `ip.geoip.country` **(guess, Cloudflare renamed this field)**.
4. **Rate limit.** **Security > WAF > Rate limiting rules** (the free plan includes one):
   - Match: `(http.host eq "lnk.jamey.co" and http.request.method eq "POST")`
   - 20 requests per 10 seconds, per IP, block for 10 seconds.

   This sits in front of the API's own per-IP limit and protects the model budget.

**Known gap: `agents-for-good.jameymcelveen.com` is not geo-blocked.** Vercel DNS only points the name at Azure; there is no Cloudflare in front. The UI is static files, so the exposure is small, and the page's calls to `lnk.jamey.co` still hit the US-only rule. If that matters, the fix is to move `jameymcelveen.com` to Cloudflare too, which you said you are open to.

## Step 7. Lock the API to Cloudflare

Without this, anyone can skip the US-only rule by calling the `*.azurecontainerapps.io` address directly.

```bash
infra/azure/setup.sh lockdown
```

It downloads Cloudflare's published IPv4 ranges and adds them as allow rules on the API's ingress. Everything else is refused. Run it again if Cloudflare changes its ranges (rare). After this, test the API through `https://lnk.jamey.co/health` only.

## Step 8. Connect GitHub Actions

```bash
infra/azure/setup.sh outputs
```

1. In GitHub, **Settings > Secrets and variables > Actions > Variables**, add each value it prints: `AZURE_CLIENT_ID`, `AZURE_TENANT_ID`, `AZURE_SUBSCRIPTION_ID`, `AZURE_RESOURCE_GROUP`, `ACR_NAME`, `API_APP_NAME`. None of these are secrets.
2. Send the Static Web Apps deploy token straight to GitHub. It never shows on screen:
   ```bash
   az staticwebapp secrets list -g rg-shortlink -n swa-shortlink-web --query properties.apiKey -o tsv \
     | gh secret set AZURE_STATIC_WEB_APPS_API_TOKEN --repo jameymcelveen/shortlink-agent
   ```

3. Create the `production` environment: **Settings > Environments > New environment**, name it `production`, optionally tick **Required reviewers** and add yourself (every deploy, automatic ones included, then waits for your approval, which works from the GitHub mobile app), and under **Deployment branches and tags** choose **Selected branches and tags** and add the tag rule `v*`. Only release tags can then use the environment's Azure sign-in.
4. Give that environment its own Azure sign-in. Jobs that use an environment sign in as `repo:jameymcelveen/shortlink-agent:environment:production`, not as the main branch. GitHub may also name the repo by its numeric ids in that subject (`repo:jameymcelveen@686020/shortlink-agent@1493396715:environment:production`), so the script trusts both forms. Running the script again adds those credentials and skips everything that exists:
   ```bash
   infra/azure/setup.sh oidc     # or: make azure-oidc
   ```
   The `oidc` phase does only this step, so it takes seconds. `core` also does it, along with everything else.
5. After Step 7 (lockdown), add one more variable, `CLIENT_ADDRESS_HEADER` = `CF-Connecting-IP`. The API then rate limits each visitor by the address Cloudflare reports, instead of putting everyone in one bucket. Leave it unset until the lockdown is done, or anyone could reach the app directly and pick their own address.

### How a deploy runs

Releases are automatic. When CI passes on a push to `main`, [`.github/workflows/release.yml`](../../.github/workflows/release.yml) looks at the pull requests merged since the last tag and raises the version: `release:major` or `release:minor` on any of them picks that part, otherwise it is a patch. If every one of them has `release:skip`, nothing ships. It then creates the tag and GitHub release with the workflow token and starts Deploy on the tag. A tag made with that token cannot start a workflow by itself, so Release starts Deploy with `workflow_dispatch` on the tag, which runs exactly as a pushed tag would. Release only ships the tip of `main`, so two quick merges make one release. To release by hand, run **Release** from the Actions tab and choose the bump.

You can still tag by hand. Tag a commit on `main` after CI has passed on it:

```bash
git switch main && git pull
git tag v0.2.0
git push origin v0.2.0
```

`make release VERSION=v0.2.0` does the same after checking that you are on a clean, up-to-date main.

[`.github/workflows/deploy.yml`](../../.github/workflows/deploy.yml) first checks that the tag points at a commit on `main` and that CI passed on that commit. To deploy a tag again, run the workflow by hand from the Actions tab and pick the tag. Once the `production` environment allows it (right away, or after your approval if you added a required reviewer), two jobs run side by side:

- **Web app**: builds `apps/web` for production and uploads `dist/apps/web/browser` to the Static Web App with the deploy token. `staticwebapp.config.json` sends every app address to `index.html` and sets the security headers, including a Content-Security-Policy that only lets the page call `lnk.jamey.co`, the SKY UX CDN and QikLog (`qiklog.com`, `api.qiklog.com`), and load scripts only from itself and QikLog (`qiklog.com`, `www.qiklog.com`) (for optional live logs, see [LIVE-LOGS.md](../process/LIVE-LOGS.md)).
- **API**: signs in to Azure with OIDC, builds the image tagged with the release name (for example `shortlink-api:v0.2.0`), pushes it to the registry, sets the ingress port to 8080 (the placeholder image used 80), points the Container App at the new image with the web origins it should allow, and waits until Azure reports the new revision ready.

### Fixes without a terminal

[`.github/workflows/ops.yml`](../../.github/workflows/ops.yml) runs a short, fixed list of Azure commands. Open an issue titled `ops: <action>` and give it the `ops` label, from the GitHub app if you like. The job signs in through the same OIDC identity, runs the action, comments the result and closes the issue. Only people who can add labels can start it, and the title is matched against the list, never run.

| Action | What it does |
| --- | --- |
| `api-status` | Shows the API's running state, replica counts, image and revisions |
| `api-restart` | Restarts the API's active revision |
| `api-keep-warm` | Sets the API to 1 to 2 replicas so it never scales to zero |
| `api-redeploy` | Starts Deploy again on the latest release tag |

The repository is public, so the comments and logs are too. The actions print state and names only.

### Branch cleanup

[`.github/workflows/branch-cleanup.yml`](../../.github/workflows/branch-cleanup.yml) deletes a pull request's branch when it merges, and once a day deletes any branch whose merged pull request still points at its tip. A branch with commits pushed after its merge is kept.

## Step 9. Check it works

```bash
curl -i https://lnk.jamey.co/health                               # 200 once SQL has resumed
curl -s -X POST https://lnk.jamey.co/links -H 'content-type: application/json' \
  -d '{"url":"https://www.blackbaud.com"}'                          # returns a short URL on lnk.jamey.co
open https://agents-for-good.jamey.co
open https://agents-for-good.jameymcelveen.com
```

From a non-US VPN, `lnk.jamey.co` should return Cloudflare's block page. Calling the `*.azurecontainerapps.io` address directly should be refused after Step 7.

## Turning it off

Everything is in one group:

```bash
az group delete -n rg-shortlink
az keyvault purge -n kv-shortlink-<suffix>     # Key Vault keeps deleted vaults for 7 days
az cognitiveservices account purge -g rg-shortlink -n oai-shortlink-<suffix> -l eastus2
```

The Cosmos free tier slot frees up once the account is gone, and the GitHub OIDC trust goes with the identity. Remove the DNS records in Cloudflare and Vercel by hand.

## What the app still needs for this to be fully true

Being straight about it, the infrastructure is ready before the code is:

1. **Rate limiting by real client address.** Done: with `ShortLinks__ClientAddressHeader=CF-Connecting-IP` (the `CLIENT_ADDRESS_HEADER` variable in Step 8) the API limits each visitor by the address Cloudflare reports. It is off until you set it, because it is only safe after the lockdown.
2. **Azure OpenAI client.** The script sets `AzureOpenAI__Endpoint`, `AzureOpenAI__Deployment` and `AZURE_CLIENT_ID`. The agent slice has to read those names (or we rename them) and sign in with `DefaultAzureCredential`.
3. **Application Insights.** The connection string is set, but the API does not send telemetry yet. It needs the Azure Monitor OpenTelemetry package (a new package, so your call).
4. **CORS.** Done: the API allows browser calls from the origins in `ShortLinks__WebOrigins` only, and the deploy sets the two UI hosts.
5. **SQL sign-in.** Today it is a SQL login with a vaulted password, to match the current connection string. A later step can switch to Entra-only with the managed identity and no password at all.

## Guesses to check on the first run

- Azure OpenAI needs no access form for `gpt-5.4-mini` on a pay-as-you-go subscription.
- Free trial subscriptions block ACR Tasks (the script falls back to local Docker, then a placeholder). The deploy workflow builds with Docker on the runner, so it does not need ACR Tasks.
- The API starts after its SQL migration runs. The free SQL database pauses when idle and can take a minute to wake, so the first deploy after a quiet spell may wait on the startup probe.
- `ip.src.country` is the current Cloudflare field name.
- Azure's Static Web Apps certificate keeps renewing while Cloudflare proxies the name.
- The token cost estimate, which depends entirely on how much you use the agent.
- `az containerapp hostname add` accepts the name while the record is grey. If it complains, check the `asuid.lnk` TXT record first.

## Sources

- [Azure SQL Database free offer](https://learn.microsoft.com/azure/azure-sql/database/free-offer)
- [Container Apps custom domains and managed certificates](https://learn.microsoft.com/azure/container-apps/custom-domains-managed-certificates)
- [Azure OpenAI model region availability](https://learn.microsoft.com/azure/foundry/foundry-models/concepts/models-sold-directly-by-azure-region-availability)
- [az containerapp ssl](https://learn.microsoft.com/cli/azure/containerapp/ssl)

#!/usr/bin/env bash
# Sets up Azure for shortlink-agent. Safe to run again: every step checks
# before it creates. Read docs/deploy/azure-setup.md first.
#
# Usage:
#   ALERT_EMAIL=you@example.com infra/azure/setup.sh            core resources
#   infra/azure/setup.sh dns                                    print DNS records to add
#   infra/azure/setup.sh domains                                bind custom domains (after DNS)
#   infra/azure/setup.sh lockdown                               API accepts Cloudflare traffic only
#   infra/azure/setup.sh outputs                                print values for GitHub
#   infra/azure/setup.sh oidc                                   only the GitHub Actions sign-in
#
# Set UPGRADE_EXTENSIONS=1 to also upgrade the Azure CLI extensions it uses.
#
# It never prints a secret. Secrets go straight into Key Vault.
# Works with the bash 3.2 that ships on macOS.

set -euo pipefail

# ---------------------------------------------------------------------------
# Settings. Override any of these with environment variables.
# ---------------------------------------------------------------------------
LOCATION="${LOCATION:-eastus2}"
PREFIX="${PREFIX:-shortlink}"
RG="${RG:-rg-${PREFIX}}"
GITHUB_REPO="${GITHUB_REPO:-jameymcelveen/shortlink-agent}"
GITHUB_BRANCH="${GITHUB_BRANCH:-main}"
GITHUB_ENVIRONMENT="${GITHUB_ENVIRONMENT:-production}"
# Public, immutable GitHub ids for the owner and the repo (gh api repos/OWNER/REPO --jq '.owner.id, .id').
GITHUB_OWNER_ID="${GITHUB_OWNER_ID:-686020}"
GITHUB_REPO_ID="${GITHUB_REPO_ID:-1493396715}"

UI_HOST_CF="${UI_HOST_CF:-agents-for-good.jamey.co}"
UI_HOST_VERCEL="${UI_HOST_VERCEL:-agents-for-good.jameymcelveen.com}"
API_HOST="${API_HOST:-lnk.jamey.co}"

# Models to try, in order, as model:version:sku. New subscriptions often have no quota
# for the newest model, so the script moves down the list until one deploys.
# Set OPENAI_MODEL, OPENAI_MODEL_VERSION and OPENAI_SKU together to try only that one.
OPENAI_CANDIDATES="${OPENAI_CANDIDATES:-gpt-5.4-mini:2026-03-17:GlobalStandard gpt-5-mini:2025-08-07:GlobalStandard gpt-4.1-mini:2025-04-14:GlobalStandard gpt-4o-mini:2024-07-18:GlobalStandard gpt-5.4-mini:2026-03-17:DataZoneStandard gpt-5-mini:2025-08-07:DataZoneStandard gpt-4.1-mini:2025-04-14:DataZoneStandard gpt-4o-mini:2024-07-18:Standard gpt-4.1-nano:2025-04-14:GlobalStandard}"
if [ -n "${OPENAI_MODEL:-}" ]; then
    OPENAI_CANDIDATES="${OPENAI_MODEL}:${OPENAI_MODEL_VERSION:?set OPENAI_MODEL_VERSION too}:${OPENAI_SKU:-GlobalStandard}"
fi
OPENAI_CAPACITY="${OPENAI_CAPACITY:-10}"      # thousands of tokens per minute; a hard spend brake

# Azure SQL regions to try, in order. East US 2 sometimes refuses new SQL servers.
# The API reaches SQL across regions; the extra latency is a few milliseconds.
SQL_REGIONS="${SQL_REGIONS:-centralus eastus westus3 southcentralus northcentralus eastus2}"

COSMOS_MODE="${COSMOS_MODE:-free}"            # free (one per subscription) or serverless
BUDGET_AMOUNT="${BUDGET_AMOUNT:-30}"          # US dollars per month
LOG_DAILY_CAP_GB="${LOG_DAILY_CAP_GB:-0.2}"

# Path to a .pfx made from a Cloudflare Origin CA certificate for API_HOST (see the guide).
# Leave empty to use a free Azure managed certificate instead.
API_CERT_PFX="${API_CERT_PFX:-}"
API_CERT_PFX_PASSWORD="${API_CERT_PFX_PASSWORD:-}"

# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------
say() { printf '\n==> %s\n' "$*"; }
ok() { printf '    ok: %s\n' "$*"; }
skip() { printf '    already there: %s\n' "$*"; }
die() { printf '\nerror: %s\n' "$*" >&2; exit 1; }

# True when the az command succeeds. Output and errors are hidden.
exists() { "$@" --only-show-errors -o none >/dev/null 2>&1; }

# Retry a command a few times. Role assignments take a minute or two to spread.
retry() {
    local tries=0
    until "$@"; do
        tries=$((tries + 1))
        if [ "$tries" -ge 8 ]; then
            return 1
        fi
        printf '    waiting for Azure to catch up (try %s of 8)\n' "$tries"
        sleep 15
    done
}

hash6() {
    if command -v shasum >/dev/null 2>&1; then
        printf '%s' "$1" | shasum -a 1 | cut -c1-6
    else
        printf '%s' "$1" | sha1sum | cut -c1-6
    fi
}

assign_role() {
    # assign_role <principal-object-id> <principal-type> <role> <scope>
    local count
    count=$(az role assignment list --assignee "$1" --role "$3" --scope "$4" --query 'length(@)' -o tsv 2>/dev/null || echo 0)
    if [ "$count" = "0" ]; then
        retry az role assignment create --assignee-object-id "$1" --assignee-principal-type "$2" \
            --role "$3" --scope "$4" --only-show-errors -o none
        ok "role '$3' granted"
    else
        skip "role '$3'"
    fi
}

kv_secret_exists() { exists az keyvault secret show --vault-name "$KV" --name "$1"; }

kv_set() {
    # kv_set <name> <value>. The value never reaches the terminal.
    retry az keyvault secret set --vault-name "$KV" --name "$1" --value "$2" --only-show-errors -o none
    ok "secret '$1' stored in Key Vault"
}

# ---------------------------------------------------------------------------
# Context and names
# ---------------------------------------------------------------------------
load_context() {
    command -v az >/dev/null 2>&1 || die "Azure CLI not found. Install it: brew install azure-cli"
    command -v openssl >/dev/null 2>&1 || die "openssl not found"
    az account show -o none >/dev/null 2>&1 || die "Not signed in. Run: az login"

    # One call for all three; the name goes last because it can hold spaces.
    IFS=$'\t' read -r SUB_ID TENANT_ID SUB_NAME < <(az account show --query '[id, tenantId, name]' -o tsv | paste -sd '\t' -)
    [ -n "${SUB_ID:-}" ] || die "Could not read the subscription. Run: az account show"

    # Globally unique names need a suffix. It is the same on every run for this subscription.
    SUFFIX="${SUFFIX:-$(hash6 "$SUB_ID")}"

    LAW="log-${PREFIX}"
    APPI="appi-${PREFIX}"
    ACR="acr${PREFIX}${SUFFIX}"
    KV="kv-${PREFIX}-${SUFFIX}"
    SQL_SERVER_BASE="sql-${PREFIX}-${SUFFIX}"
    SQL_SERVER=""   # set in create_sql: the base name plus the region it landed in
    SQL_DB="shortlinks"
    SQL_ADMIN="shortlinkadmin"
    COSMOS="cosmos-${PREFIX}-${SUFFIX}"
    COSMOS_DB="shortlinks"
    COSMOS_CONTAINER="clicks"
    OPENAI="oai-${PREFIX}-${SUFFIX}"
    OPENAI_DEPLOYMENT="${OPENAI_DEPLOYMENT:-agent}"
    ACA_ENV="cae-${PREFIX}"
    API_APP="ca-${PREFIX}-api"
    SWA="swa-${PREFIX}-web"
    API_IDENTITY="id-${PREFIX}-api"
    GH_IDENTITY="id-${PREFIX}-github"
    BUDGET="budget-${PREFIX}"
}

show_plan() {
    cat <<EOF

Subscription : $SUB_NAME
Region       : $LOCATION
Group        : $RG
Suffix       : $SUFFIX (from the subscription id; set SUFFIX to change)
GitHub repo  : $GITHUB_REPO ($GITHUB_BRANCH)
EOF
}

# ---------------------------------------------------------------------------
# Core resources
# ---------------------------------------------------------------------------
register_providers() {
    say "Resource providers"
    # One call lists what is already registered; the rest register side by side.
    local registered p pids="" missing=""
    registered=$(az provider list --query "[?registrationState=='Registered'].namespace" -o tsv 2>/dev/null || true)
    for p in Microsoft.App Microsoft.OperationalInsights Microsoft.Insights Microsoft.ContainerRegistry \
        Microsoft.KeyVault Microsoft.Sql Microsoft.DocumentDB Microsoft.CognitiveServices \
        Microsoft.Web Microsoft.ManagedIdentity Microsoft.Consumption; do
        if printf '%s\n' "$registered" | grep -qx "$p"; then
            skip "$p"
        else
            missing="$missing $p"
            az provider register -n "$p" --wait -o none &
            pids="$pids $!"
        fi
    done
    for p in $pids; do wait "$p"; done
    [ -z "$missing" ] || ok "registered:$missing"

    local ext installed
    installed=$(az extension list --query '[].name' -o tsv 2>/dev/null || true)
    for ext in containerapp application-insights; do
        if ! printf '%s\n' "$installed" | grep -qx "$ext"; then
            az extension add --name "$ext" --only-show-errors -o none
            ok "CLI extension $ext"
        elif [ "${UPGRADE_EXTENSIONS:-0}" = "1" ]; then
            az extension update --name "$ext" --only-show-errors -o none || true
            ok "CLI extension $ext upgraded"
        fi
    done
}

create_group() {
    say "Resource group $RG"
    if exists az group show -n "$RG"; then
        skip "$RG"
    else
        az group create -n "$RG" -l "$LOCATION" --tags app=shortlink-agent -o none
        ok "$RG"
    fi
}

create_monitoring() {
    say "Log Analytics and Application Insights"
    if exists az monitor log-analytics workspace show -g "$RG" -n "$LAW"; then
        skip "$LAW"
    else
        az monitor log-analytics workspace create -g "$RG" -n "$LAW" -l "$LOCATION" \
            --retention-time 30 --quota "$LOG_DAILY_CAP_GB" -o none
        ok "$LAW (daily cap ${LOG_DAILY_CAP_GB} GB)"
    fi
    LAW_ID=$(az monitor log-analytics workspace show -g "$RG" -n "$LAW" --query id -o tsv)
    LAW_CUSTOMER_ID=$(az monitor log-analytics workspace show -g "$RG" -n "$LAW" --query customerId -o tsv)

    if exists az monitor app-insights component show -g "$RG" -a "$APPI"; then
        skip "$APPI"
    else
        az monitor app-insights component create -g "$RG" -a "$APPI" -l "$LOCATION" \
            --workspace "$LAW_ID" --kind web --application-type web -o none
        ok "$APPI"
    fi
}

create_identities() {
    say "Managed identities"
    local id
    for id in "$API_IDENTITY" "$GH_IDENTITY"; do
        if exists az identity show -g "$RG" -n "$id"; then
            skip "$id"
        else
            az identity create -g "$RG" -n "$id" -l "$LOCATION" -o none
            ok "$id"
        fi
    done
    IFS=$'\t' read -r API_IDENTITY_ID API_IDENTITY_PRINCIPAL API_IDENTITY_CLIENT < <(az identity show -g "$RG" -n "$API_IDENTITY" \
        --query '[id, principalId, clientId]' -o tsv | paste -sd '\t' -)
    GH_IDENTITY_PRINCIPAL=$(az identity show -g "$RG" -n "$GH_IDENTITY" --query principalId -o tsv)
}

create_registry() {
    say "Container registry $ACR"
    if exists az acr show -g "$RG" -n "$ACR"; then
        skip "$ACR"
    else
        az acr create -g "$RG" -n "$ACR" -l "$LOCATION" --sku Basic --admin-enabled false -o none
        ok "$ACR (Basic)"
    fi
    IFS=$'\t' read -r ACR_ID ACR_LOGIN < <(az acr show -g "$RG" -n "$ACR" --query '[id, loginServer]' -o tsv | paste -sd '\t' -)
    assign_role "$API_IDENTITY_PRINCIPAL" ServicePrincipal AcrPull "$ACR_ID"
}

create_keyvault() {
    say "Key Vault $KV"
    if exists az keyvault show -g "$RG" -n "$KV"; then
        skip "$KV"
    else
        az keyvault create -g "$RG" -n "$KV" -l "$LOCATION" \
            --enable-rbac-authorization true --retention-days 7 -o none
        ok "$KV"
    fi
    KV_ID=$(az keyvault show -g "$RG" -n "$KV" --query id -o tsv)
    KV_URI=$(az keyvault show -g "$RG" -n "$KV" --query properties.vaultUri -o tsv)

    # You (to write secrets from this script) and the API identity (to read them).
    local me
    me=$(az ad signed-in-user show --query id -o tsv)
    assign_role "$me" User "Key Vault Secrets Officer" "$KV_ID"
    assign_role "$API_IDENTITY_PRINCIPAL" ServicePrincipal "Key Vault Secrets User" "$KV_ID"
}

create_sql() {
    say "Azure SQL (free offer, serverless)"
    local password
    # The region is part of the server name, so a failed attempt in one region can never
    # block the name in another. Reuse any server this script made before, whatever its region.
    local existing state
    existing=$(az sql server list -g "$RG" --only-show-errors \
        --query "[?starts_with(name, '${SQL_SERVER_BASE}')].name | [0]" -o tsv 2>/dev/null || true)
    if [ -n "$existing" ]; then
        SQL_SERVER="$existing"
        state=$(az sql server show -g "$RG" -n "$SQL_SERVER" --only-show-errors --query state -o tsv 2>/dev/null || true)
        if [ "$state" != "Ready" ]; then
            die "SQL server $SQL_SERVER exists but is in state '${state:-unknown}'. Wait a few minutes and run again, or delete it:
  az sql server delete -g $RG -n $SQL_SERVER --yes"
        fi
        skip "$SQL_SERVER"
        if ! kv_secret_exists sql-admin-password; then
            # The server exists but we lost the password. Set a new one.
            password="Sl-$(openssl rand -hex 20)A"
            az sql server update -g "$RG" -n "$SQL_SERVER" --admin-password "$password" --only-show-errors -o none
            kv_set sql-admin-password "$password"
        fi
    else
        password="Sl-$(openssl rand -hex 20)A"
        # Some regions stop taking new SQL servers for a while, so try each region in turn.
        local region err created=""
        for region in $SQL_REGIONS; do
            SQL_SERVER="${SQL_SERVER_BASE}-${region}"
            if err=$(az sql server create -g "$RG" -n "$SQL_SERVER" -l "$region" \
                --admin-user "$SQL_ADMIN" --admin-password "$password" --minimal-tls-version 1.2 \
                --only-show-errors -o none 2>&1); then
                created="$region"
                break
            fi
            case "$err" in
                *RegionDoesNotAllowProvisioning*|*ProvisioningDisabled*|*"not accepting creation"*)
                    printf '    %s is not taking new SQL servers right now, trying the next region\n' "$region"
                    ;;
                *InvalidResourceLocation*|*NameAlreadyExists*|*"already exists"*)
                    printf '    the name %s is held by an earlier attempt, trying the next region\n' "$SQL_SERVER"
                    ;;
                *) die "SQL server create failed in $region: $err" ;;
            esac
        done
        [ -n "$created" ] || die "No region in SQL_REGIONS ($SQL_REGIONS) took a new SQL server. Set SQL_REGIONS to other US regions and run again."
        kv_set sql-admin-password "$password"
        ok "$SQL_SERVER in $created"
    fi

    # Container Apps on the consumption plan have no fixed outbound address,
    # so allow Azure services. Public internet is still blocked.
    if exists az sql server firewall-rule show -g "$RG" -s "$SQL_SERVER" -n AllowAzureServices; then
        skip "firewall rule AllowAzureServices"
    else
        az sql server firewall-rule create -g "$RG" -s "$SQL_SERVER" -n AllowAzureServices \
            --start-ip-address 0.0.0.0 --end-ip-address 0.0.0.0 -o none
        ok "firewall rule AllowAzureServices"
    fi

    if exists az sql db show -g "$RG" -s "$SQL_SERVER" -n "$SQL_DB"; then
        skip "$SQL_DB"
    else
        # Free offer: 100,000 vCore seconds and 32 GB a month. It pauses when the
        # allowance runs out instead of billing you.
        az sql db create -g "$RG" -s "$SQL_SERVER" -n "$SQL_DB" \
            --edition GeneralPurpose --compute-model Serverless --family Gen5 --capacity 2 \
            --use-free-limit --free-limit-exhaustion-behavior AutoPause \
            --backup-storage-redundancy Local -o none
        ok "$SQL_DB (free offer, pauses at the limit)"
    fi

    if ! kv_secret_exists links-connection-string; then
        password=$(az keyvault secret show --vault-name "$KV" --name sql-admin-password --query value -o tsv)
        kv_set links-connection-string "Server=tcp:${SQL_SERVER}.database.windows.net,1433;Database=${SQL_DB};User ID=${SQL_ADMIN};Password=${password};Encrypt=True;TrustServerCertificate=False;Connection Timeout=60;"
    else
        skip "secret links-connection-string"
    fi
}

create_cosmos() {
    say "Cosmos DB ($COSMOS_MODE)"
    if exists az cosmosdb show -g "$RG" -n "$COSMOS"; then
        skip "$COSMOS"
    elif [ "$COSMOS_MODE" = "free" ]; then
        az cosmosdb create -g "$RG" -n "$COSMOS" --locations regionName="$LOCATION" failoverPriority=0 \
            --enable-free-tier true --default-consistency-level Session -o none \
            || die "Cosmos free tier failed. Only one free tier account is allowed per subscription. Re-run with COSMOS_MODE=serverless"
        ok "$COSMOS (free tier: 1000 RU/s and 25 GB at no cost)"
    else
        az cosmosdb create -g "$RG" -n "$COSMOS" --locations regionName="$LOCATION" failoverPriority=0 \
            --capabilities EnableServerless --default-consistency-level Session -o none
        ok "$COSMOS (serverless)"
    fi

    if exists az cosmosdb sql database show -g "$RG" -a "$COSMOS" -n "$COSMOS_DB"; then
        skip "database $COSMOS_DB"
    elif [ "$COSMOS_MODE" = "free" ]; then
        # Shared throughput at the database, so the whole account stays inside the free 1000 RU/s.
        az cosmosdb sql database create -g "$RG" -a "$COSMOS" -n "$COSMOS_DB" --throughput 1000 -o none
        ok "database $COSMOS_DB (1000 RU/s shared)"
    else
        az cosmosdb sql database create -g "$RG" -a "$COSMOS" -n "$COSMOS_DB" -o none
        ok "database $COSMOS_DB"
    fi

    if exists az cosmosdb sql container show -g "$RG" -a "$COSMOS" -d "$COSMOS_DB" -n "$COSMOS_CONTAINER"; then
        skip "container $COSMOS_CONTAINER"
    else
        az cosmosdb sql container create -g "$RG" -a "$COSMOS" -d "$COSMOS_DB" -n "$COSMOS_CONTAINER" \
            --partition-key-path /code -o none
        ok "container $COSMOS_CONTAINER (partition key /code)"
    fi

    if ! kv_secret_exists cosmos-connection-string; then
        local conn
        conn=$(az cosmosdb keys list -g "$RG" -n "$COSMOS" --type connection-strings \
            --query "connectionStrings[?description=='Primary SQL Connection String'].connectionString | [0]" -o tsv)
        kv_set cosmos-connection-string "$conn"
    else
        skip "secret cosmos-connection-string"
    fi
}

# Try each candidate until one deploys. The deployment is always called "agent",
# so the app's settings stay the same whichever model it lands on.
deploy_model() {
    local usage cand model version sku available capacity err
    usage=$(az cognitiveservices usage list -l "$LOCATION" --only-show-errors \
        --query "[].[name.value, currentValue, limit]" -o tsv 2>/dev/null || true)
    for cand in $OPENAI_CANDIDATES; do
        model="${cand%%:*}"
        version="${cand#*:}"; version="${version%%:*}"
        sku="${cand##*:}"
        # Usage rows look like "OpenAI.GlobalStandard.gpt-5-mini <used> <limit>".
        available=$(printf '%s\n' "$usage" | awk -v q="OpenAI.${sku}.${model}" -F'\t' \
            '$1 == q { printf "%d", $3 - $2; found = 1 } END { if (!found) print "unknown" }')
        if [ "$available" = "0" ] || { [ "$available" != "unknown" ] && [ "$available" -lt 1 ]; }; then
            printf '    no quota for %s (%s), trying the next one\n' "$model" "$sku"
            continue
        fi
        capacity="$OPENAI_CAPACITY"
        if [ "$available" != "unknown" ] && [ "$available" -lt "$capacity" ]; then
            capacity="$available"
        fi
        if err=$(az cognitiveservices account deployment create -g "$RG" -n "$OPENAI" \
            --deployment-name "$OPENAI_DEPLOYMENT" \
            --model-format OpenAI --model-name "$model" --model-version "$version" \
            --sku-name "$sku" --sku-capacity "$capacity" --only-show-errors -o none 2>&1); then
            ok "deployment $OPENAI_DEPLOYMENT ($model $version, $sku, ${capacity}K TPM)"
            return 0
        fi
        case "$err" in
            *InsufficientQuota*|*DeploymentModelNotSupported*|*ModelNotSupported*|*InvalidResourceProperties*|*SkuNotSupported*|*"not supported"*|*ServiceModelDeprecated*)
                printf '    %s (%s) did not deploy: %s\n' "$model" "$sku" \
                    "$(printf '%s' "$err" | grep -m1 -oE '\([A-Za-z]+\)' || echo refused)"
                ;;
            *) die "Model deployment failed: $err" ;;
        esac
    done
    return 1
}

create_openai() {
    say "Azure OpenAI $OPENAI"
    if exists az cognitiveservices account show -g "$RG" -n "$OPENAI"; then
        skip "$OPENAI"
    else
        az cognitiveservices account create -g "$RG" -n "$OPENAI" -l "$LOCATION" \
            --kind OpenAI --sku S0 --custom-domain "$OPENAI" --yes -o none
        ok "$OPENAI"
    fi
    OPENAI_ID=$(az cognitiveservices account show -g "$RG" -n "$OPENAI" --query id -o tsv)
    OPENAI_ENDPOINT=$(az cognitiveservices account show -g "$RG" -n "$OPENAI" --query properties.endpoint -o tsv)

    if exists az cognitiveservices account deployment show -g "$RG" -n "$OPENAI" --deployment-name "$OPENAI_DEPLOYMENT"; then
        skip "deployment $OPENAI_DEPLOYMENT ($(az cognitiveservices account deployment show -g "$RG" -n "$OPENAI" \
            --deployment-name "$OPENAI_DEPLOYMENT" --query "properties.model.name" -o tsv 2>/dev/null))"
    else
        deploy_model || {
            printf '\n    No model in the list has quota in %s yet. Quota you do have (limit above 0):\n' "$LOCATION"
            az cognitiveservices usage list -l "$LOCATION" --only-show-errors \
                --query "[?starts_with(name.value, 'OpenAI.') && limit > \`0\`].{quota:name.value, used:currentValue, limit:limit}" \
                -o table 2>/dev/null || true
            die "Model deployment failed for lack of quota. Request quota (guide, step 2), then run again. Everything else will be skipped as already there."
        }
    fi

    # Keyless: the API signs in with its managed identity. No OpenAI key is stored anywhere.
    assign_role "$API_IDENTITY_PRINCIPAL" ServicePrincipal "Cognitive Services OpenAI User" "$OPENAI_ID"
    # You, so `make evals` can call the model with your az login. Still no key.
    local me
    me=$(az ad signed-in-user show --query id -o tsv)
    assign_role "$me" User "Cognitive Services OpenAI User" "$OPENAI_ID"
}

create_container_app() {
    say "Container Apps environment and API"
    if exists az containerapp env show -g "$RG" -n "$ACA_ENV"; then
        skip "$ACA_ENV"
    else
        local law_key
        law_key=$(az monitor log-analytics workspace get-shared-keys -g "$RG" -n "$LAW" --query primarySharedKey -o tsv)
        az containerapp env create -g "$RG" -n "$ACA_ENV" -l "$LOCATION" \
            --logs-destination log-analytics \
            --logs-workspace-id "$LAW_CUSTOMER_ID" --logs-workspace-key "$law_key" -o none
        ok "$ACA_ENV"
    fi

    local appi_conn image port
    appi_conn=$(az monitor app-insights component show -g "$RG" -a "$APPI" --query connectionString -o tsv)

    if exists az containerapp show -g "$RG" -n "$API_APP"; then
        skip "$API_APP (CI deploys new images)"
    else
        # Build the API image in Azure if the repo has the Dockerfile. No local Docker needed.
        # Some subscriptions (free trial credit) cannot run ACR Tasks, so fall back to local
        # Docker, then to a placeholder image that CI replaces on its first deploy.
        image="mcr.microsoft.com/k8se/quickstart:latest"
        port=80
        if [ -f src/ShortlinkAgent.Api/Dockerfile ]; then
            if az acr build -r "$ACR" -t shortlink-api:initial -f src/ShortlinkAgent.Api/Dockerfile . -o none; then
                image="${ACR_LOGIN}/shortlink-api:initial"
                port=8080
            elif command -v docker >/dev/null 2>&1 && az acr login -n "$ACR" >/dev/null 2>&1 \
                && docker build --platform linux/amd64 -t "${ACR_LOGIN}/shortlink-api:initial" -f src/ShortlinkAgent.Api/Dockerfile . \
                && docker push "${ACR_LOGIN}/shortlink-api:initial"; then
                image="${ACR_LOGIN}/shortlink-api:initial"
                port=8080
            fi
        fi
        if [ "$port" = "8080" ]; then
            ok "image built: $image"
        else
            printf '    note: using a placeholder image for now. CI deploys the real one.\n'
        fi

        az containerapp create -g "$RG" -n "$API_APP" --environment "$ACA_ENV" \
            --image "$image" --target-port "$port" --ingress external \
            --user-assigned "$API_IDENTITY_ID" \
            --registry-server "$ACR_LOGIN" --registry-identity "$API_IDENTITY_ID" \
            --min-replicas 1 --max-replicas 2 --cpu 0.25 --memory 0.5Gi \
            --secrets \
                "links-conn=keyvaultref:${KV_URI}secrets/links-connection-string,identityref:${API_IDENTITY_ID}" \
                "cosmos-conn=keyvaultref:${KV_URI}secrets/cosmos-connection-string,identityref:${API_IDENTITY_ID}" \
            --env-vars \
                "ASPNETCORE_ENVIRONMENT=Production" \
                "ShortLinks__PublicBaseUrl=https://${API_HOST}" \
                "ShortLinks__WebOrigins__0=https://${UI_HOST_CF}" \
                "ShortLinks__WebOrigins__1=https://${UI_HOST_VERCEL}" \
                "ConnectionStrings__Links=secretref:links-conn" \
                "Cosmos__ConnectionString=secretref:cosmos-conn" \
                "Cosmos__DatabaseName=${COSMOS_DB}" \
                "Cosmos__ContainerName=${COSMOS_CONTAINER}" \
                "AzureOpenAI__Endpoint=${OPENAI_ENDPOINT}" \
                "AzureOpenAI__Deployment=${OPENAI_DEPLOYMENT}" \
                "AZURE_CLIENT_ID=${API_IDENTITY_CLIENT}" \
                "APPLICATIONINSIGHTS_CONNECTION_STRING=${appi_conn}" \
            -o none
        ok "$API_APP (one replica always on)"
    fi
    API_FQDN=$(az containerapp show -g "$RG" -n "$API_APP" --query properties.configuration.ingress.fqdn -o tsv)
}

create_static_web_app() {
    say "Static Web App $SWA (Free)"
    if exists az staticwebapp show -g "$RG" -n "$SWA"; then
        skip "$SWA"
    else
        az staticwebapp create -g "$RG" -n "$SWA" -l "$LOCATION" --sku Free -o none
        ok "$SWA"
    fi
    SWA_HOST=$(az staticwebapp show -g "$RG" -n "$SWA" --query defaultHostname -o tsv)
}

add_federated_credential() {
    # Reads FEDERATED_NAMES, listed once by create_github_oidc, instead of asking Azure each time.
    local name="$1" subject="$2"
    if printf '%s\n' "$FEDERATED_NAMES" | grep -qx "$name"; then
        skip "federated credential $name"
    else
        az identity federated-credential create -g "$RG" --identity-name "$GH_IDENTITY" -n "$name" \
            --issuer https://token.actions.githubusercontent.com \
            --subject "$subject" \
            --audiences api://AzureADTokenExchange -o none
        ok "federated credential $name ($subject)"
    fi
}

create_github_oidc() {
    say "GitHub Actions sign-in (OIDC, no stored password)"
    # GitHub can name the repo two ways in the token subject: by name
    # (repo:owner/name) or, on newer repos, by name plus immutable ids
    # (repo:owner@ownerId/name@repoId). Trust both, so a rename or a GitHub
    # default change cannot break deploys.
    local owner="${GITHUB_REPO%%/*}" name="${GITHUB_REPO#*/}"
    local by_ids="repo:${owner}@${GITHUB_OWNER_ID}/${name}@${GITHUB_REPO_ID}"
    FEDERATED_NAMES=$(az identity federated-credential list -g "$RG" --identity-name "$GH_IDENTITY" --query '[].name' -o tsv 2>/dev/null || true)
    add_federated_credential "github-${GITHUB_BRANCH}" "repo:${GITHUB_REPO}:ref:refs/heads/${GITHUB_BRANCH}"
    add_federated_credential "github-${GITHUB_BRANCH}-ids" "${by_ids}:ref:refs/heads/${GITHUB_BRANCH}"
    # Deploy jobs that use a GitHub environment sign in with that environment's
    # subject instead of the branch, so they need credentials of their own.
    add_federated_credential "github-env-${GITHUB_ENVIRONMENT}" "repo:${GITHUB_REPO}:environment:${GITHUB_ENVIRONMENT}"
    add_federated_credential "github-env-${GITHUB_ENVIRONMENT}-ids" "${by_ids}:environment:${GITHUB_ENVIRONMENT}"
    local rg_id
    rg_id=$(az group show -n "$RG" --query id -o tsv)
    # Contributor on this one group only, plus push rights on the registry.
    assign_role "$GH_IDENTITY_PRINCIPAL" ServicePrincipal Contributor "$rg_id"
    assign_role "$GH_IDENTITY_PRINCIPAL" ServicePrincipal AcrPush "$ACR_ID"
}

create_budget() {
    say "Budget alert (\$${BUDGET_AMOUNT} a month)"
    if [ -z "${ALERT_EMAIL:-}" ]; then
        printf '    skipped: set ALERT_EMAIL to get budget emails\n'
        return
    fi
    local start body
    start="$(date -u +%Y-%m)-01"
    body=$(cat <<EOF
{
  "properties": {
    "category": "Cost",
    "amount": ${BUDGET_AMOUNT},
    "timeGrain": "Monthly",
    "timePeriod": { "startDate": "${start}T00:00:00Z", "endDate": "2030-12-31T00:00:00Z" },
    "notifications": {
      "actual50":    { "enabled": true, "operator": "GreaterThan", "threshold": 50,  "thresholdType": "Actual",     "contactEmails": ["${ALERT_EMAIL}"] },
      "actual80":    { "enabled": true, "operator": "GreaterThan", "threshold": 80,  "thresholdType": "Actual",     "contactEmails": ["${ALERT_EMAIL}"] },
      "forecast100": { "enabled": true, "operator": "GreaterThan", "threshold": 100, "thresholdType": "Forecasted", "contactEmails": ["${ALERT_EMAIL}"] }
    }
  }
}
EOF
)
    # PUT creates or updates, so this is safe to repeat. The start date is kept if the budget exists.
    if exists az rest --method get --url "https://management.azure.com/subscriptions/${SUB_ID}/resourceGroups/${RG}/providers/Microsoft.Consumption/budgets/${BUDGET}?api-version=2023-05-01"; then
        skip "$BUDGET"
    else
        az rest --method put \
            --url "https://management.azure.com/subscriptions/${SUB_ID}/resourceGroups/${RG}/providers/Microsoft.Consumption/budgets/${BUDGET}?api-version=2023-05-01" \
            --body "$body" -o none
        ok "$BUDGET (emails at 50% and 80% spent, and when the forecast passes 100%)"
    fi
}

# ---------------------------------------------------------------------------
# Phases after the core
# ---------------------------------------------------------------------------
load_existing() {
    # The later phases need what core creates. Check it all first, so a missing piece
    # gives a clear message instead of a raw Azure error.
    exists az group show -n "$RG" \
        || die "Resource group $RG not found. Run the core setup first: ALERT_EMAIL=<you> infra/azure/setup.sh"

    # The four checks run side by side; each writes its name to a file when it is missing.
    local missing="" tmp
    tmp=$(mktemp -d)
    { exists az containerapp env show -g "$RG" -n "$ACA_ENV" || echo "$ACA_ENV" > "$tmp/1"; } &
    { exists az containerapp show -g "$RG" -n "$API_APP" || echo "$API_APP" > "$tmp/2"; } &
    { exists az staticwebapp show -g "$RG" -n "$SWA" || echo "$SWA" > "$tmp/3"; } &
    { exists az identity show -g "$RG" -n "$GH_IDENTITY" || echo "$GH_IDENTITY" > "$tmp/4"; } &
    wait
    missing=$(cat "$tmp"/* 2>/dev/null | tr '\n' ' ' | sed 's/ $//' || true)
    rm -rf "$tmp"
    [ -z "$missing" ] || missing=" $missing"
    if [ -n "$missing" ]; then
        die "Core setup has not finished. Missing in $RG:$missing
Run the core setup again (it skips what already exists): ALERT_EMAIL=<you> infra/azure/setup.sh
If it stops with an error, that error is the one to fix."
    fi

    API_FQDN=$(az containerapp show -g "$RG" -n "$API_APP" --only-show-errors \
        --query properties.configuration.ingress.fqdn -o tsv)
    API_VERIFY=$(az containerapp show -g "$RG" -n "$API_APP" --only-show-errors \
        --query properties.customDomainVerificationId -o tsv)
    SWA_HOST=$(az staticwebapp show -g "$RG" -n "$SWA" --only-show-errors --query defaultHostname -o tsv)
}

print_dns() {
    load_existing
    cat <<EOF

Add these DNS records. Start every Cloudflare record as "DNS only" (grey cloud).
Turn the proxy on (orange cloud) only after 'setup.sh domains' succeeds.

Cloudflare, zone jamey.co
  Type   Name                     Value
  CNAME  ${API_HOST%%.jamey.co}                      ${API_FQDN}
  TXT    asuid.${API_HOST%%.jamey.co}                ${API_VERIFY}
  CNAME  ${UI_HOST_CF%%.jamey.co}          ${SWA_HOST}

Vercel DNS, domain jameymcelveen.com
  Type   Name                     Value
  CNAME  ${UI_HOST_VERCEL%%.jameymcelveen.com}          ${SWA_HOST}

Check them with:
  dig +short CNAME ${API_HOST}
  dig +short TXT asuid.${API_HOST}
  dig +short CNAME ${UI_HOST_CF}
  dig +short CNAME ${UI_HOST_VERCEL}
EOF
}

bind_domains() {
    load_existing

    say "API domain $API_HOST"
    if az containerapp hostname list -g "$RG" -n "$API_APP" --query "[].name" -o tsv 2>/dev/null | grep -qx "$API_HOST"; then
        skip "$API_HOST added"
    else
        az containerapp hostname add -g "$RG" -n "$API_APP" --hostname "$API_HOST" -o none
        ok "$API_HOST added"
    fi

    local binding
    binding=$(az containerapp hostname list -g "$RG" -n "$API_APP" \
        --query "[?name=='${API_HOST}'].bindingType | [0]" -o tsv 2>/dev/null || true)
    if [ "$binding" = "SniEnabled" ]; then
        skip "$API_HOST certificate"
    elif [ -n "$API_CERT_PFX" ]; then
        [ -f "$API_CERT_PFX" ] || die "API_CERT_PFX file not found: $API_CERT_PFX"
        local cert_name="cf-origin-${PREFIX}"
        local have
        have=$(az containerapp env certificate list -g "$RG" -n "$ACA_ENV" \
            --query "[?name=='${cert_name}'] | length(@)" -o tsv 2>/dev/null || echo 0)
        if [ "$have" = "0" ]; then
            az containerapp env certificate upload -g "$RG" -n "$ACA_ENV" \
                --certificate-file "$API_CERT_PFX" --password "$API_CERT_PFX_PASSWORD" \
                --certificate-name "$cert_name" -o none
        fi
        az containerapp hostname bind -g "$RG" -n "$API_APP" --hostname "$API_HOST" \
            --environment "$ACA_ENV" --certificate "$cert_name" -o none
        ok "$API_HOST bound to the Cloudflare origin certificate"
    else
        az containerapp hostname bind -g "$RG" -n "$API_APP" --hostname "$API_HOST" \
            --environment "$ACA_ENV" --validation-method CNAME -o none
        ok "$API_HOST bound to a free managed certificate (can take a few minutes)"
    fi

    local host
    for host in "$UI_HOST_CF" "$UI_HOST_VERCEL"; do
        say "UI domain $host"
        if az staticwebapp hostname list -g "$RG" -n "$SWA" --query "[].[name, domainName]" -o tsv 2>/dev/null \
            | tr '\t' '\n' | grep -qx "$host"; then
            skip "$host"
        else
            az staticwebapp hostname set -g "$RG" -n "$SWA" --hostname "$host" -o none
            ok "$host (certificate is issued by Azure, can take up to an hour)"
        fi
    done
}

lockdown() {
    load_existing
    say "Allow only Cloudflare to reach the API"
    command -v curl >/dev/null 2>&1 || die "curl not found"
    local ranges i=0 cidr
    ranges=$(curl -fsS https://www.cloudflare.com/ips-v4) || die "Could not download Cloudflare's address list"
    for cidr in $ranges; do
        i=$((i + 1))
        az containerapp ingress access-restriction set -g "$RG" -n "$API_APP" \
            --rule-name "cloudflare-$i" --ip-address "$cidr" --action Allow \
            --description "Cloudflare edge" -o none
    done
    ok "$i Cloudflare ranges allowed. Everything else, including ${API_FQDN}, is refused."
    printf '    To undo: az containerapp ingress access-restriction list -g %s -n %s, then remove each rule.\n' "$RG" "$API_APP"
}

print_outputs() {
    # Values for GitHub repository variables. None of these are secrets.
    load_existing
    cat <<EOF

GitHub repository variables (Settings > Secrets and variables > Actions > Variables):
  AZURE_CLIENT_ID        $(az identity show -g "$RG" -n "$GH_IDENTITY" --query clientId -o tsv)
  AZURE_TENANT_ID        $TENANT_ID
  AZURE_SUBSCRIPTION_ID  $SUB_ID
  AZURE_RESOURCE_GROUP   $RG
  ACR_NAME               $ACR
  API_APP_NAME           $API_APP

The one real secret, the Static Web Apps deploy token, goes straight to GitHub
without showing on screen (needs the GitHub CLI):
  az staticwebapp secrets list -g $RG -n $SWA --query properties.apiKey -o tsv \\
    | gh secret set AZURE_STATIC_WEB_APPS_API_TOKEN --repo $GITHUB_REPO

Default addresses, before custom domains:
  API  https://${API_FQDN}/health
  UI   https://${SWA_HOST}
EOF
}

# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------
main() {
    local phase="${1:-core}"
    load_context
    case "$phase" in
        core)
            show_plan
            register_providers
            create_group
            create_monitoring
            create_identities
            create_registry
            create_keyvault
            create_sql
            create_cosmos
            create_openai
            create_container_app
            create_static_web_app
            create_github_oidc
            create_budget
            print_outputs
            printf '\nNext: infra/azure/setup.sh dns\n'
            ;;
        dns) print_dns ;;
        domains) bind_domains ;;
        lockdown) lockdown ;;
        outputs) print_outputs ;;
        oidc)
            # Only the GitHub Actions sign-in: identities, registry and trust. Seconds, not minutes.
            exists az identity show -g "$RG" -n "$GH_IDENTITY" \
                || die "$GH_IDENTITY not found. Run the core setup first: ALERT_EMAIL=<you> infra/azure/setup.sh"
            GH_IDENTITY_PRINCIPAL=$(az identity show -g "$RG" -n "$GH_IDENTITY" --query principalId -o tsv)
            ACR_ID=$(az acr show -g "$RG" -n "$ACR" --query id -o tsv)
            create_github_oidc
            ;;
        *) die "Unknown phase '$phase'. Use core, dns, domains, lockdown, outputs or oidc." ;;
    esac
}

main "$@"

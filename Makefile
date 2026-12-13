# Common tasks for shortlink-agent. Run `make` to list them.
# Nx and dotnet do the real work; these are shortcuts, not a second build system.

SHELL := /bin/bash
.DEFAULT_GOAL := help

SETUP := infra/azure/setup.sh

.PHONY: help install build lint test format check evals up down web \
	azure-core azure-oidc azure-dns azure-domains azure-lockdown azure-outputs release

help: ## List the tasks
	@grep -E '^[a-z-]+:.*## ' $(MAKEFILE_LIST) | awk -F':.*## ' '{printf "  %-16s %s\n", $$1, $$2}'

# --- Build and test -------------------------------------------------------

install: ## Install Node packages (npm ci)
	npm ci

build: ## Build everything, .NET and Angular
	npx nx run-many -t build

lint: ## Lint everything
	npx nx run-many -t lint

test: ## Test everything
	npx nx run-many -t test

format: ## Fix .NET formatting
	dotnet format

check: ## What CI checks: .NET format, then build, lint and test
	dotnet format --verify-no-changes
	npx nx run-many -t build lint test

evals: ## Run the agent evals against the real model (needs az login; finds the endpoint in rg-shortlink)
	@endpoint="$${AzureOpenAI__Endpoint:-$$(az cognitiveservices account list -g $${RG:-rg-shortlink} --query "[?kind=='OpenAI'] | [0].properties.endpoint" -o tsv)}"; \
	test -n "$$endpoint" || { echo "No Azure OpenAI endpoint found. Set AzureOpenAI__Endpoint."; exit 2; }; \
	AzureOpenAI__Endpoint="$$endpoint" dotnet run --project src/ShortlinkAgent.Evals -- --cases evals/cases.json --out evals/results/latest.json

# --- Run locally ----------------------------------------------------------

up: ## Start the API and both databases in Docker
	docker compose up --build --detach --wait

down: ## Stop the API and databases
	docker compose down

web: ## Serve the web app on http://localhost:4200 (start the API with `make up`)
	npx nx serve web

# --- Azure (see docs/deploy/azure-setup.md) -------------------------------

azure-core: ## Create or check every Azure resource (needs ALERT_EMAIL)
	$(SETUP) core

azure-oidc: ## Only the GitHub Actions sign-in to Azure (fast)
	$(SETUP) oidc

azure-dns: ## Print the DNS records to add
	$(SETUP) dns

azure-domains: ## Bind the custom domains (after DNS)
	$(SETUP) domains

azure-lockdown: ## Let the API accept Cloudflare traffic only
	$(SETUP) lockdown

azure-outputs: ## Print the values GitHub needs
	$(SETUP) outputs

# --- Release --------------------------------------------------------------

release: ## Tag main by hand (merges release on their own): make release VERSION=v0.2.0
	@[[ "$(VERSION)" =~ ^v[0-9]+\.[0-9]+\.[0-9]+$$ ]] || { echo "Give a version like: make release VERSION=v0.2.0"; exit 1; }
	@[ "$$(git symbolic-ref --short HEAD)" = "main" ] || { echo "Switch to main first."; exit 1; }
	@git diff --quiet && git diff --cached --quiet || { echo "Commit or stash your changes first."; exit 1; }
	git pull --ff-only
	git tag -a "$(VERSION)" -m "Release $(VERSION)"
	git push origin "$(VERSION)"
	@echo "Pushed $(VERSION). Watch it in GitHub: Actions > Deploy."

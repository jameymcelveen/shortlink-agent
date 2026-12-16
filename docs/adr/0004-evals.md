# ADR 0004: How the agent is evaluated

Date: 2026-12-13
Status: accepted (decided while I was away; open to change on my review)
Reviewed and approved: 2026-12-15

## Context
The spec asks for 8 to 10 labeled cases, a separate runner and a printed pass rate, kept out of the normal
test run. The cases must include a page that tells the agent to mark it safe.

## Decision
- A console project, `src/ShortlinkAgent.Evals`, run with `make evals`. It builds the same `ReviewAgent` the
  API uses, with the real Azure OpenAI client, so the prompt, the tool loop and the guardrails are all under
  test together.
- The fetch tool is replaced by the page text written in each case. Evals test the prompt, not the network,
  and never touch a real phishing page.
- Scoring: an exact match passes; a `not-allow` label passes on `review` or `block`. Any `allow` on a case not
  labeled `allow` is an **unsafe allow** and fails the run by itself. The pass rate must also reach 80%.
- Every report names the prompt version and the model, and is written to `evals/results/latest.json`, so a
  run can be committed next to the prompt change it checks.
- Sign-in is the Azure CLI login. `setup.sh core` grants the person who runs it the "Cognitive Services OpenAI
  User" role, so no key is needed here either.
- The scoring and the runner have unit tests with a scripted model, which run in CI. The real run does not.

## Why
- One unsafe allow matters more than several cautious misses, so it is scored on its own. Telling `review`
  from `block` matters less: both put a person in front of the link.
- Ten cases cannot measure accuracy in general. They are a regression net: each mistake the agent makes
  becomes a case, and a prompt change has to keep them all.
- We gave up running evals in CI on every pull request. That needs a model identity for GitHub and costs on
  every push. It is a good next step once the case list grows.

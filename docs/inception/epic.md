# Epic: trusted short links for donor messages

> **An illustrative engagement.** The food bank and the people named here are invented. I wrote this after the build to show what a product manager would bring to the team. See [README.md](README.md).

| | |
| --- | --- |
| Epic | EPIC-01 |
| Client | Riverside Community Food Bank (invented), a mid-size food bank with three people on its digital team |
| Requested by | Dana, digital director |
| Written by | Product manager, McElveen Consulting |
| Status | Approved by stakeholders, inception day 2 |

## The story

> As a nonprofit communications lead, I want short, branded links that an AI agent checks before they go live, with a person approving anything risky, so that donors trust every link we send and I can see what they click, without hiring a security team.

## What Dana told us

- Year-end giving runs on texts and emails, and the links in them are long and ugly. They break in some phones and look like spam.
- Volunteers paste links in from everywhere. Some go to the wrong page, and nobody notices until a donor writes in.
- Last spring a spoofed "donate here" link, with a name close to ours, fooled real donors. Getting their trust back took months.
- We are three people. There is no security team and there will not be one.
- We need to know which messages work, so we can stop sending the ones that do not.

## Outcomes we will measure

1. Every link in a campaign is short, readable and on our own domain.
2. No link an agent thinks is risky goes live until a person on the team says yes.
3. For each link we can see how many people clicked it and when.
4. A link shared in a text message or Slack shows a proper preview, not a bare address.
5. Running it costs less than a streaming subscription each month.

## In scope

- Shorten a link and get a short code back.
- An AI agent reads the page behind each link and gives a verdict: allow, review or block, with a reason.
- A person approves or rejects anything that is not a clear allow.
- Click counts and recent clicks for each link.
- A web page the team can use without training, accessible to everyone on it.

## Out of scope

- Donor accounts, sign-in for the public, billing.
- Connecting to the CRM. A later epic, once this one proves itself.
- An agent that acts on its own. The agent advises; a person decides.

## Constraints

- The client's IT partner runs .NET, SQL Server and Azure, and its web apps follow Blackbaud's SKY UX, so the build should too.
- About $10 to $30 a month to host.
- Donors are in the United States.
- No secrets in code, and no stored cloud keys.

## Risks and assumptions

- Assumption: a small model can tell a suspicious page from a normal one well enough to be a useful first reviewer. We will measure this, not assume it.
- Risk: the agent fetches pages from the internet, which an attacker could aim at internal addresses. It needs a guard.
- Risk: a page could try to talk the agent into approving it. The agent must not obey page text.

## Sign-off

| Who | Role | Decision |
| --- | --- | --- |
| Executive director | Sponsor, owns the budget | Approved, inception day 2 |
| Dana | Digital director, owns donor messaging | Approved, inception day 2 |
| Product manager | McElveen Consulting | Hands off to the product owner for refinement |

Next: [refinement notes](refinement-notes.md).

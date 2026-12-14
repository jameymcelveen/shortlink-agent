# Refinement notes: EPIC-01, trusted short links

> **An illustrative engagement.** The people here are invented and these notes were written after the build. The decisions in them are the real ones in [SPEC.md](../../SPEC.md). See [README.md](README.md).

| | |
| --- | --- |
| Input | [The approved epic](epic.md) |
| Led by | Product owner |
| With | Two developers, a designer and QA. The product manager joined to answer for the client |
| Output | Decisions, acceptance criteria and a slice order, which became [the brief](../../SPEC.md) |
| Approved by | Product owner and product manager, inception day 3 |

## Questions the team asked, and the answers

| # | Question | Answer | Where it lives now |
| --- | --- | --- | --- |
| 1 | What does "risky" mean to the agent? | Three verdicts: allow, review, block. Only allow goes live on its own. | SPEC.md, slice 2 |
| 2 | Who approves a risky link? | The person who made it, and nobody else. Visitors are tracked with an anonymous creator token, not an account. | SPEC.md, link ownership |
| 3 | Can a short code spell something rude? | No. Codes use consonants only, plus a blocklist, from a cryptographic random generator. | SPEC.md, slice 1 |
| 4 | The agent fetches any URL. Can someone aim it at our network? | Every fetch goes through an SSRF guard: no private or loopback addresses, a timeout and a size cap. | SPEC.md, slice 1 and 2 |
| 5 | What if a page tells the agent to mark it safe? | The agent treats page text as data, never as instructions, and an eval case proves it. | SPEC.md, slice 3 |
| 6 | How do we keep the model bill small? | Rate limits per address and a daily cap on model calls. US traffic only, blocked at the edge. | SPEC.md, hosting |
| 7 | How do we know the agent is any good? | Labeled eval cases with a printed pass rate, run apart from the normal tests. | SPEC.md, slice 3 |
| 8 | Do donors need accounts? | No. Nobody signs in to use it. | SPEC.md, non-goals |
| 9 | How long do links last? | Visitor links expire after 7 days. | SPEC.md, link ownership |
| 10 | Will links look right in a text message? | Yes, through Open Graph tags on the short link. | SPEC.md, hosting |

## Acceptance criteria

Written the way the PO will check them. Each one becomes a Gherkin scenario in features/.

- Given a valid public URL, when I shorten it, then I get a 7-character code and a short URL.
- Given a short link, when someone opens it, then they are redirected and the click is counted.
- Given a private or loopback address, when I try to shorten it, then it is refused before anything is fetched.
- Given the agent says review or block, when the link is created, then it waits until a person approves it.
- Given a page that tells the agent to approve it, when the agent reviews it, then the verdict is not allow.
- Given too many requests from one address, when the limit is reached, then further requests are refused politely.

## Slice order

1. Core service: shorten, redirect, count clicks, the SSRF guard, rate limits.
2. The agent: one tool, a structured verdict and the human gate.
3. Evals and polish: labeled cases, the injection case, the README and decision notes.

Each slice is one pull request, and each one is something Dana could try on her phone.

## Parked for later

- Connecting to the CRM (a later epic).
- A personal shortener for the team's own links, with sign-in for staff only.

## Definition of ready

- [x] The epic is signed off by the stakeholders.
- [x] Every question above has an answer or is parked.
- [x] Acceptance criteria are written for slice 1.
- [x] The team agrees slice 1 fits in a day.

Next: [the brief](../../SPEC.md), then [the plan](../../specs/001-core-service/plan.md) and [the features](../../features/links.feature).

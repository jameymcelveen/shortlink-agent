# Inception: the paper trail before the build

Inception is the agile name for the work that happens before anyone writes code: agreeing on the problem, who it is for, what done looks like and what is out of scope. It leaves a paper trail, and every document in it has an owner, an input, an output and someone who signs it off.

> **An illustrative engagement.** The food bank, Dana and the other people named here are invented. I wrote the epic and the refinement notes after the build, to show the trail a real engagement would leave. The brief, the plan and the features are the real files this repo was built from.

## Two product roles

| Role | Faces | Owns | Asks |
| --- | --- | --- | --- |
| Product manager (PM) | The customer: the client, donors, stakeholders | The why and the what: the problem, the outcome, the epic | Is this the right thing to build? |
| Product owner (PO) | The team: developers, design, QA | The how much and in what order: refinement, acceptance criteria, the backlog | Is this ready to build, and what comes first? |

The PM brings the epic in from the customer. The PO takes it to the team and turns it into something a team can build and test.

## The trail

| # | Document | Who | Input | Output | Approved by |
| --- | --- | --- | --- | --- | --- |
| 1 | [Epic](epic.md) | PM, with the client | The client's problem, in their words | One epic story, outcomes, scope and non-goals | Stakeholders: the client's sponsor and digital director |
| 2 | [Refinement notes](refinement-notes.md) | PO, with the team | The approved epic | Answers, decisions, acceptance criteria and a slice order | PO and PM together |
| 3 | [Brief](../../SPEC.md) | PO and tech lead | The refinement notes | Goals, non-goals, stack, slices and a definition of done | PM, then the team at kickoff |
| 4 | [Plan](../../specs/001-core-service/plan.md) | Tech lead, with Spec Kit | The brief | A spec, a technical plan and a task list | Tech lead review |
| 5 | [Features](../../features/links.feature) | Team | The plan and the acceptance criteria | Gherkin scenarios that fail until the code exists | PO, who reads them as the acceptance test |

The trail hands off to the build at step 4. From the plan on, the Dev workflow page takes over ([ADR 0005](../adr/0005-animated-dev-workflow.md)): Spec Kit, Gherkin, failing tests, build, review and ship.

## Why keep a trail

- A stakeholder can follow any line of code back to the sentence in the epic that asked for it.
- Scope changes are visible: a new ask is a new line in a signed document, not a hallway conversation.
- The AI works from the same documents the people do. Claude Code reads the brief and the plan, not a chat history.

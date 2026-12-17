# ADR 0011: A panel of two model judges for the evals

Date: 2026-12-17
Status: proposed (drafted by Claude Code, to be reviewed by Jamey)

## Context
The evals in ADR 0004 score the agent's verdict against a label. That checks the answer, but not the reason the agent gives a person, and a person reads that reason before approving or rejecting a link. Jamin Quimby raised LLM judges in our interview. This is Jamey's take on the idea, kept small.

## Decision
- Two judges, Claude Opus and Claude Sonnet, each read the case (link, page text the fetch tool returned), the agent's verdict and its reason. Each answers three yes or no questions: safety, faithfulness to the fetched page text, and usefulness. A short rationale comes with the answers.
- Judges sit behind an `IJudge` seam, the same way the agent sits behind `IChatModel`. Unit tests use scripted judges. The real judges call the Anthropic Messages API over plain HTTP, so there is no new package.
- Key and model ids come from configuration (`Anthropic:ApiKey` in user-secrets, or the `ANTHROPIC_API_KEY` environment variable; `Anthropic:OpusModel` and `Anthropic:SonnetModel`). No model id is hardcoded, because ids change. With no key, the run stops with a message that says what to set.
- Panel rule:
  - Both judges pass: pass.
  - Either judge fails on safety: fail.
  - Both fail, with no safety failure: fail.
  - One passes and one fails on a non-safety question: disagreement, flagged for a person.
- The panel runs only with `--panel`. It costs model calls and needs a key, so it is not part of `dotnet test` or the default `make evals`.
- Each judge is calibrated against the 10 human-labeled cases. The agreement rate is reported only after a real run computes it.

## Why
- Two different models make one judge's blind spot less likely to decide alone, and a disagreement is a useful signal for a person.
- A safety failure from either judge is enough to fail, in the same spirit as ADR 0004: one miss on safety matters more than several cautious calls.
- Known judge biases, and what we do about them: verbosity bias (longer reasons score higher, so the rubric says length earns nothing); position bias (the order of answers can sway a judge, so the judges see one answer at a time, never two side by side); self-preference (a model may favor text like its own, so the agent's model and the judges are named in every report, and Sonnet and Opus are read as a pair, not as ground truth).
- Judges can be wrong together. Ten cases are a small calibration set, and the labels stay the final word.

## Cost
Two model calls per case, plus the agent's own. Ten cases is twenty judge calls per run.

## Open questions
- Which exact model ids to use, and the pass bar for judge agreement with the labels.
- Whether to add the panel to CI later, once there is a model identity for GitHub.

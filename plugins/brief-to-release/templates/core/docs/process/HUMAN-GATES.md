# Human gates

Where a person must look before the work moves on. The AI proposes. {{OWNER}} decides.

1. **Scope.** Any change to SPEC.md or the non-goals needs {{OWNER}}'s yes.
2. **Each slice.** {{OWNER}} reads the diff and runs the tests before a slice is committed as done.
3. **Dependencies.** New packages need a one-line reason and {{OWNER}}'s yes.
4. **Secrets and network.** The AI never reads .env files, never prints keys, and never calls outside services the spec does not name.
5. **Agent behavior.** If the project has an AI agent, any prompt change reruns its evals, and the pass rate is shown before merge.
6. **README claims.** {{OWNER}} checks every sentence is true before it ships.
7. **Releases.** A merge to main ships on its own once CI passes. {{OWNER}} holds one back with the `release:skip` label, and can make the `production` environment wait for approval.

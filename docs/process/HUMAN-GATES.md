# Human gates

Where a person must look before the work moves on. The AI proposes. The owner decides.

1. **Scope.** Any change to SPEC.md or the non-goals needs the owner's yes.
2. **Each slice.** The owner reads the diff and runs the tests before a slice is committed as done.
3. **Dependencies.** New packages need a one-line reason and the owner's yes.
4. **Secrets and network.** The AI never reads .env files, never prints keys, and never calls outside services except the model API configured for the agent.
5. **Agent behavior.** Any prompt change reruns the evals, and the pass rate is shown to the owner before merge.
6. **README claims.** The owner checks every sentence is true before it ships.
7. **Releases.** A merge to main ships on its own once CI passes. The owner holds one back with the `release:skip` label, and can make the `production` environment wait for his approval.

In the product itself, the same rule applies: the agent never publishes a risky link on its own.

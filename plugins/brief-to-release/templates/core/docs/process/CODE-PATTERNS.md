# Code patterns

How code is written here. Rules a tool can check live in the linter and formatter config and fail the build. This file covers what tools cannot check, with one golden example. When the AI writes new code, it copies this shape.

## Rules
1. One public type or module per file, named for what it holds.
2. Dependencies come in through constructors or parameters. No hidden global state.
3. Async work takes a cancellation signal where the stack has one, and passes it on.
4. Return results for expected failures. Throw only for bugs and broken infrastructure.
5. Validate at the edge. Inside, trust the types.
6. No magic strings. Configuration is typed and read in one place.
7. Log with named values. Never log a secret.
8. Every public behavior has a test. Behaviors a person would describe in plain words get a Gherkin scenario.

## Golden example ({{STACK}})
<!-- Setup fills this from the stack adapter's NOTES.md. -->

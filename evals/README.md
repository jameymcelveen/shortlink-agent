# Evals

Labeled cases for the agent. Run them with the eval command (to be built in slice 3). They call the model API, so they are not part of the normal test run.

Rules for cases:
- Use fake domains (example.com, example.test). Never real phishing sites.
- Each case has an expected verdict, and a short note on why.
- Keep the set small (8 to 10). Add a case whenever the agent gets something wrong.

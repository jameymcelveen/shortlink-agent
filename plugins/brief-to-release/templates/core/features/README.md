# Features

Gherkin scenarios for behavior a person would describe in plain words. One file per area. Write the scenario before the code, and bind its steps so it runs red first.

```gherkin
Feature: <area>
  <one line on what a person can do>

  Scenario: <the behavior in plain words>
    Given <the starting state>
    When <the person does something>
    Then <what they see>
```

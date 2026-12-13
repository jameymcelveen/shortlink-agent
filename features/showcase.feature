@web
Feature: Showcase web app
  A reviewer can see and try every skill this project shows, from one SKY UX app.
  The runner for these scenarios is chosen in slice 4 (see tasks/BACKLOG.md).

  Scenario: Every page is one tab away
    When I open the web app
    Then I see a tab for each showcase page
    And each tab has its own address I can share

  Scenario: Overview starts me somewhere useful
    Given 2 links are waiting for review
    When I open the Overview tab
    Then "Review 2 pending links" is listed under needs attention
    And I can shorten a link, run a security demo or start the tour from there

  Scenario: Call the live API from the explorer
    When I open the API explorer
    And I send the example request for "POST /links"
    Then I see the status, headers, body and timing of the real response
    And I see the matching curl command

  Scenario: Watch the SSRF guard refuse a private address
    When I run the SSRF demo on the Security demos tab
    Then the API refuses "http://169.254.169.254/"
    And the page explains why in one or two sentences

  Scenario: Watch the agent work live
    Given I started an agent review from the API explorer
    When I open the Agent trace tab
    Then I see each step of the run appear as it happens
    And the final verdict shows its reason

  Scenario: A person decides on a risky link
    Given a run with the verdict "review" is open in the trace
    When I approve it
    Then the link is live
    And the next pending run opens

  Scenario: The evals page shows the agent's report card
    When I open the Evals tab
    Then I see the latest pass rate with its prompt version and model
    And I see latency, token use and model calls left today

  Scenario: The tour respects reduced motion
    Given my system asks for reduced motion
    When I open the Architecture tab
    Then the diagram shows every step without animating

  Scenario: The slides explain how a short link works
    When I open the slides
    And I move to the slide "How a short link works"
    Then it walks through create, store, share, click, redirect and count

  Scenario: Pages pass automated accessibility checks
    When each showcase page renders
    Then it has no automated accessibility violations

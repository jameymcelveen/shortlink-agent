@web
Feature: Showcase web app
  A reviewer can see and try every skill this project shows, from one SKY UX app.
  The runner for these scenarios is chosen in slice 4 (see tasks/BACKLOG.md).

  Scenario: Every page is one tab away
    When I open the web app
    Then I see a tab for each showcase page
    And each tab has its own address I can share

  Scenario: Home leads straight to the shortener
    When I open the web app
    Then I land on the Home page
    And the hero card offers to shorten a link
    And there is a card for every other showcase page

  Scenario: Shorten a link from the hero card
    Given I am on the Home page
    When I enter "https://example.org/annual-giving" in the hero card and choose Shorten it
    Then I am on the Overview tab
    And I see my new short link and its review status

  Scenario: How it's built groups the process pages
    When I open the How it's built tab
    Then I see vertical tabs for Inception, Dev workflow, Claude Code, and Practices and CI
    And Inception is the tab that opens first

  Scenario: Follow the paper trail from epic to brief
    Given I am on the Inception page
    Then I see the epic, the refinement notes, the brief, the plan and the features, in that order
    And each one says who wrote it, what went in, what came out and who approved it
    And each one links to the real file in the repo
    And the plan and the features are marked as handed off to the Dev workflow
    And the page says the engagement is illustrative

  Scenario: Tell the product manager from the product owner
    Given I am on the Inception page
    Then I see that the product manager faces the customer
    And the product owner faces the team

  Scenario: Step through the dev workflow
    Given I am on the Dev workflow
    When I step to "Gherkin"
    Then I see a real scenario from features/links.feature
    And the Gherkin tool shows as live

  Scenario: Walk through the Claude Code setup
    Given I am on the Claude Code page
    When I step to "Reviewer sub-agent"
    Then I see the real file .claude/agents/reviewer.md
    And a link to the whole file on GitHub
    And the steps before it show as done

  Scenario: See the gates between a change and production
    When I open Practices and CI
    Then I see the pull request gates and the release gates in order
    And the stages where a person decides are marked
    And every practice links to the file that enforces it

  Scenario: The metro map draws from data
    Given a map file with 9 stations and 4 lines
    When the Architecture tab renders it
    Then every station sits on its own tile
    And no label covers an icon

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

  Scenario: The guided tour is offered on the first visit
    Given I have never opened the web app in this browser
    When I open the web app
    Then a note under the header offers the guided tour
    And once I dismiss it, it stays dismissed on my next visit

  Scenario: The guided tour checks off each stop I visit
    Given I open the guided tour from the header
    Then I see a waterfall checklist of every stop worth seeing
    And each stop says why it matters and offers to take me there
    When I visit the Security demos page
    Then the Security demos stop is checked off
    And the checklist is still checked off after I reload the page

  Scenario: Start the guided tour over
    Given I have visited some of the tour's stops
    When I choose Start over in the guided tour
    Then no stop is checked off

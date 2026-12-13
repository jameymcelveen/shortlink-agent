@extension
Feature: Shorten this page from the browser
  A person shortens the page they are reading without leaving it. The review agent checks the page first,
  and a risky link only goes live when the person approves it.
  These scenarios run as Vitest specs in apps/chrome-extension (shorten.spec.ts and popup-view.spec.ts).

  Scenario: Shorten an ordinary page
    Given I am reading "https://example.org/annual-giving"
    When I open the ShortLink Agent extension
    Then the agent reviews the page
    And the short link is live
    And the short link is on my clipboard

  Scenario: A risky page waits for me
    Given the agent asks for a person to review my page
    When I open the ShortLink Agent extension
    Then I see the agent's reason
    And nothing is copied yet
    When I choose Approve
    Then the short link is live
    And the short link is on my clipboard

  Scenario: I reject a risky page
    Given the agent asks for a person to review my page
    When I choose Reject
    Then the link is rejected
    And nothing is copied

  Scenario: Pages that cannot be shortened
    Given I am on a browser page such as "chrome://settings"
    When I open the ShortLink Agent extension
    Then I am told only web pages can be shortened
    And the extension does not call the API

  Scenario: Too many reviews
    Given I have asked for too many reviews this minute
    When I open the ShortLink Agent extension
    Then I am told when I can try again

Feature: Sharing short links
  Short links live at lnk.jamey.co and look right when pasted into a text message or Slack.

  Scenario: A link preview bot follows a live link
    Given a live link exists for "https://example.com/page"
    When a link preview bot opens its short URL
    Then it is redirected to "https://example.com/page"
    And its click count is 0

  Scenario: A pending link shows a preview card instead of redirecting
    Given a pending link exists
    When a link preview bot opens its short URL
    Then it gets a page with an Open Graph title of "Link waiting for review"
    And it is not redirected

  Scenario: A blocked link never unfurls its destination
    Given a blocked link exists for "https://example.test/login-verify"
    When a link preview bot opens its short URL
    Then the page does not mention "example.test"

  Scenario: Agent reviews have a tighter limit than link creation
    Given the agent review limit is 5 per minute for one address
    When one address asks for 6 agent reviews within a minute
    Then the sixth request is refused with status 429
    And the response says when to try again

  Scenario: Model calls stop at the daily cap
    Given today's model call cap has been reached
    When I create a link with review enabled
    Then the link is pending
    And the response says the agent is resting until tomorrow

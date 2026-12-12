Feature: Short links
  A person can turn a long URL into a short one and be redirected later.

  Scenario: Create a short link
    When I create a link for "https://example.com/some/long/path"
    Then I get a short code of 7 characters
    And the code contains only characters from the allowed alphabet

  Scenario: A code can never spell a word
    When I create 1000 links
    Then no code contains a vowel
    And no code contains a blocked substring

  Scenario: Redirect and count the click
    Given a link exists for "https://example.com/page"
    When I open its short URL
    Then I am redirected to "https://example.com/page"
    And its click count is 1

  Scenario Outline: Reject unsafe or invalid URLs
    When I create a link for "<url>"
    Then the request is rejected with a clear error

    Examples:
      | url                          |
      | http://localhost/admin       |
      | http://127.0.0.1/            |
      | http://10.0.0.5/internal     |
      | ftp://example.com/file       |
      | not a url                    |

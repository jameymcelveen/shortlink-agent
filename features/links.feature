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
    And its recent clicks include that visit

  Scenario: An unknown code is not found
    When I open the short URL for a code that does not exist
    Then I get a clear "not found" error

  Scenario Outline: Reject unsafe or invalid URLs
    When I create a link for "<url>"
    Then the request is rejected with a clear error

    Examples:
      | url                          |
      | http://localhost/admin       |
      | http://127.0.0.1/            |
      | http://10.0.0.5/internal     |
      | http://169.254.169.254/      |
      | http://2130706433/           |
      | http://[::1]/                |
      | http://[::ffff:10.0.0.5]/    |
      | ftp://example.com/file       |
      | not a url                    |

  Scenario: Reject a URL that is too long
    When I create a link for a URL of 2049 characters
    Then the request is rejected with a clear error

  Scenario: Too many requests from one address
    Given the limit is 3 requests per minute
    When I send 4 requests
    Then the last request is refused with a clear "too many requests" error

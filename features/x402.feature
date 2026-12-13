Feature: Pay per call with x402
  An AI agent with a wallet can pay for a short link with x402, the HTTP 402
  payment protocol, without an account. This demo runs on the Base Sepolia
  testnet with a simulated facilitator, so no real money ever moves.

  Scenario: An unpaid call gets a payment challenge
    When an agent asks for a paid link to "https://example.com/paid" without paying
    Then the response status is 402
    And the PAYMENT-REQUIRED header asks for the exact scheme on network "eip155:84532"
    And the challenge names the configured price, asset and payee

  Scenario: A valid payment creates the link and is settled
    When an agent pays the quoted price and asks for a paid link to "https://example.com/paid"
    Then the response status is 201
    And the PAYMENT-RESPONSE header shows a settled payment from the agent's wallet
    And the paid link redirects to "https://example.com/paid"

  Scenario: The same payment cannot be spent twice
    Given an agent has paid for a link to "https://example.com/once"
    When the agent sends the same payment again for "https://example.com/twice"
    Then the response status is 402
    And the challenge explains the payment was already used

  Scenario: An underpayment is refused and nothing is created
    When an agent pays less than the quoted price for a link to "https://example.com/cheap"
    Then the response status is 402
    And the challenge explains the amount does not match
    And no link was created

  Scenario: A payment that has expired is refused
    Given an agent signed a payment that is no longer valid
    When the agent asks for a paid link to "https://example.com/late" with that payment
    Then the response status is 402
    And the challenge explains the payment has expired

  Scenario: A failed request is never charged
    When an agent pays the quoted price and asks for a paid link to "http://169.254.169.254/"
    Then the response status is 400
    And no payment was settled
    And the same payment still works for "https://example.com/retry"

  Scenario: A payment header that cannot be read is a bad request
    When an agent sends a payment header that is not base64 JSON
    Then the response status is 400

  Scenario: A link that waits for a person is not charged
    Given the agent returns the verdict "review" for "https://example.com/risky"
    When an agent pays the quoted price and asks for a reviewed paid link to "https://example.com/risky"
    Then the response status is 201
    And no payment was settled

# Change #006 · A print-friendly portfolio
# Proposed by Claude from Yusuf's sanitized requirements (intent.md).

Feature: Print the portfolio or save it as a PDF

  Scenario Outline: The document is complete in every state
    Given I open the home page and leave it in the state "<state>"
    When I save it as a PDF on <paper>
    Then it has exactly two pages
    And the contact details follow the headline on page one
    And it lists all ten jobs from the newest to the oldest and both degrees
    And it contains no controls, photographs or ADR references

    Examples:
      | state                                       | paper     |
      | fresh page                                  | A4        |
      | fresh page                                  | US Letter |
      | open role, filtered decisions, another case | A4        |
      | open role, filtered decisions, another case | US Letter |
      | machine view                                | A4        |
      | machine view                                | US Letter |

  Scenario: The links work
    Given I saved the home page as a PDF
    When I select the email address, LinkedIn or the website address
    Then the matching target opens

  Scenario: The screen stays the same
    When I open the home page in the browser
    Then it looks the same as before this change
    And the career still shows the "See ADR" references

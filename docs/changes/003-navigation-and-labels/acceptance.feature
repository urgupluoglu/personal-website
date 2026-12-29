# Change #003 · Logo link, first stage and Contact label
# Proposed by Claude from Yusuf's sanitized requirements (intent.md).

Feature: Navigation and labels behave as a visitor expects

  Scenario: The logo goes to the top
    Given I have scrolled down the page
    When I select the logo or "Back to top"
    Then the page scrolls to its very top

  Scenario: A case study starts at its first stage
    Given I open "Flow a Change"
    When I look at either case study for the first time
    Then stage 01 Intent is open

  Scenario: The section labels look the same
    Given I read the page from section 01 to 06
    When I reach the Contact section
    Then the label "06 · Contact" has the same font, size and spacing as the other section labels
    And it has the same color as the other labels on a light background

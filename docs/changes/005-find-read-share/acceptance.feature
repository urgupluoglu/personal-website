# Change #005 · Easier to find, read and share
# Proposed by Claude from Yusuf's sanitized requirements (intent.md).

Feature: Easier to find, read and share

  Scenario: The career is easy to find on a small phone
    Given I open the home page at a width of 320 px
    Then I can read "Experience" in the navigation without scrolling the strip
    When I follow it with the keyboard
    Then I see the title of the career section below the header
    And "Experience" is marked as the active section

  Scenario: The Email button stays off an open role
    Given I open a career role on a phone in portrait or landscape
    Then the Email button is hidden while the role is on screen
    And it can't receive keyboard focus
    When I scroll to the next section or close the role
    Then the Email button is back

  Scenario: The social preview shows the current address
    When a service reads the preview image of the home page
    Then the image shows urgupluoglu.com and is 1200 by 630 pixels
    And the previous image address still works

  Scenario: A split value is caught
    Given a role or a degree in the machine view contains an unquoted comma
    When the profile check runs
    Then it fails, although the YAML is valid

  Scenario: Flow a Change matches the records
    When I read stages 04 and 06 of "Building the delivery pipeline"
    Then stage 04 names the review and verification records as the only exceptions
    And stage 06 names the check that failed in each demonstration

# Change #007 · Shareable decisions and stages
# Proposed by Claude from Yusuf's sanitized requirements (intent.md).

Feature: Share one decision or one stage

  Scenario Outline: A link opens a decision
    When I open the address "#<decision>" on a computer or a phone
    Then the decision is open and starts below the header
    And it is still open after a refresh

    Examples:
      | decision |
      | adr-001  |
      | adr-010  |

  Scenario: A career reference opens a hidden decision
    Given the security filter hides ADR-005
    When I follow "ADR-005" in the Cubonic role
    Then all decisions are shown and ADR-005 is open
    When I go back
    Then I see the reference in the career again

  Scenario: Back works from a linked stage
    Given I opened "#flow-incident-5"
    And I followed "ADR-005" in the Cubonic role
    When I go back
    Then I see the reference in the career again

  Scenario: The Email button stays off an open decision
    Given I open a decision on a phone in portrait or landscape
    Then the Email button is hidden while its content is on screen
    When I scroll on or close the decision
    Then the Email button is back

  Scenario Outline: A link opens a stage
    When I open the address "#<address>" on a computer or a phone
    Then the case, the stage rail and the content show stage <stage>

    Examples:
      | address         | stage |
      | flow-pipeline-4 | 04    |
      | flow-incident-5 | 05    |

  Scenario: The address follows the stage
    Given I opened "#flow-incident-5"
    When I move to stage 07 with the arrow keys
    Then the address ends with "#flow-incident-7"
    And the address opens stage 07 in a new tab
    And going back leaves the section in one step

  Scenario: The machine view
    Given I see the machine view
    When I open the address of a decision
    Then I see that decision on the page for people

  Scenario: An unknown address
    When I open the address "#adr-999"
    Then I see the top of the home page and both cases start at 01 Intent

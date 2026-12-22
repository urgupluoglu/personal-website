# Change #001 · Portfolio content and demonstrable engineering
# Derived by Claude from Yusuf's #001 brief (2026-12-22). Awaiting his confirmation.
# Scenarios are tagged with the milestone that delivers them.

Feature: A portfolio that shows how Yusuf engineers

  @M1.1
  Scenario: Flow a Change opens on an engineering problem
    Given I open the home page with JavaScript enabled
    When I reach Flow a Change
    Then the case "Building the delivery pipeline" is selected
    And stage 03 "Challenge" is open and highlighted
    And its evidence link points to a fixed commit, pull request or workflow run

  @M1.1
  Scenario: Stages can be explored by keyboard
    Given Flow a Change is on screen
    When I move between stages with the arrow keys or the previous and next buttons
    Then exactly one stage is open at a time
    And the highlighted node matches the open stage

  @M1.1
  Scenario: The case studies work without JavaScript
    Given JavaScript is disabled
    When I open the home page
    Then every stage of both case studies is readable in order with its evidence links

  @M1.1
  Scenario: Demonstrations are labeled
    When I open the stage that shows the deliberate failures
    Then it says that they were demonstrations and that the pull requests were never merged

  @M1.2
  Scenario: The production incident has its own case
    Given Flow a Change is on screen
    When I select "When production changed our HTML"
    Then stage 03 "Challenge" of that case is open
    And the case states the two-minute outage, the 9.5-minute verification and that no rollback was needed

  @M1.1
  Scenario: Flow a Change has its own place in the page
    When I open the navigation
    Then Flow sits between Decisions and Trace and leads to section 03
    And the sections are numbered 01 Thinking, 02 Decision log, 03 Flow a Change, 04 Trace, 05 Agents and 06 Contact

  @M1.1
  Scenario: Internal incident notes are gone
    When I read the page, the machine view, llms.txt and profile.json
    Then there is no "from the logs" section and no internal incident from a company project

  @M1.2
  Scenario: The floating email button never covers Flow a Change
    Given I'm on a phone
    When Flow a Change is on screen
    Then the floating email button is hidden

  @M1.3
  Scenario: Experience is told through decisions and evidence
    When I open the Airties, Publicis Sapient and Cubonic spans
    Then each describes Yusuf's own responsibilities with verified facts only
    And the Cubonic span says the vehicle work was validated in the workshop, not in commercial service

  @M1.3
  Scenario: Human and machine views agree
    When I compare the visible page, the machine view, llms.txt and profile.json
    Then names, dates, roles and outcomes match

  @M1.3
  Scenario: The page stays within its budgets
    When the browser tests run on desktop and mobile
    Then page weight, accessibility, third-party request and mobile height checks pass

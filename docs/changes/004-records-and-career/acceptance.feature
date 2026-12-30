# Change #004 · Current records and complete career
# Proposed by Claude from Yusuf's sanitized requirements (intent.md).

Feature: Records and profiles without gaps

  Scenario: The machine view shows the complete career
    Given I open the machine view
    When I compare its trace with profile.json
    Then both list the same ten jobs with the same roles, places and dates

  Scenario: A missing job is caught
    Given a job is in profile.json but not in the machine view
    When the profile check runs
    Then it fails and names the job

  Scenario: Two positions at the same employer are told apart
    Given profile.json lists two positions at the same employer
    And only one of them is in the machine view
    When the profile check runs
    Then it fails and names the dates of the missing position

  Scenario: A duplicate job is caught
    Given one source lists the same job twice
    When the profile check runs
    Then it fails and names the job

  Scenario: The current status is easy to find
    Given I read the README or the method page
    When I follow the link to the changes
    Then I see the current status of every change
    And I see what is still open

  Scenario: The documented Node.js version works
    Given I install a Node.js version the README names
    When I run npm ci
    Then no installed tool asks for a newer version

# Change #000 · Engineering foundations
# Status: proposed by Claude from Yusuf's sanitized requirements (intent.md).
# Awaiting Yusuf's confirmation. Scenarios are tagged with the milestone that delivers them.

Feature: Engineering foundations for the portfolio repository

  @M0.1
  Scenario: The prototype is preserved before any other change
    Given ChatGPT's uncommitted prototype changed three files
    When change #000 starts
    Then the local branch "prototype/001-portfolio-content" contains exactly those changes
    And the branch is not pushed
    And main contains no prototype changes

  @M0.1
  Scenario: Pushing to main no longer deploys to GitHub Pages
    Given the transitional GitHub Pages workflow is on main
    When a commit that changes site/ is pushed to main
    Then no GitHub Pages deployment starts
    And urgupluoglu.com keeps serving the previous revision

  @M0.1
  Scenario: A manual GitHub Pages deployment needs approval
    Given the github-pages environment requires Yusuf as reviewer
    When someone starts the GitHub Pages workflow by hand
    Then the deploy job waits until Yusuf approves it

  @M0.1
  Scenario: Agents find their rules in the repository
    When an agent opens AGENTS.md
    Then it finds the guiding principle, the roles, the approval rules, the writing rules and the content rules

  @M0.1
  Scenario: Public documents are sanitized
    When I search the repository
    Then I find no tokens, no complete DNS export and no Cloudflare account ID
    And I find no verbatim input from Yusuf without his approval

  @M0.2
  Scenario: A writing rule violation fails the checks
    Given English prose in site/index.html contains "design, and build"
    When I run npm run check
    Then the writing check fails and names the file, the line and the rule

  @M0.2
  Scenario: German legal text is not checked against English rules
    Given German text marked lang="de" contains a semicolon
    When I run npm run check
    Then the writing check passes

  @M0.2
  Scenario: A request to another origin fails the browser tests
    Given a page loads an image from another origin
    When I run npm run test
    Then the third-party request check fails and names the URL

  @M0.2
  Scenario: The local preview applies the security headers
    When I run npm run serve and open the home page
    Then the response carries the Content-Security-Policy from site/_headers

  @M0.3
  Scenario: A failing check blocks a pull request
    Given a pull request breaks one of the blocking checks
    When CI runs
    Then the pull request can't be merged

  @M0.3
  Scenario: The review must cover the code being merged
    Given review.md records commit A as reviewed
    And a later commit B changes a file under site/, scripts/, tests/, .github/ or a root manifest or configuration file
    When the review gate runs on B
    Then it fails and names the files changed after the review

  @M0.3
  Scenario: Updating the review and verification records after a review is allowed
    Given review.md records commit A as reviewed
    And a later commit B changes only the change's review.md and verification.md
    When the review gate runs on B
    Then it passes

  @M0.3
  Scenario: Changing requirements after a review needs a new review
    Given review.md records commit A as reviewed
    And a later commit B changes AGENTS.md, an ADR, intent.md, acceptance.feature, implementation-plan.md or decisions.md
    When the review gate runs on B
    Then it fails and asks for a new review round

  @M0.3
  Scenario: A rejected or deferred finding needs a human decision
    Given review.md records a finding as rejected
    And the finding names no decision recorded in decisions.md
    When the review gate runs
    Then it fails and names the finding

  @M0.3
  Scenario: The review gate judges content, however the change lands
    Given a reviewed change is merged into main with a merge commit or a squash merge
    When the review gate runs on main
    Then it passes if the content equals the reviewed commit apart from review.md and verification.md

  @M0.3
  Scenario: Minor changes follow the documentation policy
    Given a pull request touches no change folder
    When it changes a script, a test, site/_headers or a workflow beyond a pinned action version
    Then the review gate fails and asks for a change folder

  @M0.3
  Scenario: Every CI run leaves evidence
    When CI finishes, whether it passed or failed
    Then the run has a summary that keeps checks, recorded review and human approval apart
    And the website, the desktop and mobile screenshots and the test reports can be downloaded

  @M0.3
  Scenario: Pull requests never see deployment credentials
    When CI runs for a pull request
    Then no job in that run has access to Cloudflare credentials

  @M0.4
  Scenario: Production deploys only after approval
    Given a commit is merged to main and all checks pass
    When the deploy job starts
    Then it waits for Yusuf's approval in the production environment
    And nothing is deployed before he approves

  @M0.4
  Scenario: Failed, foreign or superseded revisions never deploy
    Given CI failed, ran for a pull request, ran in a fork or checked a commit that is no longer the newest on main
    When the deploy workflow starts
    Then the revision is not uploaded and the run says why

  @M0.4
  Scenario: The release identifies itself
    Given a release was deployed
    When I request /version.json
    Then it shows the full commit, the deployment time in UTC and the run IDs
    And the response is not cacheable

  @M0.4
  Scenario: Smoke tests catch a broken release
    Given the deployed site lacks a page, an asset, a security header or a link target, or loads something from another origin, also from JavaScript
    When the smoke tests run
    Then they fail and name the check and the path

  @M0.4
  Scenario: A rollback restores the previous versioned release
    Given two releases A and B were deployed through the pipeline, each with version.json
    When I roll back from B to A
    Then /version.json on pages.dev shows the commit of A
    And the smoke tests pass

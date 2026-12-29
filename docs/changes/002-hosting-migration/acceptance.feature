# Change #002 · Move urgupluoglu.com to Cloudflare Pages
# Proposed by Claude from Yusuf's sanitized requirements (intent.md).
# Scenarios are tagged with the phase that delivers them.

Feature: urgupluoglu.com served by the existing Cloudflare Pages project

  @A
  Scenario: The canonical origin is the apex
    When I open any page of the site
    Then its canonical link, Open Graph URL and structured data name https://urgupluoglu.com

  @A
  Scenario: Only the apex is indexed
    When a crawler requests urgupluoglu.pages.dev or a deployment preview address
    Then the response carries X-Robots-Tag noindex
    And the same request to urgupluoglu.com carries no noindex

  @A
  Scenario: The privacy notice is accurate during the transition
    Given urgupluoglu.com may be served by GitHub Pages or by Cloudflare Pages
    When I read section 2 of the privacy notice
    Then it describes both cases correctly

  @B
  Scenario: The apex serves the approved release
    Given the DNS switch is done
    When I request https://urgupluoglu.com/version.json
    Then it names the commit of the current production deployment
    And the response comes from Cloudflare

  @B
  Scenario: www and HTTP keep path and query
    When I request http://www.urgupluoglu.com/impressum/?x=1
    Then I am redirected permanently to https://urgupluoglu.com/impressum/?x=1

  @B
  Scenario: A failed switch is rolled back within 15 minutes
    Given the custom domain isn't active and verified 15 minutes after the switch
    When the rollback steps are carried out
    Then urgupluoglu.com is served by GitHub Pages again
    And the www redirect still works

  @B
  Scenario: The privacy notice and README describe the hosting after the switch
    Given Cloudflare Pages serves urgupluoglu.com
    And GitHub Pages still redirects the github.io address and is kept for a rollback
    When I read section 2 of the privacy notice and the README
    Then both name Cloudflare Pages as the host of urgupluoglu.com
    And neither describes the switch as still in progress
    And the privacy notice explains when GitHub processes the visitor's IP address

  @C
  Scenario: GitHub Pages is retired after a stable period
    Given urgupluoglu.com has been served by Cloudflare Pages without problems for the agreed period
    When the cleanup is done
    Then the GitHub Pages workflow and site are gone
    And the GitHub domain verification record still exists

  @C
  Scenario: The privacy notice names only the remaining host
    Given GitHub Pages is unpublished
    When I read section 2 of the privacy notice and its English summary
    Then Cloudflare Pages is the only host they name
    And they no longer mention a github.io redirect or a fallback to GitHub Pages

  @C
  Scenario: A deployment is checked on the address visitors use
    Given Yusuf has approved a deployment
    When the upload has finished
    Then the HTTP and browser smoke tests run against https://urgupluoglu.com

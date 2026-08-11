import { defineConfig } from 'checkly'
import { PRIVATE_LOCATION } from './src/env'

/**
 * See https://www.checklyhq.com/docs/cli/project-structure/
 */
const config = defineConfig({
  /* A human friendly name for your project */
  projectName: 'checks',
  /** A logical ID that needs to be unique across your Checkly account,
  * See https://www.checklyhq.com/docs/cli/constructs/ to learn more about logical IDs.
  */
  logicalId: 'checks',
  /* Sets default values for Checks */
  checks: {
    /* A default for how often your Check should run in minutes */
    frequency: 10,
    /* Deliberately empty. Every check here targets the Astronomy Shop at
     * frontend-proxy:8080, which only resolves from the private-location agent.
     *
     * This must be empty rather than omitted. A check that sets `privateLocations`
     * directly gets it MERGED with this default, not replaced, so leaving public
     * regions here makes those checks run from Frankfurt and N. Virginia too, where
     * the hostname does not resolve and the run fails. (Checks that inherit location
     * from a CheckGroupV2 are unaffected: a group overrides its members' locations
     * wholesale, which is why the grouped API checks were unaffected by this.) */
    locations: [],
    /** The Checkly Runtime identifier, determining npm packages and the Node.js version available at runtime.
     * See https://www.checklyhq.com/docs/cli/npm-packages/
     * Pinned to 2026.04 because that's the only runtime the private-location agent advertises
     * (`supportedRuntimes=2026.04`); anything older fails to schedule there.
     */
    runtimeId: '2026.04',
    /* A glob pattern that matches the Checks inside your repo, see https://www.checklyhq.com/docs/constructs/including-checks/#checks-checkmatch */
    checkMatch: '**/__checks__/**/*.check.ts',
    /* Global configuration option for Browser and Multistep checks. See https://www.checklyhq.com/docs/browser-checks/playwright-test/#global-configuration */
    playwrightConfig: {
      // Generous overall budget. Latency should surface as a DEGRADED check via the
      // response-time thresholds on the check itself, not as a Playwright timeout. A
      // journey that is merely slow must still be allowed to finish, otherwise "slow"
      // is indistinguishable from "broken" and the distinction is the whole point.
      timeout: 90000,
      expect: {
        // Playwright's 5s default is shorter than the latency this app can inject
        // (image delays of 5-10s), which turned a slow-but-working journey into a
        // hard failure.
        timeout: 30000,
      },
      use: {
        // The OTel demo ("Astronomy Shop"), reachable from the private-location agent by
        // service name. Not localhost:8080 — that only resolves on the Docker host.
        baseURL: 'http://frontend-proxy:8080',
        viewport: { width: 1280, height: 720 },
        // Same reasoning as expect.timeout: page loads carrying delayed images need
        // room to complete so they register as slow rather than failed.
        navigationTimeout: 30000,
        actionTimeout: 30000,
        // The demo app tags its elements with `data-cy` (see the CypressFields enum in
        // src/frontend/utils/enums/). Pointing Playwright at that attribute lets specs use
        // getByTestId() against the app's own maintained hooks rather than brittle CSS.
        // Without this, getByTestId() looks for `data-testid` and every locator misses.
        testIdAttribute: 'data-cy',
      },
    },
    browserChecks: {
      /* A glob pattern matches any Playwright .spec.ts files and automagically creates a Browser Check. This way, you
      * can just write Playwright code. See https://www.checklyhq.com/docs/constructs/including-checks/#browserchecks-testmatch
      * */
      testMatch: '**/__checks__/**/*.spec.ts',
    },
  },
  cli: {
    /* Run `npx checkly test` on the private location by default — the target app is only
     * reachable from the agent (see baseURL above), not from this machine directly.
     * Mutually exclusive with `runLocation`: setting both throws at runtime.
     *
     * `npx checkly test` resolves ONE location for the whole test session and applies it to
     * every check being tested, regardless of each check's own `locations`/`privateLocations`.
     * This does not affect deployed checks — a check's own `locations` always governs where it
     * actually runs in production. But once public-region checks exist in this project (e.g. a
     * UrlMonitor on us-east-1/eu-west-1), testing them for real needs an explicit override:
     *   npx checkly test --location us-east-1
     * Otherwise a bare `npx checkly test` silently runs them via this private location instead. */
    privateRunLocation: PRIVATE_LOCATION,
    /* An array of default reporters to use when a reporter is not specified with the "--reporter" flag */
    reporters: ['list'],
    /* How many times to retry a failing test run when running `npx checkly test` or `npx checkly trigger` (max. 3) */
    retries: 0,
  },
})

export default config

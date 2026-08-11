import { BrowserCheck, Frequency } from 'checkly/constructs'
import { emailAlerts } from './alert-channels'
import { PRIVATE_LOCATION } from '../env'

// Declared explicitly rather than auto-adopted via browserChecks.testMatch, so the check
// has a stable logical id and its own settings live next to it.
//
// Degradation is not configured here. Browser checks have no degradedResponseTime, and
// setting one is silently ignored: the API stores the value but never evaluates it, so
// runs at 29s still report isDegraded: false. The journey marks itself degraded from
// inside the spec instead, via markCheckAsDegraded.
// https://www.checklyhq.com/docs/detect/synthetic-monitoring/browser-checks/degraded/
new BrowserCheck('checkout-journey', {
  name: 'Checkout - Full purchase journey',
  code: {
    entrypoint: '../e2e/checkout-journey.spec.ts',
  },
  frequency: Frequency.EVERY_1M,
  privateLocations: [PRIVATE_LOCATION],
  tags: ['revenue-critical', 'tier-1'],
  alertChannels: [emailAlerts],
})

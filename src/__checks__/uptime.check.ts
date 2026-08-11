import { Frequency, UrlMonitor, UrlAssertionBuilder } from 'checkly/constructs'
import { emailAlerts } from './alert-channels'
import { PRIVATE_LOCATION } from '../env'

// Deliberately the naive check: does the storefront return 200?
//
// This is the check most teams already have, and it is here to make a point rather than
// to catch anything. When the payment service is failing, this stays green while the
// checkout journey goes red — 100% "available", zero revenue. That contrast is the
// argument for monitoring journeys instead of endpoints.
new UrlMonitor('storefront-uptime', {
  name: 'Storefront - Uptime',
  frequency: Frequency.EVERY_1M,
  privateLocations: [PRIVATE_LOCATION],
  tags: ['revenue-critical', 'tier-1'],
  alertChannels: [emailAlerts],
  degradedResponseTime: 3000,
  maxResponseTime: 10000,
  request: {
    url: 'http://frontend-proxy:8080/',
    assertions: [UrlAssertionBuilder.statusCode().equals(200)],
  },
})

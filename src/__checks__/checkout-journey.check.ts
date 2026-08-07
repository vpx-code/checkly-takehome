import { BrowserCheck, Frequency } from 'checkly/constructs'

// Declared explicitly rather than auto-adopted via browserChecks.testMatch, because
// auto-adoption cannot carry degraded/max response times — and those are the point.
//
// Thresholds are set around a measured baseline, not guessed: the journey runs in ~7s
// against a healthy stack. 12s degraded leaves real headroom so normal variance doesn't
// flag as degradation, while still catching injected latency. 45s failed is deliberately
// generous — the interesting outcome is DEGRADED, not a hard failure. "Everything returns
// 200 but the journey is slow" is precisely the incident shape error-rate alerting misses,
// so the band between the two numbers is where the value lives.
new BrowserCheck('checkout-journey', {
  name: 'Checkout - Full purchase journey',
  code: {
    entrypoint: '../e2e/checkout-journey.spec.ts',
  },
  frequency: Frequency.EVERY_1M,
  privateLocations: ['chechly-take-home-assignment'],
  tags: ['revenue-critical', 'tier-1'],
  degradedResponseTime: 12000,
  maxResponseTime: 45000,
})

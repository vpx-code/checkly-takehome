import { EmailAlertChannel } from 'checkly/constructs'

// Where failures go. Email keeps the demo self-contained; in a real engagement this is
// where Slack, PagerDuty or Opsgenie would sit instead, and the swap is a one-line change
// to this file rather than a click-through in someone's console.
export const emailAlerts = new EmailAlertChannel('email-alerts', {
  address: 'victorpjimenez98@gmail.com',
  // Notify on the way down and on the way back up. Recovery notices matter as much as
  // failures: without them nobody knows whether an incident is still open.
  sendFailure: true,
  sendRecovery: true,
  sendDegraded: true,
})

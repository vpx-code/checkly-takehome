import { CheckGroupV2 } from 'checkly/constructs'
import { emailAlerts } from './alert-channels'

// Backend service checks for the Astronomy Shop. Grouped so frequency, private
// location, and tags stay consistent across the set instead of repeated per check.
export const backendServicesGroup = new CheckGroupV2('backend-services', {
  name: 'Backend Services',
  tags: ['revenue-critical', 'tier-1'],
  privateLocations: ['chechly-take-home-assignment'],
  alertChannels: [emailAlerts],
  // Required alongside alertChannels. Without it the group's channels are silently
  // ignored and each check falls back to its own settings.
  alertEscalationPolicy: 'global',
})

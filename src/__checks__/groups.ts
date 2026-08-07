import { CheckGroupV2 } from 'checkly/constructs'

// Backend service checks for the Astronomy Shop. Grouped so frequency, private
// location, and tags stay consistent across the set instead of repeated per check.
export const backendServicesGroup = new CheckGroupV2('backend-services', {
  name: 'Backend Services',
  tags: ['revenue-critical', 'tier-1'],
  privateLocations: ['chechly-take-home-assignment'],
})

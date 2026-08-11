import { Dashboard } from 'checkly/constructs'
import { DASHBOARD_URL } from '../env'

// The screen to put on a wall, and the one to open the demo on.
//
// Filtered to revenue-critical so it answers a business question rather than listing
// infrastructure: can customers buy things right now? Everything tagged that way is
// something a customer would notice breaking.
new Dashboard('astronomy-shop-dashboard', {
  header: 'Astronomy Shop',
  description: 'Can customers buy things right now?',
  tags: ['revenue-critical'],
  customUrl: DASHBOARD_URL,
  width: 'FULL',
  refreshRate: 60,
  // P95 rather than averages. An average hides the slow tail, and the slow tail is
  // exactly the incident shape this whole project exists to catch.
  showP95: true,
  showP99: false,
  expandChecks: true,
  showHeader: true,
  hideTags: false,
  isPrivate: false,
})

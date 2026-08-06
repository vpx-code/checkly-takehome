import { ApiCheck, AssertionBuilder, Frequency } from 'checkly/constructs'
import { backendServicesGroup } from './groups'

// Reachable from the private-location agent by service name — not localhost:8080,
// which only resolves on the Docker host running the agent container.
const TARGET = 'http://frontend-proxy:8080'

// National Park Foundation Explorascope — a stable catalog id used across the suite
// wherever a check needs a real product to exercise against.
const PRODUCT_ID = 'OLJCESPC7Z'
const PRODUCT_NAME = 'National Park Foundation Explorascope'

const defaults = {
  group: backendServicesGroup,
  frequency: Frequency.EVERY_1M,
  degradedResponseTime: 800,
  maxResponseTime: 3000,
  // Tags do not cascade from CheckGroupV2 to member checks (unlike locations/privateLocations,
  // which do). Set explicitly so tag-filtered dashboards actually find these checks.
  tags: ['revenue-critical', 'tier-1'],
}

new ApiCheck('api-products-list', {
  name: 'API - Product Catalog (list)',
  ...defaults,
  request: {
    method: 'GET',
    url: `${TARGET}/api/products`,
    assertions: [
      AssertionBuilder.statusCode().equals(200),
      AssertionBuilder.jsonBody('$[0].id').isNotNull(),
    ],
  },
})

new ApiCheck('api-products-detail', {
  name: 'API - Product Catalog (detail)',
  ...defaults,
  request: {
    method: 'GET',
    url: `${TARGET}/api/products/${PRODUCT_ID}`,
    assertions: [
      AssertionBuilder.statusCode().equals(200),
      AssertionBuilder.jsonBody('$.name').equals(PRODUCT_NAME),
    ],
  },
})

new ApiCheck('api-currency', {
  name: 'API - Currency',
  ...defaults,
  request: {
    method: 'GET',
    url: `${TARGET}/api/currency`,
    assertions: [
      AssertionBuilder.statusCode().equals(200),
      AssertionBuilder.textBody().contains('USD'),
    ],
  },
})

new ApiCheck('api-cart', {
  name: 'API - Cart',
  ...defaults,
  request: {
    method: 'GET',
    url: `${TARGET}/api/cart?sessionId=checkly-synthetic-monitor&currencyCode=USD`,
    assertions: [
      AssertionBuilder.statusCode().equals(200),
      AssertionBuilder.jsonBody('$.items').isNotNull(),
    ],
  },
})

new ApiCheck('api-recommendations', {
  name: 'API - Recommendations',
  ...defaults,
  request: {
    method: 'GET',
    url: `${TARGET}/api/recommendations?productIds=${PRODUCT_ID}&currencyCode=USD`,
    assertions: [
      AssertionBuilder.statusCode().equals(200),
      AssertionBuilder.jsonBody('$[0].id').isNotNull(),
    ],
  },
})

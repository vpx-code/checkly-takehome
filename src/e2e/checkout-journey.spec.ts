import { expect, test } from '@playwright/test'

// The revenue path: can a customer actually buy something?
//
// This asserts on the order confirmation, not on pages rendering. That gap — "the site
// loaded" vs "an order was placed" — is the whole point: a payment outage leaves every
// page returning 200 while revenue is zero.
//
// Locators bind to the app's own `data-cy` hooks (CypressFields enum), which the demo
// maintains alongside its components. `testIdAttribute` is set in checkly.config.ts.
//
// Lives outside src/__checks__/ so browserChecks.testMatch does not auto-adopt it —
// it is owned explicitly by checkout-journey.check.ts, which sets the response-time
// thresholds that auto-adoption cannot carry.

// National Park Foundation Explorascope — stable catalog id, same one the API checks use.
const PRODUCT_ID = 'OLJCESPC7Z'

test('customer can complete a purchase', async ({ page }) => {
  await page.goto(`/product/${PRODUCT_ID}`)
  await expect(page.getByTestId('product-name')).toBeVisible()

  // Adding to cart navigates to /cart on its own — no explicit goto needed.
  await page.getByTestId('product-add-to-cart').click()
  await expect(page).toHaveURL(/\/cart/)

  // The checkout form ships pre-populated with a valid address and test card,
  // so placing the order is a single click.
  await page.getByTestId('checkout-place-order').click()

  await expect(page.getByText('Your order is complete!')).toBeVisible()
})

import { markCheckAsDegraded } from '@checkly/playwright-helpers'
import { expect, test } from '@playwright/test'

// The revenue path: can a customer actually buy something?
//
// This walks the route a real customer takes rather than deep-linking. It starts on the
// home page, browses the catalogue, adds two different products, then checks out. That
// matters for more than realism: image latency is injected on the product *cards* in the
// listing grid (ProductCard.tsx sets x-envoy-fault-delay-request), so a journey that
// jumps straight to a product URL never renders one and silently misses the degradation
// it is supposed to catch.
//
// It asserts on the order confirmation, not on pages rendering. That gap between "the
// site loaded" and "an order was placed" is the point: a payment outage leaves every
// page returning 200, and every backend service check green, while revenue is zero.
//
// Locators bind to the app's own data-cy hooks (the CypressFields enum), which the demo
// maintains alongside its components. testIdAttribute is set in checkly.config.ts.
//
// Lives outside src/__checks__/ so browserChecks.testMatch does not auto-adopt it. It is
// owned explicitly by checkout-journey.check.ts.

const PRODUCTS_TO_BUY = 2

// A purchase slower than this is treated as degraded rather than broken. Measured: ~10s
// healthy (three consecutive samples, no meaningful variance), 28-31s with the
// imageSlowLoad flag on. 20s sits between the two with roughly 10s of margin either side.
const LATENCY_BUDGET_MS = 20_000

test('customer can browse, fill a cart, and complete a purchase', async ({ page }) => {
  const started = Date.now()

  // Land on the storefront like a customer would.
  await page.goto('/')
  await expect(page.getByTestId('product-list')).toBeVisible()

  const cards = page.getByTestId('product-card')
  await expect(cards.first()).toBeVisible()
  expect(await cards.count()).toBeGreaterThanOrEqual(PRODUCTS_TO_BUY)

  // Browse to a product, add it, then come back for another. Adding to cart
  // navigates to /cart on its own, so returning home is an explicit step.
  for (let i = 0; i < PRODUCTS_TO_BUY; i++) {
    if (i > 0) {
      await page.goto('/')
      await expect(page.getByTestId('product-list')).toBeVisible()
    }

    await page.getByTestId('product-card').nth(i).click()
    await expect(page.getByTestId('product-name')).toBeVisible()

    await page.getByTestId('product-add-to-cart').click()
    await expect(page).toHaveURL(/\/cart/)
  }

  // The cart badge is the app's own count of what it thinks it is holding.
  await expect(page.getByTestId('cart-item-count')).toHaveText(String(PRODUCTS_TO_BUY))

  // The checkout form ships pre-populated with a valid address and test card,
  // so placing the order is a single click.
  await page.getByTestId('checkout-place-order').click()

  // The business outcome. Not "the page rendered" — an order actually came out.
  await expect(page.getByText('Your order is complete!')).toBeVisible()

  // Deliberately measured and branched on, never asserted. A failed assertion would mark
  // the whole check as failing and override the degraded state, which would defeat the
  // point: the customer completed their purchase, it just took too long.
  const elapsed = Date.now() - started
  if (elapsed > LATENCY_BUDGET_MS) {
    markCheckAsDegraded(
      `Purchase completed in ${(elapsed / 1000).toFixed(1)}s, over the ${LATENCY_BUDGET_MS / 1000}s budget`
    )
  }
})

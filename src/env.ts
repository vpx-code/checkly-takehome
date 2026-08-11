// Deployment-time configuration.
//
// These are the values that are specific to whoever is running this project — the private
// location they created, the address their alerts go to, the dashboard URL they claimed. They
// are read from `.env` beside package.json, which the Checkly CLI loads automatically before
// evaluating checkly.config.ts. No dotenv dependency needed.
//
// Read at PARSE time, not run time, so they resolve on this machine during `checkly test` and
// `checkly deploy` and are baked into the deployed resources. That is why they are plain
// `process.env` reads rather than Checkly's `{{VAR}}` syntax, which only interpolates inside a
// check's own request at run time and would be stored literally in a `privateLocations` array.
//
// None of these are secrets. The actual credentials live elsewhere: the private-location key and
// OTel ingest key are consumed by docker compose one directory up, and CLI auth comes from
// `npx checkly login`.

function required(name: string, hint: string): string {
  const value = process.env[name]?.trim()
  if (!value) {
    // Thrown while the config is being parsed, so the CLI surfaces it before doing any work.
    throw new Error(
      `${name} is not set. Copy .env.example to .env and fill it in — ${hint}`
    )
  }
  return value
}

/** Slug of the private location whose agent can reach the Astronomy Shop. */
export const PRIVATE_LOCATION = required(
  'CHECKLY_PRIVATE_LOCATION',
  'the slug of your private location, from Private Locations in the Checkly UI'
)

/** Where failure, degradation and recovery notifications are sent. */
export const ALERT_EMAIL = required(
  'CHECKLY_ALERT_EMAIL',
  'the address alerts should go to'
)

/** Subdomain for the hosted dashboard. Globally unique across all of Checkly. */
export const DASHBOARD_URL = required(
  'CHECKLY_DASHBOARD_URL',
  'a globally unique subdomain for the dashboard, e.g. astronomy-shop-yourname'
)

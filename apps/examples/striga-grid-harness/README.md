# Striga Grid harness

An example app for exercising the Grid APIs with a Striga-backed platform.
It provides account, payment, verification, and authentication flows alongside
a request/response log.

From the JavaScript workspace root:

```bash
yarn install
yarn workspace @lightsparkdev/origin build:styles
yarn workspace @lightsparkdev/striga-grid-harness dev
```

Open <http://localhost:3108> and use **Settings** to enter your Grid API base URL
and API credentials. The base URL includes the API version path. Restart the
dev server after changing the target host.

The dev server stores credentials in
`~/.config/lightspark/striga-grid-harness.json`, outside the repository. It
injects authentication into API requests and omits secrets from responses to
the browser. To use an existing credentials file, set
`GRID_HARNESS_CREDS_FILE` to its path before starting the server.

Use a platform configured for the Striga capabilities you want to exercise.
API credentials and any customer identifiers must belong to the selected
environment.

## Cross-border payouts

The **Accounts** page has external-account templates for MXN (CLABE, paid out
through Bitso), BRL (PIX, through Tazapay) and NGN (bank account, through Yellow
Card). Account details are placeholders: replace every `<...>` value before
creating the account. An NGN `bankName` must be one of the names
`GET /discoveries?country=NG&currency=NGN` returns.

## Production

When the base URL points at production, the harness shows a red banner, and
quote execute and transfer-out open a confirmation dialog that names the target
and the request before anything is sent.

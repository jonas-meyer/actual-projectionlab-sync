# Actual Budget → ProjectionLab Sync

A Chrome and Firefox extension that syncs account balances from a self-hosted
[Actual Budget](https://actualbudget.org/) instance into
[ProjectionLab](https://projectionlab.com/) through its Plugin API.

[![Chrome Web Store](https://img.shields.io/chrome-web-store/v/ejjcchainadahjmdoglfjnlbdgjoimcm?label=Chrome%20Web%20Store&logo=googlechrome&logoColor=white)](https://chromewebstore.google.com/detail/ejjcchainadahjmdoglfjnlbdgjoimcm)
[![Firefox Add-ons](https://img.shields.io/amo/v/actual-projectionlab-sync?label=Firefox%20Add-ons&logo=firefoxbrowser&logoColor=white)](https://addons.mozilla.org/firefox/addon/actual-projectionlab-sync/)

## How it works

Actual has no API a browser can call, so a small server-side bridge
([`jhonderson/actual-http-api`](https://github.com/jhonderson/actual-http-api)) exposes it
over HTTP. The extension reads balances from the bridge and writes them into ProjectionLab,
which has to be open in a tab. See [`deploy/`](./deploy) for bridge setup.

```text
Actual -> actual-http-api bridge -> extension -> ProjectionLab
```

## Account mapping

On the options page, map each Actual account to a ProjectionLab account. Several Actual
accounts can share one ProjectionLab account, and the extension writes their combined
balance. Unmapped accounts are not synced. Accounts closed in Actual are not listed. A link
to an account you close later stays until you next click **Load accounts**, which removes it.

Group accounts that ProjectionLab should treat the same way, such as all current accounts
into one cash account. Keep them separate only where growth or tax treatment differs.

Map a credit card you pay off every month to your cash account, not to a debt account.
ProjectionLab models such a card as an expense, so adding its negative balance to cash keeps
net worth correct without a debt that never gets paid down. Use a debt account for debt you
carry, such as a mortgage or loan.

## Develop

Built with [WXT](https://wxt.dev) and TypeScript.

```bash
pnpm install    # deps + generated types
pnpm dev        # Chrome with hot reload
pnpm build      # Chrome build in .output/chrome-mv3
pnpm build:firefox  # Firefox build in .output/firefox-mv3, load it via about:debugging
```

## Release

Bump `version` in `package.json`, commit, then tag the commit and push the tag:

```bash
git tag v1.0.0 && git push origin v1.0.0
```

The tag runs [`release.yml`](./.github/workflows/release.yml), which fails if the tag and
`package.json` disagree. Otherwise it builds both zips, attests their provenance, creates the
GitHub Release, and submits to both stores. Neither store accepts a version number it has
already published, so every release needs a new one.

## Disclaimer

An independent, unofficial project, not affiliated with, endorsed by, or sponsored by Actual
Budget or ProjectionLab. Both names belong to their respective owners.

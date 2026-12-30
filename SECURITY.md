# Security policy

Refract for Home Assistant is an unofficial, volunteer-run integration with a dashboard card. It holds your Refract API key (and, if you add one, your TMDB key), so security reports are welcome and taken seriously.

## Supported versions

Only the latest release is supported. Security fixes are made in a new release; older versions do not get patches. Update through **Settings → Marketplace** (HACS on Home Assistant before 2026.11).

## Reporting a vulnerability

Please report it privately, not in a public issue:

1. Open the **Security** tab of this repository and choose **Report a vulnerability** (a private GitHub security advisory).
2. Say which version you use, what you did, what you expected and what happened. A short way to reproduce it helps most.
3. Do not include your real API keys. If a key was exposed, revoke it in Refract, on the web or in the app (or at TMDB), first.

This is a one-person project, so replies are on a best-effort basis: I aim to answer within a week and to fix a confirmed problem in the next release. You will be credited in the release notes unless you prefer not to be.

## What is in scope

- The integration in `custom_components/refract` and the dashboard card in `frontend/` (and its built file in `custom_components/refract/www`).
- Anything that leaks a key (logs, attributes, diagnostics, repairs), sends a request to a host other than `getrefract.app`, `api.themoviedb.org`, `image.tmdb.org`, the Steam store (`store.steampowered.com`, `api.steampowered.com`) or its image host `shared.akamai.steamstatic.com`, runs or renders data from an API as code or markup, writes to the wrong account, or can be made to crash Home Assistant or flood a service.
- The workflows in `.github/`.

Out of scope: problems in Refract, TMDB or Steam themselves (report them to those services) and in Home Assistant, the Marketplace or HACS.

## How keys are handled

- The Refract key is stored in the integration's config entry and sent only to `getrefract.app`, in a request header. Requests to Refract don't follow redirects either.
- The optional TMDB key is stored in the integration's options and sent only to `api.themoviedb.org`. A v3 key travels in the address, as TMDB requires, so requests to TMDB never follow redirects and errors are logged by kind only.
- The Steam store lookups for game covers carry no key at all: only a game's title and the store's app ids. They don't follow redirects either, and a cover address is kept only when it points at a Steam store image. Turn **Game covers from Steam** off to send no titles to Steam.
- Both keys are removed from diagnostics. Share diagnostics and logs freely; still look through a log before posting it.
- The options form does not show the saved TMDB key back to the browser.

If you give a key fewer permissions in Refract, the integration works with what it is allowed to read and shows a repair when nothing can be read.

The actions (marking watched, changing a status, the watchlist) can be used by any Home Assistant user, as with other integrations' actions. They write to the Refract account of the key, so give dashboards with the card's **Mark watched** button only to people you'd let do that.

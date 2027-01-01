# **Refract Integration**

[![Marketplace Default](https://img.shields.io/badge/Marketplace-Default-41BDF5.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=Big-Edge2297&repository=ha-refract&category=integration)
[![GitHub Release](https://img.shields.io/github/v/release/Big-Edge2297/ha-refract)](https://github.com/Big-Edge2297/ha-refract/releases/latest)
[![Downloads](https://img.shields.io/github/downloads/Big-Edge2297/ha-refract/total?label=downloads)](https://github.com/Big-Edge2297/ha-refract/releases)
[![Latest release downloads](https://img.shields.io/github/downloads/Big-Edge2297/ha-refract/latest/total?label=latest%20release)](https://github.com/Big-Edge2297/ha-refract/releases/latest)
[![Validate](https://github.com/Big-Edge2297/ha-refract/actions/workflows/validate.yml/badge.svg)](https://github.com/Big-Edge2297/ha-refract/actions/workflows/validate.yml)

<p align="center"><img src="docs/banner.png" alt="Refract for Home Assistant" width="100%"></p>

Unofficial [Home Assistant](https://www.home-assistant.io/) integration for [Refract](https://getrefract.app/), the cross-media tracker for movies, TV, anime and games. It uses Refract's official [personal API keys](https://getrefract.app/developers) and [TMDB's API key](https://www.themoviedb.org/settings/api) for posters and your most watched actors, directors, genres and more.

![Refract Stats Card](docs/dashboard-card.png)

- **Sensors** for your library, watch time, streak, last 7 days, average per week, catch-up backlog, what's next and what you watched last
- A **dashboard card** with all of that in one place, with optional posters
- A **calendar** of upcoming episodes for the shows you follow, and the release days of the games you plan to play
- **Upcoming movies and games**: the movies on your watchlist and the games you plan to play that are coming out, with their covers
- Your **watchlist** as a to-do list
- **Actions** to log what you watch from automations: mark an episode watched, log a movie, add to the watchlist and more

> Not affiliated with Refract. Use at your own risk and keep your key private.

## Installation

### Marketplace (recommended)

Refract is in the Home Assistant Marketplace, built into Home Assistant 2026.11 and newer:

[![Open your Home Assistant instance and open a repository in the Marketplace.](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=Big-Edge2297&repository=ha-refract&category=integration)

Or by hand:

1. Go to **Settings → Marketplace** and search for **Refract**.
2. Open it and install it.
3. **Restart Home Assistant**.
4. Go to **Settings → Devices & services → Add integration**, search for **Refract** and paste your API key.

[![Open your Home Assistant instance and start setting up a new integration.](https://my.home-assistant.io/badges/config_flow_start.svg)](https://my.home-assistant.io/redirect/config_flow_start/?domain=refract)

Installed it through HACS before? Nothing to do: when you update to 2026.11, the Marketplace takes over, and the integration stays installed and keeps getting updates.

### Manual installation

1. Download the [latest release](https://github.com/Big-Edge2297/ha-refract/releases/latest).
2. Copy the `custom_components/refract` folder into your Home Assistant `config/custom_components/` directory.
3. Restart Home Assistant and add the integration as in step 4 above.

Requires Home Assistant **2025.1** or newer. The Marketplace needs 2026.11 or newer; on older versions, install through HACS or by hand.

### Updating

Update in **Settings → Marketplace** (or HACS on Home Assistant before 2026.11), **restart Home Assistant**, then hard-refresh your browser (Ctrl+Shift+R, or Cmd+Shift+R on a Mac) so the dashboard card reloads. In the mobile app use **Settings → Companion app → Troubleshooting → Reset frontend cache**.

### Removing

1. Go to **Settings → Devices & services → Refract**, open each account's three-dot menu and choose **Delete**.
2. In **Settings → Marketplace**, open **Refract** and remove it. For a manual install, delete `config/custom_components/refract/` instead.
3. Restart Home Assistant. Remove the card from your dashboards; the card file goes away with the integration.

Deleting an account also deletes its cache files in `config/.storage/` (the TMDB lookups and the Steam covers).

## Create your API key

In Refract, on the web or in the app: **Settings > Connections > Personal keys** (under *Apps & API*), and create a key. The key starts with `rfk_` and is shown **once**.

Pick the permissions for what you want Home Assistant to do. The integration only creates the entities and actions your key allows.

| Refract permission | What you get |
|---|---|
| See your public profile | Required. Used to validate the key; username sensor |
| See your library and the status of each title | Library counts, last watched, watchlist, calendar, airing this week |
| See what you watched and when | Stats, streak, next up, catch-up backlog, last 7 days, average per week |
| Add, remove and move titles in your library | `set_status`, `add_to_watchlist`, removing watchlist items |
| Mark episodes and movies as watched | `mark_episode_watched`, `log_movie_play`, `log_rewatch` and the card's **Mark watched** button |

Rating titles and editing lists aren't available yet because Refract's API doesn't offer them yet.

Keys can be revoked from the same screen. If a key is revoked, Home Assistant asks you to re-authenticate.

**Changed a key's permissions later?** The new entities appear by themselves about an hour later (with the next update), or right away when you reload the integration (**Settings > Devices & services > Refract > ⋮ > Reload**). **To use another key**, choose **⋮ > Reconfigure** there and paste it: it must belong to the same Refract account.

## Dashboard card

The card ships with the integration, with nothing extra to install. After installing or updating, restart Home Assistant, hard-refresh your browser, edit a dashboard, choose **Add card** and search for **Refract stats**.

```yaml
type: custom:refract-stats-card
entity: sensor.refract_<name>_next_up
```

`<name>` is your Refract display name (or your username when there is none), as in all entity ids below; check **Settings > Entities** for yours.

The card has three layouts: `full` (everything), `compact` (total watch time, still to finish and next up) and `custom`, where every section has its own switch (`show_average`, `show_last_7_days`, `show_catchup`, `show_airing` and more) and you set the order. See **[docs/dashboard-card.md](docs/dashboard-card.md)** for all options, the **Mark watched** button and troubleshooting.

Every section is also available as a card of its own (Next up, Monthly wrap, Most watched and more), to place separately in your dashboard. See [Single-section cards](docs/dashboard-card.md#single-section-cards). The monthly wrap looks like the one in the Refract app: colored pages you swipe through ([Monthly wrap](docs/dashboard-card.md#monthly-wrap)).

## Options

**Settings > Devices & services > Refract > Configure**

| Option | Default | What it does |
|---|---|---|
| Update interval | 15 min | How often everything is read again in full. Changes made in Refract show up sooner: the integration checks Refract's changes feed every minute and refreshes when something changed |
| Fetch watch history | on | Needed for *Last 7 days*, *Average per week*, *Monthly wrap* and *Last 12 months*. The history is read again every hour, and within 10 minutes after something is marked watched. For large libraries it is many requests (200 per page); turn it off to skip them |
| Game covers from Steam | on | Covers for *Upcoming games*, looked up on the Steam store by the game's title. See [Game covers](#game-covers). Turn it off to send no game titles to Steam |
| TMDB API key | empty | Optional. Adds posters, *Most watched* and *Upcoming movies*. See below. The saved key is not shown again: leave the field empty to keep it, or tick *Remove the saved TMDB key* |

### Posters (optional)

Refract's API doesn't include images or episode counts for shows you haven't started, so posters and the *Still to finish* figures come from [TMDB](https://www.themoviedb.org):

1. Create a free account and get an API key at [themoviedb.org/settings/api](https://www.themoviedb.org/settings/api). Either the v3 API key or the v4 read access token works.
2. Paste it into the **TMDB API key** option.

The same key also powers *Most watched*: the integration looks up the credits, genres, countries and release year of every title you watched, a batch at a time (the most watched titles first), and the card shows your top actor, director, writer, decade, genre and country with photos. The lookups are cached on disk and repeated only after about six months. See [Most watched](docs/dashboard-card.md#most-watched) for how it counts.

Each show is looked up once for its poster, and the episode counts and runtimes for *Still to finish* are looked up and cached too (episode counts are refreshed every few days). Everything is cached on disk. Posters are loaded from `image.tmdb.org` by your browser, and your key stays in Home Assistant. Without a key the card simply shows no posters.

The key also brings *Upcoming movies*: the next 10 movies on your watchlist that are still to come out, each with its next release, the first in cinemas or the first digital release, whichever country it is in. Your whole watchlist is looked up in one update, and release days are looked up again every three days while a movie is still to come.

*This product uses the TMDB API but is not endorsed or certified by TMDB.*

### Game covers

Refract gives a planned game's title and release day but no picture. For *Upcoming games* the integration searches the Steam store for the title and takes the game's portrait cover, but only when the name is the same and the release year agrees, so a remake or another game of the same name isn't picked by mistake. Games that aren't on Steam (console exclusives, for example) show a gamepad icon.

The searches use the same public store requests as Steam's website, with no key. A few games are looked up per update, and each answer is cached on disk: found covers for a month, games without a match for a week. Covers are loaded from `shared.akamai.steamstatic.com` by your browser. Steam's store requests aren't an official API, so if Steam changes them the icons simply stay. Turn **Game covers from Steam** off in the options to stop sending game titles to Steam.

## Entities

| Entity | Needs |
|---|---|
| `sensor.*_library_total`, `in_progress`, `watchlist`, `up_to_date`, `completed`, `movies`, `tv_shows`, `anime` | library |
| `sensor.*_last_watched` (timestamp, with title, season and episode) | library |
| `sensor.*_airing_this_week` (episodes airing in the next 7 days) | library |
| `sensor.*_upcoming_episodes` (the next 20 entries of your shows, up to a year ahead, in `episodes`, and the seasons that start later in `new_seasons`; a season out on one day is one entry; with a wide picture when a TMDB key is set) | library |
| `sensor.*_upcoming_games` (the next 10 planned games coming out in the next year, with a Steam cover when one was found, in the `games` attribute) | library |
| `sensor.*_upcoming_movies` (the next 10 watchlist movies coming out in the next year, with the release day, theatrical or digital, the poster and a wide picture, in the `movies` attribute, and the ones that came to cinemas in the last two weeks in `out_now`; needs the TMDB key) | library |
| `calendar.*_upcoming_releases` (`*_upcoming_episodes` on installs from before 0.13.0) | library |
| `todo.*_watchlist` (items can be removed) | library |
| `sensor.*_shows_waiting`, `sensor.*_next_up` (with `poster_url` when a TMDB key is set) | history |
| `sensor.*_monthly_wrap` (items watched last month, 0 when nothing was, with that month in the `month` attribute; one summary per month in the `months` attribute: the running month first, then up to 12 finished ones; one per calendar year in the `years` attribute: the running year first, then up to two earlier ones) | history + fetch watch history |
| `sensor.*_top_picks` (titles analysed; the top 3 actors, directors, writers, decades, genres and countries with hours and titles in the attributes; needs the TMDB key) | library |
| `sensor.*_still_to_finish` (estimated time left for movies and shows not finished yet, with counts, episodes and started / not started per kind; needs the TMDB key for shows you haven't started) | library |
| `sensor.*_catch_up` (aired episodes waiting across all shows, per-show counts and next episode, estimated minutes) | history |
| `sensor.*_last_7_days` (episodes and movies per day, busiest day) | history + fetch watch history |
| `sensor.*_average_per_week` (estimated hours per week, change against the 4 weeks before, and the viewings of each of the last 12 weeks in the `weekly` attribute) | history + fetch watch history |
| `sensor.*_stats_*` (one per numeric field from your profile stats) | history |
| `sensor.*_username` (diagnostic) | profile |

## Actions

Every action takes one of `refract_id`, `tmdb_id`, `imdb_id` or `tvdb_id` (for shows, the **show's** id), and a `config_entry_id` when you have more than one account (with several accounts an action refuses to guess which one to write to).

| Action | Extra fields |
|---|---|
| `refract.mark_episode_watched` | `season`, `number` (TMDB numbering), optional `watched_at`, `watched: false` to unmark |
| `refract.log_movie_play` | optional `watched_at` |
| `refract.log_rewatch` | `season`, `number`, optional `watched_at` |
| `refract.add_to_watchlist` | `media_type` (`movie`/`show`) |
| `refract.set_status` | `media_type`, `status` (`planned`, `in_progress`, `up_to_date`, `completed`) |

Example script:

```yaml
script:
  log_severance_s2e4:
    sequence:
      - action: refract.mark_episode_watched
        data:
          tmdb_id: 95396
          season: 2
          number: 4
```

Example: add a movie to your watchlist from a dashboard button or automation:

```yaml
action: refract.add_to_watchlist
data:
  media_type: movie
  imdb_id: tt1375666
```

To log playback from Plex, Jellyfin, Emby or Sonarr/Radarr, trigger these actions from their webhooks or events. You need the title's TMDB, IMDb or TVDB id, which those tools provide.

## Security

The integration only talks to `getrefract.app`, the Steam store (`store.steampowered.com` and `api.steampowered.com`, for game covers, unless you turn them off) and, if you add a TMDB key, `api.themoviedb.org`. The card loads posters from `image.tmdb.org` and game covers from `shared.akamai.steamstatic.com`. Your keys are removed from diagnostics and never written to logs, and everything these services send back is checked before it is used. To report a vulnerability see [SECURITY.md](SECURITY.md).

## Languages

The setup screens, options and service descriptions of the integration, and everything the dashboard card shows, are translated into **German, French, Spanish, Italian, Dutch, Portuguese (Brazilian, also used for Portugal) and Polish**. Home Assistant picks the language from your profile, and anything that isn't translated shows in English. Dates, weekdays, numbers and country names follow your language too.

Not translated: the card editor (the settings you click in the card configuration) and the names of the entities, which stay English because the card finds its sensors by those names. The translations were written without native review, so corrections are very welcome. See [Translations](docs/translations.md) for how to fix a text or add a language.

## Notes and limitations

- **Estimates:** Refract's history has dates but no runtimes, so *Average per week* and the catch-up time are estimated from your average runtime per item. They are marked as estimates.
- **Last 7 days** only counts watches that have a date recorded in Refract.
- **Upcoming games** reads Refract's calendar a year ahead. Refract gives 31 days per request, so the eleven windows after the first are read every six hours, eleven small requests on top of the regular updates.
- **Large libraries:** library counts need the whole library (pages of 200), and the history is read hourly. All list pages of a refresh share a budget of 80 a minute, so a big library with a long history takes a little longer but stays inside Refract's limit of 120 requests a minute. A longer update interval, or turning off *Fetch watch history*, reduces requests. The changes feed adds one small request a minute per account; a refresh it starts comes at most every 2 minutes, re-reads the history at most every 10, and changes the integration doesn't use (ratings) start none. After a failed history read, the next try waits 10 minutes, then longer.
- The response layouts of the history and calendar endpoints are parsed defensively. If a section looks wrong, please [open an issue](https://github.com/Big-Edge2297/ha-refract/issues) with a redacted sample response (remove your key and personal data).
- Ratings and list editing aren't available through Refract's API yet.

## Troubleshooting

| Problem | What to do |
|---|---|
| The card isn't in the card picker | Restart Home Assistant, then hard-refresh the browser |
| No *Last 7 days* / *Average per week* | Your key needs the "See what you watched and when" permission, and *Fetch watch history* must be on |
| No *Monthly wrap* or *Last 12 months* section | Your key needs the "See what you watched and when" permission, and *Fetch watch history* must be on. The wrap appears as soon as something is watched in the running month |
| Entities missing after changing the key's permissions | They appear about an hour later, or reload the integration (**Settings > Devices & services > Refract > ⋮ > Reload**) |
| The card says *Refract can't be reached* | Every Refract sensor is unavailable: the integration can't reach Refract, or its key was revoked (Home Assistant then asks you to re-authenticate). The card comes back by itself. *Check the integration* (administrators) opens the integration page |
| No *Most watched* section | Add a TMDB key in the options. It shows *Still building* while the details are collected, which takes a few updates |
| No posters | Add a TMDB key in the options, wait for the next update, and check `show_posters` isn't `false` |
| No *Upcoming movies* section | It needs a TMDB key in the options. Only movies on your watchlist with a release still ahead are listed |
| A game has an icon instead of a cover | The game isn't on Steam, or its name or year there differs from Refract's. Games without a match are tried again after a week |
| Posters and *Most watched* stopped | A repair *TMDB rejected your API key* appears under **Settings → System → Repairs**. Open it, enter a new key (or leave it empty to turn TMDB off), and it is applied right away |
| Setup says the key is rejected | Check it was copied in full (it starts with `rfk_`) and wasn't revoked |

**Diagnostics.** When you report a problem, attach the diagnostics: **Settings → Devices & services → Refract → ⋮ → Download diagnostics**. It has the library size, how far the TMDB lookups are, the leaders of *Most watched* and the months of the wrap. Your keys, your name and the titles in your library are left out.

Enable debug logging as well:

```yaml
logger:
  logs:
    custom_components.refract: debug
```

## Development

```bash
git clone https://github.com/Big-Edge2297/ha-refract
```

Copy or symlink `custom_components/refract` into your Home Assistant `config/custom_components/` folder and restart.

```bash
pip install pytest && python -m pytest -q tests --ignore=tests/ha   # history, backlog, calendar logic, translations
cd frontend && npm ci && npm test && npm run build                  # the dashboard card
pip install -r tests/ha/requirements.txt && python -m pytest -p pytest_homeassistant_custom_component -q tests/ha   # the integration inside Home Assistant (Python 3.14)
```

The card's source is in `frontend/`; the built file is committed in `custom_components/refract/www/` and CI fails if it doesn't match. See [docs/dashboard-card.md](docs/dashboard-card.md#development).

More in [docs/development.md](docs/development.md): the tests, the dependency updates and what to do with a Dependabot pull request.

Releases: tag `vX.Y.Z` to match `manifest.json`'s `version`, and add the changes to [CHANGELOG.md](CHANGELOG.md).

## License

MIT

The country flags use the *Twemoji Country Flags* font from [country-flag-emoji-polyfill](https://github.com/talkjs/country-flag-emoji-polyfill) (MIT), whose flag artwork comes from [Twemoji](https://github.com/twitter/twemoji) and is licensed under [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/). The font is a subset of the one distributed by that project.

# Changelog

## 0.15.1 (2027-01-01)

- **Changed:** the card knows the new `upcoming_episodes` sensor (for dashboards that use it; the card itself shows no new section)
- **Internal:** the yearly wrap arrow test no longer depends on the year it runs in

## 0.15.0 (2026-12-30)

- **Added:** *Upcoming movies* and *Upcoming games* sections, each also a card of its own, with posters or Steam covers (a movie or gamepad icon without one), the release day, *In theaters* or *Digital* for movies, and a countdown in your language; a release within a week is highlighted
- **Added:** options `upcoming_length`, `show_upcoming_movies` and `show_upcoming_games`
- **Security:** a game cover is shown only when it is an `https://shared.akamai.steamstatic.com` store image address

## 0.14.0 (2026-12-21)

- **Performance:** the card file is 203 KB instead of 318 KB; the editor (`refract-card-editor.js`) and the flag font (`flags.woff2`) are files of their own, fetched only when needed
- **Performance:** formatters are made once, so the card redraws about 14× faster after an update on slow devices; the card no longer looks for its entities on every state change while it finds none
- **Changed:** **Mark watched** no longer asks Home Assistant for an extra refresh (the action does it)
- **Fixed:** the wrap keeps the month (and the year) you opened when a new month (or year) starts
- **Fixed:** the *Still to finish* card's description in the card picker

## 0.13.1 (2026-12-15)
- No card changes; version kept in step with the integration

## 0.13.0 (2026-12-09)
- **Fixed:** on phones, the Streak dots spread across the panel and the Average per week line stretches to its width
- **Fixed:** a second copy of the card on the page no longer logs an "already been used" error
- **Changed:** game and longest-binge rows in the wrap are as tall as their text

## 0.12.0 (2026-12-08)
- **Added:** a *Games* part on the overview page of the monthly and yearly wrap (hours played, games played, the three most played), when the integration reports play sessions
- **Added:** the longest binge on the *Moments* page of a month and a year
- **Added:** five texts in all eight languages

## 0.11.0 (2026-11-30)
- **Security:** an image is shown only when it is an `https://image.tmdb.org` address; colors in the configuration must be a hex color, `rgb()`/`hsl()`, a CSS variable or a color name; bar widths stay between 0 and 100
- **Added:** tests with hostile text, addresses and colors in every view, and a check that the card's source makes no requests of its own and uses no `innerHTML` or `eval`
- **Changed:** the demo page's stand-in posters are served by `npm run docs:screenshot`

## 0.10.0 (2026-11-25)
- **Added:** the yearly wrap, a **Year** view of the monthly wrap for a whole calendar year (option `wrap_year`: `auto` in December and January, `always`, `never`)
- **Added:** "About N weeks / months / years at your current pace" under the total in *Still to finish*
- **Added:** a trend line of the last 12 weeks in *Average per week*
- **Added:** `npm run docs:screenshot` and `npm run check:visual` (Playwright, installed on demand)
- **Changed:** the *What you watched* bar of the wrap is a smooth blended bar
- **Changed:** the wrap's colored pages are deeper so white text has at least 4.5:1 contrast, and the secondary text is lighter
- **Changed:** transitions are turned off when the viewer asks to reduce motion

## 0.9.3 (2026-11-23)
- **Fixed:** the legend under *What you watched* on the monthly wrap's *Your tastes* page is light instead of grey, so it can be read on the colored page
- **Changed:** the monthly wrap shows the hours of an estimated month as a plain number, without the "~"; the note *Hours are estimated from average runtimes* stays

## 0.9.2 (2026-11-23)
- **Changed:** the *Time spent* and *Library* bars are one smooth pill where the colors flow into each other (a single gradient, blended in OKLab where the browser supports it), with no gaps or seams at any display scaling
- **Changed:** the last tile under the total watch time is called *Episodes*, so it stays on one line on a phone; translated in the seven languages

## 0.9.1 (2026-11-23)
- **Fixed:** the number above a bar in *Last 7 days* is the day's episodes plus movies. It counted only episodes, so a day with just a movie had no number
- **New:** the duration format `months` (8mo 23d 2h), now the default. A month is 30.4375 days, as in the fun stat. The totals use short units right behind the number; the formats `days_hours`, `hours` and `auto` are unchanged
- Translated: the unit *month* and its abbreviation in the seven languages

## 0.9.0 (2026-11-22)
- **New:** the top tiles are Titles, Movies, TV Shows, Anime, Games and Episodes watched, in a grid of three columns (one row for up to three tiles, two rows of two for four). TV Shows and Anime show the different titles watched (`stats_shows_titles`, `stats_anime_titles`), Games the games played (`stats_games_played`), each as a label and a number with nothing under it. Episodes watched still adds up the episodes
- **New:** the *Time spent* section (formerly *Watch time*) includes the games: a fourth bar and list row from `stats_games_play_minutes`, labeled with `hero.games`, colored with `--c-games` / `color_games` (default `#d6409f`, in the editor). The row is left out when there is no time played. `watch.title` is *Time spent* in all languages; `show_watch_time` and `watch_time_style` keep their names
- **Changed:** the tiles *Library* and *Movies seen* are *Titles* and *Movies* (translation keys `hero.titles` and `hero.movies`; the Library section keeps its name)
- Translated in all seven languages; the demo page has the games and title figures

## 0.8.1 (2026-11-17)
- No changes to the card; the version follows the integration

## 0.8.0 (2026-11-17)
- **New:** `Model.status` (`ok`, `waiting`, `unavailable`) and the card state *Refract can't be reached* / *Waiting for Refract* (`_unreachable`), also for the single-section cards. The demo page has a switch for it
- Dependabot for npm (`/frontend`) and the GitHub actions, and a weekly `npm audit` workflow; a card update needs `npm run build` committed (see `docs/development.md`)

## 0.7.4 (2026-11-14)
- **New:** the running month as the first wrap (`partial`, `elapsed_days` in the month data): light green (`.wrap-pages.partial`), *So far* pill, rates over the days so far, faded future days
- **New:** `show_backdrops` (default on): blurred poster behind `.panel.next` and the moments wrap page
- **New:** the `year_heatmap` section (`_yearHeatmap`) and `refract-year-heatmap-card`, option `show_year_heatmap`; the calendar scrolls sideways on narrow cards (`.hm-scroll`, scrolled to the end in `updated()`)

## 0.7.3 (2026-11-13)
- **Changed:** *Most watched* keeps two columns on narrow cards and uses a container query (`@container picks (max-width: 400px)`) for smaller tiles, instead of switching to one column
- **Changed:** on the first wrap page the hours are centered in the free space (`.wrap-body` is a column and `.wrap-hero` takes the rest), so the page has no empty bottom

## 0.7.2 (2026-11-13)
- **New:** `wrap_style: pages` (default) renders the monthly wrap as app-style pages (story bar, swipe, tap zones, arrow keys, one highlight per page); `tabs` keeps the 0.7.0 look. New texts in all languages
- **New:** single-section cards, generated from `SECTION_CARDS` in `src/section-cards.ts` (a subclass of the main card that sets `_only`) and a trimmed editor (`refract-section-card-editor`, `section` property). `getConfigElement` of each card creates that editor for its section
- A single-section card ignores `layout` and the `show_*` switches; `top_picks_items` applies to it

## 0.7.1 (2026-11-12)
- **Fixed:** *Next up* passes over a show with 0 episodes remaining (to the next show with episodes waiting, or the empty state) when the integration still offers it
- **Fixed:** the *Catch-up* bars show watched progress of the aired episodes, like the Next up bar, instead of the size next to the biggest backlog (that one stays as the fallback when `aired_episodes` is missing)

## 0.7.0 (2026-11-11)
- **New:** the *Monthly wrap* section (`sensor.*_monthly_wrap`, option `show_monthly_wrap`): month arrows and four tabs (Overview, Tastes, Patterns, Moments), with new texts in all languages
- Default order: `monthly_wrap` comes after `top_picks`; a custom `section_order` gets it at the end

## 0.6.0 (2026-11-10)

- **New:** the card is translated into German, French, Spanish, Italian, Dutch, Portuguese and Polish (`src/translations`), with plural forms per language (`tn()` in `localize.ts`, using `Intl.PluralRules`). Short duration units follow the language
- **Changed:** the plural keys of English changed to one scheme (`unit.day` = days, `unit.day_one` = day, `picks.sub`, `fun.months_one`, ...); `durationParts` now returns `unit` as `unit.day`, `unit.hour` or `unit.min` with the number `n`
- **Changed:** *Most watched* tiles use one column when the card is narrow; the hours stay together with their number
- The demo page has a language selector; `docs/translations.md` explains how to add a language

## 0.5.5 (2026-11-10)
- **New:** tap a *Most watched* tile with an arrow to see places 2 and 3; a progress bar while TMDB details are collected
- **Changed:** flags use an embedded *Twemoji Country Flags* font (a woff2 in `src/assets`, bundled as a data URL), so they also show on Windows. The bundle grows by about 105 KB. Credit in the README

## 0.5.4 (2026-11-09)
- **Changed:** *Most watched* is ranked by number of titles (hours break ties), TV directors and writers need a quarter of a show's episodes, and TV genres use the movie names. The card itself is unchanged

## 0.5.3 (2026-11-08)
- **Changed:** the *Most watched* tiles (`top_picks_items`) only apply to the Custom layout and are only in the editor for Custom (under **Sections**). Full shows all six tiles; Compact hides the section. A card with `top_picks_items` and no `layout` is read as Custom

## 0.5.2 (2026-11-08)
- **Fixed:** the card finds the *Most watched* sensor under its old id `sensor.*_most_watched` too (Home Assistant keeps the id registered by 0.5.0). Update the card, hard-refresh, no renaming needed

## 0.5.1 (2026-11-08)
- **Fixed:** the *Most watched* section never appeared because the integration's sensor was called `most_watched` instead of `top_picks`. The card is unchanged; update the integration and restart

## 0.5.0 (2026-11-08)
- **New:** the *Most watched* section (top actor, director, writer, decade, genre and country with photos, a flag and icons), built from TMDB. New options `show_top_picks` and `top_picks_items`
- Default order: after *Last 7 days*; a custom `section_order` gets it at the end
- Needs the TMDB key of the integration; the section hides itself without the `top_picks` sensor

## 0.4.6 (2026-11-08)
- **New:** seven more fun stats (`flights`, `sleep`, `movies`, `seasons`, `marathons`, `moon`, `imdb`); `rotate` cycles through all ten
- **Changed:** *Watch time* and *Library* default to the breakdown list instead of the compact bar. Set `watch_time_style` / `library_style` to `bar` to keep the bar
- The screenshot shows the breakdown lists

## 0.4.5 (2026-11-08)
- **Changed:** with the Custom layout, the editor shows **Section order** directly under **Sections**

## 0.4.4 (2026-11-08)
- **New:** `layout: custom`. *Layout* is now Full, Compact or Custom
- **Changed:** Full shows every section; Compact shows *Total watch time*, *Still to finish* and *Next up*. The `show_*` switches and `section_order` only apply to Custom, and the editor shows the **Sections** switches and **Section order** only for Custom
- **Changed:** *Library* bar legend reads **Watched · 803**; *Watch time* bar reads **TV shows · 78%** (no brackets)
- Cards with no `layout` that hide sections or set a `section_order` are treated as Custom, so existing dashboards look the same

## 0.4.3 (2026-11-08)
- **Changed:** *Still to finish* shows only the total and the movies / TV shows (and anime) counters: the hours line, the "Not counting N shows..." note and the episodes / started / not started line are removed
- **Changed:** the card settings are ordered *Layout*, *Duration format*, *Watch time style*, *Library style*, then the catch-up and airing rows
- Needs integration 0.4.3 for the corrected *Still to finish* figures (shows without an episode count now come from TMDB)

## 0.4.2 (2026-11-08)
- **Changed:** the *Still to finish* total looks exactly like *Total watch time*: same size and color, written out as 26 days 5 hours
- **Changed:** *Still to finish* moves below *Library* and above *Streak* in the default section order (a configured `section_order` is unaffected)
- **Removed:** the "Estimate: shifts as episodes air..." note under the *Still to finish* total

## 0.4.1 (2026-11-08)
- **Changed:** the *Still to finish* total uses the same font as *Total watch time*, written as 26d 5h

## 0.4.0 (2026-11-08)
- **New:** *Still to finish* section (needs the integration's new `still_to_finish` sensor): estimated time left for the movies and shows you haven't finished, with rows for movies, TV shows and anime. Switch: `show_still_to_finish`; it is part of *Section order*
- **New:** `watch_time_style: list` shows the watch time split as a breakdown list (bar plus one row per kind with time and percentage). Selectable in the card settings
- Older integrations still work: the new section simply doesn't appear until the sensor exists

## 0.3.9 (2026-11-08)
- **New:** `library_style: list` shows the library like the Refract app's status breakdown (bar plus one row per status with count and percentage); `bar` stays the default
- **New:** episodes watched are shown above each bar in *Last 7 days*
- **Changed:** library statuses use the app's wording and colors (Watched, Up to Date, Watching, Plan to Watch, On Hold, Dropped)
- **Changed:** in *Average per week* the percentage sits on the bottom row beside the streak's *Longest* line, and the episodes-and-movies line is centered
- **Changed:** removed *Back to up next*; the original show's row in the backlog takes you back while another show is pinned

## 0.3.8 (2026-11-07)
- **New:** tap a show in the catch-up backlog to show it in Next up and mark its next episode watched. **Back to up next** returns to the default; the tile follows the show to its next episode after marking
- **Changed:** removed the "Ready now" badge from the catch-up backlog
- **Changed:** a pending "Mark watched?" confirmation is cancelled when the tile switches to another show or episode
- Older integrations still work: the next episode is then read from the *Shows waiting* sensor, which covers the first few shows

## 0.3.7 (2026-11-07)
- **New:** change the order of the sections in the card settings (*Section order*) or with `section_order` in YAML. The header stays on top, streak and average share a row when they are neighbours, and the compact layout follows the same order

## 0.3.6 (2026-11-07)
- **Changed:** the summary tile says **Episodes watched** instead of "Episodes"
- **Changed:** *Watch time* shows the percentage after each title, e.g. *TV shows (78%)*, *Movies (20%)*, *Anime (2%)*, rather than on a separate line

## 0.3.5 (2026-11-07)

- No card changes (an integration fix: the manifest of 0.3.4 was empty)

## 0.3.4 (2026-11-07)
- **New:** the library bar shows every status you use, including **On hold** and **Dropped**, instead of lumping them into "Other". Other statuses Refract may add appear with a readable name
- New styling variables `--refract-color-on-hold` and `--refract-color-dropped`
- With an older integration version (no `by_status` data) the bar keeps the four main statuses plus "Other"

## 0.3.3 (2026-11-07)
- **Fixed:** durations under a day no longer show a zero ("about 21 h" instead of "about 0 d 21 h"), including in the watch-time split
- **New:** *Average per week* shows how many episodes and movies that is, under the hours
- **New:** *Airing this week* shows Premiere and Finale pills and the air time (in your time zone and 12/24 hour setting) when Refract knows it
- The percentage under *Average per week* is hidden unless the earlier period was a fair baseline (see the integration changelog)

## 0.3.0 (2026-11-07)
A redesigned card with new sections.

- **New:** Last 7 days (episodes and movies per day, with the busiest day), Average per week (estimated hours with the change against the previous 4 weeks), Catch-up backlog, Airing this week
- **New:** poster beside Next up and in the catch-up backlog, with the first letter as a fallback (needs a TMDB key in the integration options)
- **New:** each section has its own switch: `show_average`, `show_last_7_days`, `show_catchup`, `show_airing`, `show_posters`, plus `airing_length`
- **Changed:** the fun stat is a highlighted pill under the big watch time number
- **Changed:** the library is a status bar (the donut is gone) and sits below the watch time split
- **Changed:** the streak is a new tile with seven dots and your longest streak; the gauge and its switch are gone
- **Changed:** the waiting queue is now the catch-up backlog; `show_queue` keeps working as an alias for `show_catchup`
- `streak_style` and `show_streak_toggle` are ignored

## 0.2.0 (2026-11-05)
The card now ships inside the Refract integration instead of as a separate HACS plugin.

- Built into `custom_components/refract/www/` and loaded by the integration
- Safe to load alongside the old standalone copy: the first one wins and a console warning explains
- No changes to configuration or behavior

## 0.1.1 (2026-11-04)
- README screenshot and generic examples
- GitHub Actions validation (HACS and build checks)
- No changes to the card itself

## 0.1.0 (2026-11-04)
First release.

- Watch time summary in days and hours, with a rotating fun stat
- Library donut and status bar (completed, up to date, watchlist, in progress, other)
- Watch time split by TV shows, movies and anime
- Streak as a gauge or as seven day dots, switchable on the card
- Next up tile with episode progress and premiere/finale badges
- Waiting queue from the Shows waiting sensor
- Optional "Mark watched" button (off by default)
- Visual editor, automatic entity discovery, compact layout, color options

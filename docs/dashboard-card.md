# Refract Stats Card

The dashboard card that ships with the [Refract integration](https://github.com/Big-Edge2297/ha-refract). It turns your Refract sensors into a readable card: how long you've watched, what's in your library, your streak, and what to watch next.

![Refract Stats Card](dashboard-card.png)

## What it shows

| Section | What you see | Needs |
|---|---|---|
| **Watch time** | Total time as months, days and hours (8mo 23d 2h), six tiles (Titles, Movies, TV Shows, Anime, Games and Episodes) and the fun stat in a highlighted pill ("about 8.8 months of nonstop viewing") | profile stats |
| **Time spent** | Shows, movies, anime and games as a stacked bar with readable durations and shares (games from *Stats games play minutes*, left out until you have played something). Shown as a breakdown list by default, with the time and share on one row per kind. Choose a compact bar instead, with the share after each title (TV shows · 75%) | profile stats |
| **Library** | Every status you use, named and colored as in the Refract app: Watched, Up to Date, Watching, Plan to Watch, On Hold, Dropped (and any other status Refract adds). Shown as the full breakdown list with counts and percentages by default. Choose a compact bar instead, with a legend (Watched · 803) | library |
| **Still to finish** | The time left to watch the movies and shows you haven't finished (Plan to Watch, Watching and On Hold), as in the Refract app: the total, and one row each for movies, TV shows and anime (only when you have anime to finish) with the number of titles and the time left. Under the total it says how long that would take at your current pace ("About 5 years at your current pace"), worked out from the average per week | library |
| **Streak** | Current streak in big numbers, seven day dots and your longest streak | profile stats |
| **Average per week** | Estimated hours per week over the last 4 weeks, how many episodes and movies that is, the change against the 4 weeks before, and a small line with the viewings of each of the last 12 weeks | watch history |
| **Last 7 days** | Episodes and movies per day as stacked bars, with the busiest day named | watch history |
| **Most watched** | Your top actor, director, writer, decade, genre and country, each with a profile photo (people), a flag (country) or an icon, and the number of titles and hours behind it. Worked out from TMDB, see [Most watched](#most-watched) | library + TMDB key |
| **Monthly wrap** | One set of pages for the running month and for each finished month, with four pages: Overview, Tastes, Patterns and Moments. See [Monthly wrap](#monthly-wrap) | watch history |
| **Year heatmap** | A calendar of the last 12 months, one square for each day, shaded by how much you watched. See [Year heatmap](#year-heatmap) | watch history |
| **Next up** | The show (with poster), episode number and name, progress through aired episodes, premiere or finale badges and an optional **Mark watched** button. A show with nothing left to watch is skipped. Tap a show in the catch-up backlog to show it here instead | history |
| **Catch-up backlog** | How many aired episodes are waiting across all your shows, an estimate of the time, and a row for each backlog. The bar shows how many of that show's aired episodes you have already watched, like the Next up bar, so it is never full while episodes are waiting; the number is how many are waiting | history |
| **Airing this week** | Episodes airing in the next 7 days for the shows you follow, with premiere and finale pills and the air time when Refract knows it | library |
| **Upcoming movies** | The next 10 movies on your watchlist coming out in the next year, soonest first: the poster, the release day, whether it is in theaters or digital, and a countdown ("in 9 days"). A release within a week is highlighted. See [Upcoming movies and games](#upcoming-movies-and-games) | library + TMDB key |
| **Upcoming games** | The next 10 games you plan to play coming out in the next year, with their Steam cover (or a gamepad icon), the release day and a countdown. A game out today says *Out today* | library |

Sections hide themselves when their sensors don't exist, so a read-only API key still gives a clean card.

## When Refract can't be reached

If every Refract sensor is unavailable, the card says **Refract can't be reached** instead of showing an empty card. This is the case when the integration can't reach Refract, or isn't loaded, for instance after its key was revoked. It shows your data again by itself when Refract answers, so there is nothing to do on the card. Administrators also get a **Check the integration** button that opens the integration's page. Right after Home Assistant starts, before the first update has arrived, the card says **Waiting for Refract**. If only some sensors are unavailable (for instance Most watched without a TMDB key), the card shows the rest as usual. The single-section cards show the same messages.

## Single-section cards

Besides the full card, every section is also available as a card of its own, so you can place them separately in a Sections or masonry dashboard. They appear in the card picker as **Refract: ...**. Each one shows just its section, without the header, and takes the same `entity` as the full card, an optional `name` that becomes its title, and the settings that matter for that section.

| Card type | Section | Settings besides `entity` and `name` |
|---|---|---|
| `custom:refract-total-watch-time-card` | Total watch time | `duration_format`, `fun_stat`, `fun_stat_mode` |
| `custom:refract-watch-time-card` | Time spent by kind | `duration_format`, `watch_time_style` |
| `custom:refract-library-card` | Library | `library_style` |
| `custom:refract-still-to-finish-card` | Still to finish | `duration_format` |
| `custom:refract-streak-card` | Streak | none |
| `custom:refract-average-card` | Average per week | `duration_format` |
| `custom:refract-last-7-days-card` | Last 7 days | none |
| `custom:refract-most-watched-card` | Most watched | `top_picks_items` |
| `custom:refract-monthly-wrap-card` | Monthly wrap | `wrap_style`, `wrap_year`, `show_backdrops` |
| `custom:refract-year-heatmap-card` | Year heatmap | none |
| `custom:refract-next-up-card` | Next up | `show_posters`, `show_backdrops`, `show_actions`, `confirm_actions` |
| `custom:refract-catch-up-card` | Catch-up backlog | `queue_length`, `show_posters` |
| `custom:refract-airing-card` | Airing this week | `airing_length` |
| `custom:refract-upcoming-movies-card` | Upcoming movies | `upcoming_length`, `show_posters` |
| `custom:refract-upcoming-games-card` | Upcoming games | `upcoming_length`, `show_posters` |

```yaml
type: custom:refract-next-up-card
entity: sensor.refract_<username>_next_up
show_actions: true
```

A single-section card ignores `layout` and the `show_*` switches, because it is the section. The tiles of *Most watched* are chosen with `top_picks_items`, as in the Custom layout. A card says *Nothing to show here yet* when its section has no data, for instance a Monthly wrap card without watch history. The card editor of a single-section card offers only the settings of its section.

## Languages

The card shows in the language of your Home Assistant profile: German, French, Spanish, Italian, Dutch, Portuguese and Polish, or English for any other language. The units follow the language too (days, hours, and the short forms such as `j` for jours in French). The card editor itself stays in English. See [Translations](translations.md).

## Monthly wrap

The *Monthly wrap* section is the integration's own version of the wraps in the Refract app: one summary for each completed month, up to the last 12.

![The running month in green, and the four pages of a finished month](monthly-wrap.png)

By default it looks like the app: four colored **pages**, with a story bar on top. Turn the pages with a tap on the left or right side, a swipe, the arrow keys, or by tapping a segment of the story bar. The arrows next to the month go back and forward through the months. The pages are:

- **Your month, wrapped** (purple): the hours watched, with the change against the month before, how many episodes, movies, shows and anime, and your items per day, weekend share and best streak. When Refract has play sessions for your games, a *Games* part follows: hours played, games played and your three most played games.
- **Your tastes** (pink): shows, anime and movies as a share of the titles you watched, your top genres, and how much was a first watch and how much a rewatch.
- **Your patterns** (teal): items and hours per day, a bar for every day of the month with the busiest day highlighted, your busiest day of the week, the share watched on weekends, your best streak and the days you watched something.
- **Your moments** (orange): the three most watched titles with their posters, and the countries you watched a title from for the first time.

Each page opens with one sentence about the month, like the highlights in the app. If you prefer the compact version, set `wrap_style: tabs` (or choose *Tabs* in the editor): the same pages as four tabs in a small card.

### Yearly wrap

In **December and January** the wrap gets a **Year** button next to its arrows. It turns the card into the same four pages for a whole calendar year: *Your year, wrapped* (hours, episodes, movies, shows and anime, and the change against the year before), *Your tastes*, *Your year in months* (a bar for each month, the busiest month and day, the best streak across the whole year and the active days) and *Your moments* (the most watched titles). The running year is marked *so far* and counts the days that have gone by; in January the card opens on the year that just ended. The arrows go between years (the running one and up to two earlier ones with something watched) and the button goes back to the months.

The *Moments* page of a month and of a year also shows your **longest binge**: the most episodes of one show on one day, from two episodes.

Set `wrap_year: always` to have the button all year round, or `wrap_year: never` to hide it. The yearly figures are in the `years` attribute of the wrap sensor.

![The four pages of the yearly wrap](yearly-wrap.png)

It is built from your watch history, so it needs **Fetch watch history** turned on in the integration options. Genres, posters and the first countries also need the TMDB API key, and show up as the TMDB details come in (the same details *Most watched* uses). Without a key you still get everything else.

Differences from the Refract app, because the API doesn't provide them: there is **no time of day** (the history only has the day, so no peak hour or hourly chart), **no community rank** and **no ratings**. The hours use the runtimes in your history where they exist, and average runtimes otherwise; a note under the tiles (*Hours are estimated from average runtimes*) says when they are partly estimated. A rewatch is counted when Refract says so for a movie, or an episode has been rewatched. The "first from a country" needs the TMDB details of every title in your history, so it says *Still collecting details from TMDB* until they are all there. 

**The running month comes first.** The first wrap is always the current month, in **green** with a *So far* label, and its title reads *Your month so far*. It shows the same four pages as the finished months, for the days that have passed: the rates (items and hours per day, active days) count only those days, the days to come are faded in the daily bars, and there is no comparison with the month before, because that month is over. When a month ends, the next one starts and the finished one takes its own color. The running month appears as soon as there is something watched in it.

The section is part of the Full layout and not shown in Compact. In the Custom layout, `show_monthly_wrap` switches it on or off. The sensor is `sensor.*_monthly_wrap`: its state is the number of items in the newest **finished** month, and the `months` attribute has all the months for your own cards, with the running month first (marked `partial: true`, with `elapsed_days`).

## Most watched

The Refract API doesn't say which actors, directors, genres or countries you watch most, so the integration works it out with [TMDB](https://www.themoviedb.org). It needs the same free TMDB API key as the posters. Without a key the section doesn't appear.

- **How it counts.** Every watched title counts once for each of its actors, directors, writers, genres and countries, and the one with the most titles wins, like in the Refract app. When two are level, the one with more hours wins. The hours are the time you spent on those titles: a movie for its runtime times the times you played it, a show for the episodes you watched times the episode runtime. The decade comes from the release year (the first air date for shows). Titles on your watchlist that you haven't watched don't count.
- **Actors** are the top billed cast of each title (10 people), so a guest appearance doesn't count. **Directors** and **writers** of a show only count when they made at least a quarter of its episodes (TMDB lists everyone who worked on a single episode), and the creators of a show always count as writers. TMDB has less writing data for TV than for movies. **Genres** use the movie names, so TMDB's TV genres *Action & Adventure* and *Sci-Fi & Fantasy* count as Action and Adventure, and as Science Fiction and Fantasy.
- **It fills in over time.** The first time, the integration asks TMDB for the credits of every title you watched, the most watched ones first, a batch on each update. The section says *Still building* and shows a progress bar with *Collecting details from TMDB · 812 of 896 titles* until it is done (then *Based on 812 of 896 titles*), and the leaders are already right for the titles that count most. Details are cached on disk and looked at again only after about six months, so later updates cost nothing.
- **It can differ from the Refract app.** This is our own calculation from TMDB's data, so the numbers and some names may not match what the app shows. Titles TMDB doesn't know are left out.
- **Runners-up.** A tile with a small arrow next to its title opens when you tap it and shows places 2 and 3 of that ranking, with their titles and hours. Tap again to close it. Tiles with no runners-up have no arrow.
- **Photos** are loaded by your browser from `image.tmdb.org`, like the posters. A person without a photo shows their initials.
- **Flags** are drawn with a small flag font built into the card, so they look the same on Windows, which has no flag emoji, and everywhere else. Nothing is loaded for them from the internet.
- **Layouts.** The Full layout shows all six tiles and Compact doesn't show this section. Only the Custom layout lets you pick which tiles to show, and in which order, with `top_picks_items` (for example `[actor, director, writer, decade]`), and hide the whole section with `show_top_picks`. In the editor both are under **Sections**.

## Year heatmap

![The year heatmap on a wide card and on a phone](year-heatmap.png)

The *Year heatmap* (titled *Last 12 months* on the card) is a calendar of the last 12 months, like the activity graph on GitHub. Each square is a day and each column a week (Monday to Sunday), from the oldest week on the left to this week on the right. A darker square is a day with more episodes and movies, scaled to your busiest day. Point at a square to see the day and the count. Under it are the items watched, the days you watched something and your best streak in those 12 months.

On a narrow card, such as a phone, the squares keep a readable size and the calendar scrolls sideways. It starts at the latest weeks, so you scroll back to see the earlier months. A wide card shows the whole year at once.

It is built from the same per-day data as the monthly wrap (the running month and up to 12 finished months), so it needs **Fetch watch history** and no TMDB key. It is part of the Full layout and not shown in Compact; in the Custom layout, `show_year_heatmap` switches it on or off. As a card of its own it is `custom:refract-year-heatmap-card`.

## Upcoming movies and games

**Upcoming movies** lists the next 10 movies on your Refract watchlist with a release still ahead, up to a year out. For each one the integration asks TMDB for its release days and shows the next one: the first release in cinemas anywhere, or the first digital release once the movie is already in cinemas. A movie TMDB has no such dates for shows TMDB's own release day, without *In theaters* or *Digital*. It needs a TMDB key, like the posters; without one the section isn't there.

**Upcoming games** lists the next 10 games you plan to play that come out in the next year, from Refract's calendar (the same release days as in the calendar entity). Refract has no pictures of games, so the covers come from the Steam store: see [Game covers](../README.md#game-covers). A game that isn't on Steam, or whose name or year differs there, shows a gamepad icon instead.

Both show 5 rows before *Show all* (`upcoming_length`), and `show_posters: false` turns the posters and covers off.

## Posters

Posters appear beside **Next up** and in the **Catch-up backlog** when you add a free [TMDB](https://www.themoviedb.org) API key to the integration: **Settings → Devices & services → Refract → Configure → TMDB API key**. Without a key the card shows no posters and nothing changes. A show without a poster shows its first letter instead.

With posters on, a **blurred poster backdrop** sits behind the Next up tile and behind the *Your moments* page of the monthly wrap, faded so the text stays readable. Turn it off with `show_backdrops: false` (a switch in the editor). It uses the posters the card already has, so it needs no extra setup.

Turn posters off in the card with `show_posters: false`.

## Installation

Nothing to install separately. The card is bundled with the integration and loads automatically.

1. Install or update the Refract integration (through the Marketplace, or HACS before Home Assistant 2026.11).
2. Restart Home Assistant.
3. Hard-refresh your browser (Ctrl+Shift+R, or Cmd+Shift+R on a Mac). In the mobile app, use **Settings → Companion app → Troubleshooting → Reset frontend cache**.
4. Edit a dashboard, choose **Add card** and search for **Refract stats**.

No dashboard resource needs to be added by hand.

Requires Home Assistant 2025.1 or newer.

### Coming from the standalone card?

Earlier versions of this card were a separate HACS download (`Big-Edge2297/ha-refract-card`). Your existing cards keep working with the same configuration. To avoid two copies loading:

1. In **Settings → Marketplace** (or HACS before Home Assistant 2026.11), open **Refract Stats Card** and remove it.
2. Under **Settings → Dashboards → ⋮ → Resources**, delete any `refract-stats-card.js` entry that's still listed.
3. Restart Home Assistant and hard-refresh the browser.

If both copies are present, the first one loaded wins and the browser console shows a warning.

## Adding the card

Use the visual editor: **Edit dashboard → Add card → Refract stats**, then pick any entity from your Refract account. The card finds the rest on its own.

Or in YAML:

```yaml
type: custom:refract-stats-card
entity: sensor.refract_<username>_next_up
```

Replace `<username>` with your own: the entity ID is whatever your Refract entities are called in Home Assistant (check **Settings → Devices & services → Entities**). Any Refract entity works as the `entity`, and the card finds the other sensors of the same account. The visual editor avoids typing it at all.

### Layouts

The `layout` option decides which sections the card shows:

| Layout | What it shows |
|---|---|
| `full` (default) | Every section, in the default order |
| `compact` | Total watch time, still to finish and next up |
| `custom` | Only the sections you switch on, in the order you choose |

`full` and `compact` ignore the `show_*` switches and `section_order`. In the visual editor, the **Sections** switches and **Section order** appear only when **Custom** is selected.

```yaml
type: custom:refract-stats-card
entity: sensor.refract_<username>_next_up
layout: compact
```

### Custom layout

Set `layout: custom`, then switch sections on or off and put them in the order you like. For example, a slimmer card without the weekly charts and the airing list:

```yaml
type: custom:refract-stats-card
entity: sensor.refract_<username>_next_up
layout: custom
show_average: false
show_last_7_days: false
show_airing: false
```

Change the order of the sections in the editor under **Section order** (arrows move a section up or down), or in YAML with `section_order`. The header always stays on top. Sections you leave out of the list follow in their default position, and the `show_*` switches still decide what is shown.

```yaml
type: custom:refract-stats-card
entity: sensor.refract_<username>_next_up
layout: custom
section_order:
  - next_up
  - airing
  - hero
```

The default order is `hero`, `watch_time`, `library`, `still_to_finish`, `streak`, `average`, `last_7_days`, `top_picks`, `monthly_wrap`, `year_heatmap`, `next_up`, `catchup`, `airing`. `streak` and `average` share a row when they are next to each other.

Cards from before 0.4.4 that have no `layout` but hide sections or set a `section_order` are treated as `custom`, so they keep looking the same. A card that sets `layout: full` explicitly now always shows everything.

## Configuration

| Option | Default | Description |
|---|---|---|
| `entity` | | **Required.** Any entity of the Refract account |
| `name` | from the device | Overrides the account name in the header |
| `layout` | `full` | `full` (every section), `compact` (total watch time, still to finish and next up) or `custom` (use `show_*` and `section_order`) |
| `watch_time_style` | `list` | `list` (a bar plus one row per kind with its time and percentage, like the library list) or `bar` (a stacked bar with the share after each title; shorter) |
| `library_style` | `list` | `list` (the Refract app's status breakdown: a bar plus one row per status with its count and percentage) or `bar` (a status bar with a legend; shorter) |
| `duration_format` | `months` | `months` (8mo 23d 2h), `days_hours` (266 d 14 h), `hours` (6,398 h) or `auto` (picks the unit by size) |
| `fun_stat` | `true` | Show the fun stat pill under the watch time |
| `fun_stat_mode` | `rotate` | `rotate` (changes daily through every comparison that applies), or pick one: `months`, `workweeks`, `lotr`, `flights`, `sleep`, `movies`, `seasons`, `marathons`, `moon` or `imdb` |
| `queue_length` | `5` | Catch-up rows shown before "Show all" |
| `airing_length` | `5` | "Airing this week" rows shown before "Show all" |
| `upcoming_length` | `5` | "Upcoming movies" and "Upcoming games" rows shown before "Show all" |
| `section_order` | see above | Order of the sections under the header (list of section names). Only used by `layout: custom` |
| `show_hero` | `true` | Watch time summary and fun stat |
| `show_watch_time` | `true` | Time spent (the split of the time between TV shows, movies, anime and games) |
| `show_library` | `true` | Library (status bar or breakdown list, see `library_style`) |
| `show_still_to_finish` | `true` | Still to finish |
| `show_streak` | `true` | Streak |
| `show_average` | `true` | Average per week |
| `show_last_7_days` | `true` | Last 7 days chart and busiest day |
| `show_top_picks` | `true` | Most watched (needs a TMDB key in the integration options) |
| `show_monthly_wrap` | `true` | Monthly wrap (needs watch history) |
| `show_year_heatmap` | `true` | Year heatmap (needs watch history) |
| `wrap_style` | `pages` | `pages` (app-style colored pages) or `tabs` (a compact card with four tabs) |
| `wrap_year` | `auto` | When the wrap offers its **Year** view: `auto` (in December and January), `always` or `never` |
| `show_next_up` | `true` | Next up tile |
| `show_catchup` | `true` | Catch-up backlog |
| `show_airing` | `true` | Airing this week |
| `show_upcoming_movies` | `true` | Upcoming movies (needs a TMDB key in the integration options) |
| `show_upcoming_games` | `true` | Upcoming games |
| `top_picks_items` | all six | Tiles of Most watched, in order: `actor`, `director`, `writer`, `decade`, `genre`, `country`. Only used by `layout: custom` |
| `show_posters` | `true` | Posters (needs a TMDB key in the integration options) and the Steam covers of upcoming games |
| `show_backdrops` | `true` | A blurred poster behind Next up and behind the moments page of the wrap (needs posters) |
| `show_actions` | `false` | Show the "Mark watched" button on the next up tile |
| `confirm_actions` | `true` | Ask for a second tap before marking watched |
| `config_entry_id` | | "Mark watched" with several Refract accounts: needed when you're not an admin (the card cannot look the account up), because the action refuses to guess which account to write to |
| `color_movies` | `#2a78d6` | Movies color, used in every chart |
| `color_shows` | `#eb6834` | TV shows color |
| `color_anime` | `#1baf7a` | Anime color |
| `color_games` | `#d6409f` | Games color |
| `color_accent` | `#6250d6` | Progress bars, streak and next up highlight |
| `entities` | | Manual overrides for discovery, see below |

The `show_*` section switches (`show_hero` to `show_upcoming_games`) only apply to `layout: custom`. `show_posters`, `show_actions` and `confirm_actions` work in every layout.

### Options from earlier versions

| Option | What happens now |
|---|---|
| `show_queue` | Still works as an alias for `show_catchup` (unless `show_catchup` is also set) |
| `streak_style`, `show_streak_toggle` | Ignored. The streak is always shown as dots; the gauge is gone |

## Mark watched

The next up tile can mark the shown episode as watched. It is **off by default**, because it changes data in your Refract account.

Turn it on in the editor under **Next up actions**, or in YAML:

```yaml
type: custom:refract-stats-card
entity: sensor.refract_<username>_next_up
show_actions: true
```

The button calls the integration's `refract.mark_episode_watched` action. It stays hidden when that action isn't available (for example when the API key can't write) or when the next episode hasn't aired yet. The editor warns you in that case.

### Marking an episode of another show

Next up normally shows one show. To mark an episode of a different show you're watching, tap its row in the **Catch-up backlog**. The Next up tile switches to that show and its next episode, and the **Mark watched** button works on it. After you mark it, the tile stays on that show and moves on to its following episode, so you can mark several in a row. To return to the show the tile started with, tap its row in the backlog (it becomes tappable while another show is shown), or tap the picked row again. The tile also returns by itself once the show has nothing left in the backlog.

Rows can be tapped only while **Next up** is shown, and only when the integration knows the show's next episode. The show already in Next up can't be tapped, because it is already there. The choice is not saved: reloading the dashboard returns to the default show. This needs integration 0.3.8 or newer for every row; with an older integration only the first few shows in the backlog can be picked.

With `confirm_actions` on (the default), the first tap changes the button to "Mark watched?" for three seconds and the second tap does it. After a successful call the card asks Home Assistant to refresh the Refract sensors; they update as soon as Refract responds.

## How the card finds your sensors

The card takes the entity you chose and finds the other Refract sensors of the same account:

1. Through the device registry: every Refract sensor on the same device.
2. By name: `sensor.<prefix><key>`, where the prefix comes from the entity you chose (for `sensor.refract_<username>_next_up` the prefix is `refract_<username>_`).

Sensors you renamed keep working through the first method. If something still isn't picked up, point the card at it directly:

```yaml
type: custom:refract-stats-card
entity: sensor.refract_<username>_next_up
entities:
  completed: sensor.my_completed_titles
  stats_streak_current_days: sensor.my_streak
```

The keys are `library_total`, `completed`, `in_progress`, `watchlist`, `up_to_date`, `movies`, `tv_shows`, `anime`, `last_watched`, `shows_waiting`, `next_up`, `username`, `catch_up`, `last_7_days`, `average_per_week`, `airing_this_week`, `upcoming_episodes`, `upcoming_movies`, `upcoming_games`, `top_picks`, `monthly_wrap`, `still_to_finish`, `stats_anime_episodes_watched`, `stats_anime_titles`, `stats_games_played`, `stats_games_play_minutes`, `stats_movies_watched`, `stats_shows_episodes_watched`, `stats_shows_titles`, `stats_streak_current_days`, `stats_streak_longest_days`, `stats_watch_time_anime_minutes`, `stats_watch_time_movies_minutes`, `stats_watch_time_shows_minutes`, `stats_watch_time_total_minutes`.

### Several accounts

Add one card per account and pick an entity from each.

## Good to know

- **Streak dots are inferred.** The sensors have no per-day history, so the seven dots are worked out from the streak length and the time of your last watch. If you watched yesterday but not yet today, today's dot is dashed and the card says there's still time. Days follow the time zone preference in your Home Assistant profile (browser or server).
- **Average per week is an estimate.** Refract's history gives dates but not runtimes, so the hours are the number of episodes and movies you watched in the last 4 weeks, multiplied by your average runtime per item (total watch time divided by titles watched). It's marked with a `~`. The percentage compares the last 4 weeks with the 4 weeks before, and is left out unless that earlier period had at least 4 viewings, so a quiet stretch doesn't make a normal month look like a huge jump.
- **Air times** follow your Home Assistant time zone and 12/24 hour setting. The day chip uses the day Refract reports, so for a show airing late in the evening it can differ from your local day if your Home Assistant time zone differs from the one in your Refract profile.
- **Months in the durations** are average months of 30.4375 days (365.25 ÷ 12), the same month the fun stat counts, so 8mo 23d and "about 8.8 months" agree. 266 days is 8mo 23d, not 8mo 26d. There is no years part: 14 months stay 14mo. Under a month the time reads like 26d 5h.
- **Last 7 days** counts the days Refract has on record. Episodes watched with no date recorded can't appear in it. The busiest day is the day with the most episodes and movies in those seven days (the latest day wins a tie).
- **Watch history is refreshed hourly**, and within 10 minutes after you mark something watched (in Home Assistant or in Refract). Turn it off in the integration options if you don't want the extra requests; *Last 7 days*, *Average per week*, the *Monthly wrap* and *Last 12 months* then disappear.
- **Next up** is the first show in Refract's up-next list that still has an aired episode to watch. Refract can keep a show you have fully watched in that list, for instance while it waits for a new season, and those are skipped, so *Shows waiting* counts only shows with episodes waiting.
- **The catch-up backlog** counts aired episodes you haven't watched across every show you're watching, including the one shown as next up. The time is an estimate from your average episode length.
- **The library** lists every status that has at least one title, taken from the `by_status` attribute of the library total sensor. Statuses are named as in the Refract app (Watched, Up to Date, Watching, Plan to Watch, On Hold, Dropped) and ordered the same way; any other status Refract adds follows with a readable name, and "paused" counts as on hold. Percentages in the list are each status's share of the titles listed. If the `by_status` attribute is missing, for example with an older integration version, the card shows the four main statuses plus **Other**, the difference between your library total and their sum, so the bar always adds up. The app's *Rewatched* line isn't shown, because the integration doesn't have that number yet.
- **Last 7 days** shows the number of things watched that day above each bar, episodes and movies together, like the height of the bar (days with nothing watched show no number). The orange part of a bar is episodes and the blue part movies.
- **Time spent** shares the time between TV shows, movies, anime and games, so the percentages are shares of all four together. The games come from *Stats games play minutes* and the row only shows once you have played something. The *Total watch time* at the top is the total Refract reports, so check there whether it counts games; the games are always in Time spent.
- **The tiles under the total watch time:** *Titles* is the size of your library and *Movies* the movies you have watched. *TV Shows* and *Anime* each show how many **different titles** you have watched, *Games* how many games you have played, and *Episodes* is the number of TV and anime episodes watched, together. A tile whose figure Refract doesn't report is left out, so a card from before Refract tracked games simply has no *Games* tile.
- **Still to finish** adds up the titles in your library that are *Plan to Watch*, *Watching* or *On Hold*; completed, up to date and dropped titles don't count. For shows you've started, the episodes are the aired ones you haven't watched (the same numbers as the catch-up backlog). For shows you haven't started, Refract's library doesn't say how many episodes there are, so the integration asks TMDB for the number of aired episodes and the episode runtime, and for movies the runtime. **This needs a TMDB API key in the integration options** (the same one used for posters); results are cached on disk, and episode counts are refreshed every few days as episodes air. Without a key, or for a title TMDB doesn't know, the show is counted but left out of the episodes and the time, and the `unknown_episode_shows` attribute of the sensor says how many. Where there is no runtime, your average runtime per movie or episode is used. It may differ a little from the Refract app, and it changes as episodes air.
- **The fun stat** needs at least a day of watch time. In `rotate` mode it changes once a day. The comparisons are approximations:

  | Mode | Comparison | Based on |
  |---|---|---|
  | `months` | Days, months or years of nonstop viewing | your total time |
  | `workweeks` | Full-time work weeks | 40 hours a week |
  | `lotr` | The extended Lord of the Rings trilogy | 12 hours 6 minutes |
  | `flights` | Flights around the world | about 44.5 hours at airliner speed |
  | `sleep` | Nights or years of sleep | 8 hours a night |
  | `movies` | Average movies back to back | 100 minutes each |
  | `seasons` | Full TV seasons | 22 episodes of 42 minutes |
  | `marathons` | Marathons run | 4 hours 30 minutes each |
  | `moon` | One-way trips to the Moon | 3 days, as the Apollo missions |
  | `imdb` | Watching the whole IMDb Top 250 | 250 films of about 130 minutes |

  A comparison that would come out below 2 is skipped, in `rotate` mode and when you pick it.

## Styling

The card follows your Home Assistant theme. These optional theme variables override its defaults:

| Variable | Used for |
|---|---|
| `--refract-color-movies`, `--refract-color-shows`, `--refract-color-anime`, `--refract-color-games` | Category colors |
| `--refract-color-accent` | Progress, streak, next up |
| `--refract-color-completed`, `--refract-color-up-to-date`, `--refract-color-in-progress`, `--refract-color-watchlist`, `--refract-color-on-hold`, `--refract-color-dropped` | Library colors for Watched, Up to Date, Watching, Plan to Watch, On Hold and Dropped. The defaults match the Refract app |
| `--refract-tile-background` | Summary tiles |
| `--refract-hero-font` | The large watch time numbers |

## Troubleshooting

**The card isn't in the card picker, or "Custom element doesn't exist: refract-stats-card"**: restart Home Assistant after updating the integration, then hard-refresh the browser. The file is served from `/refract_card/refract-stats-card.js`; opening that address while logged in should show JavaScript. If it's missing, check the Home Assistant log for "Refract card file not found".

**"Couldn't find any Refract entities"**: the chosen entity isn't from the Refract integration, or its sensors are unavailable. Pick an entity from the Refract device, or use the `entities` option.

**A section is missing**: its sensors don't exist for your API key, or are unavailable. Check Developer Tools → States for the sensor. *Last 7 days* and *Average per week* also need **Fetch watch history** turned on in the integration options.

**No Monthly wrap section**: it needs **Fetch watch history** in the integration options, and shows as soon as something is watched in the running month. The sensor is `sensor.*_monthly_wrap`. Genres, posters and firsts need the TMDB key.

**No Most watched section** (the sensor is `sensor.*_top_picks`, or `sensor.*_most_watched` if you first installed 0.5.0; the card finds both): it needs a TMDB API key under **Settings → Devices & services → Refract → Configure**, the library permission on your Refract key, and `show_top_picks` not set to `false` in the Custom layout. Right after adding the key it shows *Still building* for a while.

**No posters**: add a TMDB API key under **Settings → Devices & services → Refract → Configure**, wait for the next update (up to the update interval), and check that `show_posters` isn't `false`. Posters are loaded from `image.tmdb.org` by your browser, so an ad blocker or a restrictive network can hide them; the card then shows the first letter of the title.

**No "Mark watched" button**: `show_actions` is off (the default), the `refract.mark_episode_watched` action isn't available, or the next episode hasn't aired.

## Development

The card's source lives in `frontend/`. The built file is committed at `custom_components/refract/www/refract-stats-card.js`, which is what Home Assistant serves.

```bash
cd frontend
npm install
npm run typecheck   # TypeScript
npm test            # unit and DOM tests
npm run build       # writes ../custom_components/refract/www/refract-stats-card.js
npm run demo        # preview with sample data at http://127.0.0.1:5173
npm run docs:screenshot   # redraws ../docs/dashboard-card.png from the demo (needs Playwright, see below)
npm run check:visual      # checks the layout at a few widths and display scalings (needs Playwright)
```

`docs:screenshot` and `check:visual` drive a real browser through [Playwright](https://playwright.dev), which is not a dependency of the card because of its size: install it when you need it with `npm install --no-save playwright && npx playwright install chromium`. Add `@fontsource/roboto` (Home Assistant's font) to the same command for a picture that looks like Home Assistant, and `@mdi/font` if the machine has no internet access for the icons. `docs:screenshot` takes `--width`, `--scale`, `--theme light`, `--out` and `--pad`. `check:visual` loads the demo at three card widths and three display scalings (100%, 125%, 150%), fails when something scrolls sideways, a label of the title tiles wraps or the page logs an error, and leaves pictures of the card and the bars in `frontend/.screenshots/` to look at. Set `CHROMIUM_PATH` to use an installed browser.

The demo page has a theme switch, a width slider, a posters switch and options for layout and duration format. It replaces Home Assistant's own elements with simple stand-ins, so fonts and icons look slightly different from the real thing.

After changing anything in `frontend/src`, run `npm run build` and commit the updated files in `www/` (the card, `refract-card-editor.js`, which is only loaded when a card is edited, and `flags.woff2`, the flag font, only loaded when a flag is drawn). CI fails if it doesn't match the source. Browsers keep these files for a month: the card is fetched anew by the integration's version (`manifest.json`), the editor and the font by the card's (`frontend/package.json`). Bump both together for each release; a test checks they are the same.

### Translations

The English texts are in `frontend/src/localize.ts`, the other languages in `frontend/src/translations/<lang>.ts`. See [Translations](translations.md) for how to change a text or add a language. Missing keys fall back to English.

## License

Same as the integration.

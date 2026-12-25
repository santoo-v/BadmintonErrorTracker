# ShuttleLog · Badminton Error Tracker

A courtside web app for parents and coaches. Tap once when a player makes a mistake. Between sets, see which errors keep coming up, one thing to say to the player and a drill for later. The app works in English and Danish, saves in this browser and needs no account.

| Record | Insights | Court heatmap |
| --- | --- | --- |
| ![Two own-shot buttons and two missed returns, with a tally of 24 and Undo](docs/record.png) | ![Five of nine net errors were drops, with a cue and drill](docs/insights.png) | ![Five tagged errors across four shot origins](docs/heatmap.png) |

These phone previews use invented practice data.

## Insights preview on parents-v1

[See the repeated-clear example](docs/pattern.png). The public site has the four buttons and set notes. This branch also groups errors by shot and zone. Run `node preview.cjs` on this branch to try it locally.

With one player selected, expand **Repeated shots and zones** under an error to see combinations recorded at least twice and their match and set counts. Each combination must come from the same entry. For a missed return the app pairs the incoming shot with the landing zone. For the player's own shot it uses the shot type and position at contact. Older estimated cells are excluded.

When a repeat accounts for more than half of the leading error category, Insights shows it first. Untagged errors still count in the denominator. The general cue and drill remain available below. For example, four of six swings without contact involved clears to the back left. This tells a coach where to look. It leaves the reason open. No extra tap, new coaching rule or external service is involved. See [the practice questions and references](PRODUCT_DIRECTION.md#from-a-repeat-to-a-coaching-question).

## Get ready on an iPhone

1. Open [ShuttleLog](https://santoo-v.github.io/BadmintonErrorTracker/) while online. Check for **Our shot** and **Missed return** with two buttons each. If you still see six buttons, let the update download, close all open copies and reopen the same app while online. Keep your site data.
2. For a Home Screen icon, use **Share → Add to Home Screen**, enable **Open as Web App** if offered and tap **Add**. [Apple's iPhone guide](https://support.apple.com/guide/iphone/open-as-web-app-iphea86e5236/ios) shows the menu. Open the icon while still online. Use the same icon for the test and the match.
3. Wait for the green check, record one **Net**, then enable Airplane Mode with Wi-Fi off. Close and reopen from the icon. Check the tally is still one. Try **Insights** and **Undo**. Reconnect and resolve any warning before leaving home.
4. After the match, export JSON to Files. A different browser, a preview address or a separate installation can have its own records. Use JSON to transfer them.

## Courtside in five steps

1. **Open once with a connection** before going to the hall. Wait for the green check and **Offline ready**. On a narrow phone only the icon may fit. Open the same address in the same browser when offline.
2. **Start immediately** as Player 1 in today's first match and set. Tap the player name to rename it, switch or add a player. Use the calendar for a different date. Tap **+ Opponent** to add a nickname whenever you have a moment.
3. **Tap one mistake** after a rally. The button count and set total change immediately. Tap **Undo** to remove the last mistake in this set. **Restore** brings it back for a few seconds. There is no need to enter successful shots.
4. **Add detail only if convenient.** Tag the shot or the court zone in either order. The labels adapt to the last tap. Tap a selection again to clear it. Every new error [starts with blank optional tags](docs/fresh.png).
5. **Open Insights between sets.** Read the first cue to the player. Return to Record and press **Set +** to keep the opponent and start the next set. Press **Match +** for the next match, even for a rematch. It opens Set 1. Changing date starts at Match 1, Set 1. Returning to an existing combination brings back its tally and opponent.

### Leave a reminder for the break

Tap **Note** beside Undo. [Write a short reminder](docs/note.png) and tap **Save note**. For example, “Relax your grip” or “Look for the open space.” Add another line for a second thought. You can save a note before the first error. The button turns yellow when the set has a note.

Open **Insights** at the break to see your reminder first. **Set +** starts a fresh note. Earlier notes stay with their player, date, match and set. Review them in **History**, where the same filters apply. Tap the pencil to edit or delete a note. **Undo** only affects errors. Notes never affect counts or cues.

### Recognise a match by opponent

The opponent is optional. Add it before play or after the last rally. Tap **vs** and the name to correct it, or clear the field and save to remove it. This updates all sets of the selected match. Each player has their own match numbers for each date. Use a fresh number for each match that day.

To see whether net errors keep coming up against a particular opponent, open **Insights → All matches → Filters → Opponent**. The cue, shot counts, heatmap and match trends now cover just those meetings. Use the same nickname each time and distinguish opponents who share a first name. History offers the same filter for a coach's CSV.

### Which button?

Record the incident once. If your player made a shot that hit the net or went out, use **Our shot**, including when returning a smash. Use **Missed return** for an incoming shot that went unanswered. Skip a shuttle the opponent hit out.

| What happened | Tap once | Optional detail |
| --- | --- | --- |
| Your player's drop or smash hit the net | Net | Tag Drop or Smash |
| Your player's shot went long or wide | Out | Tag Clear, Drop or Smash if known |
| Your player could not get to a shot | Couldn't reach | Tag the incoming shot |
| Your player swung without making contact | Swung and missed | Tag the incoming shot |

For **Our shot**, the eight blocks show where your player hit the shuttle (**Played from**). For **Missed return**, they show where the opponent's shuttle landed on your player's side (**Landed in**). Looking towards the net, choose left or right at the front service line, the front or back half of midcourt, or the back service line. Skip the zone if unsure.

## What the numbers mean

Insights opens on the player, date, match and set selected on Record. Choose **This match** or **All matches** to widen the view. **Filters** allows a match number, a set number and an inclusive date range. **History** opens on all matches for the player, most recently recorded first. The list has individual Edit and Delete controls. Deleting an entry or clearing data requires confirmation.

- Percentages use all **recorded errors** in the selection. They are rounded independently. Nine net errors out of 24 recorded errors gives 38%. The app has no count of attempts, points or successful rallies.
- With 1–7 recorded errors in the filtered view, Insights labels its cue as an [early indication](docs/early.png). At eight it switches to the usual wording. The threshold is a reminder about small samples. An empty view shows no cue.
- The most frequent type determines one cue. Ties use button order. A shot-specific cue needs at least two matching tags and a majority of **all** entries in that category. Unknown shots stay in the denominator. Incoming shots never count towards the player's own shot types.
- The heatmaps keep **Played from** and **Landed in** separate. The leading category selects the first map. When both kinds of errors are present, switch maps above the court. Colour intensity is relative to the busiest zone in each map. Captions report coverage and flag estimates from old records. Untagged mistakes still count towards rankings and trends.
- Match trends use the three most frequent types in the filtered selection as consistent columns, with each set's full breakdown below. A match is one player, calendar date and match number. Empty sets and matches without logged errors have no entry.

### Coaching rules

These are simple suggestions for practice. A parent or coach can adapt them to the child. The rules run locally in `app.js` and `tracker.mjs`.

| Top pattern | One cue | Drill |
| --- | --- | --- |
| Net | Aim a racket head over the tape | 10 soft shots over the net |
| Net, mostly tagged Drop | Give drops more clearance | 10 gentle drops over a raised target |
| Net, mostly tagged Smash | Aim the smash a little higher | 10 half-speed smashes past the service line |
| Out | Aim a step inside the lines | Play 10 shots to inside targets |
| Out, mostly tagged Clear | Aim clears inside the back line | Hit 10 clears to that strip |
| Couldn't reach | Recover towards the middle | Alternate feeds to two corners |
| Couldn't reach, mostly incoming Drop | Be ready to step forward | Alternate drops to the front corners |
| Swung and missed | Watch the shuttle onto the racket | Meet 10 gentle feeds with a short swing |
| Couldn't reach or Swung and missed, mostly incoming Smash in the leading category | Racket in front before the smash | Block 10 half-speed smashes |

## Back up or share

- In **Insights** or **History**, choose **Transfer data → Export JSON** to back up all players, the current session, errors and set notes. Save the file outside the browser before clearing site data or changing phones. Review personal notes before sharing a JSON file. CSV exports leave notes out.
- To share a player's selected games, filter **History** and choose **Export CSV** above the log. This includes all matching entries, even if the list has a **Show more** button. **Transfer data → Export CSV** includes all players. Check names before sharing.
- **Import JSON** validates backups from versions 1 to 4, previews the number of new errors and notes and asks for confirmation. A fresh or cleared tracker restores the backup's players and session. Otherwise it merges players by name and errors by ID, keeping the active session. Exact duplicates are skipped. Invalid files, conflicting error IDs, different notes for the same set or different opponents for the same match stop the import without changing existing data. Imports can restore items previously deleted on this device.
- CSV is a UTF-8 spreadsheet export with a header row. Names that could be interpreted as formulas are prefixed with an apostrophe. Use JSON for restoring data.
- **Clear all local data** removes the tracker’s players, opponent names, notes and errors in this browser after confirmation. It leaves the offline app and language preference in place.

## Data format

The browser keeps the original localStorage key `shuttlelog.v1` so old data can be upgraded in place. The saved object and new JSON backups use format version 4. Older backups start with no notes. The EN/DA choice is stored separately. A short valid example follows.

```json
{
  "version": 4,
  "players": ["Freja"],
  "session": {"player": "Freja", "date": "2026-03-19", "match": 1, "set": 1},
  "opponents": [{"player": "Freja", "date": "2026-03-19", "match": 1, "name": "Ida L"}],
  "notes": [{"player": "Freja", "date": "2026-03-19", "match": 1, "set": 1, "text": "Relax your grip."}],
  "entries": [
    {
      "id": "sample-1",
      "player": "Freja",
      "date": "2026-03-19",
      "match": 1,
      "set": 1,
      "timestamp": "2026-03-19T13:21:09.000Z",
      "errorType": "Net",
      "shot": "Drop",
      "outcome": "Net",
      "cell": null,
      "zone": "Mid-front left"
    }
  ]
}
```

- The player name has 1–60 characters. Match and set are positive integers up to 999. The date is the selected local playing day. The timestamp is the UTC instant of recording and stays unchanged on edit. On a new day the app reopens with the last player and today's date.
- `opponents` holds one name (1–60 characters) per named match. An unnamed match has no row. A label stays available even if the last error is undone. Moving an error to another match in History uses that match's opponent. CSV includes the opponent on each row. Check both players' names before sharing.
- `notes` holds one optional multiline reminder of up to 2,000 characters per set. It can exist without any error entries.
- New entries use the four English button names for `errorType`. `shot` and `zone` describe the player's own stroke. Missed returns keep those fields null and instead include `incomingShot` and `landingZone`. Shot tags are Clear, Drop, Smash or null. Earlier Serve Fault and Missed serve return entries stay in History, Insights and exports. CSV appends `opponent`, `incomingShot` and `landingZone` after `outcome`.
- `outcome` remains in JSON and CSV for compatibility. New records derive it from Net or Out and otherwise leave it null. Earlier Out–Back, Out–Side and Out–Wide records count together as Out. History and exports keep their original categories. Earlier Missed Drop, Missed Smash and Other retain their own counts. They never imply an incoming shot.
- `zone` is one of the eight English names below, or null when the player’s position was not tagged. `cell` is null for all new entries.

### Upgrading earlier 32-cell records

Both browser startup and JSON import validate the full v1 data before mapping it. The old court showed both ends. The conversion folds the rows at the net and keeps left and right as they appeared on screen. It uses the original cell even when the old zone said Net or Out.

| Old rows | C1 or C2 | C3 or C4 |
| --- | --- | --- |
| R4, R5 | Front left | Front right |
| R3, R6 | Mid-front left | Mid-front right |
| R2, R7 | Mid-back left | Mid-back right |
| R1, R8 | Back left | Back right |

Each new zone collects four old cells. Missing cells stay untagged. Outcomes come from the old **error type**. A location near the net by itself says nothing about the outcome.

Earlier records may describe the shuttle's landing point. Player orientation was never recorded. The app preserves the original `cell` and marks these origins as estimates in History and Insights. Correct or remove a zone in History to replace that estimate and clear its old cell. The migration keeps event IDs, times, shots and categories. Reimporting unchanged old backups skips duplicates. Export a copy before making corrections if you want to keep the original cells.

## Local review and tests

The app is static HTML, CSS, ES modules, SVG and a service worker. It needs no build, API key, external font or runtime package. Serve the repository over HTTP on localhost or HTTPS. Opening the HTML directly as a file will not support the service worker.

```sh
node preview.cjs
```

Open [the local tracker](http://127.0.0.1:8000/). The manifest, assets and worker use relative paths for a GitHub Pages project site. When changing shell files, increment the cache version in `sw.js` and update its file list as needed. Close existing tabs to let a new worker take over.

Run the data tests with Node.js. The browser test additionally needs `playwright-core` available to Node and an installed Edge browser. Set `BROWSER=chrome` for installed Chrome or `BROWSER=webkit` for Playwright WebKit. The optional test dependency can live outside the project. Set `SCREENSHOTS=1` to capture previews in the OS temporary directory.

```sh
node --test tests/tracker.test.mjs
node tests/browser.cjs
```

### Results on parents-v1

| Check | Result |
| --- | --- |
| Data tests, Node 24 | 17 passed, including all 32 legacy cells, eight origin totals, independent shot counts, validation, date boundaries, grouping, CSV and merge behaviour |
| Repeated patterns | Checked missing and estimated tags, tied frequencies, opposite corners, separate players, opponent filters and match and set counts |
| Set notes | Saved with no errors, edited multiline reminders, changed sets and players, filtered notes by opponent, cancelled and confirmed removal, restored JSON and checked CSV excludes notes |
| Offline Edge and WebKit, simulated touch at 390 × 844 | First tap saved immediately. Recorded 24 mistakes across all four types, undid an extra tap and restored it |
| Opponents | Added a nickname after the first error, corrected it across sets and checked filtering, CSV, conflicting names, offline v2 upgrade and removal |
| Switching and review | Passed player, match, set and date filters, individual edit, cancelled delete and confirmed delete |
| Optional details | Checked that all four categories start blank on each tap. Tagged shot and origin in either order, changed them, cleared them and verified Undo restores the previous entry's details |
| Analysis | 9/24 Net, 38%, 5 drops, 1 smash, 3 unknown. Out had 3 clears and 5 unknown. Drop cue selected. Five tagged origins across 17 own shots and two tagged landings across seven missed returns. Checked the cue at seven and eight errors |
| Migration | Offline upgrade from v1, duplicate v1 import, heatmap aggregation and persistent origin correction passed |
| Portability and resilience | CSV download, JSON export → clear → import, duplicate import, invalid import, offline reload and direct index navigation passed. Forced storage failure showed a warning |
| Layout | Record, Insights and History passed horizontal overflow checks at seven widths from 320 to 1366 pixels. All eight zones fit above navigation at 375 × 667, 360 × 740 and 390 × 844. At 320 × 568, scroll slightly past the setup controls to see all zones and error buttons together |

## Limitations and future work

- The first visit needs a connection to cache the app. Offline reload needs a browser that permits service workers and keeps site data. Installation options vary by browser. These checks used desktop Edge and WebKit with mobile emulation. Physical phones, Safari and a real courtside session still need testing.
- Use one recording tab and distinct player nicknames. Browser storage has limited capacity and can be cleared or evicted. The local JSON snapshot is rewritten on each change. If a storage warning appears, export JSON before closing the tab. There is no automatic cloud backup.
- Firebase Auth, the Google sign-in flow, Firestore reads/writes, profile documents, remote SDK imports and both client configurations were removed from the running app. `auth.js` remains as an inactive file. The previous version is recoverable at Git commit `9d96d5a`. Existing cloud records are untouched and are not migrated by this version.
- [Product direction](PRODUCT_DIRECTION.md) describes the courtside trial, interface references and a chess-style history of events and court blocks. Priorities are clearer patterns over many matches, portable player histories and practice ideas. Scoring or scoreboards, accounts and cloud sync, video and AI, payments, virtual practice games and BadmintonPlayer integration remain outside v1 and can be considered separately.

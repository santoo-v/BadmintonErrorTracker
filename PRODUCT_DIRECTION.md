# Product direction for ShuttleLog

**Give a parent one useful thing to say between sets.** They should be able to watch their child play, glance down for one tap after a mistake and look up again. Invest in what the app can work out from those taps.

## Start with the insight

**Before asking a parent for another tap, write the sentence they would see in Insights.** What would the player try next set, or what would the coach practise differently? If the answer stays the same without that detail, leave it off the recording screen.

Work backwards from the decision. Use existing entries first. Ask for optional detail only when a parent can see it clearly and it changes the advice. If the question needs every attempt or a judgement about technique, save it for a practice drill.

| What the parent could learn | What changes | Least input needed |
| --- | --- | --- |
| “Net was the top error in four of the last five matches.” | Practise clearing the net with more margin. | Rank existing error counts by match. No extra tap. |
| “Of nine net errors, five were tagged Drop, one Smash and three had no shot tag.” | Focus the next drill on drop shots clearing the tape. | **Net** plus **Drop** when seen. Leave unknown shots blank. |
| “At practice, six of ten smashes came back.” | Repeat the same drill next week to check progress. | Count returns out of ten feeds at practice. The courtside log omits successful returns. |

### Try six favourites as shortcuts

Keep the current eight buttons for now. In a trial, let parents pin six frequent mistakes per player and reach the rest through **More**. Keep the buttons in place during play. A favourite like **Drop into net** would save one **Net** entry tagged **Drop** in one tap. The next ordinary **Net** starts with a blank shot type and location.

Grow the library only when a choice saves taps for a useful observation or leads to a different cue or drill. There is no target number of mistakes to catalogue.

## What to keep simple

- Start on the eight error buttons. Keep their order fixed so a parent can learn the layout by touch. Avoid moving the most frequent error into a new position during play.
- Save on the first tap. **Shot type** and **Played from** belong to that error alone. Leave both blank on every new error, even a repeat. Keep Undo within reach.
- Make the first screen of Insights answer “What kept happening?” and “What can I say now?” Give the parent one short cue the child can act on. Keep the exercise for practice.
- Keep local history usable without a connection. Use a nickname and let families decide what they share.

## Interface references

[BadoSheet’s recording guide](https://note.com/bado_takeori/n/na26a9ed63c4c?hl=en) shows a large primary action, an immediate correction and optional detail. Its [product page](https://takeorilab.ybcjr.com/badsheet/) also pairs court placement with later review. The useful idea here is to separate the moment of capture from the time to reflect. In ShuttleLog, tapping **Net** already completes the record. A parent can add **Drop** if they saw the stroke.

Keep **BadmintonStat** on the comparison list. Confirm the exact product before attributing features to it. When reviewing an interface, give a parent the same short task on each version. Time the first entry, watch whether they miss the next rally, then ask what they would tell the child. Compare how easily they can answer without help.

## Proposed next feature — shots the player could not return

**Did the player miss their own smash, or did an opponent's smash get past them?** Those are different practice questions. The current **Missed Smash** button describes the player's own attempt. We also need a way to record a shot that landed in before the player could touch it.

The current log does not distinguish forced from unforced errors. A well-placed shot can beat a player who did everything right. Let the parent record what they saw and leave any judgement about pressure, reachability or fault to a coach reviewing the play.

### One tap for a missed return

Try a single **No return** button (Danish **Ikke returneret**) beside the existing keypad. Keep the eight error buttons in their familiar positions. One tap saves the observation immediately, with the same player, match, set, time and Undo behaviour.

| What the parent sees | Tap once | Optional detail |
| --- | --- | --- |
| An opponent's smash goes untouched past the player | No return | Incoming shot → Smash |
| The player lunges for a drop but arrives late | No return | Incoming shot → Drop |
| A deep clear lands in behind the player | No return | Incoming shot → Clear |
| The player misses an incoming serve completely | No return | Incoming shot → Serve |
| The player reaches a smash but blocks it into the net | Net | In History, add Incoming shot → Smash if known |
| The player's own smash goes long | Out–Back | Shot type → Smash |
| The opponent's shot lands out untouched | Skip | No entry |

Record each incident once. If the player made contact and the reply went into the net or out, use that existing error button. In doubles, skip an individual tag when it is unclear whose shot it was.

### Reuse the optional controls

- After **No return**, change **Shot type** to **Incoming shot**. Start with Smash, Drop, Clear, Drive, Net shot and Serve. Leave it blank if unsure.
- Change **Played from** to **Landed in**. Reuse the eight zones on the child's side. Mark where the shuttle landed only if visible. There was no contact point to record.
- Clear both fields on every new tap. Return to the usual labels on the next player error. Never require a mode switch or a follow-up tap.
- Store the incoming shot and landing zone separately from the player's own shot and origin. Keep earlier **Missed Smash** and **Missed Drop** entries unchanged. Include the distinction in editing, Undo, JSON and CSV.

### What a coach could learn

Show **No returns** separately from player errors. Keep the existing error percentages and **Played from** heatmap intact. A separate **Landed in** map can show where untouched shuttles finished. Report how many observations have each tag.

> Eight shots went unreturned. Five were smashes, two were drops and one was unidentified. Three of the five smashes landed in the mid-back right zone.

That observation suggests a question for the next set. **Can the player get ready for the next shot on the right?** Try one cue, “Racket up before they hit.” At practice, feed ten controlled smashes to alternating sides and count how many the player returns. The match log alone cannot give a smash-return percentage because it omits successful returns. A landing spot alone cannot explain why the player missed.

In the next parent trial, include an untouched smash, a block into the net and a missed attacking smash. Check that a first-time user records each once, can tell who hit the smash and gets back to watching before the next rally.

## A chess-style database of observations

A history of individual events gives us a practical starting point for the “Lichess for badminton” idea. Each observation can be revisited, mapped to a square, corrected and used by new analyses years later. V1 already keeps a versioned, portable list of events with IDs. Keep this data as the source for summaries. A server can wait until there is a specific sharing need.

For example, a parent might record these three observations in order.

| Order | Error | Shot tag | Played from | Outcome |
| --- | --- | --- | --- | --- |
| 1 | Net | Drop | Mid-front left | Net |
| 2 | Out–Back | Unknown | Back right | Out |
| 3 | Net | Drop | Mid-front left | Net |

Two of the three logged errors were drops into the net, both played from the same zone. This is an early observation. The next question is whether that pattern returns in later sets. Successful rallies, intervening strokes and the total number of attempted drops are unknown. Do not treat adjacent entries as consecutive shots or compute a shot failure rate from this history.

### Next stages

1. **Find repeats with the current data.** V1 reports how often the leading error topped a player's selected matches, including ties. Next, try a rolling comparison of the last five matches with the five before them. Show counts, ties, how many were tagged and the observations behind a conclusion. Let a coach inspect one category on the heatmap. Avoid comparing raw counts as if matches were equally long.
2. **Make the record durable.** Preserve event IDs. Give players, matches and sets stable IDs separate from their display names and numbers. Store order within each set, time, error category and optional details. Define how to merge edits, deletions and duplicate imports. Add a versioned migration and prove old backups still round-trip. Keep the friendly eight labels even if the internal codes become language independent.
3. **Make the board searchable.** Use the eight player-relative origins for new observations. Keep migrated 4 × 8 cells identifiable as estimates. Separate player position, shot outcome and any future landing coordinates. Never guess a player's orientation from an older record. Show how many observations have usable locations.
4. **Scale local storage when measurements justify it.** Benchmark saving and filtering a season of records on a low-end phone. Move to IndexedDB if rewriting a JSON snapshot slows taps or approaches the storage limit. Index by player, date, set and event order. Keep JSON exchange, offline use and data recovery.
5. **Experiment with complete sequences in training.** A coach could deliberately annotate a short drill with a rally ID, ordered strokes, start and target cells, results and explicit gaps. Only complete sequences support move-by-move replay, alternate next shots and practice puzzles. Keep that experiment away from the parent's live keypad.

## Courtside trial before adding features

Use a practice set with at least 20 known mistakes. Give a new parent one free hand and no instructions beyond “tap when your child makes a mistake.” Try both English and Danish, with the phone offline. Record observations with the parent's permission.

| Check | What to look for |
| --- | --- |
| Start | First mistake saved within 10 seconds, no setup assistance |
| Keep up | One tap for each basic observation and eyes back on play before the next rally |
| Recover | Correct a mistaken tap and resume without losing the set |
| Understand | Parent can say the top pattern and a single cue during the break |
| Value | Ask the coach which detail changed the advice and the parent which taps took their eyes off play. Drop prompts that added work without changing a decision. |
| Trust | Coach can trace the cue to the observations, see missing tags and recognise uncertainty |
| Continue | Change set, then recover the previous set and review a second match |

Watch specifically for confusion between Out–Side and Out–Wide, and between Missed Drop and a drop into the net. Ask the parent what they meant before changing categories. A helpful next improvement might be clearer examples in History, with no change to the recording screen.

Automated tests cover data and browser behaviour. A real courtside trial is still needed to establish ease of use.

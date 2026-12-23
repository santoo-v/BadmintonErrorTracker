# Product direction for ShuttleLog

**Give a parent one useful thing to say between sets.** They should be able to watch their child play, glance down for one tap after a mistake and look up again. Invest in what the app can work out from those taps.

## What to keep simple

- Start on the eight error buttons. Keep their order fixed so a parent can learn the layout by touch. Avoid moving the most frequent error into a new position during play.
- Save on the first tap. **Shot type** and **Played from** belong to that error alone. Leave both blank on every new error, even a repeat. Keep Undo within reach.
- Make the first screen of Insights answer “What kept happening?” and “What can I say now?” Give the parent one short cue the child can act on. Keep the exercise for practice.
- Every new field needs a concrete coaching question. Try answering it from existing events first. If it needs more input, try a one-time setting, a later annotation or a separate coach exercise.
- Keep local history usable without a connection. Use a nickname and let families decide what they share.

## Interface references

[BadoSheet’s recording guide](https://note.com/bado_takeori/n/na26a9ed63c4c?hl=en) shows a large primary action, an immediate correction and optional detail. Its [product page](https://takeorilab.ybcjr.com/badsheet/) also pairs court placement with later review. The useful idea here is to separate the moment of capture from the time to reflect. In ShuttleLog, tapping **Net** already completes the record. A parent can add **Drop** if they saw the stroke.

Keep **BadmintonStat** on the comparison list. Confirm the exact product before attributing features to it. When reviewing an interface, give a parent the same short task on each version. Time the first entry, watch whether they miss the next rally, then ask what they would tell the child. Compare how easily they can answer without help.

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
| Trust | Coach can trace the cue to the observations, see missing tags and recognise uncertainty |
| Continue | Change set, then recover the previous set and review a second match |

Watch specifically for confusion between Out–Side and Out–Wide, and between Missed Drop and a drop into the net. Ask the parent what they meant before changing categories. A helpful next improvement might be clearer examples in History, with no change to the recording screen.

Automated tests cover data and browser behaviour. A real courtside trial is still needed to establish ease of use.

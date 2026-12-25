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

### Test shortcuts before adding a library

The weekend version has four fixed buttons. If parents repeatedly tag the same combinations, test letting them pin favourites per player and reach the remaining choices through **More**. Keep buttons in place during play. A favourite like **Drop into net** would save one **Net** entry tagged **Drop** in one tap. The next ordinary **Net** starts with a blank shot type and location.

Grow the library only when a choice saves taps for a useful observation or leads to a different cue or drill. There is no target number of mistakes to catalogue.

## What to keep simple

- Start on two **Our shot** buttons and two **Missed return** buttons. Keep their order fixed so a parent can learn the layout by touch. Avoid moving the most frequent error into a new position during play.
- Save on the first tap. Shot and court tags belong to that error alone. Leave both blank on every new error, even a repeat. Keep Undo within reach.
- Make the first screen of Insights answer “What kept happening?” and “What can I say now?” Give the parent one short cue the child can act on. Keep the exercise for practice.
- Keep local history usable without a connection. Use a nickname and let families decide what they share.

## Interface references

[BadoSheet’s recording guide](https://note.com/bado_takeori/n/na26a9ed63c4c?hl=en) shows a large primary action, an immediate correction and optional detail. Its [product page](https://takeorilab.ybcjr.com/badsheet/) also pairs court placement with later review. The useful idea here is to separate the moment of capture from the time to reflect. In ShuttleLog, tapping **Net** already completes the record. A parent can add **Drop** if they saw the stroke.

Keep **BadmintonStat** on the comparison list. Confirm the exact product before attributing features to it. When reviewing an interface, give a parent the same short task on each version. Time the first entry, watch whether they miss the next rally, then ask what they would tell the child. Compare how easily they can answer without help.

## What the four buttons should teach us

**Our shot** covers Net and Out. **Missed return** covers Couldn't reach and Swung and missed. If a player blocks a smash into the net, record Net once. An untouched smash they chased is Couldn't reach. A swing without contact is Swung and missed. The players asked to give the four frequent mistakes more space. Earlier serve errors stay in the log.

The distinction matters for practice. A player's own smashes into the net suggest working on clearance. Missed returns tagged as incoming smashes suggest a defensive drill. Swings without contact may call for timing practice. The log cannot tell us whether poor footwork or a well-placed shot caused the miss. Avoid asking a parent to assign blame or label a mistake forced or unforced.

The two maps have different meanings. **Played from** marks the player's position at contact. **Landed in** marks where the unanswered shuttle landed. Leave the zone blank if unsure. Combining the maps would confuse where a player stood with where an opponent found space.

Use the optional opponent once per match to compare repeat meetings. Ask whether a pattern persists against several players or mainly appears against one. Review the counts behind the cue. A return success rate needs successful returns too, so count those separately during a practice drill.

## From a repeat to a coaching question

Suppose a parent logs six swings without contact. Four are incoming clears that land back left, one is a clear that lands back right and one has no detail. The most useful fact is **four of the six misses were on clears to the back left**. Five entries have both tags. Adding up separate shot and zone totals cannot tell us which details belong together.

The preview uses the same calculation for any recorded shot and zone. It counts only matching tags on the same error, separates incoming shots from the player's own strokes and shows the sets behind each repeat. A coach can look for a pattern over several opponents without asking for more live inputs.

### What to check with the player

Back left is the backhand side for a right-handed player. A player can also go around the head to play a forehand there. The landing zone tells us neither the attempted stroke nor when the player arrived. Ask “Were you still moving as you swung?” If the question keeps coming up, try the same feed five times with the player in position, then five times starting from their usual base. Compare clean contacts. A difference gives the coach a reason to watch movement and preparation. Misses in both conditions give them a reason to watch the contact point. These are checks to try in practice.

If naming the backhand side would change a coach's decision, ask about racket hand once per player and allow an unknown value. Leave judgements about timing, grip and footwork to the player and coach. Errors alone cannot tell us how often the player successfully returned a clear to that corner.

### Playing back to the opponent

Use the set note for “Look for open space when you have time.” A straight shot can move the opponent, and a cross-court shot can leave the player exposed. A rally may continue after a placement choice. Counting every shot at the opponent as an error would change the meaning of the tally. In a practice review, ask whether space was open, the player had time to use it and the opponent could reply without moving. Only consider a separate tactical observation if the parent and coach agree on what to record.

### Coaching references

- The [BWF Level 1 Coaches' Manual on movement](https://badminton.lv/faili/bwf_coach_education_coaches_manual_l1-2nd-edition-midres.pdf#page=89) offers ways to practise moving to the rear corners. Its [singles tactics section](https://badminton.lv/faili/bwf_coach_education_coaches_manual_l1-2nd-edition-midres.pdf#page=171) explains how placement choices affect recovery.
- [ShuttleSet](https://github.com/wywyWang/CoachAI-Projects/blob/main/ShuttleSet/README.md) is a useful reference for stroke records. It distinguishes shot, landing point, player locations and backhand use. The [research paper](https://arxiv.org/abs/2306.04948) describes expert annotations from elite matches. We cannot infer those extra fields or diagnose a child's technique from an error log.

## A chess-style database of observations

A history of individual events gives us a practical starting point for the “Lichess for badminton” idea. Each observation can be revisited, mapped to a square, corrected and used by new analyses years later. V1 already keeps a versioned, portable list of events with IDs. Keep this data as the source for summaries. A server can wait until there is a specific sharing need.

For example, a parent might record these three observations in order.

| Order | Error | Shot tag | Played from | Outcome |
| --- | --- | --- | --- | --- |
| 1 | Net | Drop | Mid-front left | Net |
| 2 | Out | Unknown | Back right | Out |
| 3 | Net | Drop | Mid-front left | Net |

Two of the three logged errors were drops into the net, both played from the same zone. This is an early observation. The next question is whether that pattern returns in later sets. Successful rallies, intervening strokes and the total number of attempted drops are unknown. Do not treat adjacent entries as consecutive shots or compute a shot failure rate from this history.

### Next stages

1. **Find repeats with the current data.** V1 reports how often the leading error topped a player's selected matches, including ties. Next, try a rolling comparison of the last five matches with the five before them. Show counts, ties, how many were tagged and the observations behind a conclusion. Let a coach inspect one category on the heatmap. Avoid comparing raw counts as if matches were equally long.
2. **Make the record durable.** Preserve event IDs. Give players, matches and sets stable IDs separate from their display names and numbers. Store order within each set, time, error category and optional details. Define how to merge edits, deletions and duplicate imports. Add a versioned migration and prove old backups still round-trip. Keep the four courtside labels even if the internal codes become language independent.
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

Ask a parent to distinguish a smash into the net from an opponent's smash that nobody reached. Check whether each incident was recorded once. Ask which optional tags ever changed a cue, and whether naming an opponent helped explain a repeated pattern.

Automated tests cover data and browser behaviour. A real courtside trial is still needed to establish ease of use.

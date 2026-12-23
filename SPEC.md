# Godzilla spec

One line: open the app, see today's few actions, do them, watch yourself change.

It works offline, needs no account, and keeps all data on the device.

## Goals

A goal is ticked only when its check passes.

- [x] **G1 Today.** Opening the app shows today's workout and quests.
  Check: `training.rs` and `tracking.rs` weekday tests, e2e `today.spec.ts`.
- [x] **G2 Log a workout.** Log each set, with a rest timer that starts by itself.
  Check: e2e `log-workout.spec.ts`.
- [x] **G3 Show me how.** Every exercise has an animated stick figure, three short
  form tips and a real video under four minutes that plays in the app. Sets, reps and rest
  are explained in one tap.
  Check: `exercises.test.ts`, e2e `exercise-guide.spec.ts`; every video played in the app
  by a script on 2026-12-23.
- [x] **G4 Gets harder by itself.** The next workout follows from the last ones.
  Check: `next_step` tests in `training.rs`.
- [x] **G5 Weight guard.** Warns when the weekly average drops more than 0.5 kg in a week,
  or more than 1 kg below the first week.
  Check: weight tests in `tracking.rs`, e2e `weight.spec.ts`.
- [x] **G6 Protein.** Quick log of vegetarian foods against a daily target.
  Check: protein tests in `tracking.rs`, e2e `food.spec.ts`.
- [x] **G7 Progress.** Charts, a streak, and a countdown to a date you choose.
  Check: streak and countdown tests in `tracking.rs`, e2e `progress.spec.ts`.
- [x] **G8 Life reset.** A guided one-day reset, then a mission (1 year), a boss
  (1 month) and 2 or 3 quests a day.
  Check: e2e `reset.spec.ts`.
- [x] **G9 Speak and be social.** Daily English speaking practice with a recording to
  play back, and social challenges that get harder step by step.
  Check: `social.rs`, e2e `speak.spec.ts`.
- [x] **G10 Straight posture.** A short strengthening routine on leg days, plus a
  monthly side photo that never leaves the device.
  Check: posture tests in `training.rs`, e2e `posture.spec.ts`.
- [x] **G11 Think on the spot.** A random topic, 10 seconds to think, 1 minute to speak,
  with the What, So what, Now what steps on screen.
  Check: drill tests in `social.rs`, e2e `on-the-spot.spec.ts`.
- [x] **G12 Before you walk in.** A one-minute card for entering a room or starting a
  chat, one tap from the home screen.
  Check: e2e `walk-in.spec.ts`.
- [x] **G13 Backup.** Save everything to one file and restore it on another device.
  Check: Rust round-trip test, e2e `backup.spec.ts`.
- [ ] **G14 Download and install.** The GitHub release has a signed Android APK and a
  Windows installer.
  Check: both installed from the release page and opened.
- [x] **G15 PC demo.** `godzilla.exe --demo` opens on a PC with sample data, separate from real data.
  Check: e2e `demo.spec.ts`.

- [x] **G16 Courses with a score.** Four short courses (English, Think on the spot, Talk
  with people and girls, Fix your life), 29 chapters. Each has a lesson, an example, a
  real-life task and a copy button for its AI practice prompt. Paste the AI's reply back
  to save the score out of 10 and the mistakes.
  Check: `courses.test.ts`, e2e `course.spec.ts`.
- [x] **G17 The week.** See every day's workout, and do a missed one today when it is safe.
  Check: day rules in `training.rs`, e2e `week.spec.ts`.

## Rules

### Training (G1, G4)

- Upper body on Mon, Wed, Fri. Legs, core and posture on Tue, Thu, Sat. Gentle on Sun.
- Weekly pulling sets are at least equal to pushing sets, so the chest never outgrows the back.
- One hard workout a day, never the same kind as yesterday, at most six hard days in a row.
  When the usual workout breaks this rule, the day becomes easy by itself.
- Any day can be looked at. A missed workout can move to today, but is never doubled up.
- Every fourth week has one set less per exercise.
- Bad day: one tap switches to one set of the first two moves. It keeps the streak and
  never changes the level.
- Every set at the top number: harder next time.
- Any set below the low number, two workouts in a row: easier next time.
- A skipped set never counts towards harder.
- Pain reported: stop that exercise, and suggest seeing a doctor if it stays.

### Weight and food (G5, G6)

- Compare the average of the last 7 days with the 7 days before. One low morning is
  not a warning.
- Protein target is 1.6 g per kg of body weight. Weights outside 30 to 250 kg are refused.
- The app never tells anyone to eat less.

### Streak (G7)

- One quest done keeps the day. An unfinished today does not break the streak.

### Social challenges (G9)

| Level | Challenge |
|---|---|
| 1 | Make eye contact and greet someone |
| 2 | Ask a stranger a small question |
| 3 | Give an honest compliment |
| 4 | Keep a chat going for five minutes |
| 5 | Share your opinion in a group |
| 6 | Speak in front of a group for two minutes |

- After each one, rate the fear from 0 to 10.
- Three in a row done at this level with fear 4 or less: move up.
- Two skipped in a row: move down one level.

### English practice (G9, G11)

- Mon, Thu: copy a speaker. Tue, Fri: 3-2-1. Wed, Sat: on the spot. Sun: look back.
- Details and reasons are in [docs/SPEAKING.md](docs/SPEAKING.md).
- Recordings stay on the device and can be deleted.
- The app has no AI inside, so no key and no cost. Practice happens in an AI app with the
  chapter's prompt, and the pasted reply is read on the device.

### Courses (G16)

- Five lines worth 0 to 2 points each make the score out of 10.
- A chapter is passed at 7 out of 10 and with its real-life task done. Retries are free.
- Mistakes go to one list and come back for review after 1, 3 and 7 days.
- A reply without a valid score is refused with a hint, and nothing is saved.
- Lessons are our own words. Books are named as inspiration and never copied.

## Edge cases

- First run with no data: show the first workout, not an empty screen.
- App closed in the middle of a workout: logged sets are still there.
- Missed days: carry on from where you were, with no punishment.
- Microphone refused: practice still works without recording.
- Damaged or newer backup file: refuse it, say why, keep the current data.
- Reduced motion on: the stick figure shows start and end positions instead.

## Out of scope for version 1

Accounts, cloud sync, iPhone, a gym programme, calorie counting, AI built into the app.

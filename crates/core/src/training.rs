use crate::day::{Day, Weekday};

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Exercise {
    PushUp,
    BackpackRow,
    SplitSquat,
    BackpackDeadlift,
    BackpackPress,
    Plank,
    SidePlank,
    /// Not in the plan now, but old workouts still have it.
    BagCarry,
    CalfRaise,
    /// Indian push-up. Not in the plan now, but old workouts still have it.
    Dand,
    /// Indian squat.
    Baithak,
    SunSalutation,
    FaceDownYRaise,
    WallSlide,
    ChinTuck,
    ReverseFly,
    SideRaise,
    BackpackCurl,
    ReverseCrunch,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum DayKind {
    Upper,
    Legs,
    Easy,
}

/// How much to do. `low..=high` is reps, or seconds for a hold.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Scheme {
    pub sets: u8,
    pub low: u16,
    pub high: u16,
    pub rest_seconds: u16,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum NextStep {
    Harder,
    Same,
    Easier,
    /// Pain was reported: stop this exercise.
    Stop,
}

/// One exercise in one workout. `done` holds the reps (or seconds) of each set.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Session {
    pub done: Vec<u16>,
    pub pain: bool,
    /// A bad-day session: keeps the habit but never changes the level.
    pub minimum: bool,
}

fn scheme(sets: u8, low: u16, high: u16, rest_seconds: u16) -> Scheme {
    Scheme {
        sets,
        low,
        high,
        rest_seconds,
    }
}

pub fn day_kind(weekday: Weekday) -> DayKind {
    use Weekday::*;
    match weekday {
        Mon | Wed | Fri => DayKind::Upper,
        Tue | Thu | Sat => DayKind::Legs,
        Sun => DayKind::Easy,
    }
}

/// The plan for one weekday. A coach review set the numbers: more pulling than pushing,
/// so the chest never outgrows the back, and core work on six days.
pub fn workout(weekday: Weekday) -> Vec<(Exercise, Scheme)> {
    use Exercise::*;
    match day_kind(weekday) {
        DayKind::Upper => {
            // Pressing overhead twice a week is enough. The third day trains the side.
            let shoulders = if weekday == Weekday::Wed {
                (SideRaise, scheme(3, 12, 20, 60))
            } else {
                (BackpackPress, scheme(3, 8, 12, 90))
            };
            vec![
                (PushUp, scheme(3, 5, 8, 120)),
                (BackpackRow, scheme(4, 8, 12, 60)),
                shoulders,
                (ReverseFly, scheme(2, 12, 20, 60)),
                (BackpackCurl, scheme(2, 8, 12, 60)),
                (ReverseCrunch, scheme(3, 8, 15, 60)),
            ]
        }
        DayKind::Legs => vec![
            (BackpackDeadlift, scheme(3, 8, 12, 120)),
            (Baithak, scheme(2, 10, 20, 90)),
            (SplitSquat, scheme(2, 8, 12, 90)),
            (CalfRaise, scheme(2, 12, 20, 60)),
            (Plank, scheme(2, 20, 30, 60)),
            (SidePlank, scheme(2, 15, 30, 60)),
        ],
        DayKind::Easy => vec![(SunSalutation, scheme(3, 2, 4, 60))],
    }
}

/// Which kind of day an exercise belongs to, for looking back at old workouts.
/// `None` when it has been part of more than one kind.
pub fn kind_of(exercise: Exercise) -> Option<DayKind> {
    use Exercise::*;
    match exercise {
        PushUp | BackpackRow | BackpackPress | Dand | BagCarry | ReverseFly | SideRaise
        | BackpackCurl | ReverseCrunch => Some(DayKind::Upper),
        BackpackDeadlift | Baithak | SplitSquat | CalfRaise => Some(DayKind::Legs),
        SunSalutation => Some(DayKind::Easy),
        Plank | SidePlank | FaceDownYRaise | WallSlide | ChinTuck => None,
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum NotToday {
    /// The same muscles worked yesterday.
    SameAsYesterday,
    /// Six hard days in a row: one easy day first.
    NeedsRest,
}

/// Whether a kind of workout is safe today. `before` holds the last six days, yesterday
/// first, and `None` where nothing was trained.
pub fn allowed(kind: DayKind, before: &[Option<DayKind>]) -> Result<(), NotToday> {
    if kind == DayKind::Easy {
        return Ok(());
    }
    if before.first() == Some(&Some(kind)) {
        return Err(NotToday::SameAsYesterday);
    }
    let hard = |k: &Option<DayKind>| matches!(k, Some(DayKind::Upper | DayKind::Legs));
    if before.iter().take(6).filter(|k| hard(k)).count() >= 6 {
        return Err(NotToday::NeedsRest);
    }
    Ok(())
}

/// Every fourth week since the first workout has fewer sets, to recover.
pub fn is_light_week(first: Day, today: Day) -> bool {
    // Day 0 was a Thursday, so adding 3 makes weeks start on Monday.
    let week = |d: Day| (i64::from(d.0) + 3).div_euclid(7);
    (week(today) - week(first)).rem_euclid(4) == 3
}

/// The light-week version: one set less, but never below one.
pub fn lighter(scheme: Scheme) -> Scheme {
    Scheme {
        sets: scheme.sets.saturating_sub(1).max(1),
        ..scheme
    }
}

/// The least to do on a bad day: one set of the first two moves.
pub fn minimum(weekday: Weekday) -> Vec<(Exercise, Scheme)> {
    workout(weekday)
        .into_iter()
        .take(2)
        .map(|(exercise, scheme)| (exercise, Scheme { sets: 1, ..scheme }))
        .collect()
}

/// Short strengthening routine for leg days. Empty on other days.
pub fn posture_routine(weekday: Weekday) -> Vec<(Exercise, Scheme)> {
    use Exercise::*;
    if day_kind(weekday) != DayKind::Legs {
        return Vec::new();
    }
    vec![
        (FaceDownYRaise, scheme(2, 8, 12, 60)),
        (ChinTuck, scheme(2, 8, 10, 30)),
    ]
}

/// Decides the next workout from past sessions, oldest first.
/// Pass only sessions done at the current level, so old levels do not count.
pub fn next_step(scheme: Scheme, history: &[Session]) -> NextStep {
    if history.last().is_some_and(|s| s.pain) {
        return NextStep::Stop;
    }
    let mut latest = history.iter().rev().filter(|s| !s.minimum);
    let Some(last) = latest.next() else {
        return NextStep::Same;
    };
    let fell_short = |s: &Session| s.done.iter().any(|&n| n < scheme.low);

    if last.done.len() >= usize::from(scheme.sets) && last.done.iter().all(|&n| n >= scheme.high) {
        NextStep::Harder
    } else if fell_short(last) && latest.next().is_some_and(fell_short) {
        NextStep::Easier
    } else {
        NextStep::Same
    }
}

/// The hardest version of an exercise. The app names each level up to this one,
/// in `app/src/content/levels.ts`.
pub fn top_level(exercise: Exercise) -> u8 {
    use Exercise::*;
    match exercise {
        PushUp => 4,
        Plank | ReverseFly | SideRaise | ReverseCrunch => 3,
        Dand | SidePlank => 2,
        FaceDownYRaise => 1,
        SunSalutation | WallSlide | ChinTuck => 0,
        // The bag stops at 15 kg, then the movement gets slower instead.
        BackpackRow | BackpackPress | BackpackCurl => 12,
        BackpackDeadlift | BagCarry => 9,
        Baithak | SplitSquat | CalfRaise => 14,
    }
}

/// The level reached after all past sessions, oldest first. Level 0 is the start.
/// Old sessions are judged by the set count of today's plan, so raising a set count later
/// can lower levels. Save the planned sets with each session before doing that again.
pub fn level(exercise: Exercise, scheme: Scheme, history: &[Session]) -> u8 {
    let top = top_level(exercise);
    let mut level: u8 = 0;
    let mut start = 0;
    for end in 1..=history.len() {
        // Minimum days never decide anything, so an old result is not counted twice.
        if history[end - 1].minimum {
            continue;
        }
        match next_step(scheme, &history[start..end]) {
            NextStep::Harder => level = (level + 1).min(top),
            NextStep::Easier => level = level.saturating_sub(1),
            NextStep::Same | NextStep::Stop => continue,
        }
        start = end;
    }
    level
}

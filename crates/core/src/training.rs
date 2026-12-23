use crate::day::Weekday;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Exercise {
    PushUp,
    BackpackRow,
    SplitSquat,
    BackpackDeadlift,
    BackpackPress,
    Plank,
    SidePlank,
    BagCarry,
    CalfRaise,
    /// Indian push-up.
    Dand,
    /// Indian squat.
    Baithak,
    SunSalutation,
    FaceDownYRaise,
    WallSlide,
    ChinTuck,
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

pub fn workout(weekday: Weekday) -> Vec<(Exercise, Scheme)> {
    use Exercise::*;
    match day_kind(weekday) {
        DayKind::Upper => vec![
            (PushUp, scheme(3, 5, 8, 120)),
            (BackpackRow, scheme(3, 8, 12, 90)),
            (BackpackPress, scheme(3, 8, 12, 90)),
            (Dand, scheme(2, 4, 6, 120)),
            (BagCarry, scheme(3, 20, 40, 90)),
            (Plank, scheme(3, 20, 30, 60)),
        ],
        DayKind::Legs => vec![
            (Baithak, scheme(3, 10, 20, 90)),
            (BackpackDeadlift, scheme(3, 8, 12, 120)),
            (SplitSquat, scheme(3, 8, 12, 90)),
            (CalfRaise, scheme(3, 12, 20, 60)),
            (SidePlank, scheme(3, 15, 30, 60)),
        ],
        DayKind::Easy => vec![(SunSalutation, scheme(3, 2, 4, 60))],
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
        (FaceDownYRaise, scheme(3, 8, 12, 60)),
        (WallSlide, scheme(2, 8, 12, 60)),
        (ChinTuck, scheme(2, 8, 10, 60)),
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
        PushUp => 3,
        Dand | Plank | SidePlank => 2,
        FaceDownYRaise => 1,
        SunSalutation | WallSlide | ChinTuck => 0,
        // One more kg in the bag each level.
        BackpackRow | BackpackPress | BackpackDeadlift | BagCarry | Baithak | SplitSquat
        | CalfRaise => 20,
    }
}

/// The level reached after all past sessions, oldest first. Level 0 is the start.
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

use crate::day::Weekday;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Exercise {
    PushUp,
    BackpackRow,
    SplitSquat,
    BackpackDeadlift,
    BackpackPress,
    Plank,
    FaceDownYRaise,
    WallSlide,
    ChinTuck,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum DayKind {
    Strength,
    Walk,
    Rest,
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
}

pub fn day_kind(_weekday: Weekday) -> DayKind {
    todo!("G1")
}

pub fn workout(_weekday: Weekday) -> Vec<(Exercise, Scheme)> {
    todo!("G1")
}

/// Short strengthening routine for walk days. Empty on other days.
pub fn posture_routine(_weekday: Weekday) -> Vec<(Exercise, Scheme)> {
    todo!("G10")
}

/// Decides the next workout from past sessions, oldest first.
pub fn next_step(_scheme: Scheme, _history: &[Session]) -> NextStep {
    todo!("G4")
}

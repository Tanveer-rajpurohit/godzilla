use crate::day::Weekday;

/// Levels run from 1 (easiest) to this.
pub const TOP_LEVEL: u8 = 6;

/// One social challenge attempt. `fear` is 0 (calm) to 10 (panic).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Attempt {
    pub level: u8,
    pub done: bool,
    pub fear: u8,
}

/// Picks the next challenge level from past attempts, oldest first.
pub fn next_level(_history: &[Attempt]) -> u8 {
    todo!("G9")
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Drill {
    CopySpeaker,
    ThreeTwoOne,
    OnTheSpot,
    LookBack,
}

/// The English drill for a day of the week.
pub fn drill(_weekday: Weekday) -> Drill {
    todo!("G9, G11")
}

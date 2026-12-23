use crate::day::Weekday;

/// Levels run from 1 (easiest) to this.
pub const TOP_LEVEL: u8 = 6;

/// Fear at or below this counts as a calm win.
const CALM: u8 = 4;

/// One social challenge attempt. `fear` is 0 (calm) to 10 (panic).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Attempt {
    pub level: u8,
    pub done: bool,
    pub fear: u8,
}

/// Picks the next challenge level from past attempts, oldest first.
pub fn next_level(history: &[Attempt]) -> u8 {
    let Some(last) = history.last() else {
        return 1;
    };
    let level = last.level.clamp(1, TOP_LEVEL);
    // True when the latest `n` attempts are all at this level and all pass `test`.
    let latest = |n: usize, test: fn(&Attempt) -> bool| {
        history.len() >= n
            && history[history.len() - n..]
                .iter()
                .all(|a| a.level == last.level && test(a))
    };
    if latest(3, |a| a.done && a.fear <= CALM) {
        (level + 1).min(TOP_LEVEL)
    } else if latest(2, |a| !a.done) {
        (level - 1).max(1)
    } else {
        level
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Drill {
    CopySpeaker,
    ThreeTwoOne,
    OnTheSpot,
    LookBack,
}

/// The English drill for a day of the week.
pub fn drill(weekday: Weekday) -> Drill {
    use Weekday::*;
    match weekday {
        Mon | Thu => Drill::CopySpeaker,
        Tue | Fri => Drill::ThreeTwoOne,
        Wed | Sat => Drill::OnTheSpot,
        Sun => Drill::LookBack,
    }
}

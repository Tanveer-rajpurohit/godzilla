use crate::day::Day;

#[derive(Debug, Clone, Copy, PartialEq)]
pub struct WeighIn {
    pub day: Day,
    pub kg: f32,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum WeightStatus {
    NeedMoreData,
    Steady,
    Dropping,
}

/// Compares the average of the last 7 days (including `today`) with the 7 before.
pub fn status(_today: Day, _log: &[WeighIn]) -> WeightStatus {
    todo!("G5")
}

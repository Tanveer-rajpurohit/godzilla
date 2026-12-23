use crate::day::Day;

/// Days in a row with at least one quest done, ending today or yesterday,
/// so an unfinished today does not wipe the streak.
pub fn streak(today: Day, done: &[Day]) -> u32 {
    let last = if done.contains(&today) {
        today.0
    } else {
        today.0 - 1
    };
    (0..)
        .take_while(|&back| done.contains(&Day(last - back)))
        .count() as u32
}

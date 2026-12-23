/// Days to wait before each review of a mistake.
pub const GAPS: [i32; 3] = [1, 3, 7];

/// The next step and how many days to wait. `None` once it is learned.
pub fn next(step: u8, knew: bool) -> Option<(u8, i32)> {
    let step = if knew { step.saturating_add(1) } else { 0 };
    GAPS.get(usize::from(step)).map(|&days| (step, days))
}

/// Daily protein target in grams: 1.6 g per kg, rounded to the nearest gram.
/// `None` when the weight is not a sensible adult weight (30 to 250 kg).
pub fn protein_target(kg: f32) -> Option<u16> {
    (30.0..=250.0)
        .contains(&kg)
        .then(|| (kg * 1.6).round() as u16)
}

/// Grams still to eat today. Never negative.
pub fn protein_left(target: u16, eaten: &[u16]) -> u16 {
    eaten
        .iter()
        .fold(target, |left, &grams| left.saturating_sub(grams))
}

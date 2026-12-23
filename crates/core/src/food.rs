/// Daily protein target in grams: 1.6 g per kg, rounded to the nearest gram.
/// `None` when the weight is not a sensible adult weight (30 to 250 kg).
pub fn protein_target(_kg: f32) -> Option<u16> {
    todo!("G6")
}

/// Grams still to eat today. Never negative.
pub fn protein_left(_target: u16, _eaten: &[u16]) -> u16 {
    todo!("G6")
}

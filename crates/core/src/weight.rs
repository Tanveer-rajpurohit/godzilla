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

/// Compares the average of the last 7 days (including `today`) with the 7 before, to catch
/// a fast drop, and with the first 7 days ever, to catch a slow one. `log` is the whole log.
pub fn status(today: Day, log: &[WeighIn]) -> WeightStatus {
    // Average of the 7 days that end `ago` days before today.
    let week_average = |ago: i64| {
        let kilos: Vec<f64> = log
            .iter()
            .filter(|w| {
                let age = i64::from(today.0) - i64::from(w.day.0);
                (ago..ago + 7).contains(&age)
            })
            .map(|w| f64::from(w.kg))
            .collect();
        (!kilos.is_empty()).then(|| kilos.iter().sum::<f64>() / kilos.len() as f64)
    };
    let first_day = log.iter().map(|w| w.day.0).min();
    let start = first_day.and_then(|first| {
        let ago = i64::from(today.0) - i64::from(first) - 6;
        // Only once the first week and the last week do not share a day.
        (ago >= 7).then(|| week_average(ago)).flatten()
    });
    match (week_average(7), week_average(0)) {
        (_, Some(now)) if start.is_some_and(|s| s - now > 1.001) => WeightStatus::Dropping,
        // The extra gram absorbs rounding, so exactly 0.5 kg stays steady.
        (Some(before), Some(now)) if before - now > 0.501 => WeightStatus::Dropping,
        (Some(_), Some(_)) => WeightStatus::Steady,
        _ => WeightStatus::NeedMoreData,
    }
}

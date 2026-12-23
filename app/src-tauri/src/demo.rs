//! Sample data for `godzilla.exe --demo`. It lives in its own folder, never in real data.

use crate::{
    me::Profile,
    store::{Result, Store},
};
use godzilla_core::{day::Day, training};

/// Fills an empty store with four weeks that end yesterday.
pub fn fill(s: &Store, today: Day) -> Result<()> {
    for ago in (1..=28).rev() {
        let day = Day(today.0 - ago);
        // One missed day long ago, so the streak looks real.
        if ago == 13 {
            continue;
        }
        for (exercise, scheme) in training::workout(day.weekday()) {
            for set in 0..scheme.sets {
                let gain = (28 - ago) as u16 / 7;
                let reps = (scheme.low + gain).min(scheme.high) - u16::from(set == 2);
                s.log_set(day, &format!("{exercise:?}"), reps)?;
            }
        }
        if ago % 2 == 0 {
            s.log_weight(day, 58.0 + (28 - ago) as f32 * 0.05)?;
        }
    }
    s.log_food(today, "Milk, 1 glass", 8)?;
    s.save_profile(&Profile {
        refuse: "I refuse to stay weak and tired.".into(),
        building: "I am building a strong body.".into(),
        mission: "Strong, straight and calm".into(),
        boss: "Ten push-ups on the floor".into(),
        quests: vec![
            "Train".into(),
            "Eat enough protein".into(),
            "One voice call with Claude".into(),
        ],
        rule: "Never miss twice".into(),
        event_name: "the big day".into(),
        event_day: Some(today.0 + 60),
        ..Profile::default()
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn sample_data_works_on_every_weekday() {
        for d in 100..107 {
            let s = Store::open(std::path::Path::new(":memory:")).unwrap();
            fill(&s, Day(d)).unwrap();
            assert_eq!(s.today(Day(d)).unwrap().streak, 12);
        }
    }
}

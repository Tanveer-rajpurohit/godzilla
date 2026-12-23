//! Sample data for `godzilla.exe --demo`. It lives in its own folder, never in real data.

use crate::{
    learning::{Mistake, Reply},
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
        s.set_spoke(day, true)?;
        s.log_social(day, ago % 5 != 0, 3)?;
        if ago % 2 == 0 {
            s.log_weight(day, 58.0 + (28 - ago) as f32 * 0.05)?;
        }
    }
    s.log_food(today, "Milk, 1 glass", 8)?;
    s.save_result(
        Day(today.0 - 1),
        "english",
        "Stop translating",
        &Reply {
            score: 8,
            good: "You kept going when a word was missing".into(),
            next: "Practise questions with did".into(),
            mistakes: vec![Mistake {
                said: "I didn't saw it".into(),
                better: "I didn't see it".into(),
                why: "after did, use the normal verb".into(),
            }],
        },
    )?;
    s.set_task("english", "Stop translating", true)?;
    s.save_profile(&Profile {
        refuse: "I refuse to be the quiet one who watches.".into(),
        building: "I am building a strong body and a clear voice.".into(),
        mission: "Speak and move with confidence".into(),
        boss: "Give a two-minute talk to friends".into(),
        quests: vec![
            "Train".into(),
            "Speak for six minutes".into(),
            "Start one chat".into(),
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
            assert_eq!(s.learning(Day(d)).unwrap().due.len(), 1);
        }
    }
}

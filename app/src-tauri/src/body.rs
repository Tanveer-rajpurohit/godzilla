//! Body weight and protein.

use crate::store::{Error, Result, Store};
use godzilla_core::{
    day::Day,
    food,
    weight::{self, WeighIn},
};
use rusqlite::params;
use serde::Serialize;

#[derive(Debug, Serialize)]
pub struct Body {
    pub weights: Vec<Weight>,
    pub status: String,
    /// Grams of protein a day. Unknown until the first weigh-in.
    pub target: Option<u16>,
    pub left: Option<u16>,
    pub eaten: Vec<Food>,
}

#[derive(Debug, Serialize)]
pub struct Weight {
    pub day: i32,
    pub kg: f32,
}

#[derive(Debug, Serialize)]
pub struct Food {
    pub id: i64,
    pub name: String,
    pub grams: u16,
}

impl Store {
    pub fn body(&self, day: Day) -> Result<Body> {
        let mut q = self
            .0
            .prepare_cached("SELECT day, kg FROM weights WHERE day <= ?1 ORDER BY day")?;
        let log = q
            .query_map([day.0], |r| {
                Ok(WeighIn {
                    day: Day(r.get(0)?),
                    kg: r.get(1)?,
                })
            })?
            .collect::<rusqlite::Result<Vec<_>>>()?;
        let mut q = self
            .0
            .prepare_cached("SELECT id, name, grams FROM food WHERE day = ?1 ORDER BY id")?;
        let eaten = q
            .query_map([day.0], |r| {
                Ok(Food {
                    id: r.get(0)?,
                    name: r.get(1)?,
                    grams: r.get(2)?,
                })
            })?
            .collect::<rusqlite::Result<Vec<_>>>()?;
        let target = log.last().and_then(|w| food::protein_target(w.kg));
        let grams: Vec<u16> = eaten.iter().map(|f| f.grams).collect();
        Ok(Body {
            status: format!("{:?}", weight::status(day, &log)),
            weights: log
                .iter()
                .map(|w| Weight {
                    day: w.day.0,
                    kg: w.kg,
                })
                .collect(),
            target,
            left: target.map(|t| food::protein_left(t, &grams)),
            eaten,
        })
    }

    pub fn log_weight(&self, day: Day, kg: f32) -> Result<()> {
        if food::protein_target(kg).is_none() {
            return Err(Error::Refused("Enter your weight in kg, from 30 to 250."));
        }
        self.0.execute(
            "INSERT OR REPLACE INTO weights (day, kg) VALUES (?1, ?2)",
            params![day.0, kg],
        )?;
        Ok(())
    }

    pub fn log_food(&self, day: Day, name: &str, grams: u16) -> Result<()> {
        if !(1..=200).contains(&grams) || name.is_empty() || name.len() > 100 {
            return Err(Error::Refused("Enter 1 to 200 grams of protein."));
        }
        self.0.execute(
            "INSERT INTO food (day, name, grams) VALUES (?1, ?2, ?3)",
            params![day.0, name, grams],
        )?;
        Ok(())
    }

    pub fn delete_food(&self, id: i64) -> Result<()> {
        self.0.execute("DELETE FROM food WHERE id = ?1", [id])?;
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn store() -> Store {
        Store::open(std::path::Path::new(":memory:")).unwrap()
    }

    #[test]
    fn protein_needs_a_weight_first() {
        let b = store().body(Day(4)).unwrap();
        assert_eq!(
            (b.target, b.left, b.status.as_str()),
            (None, None, "NeedMoreData")
        );
    }

    #[test]
    fn food_counts_down_to_the_target_and_can_be_removed() {
        let s = store();
        s.log_weight(Day(4), 60.0).unwrap();
        s.log_food(Day(4), "Paneer", 18).unwrap();
        s.log_food(Day(4), "Dal", 7).unwrap();
        let b = s.body(Day(4)).unwrap();
        assert_eq!((b.target, b.left), (Some(96), Some(71)));
        s.delete_food(b.eaten[0].id).unwrap();
        assert_eq!(s.body(Day(4)).unwrap().left, Some(89));
        assert_eq!(
            s.body(Day(5)).unwrap().left,
            Some(96),
            "a new day starts empty"
        );
    }

    #[test]
    fn a_falling_weight_is_noticed_and_a_second_entry_replaces_the_first() {
        let s = store();
        s.log_weight(Day(4), 60.0).unwrap();
        s.log_weight(Day(11), 58.0).unwrap();
        assert_eq!(s.body(Day(11)).unwrap().status, "Dropping");
        s.log_weight(Day(11), 60.0).unwrap();
        let b = s.body(Day(11)).unwrap();
        assert_eq!((b.status.as_str(), b.weights.len()), ("Steady", 2));
    }

    #[test]
    fn refuses_numbers_that_make_no_sense() {
        let s = store();
        for kg in [0.0, 29.0, 251.0, f32::NAN] {
            assert!(s.log_weight(Day(4), kg).is_err());
        }
        assert!(s.log_food(Day(4), "Dal", 0).is_err());
        assert!(s.log_food(Day(4), "Dal", 201).is_err());
        assert!(s.log_food(Day(4), "", 5).is_err());
    }
}

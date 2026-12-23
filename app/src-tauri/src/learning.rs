//! Course scores, real-life tasks, and mistakes that come back for review.

use crate::store::{Error, Result, Store};
use godzilla_core::{day::Day, review};
use rusqlite::{params, OptionalExtension};
use serde::{Deserialize, Serialize};

const MAX_TEXT: usize = 2000;
const MAX_MISTAKES: usize = 10;

#[derive(Debug, Clone, Deserialize)]
pub struct Reply {
    pub score: u8,
    pub good: String,
    pub next: String,
    pub mistakes: Vec<Mistake>,
}

#[derive(Debug, Clone, Deserialize)]
pub struct Mistake {
    pub said: String,
    pub better: String,
    pub why: String,
}

#[derive(Debug, Serialize)]
pub struct Learning {
    pub chapters: Vec<Chapter>,
    pub due: Vec<Due>,
}

#[derive(Debug, Serialize)]
pub struct Chapter {
    pub course: String,
    pub chapter: String,
    pub best: Option<u8>,
    pub task: bool,
}

#[derive(Debug, Serialize)]
pub struct Due {
    pub id: i64,
    pub said: String,
    pub better: String,
    pub why: String,
}

impl Store {
    pub fn learning(&self, day: Day) -> Result<Learning> {
        let mut q = self.0.prepare_cached(
            "SELECT k.course, k.chapter,
                    (SELECT MAX(score) FROM results r WHERE r.course = k.course AND r.chapter = k.chapter),
                    EXISTS (SELECT 1 FROM tasks_done t WHERE t.course = k.course AND t.chapter = k.chapter)
             FROM (SELECT course, chapter FROM results UNION SELECT course, chapter FROM tasks_done) k",
        )?;
        let chapters = q
            .query_map([], |r| {
                Ok(Chapter {
                    course: r.get(0)?,
                    chapter: r.get(1)?,
                    best: r.get(2)?,
                    task: r.get(3)?,
                })
            })?
            .collect::<rusqlite::Result<_>>()?;
        let mut q = self.0.prepare_cached(
            "SELECT id, said, better, why FROM mistakes WHERE due <= ?1 ORDER BY due, id",
        )?;
        let due = q
            .query_map([day.0], |r| {
                Ok(Due {
                    id: r.get(0)?,
                    said: r.get(1)?,
                    better: r.get(2)?,
                    why: r.get(3)?,
                })
            })?
            .collect::<rusqlite::Result<_>>()?;
        Ok(Learning { chapters, due })
    }

    /// Saves a score, queues its mistakes for tomorrow, and counts as today's speaking.
    pub fn save_result(&self, day: Day, course: &str, chapter: &str, reply: &Reply) -> Result<()> {
        let mistakes = reply
            .mistakes
            .iter()
            .flat_map(|m| [&m.said, &m.better, &m.why]);
        let too_long = [&reply.good, &reply.next]
            .into_iter()
            .chain(mistakes)
            .any(|t| t.len() > MAX_TEXT);
        if reply.score > 10 || reply.mistakes.len() > MAX_MISTAKES || too_long {
            return Err(Error::Refused(
                "That reply does not look right. Copy the whole result again.",
            ));
        }
        // All or nothing: a score is never saved without its mistakes.
        let tx = self.0.unchecked_transaction()?;
        let added = tx.execute(
            "INSERT OR IGNORE INTO results (day, course, chapter, score, good, next)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
            params![day.0, course, chapter, reply.score, reply.good, reply.next],
        )?;
        if added == 0 {
            return Err(Error::Refused("You already saved this score."));
        }
        for m in &reply.mistakes {
            tx.execute(
                "INSERT INTO mistakes (said, better, why, step, due) VALUES (?1, ?2, ?3, 0, ?4)",
                params![m.said, m.better, m.why, day.0 + review::GAPS[0]],
            )?;
        }
        self.set_spoke(day, true)?;
        tx.commit()?;
        Ok(())
    }

    pub fn set_task(&self, course: &str, chapter: &str, on: bool) -> Result<()> {
        let sql = if on {
            "INSERT OR IGNORE INTO tasks_done (course, chapter) VALUES (?1, ?2)"
        } else {
            "DELETE FROM tasks_done WHERE course = ?1 AND chapter = ?2"
        };
        self.0.execute(sql, params![course, chapter])?;
        Ok(())
    }

    pub fn review(&self, day: Day, id: i64, knew: bool) -> Result<()> {
        let step: Option<u8> = self
            .0
            .query_row(
                "SELECT step FROM mistakes WHERE id = ?1 AND due <= ?2",
                params![id, day.0],
                |r| r.get(0),
            )
            .optional()?;
        match step.map(|s| review::next(s, knew)) {
            // Already answered, for example by a double tap.
            None => {}
            Some(None) => {
                self.0.execute("DELETE FROM mistakes WHERE id = ?1", [id])?;
            }
            Some(Some((step, days))) => {
                self.0.execute(
                    "UPDATE mistakes SET step = ?2, due = ?3 WHERE id = ?1",
                    params![id, step, day.0 + days],
                )?;
            }
        }
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn store() -> Store {
        Store::open(std::path::Path::new(":memory:")).unwrap()
    }

    fn reply(score: u8) -> Reply {
        Reply {
            score,
            good: "Kept going".into(),
            next: "Past tense".into(),
            mistakes: vec![Mistake {
                said: "I didn't saw it".into(),
                better: "I didn't see it".into(),
                why: "after did".into(),
            }],
        }
    }

    #[test]
    fn keeps_the_best_score_of_a_chapter() {
        let s = store();
        for score in [6, 8, 7] {
            s.save_result(Day(4), "english", "Stop translating", &reply(score))
                .unwrap();
        }
        let l = s.learning(Day(4)).unwrap();
        assert_eq!(l.chapters.len(), 1);
        assert_eq!((l.chapters[0].best, l.chapters[0].task), (Some(8), false));
    }

    #[test]
    fn a_task_can_be_done_before_any_score_and_undone() {
        let s = store();
        s.set_task("people", "Walk in well", true).unwrap();
        let l = s.learning(Day(4)).unwrap();
        assert_eq!((l.chapters[0].best, l.chapters[0].task), (None, true));
        s.set_task("people", "Walk in well", false).unwrap();
        assert!(s.learning(Day(4)).unwrap().chapters.is_empty());
    }

    #[test]
    fn mistakes_return_after_1_3_and_7_days_then_leave() {
        let s = store();
        s.save_result(Day(4), "english", "One", &reply(5)).unwrap();
        let due = |d| s.learning(Day(d)).unwrap().due;
        assert!(due(4).is_empty());
        for d in [5, 8, 15] {
            assert!(due(d - 1).is_empty(), "too early on day {d}");
            s.review(Day(d), due(d)[0].id, true).unwrap();
        }
        assert!(due(1000).is_empty());
    }

    #[test]
    fn a_double_tap_does_not_skip_a_review() {
        let s = store();
        s.save_result(Day(4), "english", "One", &reply(5)).unwrap();
        let id = s.learning(Day(5)).unwrap().due[0].id;
        s.review(Day(5), id, true).unwrap();
        s.review(Day(5), id, true).unwrap();
        assert_eq!(s.learning(Day(8)).unwrap().due.len(), 1);
    }

    #[test]
    fn saving_the_same_reply_twice_is_refused_and_adds_nothing() {
        let s = store();
        s.save_result(Day(4), "english", "One", &reply(5)).unwrap();
        assert!(s.save_result(Day(4), "english", "One", &reply(5)).is_err());
        assert_eq!(s.learning(Day(5)).unwrap().due.len(), 1);
    }

    #[test]
    fn practice_counts_as_todays_speaking_and_keeps_the_streak() {
        let s = store();
        s.save_result(Day(4), "english", "One", &reply(5)).unwrap();
        let t = s.today(Day(4)).unwrap();
        assert!(t.spoke);
        assert_eq!(t.streak, 1);
    }

    #[test]
    fn refuses_replies_that_make_no_sense() {
        let s = store();
        assert!(s.save_result(Day(4), "english", "One", &reply(11)).is_err());
        let mut long = reply(5);
        long.good = "x".repeat(MAX_TEXT + 1);
        assert!(s.save_result(Day(4), "english", "One", &long).is_err());
        assert!(!s.today(Day(4)).unwrap().spoke);
    }
}

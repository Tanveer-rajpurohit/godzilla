//! The mission, the countdown, progress, and recordings and photos.

use crate::store::{Error, Event, Quest, Result, Store};
use godzilla_core::day::Day;
use rusqlite::{params, OptionalExtension};
use serde::{Deserialize, Serialize};

const MAX_TEXT: usize = 4000;
const MAX_QUESTS: usize = 3;
const MAX_MEDIA: usize = 20 * 1024 * 1024;
/// The first recording always stays, so progress can be heard.
const LATEST_RECORDINGS: u32 = 14;

/// Everything written during the life reset, plus the countdown date.
#[derive(Debug, Clone, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Profile {
    pub feared: String,
    pub wanted: String,
    pub refuse: String,
    pub building: String,
    pub mission: String,
    pub boss: String,
    pub quests: Vec<String>,
    pub rule: String,
    pub event_name: String,
    pub event_day: Option<i32>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Me {
    pub profile: Profile,
    pub quests_done: Vec<u8>,
    pub active: Vec<i32>,
    pub history: Vec<Total>,
}

/// All reps or seconds of one exercise on one day.
#[derive(Debug, Serialize, PartialEq)]
pub struct Total {
    pub exercise: String,
    pub day: i32,
    pub total: u32,
}

#[derive(Debug, Serialize, PartialEq)]
pub struct Media {
    pub id: i64,
    pub day: i32,
}

impl Store {
    pub fn me(&self, day: Day) -> Result<Me> {
        let mut q = self.0.prepare_cached(
            "SELECT exercise, day, SUM(amount) FROM sets GROUP BY exercise, day ORDER BY day",
        )?;
        let history = q
            .query_map([], |r| {
                Ok(Total {
                    exercise: r.get(0)?,
                    day: r.get(1)?,
                    total: r.get(2)?,
                })
            })?
            .collect::<rusqlite::Result<_>>()?;
        Ok(Me {
            profile: self.profile()?,
            quests_done: self.quests_done(day)?,
            active: self.active_days(day)?.iter().map(|d| d.0).collect(),
            history,
        })
    }

    pub fn profile(&self) -> Result<Profile> {
        let saved: Option<String> = self
            .0
            .query_row(
                "SELECT value FROM settings WHERE key = 'profile'",
                [],
                |r| r.get(0),
            )
            .optional()?;
        Ok(saved
            .and_then(|json| serde_json::from_str(&json).ok())
            .unwrap_or_default())
    }

    pub fn save_profile(&self, profile: &Profile) -> Result<()> {
        let json =
            serde_json::to_string(profile).map_err(|_| Error::Refused("Could not save that."))?;
        if json.len() > MAX_TEXT * 4 {
            return Err(Error::Refused("That is too long. Shorten it a little."));
        }
        if profile.quests.len() > MAX_QUESTS {
            return Err(Error::Refused("Keep it to three quests."));
        }
        self.0.execute(
            "INSERT OR REPLACE INTO settings (key, value) VALUES ('profile', ?1)",
            [json],
        )?;
        Ok(())
    }

    pub fn set_quest(&self, day: Day, number: usize, on: bool) -> Result<()> {
        if number >= MAX_QUESTS {
            return Err(Error::Refused("That quest does not exist."));
        }
        let sql = if on {
            "INSERT OR IGNORE INTO quest_days (day, number) VALUES (?1, ?2)"
        } else {
            "DELETE FROM quest_days WHERE day = ?1 AND number = ?2"
        };
        self.0.execute(sql, params![day.0, number as i64])?;
        Ok(())
    }

    fn quests_done(&self, day: Day) -> Result<Vec<u8>> {
        let mut q = self
            .0
            .prepare_cached("SELECT number FROM quest_days WHERE day = ?1 ORDER BY number")?;
        let rows = q.query_map([day.0], |r| r.get(0))?;
        Ok(rows.collect::<rusqlite::Result<_>>()?)
    }

    pub(crate) fn quests(&self, day: Day) -> Result<Vec<Quest>> {
        let done = self.quests_done(day)?;
        let quests = self.profile()?.quests.into_iter().zip(0u8..);
        Ok(quests
            .filter(|(text, _)| !text.trim().is_empty())
            .map(|(text, number)| Quest {
                text,
                done: done.contains(&number),
            })
            .collect())
    }

    pub(crate) fn event(&self, day: Day) -> Result<Option<Event>> {
        let p = self.profile()?;
        Ok(p.event_day.filter(|&d| d >= day.0).map(|d| Event {
            name: p.event_name,
            days_left: day.days_until(Day(d)),
        }))
    }

    pub fn media(&self, kind: &str) -> Result<Vec<Media>> {
        let mut q = self
            .0
            .prepare_cached("SELECT id, day FROM media WHERE kind = ?1 ORDER BY day, id")?;
        let rows = q.query_map([kind], |r| {
            Ok(Media {
                id: r.get(0)?,
                day: r.get(1)?,
            })
        })?;
        Ok(rows.collect::<rusqlite::Result<_>>()?)
    }

    pub fn save_media(&self, day: Day, kind: &str, mime: &str, data: &[u8]) -> Result<()> {
        let known = match kind {
            "recording" => mime.starts_with("audio/"),
            "photo" => mime == "image/jpeg",
            _ => false,
        };
        if !known || data.is_empty() || data.len() > MAX_MEDIA {
            return Err(Error::Refused("That file cannot be saved."));
        }
        self.0.execute(
            "INSERT INTO media (day, kind, mime, data) VALUES (?1, ?2, ?3, ?4)",
            params![day.0, kind, mime, data],
        )?;
        if kind == "recording" {
            self.0.execute(
                "DELETE FROM media WHERE kind = 'recording'
                   AND id <> (SELECT MIN(id) FROM media WHERE kind = 'recording')
                   AND id NOT IN (SELECT id FROM media WHERE kind = 'recording' ORDER BY id DESC LIMIT ?1)",
                [LATEST_RECORDINGS],
            )?;
        }
        Ok(())
    }

    pub fn read_media(&self, id: i64) -> Result<Vec<u8>> {
        self.0
            .query_row("SELECT data FROM media WHERE id = ?1", [id], |r| r.get(0))
            .optional()?
            .ok_or(Error::Refused("That file is gone."))
    }

    pub fn delete_media(&self, id: i64) -> Result<()> {
        self.0.execute("DELETE FROM media WHERE id = ?1", [id])?;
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
    fn the_countdown_shows_until_the_day_and_then_leaves() {
        let s = store();
        assert_eq!(s.today(Day(4)).unwrap().event, None);
        s.save_profile(&Profile {
            event_name: "Big day".into(),
            event_day: Some(10),
            ..Profile::default()
        })
        .unwrap();
        assert_eq!(s.today(Day(4)).unwrap().event.unwrap().days_left, 6);
        assert_eq!(s.today(Day(10)).unwrap().event.unwrap().days_left, 0);
        assert_eq!(s.today(Day(11)).unwrap().event, None);
    }

    #[test]
    fn own_quests_keep_the_streak() {
        let s = store();
        s.set_quest(Day(4), 0, true).unwrap();
        s.set_quest(Day(4), 2, true).unwrap();
        assert_eq!(s.me(Day(4)).unwrap().quests_done, [0, 2]);
        assert_eq!(s.today(Day(4)).unwrap().streak, 1);
        s.save_profile(&Profile {
            quests: vec!["Train".into(), " ".into(), "Read".into()],
            ..Profile::default()
        })
        .unwrap();
        s.set_quest(Day(4), 0, false).unwrap();
        let shown = s.today(Day(4)).unwrap().quests;
        let shown: Vec<_> = shown.iter().map(|q| (q.text.as_str(), q.done)).collect();
        assert_eq!(shown, [("Train", false), ("Read", true)]);
        s.set_quest(Day(4), 0, false).unwrap();
        assert_eq!(s.me(Day(4)).unwrap().quests_done, [2]);
        assert!(s.set_quest(Day(4), 3, true).is_err());
    }

    #[test]
    fn history_adds_up_each_session() {
        let s = store();
        for n in [5, 6, 7] {
            s.log_set(Day(4), "PushUp", n).unwrap();
        }
        assert_eq!(
            s.me(Day(4)).unwrap().history,
            [Total {
                exercise: "PushUp".into(),
                day: 4,
                total: 18
            }]
        );
    }

    #[test]
    fn keeps_the_first_and_the_latest_recordings() {
        let s = store();
        for d in 0..20 {
            s.save_media(Day(d), "recording", "audio/webm", &[d as u8])
                .unwrap();
        }
        let days: Vec<i32> = s
            .media("recording")
            .unwrap()
            .iter()
            .map(|m| m.day)
            .collect();
        assert_eq!(days.len(), 15);
        assert_eq!((days[0], days[1], days[14]), (0, 6, 19));
    }

    #[test]
    fn photos_come_back_unchanged_and_can_be_deleted() {
        let s = store();
        s.save_media(Day(4), "photo", "image/jpeg", &[1, 2, 3])
            .unwrap();
        let id = s.media("photo").unwrap()[0].id;
        assert_eq!(s.read_media(id).unwrap(), [1, 2, 3]);
        s.delete_media(id).unwrap();
        assert!(s.read_media(id).is_err());
        assert!(s.media("photo").unwrap().is_empty());
    }

    #[test]
    fn refuses_unknown_files_and_a_fourth_quest() {
        let s = store();
        assert!(s.save_media(Day(4), "photo", "text/html", &[1]).is_err());
        assert!(s.save_media(Day(4), "other", "audio/webm", &[1]).is_err());
        assert!(s.save_media(Day(4), "photo", "image/jpeg", &[]).is_err());
        let four = Profile {
            quests: vec!["a".into(); 4],
            ..Profile::default()
        };
        assert!(s.save_profile(&four).is_err());
    }
}

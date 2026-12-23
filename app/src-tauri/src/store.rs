//! Saves what was done, and builds the Today screen from it.
//! Levels and streaks are worked out from the log, never stored, so they cannot drift.

use godzilla_core::{
    day::{Day, Weekday},
    quests, social,
    training::{self, DayKind, Exercise, NotToday, Scheme, Session},
};
use rusqlite::{params, Connection, OptionalExtension};
use serde::Serialize;
use std::path::Path;

#[derive(Debug)]
pub enum Error {
    Db(rusqlite::Error),
    Io(std::io::Error),
    Refused(&'static str),
}

impl From<rusqlite::Error> for Error {
    fn from(e: rusqlite::Error) -> Self {
        Self::Db(e)
    }
}

impl From<std::io::Error> for Error {
    fn from(e: std::io::Error) -> Self {
        Self::Io(e)
    }
}

/// The screens get a plain sentence; database details stay in the app's own log.
impl Serialize for Error {
    fn serialize<S: serde::Serializer>(&self, s: S) -> std::result::Result<S::Ok, S::Error> {
        s.serialize_str(match self {
            Self::Db(e) => {
                eprintln!("database error: {e}");
                "Could not save. Please try again."
            }
            Self::Io(e) => {
                eprintln!("file error: {e}");
                "Could not read or write the file. Check that there is free space."
            }
            Self::Refused(why) => why,
        })
    }
}

pub(crate) type Result<T> = std::result::Result<T, Error>;

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Item {
    pub exercise: String,
    pub sets: u8,
    pub low: u16,
    pub high: u16,
    pub rest_seconds: u16,
    pub level: u8,
    pub done: Vec<u16>,
    pub pain: bool,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Today {
    pub kind: String,
    pub streak: u32,
    pub minimum: bool,
    pub items: Vec<Item>,
    pub drill: String,
    pub spoke: bool,
    pub social_level: u8,
    pub social_done: Option<bool>,
    pub event: Option<Event>,
    pub quests: Vec<Quest>,
    /// Fewer sets this week, to recover.
    pub light: bool,
    /// Why today differs from the usual plan, if it does.
    pub changed: Option<&'static str>,
}

/// One day in the week view.
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct WeekDay {
    /// 0 is Monday.
    pub weekday: usize,
    pub kind: String,
    pub trained: bool,
    pub items: Vec<Item>,
    /// Empty when this workout can be done today.
    pub blocked: Option<&'static str>,
}

/// One of the user's own daily quests.
#[derive(Debug, Serialize, PartialEq)]
pub struct Quest {
    pub text: String,
    pub done: bool,
}

/// The date the user is counting down to.
#[derive(Debug, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Event {
    pub name: String,
    pub days_left: u32,
}

pub(crate) const LATEST: i32 = UPGRADES.len() as i32;

/// Each entry moves the saved data one version on. Never edit an old entry.
const UPGRADES: [&str; 3] = [
    "CREATE TABLE sets (
       day INTEGER NOT NULL, exercise TEXT NOT NULL, number INTEGER NOT NULL,
       amount INTEGER NOT NULL, PRIMARY KEY (day, exercise, number)) STRICT;
     CREATE TABLE pain (
       day INTEGER NOT NULL, exercise TEXT NOT NULL,
       PRIMARY KEY (day, exercise)) STRICT;
     CREATE TABLE minimum_days (day INTEGER PRIMARY KEY) STRICT;
     CREATE TABLE spoke_days (day INTEGER PRIMARY KEY) STRICT;
     CREATE TABLE social (
       day INTEGER PRIMARY KEY, level INTEGER NOT NULL,
       done INTEGER NOT NULL, fear INTEGER NOT NULL) STRICT;",
    "CREATE TABLE results (
       id INTEGER PRIMARY KEY, day INTEGER NOT NULL, course TEXT NOT NULL,
       chapter TEXT NOT NULL, score INTEGER NOT NULL, good TEXT NOT NULL,
       next TEXT NOT NULL, UNIQUE (day, course, chapter, score, good, next)) STRICT;
     CREATE TABLE mistakes (
       id INTEGER PRIMARY KEY, said TEXT NOT NULL, better TEXT NOT NULL,
       why TEXT NOT NULL, step INTEGER NOT NULL, due INTEGER NOT NULL) STRICT;
     CREATE TABLE tasks_done (
       course TEXT NOT NULL, chapter TEXT NOT NULL,
       PRIMARY KEY (course, chapter)) STRICT;
     CREATE TABLE weights (day INTEGER PRIMARY KEY, kg REAL NOT NULL) STRICT;
     CREATE TABLE food (
       id INTEGER PRIMARY KEY, day INTEGER NOT NULL,
       name TEXT NOT NULL, grams INTEGER NOT NULL) STRICT;
     CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL) STRICT;
     CREATE TABLE quest_days (
       day INTEGER NOT NULL, number INTEGER NOT NULL,
       PRIMARY KEY (day, number)) STRICT;
     CREATE TABLE media (
       id INTEGER PRIMARY KEY, day INTEGER NOT NULL, kind TEXT NOT NULL,
       mime TEXT NOT NULL, data BLOB NOT NULL) STRICT;",
    // The workout chosen for a date, when it is not the usual one.
    "CREATE TABLE chosen (day INTEGER PRIMARY KEY, weekday INTEGER NOT NULL) STRICT;",
];

pub(crate) fn version(db: &Connection) -> Result<i32> {
    Ok(db.query_row("PRAGMA user_version", [], |r| r.get(0))?)
}

pub struct Store(pub(crate) Connection);

impl Store {
    pub fn open(path: &Path) -> Result<Self> {
        let db = Connection::open(path)?;
        let version = version(&db)?;
        if (1..LATEST).contains(&version) {
            // Keep a copy of the old data before changing its layout.
            let copy = path.with_extension(format!("before-v{LATEST}.sqlite"));
            if !copy.exists() {
                // Written under another name first, so a half-finished copy never counts.
                let part = path.with_extension("copying.sqlite");
                let _ = std::fs::remove_file(&part);
                db.execute("VACUUM INTO ?1", [part.to_string_lossy()])?;
                std::fs::rename(&part, &copy)?;
            }
        }
        Self::prepare(db)
    }

    pub(crate) fn prepare(db: Connection) -> Result<Self> {
        let version = version(&db)?;
        if !(0..=LATEST).contains(&version) {
            return Err(Error::Refused(
                "This data is from a newer version of the app.",
            ));
        }
        for (i, step) in UPGRADES.iter().enumerate().skip(version as usize) {
            db.execute_batch(&format!(
                "BEGIN; {step} PRAGMA user_version = {}; COMMIT;",
                i + 1
            ))?;
        }
        Ok(Self(db))
    }

    pub fn today(&self, day: Day) -> Result<Today> {
        let minimum = self.is_minimum(day)?;
        let weekday = self.weekday(day)?;
        let light = self.is_light(day)?;
        let items = self.items(day, weekday, minimum, light)?;
        let usual = day.weekday();
        let changed = match (weekday == usual, self.chosen(day)?.is_some()) {
            (true, _) => None,
            (false, true) => Some("chosen"),
            (false, false) => Some("rest"),
        };
        let attempts = self.attempts(day)?;
        Ok(Today {
            kind: format!("{:?}", training::day_kind(weekday)),
            streak: quests::streak(day, &self.active_days(day)?),
            minimum,
            items,
            drill: format!("{:?}", social::drill(day.weekday())),
            spoke: self.has("spoke_days WHERE day = ?1", params![day.0])?,
            social_level: social::next_level(&attempts),
            social_done: self
                .0
                .query_row("SELECT done FROM social WHERE day = ?1", [day.0], |r| {
                    r.get(0)
                })
                .optional()?,
            event: self.event(day)?,
            quests: self.quests(day)?,
            light,
            changed,
        })
    }

    fn items(&self, day: Day, weekday: Weekday, minimum: bool, light: bool) -> Result<Vec<Item>> {
        let shown = if minimum {
            training::minimum(weekday)
        } else {
            plan(weekday)
        };
        shown
            .into_iter()
            .map(|(exercise, mut shown)| {
                let name = format!("{exercise:?}");
                if light {
                    shown = training::lighter(shown);
                }
                // Levels always use the full plan, even on a minimum day.
                let full = find(weekday, &name).unwrap_or(shown);
                Ok(Item {
                    level: training::level(exercise, full, &self.history(day, &name)?),
                    done: self.done(day, &name)?,
                    pain: self.has(
                        "pain WHERE day = ?1 AND exercise = ?2",
                        params![day.0, name],
                    )?,
                    exercise: name,
                    sets: shown.sets,
                    low: shown.low,
                    high: shown.high,
                    rest_seconds: shown.rest_seconds,
                })
            })
            .collect()
    }

    /// The seven days of this week, and which of them may be done today.
    pub fn week(&self, day: Day) -> Result<Vec<WeekDay>> {
        let light = self.is_light(day)?;
        let today = self.weekday(day)?;
        let monday = day.0 - index(day.weekday()) as i32;
        let started = self.has("sets WHERE day = ?1", [day.0])?;
        let before = self.kinds_before(day)?;
        WEEK.into_iter()
            .enumerate()
            .map(|(i, weekday)| {
                let date = Day(monday + i as i32);
                let kind = training::day_kind(weekday);
                let blocked = if weekday == today {
                    Some("This is today's workout.")
                } else if started {
                    Some("You already started today's workout. One a day is enough.")
                } else {
                    training::allowed(kind, &before).err().map(reason)
                };
                Ok(WeekDay {
                    weekday: i,
                    kind: format!("{kind:?}"),
                    trained: self.has("sets WHERE day = ?1", [date.0])?,
                    items: self.items(day, weekday, false, light)?,
                    blocked,
                })
            })
            .collect()
    }

    /// Does another weekday's workout today.
    pub fn choose(&self, day: Day, weekday: usize) -> Result<()> {
        let blocked = self.week(day)?.get(weekday).map(|w| w.blocked);
        match blocked {
            None => Err(Error::Refused("That day does not exist.")),
            Some(Some(why)) => Err(Error::Refused(why)),
            Some(None) => {
                self.0.execute(
                    "INSERT OR REPLACE INTO chosen (day, weekday) VALUES (?1, ?2)",
                    params![day.0, weekday as i64],
                )?;
                Ok(())
            }
        }
    }

    fn chosen(&self, day: Day) -> Result<Option<Weekday>> {
        let saved: Option<i64> = self
            .0
            .query_row("SELECT weekday FROM chosen WHERE day = ?1", [day.0], |r| {
                r.get(0)
            })
            .optional()?;
        Ok(saved.and_then(|i| WEEK.get(i as usize).copied()))
    }

    /// Whose plan this date follows: the chosen one, the usual one, or the easy one
    /// when the usual one would be too much.
    fn weekday(&self, day: Day) -> Result<Weekday> {
        if let Some(chosen) = self.chosen(day)? {
            return Ok(chosen);
        }
        let usual = day.weekday();
        let fine = training::allowed(training::day_kind(usual), &self.kinds_before(day)?).is_ok();
        Ok(if fine { usual } else { Weekday::Sun })
    }

    /// What was trained on the six days before, yesterday first.
    fn kinds_before(&self, day: Day) -> Result<Vec<Option<DayKind>>> {
        let mut q = self
            .0
            .prepare_cached("SELECT DISTINCT exercise FROM sets WHERE day = ?1")?;
        (1..=6)
            .map(|ago| {
                let names = q
                    .query_map([day.0 - ago], |r| r.get(0))?
                    .collect::<rusqlite::Result<Vec<String>>>()?;
                Ok(names.iter().find_map(|n| kind_of(n)))
            })
            .collect()
    }

    fn is_light(&self, day: Day) -> Result<bool> {
        let first: Option<i32> = self
            .0
            .query_row("SELECT MIN(day) FROM sets", [], |r| r.get(0))?;
        Ok(first.is_some_and(|f| training::is_light_week(Day(f), day)))
    }

    fn scheme_for(&self, day: Day, exercise: &str) -> Result<Option<Scheme>> {
        Ok(find(self.weekday(day)?, exercise))
    }

    pub fn log_set(&self, day: Day, exercise: &str, amount: u16) -> Result<()> {
        let scheme = self
            .scheme_for(day, exercise)?
            .ok_or(Error::Refused("That exercise is not in today's plan."))?;
        if !(1..=999).contains(&amount) {
            return Err(Error::Refused("Enter a number from 1 to 999."));
        }
        let number = self.done(day, exercise)?.len();
        if number >= usize::from(scheme.sets) {
            return Err(Error::Refused("All sets are already done."));
        }
        self.0.execute(
            "INSERT INTO sets (day, exercise, number, amount) VALUES (?1, ?2, ?3, ?4)",
            params![day.0, exercise, number as i64, amount],
        )?;
        Ok(())
    }

    pub fn undo_set(&self, day: Day, exercise: &str) -> Result<()> {
        self.0.execute(
            "DELETE FROM sets WHERE day = ?1 AND exercise = ?2 AND number =
               (SELECT MAX(number) FROM sets WHERE day = ?1 AND exercise = ?2)",
            params![day.0, exercise],
        )?;
        Ok(())
    }

    pub fn set_pain(&self, day: Day, exercise: &str, pain: bool) -> Result<()> {
        if self.scheme_for(day, exercise)?.is_none() {
            return Err(Error::Refused("That exercise is not in today's plan."));
        }
        let sql = if pain {
            "INSERT OR IGNORE INTO pain (day, exercise) VALUES (?1, ?2)"
        } else {
            "DELETE FROM pain WHERE day = ?1 AND exercise = ?2"
        };
        self.0.execute(sql, params![day.0, exercise])?;
        Ok(())
    }

    pub fn set_minimum(&self, day: Day, on: bool) -> Result<()> {
        self.switch_day("minimum_days", day, on)
    }

    pub fn set_spoke(&self, day: Day, on: bool) -> Result<()> {
        self.switch_day("spoke_days", day, on)
    }

    pub fn log_social(&self, day: Day, done: bool, fear: u8) -> Result<()> {
        if fear > 10 {
            return Err(Error::Refused("Rate the fear from 0 to 10."));
        }
        let level = social::next_level(&self.attempts(day)?);
        self.0.execute(
            "INSERT OR REPLACE INTO social (day, level, done, fear) VALUES (?1, ?2, ?3, ?4)",
            params![day.0, level, done, fear],
        )?;
        Ok(())
    }

    fn switch_day(&self, table: &'static str, day: Day, on: bool) -> Result<()> {
        let sql = if on {
            format!("INSERT OR IGNORE INTO {table} (day) VALUES (?1)")
        } else {
            format!("DELETE FROM {table} WHERE day = ?1")
        };
        self.0.execute(&sql, [day.0])?;
        Ok(())
    }

    fn has(&self, from: &'static str, p: impl rusqlite::Params) -> Result<bool> {
        Ok(self
            .0
            .query_row(&format!("SELECT EXISTS (SELECT 1 FROM {from})"), p, |r| {
                r.get(0)
            })?)
    }

    fn is_minimum(&self, day: Day) -> Result<bool> {
        self.has("minimum_days WHERE day = ?1", params![day.0])
    }

    fn done(&self, day: Day, exercise: &str) -> Result<Vec<u16>> {
        let mut q = self.0.prepare_cached(
            "SELECT amount FROM sets WHERE day = ?1 AND exercise = ?2 ORDER BY number",
        )?;
        let rows = q.query_map(params![day.0, exercise], |r| r.get(0))?;
        Ok(rows.collect::<rusqlite::Result<_>>()?)
    }

    /// Every earlier session of one exercise, oldest first.
    fn history(&self, before: Day, exercise: &str) -> Result<Vec<Session>> {
        let mut q = self.0.prepare_cached(
            "SELECT day,
                    EXISTS (SELECT 1 FROM pain p WHERE p.day = d.day AND p.exercise = ?2),
                    EXISTS (SELECT 1 FROM minimum_days m WHERE m.day = d.day)
             FROM (SELECT day FROM sets WHERE exercise = ?2
                   UNION SELECT day FROM pain WHERE exercise = ?2) d
             WHERE day < ?1 ORDER BY day",
        )?;
        let days = q
            .query_map(params![before.0, exercise], |r| {
                Ok((r.get(0)?, r.get(1)?, r.get(2)?))
            })?
            .collect::<rusqlite::Result<Vec<(i32, bool, bool)>>>()?;
        days.into_iter()
            .map(|(day, pain, minimum)| {
                Ok(Session {
                    done: self.done(Day(day), exercise)?,
                    pain,
                    minimum,
                })
            })
            .collect()
    }

    fn attempts(&self, before: Day) -> Result<Vec<social::Attempt>> {
        let mut q = self
            .0
            .prepare_cached("SELECT level, done, fear FROM social WHERE day < ?1 ORDER BY day")?;
        let rows = q.query_map([before.0], |r| {
            Ok(social::Attempt {
                level: r.get(0)?,
                done: r.get(1)?,
                fear: r.get(2)?,
            })
        })?;
        Ok(rows.collect::<rusqlite::Result<_>>()?)
    }

    /// Days with at least one quest done. Training counts once the bare minimum is met.
    pub(crate) fn active_days(&self, until: Day) -> Result<Vec<Day>> {
        let mut q = self.0.prepare_cached(
            "SELECT day, 1 FROM spoke_days WHERE day <= ?1
             UNION SELECT day, 1 FROM quest_days WHERE day <= ?1
             UNION SELECT day, 1 FROM social WHERE done AND day <= ?1
             UNION SELECT DISTINCT day, 0 FROM sets WHERE day <= ?1",
        )?;
        let days = q
            .query_map([until.0], |r| Ok((Day(r.get(0)?), r.get(1)?)))?
            .collect::<rusqlite::Result<Vec<(Day, bool)>>>()?;
        let mut active = Vec::new();
        for (day, sure) in days {
            if sure || self.met_minimum(day)? {
                active.push(day);
            }
        }
        Ok(active)
    }

    fn met_minimum(&self, day: Day) -> Result<bool> {
        for (exercise, _) in training::minimum(self.weekday(day)?) {
            let name = format!("{exercise:?}");
            // Stopping because of pain is the right thing to do, so it never costs the day.
            let hurt = self.has(
                "pain WHERE day = ?1 AND exercise = ?2",
                params![day.0, name],
            )?;
            if !hurt && self.done(day, &name)?.is_empty() {
                return Ok(false);
            }
        }
        Ok(true)
    }
}

const WEEK: [Weekday; 7] = [
    Weekday::Mon,
    Weekday::Tue,
    Weekday::Wed,
    Weekday::Thu,
    Weekday::Fri,
    Weekday::Sat,
    Weekday::Sun,
];

fn index(weekday: Weekday) -> usize {
    WEEK.iter().position(|&d| d == weekday).unwrap_or(0)
}

fn reason(why: NotToday) -> &'static str {
    match why {
        NotToday::SameAsYesterday => {
            "You trained these muscles yesterday. They grow while they rest, so wait a day."
        }
        NotToday::NeedsRest => "You trained hard six days in a row. Take an easy day first.",
    }
}

/// The whole plan for one weekday, posture included.
fn plan(weekday: Weekday) -> Vec<(Exercise, Scheme)> {
    let mut all = training::workout(weekday);
    all.extend(training::posture_routine(weekday));
    all
}

fn find(weekday: Weekday, exercise: &str) -> Option<Scheme> {
    plan(weekday)
        .into_iter()
        .find(|(e, _)| format!("{e:?}") == exercise)
        .map(|(_, scheme)| scheme)
}

/// Saved names are the names in the `Exercise` enum.
fn kind_of(name: &str) -> Option<DayKind> {
    use Exercise::*;
    [
        PushUp,
        BackpackRow,
        BackpackPress,
        Dand,
        BagCarry,
        ReverseFly,
        SideRaise,
        BackpackCurl,
        ReverseCrunch,
        BackpackDeadlift,
        Baithak,
        SplitSquat,
        CalfRaise,
        SunSalutation,
    ]
    .into_iter()
    .find(|e| format!("{e:?}") == name)
    .and_then(training::kind_of)
}

#[cfg(test)]
mod tests {
    use super::*;

    const MON: Day = Day(4);
    const TUE: Day = Day(5);
    const WED: Day = Day(6);

    fn store() -> Store {
        Store::prepare(Connection::open_in_memory().unwrap()).unwrap()
    }

    fn log(s: &Store, day: Day, exercise: &str, amounts: &[u16]) {
        for &a in amounts {
            s.log_set(day, exercise, a).unwrap();
        }
    }

    #[test]
    fn first_run_shows_a_full_workout_at_the_starting_level() {
        let t = store().today(MON).unwrap();
        assert_eq!((t.kind.as_str(), t.streak, t.items.len()), ("Upper", 0, 6));
        assert_eq!(t.items[0].exercise, "PushUp");
        assert!(t.items.iter().all(|i| i.level == 0 && i.done.is_empty()));
    }

    #[test]
    fn leg_days_include_posture() {
        let t = store().today(TUE).unwrap();
        assert_eq!(t.items.len(), 8);
        assert_eq!(t.items[7].exercise, "ChinTuck");
    }

    #[test]
    fn sets_are_saved_in_order_and_the_last_can_be_undone() {
        let s = store();
        log(&s, MON, "PushUp", &[8, 7]);
        assert_eq!(s.today(MON).unwrap().items[0].done, [8, 7]);
        s.undo_set(MON, "PushUp").unwrap();
        log(&s, MON, "PushUp", &[6]);
        assert_eq!(s.today(MON).unwrap().items[0].done, [8, 6]);
    }

    #[test]
    fn refuses_sets_that_make_no_sense() {
        let s = store();
        assert!(
            s.log_set(MON, "Baithak", 10).is_err(),
            "not today's exercise"
        );
        assert!(s.log_set(MON, "PushUp", 0).is_err());
        assert!(s.log_set(MON, "PushUp", 1000).is_err());
        log(&s, MON, "PushUp", &[8, 8, 8]);
        assert!(s.log_set(MON, "PushUp", 8).is_err(), "a fourth set");
    }

    #[test]
    fn a_strong_monday_makes_wednesday_harder() {
        let s = store();
        log(&s, MON, "PushUp", &[8, 8, 8]);
        assert_eq!(s.today(MON).unwrap().items[0].level, 0, "never mid-workout");
        assert_eq!(s.today(WED).unwrap().items[0].level, 1);
    }

    #[test]
    fn pain_blocks_the_level_and_can_be_cleared() {
        let s = store();
        log(&s, MON, "PushUp", &[8, 8, 8]);
        s.set_pain(MON, "PushUp", true).unwrap();
        assert!(s.today(MON).unwrap().items[0].pain);
        assert_eq!(s.today(WED).unwrap().items[0].level, 0);
        s.set_pain(MON, "PushUp", false).unwrap();
        assert!(!s.today(MON).unwrap().items[0].pain);
    }

    #[test]
    fn bad_day_shows_two_moves_keeps_the_streak_and_the_level() {
        let s = store();
        log(&s, MON, "PushUp", &[8, 8, 8]);
        s.set_minimum(WED, true).unwrap();
        let t = s.today(WED).unwrap();
        assert_eq!(t.items.len(), 2);
        assert!(t.items.iter().all(|i| i.sets == 1));
        assert_eq!(t.items[0].level, 1);
        log(&s, WED, "PushUp", &[3]);
        assert_eq!(
            s.today(WED).unwrap().streak,
            0,
            "one of two moves is not enough"
        );
        log(&s, WED, "BackpackRow", &[8]);
        assert_eq!(s.today(WED).unwrap().streak, 1);
        assert_eq!(s.today(Day(8)).unwrap().items[0].level, 1);
    }

    const SUN: Day = Day(10);

    #[test]
    fn a_missed_workout_can_move_to_sunday_and_monday_turns_easy() {
        let s = store();
        log(&s, Day(9), "BackpackDeadlift", &[8]);
        assert_eq!(s.today(SUN).unwrap().kind, "Easy");
        s.choose(SUN, 4).unwrap();
        let t = s.today(SUN).unwrap();
        assert_eq!((t.kind.as_str(), t.changed), ("Upper", Some("chosen")));
        log(&s, SUN, "PushUp", &[8, 8, 8]);

        let monday = s.today(Day(11)).unwrap();
        assert_eq!(
            (monday.kind.as_str(), monday.changed),
            ("Easy", Some("rest"))
        );
        assert_eq!(s.today(Day(12)).unwrap().kind, "Legs");
        assert_eq!(
            s.today(Day(13)).unwrap().items[0].level,
            1,
            "it counts like any workout"
        );
    }

    #[test]
    fn the_same_muscles_are_refused_two_days_running() {
        let s = store();
        log(&s, Day(9), "BackpackDeadlift", &[8]);
        assert!(s.choose(SUN, 1).is_err());
        assert!(s.choose(SUN, 7).is_err(), "no eighth day");
        assert_eq!(s.today(SUN).unwrap().kind, "Easy", "nothing changed");
    }

    #[test]
    fn a_started_workout_cannot_be_swapped() {
        let s = store();
        log(&s, MON, "PushUp", &[5]);
        assert!(s.choose(MON, 1).is_err());
    }

    #[test]
    fn the_week_shows_every_day_and_what_was_trained() {
        let s = store();
        log(&s, MON, "PushUp", &[5]);
        let week = s.week(TUE).unwrap();
        let kinds: Vec<_> = week.iter().map(|d| d.kind.as_str()).collect();
        assert_eq!(
            kinds,
            ["Upper", "Legs", "Upper", "Legs", "Upper", "Legs", "Easy"]
        );
        assert!(week[0].trained && !week[1].trained);
        assert!(week[2].blocked.unwrap().contains("yesterday"));
        assert_eq!(week[1].blocked, Some("This is today's workout."));
        assert_eq!(week[3].blocked, None);
    }

    #[test]
    fn the_fourth_week_has_fewer_sets() {
        let s = store();
        log(&s, MON, "PushUp", &[5]);
        assert!(!s.today(Day(18)).unwrap().light);
        let t = s.today(Day(25)).unwrap();
        assert!(t.light);
        assert_eq!((t.items[0].sets, t.items[1].sets), (2, 3));
    }

    #[test]
    fn stopping_because_of_pain_still_keeps_the_streak() {
        let s = store();
        s.set_pain(MON, "PushUp", true).unwrap();
        assert_eq!(s.today(MON).unwrap().streak, 0, "nothing done yet");
        log(&s, MON, "BackpackRow", &[8, 8, 8]);
        assert_eq!(s.today(MON).unwrap().streak, 1);
    }

    #[test]
    fn speaking_or_a_social_win_also_keeps_the_streak() {
        let s = store();
        s.set_spoke(MON, true).unwrap();
        s.log_social(TUE, true, 5).unwrap();
        assert_eq!(s.today(TUE).unwrap().streak, 2);
        s.log_social(TUE, false, 5).unwrap();
        assert_eq!(s.today(TUE).unwrap().social_done, Some(false));
        s.set_spoke(MON, false).unwrap();
        assert_eq!(s.today(TUE).unwrap().streak, 0);
        assert!(s.log_social(TUE, true, 11).is_err());
    }

    #[test]
    fn social_level_climbs_across_days() {
        let s = store();
        for d in 4..7 {
            s.log_social(Day(d), true, 3).unwrap();
        }
        assert_eq!(s.today(Day(7)).unwrap().social_level, 2);
    }

    #[test]
    fn upgrading_keeps_old_workouts_and_a_copy() {
        let dir = std::env::temp_dir().join(format!("godzilla-upgrade-{}", std::process::id()));
        std::fs::create_dir_all(&dir).unwrap();
        let path = dir.join("godzilla.sqlite");
        let old = Connection::open(&path).unwrap();
        old.execute_batch(&format!("{} PRAGMA user_version = 1;", UPGRADES[0]))
            .unwrap();
        old.execute("INSERT INTO sets VALUES (4, 'PushUp', 0, 5)", [])
            .unwrap();
        drop(old);

        let s = Store::open(&path).unwrap();
        assert_eq!(s.today(MON).unwrap().items[0].done, [5]);
        assert!(s.learning(MON).unwrap().chapters.is_empty());
        drop(s);
        let copy = Connection::open(dir.join("godzilla.before-v3.sqlite")).unwrap();
        assert_eq!(version(&copy).unwrap(), 1);
        let kept: i32 = copy
            .query_row("SELECT amount FROM sets", [], |r| r.get(0))
            .unwrap();
        assert_eq!(kept, 5);
        drop(copy);
        std::fs::remove_dir_all(&dir).unwrap();
    }

    #[test]
    fn data_survives_closing_the_app_and_newer_data_is_refused() {
        let path =
            std::env::temp_dir().join(format!("godzilla-test-{}.sqlite", std::process::id()));
        let _ = std::fs::remove_file(&path);
        log(&Store::open(&path).unwrap(), MON, "PushUp", &[7]);
        assert_eq!(
            Store::open(&path).unwrap().today(MON).unwrap().items[0].done,
            [7]
        );
        Connection::open(&path)
            .unwrap()
            .pragma_update(None, "user_version", 99)
            .unwrap();
        assert!(matches!(Store::open(&path), Err(Error::Refused(_))));
        std::fs::remove_file(&path).unwrap();
    }
}

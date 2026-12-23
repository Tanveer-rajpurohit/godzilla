//! One file holds everything. Restoring checks the file first and keeps the old data.

use crate::store::{version, Error, Result, Store, LATEST};
use rusqlite::Connection;
use std::{fs, path::Path, time::SystemTime};

const DAMAGED: Error =
    Error::Refused("That file is damaged or is not a Godzilla backup. Your data was not changed.");
const NEWER: Error = Error::Refused(
    "That backup is from a newer version of the app. Update first. Your data was not changed.",
);

impl Store {
    pub fn backup(&self, to: &Path) -> Result<()> {
        self.0.execute("VACUUM INTO ?1", [to.to_string_lossy()])?;
        Ok(())
    }

    /// Replaces the data at `path` with a backup. On any problem the current data stays.
    pub fn restore(&mut self, path: &Path, backup: &[u8]) -> Result<()> {
        let incoming = path.with_extension("incoming.sqlite");
        fs::write(&incoming, backup)?;
        let result = check(&incoming).and_then(|()| self.swap(path, &incoming));
        // Gone already when the swap worked.
        let _ = fs::remove_file(&incoming);
        result
    }

    fn swap(&mut self, path: &Path, incoming: &Path) -> Result<()> {
        let millis = SystemTime::now()
            .duration_since(SystemTime::UNIX_EPOCH)
            .map_or(0, |d| d.as_millis());
        self.backup(&path.with_extension(format!("before-restore-{millis}.sqlite")))?;
        // Close the current file so it can be replaced in one step.
        self.0 = Connection::open_in_memory()?;
        let moved = fs::rename(incoming, path);
        *self = Store::open(path)?;
        Ok(moved?)
    }
}

fn check(file: &Path) -> Result<()> {
    let db = Connection::open(file)?;
    let version = version(&db).map_err(|_| DAMAGED)?;
    if version > LATEST {
        return Err(NEWER);
    }
    let healthy: bool = db
        .query_row(
            "SELECT quick_check = 'ok' FROM pragma_quick_check",
            [],
            |r| r.get(0),
        )
        .map_err(|_| DAMAGED)?;
    // A backup only ever has plain tables.
    let ours: bool = db
        .query_row(
            "SELECT COUNT(*) FILTER (WHERE name = 'sets') = 1
                AND COUNT(*) FILTER (WHERE type IN ('trigger', 'view')) = 0 FROM sqlite_master",
            [],
            |r| r.get(0),
        )
        .map_err(|_| DAMAGED)?;
    if version < 1 || !healthy || !ours {
        return Err(DAMAGED);
    }
    // Opening reads every screen once, so missing tables are caught here.
    let store = Store::prepare(db).map_err(|_| DAMAGED)?;
    let day = godzilla_core::day::Day(0);
    store.today(day).map_err(|_| DAMAGED)?;
    store.week(day).map_err(|_| DAMAGED)?;
    store.learning(day).map_err(|_| DAMAGED)?;
    store.body(day).map_err(|_| DAMAGED)?;
    store.me(day).map_err(|_| DAMAGED)?;
    store.media("photo").map_err(|_| DAMAGED)?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use godzilla_core::day::Day;
    use std::path::PathBuf;

    const MON: Day = Day(4);

    struct Folder(PathBuf);
    impl Folder {
        fn new(name: &str) -> Self {
            let dir = std::env::temp_dir().join(format!("godzilla-{name}-{}", std::process::id()));
            let _ = fs::remove_dir_all(&dir);
            fs::create_dir_all(&dir).unwrap();
            Self(dir)
        }
        fn data(&self) -> PathBuf {
            self.0.join("godzilla.sqlite")
        }
    }
    impl Drop for Folder {
        fn drop(&mut self) {
            let _ = fs::remove_dir_all(&self.0);
        }
    }

    fn reps(s: &Store) -> Vec<u16> {
        s.today(MON).unwrap().items[0].done.clone()
    }

    #[test]
    fn everything_moves_to_another_device() {
        let (old, new) = (Folder::new("old"), Folder::new("new"));
        let s = Store::open(&old.data()).unwrap();
        s.log_set(MON, "PushUp", 7).unwrap();
        s.log_weight(MON, 60.5).unwrap();
        s.save_media(MON, "photo", "image/jpeg", &[9, 9]).unwrap();
        let file = old.0.join("backup.godzilla");
        s.backup(&file).unwrap();

        let mut other = Store::open(&new.data()).unwrap();
        other.log_set(MON, "PushUp", 3).unwrap();
        other
            .restore(&new.data(), &fs::read(&file).unwrap())
            .unwrap();
        assert_eq!(reps(&other), [7]);
        assert_eq!(other.body(MON).unwrap().weights[0].kg, 60.5);
        assert_eq!(other.media("photo").unwrap().len(), 1);
        drop(other);

        assert_eq!(
            reps(&Store::open(&new.data()).unwrap()),
            [7],
            "still there after reopening"
        );
        let kept = fs::read_dir(&new.0)
            .unwrap()
            .map(|f| f.unwrap().path())
            .find(|p| p.to_string_lossy().contains("before-restore"))
            .expect("the replaced data is kept");
        assert_eq!(reps(&Store::open(&kept).unwrap()), [3]);
    }

    #[test]
    fn a_bad_file_changes_nothing() {
        let f = Folder::new("bad");
        let mut s = Store::open(&f.data()).unwrap();
        s.log_set(MON, "PushUp", 7).unwrap();
        let good = f.0.join("good.godzilla");
        s.backup(&good).unwrap();

        let newer = f.0.join("newer.godzilla");
        fs::copy(&good, &newer).unwrap();
        Connection::open(&newer)
            .unwrap()
            .pragma_update(None, "user_version", 99)
            .unwrap();

        let no_table = f.0.join("missing.godzilla");
        fs::copy(&good, &no_table).unwrap();
        Connection::open(&no_table)
            .unwrap()
            .execute_batch("DROP TABLE media")
            .unwrap();

        let bytes = fs::read(&good).unwrap();
        let half = bytes[..bytes.len() / 2].to_vec();
        for bad in [
            b"hello".to_vec(),
            Vec::new(),
            half,
            fs::read(&newer).unwrap(),
            fs::read(&no_table).unwrap(),
        ] {
            assert!(matches!(s.restore(&f.data(), &bad), Err(Error::Refused(_))));
            assert_eq!(reps(&s), [7]);
        }
        s.log_set(MON, "PushUp", 6).unwrap();
        assert_eq!(reps(&s), [7, 6], "saving still works");
    }
}

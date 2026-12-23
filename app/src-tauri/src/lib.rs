mod store;

use godzilla_core::day::Day;
use std::sync::{Mutex, PoisonError};
use store::{Error, Store, Today};
use tauri::{Manager, State};

type Db<'a> = State<'a, Mutex<Store>>;

/// Runs one change and hands back the fresh Today screen.
fn change(
    db: &Db,
    day: i32,
    f: impl FnOnce(&Store, Day) -> Result<(), Error>,
) -> Result<Today, Error> {
    let store = db.lock().unwrap_or_else(PoisonError::into_inner);
    f(&store, Day(day))?;
    store.today(Day(day))
}

#[tauri::command]
fn today(db: Db, day: i32) -> Result<Today, Error> {
    change(&db, day, |_, _| Ok(()))
}

#[tauri::command]
fn log_set(db: Db, day: i32, exercise: String, amount: u16) -> Result<Today, Error> {
    change(&db, day, |s, d| s.log_set(d, &exercise, amount))
}

#[tauri::command]
fn undo_set(db: Db, day: i32, exercise: String) -> Result<Today, Error> {
    change(&db, day, |s, d| s.undo_set(d, &exercise))
}

#[tauri::command]
fn set_pain(db: Db, day: i32, exercise: String, on: bool) -> Result<Today, Error> {
    change(&db, day, |s, d| s.set_pain(d, &exercise, on))
}

#[tauri::command]
fn set_minimum(db: Db, day: i32, on: bool) -> Result<Today, Error> {
    change(&db, day, |s, d| s.set_minimum(d, on))
}

#[tauri::command]
fn set_spoke(db: Db, day: i32, on: bool) -> Result<Today, Error> {
    change(&db, day, |s, d| s.set_spoke(d, on))
}

#[tauri::command]
fn log_social(db: Db, day: i32, done: bool, fear: u8) -> Result<Today, Error> {
    change(&db, day, |s, d| s.log_social(d, done, fear))
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            let dir = app.path().app_data_dir()?;
            std::fs::create_dir_all(&dir)?;
            let store = Store::open(&dir.join("godzilla.sqlite")).map_err(|e| format!("{e:?}"))?;
            app.manage(Mutex::new(store));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            today,
            log_set,
            undo_set,
            set_pain,
            set_minimum,
            set_spoke,
            log_social
        ])
        .run(tauri::generate_context!())
        .expect("the app could not start");
}

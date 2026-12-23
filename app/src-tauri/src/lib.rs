mod backup;
mod body;
mod demo;
mod learning;
mod me;
mod store;

use body::Body;
use godzilla_core::day::Day;
use learning::{Learning, Reply};
use me::{Me, Media, Profile};
use std::{
    path::PathBuf,
    sync::{
        atomic::{AtomicBool, Ordering},
        Mutex, MutexGuard, PoisonError,
    },
    time::SystemTime,
};
use store::{Error, Result, Store, Today, WeekDay};
use tauri::{ipc, AppHandle, Manager, State, WebviewWindowBuilder};
use tauri_plugin_opener::OpenerExt;

type Db<'a> = State<'a, Mutex<Store>>;

struct DataFile(PathBuf);
struct Demo {
    on: bool,
    /// Filled on the first screen, because only the screens know the local date.
    empty: AtomicBool,
}

fn open<'a>(db: &'a Db) -> MutexGuard<'a, Store> {
    db.lock().unwrap_or_else(PoisonError::into_inner)
}

// Each change runs, then hands back the fresh screen it belongs to.

fn change(db: &Db, day: i32, f: impl FnOnce(&Store, Day) -> Result<()>) -> Result<Today> {
    let store = open(db);
    f(&store, Day(day))?;
    store.today(Day(day))
}

fn learn(db: &Db, day: i32, f: impl FnOnce(&Store, Day) -> Result<()>) -> Result<Learning> {
    let store = open(db);
    f(&store, Day(day))?;
    store.learning(Day(day))
}

fn eat(db: &Db, day: i32, f: impl FnOnce(&Store, Day) -> Result<()>) -> Result<Body> {
    let store = open(db);
    f(&store, Day(day))?;
    store.body(Day(day))
}

fn mine(db: &Db, day: i32, f: impl FnOnce(&Store, Day) -> Result<()>) -> Result<Me> {
    let store = open(db);
    f(&store, Day(day))?;
    store.me(Day(day))
}

#[tauri::command]
fn today(db: Db, demo: State<Demo>, day: i32) -> Result<Today> {
    change(&db, day, |s, d| {
        if demo.empty.swap(false, Ordering::Relaxed) {
            demo::fill(s, d)?;
        }
        Ok(())
    })
}

#[tauri::command]
fn week(db: Db, day: i32) -> Result<Vec<WeekDay>> {
    open(&db).week(Day(day))
}

#[tauri::command]
fn choose_day(db: Db, day: i32, weekday: usize) -> Result<Today> {
    change(&db, day, |s, d| s.choose(d, weekday))
}

#[tauri::command]
fn log_set(db: Db, day: i32, exercise: String, amount: u16) -> Result<Today> {
    change(&db, day, |s, d| s.log_set(d, &exercise, amount))
}

#[tauri::command]
fn undo_set(db: Db, day: i32, exercise: String) -> Result<Today> {
    change(&db, day, |s, d| s.undo_set(d, &exercise))
}

#[tauri::command]
fn set_pain(db: Db, day: i32, exercise: String, on: bool) -> Result<Today> {
    change(&db, day, |s, d| s.set_pain(d, &exercise, on))
}

#[tauri::command]
fn set_minimum(db: Db, day: i32, on: bool) -> Result<Today> {
    change(&db, day, |s, d| s.set_minimum(d, on))
}

#[tauri::command]
fn set_spoke(db: Db, day: i32, on: bool) -> Result<Today> {
    change(&db, day, |s, d| s.set_spoke(d, on))
}

#[tauri::command]
fn log_social(db: Db, day: i32, done: bool, fear: u8) -> Result<Today> {
    change(&db, day, |s, d| s.log_social(d, done, fear))
}

#[tauri::command]
fn learning(db: Db, day: i32) -> Result<Learning> {
    learn(&db, day, |_, _| Ok(()))
}

#[tauri::command]
fn save_result(
    db: Db,
    day: i32,
    course: String,
    chapter: String,
    reply: Reply,
) -> Result<Learning> {
    learn(&db, day, |s, d| s.save_result(d, &course, &chapter, &reply))
}

#[tauri::command]
fn set_task(db: Db, day: i32, course: String, chapter: String, on: bool) -> Result<Learning> {
    learn(&db, day, |s, _| s.set_task(&course, &chapter, on))
}

#[tauri::command]
fn review(db: Db, day: i32, id: i64, knew: bool) -> Result<Learning> {
    learn(&db, day, |s, d| s.review(d, id, knew))
}

#[tauri::command]
fn body(db: Db, day: i32) -> Result<Body> {
    eat(&db, day, |_, _| Ok(()))
}

#[tauri::command]
fn log_weight(db: Db, day: i32, kg: f32) -> Result<Body> {
    eat(&db, day, |s, d| s.log_weight(d, kg))
}

#[tauri::command]
fn log_food(db: Db, day: i32, name: String, grams: u16) -> Result<Body> {
    eat(&db, day, |s, d| s.log_food(d, &name, grams))
}

#[tauri::command]
fn delete_food(db: Db, day: i32, id: i64) -> Result<Body> {
    eat(&db, day, |s, _| s.delete_food(id))
}

#[tauri::command]
fn me(db: Db, day: i32) -> Result<Me> {
    mine(&db, day, |_, _| Ok(()))
}

#[tauri::command]
fn save_profile(db: Db, day: i32, profile: Profile) -> Result<Me> {
    mine(&db, day, |s, _| s.save_profile(&profile))
}

#[tauri::command]
fn set_quest(db: Db, day: i32, number: usize, on: bool) -> Result<Me> {
    mine(&db, day, |s, d| s.set_quest(d, number, on))
}

#[tauri::command]
fn media(db: Db, kind: String) -> Result<Vec<Media>> {
    open(&db).media(&kind)
}

/// The file is the request body; its details are in the headers.
#[tauri::command]
fn save_media(db: Db, request: ipc::Request) -> Result<()> {
    const BAD: Error = Error::Refused("That file cannot be saved.");
    let ipc::InvokeBody::Raw(data) = request.body() else {
        return Err(BAD);
    };
    let header = |name: &str| {
        request
            .headers()
            .get(name)
            .and_then(|v| v.to_str().ok())
            .ok_or(BAD)
    };
    let day = header("day")?.parse().map_err(|_| BAD)?;
    open(&db).save_media(Day(day), header("kind")?, header("mime")?, data)
}

#[tauri::command]
fn read_media(db: Db, id: i64) -> Result<ipc::Response> {
    Ok(ipc::Response::new(open(&db).read_media(id)?))
}

#[tauri::command]
fn delete_media(db: Db, id: i64) -> Result<()> {
    open(&db).delete_media(id)
}

/// Saves a backup in Downloads and returns where it is.
#[tauri::command]
fn backup(app: AppHandle, db: Db, file: State<DataFile>) -> Result<String> {
    let dir = match std::env::var_os("GODZILLA_DATA_DIR") {
        Some(_) => file.0.with_file_name(""),
        None => app
            .path()
            .download_dir()
            .map_err(|_| Error::Refused("Could not find your Downloads folder."))?,
    };
    let seconds = SystemTime::now()
        .duration_since(SystemTime::UNIX_EPOCH)
        .map_or(0, |d| d.as_secs());
    let to = dir.join(format!("godzilla-backup-{seconds}.godzilla"));
    open(&db).backup(&to)?;
    Ok(to.to_string_lossy().into_owned())
}

#[tauri::command]
fn restore(db: Db, file: State<DataFile>, request: ipc::Request) -> Result<()> {
    let ipc::InvokeBody::Raw(data) = request.body() else {
        return Err(Error::Refused("Choose a backup file first."));
    };
    open(&db).restore(&file.0, data)
}

/// Opens a page in the browser. Only the sites this app links to.
#[tauri::command]
fn open_link(app: AppHandle, url: String) -> Result<()> {
    const SITES: [&str; 3] = [
        "https://www.youtube.com/",
        "https://claude.ai/",
        "https://letters.thedankoe.com/",
    ];
    if !SITES.iter().any(|site| url.starts_with(site)) {
        return Err(Error::Refused("That link is not allowed."));
    }
    app.opener()
        .open_url(url, None::<&str>)
        .map_err(|_| Error::Refused("Could not open your browser."))
}

#[tauri::command]
fn is_demo(demo: State<Demo>) -> bool {
    demo.on
}

fn setup(app: &mut tauri::App) -> std::result::Result<(), Box<dyn std::error::Error>> {
    let demo = std::env::args().any(|a| a == "--demo");
    // Tests and the demo use their own folder, away from real data.
    let own_folder = match std::env::var_os("GODZILLA_DATA_DIR") {
        Some(dir) => Some(PathBuf::from(dir)),
        None if demo => {
            Some(std::env::temp_dir().join(format!("godzilla-demo-{}", std::process::id())))
        }
        None => None,
    };
    let dir = match &own_folder {
        Some(dir) => dir.clone(),
        None => app.path().app_data_dir()?,
    };
    std::fs::create_dir_all(&dir)?;
    let file = dir.join("godzilla.sqlite");
    let new = !file.exists();
    let store = Store::open(&file).map_err(|e| format!("{e:?}"))?;
    app.manage(Mutex::new(store));
    app.manage(DataFile(file));
    app.manage(Demo {
        on: demo,
        empty: AtomicBool::new(demo && new),
    });

    let config = app.config().app.windows[0].clone();
    let mut window = WebviewWindowBuilder::from_config(app.handle(), &config)?;
    if let Some(dir) = own_folder {
        window = window.data_directory(dir.join("webview"));
    }
    window.build()?;
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .setup(setup)
        .invoke_handler(tauri::generate_handler![
            today,
            week,
            choose_day,
            log_set,
            undo_set,
            set_pain,
            set_minimum,
            set_spoke,
            log_social,
            learning,
            save_result,
            set_task,
            review,
            body,
            log_weight,
            log_food,
            delete_food,
            me,
            save_profile,
            set_quest,
            media,
            save_media,
            read_media,
            delete_media,
            backup,
            restore,
            open_link,
            is_demo
        ])
        .run(tauri::generate_context!())
        .expect("the app could not start");
}

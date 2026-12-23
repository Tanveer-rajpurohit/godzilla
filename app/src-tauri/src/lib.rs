mod backup;
mod base64;
mod body;
mod demo;
mod me;
mod store;

use body::Body;
use godzilla_core::day::Day;
use me::{Me, Media, Profile};
use std::{
    path::{Path, PathBuf},
    sync::{
        atomic::{AtomicBool, Ordering},
        Mutex, MutexGuard, PoisonError,
    },
    time::SystemTime,
};
use store::{Error, Result, Store, Today, WeekDay};
use tauri::{ipc, AppHandle, Manager, State, WebviewWindowBuilder};
use tauri_plugin_opener::OpenerExt;

const RELEASES: &str = "https://github.com/Tanveer-rajpurohit/godzilla/releases";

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

#[tauri::command]
fn save_media(db: Db, day: i32, kind: String, mime: String, data: String) -> Result<()> {
    let data = base64::decode(&data).ok_or(Error::Refused("That file cannot be saved."))?;
    open(&db).save_media(Day(day), &kind, &mime, &data)
}

#[tauri::command]
fn read_media(db: Db, id: i64) -> Result<ipc::Response> {
    Ok(ipc::Response::new(open(&db).read_media(id)?))
}

#[tauri::command]
fn delete_media(db: Db, id: i64) -> Result<()> {
    open(&db).delete_media(id)
}

/// Where backups go. On Android the app's own folder is hidden and is deleted with the app,
/// so use the Downloads folder that everyone can see.
fn downloads(app: &AppHandle, file: &DataFile) -> Option<PathBuf> {
    if std::env::var_os("GODZILLA_DATA_DIR").is_some() {
        Some(file.0.with_file_name(""))
    } else if cfg!(target_os = "android") {
        Some(PathBuf::from("/storage/emulated/0/Download"))
    } else {
        app.path().download_dir().ok()
    }
}

/// `std::fs::copy` also copies permissions, which shared folders on phones may refuse.
fn copy(from: &Path, to: &Path) -> Result<()> {
    let mut to = std::fs::File::create(to)?;
    std::io::copy(&mut std::fs::File::open(from)?, &mut to)?;
    Ok(())
}

/// Saves a backup in Downloads and returns where it is.
#[tauri::command]
fn backup(app: AppHandle, db: Db, file: State<DataFile>) -> Result<String> {
    let dir =
        downloads(&app, &file).ok_or(Error::Refused("Could not find your Downloads folder."))?;
    let seconds = SystemTime::now()
        .duration_since(SystemTime::UNIX_EPOCH)
        .map_or(0, |d| d.as_secs());
    let to = dir.join(format!("godzilla-backup-{seconds}.godzilla"));
    // Written next to the data first: shared folders on phones are not made for databases.
    let draft = file.0.with_extension("backup.sqlite");
    let _ = std::fs::remove_file(&draft);
    let copied = open(&db).backup(&draft).and_then(|()| copy(&draft, &to));
    let _ = std::fs::remove_file(&draft);
    copied?;
    Ok(to.to_string_lossy().into_owned())
}

#[tauri::command]
fn restore(db: Db, file: State<DataFile>, data: String) -> Result<()> {
    let data = base64::decode(&data).ok_or(Error::Refused("Choose a backup file first."))?;
    open(&db).restore(&file.0, &data)
}

/// Opens a page in the browser. Only the sites this app links to.
#[tauri::command]
fn open_link(app: AppHandle, url: String) -> Result<()> {
    const SITES: [&str; 2] = [RELEASES, "https://www.youtube.com/"];
    if !SITES.iter().any(|site| url.starts_with(site)) {
        return Err(Error::Refused("That link is not allowed."));
    }
    app.opener()
        .open_url(url, None::<&str>)
        .map_err(|_| Error::Refused("Could not open your browser."))
}

/// Installs the newest version. A computer replaces the app and starts it again; a phone
/// downloads the file and asks before installing.
#[tauri::command]
async fn install_update(app: AppHandle) -> Result<()> {
    #[cfg(mobile)]
    return open_link(app, format!("{RELEASES}/latest/download/Godzilla.apk"));
    #[cfg(desktop)]
    {
        use tauri_plugin_updater::UpdaterExt;
        let failed = |e: tauri_plugin_updater::Error| {
            eprintln!("update error: {e}");
            Error::Refused("Could not update. Check your internet and try again.")
        };
        let update = app.updater().map_err(failed)?.check().await;
        let Some(update) = update.map_err(failed)? else {
            return Err(Error::Refused("You already have the newest version."));
        };
        update
            .download_and_install(|_, _| {}, || {})
            .await
            .map_err(failed)?;
        app.restart()
    }
}

#[tauri::command]
fn is_demo(demo: State<Demo>) -> bool {
    demo.on
}

fn setup(app: &mut tauri::App) -> std::result::Result<(), Box<dyn std::error::Error>> {
    #[cfg(desktop)]
    app.handle()
        .plugin(tauri_plugin_updater::Builder::new().build())?;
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
            install_update,
            is_demo
        ])
        .run(tauri::generate_context!())
        .expect("the app could not start");
}

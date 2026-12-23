fn main() {
    // The library form is only used on Android. On Windows, MinGW would try to export
    // every symbol from it and go over the 65,535 limit, so export none.
    let target = std::env::var("TARGET").unwrap_or_default();
    if target.ends_with("windows-gnu") {
        println!("cargo:rustc-link-arg-cdylib=-Wl,--exclude-all-symbols");
    }
    tauri_build::build()
}

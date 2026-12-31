//! One-time upgrade path for installs made under the previous app identifier.
//!
//! The bundle identifier decides where Windows keeps settings, the database and
//! the WebView2 profile. Without this move, an update would look like a fresh
//! install and every playlist would appear to be gone.
//!
//! Must run before Tauri (and therefore WebView2 / SQLite) opens any file.

use std::fs;
use std::path::Path;

const OLD_ID: &str = "com.ynotv.app";
const NEW_ID: &str = "com.elitestockstv.app";
const OLD_DB: &str = "ynotv.db";
const NEW_DB: &str = "elitestocks.db";

pub fn run() {
    // Roaming holds settings + database; Local holds the WebView2 profile.
    // On macOS/Linux both may resolve to the same folder, which is harmless.
    for base in [dirs::data_dir(), dirs::data_local_dir()].into_iter().flatten() {
        let new_dir = base.join(NEW_ID);
        move_missing(&base.join(OLD_ID), &new_dir);
        rename_database(&new_dir);
    }
}

/// Move everything from `from` into `to` without ever overwriting newer data.
/// Renames are same-volume, so this is instant even for a multi-GB database.
/// Anything locked is left in place and retried on the next launch.
fn move_missing(from: &Path, to: &Path) {
    if !from.is_dir() {
        return;
    }
    if !to.exists() && fs::rename(from, to).is_ok() {
        return;
    }
    let Ok(entries) = fs::read_dir(from) else { return };
    if fs::create_dir_all(to).is_err() {
        return;
    }
    for entry in entries.flatten() {
        let target = to.join(entry.file_name());
        if !target.exists() {
            if let Err(e) = fs::rename(entry.path(), &target) {
                eprintln!("[migration] could not move {:?}: {e}", entry.path());
            }
        }
    }
}

/// Rename the database together with its WAL/SHM side files, then re-key the
/// rows in the generic key/value table.
fn rename_database(dir: &Path) {
    let old = dir.join(OLD_DB);
    let new = dir.join(NEW_DB);
    if !old.is_file() || new.exists() {
        return;
    }
    // Side files first: the main file is the "done" marker, so an interrupted
    // run is simply repeated.
    for suffix in ["-wal", "-shm"] {
        let side = dir.join(format!("{OLD_DB}{suffix}"));
        if side.exists() {
            if let Err(e) = fs::rename(&side, dir.join(format!("{NEW_DB}{suffix}"))) {
                eprintln!("[migration] could not rename {side:?}: {e}");
                return;
            }
        }
    }
    if let Err(e) = fs::rename(&old, &new) {
        eprintln!("[migration] could not rename database: {e}");
        return;
    }
    if let Ok(conn) = rusqlite::Connection::open(&new) {
        // Fails harmlessly if the table does not exist yet.
        let _ = conn.execute(
            "UPDATE OR IGNORE app_kv SET key = 'elitestocks' || substr(key, 6) WHERE key LIKE 'ynotv%'",
            [],
        );
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn moves_data_without_overwriting_and_renames_db() {
        let root = tempfile::tempdir().unwrap();
        let old = root.path().join(OLD_ID);
        let new = root.path().join(NEW_ID);
        fs::create_dir_all(&old).unwrap();
        fs::create_dir_all(&new).unwrap();
        fs::write(old.join(".settings.dat"), "old").unwrap();
        fs::write(old.join("keep.txt"), "old").unwrap();
        fs::write(new.join("keep.txt"), "new").unwrap();
        fs::write(old.join(OLD_DB), "").unwrap();

        move_missing(&old, &new);
        rename_database(&new);

        assert_eq!(fs::read_to_string(new.join(".settings.dat")).unwrap(), "old");
        assert_eq!(fs::read_to_string(new.join("keep.txt")).unwrap(), "new");
        assert!(new.join(NEW_DB).is_file());
    }
}

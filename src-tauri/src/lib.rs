#![allow(linker_messages)]

use std::{fs, path::PathBuf};
use tauri::{AppHandle, Manager};

#[tauri::command]
fn app_version() -> &'static str {
    "0.1.0"
}

fn database_path(app: &AppHandle) -> Result<PathBuf, String> {
    let dir = app.path().app_data_dir().map_err(|e| format!("无法定位应用数据目录：{e}"))?;
    fs::create_dir_all(&dir).map_err(|e| format!("无法创建应用数据目录：{e}"))?;
    Ok(dir.join("banzhuren.db"))
}

fn is_sqlite_file(bytes: &[u8]) -> bool {
    bytes.len() >= 100 && &bytes[..16] == b"SQLite format 3\0"
}

#[tauri::command]
fn backup_database(app: AppHandle, destination: String) -> Result<u64, String> {
    let source = database_path(&app)?;
    if !source.exists() {
        return Err("本地数据库文件不存在，请先打开一次工作台并生成数据。".into());
    }
    let target = PathBuf::from(destination);
    if target.as_os_str().is_empty() {
        return Err("未指定备份文件路径。".into());
    }
    if let Some(parent) = target.parent() {
        fs::create_dir_all(parent).map_err(|e| format!("无法创建备份目录：{e}"))?;
    }
    let bytes = fs::read(&source).map_err(|e| format!("读取 SQLite 数据库失败：{e}"))?;
    if !is_sqlite_file(&bytes) {
        return Err("当前数据库文件不是有效的 SQLite 数据库。".into());
    }
    let temp = target.with_extension("db.tmp");
    fs::write(&temp, &bytes).map_err(|e| format!("写入备份文件失败：{e}"))?;
    fs::rename(&temp, &target).map_err(|e| {
        let _ = fs::remove_file(&temp);
        format!("完成备份替换失败：{e}")
    })?;
    Ok(bytes.len() as u64)
}

#[tauri::command]
fn restore_database(app: AppHandle, source_path: String) -> Result<u64, String> {
    let source = PathBuf::from(source_path);
    if !source.exists() {
        return Err("备份文件不存在。".into());
    }
    let bytes = fs::read(&source).map_err(|e| format!("读取备份文件失败：{e}"))?;
    if !is_sqlite_file(&bytes) {
        return Err("文件头校验失败：请选择有效的 SQLite 数据库备份文件。".into());
    }
    let target = database_path(&app)?;
    let temp = target.with_extension("restore.tmp");
    fs::write(&temp, &bytes).map_err(|e| format!("写入恢复临时文件失败：{e}"))?;
    if let Err(e) = fs::rename(&temp, &target) {
        let _ = fs::remove_file(&temp);
        return Err(format!("替换本地数据库失败，原数据库未被修改：{e}"));
    }
    Ok(bytes.len() as u64)
}

#[tauri::command]
fn database_location(app: AppHandle) -> Result<String, String> {
    Ok(database_path(&app)?.to_string_lossy().into_owned())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_sql::Builder::default().build())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            app_version,
            backup_database,
            restore_database,
            database_location
        ])
        .setup(|app| {
            let window = app.get_webview_window("main").expect("main window missing");
            window.set_title("班主任智能工作台").ok();
            window.center().ok();
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

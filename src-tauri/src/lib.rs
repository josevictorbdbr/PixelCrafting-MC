mod commands;
mod core;

use commands::export_commands::{export_project_as_resource_pack, list_minecraft_versions};
use commands::palette_commands::{
    add_palette_color, create_palette, delete_palette, list_palettes, remove_palette_color,
};
use commands::project_commands::{
    create_project, delete_project, list_projects, open_project, read_project_icon,
    remove_project_icon, set_project_icon, update_project,
};
use commands::settings_commands::{load_settings, save_settings};
use commands::template_commands::{
    delete_custom_template, get_template_pixels, has_hidden_templates, hide_builtin_template,
    import_custom_template, list_templates, restore_builtin_templates,
};
use commands::texture_commands::{
    create_texture, delete_texture, export_texture, file_size_bytes, import_texture, list_texture_options,
    list_textures, load_texture_layers, rename_texture, resize_texture, save_texture_layers, save_texture_layers_as,
};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    .plugin(tauri_plugin_dialog::init())
    .setup(|app| {
      if cfg!(debug_assertions) {
        app.handle().plugin(
          tauri_plugin_log::Builder::default()
            .level(log::LevelFilter::Info)
            .build(),
        )?;
      }
      Ok(())
    })
    .invoke_handler(tauri::generate_handler![
      list_projects,
      create_project,
      delete_project,
      open_project,
      update_project,
      set_project_icon,
      remove_project_icon,
      read_project_icon,
      export_project_as_resource_pack,
      list_minecraft_versions,
      list_textures,
      list_texture_options,
      create_texture,
      delete_texture,
      import_texture,
      export_texture,
      file_size_bytes,
      load_texture_layers,
      rename_texture,
      resize_texture,
      save_texture_layers,
      save_texture_layers_as,
      load_settings,
      save_settings,
      list_templates,
      get_template_pixels,
      import_custom_template,
      delete_custom_template,
      hide_builtin_template,
      has_hidden_templates,
      restore_builtin_templates,
      list_palettes,
      create_palette,
      delete_palette,
      add_palette_color,
      remove_palette_color,
    ])
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}

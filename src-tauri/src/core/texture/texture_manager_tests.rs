use std::fs;

use tempfile::TempDir;

use super::super::layer_codec::{decode_save, encode};
use super::*;

fn project() -> TempDir {
    let dir = TempDir::new().unwrap();
    for category in DEFAULT_CATEGORIES {
        fs::create_dir_all(dir.path().join("textures").join(category)).unwrap();
    }
    dir
}

fn create(project_dir: &Path, category: &str, name: &str) -> Result<TextureSummary, AppError> {
    TextureManager::create(project_dir, category, name, 16, 16)
}

fn save_png(path: &Path, width: u32, height: u32, color: [u8; 4]) {
    image::RgbaImage::from_pixel(width, height, image::Rgba(color)).save(path).unwrap();
}

fn layer(pixels: Vec<u8>, opacity: u8) -> LayerData {
    LayerData {
        meta: LayerMeta { id: uuid::Uuid::new_v4().to_string(), name: "L".into(), visible: true, opacity },
        pixels,
    }
}

#[test]
fn loose_png_never_replaces_an_existing_texture() {
    let project = project();
    let blocks = project.path().join("textures/blocks");
    create(project.path(), "blocks", "ruby").unwrap();
    save_png(&blocks.join("ruby.png"), 16, 16, [255, 0, 0, 255]);

    let list = TextureManager::list(project.path()).unwrap();

    assert_eq!(list.skipped_files, ["blocks/ruby.png"]);
    assert!(blocks.join("ruby.png").exists());
    let kept = TextureManager::load_layers(project.path(), "blocks", "ruby").unwrap();
    assert!(kept.layers[0].pixels.iter().all(|byte| *byte == 0));
}

#[test]
fn corrupted_loose_png_does_not_break_the_listing() {
    let project = project();
    let blocks = project.path().join("textures/blocks");
    fs::write(blocks.join("broken.png"), b"not a png").unwrap();
    save_png(&blocks.join("good.png"), 8, 8, [1, 2, 3, 255]);

    let list = TextureManager::list(project.path()).unwrap();

    assert_eq!(list.skipped_files, ["blocks/broken.png"]);
    assert_eq!(list.textures.len(), 1);
    assert!(!blocks.join("good.png").exists());
}

#[test]
fn saving_removes_deleted_layers_and_keeps_the_active_one() {
    let project = project();
    create(project.path(), "items", "gem").unwrap();
    let mut texture = TextureManager::load_layers(project.path(), "items", "gem").unwrap();
    texture.layers.push(layer(vec![9; 16 * 16 * 4], 100));
    texture.active_layer_id = texture.layers[1].meta.id.clone();
    TextureManager::save_layers(project.path(), "items", "gem", &texture).unwrap();
    texture.layers.remove(0);
    TextureManager::save_layers(project.path(), "items", "gem", &texture).unwrap();

    let files = fs::read_dir(project.path().join("textures/items/gem/layers")).unwrap().count();
    let loaded = TextureManager::load_layers(project.path(), "items", "gem").unwrap();
    assert_eq!(files, 1);
    assert_eq!(loaded.active_layer_id, texture.active_layer_id);
}

#[test]
fn opens_a_texture_left_by_an_interrupted_resize() {
    let project = project();
    create(project.path(), "items", "gem").unwrap();
    let texture = TextureManager::load_layers(project.path(), "items", "gem").unwrap();
    let png = project.path().join(format!("textures/items/gem/layers/{}.png", texture.layers[0].meta.id));
    save_png(&png, 32, 8, [7, 7, 7, 255]);

    let loaded = TextureManager::load_layers(project.path(), "items", "gem").unwrap();
    assert_eq!(loaded.layers[0].pixels.len(), 16 * 16 * 4);
}

#[test]
fn resize_keeps_pixels_in_place() {
    let project = project();
    let source = project.path().join("src.png");
    save_png(&source, 16, 16, [5, 6, 7, 255]);
    TextureManager::import(project.path(), "items", &source, "gem").unwrap();
    TextureManager::resize(project.path(), "items", "gem", 32, 16).unwrap();

    let pixels = TextureManager::load_layers(project.path(), "items", "gem").unwrap().layers.remove(0).pixels;
    assert_eq!(&pixels[15 * 4..16 * 4], [5, 6, 7, 255]);
    assert_eq!(&pixels[16 * 4..17 * 4], [0, 0, 0, 0]);
}

#[test]
fn import_rejects_images_over_the_limit() {
    let project = project();
    let source = project.path().join("big.png");
    save_png(&source, 1025, 1, [0; 4]);
    let result = TextureManager::import(project.path(), "items", &source, "big");
    assert!(matches!(result, Err(AppError::InvalidResolution { .. })));
}

#[test]
fn renames_moves_and_refuses_conflicts() {
    let project = project();
    let root = project.path();
    create(root, "items", "gem").unwrap();
    create(root, "blocks", "gem").unwrap();

    assert!(TextureManager::rename(root, "items", "gem", "blocks", "gem").is_err());
    assert!(TextureManager::rename(root, "items", "gem", "items", "Gem").is_err());
    TextureManager::rename(root, "items", "gem", "blocks", "gem_2").unwrap();

    let names: Vec<String> = TextureManager::list(root).unwrap().textures.into_iter().map(|t| t.name).collect();
    assert_eq!(names, ["gem", "gem_2"]);
}

#[test]
fn old_names_still_open_and_can_be_fixed() {
    let project = project();
    save_png(&project.path().join("textures/items/Ruby Gem.png"), 16, 16, [1, 1, 1, 255]);
    TextureManager::list(project.path()).unwrap();
    TextureManager::load_layers(project.path(), "items", "Ruby Gem").unwrap();
    TextureManager::rename(project.path(), "items", "Ruby Gem", "items", "ruby_gem").unwrap();
}

#[test]
fn names_cannot_leave_the_category_folder() {
    let project = project();
    create(project.path(), "items", "gem").unwrap();
    assert!(TextureManager::load_layers(project.path(), "blocks", "../items/gem").is_err());
}

#[test]
fn names_with_subfolders_live_side_by_side() {
    let project = project();
    let root = project.path();
    create(root, "entities", "bat").unwrap();
    create(root, "entities", "bat/bat").unwrap();
    assert!(create(root, "entities", "bat/bat").is_err());
    TextureManager::rename(root, "entities", "bat/bat", "entities", "wolf/wolf").unwrap();

    let names: Vec<String> = TextureManager::list(root).unwrap().textures.into_iter().map(|t| t.name).collect();
    assert_eq!(names, ["bat", "wolf/wolf"]);
}

#[test]
fn new_textures_have_the_chosen_size() {
    let project = project();
    let root = project.path();
    TextureManager::create(root, "armor", "ruby_layer_1", 128, 64).unwrap();
    let texture = TextureManager::load_layers(root, "armor", "ruby_layer_1").unwrap();
    assert_eq!((texture.width, texture.height), (128, 64));
    assert!(TextureManager::create(root, "gui", "empty", 0, 16).is_err());
    assert!(TextureManager::create(root, "gui", "huge", 1025, 16).is_err());
}

#[test]
fn options_have_the_game_size() {
    let project = project();
    let root = project.path();
    create(root, "blocks", "stone").unwrap();
    let option = |category, name| {
        let options = TextureManager::list_options(root, category, McVersion::latest()).unwrap();
        options.into_iter().find(|option| option.name == name).unwrap()
    };
    let size = |category, name| (option(category, name).width, option(category, name).height);
    assert!(option("blocks", "stone").exists);
    assert_eq!(size("gui", "container/furnace"), (256, 256));
    assert_eq!(size("armor", "diamond_layer_1"), (64, 32));
    assert_eq!(size("entities", "zombie/zombie"), (64, 64));
}

#[test]
fn composite_is_rebuilt_when_missing() {
    let project = project();
    create(project.path(), "items", "gem").unwrap();
    fs::remove_file(project.path().join("textures/items/gem/composite.png")).unwrap();
    assert!(!TextureManager::composite_png(project.path(), "items", "gem").unwrap().is_empty());
}

#[test]
fn single_translucent_layer_keeps_its_exact_color() {
    for alpha in 1..=255u8 {
        for color in 0..=255u8 {
            let pixel = [color, 255 - color, 128, alpha];
            assert_eq!(composite_pixels(1, 1, &[layer(pixel.to_vec(), 100)]), pixel);
        }
    }
}

#[test]
fn codec_round_trips_and_rejects_bad_sizes() {
    let texture = TextureManager::single_layer(2, 1, vec![1, 2, 3, 4, 5, 6, 7, 8]);
    let bytes = encode(&texture).unwrap();
    let header_len = u32::from_le_bytes(bytes[..4].try_into().unwrap()) as usize;
    let mut header: serde_json::Value = serde_json::from_slice(&bytes[4..4 + header_len]).unwrap();
    assert_eq!(header["activeLayerId"], texture.active_layer_id);

    header["target"] = serde_json::json!({ "projectId": "p", "category": "items", "name": "gem" });
    let header = serde_json::to_vec(&header).unwrap();
    let mut save = (header.len() as u32).to_le_bytes().to_vec();
    save.extend(header);
    save.extend(&bytes[4 + header_len..]);

    let (target, decoded) = decode_save(&save).unwrap();
    assert_eq!(target.name, "gem");
    assert_eq!(decoded.layers[0].pixels, texture.layers[0].pixels);
    save.pop();
    assert!(decode_save(&save).is_err());
    assert!(decode_save(&[1, 2]).is_err());
}

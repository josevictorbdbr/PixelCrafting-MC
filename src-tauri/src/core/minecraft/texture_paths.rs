use super::catalog::{equivalent_in, is_known, paths_in, size_in, McVersion};

/// Desde a 1.21.2 as armaduras ficam aqui, separadas em subpastas.
const EQUIPMENT_FOLDER: &str = "entity/equipment/";
const LEGACY_ARMOR_FOLDER: &str = "models/armor/";
const EQUIPMENT_FORMAT: u32 = 42;

/// Categorias que correspondem a uma pasta so do jogo.
const CATEGORY_FOLDERS: [(&str, &str); 5] = [
    ("blocks", "block/"),
    ("items", "item/"),
    ("gui", "gui/"),
    ("entities", "entity/"),
    ("particles", "particle/"),
];

/// Pastas do jogo sem categoria propria. Em Misc o nome leva a pasta junto
/// (ex: `painting/kebab`).
const MISC_FOLDERS: [&str; 8] =
    ["colormap/", "environment/", "map/", "misc/", "mob_effect/", "painting/", "palettes/", "trims/"];

/// Por que uma textura nao tem lugar no pacote.
#[derive(Debug, Clone, Copy, PartialEq)]
pub enum PathError {
    Misc,
    ArmorName,
    NotInVersion,
}

/// Caminho dentro de assets/minecraft/textures, sem a extensao, para a versao
/// escolhida. Texturas do jogo que mudaram de lugar vao para o caminho certo;
/// nomes que o jogo nao conhece (de mods) seguem como estao.
pub fn texture_path(category: &str, name: &str, version: &McVersion) -> Result<String, PathError> {
    let candidates = candidate_paths(category, name, version)?;
    let preferred = &candidates[0];
    if size_in(preferred, version).is_some() {
        return Ok(preferred.clone());
    }
    if let Some(path) = candidates.iter().find_map(|path| equivalent_in(path, version)) {
        return Ok(path.to_string());
    }
    if candidates.iter().any(|path| is_known(path)) {
        return Err(PathError::NotInVersion);
    }
    Ok(preferred.clone())
}

/// Nomes das texturas do jogo em uma categoria, com o tamanho de cada uma.
pub fn list_textures(category: &str, version: &McVersion) -> Vec<(String, (u32, u32))> {
    let mut textures: Vec<_> = paths_in(version)
        .filter_map(|(path, size)| Some((name_in_category(path, category)?, size)))
        .collect();
    textures.sort();
    textures
}

/// Caminhos possiveis de um nome, o mais adequado para a versao primeiro.
fn candidate_paths(category: &str, name: &str, version: &McVersion) -> Result<Vec<String>, PathError> {
    if let Some((_, folder)) = CATEGORY_FOLDERS.iter().find(|(id, _)| *id == category) {
        return Ok(vec![format!("{folder}{name}")]);
    }
    if category != "armor" {
        let is_game_folder = MISC_FOLDERS.iter().any(|folder| name.starts_with(folder));
        return if is_game_folder { Ok(vec![name.to_string()]) } else { Err(PathError::Misc) };
    }
    if let Some(equipment) = layer_to_equipment(name) {
        let mut paths = vec![format!("{EQUIPMENT_FOLDER}{equipment}"), format!("{LEGACY_ARMOR_FOLDER}{name}")];
        if version.format < EQUIPMENT_FORMAT {
            paths.reverse();
        }
        return Ok(paths);
    }
    if name.contains('/') {
        return Ok(vec![format!("{EQUIPMENT_FOLDER}{name}")]);
    }
    Err(PathError::ArmorName)
}

/// Nome que o app usa para um caminho do jogo, se ele for da categoria.
fn name_in_category(path: &str, category: &str) -> Option<String> {
    if let Some(name) = path.strip_prefix(LEGACY_ARMOR_FOLDER) {
        return (category == "armor").then(|| name.to_string());
    }
    if let Some(equipment) = path.strip_prefix(EQUIPMENT_FOLDER) {
        return (category == "armor").then(|| equipment_to_layer(equipment));
    }
    if let Some((_, folder)) = CATEGORY_FOLDERS.iter().find(|(id, _)| *id == category) {
        return path.strip_prefix(folder).map(str::to_string);
    }
    let is_misc = category == "misc" && MISC_FOLDERS.iter().any(|folder| path.starts_with(folder));
    is_misc.then(|| path.to_string())
}

/// `diamond_layer_1` -> `humanoid/diamond`; `leather_layer_2_overlay` ->
/// `humanoid_leggings/leather_overlay`.
fn layer_to_equipment(name: &str) -> Option<String> {
    let (base, overlay) = match name.strip_suffix("_overlay") {
        Some(base) => (base, "_overlay"),
        None => (name, ""),
    };
    let (material, folder) = match (base.strip_suffix("_layer_1"), base.strip_suffix("_layer_2")) {
        (Some(material), _) => (material, "humanoid"),
        (_, Some(material)) => (material, "humanoid_leggings"),
        _ => return None,
    };
    (!material.is_empty()).then(|| format!("{folder}/{material}{overlay}"))
}

/// Inverso de `layer_to_equipment`. Os outros equipamentos (cavalo, lobo,
/// selas) mantem a subpasta no nome.
fn equipment_to_layer(equipment: &str) -> String {
    let (material, layer) = match equipment.split_once('/') {
        Some(("humanoid", material)) => (material, "_layer_1"),
        Some(("humanoid_leggings", material)) => (material, "_layer_2"),
        _ => return equipment.to_string(),
    };
    match material.strip_suffix("_overlay") {
        Some(base) => format!("{base}{layer}_overlay"),
        None => format!("{material}{layer}"),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const CATEGORIES: [&str; 7] = ["blocks", "items", "armor", "gui", "entities", "particles", "misc"];

    fn path(category: &str, name: &str, version: &str) -> Result<String, PathError> {
        texture_path(category, name, McVersion::from_id(version).unwrap())
    }

    #[test]
    fn every_listed_name_points_back_to_a_game_texture() {
        for version in McVersion::all() {
            let mut paths = std::collections::HashSet::new();
            for category in CATEGORIES {
                for (name, size) in list_textures(category, version) {
                    let path = texture_path(category, &name, version).unwrap();
                    assert_eq!(size_in(&path, version), Some(size), "{} {path}", version.id);
                    assert!(paths.insert(path), "{} {category}/{name}", version.id);
                }
            }
            assert_eq!(paths.len(), paths_in(version).count(), "{}", version.id);
        }
    }

    #[test]
    fn moved_textures_follow_the_version_both_ways() {
        for (category, name, version, expected) in [
            ("armor", "diamond_layer_1", "1.21", "models/armor/diamond_layer_1"),
            ("armor", "diamond_layer_1", "1.21.2", "entity/equipment/humanoid/diamond"),
            ("armor", "leather_layer_2_overlay", "26.4", "entity/equipment/humanoid_leggings/leather_overlay"),
            ("armor", "turtle_layer_1", "26.4", "entity/equipment/humanoid/turtle_scute"),
            ("armor", "turtle_scute_layer_1", "1.20", "models/armor/turtle_layer_1"),
            ("armor", "ruby_layer_2", "1.20", "models/armor/ruby_layer_2"),
            ("armor", "horse_body/diamond", "1.20", "entity/horse/armor/horse_armor_diamond"),
            ("entities", "horse/armor/horse_armor_diamond", "26.4", "entity/equipment/horse_body/diamond"),
            ("entities", "bat", "26.4", "entity/bat/bat"),
            ("entities", "bat/bat", "1.21", "entity/bat"),
            ("entities", "chicken", "26.4", "entity/chicken/chicken_temperate"),
            ("entities", "chicken/chicken_temperate", "1.17", "entity/chicken"),
            ("entities", "my_mob", "26.4", "entity/my_mob"),
            ("blocks", "grass", "26.4", "block/short_grass"),
            ("misc", "painting/kebab", "26.4", "painting/kebab"),
        ] {
            assert_eq!(path(category, name, version).as_deref(), Ok(expected), "{category}/{name} {version}");
        }
    }

    #[test]
    fn textures_without_a_place_are_explained() {
        assert_eq!(path("gui", "icons", "26.4"), Err(PathError::NotInVersion));
        assert_eq!(path("armor", "ruby_helmet", "26.4"), Err(PathError::ArmorName));
        assert_eq!(path("misc", "notes", "26.4"), Err(PathError::Misc));
    }

    #[test]
    fn sizes_follow_the_version() {
        let size = |name, id| {
            let version = McVersion::from_id(id).unwrap();
            size_in(&texture_path("entities", name, version).ok()?, version)
        };
        assert_eq!(size("bat", "1.20"), Some((64, 64)));
        assert_eq!(size("bat", "26.4"), Some((32, 32)));
        assert_eq!(size("my_mob", "26.4"), None);
    }
}

use super::error::{AppError, EntityKind};

/// Caracteres proibidos em nomes de arquivo/pasta no Windows.
const INVALID_CHARS: [char; 9] = ['<', '>', ':', '"', '/', '\\', '|', '?', '*'];

/// Nomes reservados pelo Windows (case-insensitive, sem extensao).
const RESERVED_NAMES: [&str; 22] = [
    "CON", "PRN", "AUX", "NUL", "COM1", "COM2", "COM3", "COM4", "COM5", "COM6", "COM7", "COM8",
    "COM9", "LPT1", "LPT2", "LPT3", "LPT4", "LPT5", "LPT6", "LPT7", "LPT8", "LPT9",
];

/// Validacao de nome compartilhada por projetos e texturas (mesmas regras
/// de arquivo/pasta do Windows nos dois casos - so o `entity` muda, para o
/// frontend escolher a frase certa no idioma ativo).
/// `existing_names` deve conter nomes ja em minusculas.
pub fn validate_name(
    name: &str,
    existing_names: &[String],
    entity: EntityKind,
) -> Result<(), AppError> {
    if name.is_empty() {
        return Err(AppError::NameEmpty { entity });
    }

    if name != name.trim() {
        return Err(AppError::NameHasSpaces { entity });
    }

    if name.chars().any(|c| INVALID_CHARS.contains(&c) || c.is_control()) {
        return Err(AppError::NameInvalidChars {
            entity,
            chars: INVALID_CHARS.iter().collect::<String>(),
        });
    }

    // O Windows descarta o ponto final, entao "a." e "a" seriam a mesma pasta.
    if name.ends_with('.') {
        return Err(AppError::NameEndsWithDot { entity });
    }

    // "con.txt" tambem e reservado: vale o trecho antes do primeiro ponto.
    let bare_name = name.split('.').next().unwrap_or(name);
    if RESERVED_NAMES
        .iter()
        .any(|reserved| reserved.eq_ignore_ascii_case(bare_name))
    {
        return Err(AppError::NameReserved { name: name.to_string() });
    }

    let lower = name.to_lowercase();
    if existing_names.iter().any(|existing| *existing == lower) {
        return Err(AppError::AlreadyExists { entity, name: name.to_string() });
    }

    Ok(())
}

/// Caracteres aceitos pelo Minecraft em nomes de arquivo de um resource pack.
pub fn is_minecraft_name(name: &str) -> bool {
    !name.is_empty()
        && name
            .chars()
            .all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || matches!(c, '_' | '-' | '.'))
}

/// Como `is_minecraft_name`, mas aceita subpastas (`bat/bat`).
pub fn is_minecraft_path(name: &str) -> bool {
    name.split('/').all(is_minecraft_name)
}

/// Regras de `validate_name` mais as do Minecraft, em cada parte de um nome
/// com subpastas. So vale para nomes novos: texturas antigas continuam
/// abrindo com o nome que ja tem.
pub fn validate_texture_name(name: &str, existing_names: &[String]) -> Result<(), AppError> {
    for part in name.split('/') {
        validate_name(part, &[], EntityKind::Texture)?;
        if !is_minecraft_name(part) {
            return Err(AppError::NameNotMinecraft);
        }
    }
    if existing_names.iter().any(|existing| existing == name) {
        return Err(AppError::AlreadyExists { entity: EntityKind::Texture, name: name.to_string() });
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn rejects_names_windows_or_minecraft_would_change() {
        for name in ["", " a", "a.", "Ruby", "ruby block", "maçã", "con", "con.old", "a//b", "/a", "a/", "../a", ".."] {
            assert!(validate_texture_name(name, &[]).is_err(), "{name}");
        }
        assert!(validate_texture_name("ruby_block-2.old", &[]).is_ok());
        assert!(validate_texture_name("bat/bat", &["bat".into()]).is_ok());
        assert!(validate_texture_name("ruby", &["ruby".into()]).is_err());
    }

    #[test]
    fn project_names_keep_spaces_and_accents() {
        assert!(validate_name("Meu Projeto É", &[], EntityKind::Project).is_ok());
    }
}

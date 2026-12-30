use std::io::Cursor;
use std::path::{Path, PathBuf};

use crate::core::validation;

use super::super::error::{AppError, EntityKind};
use super::super::fs_utils::{move_to_trash, write_bytes_atomic, write_json_atomic};
use super::filesystem;
use super::project_model::{ProjectDetails, ProjectManifest, ProjectSummary, MAX_PROJECTS};
use super::uuid_gen;

/// Ponto unico de acesso ao gerenciamento de projetos em disco.
/// Nenhum outro modulo deve manipular arquivos de projeto diretamente.
///
/// Recebe sempre a pasta raiz (`root`) ja resolvida pelo chamador - isso
/// mantem o ProjectManager livre de qualquer dependencia do Tauri, entao
/// ele pode ser testado com um diretorio temporario comum.
pub struct ProjectManager;

impl ProjectManager {
    /// Lista todos os projetos existentes, mais recentemente modificados primeiro.
    /// Pastas sem um project.json valido sao ignoradas (nao derrubam a lista toda).
    pub fn list(root: &Path) -> Result<Vec<ProjectSummary>, AppError> {
        let mut summaries: Vec<ProjectSummary> = filesystem::list_project_dirs(root)?
            .iter()
            .filter_map(|dir| match filesystem::read_manifest(dir) {
                Ok(manifest) => Some(ProjectSummary::from(&manifest)),
                Err(err) => {
                    log::warn!("Ignorando pasta de projeto invalida ({dir:?}): {err}");
                    None
                }
            })
            .collect();

        summaries.sort_by(|a, b| b.updated_at.cmp(&a.updated_at));
        Ok(summaries)
    }

    /// Cria um projeto novo: valida o nome, gera a estrutura de pastas e o
    /// project.json inicial (com um UUID permanente). O icone e lido antes de
    /// tudo, para uma imagem invalida nao deixar um projeto pela metade.
    pub fn create(
        root: &Path,
        name: &str,
        details: ProjectDetails,
        icon_source: Option<&Path>,
    ) -> Result<ProjectSummary, AppError> {
        details.validate()?;
        let existing_names = Self::existing_names(root)?;
        if existing_names.len() >= MAX_PROJECTS {
            return Err(AppError::ProjectLimitReached { max: MAX_PROJECTS });
        }
        validation::validate_name(name, &existing_names, EntityKind::Project)?;

        let project_dir = filesystem::project_dir(root, name);
        if project_dir.exists() {
            return Err(AppError::AlreadyExists {
                entity: EntityKind::Project,
                name: name.to_string(),
            });
        }

        let icon = icon_source.map(read_as_png).transpose()?;
        filesystem::create_project_structure(&project_dir)?;
        if let Some(bytes) = icon {
            write_bytes_atomic(&filesystem::icon_path(&project_dir), &bytes)?;
        }

        let manifest = ProjectManifest::new(name.to_string(), details);
        write_json_atomic(&filesystem::manifest_path(&project_dir), &manifest)?;

        Ok(ProjectSummary::from(&manifest))
    }

    /// Envia um projeto (pasta inteira) para a Lixeira.
    pub fn delete(root: &Path, id: &str) -> Result<(), AppError> {
        if !uuid_gen::is_valid(id) {
            return Err(AppError::InvalidUuid);
        }

        let (project_dir, _manifest) = Self::find_by_id(root, id)?;
        move_to_trash(&project_dir)
    }

    /// Abre um projeto: localiza pelo UUID, garante que a estrutura de pastas
    /// esteja completa (autocura pastas faltando) e devolve o manifest.
    pub fn open(root: &Path, id: &str) -> Result<ProjectManifest, AppError> {
        if !uuid_gen::is_valid(id) {
            return Err(AppError::InvalidUuid);
        }

        let (project_dir, manifest) = Self::find_by_id(root, id)?;
        filesystem::ensure_project_structure(&project_dir)?;
        Ok(manifest)
    }

    /// Atualiza os dados de um projeto existente e devolve o manifest
    /// atualizado (usado pela tela de edicao do projeto).
    pub fn update(root: &Path, id: &str, details: ProjectDetails) -> Result<ProjectManifest, AppError> {
        details.validate()?;
        let (project_dir, mut manifest) = Self::find_by_id(root, id)?;
        manifest.description = details.description;
        manifest.mc_version = details.mc_version;
        manifest.resolution = details.resolution;
        manifest.updated_at = chrono::Utc::now().to_rfc3339();
        write_json_atomic(&filesystem::manifest_path(&project_dir), &manifest)?;
        Ok(manifest)
    }

    /// Atualiza a data de modificacao depois de uma mudanca nas texturas.
    /// Falhar aqui nao invalida a mudanca que ja foi gravada.
    pub fn touch(project_dir: &Path) {
        let result = filesystem::read_manifest(project_dir).and_then(|mut manifest| {
            manifest.updated_at = chrono::Utc::now().to_rfc3339();
            write_json_atomic(&filesystem::manifest_path(project_dir), &manifest)
        });
        if let Err(err) = result {
            log::warn!("Falha ao atualizar a data do projeto ({project_dir:?}): {err}");
        }
    }

    /// Define (ou substitui) o icone do projeto. A imagem de origem e
    /// decodificada e regravada como PNG - garante o formato certo
    /// independente da extensao do arquivo escolhido pelo usuario.
    pub fn set_icon(root: &Path, id: &str, source_path: &Path) -> Result<(), AppError> {
        let project_dir = Self::dir_by_id(root, id)?;
        write_bytes_atomic(&filesystem::icon_path(&project_dir), &read_as_png(source_path)?)
    }

    /// Remove o icone do projeto, se existir.
    pub fn remove_icon(root: &Path, id: &str) -> Result<(), AppError> {
        let project_dir = Self::dir_by_id(root, id)?;
        filesystem::delete_icon(&project_dir)
    }

    /// Le os bytes do icone do projeto. `None` se o projeto nao tiver icone.
    pub fn read_icon(root: &Path, id: &str) -> Result<Option<Vec<u8>>, AppError> {
        let project_dir = Self::dir_by_id(root, id)?;
        filesystem::read_icon(&project_dir)
    }

    /// Resolve a pasta de um projeto a partir do seu UUID. Usado tambem pelo
    /// modulo de texturas, que precisa do mesmo lookup (sem duplicar a busca).
    pub fn dir_by_id(root: &Path, id: &str) -> Result<PathBuf, AppError> {
        if !uuid_gen::is_valid(id) {
            return Err(AppError::InvalidUuid);
        }
        Self::find_by_id(root, id).map(|(dir, _manifest)| dir)
    }

    /// Nomes (em minusculas) de todos os projetos existentes, para checagem
    /// de duplicados. Projetos corrompidos sao ignorados silenciosamente.
    fn existing_names(root: &Path) -> Result<Vec<String>, AppError> {
        let names: Vec<String> = filesystem::list_project_dirs(root)?
            .iter()
            .filter_map(|dir| filesystem::read_manifest(dir).ok())
            .map(|manifest| manifest.name.to_lowercase())
            .collect();
        Ok(names)
    }

    /// Percorre as pastas de projeto procurando aquela cujo manifest tem o
    /// UUID informado. E a unica forma de "indexar por id" sem banco de dados.
    fn find_by_id(root: &Path, id: &str) -> Result<(PathBuf, ProjectManifest), AppError> {
        for dir in filesystem::list_project_dirs(root)? {
            if let Ok(manifest) = filesystem::read_manifest(&dir) {
                if manifest.id == id {
                    return Ok((dir, manifest));
                }
            }
        }
        Err(AppError::ProjectNotFound)
    }
}

/// Decodifica uma imagem do disco e devolve os bytes dela em PNG.
fn read_as_png(source_path: &Path) -> Result<Vec<u8>, AppError> {
    let mut buffer = Cursor::new(Vec::new());
    image::open(source_path)?.write_to(&mut buffer, image::ImageFormat::Png)?;
    Ok(buffer.into_inner())
}

#[cfg(test)]
mod tests {
    use std::fs;

    use super::*;

    fn details(mc_version: &str) -> ProjectDetails {
        ProjectDetails { description: String::new(), mc_version: mc_version.into(), resolution: 16 }
    }

    #[test]
    fn refuses_projects_over_the_limit() {
        let root = tempfile::TempDir::new().unwrap();
        for n in 0..MAX_PROJECTS {
            ProjectManager::create(root.path(), &format!("Pack {n}"), details("26.4"), None).unwrap();
        }
        let result = ProjectManager::create(root.path(), "One more", details("26.4"), None);
        assert!(matches!(result, Err(AppError::ProjectLimitReached { .. })));
        assert!(!root.path().join("One more").exists());
    }

    #[test]
    fn invalid_choices_leave_nothing_behind() {
        let root = tempfile::TempDir::new().unwrap();
        let bad_icon = root.path().join("icon.png");
        fs::write(&bad_icon, b"not a png").unwrap();
        assert!(ProjectManager::create(root.path(), "A", details("26.4"), Some(&bad_icon)).is_err());
        assert!(ProjectManager::create(root.path(), "A", details("0.1"), None).is_err());
        assert!(!root.path().join("A").exists());
    }

    #[test]
    fn projects_from_before_the_version_field_still_open() {
        let root = tempfile::TempDir::new().unwrap();
        let project = ProjectManager::create(root.path(), "Old", details("1.20"), None).unwrap();
        let path = root.path().join("Old/project.json");
        let mut json: serde_json::Value = serde_json::from_str(&fs::read_to_string(&path).unwrap()).unwrap();
        json.as_object_mut().unwrap().retain(|key, _| key != "mcVersion" && key != "resolution");
        fs::write(&path, json.to_string()).unwrap();

        let manifest = ProjectManager::open(root.path(), &project.id).unwrap();
        assert_eq!((manifest.mc_version.as_str(), manifest.resolution), ("26.4", 16));
        let updated = ProjectManager::update(root.path(), &project.id, details("1.21")).unwrap();
        assert_eq!(updated.mc_version, "1.21");
    }
}

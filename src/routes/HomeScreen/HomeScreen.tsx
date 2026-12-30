import { useEffect, useState } from "react";
import { Loader2, Plus, Settings } from "lucide-react";
import homeBg from "../../assets/homescreen-bg.webp";
import { Button } from "../../components/common/Button";
import { ConfirmDialog } from "../../components/common/ConfirmDialog";
import { IconButton } from "../../components/common/IconButton";
import { Notice } from "../../components/common/Notice";
import { EditProjectDialog } from "../../components/project/EditProjectDialog";
import { NewProjectDialog } from "../../components/project/NewProjectDialog";
import { ProjectListItem } from "../../components/project/ProjectListItem";
import { translateError } from "../../i18n/errors";
import { useTranslation } from "../../i18n/useTranslation";
import { createProject, deleteProject, listProjects, openProject } from "../../services/projectService";
import { useProjectStore } from "../../store/useProjectStore";
import { useSettingsStore } from "../../store/useSettingsStore";
import { useUIStore } from "../../store/useUIStore";
import { MAX_PROJECTS, type ProjectDetails, type ProjectManifest, type ProjectSummary } from "../../types/project";

export function HomeScreen() {
  const t = useTranslation();
  const goTo = useUIStore((s) => s.goTo);
  const setActiveProject = useProjectStore((s) => s.setActiveProject);
  const openSettings = useSettingsStore((s) => s.openSettings);

  const [projects, setProjects] = useState<ProjectSummary[] | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editing, setEditing] = useState<ProjectManifest | null>(null);
  const [deleting, setDeleting] = useState<ProjectSummary | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [iconRefreshKey, setIconRefreshKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    listProjects()
      .then((result) => !cancelled && setProjects(result))
      .catch((err) => {
        if (cancelled) return;
        setProjects([]);
        setError(err);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  /** A lista so tem o resumo; abrir e editar precisam do project.json completo. */
  const withManifest = async (id: string, onLoaded: (manifest: ProjectManifest) => void) => {
    setError(null);
    try {
      onLoaded(await openProject(id));
    } catch (err) {
      setError(err);
    }
  };

  const handleOpen = (id: string) =>
    withManifest(id, (manifest) => {
      setActiveProject(manifest);
      goTo("main");
    });

  const handleNewProject = () => {
    const isFull = (projects?.length ?? 0) >= MAX_PROJECTS;
    setError(isFull ? { code: "project_limit_reached", params: { max: String(MAX_PROJECTS) } } : null);
    setIsCreateOpen(!isFull);
  };

  const handleCreate = async (name: string, details: ProjectDetails, iconPath: string | null) => {
    const created = await createProject(name, details, iconPath);
    setProjects((prev) => [created, ...(prev ?? [])]);
    setIsCreateOpen(false);
  };

  const handleUpdated = (updated: ProjectManifest) => {
    setProjects((prev) =>
      (prev ?? []).map((p) => (p.id === updated.id ? { ...p, mcVersion: updated.mcVersion, updatedAt: updated.updatedAt } : p)),
    );
    setIconRefreshKey((key) => key + 1);
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setIsDeleting(true);
    setError(null);
    try {
      await deleteProject(deleting.id);
      setProjects((prev) => (prev ?? []).filter((p) => p.id !== deleting.id));
    } catch (err) {
      setError(err);
    } finally {
      setIsDeleting(false);
      setDeleting(null);
    }
  };

  return (
    <div
      className="relative h-full flex flex-col bg-canvas"
      style={{
        backgroundImage: `linear-gradient(rgba(30,30,30,0.8), rgba(30,30,30,0.8)), url(${homeBg})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      {error !== null && <Notice message={translateError(t, error)} onDismiss={() => setError(null)} />}
      <div className="flex justify-end px-panel pt-2 shrink-0">
        <IconButton icon={<Settings size={18} />} label={t.settings.buttonLabel} onClick={openSettings} />
      </div>

      <main className="flex-1 min-h-0 w-full max-w-3xl mx-auto px-panel pb-6 flex flex-col">
        <div className="flex-1 flex flex-col items-center justify-center text-center shrink-0 pb-28">
          <div className="flex gap-1.5 mb-5" aria-hidden>
            <span className="size-4 bg-accent" />
            <span className="size-4 bg-[#4ADE80]" />
            <span className="size-4 bg-[#EF4444]" />
          </div>
          <h1 className="font-display text-ink text-4xl leading-relaxed">
            Pixel Crafting <span className="text-[#4ADE80]">MC</span>
          </h1>
          <p className="text-section-title font-normal text-muted mt-2">{t.home.subtitle}</p>
        </div>

        <div className="flex justify-end mb-2 shrink-0">
          <Button variant="primary" onClick={handleNewProject}>
            <Plus size={16} />
            {t.home.newProjectButton}
          </Button>
        </div>

        <div className="h-73 min-h-0 flex flex-col border border-line bg-panel/50 backdrop-blur-sm">
          {!projects ? (
            <div className="flex-1 flex items-center justify-center gap-2 text-muted text-body">
              <Loader2 size={16} className="animate-spin" />
              {t.home.loadingProjects}
            </div>
          ) : projects.length === 0 ? (
            <p className="flex-1 flex items-center justify-center px-4 text-center text-muted text-body">
              {t.project.emptyList(t.home.newProjectButton)}
            </p>
          ) : (
            <ul className="overflow-y-auto divide-y divide-line">
              {projects.map((project) => (
                <ProjectListItem
                  key={project.id}
                  project={project}
                  iconRefreshKey={iconRefreshKey}
                  onOpen={() => handleOpen(project.id)}
                  onEdit={() => withManifest(project.id, setEditing)}
                  onDelete={() => setDeleting(project)}
                />
              ))}
            </ul>
          )}
        </div>
      </main>

      {isCreateOpen && <NewProjectDialog onSubmit={handleCreate} onClose={() => setIsCreateOpen(false)} />}
      {editing && (
        <EditProjectDialog project={editing} onClose={() => setEditing(null)} onUpdated={handleUpdated} />
      )}
      {deleting && (
        <ConfirmDialog
          title={t.home.deleteProjectButton}
          message={t.home.deleteProjectConfirm(deleting.name)}
          confirmLabel={t.common.delete}
          onConfirm={handleDelete}
          onCancel={() => setDeleting(null)}
          isBusy={isDeleting}
        />
      )}
    </div>
  );
}

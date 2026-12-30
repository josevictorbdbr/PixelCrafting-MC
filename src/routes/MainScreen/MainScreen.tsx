import { useEffect, useRef, useState } from "react";
import { save } from "@tauri-apps/plugin-dialog";
import { ArrowLeft, Loader2, Pencil, Search, Settings, Upload } from "lucide-react";
import { Button } from "../../components/common/Button";
import { ConfirmDialog } from "../../components/common/ConfirmDialog";
import { IconButton } from "../../components/common/IconButton";
import { Notice } from "../../components/common/Notice";
import { TextInput } from "../../components/common/TextInput";
import { EditProjectDialog } from "../../components/project/EditProjectDialog";
import { ExportProjectDialog } from "../../components/project/ExportProjectDialog";
import { CategorySection } from "../../components/texture/CategorySection";
import { CategorySidebar } from "../../components/texture/CategorySidebar";
import { ImportTextureDialog } from "../../components/texture/ImportTextureDialog";
import { TextureActionBar } from "../../components/texture/TextureActionBar";
import { TextureFormDialog } from "../../components/texture/TextureFormDialog";
import { useCurrentCategory } from "../../hooks/useCurrentCategory";
import { translateError } from "../../i18n/errors";
import { useTranslation } from "../../i18n/useTranslation";
import {
  createTexture,
  deleteTexture,
  exportTexture,
  importTexture,
  listTextures,
  renameTexture,
} from "../../services/textureService";
import { useEditorStore } from "../../store/useEditorStore";
import { useProjectStore } from "../../store/useProjectStore";
import { useSettingsStore } from "../../store/useSettingsStore";
import { useUIStore } from "../../store/useUIStore";
import type { ProjectManifest } from "../../types/project";
import { CATEGORIES, textureKey, type CategoryId, type TextureSummary } from "../../types/texture";
import { fileName, toTextureName } from "../../utils/textureName";

type OpenDialog = "create" | "import" | "rename" | "delete" | "editProject" | "exportProject" | null;

export function MainScreen() {
  const goTo = useUIStore((s) => s.goTo);
  const project = useProjectStore((s) => s.activeProject);

  useEffect(() => {
    if (!project) goTo("home");
  }, [project, goTo]);

  return project && <Library project={project} />;
}

function Library({ project }: { project: ProjectManifest }) {
  const t = useTranslation();
  const goTo = useUIStore((s) => s.goTo);
  const setActiveProject = useProjectStore((s) => s.setActiveProject);
  const clearActiveProject = useProjectStore((s) => s.clearActiveProject);
  const openTextureInEditor = useEditorStore((s) => s.openTexture);
  const openSettings = useSettingsStore((s) => s.openSettings);

  const [textures, setTextures] = useState<TextureSummary[] | null>(null);
  const [skippedFiles, setSkippedFiles] = useState<string[]>([]);
  const [error, setError] = useState<unknown>(null);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [dialog, setDialog] = useState<OpenDialog>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const sectionRefs = useRef<Partial<Record<CategoryId, HTMLElement | null>>>({});
  const { current, select, followScroll, handleScroll } = useCurrentCategory(sectionRefs);

  useEffect(() => {
    let cancelled = false;
    listTextures(project.id)
      .then((result) => {
        if (cancelled) return;
        setTextures(result.textures);
        setSkippedFiles(result.skippedFiles);
      })
      .catch((err) => {
        if (cancelled) return;
        setTextures([]);
        setError(err);
      });
    return () => {
      cancelled = true;
    };
  }, [project.id]);

  const all = textures ?? [];
  const selected = all.find((texture) => textureKey(texture) === selectedKey) ?? null;
  const query = searchQuery.trim().toLowerCase();
  const sections = CATEGORIES.map(({ id }) => ({
    id,
    textures: all.filter((texture) => texture.category === id && texture.name.toLowerCase().includes(query)),
  }));
  const visibleSections = query ? sections.filter((section) => section.textures.length > 0) : sections;
  const counts = Object.fromEntries(sections.map(({ id, textures }) => [id, textures.length])) as Record<
    CategoryId,
    number
  >;

  /** Troca `previous` (se houver) por `next` e deixa a nova selecionada. */
  const putTexture = (next: TextureSummary, previous?: TextureSummary) => {
    setTextures((prev) =>
      [...(prev ?? []).filter((texture) => texture !== previous), next].sort((a, b) => a.name.localeCompare(b.name)),
    );
    setSelectedKey(textureKey(next));
  };

  const closeDialog = () => setDialog(null);

  const handleSelectCategory = (category: CategoryId) => {
    select(category);
    sectionRefs.current[category]?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleOpen = (texture: TextureSummary) => {
    openTextureInEditor(texture);
    goTo("editor");
  };

  const handleExport = async () => {
    if (!selected) return;
    setError(null);
    try {
      const destination = await save({
        defaultPath: `${fileName(selected.name)}.png`,
        filters: [{ name: t.texture.pngFilterName, extensions: ["png"] }],
      });
      if (destination) await exportTexture(project.id, selected.category, selected.name, destination);
    } catch (err) {
      setError(err);
    }
  };

  const handleDelete = async () => {
    if (!selected) return;
    setIsDeleting(true);
    setError(null);
    try {
      await deleteTexture(project.id, selected.category, selected.name);
      setTextures((prev) => (prev ?? []).filter((texture) => texture !== selected));
    } catch (err) {
      setError(err);
    } finally {
      setIsDeleting(false);
      closeDialog();
    }
  };

  return (
    <div className="h-full flex flex-col bg-canvas">
      <header className="flex items-center justify-between gap-4 px-panel h-12 border-b border-line shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <IconButton
            icon={<ArrowLeft size={18} />}
            label={t.main.backToProjects}
            onClick={() => {
              clearActiveProject();
              goTo("home");
            }}
          />
          <h1 className="text-section-title text-ink truncate">{project.name}</h1>
          <span className="text-caption text-muted shrink-0">Minecraft {project.mcVersion}</span>
          <IconButton
            icon={<Pencil size={14} />}
            label={t.project.editProjectButton}
            onClick={() => setDialog("editProject")}
          />
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <div className="relative w-48">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
            <TextInput
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.main.searchPlaceholder}
              aria-label={t.main.searchPlaceholder}
              className="pl-9"
            />
          </div>
          <Button onClick={() => setDialog("exportProject")}>
            <Upload size={16} />
            {t.export.exportProjectButton}
          </Button>
          <IconButton icon={<Settings size={18} />} label={t.settings.buttonLabel} onClick={openSettings} />
        </div>
      </header>

      <TextureActionBar
        selected={selected}
        onCreate={() => setDialog("create")}
        onImport={() => setDialog("import")}
        onEdit={() => selected && handleOpen(selected)}
        onRename={() => setDialog("rename")}
        onExport={handleExport}
        onDelete={() => setDialog("delete")}
      />
      {error !== null && <Notice message={translateError(t, error)} onDismiss={() => setError(null)} />}
      {skippedFiles.length > 0 && (
        <Notice
          tone="warning"
          message={t.main.skippedFiles(skippedFiles.join(", "))}
          onDismiss={() => setSkippedFiles([])}
        />
      )}

      <div className="flex-1 flex min-h-0">
        <CategorySidebar current={current} counts={counts} onSelect={handleSelectCategory} />
        <div
          className="flex-1 overflow-y-auto p-panel bg-panel"
          onClick={() => setSelectedKey(null)}
          onWheel={followScroll}
          onPointerDown={followScroll}
          onScroll={(e) => handleScroll(e.currentTarget)}
        >
          {!textures ? (
            <div className="flex items-center justify-center gap-2 text-muted text-body py-12">
              <Loader2 size={16} className="animate-spin" />
              {t.main.loadingTextures}
            </div>
          ) : visibleSections.length === 0 ? (
            <p className="text-body text-muted">{t.main.noResultsFor(searchQuery)}</p>
          ) : (
            <div className="flex flex-col gap-8">
              {visibleSections.map((section) => (
                <CategorySection
                  key={section.id}
                  ref={(element) => {
                    sectionRefs.current[section.id] = element;
                  }}
                  category={section.id}
                  textures={section.textures}
                  selectedKey={selectedKey}
                  onSelect={(texture) => setSelectedKey(textureKey(texture))}
                  onOpen={handleOpen}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {dialog === "create" && (
        <TextureFormDialog
          projectId={project.id}
          title={t.texture.newTextureDialogTitle}
          confirmLabel={t.common.create}
          busyLabel={t.common.creating}
          initialCategory={current}
          packResolution={project.resolution}
          onSubmit={async (name, category, size) => {
            putTexture(await createTexture(project.id, category, name, size));
            closeDialog();
          }}
          onClose={closeDialog}
        />
      )}
      {dialog === "rename" && selected && (
        <TextureFormDialog
          projectId={project.id}
          title={t.texture.renameDialogTitle}
          confirmLabel={t.common.save}
          busyLabel={t.common.saving}
          initialName={toTextureName(selected.name)}
          initialCategory={selected.category}
          note={t.texture.nameRulesNote}
          onSubmit={async (name, category) => {
            putTexture(await renameTexture(project.id, selected, category, name), selected);
            closeDialog();
          }}
          onClose={closeDialog}
        />
      )}
      {dialog === "import" && (
        <ImportTextureDialog
          initialCategory={current}
          onImport={async (path, category, name) => putTexture(await importTexture(project.id, category, path, name))}
          onClose={closeDialog}
        />
      )}
      {dialog === "delete" && selected && (
        <ConfirmDialog
          title={t.texture.deleteDialogTitle}
          message={t.texture.deleteConfirm(selected.name)}
          confirmLabel={t.common.delete}
          onConfirm={handleDelete}
          onCancel={closeDialog}
          isBusy={isDeleting}
        />
      )}
      {dialog === "editProject" && (
        <EditProjectDialog project={project} onClose={closeDialog} onUpdated={setActiveProject} />
      )}
      {dialog === "exportProject" && <ExportProjectDialog project={project} onClose={closeDialog} />}
    </div>
  );
}

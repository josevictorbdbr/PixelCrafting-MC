import { useState } from "react";
import { save } from "@tauri-apps/plugin-dialog";
import { translateError } from "../../i18n/errors";
import { useTranslation } from "../../i18n/useTranslation";
import { exportProjectAsResourcePack } from "../../services/projectService";
import type { ExportReport } from "../../types/export";
import type { ProjectManifest } from "../../types/project";
import { Button } from "../common/Button";
import { DialogActions } from "../common/DialogActions";
import { Modal } from "../common/Modal";
import { McVersionSelect } from "./McVersionSelect";

interface ExportProjectDialogProps {
  project: ProjectManifest;
  onClose: () => void;
}

/** Exporta o projeto como resource pack (.zip) e mostra o que entrou e o que ficou de fora. */
export function ExportProjectDialog({ project, onClose }: ExportProjectDialogProps) {
  const t = useTranslation();
  const [mcVersion, setMcVersion] = useState(project.mcVersion);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [report, setReport] = useState<ExportReport | null>(null);

  const handleExport = async () => {
    const destination = await save({
      defaultPath: `${project.name}.zip`,
      filters: [{ name: t.export.zipFilterName, extensions: ["zip"] }],
    });
    if (!destination) return;

    setIsBusy(true);
    setError(null);
    try {
      setReport(await exportProjectAsResourcePack(project.id, mcVersion, destination));
    } catch (err) {
      setError(err);
    } finally {
      setIsBusy(false);
    }
  };

  if (report) return <ExportReportDialog report={report} onClose={onClose} />;

  return (
    <Modal title={t.export.dialogTitle} onClose={onClose} isBusy={isBusy} widthClassName="w-96">
      <label className="block text-caption text-muted">
        <span className="block mb-2">{t.export.versionLabel}</span>
        <McVersionSelect value={mcVersion} onChange={setMcVersion} disabled={isBusy} />
      </label>
      <p className="text-caption text-muted mt-3">{t.export.pathsNote}</p>
      <p className="text-caption text-muted mt-2">{t.export.miscExcludedNote}</p>
      <DialogActions
        confirmLabel={isBusy ? t.export.exporting : t.export.exportButton}
        onConfirm={handleExport}
        onCancel={onClose}
        isBusy={isBusy}
        error={error === null ? null : translateError(t, error)}
      />
    </Modal>
  );
}

function ExportReportDialog({ report, onClose }: { report: ExportReport; onClose: () => void }) {
  const t = useTranslation();
  return (
    <Modal title={t.export.reportTitle} onClose={onClose} widthClassName="w-96">
      <p className="text-body">{t.export.exportedCount(report.exported)}</p>
      {report.skipped.length > 0 && (
        <>
          <p className="text-body text-yellow-100 mt-3">{t.export.skippedCount(report.skipped.length)}</p>
          <ul className="flex flex-col gap-1.5 mt-2 max-h-52 overflow-y-auto text-caption">
            {report.skipped.map(({ category, name, reason }) => (
              <li key={`${category}/${name}`}>
                <span className="text-ink">
                  {t.categories[category]} / {name}
                </span>
                <span className="block text-muted">{t.export.skipReasons[reason]}</span>
              </li>
            ))}
          </ul>
        </>
      )}
      <div className="flex justify-end mt-4">
        <Button variant="primary" onClick={onClose}>
          {t.common.close}
        </Button>
      </div>
    </Modal>
  );
}

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { fetchStudentComms, getApiErrorMessage, downloadStudentCalendarFile } from "../lib/api";
import { BASEDATOS_ANNOUNCEMENT_TITLE, basedatosPublicText } from "../lib/basedatosLive";
import { CRUD_ANNOUNCEMENT_TITLE, crudPublicText, isCrudAnnouncement } from "../lib/crudLive";
import { isSqlScrumAnnouncement, sqlScrumPublicText } from "../lib/sqlScrumLive";
import { GLOSARIO_TITULO } from "../lib/glosario";
import { ARBOL_TITULO } from "../lib/arbolNavidad";
import { REPORTE_TITULO } from "../lib/reporteProyecto";
import { PROYECTO_FINAL_TITULO } from "../lib/proyectoFinal";
import { CHECKLIST_SAT_TITULO } from "../lib/checklistSat";
import { REPO_PROYECTO_TITULO } from "../lib/repoProyecto";
import { TKINTER_GIT_TITULO } from "../lib/tkinterGit";
import { MAQUINA_ANNOUNCEMENT_TITLE, maquinaPublicText } from "../lib/maquinaLive";
import { POPUP_ANNOUNCEMENT_TITLE } from "../lib/popupLive";

function scrumAnnouncementHidden(title: string) {
  return (
    title === POPUP_ANNOUNCEMENT_TITLE ||
    title === "Nueva actividad: Pop-Up" ||
    title === MAQUINA_ANNOUNCEMENT_TITLE ||
    title === BASEDATOS_ANNOUNCEMENT_TITLE ||
    title === TKINTER_GIT_TITULO ||
    title === REPO_PROYECTO_TITULO ||
    title === GLOSARIO_TITULO ||
    title === REPORTE_TITULO ||
    title === PROYECTO_FINAL_TITULO ||
    title === CHECKLIST_SAT_TITULO ||
    title === ARBOL_TITULO ||
    isCrudAnnouncement(title) ||
    isSqlScrumAnnouncement(title)
  );
}

export default function StudentCommunication() {
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState("");
  const { data, isLoading, error } = useQuery({
    queryKey: ["student-comms"],
    queryFn: fetchStudentComms,
    staleTime: 30_000,
    refetchInterval: 60_000,
  });

  if (isLoading) {
    return (
      <section className="glass mb-6 p-6 text-slate-400">
        Cargando avisos y tareas...
      </section>
    );
  }

  if (error) {
    return (
      <section className="glass mb-6 border border-rose-400/30 p-6 text-sm text-rose-200">
        {getApiErrorMessage(error)}
      </section>
    );
  }

  if (!data) return null;

  const hasContent =
    data.calendar || data.announcements.length > 0 || data.tasks.length > 0;

  if (!hasContent) return null;

  return (
    <div className="mb-6 space-y-6">
      {data.calendar ? (
        <section className="glass border border-indigo-400/30 bg-indigo-500/10 p-6">
          <h2 className="text-lg font-semibold text-white">Calendario escolar</h2>
          <p className="mt-1 text-sm text-slate-300">{data.calendar.title}</p>
          {data.calendar.semesterLabel ? (
            <p className="text-sm text-indigo-200">{data.calendar.semesterLabel}</p>
          ) : null}
          <button
            type="button"
            disabled={downloading}
            onClick={async () => {
              setDownloading(true);
              setDownloadError("");
              try {
                await downloadStudentCalendarFile(data.calendar?.fileName ?? "calendario_escolar");
              } catch (err) {
                setDownloadError(getApiErrorMessage(err));
              } finally {
                setDownloading(false);
              }
            }}
            className="mt-4 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-[#ffffff] hover:bg-emerald-500 disabled:opacity-60"
          >
            {downloading ? "Descargando..." : "Descargar calendario"}
          </button>
          {downloadError ? <p className="mt-2 text-sm text-rose-300">{downloadError}</p> : null}
        </section>
      ) : null}

      {data.announcements.some((a) => !scrumAnnouncementHidden(a.title)) ? (
        <section className="glass p-6">
          <h2 className="mb-4 text-lg font-semibold text-white">Avisos del docente</h2>
          <ul className="space-y-3">
            {data.announcements
              .filter((a) => !scrumAnnouncementHidden(a.title))
              .map((a) => (
              <li
                key={a.id}
                className="rounded-2xl border border-cyan-400/25 bg-cyan-500/5 p-4"
              >
                <p className="font-semibold text-white">{isCrudAnnouncement(a.title) ? CRUD_ANNOUNCEMENT_TITLE : a.title}</p>
                <p className="mt-2 text-sm text-slate-300 whitespace-pre-wrap">
                  {a.title === MAQUINA_ANNOUNCEMENT_TITLE
                    ? maquinaPublicText(a.body)
                    : a.title === BASEDATOS_ANNOUNCEMENT_TITLE
                      ? basedatosPublicText(a.body)
                      : isCrudAnnouncement(a.title)
                        ? crudPublicText(a.body)
                        : isSqlScrumAnnouncement(a.title)
                          ? sqlScrumPublicText(a.body)
                          : a.body}
                </p>
                <p className="mt-2 text-xs text-slate-500">{formatDate(a.createdAt)}</p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {data.tasks.length > 0 ? (
        <section className="glass p-6">
          <h2 className="mb-4 text-lg font-semibold text-white">Tareas</h2>
          <ul className="space-y-3">
            {data.tasks.map((t) => (
              <li
                key={t.id}
                className="rounded-2xl border border-amber-400/25 bg-amber-500/5 p-4"
              >
                <p className="font-semibold text-white">{t.title}</p>
                <p className="mt-2 text-sm text-slate-300 whitespace-pre-wrap">{t.body}</p>
                <p className="mt-2 text-xs text-slate-500">
                  {t.dueDate ? `Entrega: ${formatDate(t.dueDate)} · ` : ""}
                  Publicada {formatDate(t.createdAt)}
                </p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

function formatDate(value: string) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString("es-MX", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

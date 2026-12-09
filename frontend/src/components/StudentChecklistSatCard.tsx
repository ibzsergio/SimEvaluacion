import { useQuery } from "@tanstack/react-query";
import { fetchStudentChecklistSat, getApiErrorMessage } from "../lib/api";
import {
  CHECKLIST_SAT_DICTAMEN_LABEL,
  CHECKLIST_SAT_FUENTE,
  CHECKLIST_SAT_PUNTOS,
  CHECKLIST_SAT_SECTIONS,
  CHECKLIST_SAT_SUBTITULO,
  CHECKLIST_SAT_TITULO,
  CHECKLIST_SAT_TOTAL,
  checklistSatGruposAbiertos,
  type ChecklistSatDictamen,
} from "../lib/checklistSat";
import ProjectDeliveryLockBanner from "./ProjectDeliveryLockBanner";

export default function StudentChecklistSatCard({ groupCode }: { groupCode?: string | null }) {
  const visible = checklistSatGruposAbiertos(groupCode);
  const query = useQuery({
    queryKey: ["student-checklist-sat"],
    queryFn: fetchStudentChecklistSat,
    enabled: visible,
    retry: false,
    refetchInterval: visible ? 15_000 : false,
  });

  if (!visible) return null;
  const data = query.data;
  const evaluation = data?.evaluation;
  const published = evaluation?.published === true;
  const checked = new Set(published ? evaluation?.checked ?? [] : []);
  const dictamen = (evaluation?.dictamen ?? "") as ChecklistSatDictamen;

  return (
    <section className="glass mb-6 border border-amber-400/30 p-4 sm:p-6">
      <p className="text-[11px] font-bold uppercase tracking-widest text-amber-200">Actividad Scrum · equipo de proyecto</p>
      <h2 className="mt-1 text-2xl font-bold text-white">{CHECKLIST_SAT_TITULO}</h2>
      <p className="mt-1 text-sm font-semibold text-amber-100">{CHECKLIST_SAT_SUBTITULO}</p>
      <p className="mt-3 rounded-xl bg-amber-400 px-3 py-2 text-sm font-bold text-slate-950">
        El docente evalúa el sistema con esta checklist (máx. {CHECKLIST_SAT_PUNTOS} del bloque proyecto;{" "}
        {CHECKLIST_SAT_TOTAL} criterios). En el parcial: actividades máx. 2 + proyecto máx. 8 = 10.
      </p>
      <div className="mt-3 space-y-2 text-sm leading-relaxed text-slate-100">
        <p>
          Aquí ves los mismos criterios con los que se revisa la aplicación en la defensa: acceso y roles, paneles,
          alerta temprana, datos en red, rúbrica y alcance. Prepárate para demostrar cada casilla.
        </p>
        <p>
          Si algún integrante del equipo debe una actividad del parcial, el proyecto queda con candado y no tienen
          derecho a entregar hasta ponerse al día.
        </p>
        <p className="text-xs text-slate-500">{CHECKLIST_SAT_FUENTE}</p>
      </div>

      {data?.preview ? (
        <p className="mt-3 text-sm text-cyan-100">Vista de prueba. Abajo se lee la misma checklist que ve un alumno.</p>
      ) : null}
      {query.isError ? <p className="mt-3 text-sm text-rose-200">{getApiErrorMessage(query.error)}</p> : null}

      {data ? (
        <div className="mt-4 rounded-2xl border border-white/10 bg-slate-950/50 p-4">
          <p className="text-xs font-bold uppercase tracking-widest text-slate-400">{data.teamName}</p>
          <ProjectDeliveryLockBanner lock={data.deliveryLock} compact />
          {published ? (
            <>
              <p className="mt-2 text-sm text-slate-200">
                Criterios cumplidos:{" "}
                <span className="font-bold text-white">
                  {evaluation?.checkedCount ?? 0} / {evaluation?.total ?? CHECKLIST_SAT_TOTAL}
                </span>{" "}
                ({evaluation?.percent ?? 0}%)
              </p>
              <p className="mt-1 text-sm text-slate-200">
                Calificación:{" "}
                <span className="font-bold text-amber-100">
                  {evaluation?.effectiveScore ?? evaluation?.score ?? "—"} / {data.maxPoints ?? CHECKLIST_SAT_PUNTOS}
                </span>
              </p>
              {dictamen ? (
                <p className="mt-1 text-sm text-slate-300">
                  Dictamen:{" "}
                  <span className="font-semibold text-white">
                    {CHECKLIST_SAT_DICTAMEN_LABEL[dictamen as Exclude<ChecklistSatDictamen, "">] ?? dictamen}
                  </span>
                </p>
              ) : null}
              {evaluation?.observations ? (
                <p className="mt-3 whitespace-pre-wrap rounded-xl border border-white/10 bg-white/5 p-3 text-sm text-slate-200">
                  {evaluation.observations}
                </p>
              ) : null}
            </>
          ) : (
            <p className="mt-2 text-sm text-slate-300">
              Todavía sin publicar. Cuando el docente cierre la evaluación verás casillas cumplidas, porcentaje y
              calificación.
            </p>
          )}
        </div>
      ) : null}

      <div className="mt-4 space-y-3">
        {CHECKLIST_SAT_SECTIONS.map((section) => (
          <div key={section.id} className="rounded-2xl border border-white/10 bg-slate-950/40 p-3">
            <p className="mb-2 text-sm font-bold text-white">{section.title}</p>
            <ul className="space-y-2">
              {section.items.map((item) => {
                const on = checked.has(item.id);
                return (
                  <li key={item.id} className="flex items-start gap-3 px-1">
                    <span
                      className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded border text-xs font-bold ${
                        on
                          ? "border-emerald-400/60 bg-emerald-500/20 text-emerald-100"
                          : "border-white/20 bg-transparent text-slate-500"
                      }`}
                      aria-hidden
                    >
                      {on ? "✓" : ""}
                    </span>
                    <span>
                      <span className={`text-sm ${on ? "text-white" : "text-slate-300"}`}>{item.label}</span>
                      {item.detail ? <span className="mt-0.5 block text-xs text-slate-500">{item.detail}</span> : null}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

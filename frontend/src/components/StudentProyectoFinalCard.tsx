import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { fetchStudentProyectoFinal, getApiErrorMessage, saveProyectoFinalLink } from "../lib/api";
import {
  formatoHoraProyectoFinal,
  PROYECTO_FINAL_CRITERIOS,
  PROYECTO_FINAL_PUNTOS,
  PROYECTO_FINAL_TITULO,
} from "../lib/proyectoFinal";
import ProjectDeliveryLockBanner from "./ProjectDeliveryLockBanner";
import StudentScrumFold from "./StudentScrumFold";

export default function StudentProyectoFinalCard({ groupCode }: { groupCode?: string | null }) {
  const code = groupCode?.trim();
  const visible = code === "301" || code === "302";
  const queryClient = useQueryClient();
  const [liga, setLiga] = useState("");
  const [error, setError] = useState("");
  const query = useQuery({
    queryKey: ["student-proyecto-final"],
    queryFn: fetchStudentProyectoFinal,
    enabled: visible,
    retry: false,
    refetchInterval: visible ? 15_000 : false,
  });
  const linkMutation = useMutation({
    mutationFn: saveProyectoFinalLink,
    onSuccess: async () => {
      setError("");
      setLiga("");
      await queryClient.invalidateQueries({ queryKey: ["student-proyecto-final"] });
    },
    onError: (err) => setError(getApiErrorMessage(err)),
  });

  if (!visible) return null;
  const data = query.data;

  const card = (
    <section className="glass border border-emerald-400/30 p-4 sm:p-6">
      <p className="text-[11px] font-bold uppercase tracking-widest text-emerald-200">Actividad Scrum · equipo de proyecto</p>
      <h2 className="mt-1 text-2xl font-bold text-white">{PROYECTO_FINAL_TITULO}</h2>
      <p className="mt-3 rounded-xl bg-emerald-400 px-3 py-2 text-sm font-bold text-slate-950">
        Proyecto: de 0 a {PROYECTO_FINAL_PUNTOS} (en el parcial: actividades máx. 2 + proyecto máx. 8 = 10).{" "}
        {PROYECTO_FINAL_CRITERIOS}
      </p>
      <div className="mt-3 space-y-2 text-sm leading-relaxed text-slate-100">
        <p>El repositorio tiene que estar público para que el docente pueda leer toda la actividad de cada integrante desde que se publicó en GitHub.</p>
        <p>
          También cuenta lo que el líder reportó cada día en REPORTE PROYECTO y las anotaciones del docente ahí. Solo el
          líder guarda o cambia la liga. Todo el equipo ve la liga, las revisiones y su calificación provisional.
        </p>
        <p>
          Candado: si algún integrante del equipo debe aunque sea una actividad del parcial, no pueden entregar el
          proyecto hasta ponerse al día.
        </p>
      </div>
      {data?.preview ? (
        <p className="mt-3 text-sm text-cyan-100">
          Vista de prueba. No estás en un equipo. Abajo se leen las mismas instrucciones que ve un alumno.
        </p>
      ) : null}
      {query.isError ? <p className="mt-3 text-sm text-rose-200">{getApiErrorMessage(query.error)}</p> : null}
      {data ? (
        <>
          <div className="mt-4 rounded-2xl border border-white/10 bg-slate-950/50 p-4">
            <p className="text-xs font-bold uppercase tracking-widest text-slate-400">{data.teamName}</p>
            <p className="mt-2 text-sm text-slate-200">
              Tu calificación:{" "}
              <span className="font-bold text-white">
                {data.myScore == null ? "Todavía sin publicar" : `${data.myScore} / ${data.maxPoints ?? PROYECTO_FINAL_PUNTOS}`}
              </span>
            </p>
            {data.reviewsClosed ? (
              <p className="mt-1 text-sm text-amber-100">Las revisiones de este equipo ya están cerradas y la nota quedó publicada.</p>
            ) : (
              <p className="mt-1 text-sm text-slate-400">
                El docente aún revisa. La calificación del proyecto se publica cuando cierre las revisiones.
              </p>
            )}
          </div>

          <ProjectDeliveryLockBanner lock={data.deliveryLock} />

          <div className="mt-4 rounded-2xl border border-white/10 p-4">
            <p className="text-sm font-semibold text-white">Liga del repositorio</p>
            {data.link ? (
              <a href={data.link} target="_blank" rel="noreferrer" className="mt-1 block text-sm text-emerald-200 underline">
                {data.link}
              </a>
            ) : (
              <p className="mt-1 text-sm text-amber-100">Todavía no guardan la liga.</p>
            )}
            {data.isLeader && !data.reviewsClosed && !data.deliveryLock?.locked ? (
              <>
                <input
                  value={liga}
                  onChange={(event) => setLiga(event.target.value)}
                  disabled={linkMutation.isPending}
                  placeholder="https://github.com/usuario/nombre-del-proyecto"
                  className="mt-2 w-full rounded-lg border border-white/15 bg-slate-950/70 px-3 py-2 text-sm text-white disabled:opacity-50"
                />
                <button
                  type="button"
                  disabled={linkMutation.isPending || liga.trim().length < 18}
                  onClick={() => linkMutation.mutate(liga.trim())}
                  className="mt-2 min-h-11 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 disabled:opacity-50"
                >
                  {linkMutation.isPending ? "Guardando..." : "Guardar liga"}
                </button>
              </>
            ) : data.isLeader && data.deliveryLock?.locked && !data.reviewsClosed ? (
              <p className="mt-2 text-sm text-rose-100">
                La liga está bloqueada hasta que todo el equipo quite sus actividades pendientes.
              </p>
            ) : !data.isLeader ? (
              <p className="mt-2 text-sm text-slate-300">
                {data.hasLeader
                  ? "Solo el líder puede guardar la liga de GitHub."
                  : "Este equipo no tiene líder. Pide al docente que lo nombre en Roles / Equipos."}
              </p>
            ) : null}
          </div>

          <div className="mt-4 rounded-2xl border border-white/10 p-4">
            <p className="text-sm font-semibold text-white">Revisiones del docente</p>
            {(data.reviews ?? []).length > 0 ? (
              <ul className="mt-2 space-y-2 text-sm text-slate-100">
                {data.reviews.map((review) => (
                  <li key={review.id} className="rounded-xl border border-white/10 bg-slate-950/40 p-3">
                    <p className="text-xs text-slate-400">
                      {review.at ? formatoHoraProyectoFinal(review.at) : "Sin fecha"}
                      {review.studentName ? ` · Para ${review.studentName}` : " · Para el equipo"}
                    </p>
                    <p className="mt-1 whitespace-pre-wrap">{review.text}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-sm text-slate-400">Todavía no hay revisiones.</p>
            )}
          </div>
          {error ? <p className="mt-3 text-sm text-rose-200">{error}</p> : null}
        </>
      ) : query.isLoading ? (
        <p className="mt-3 text-sm text-slate-400">Cargando el equipo...</p>
      ) : null}
    </section>
  );

  return <StudentScrumFold title={PROYECTO_FINAL_TITULO}>{card}</StudentScrumFold>;
}

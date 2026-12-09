import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import {
  addProyectoFinalReview,
  analyzeProyectoFinalCommits,
  closeProyectoFinalReviews,
  fetchTeacherProyectoFinal,
  getApiErrorMessage,
  saveProyectoFinalScores,
  suggestProyectoFinalScores,
} from "../lib/api";
import {
  etiquetaSnapshot,
  formatoHoraProyectoFinal,
  PROYECTO_FINAL_CRITERIOS,
  PROYECTO_FINAL_PUNTOS,
  PROYECTO_FINAL_TITULO,
} from "../lib/proyectoFinal";
import { REPORTE_DIAS } from "../lib/reporteProyecto";
import type { ClassGroup } from "../lib/types";
import ProjectDeliveryLockBanner from "./ProjectDeliveryLockBanner";

export default function TeacherProyectoFinalPanel({
  groups,
  selectedGroupId,
  onSelectGroup,
  hideGroupPicker = false,
}: {
  groups: ClassGroup[];
  selectedGroupId: string;
  onSelectGroup: (id: string) => void;
  hideGroupPicker?: boolean;
}) {
  const qc = useQueryClient();
  const [error, setError] = useState("");
  const [reviewText, setReviewText] = useState<Record<string, string>>({});
  const [reviewStudent, setReviewStudent] = useState<Record<string, string>>({});
  const [scoreDraft, setScoreDraft] = useState<Record<string, Record<string, string>>>({});
  const selectedGroup = groups.find((group) => group.id === selectedGroupId);
  const query = useQuery({
    queryKey: ["proyecto-final", selectedGroupId],
    queryFn: () => fetchTeacherProyectoFinal(selectedGroupId),
    enabled: !!selectedGroupId,
    refetchInterval: 20_000,
  });
  const refresh = () => qc.invalidateQueries({ queryKey: ["proyecto-final", selectedGroupId] });

  useEffect(() => {
    const teams = query.data?.teams ?? [];
    setScoreDraft((prev) => {
      const next = { ...prev };
      for (const team of teams) {
        const current = { ...(next[team.teamKey] ?? {}) };
        for (const member of team.members) {
          // Si el servidor ya trae provisional (p. ej. tras sugerir), sincroniza el input.
          if (member.score != null) {
            current[member.id] = String(member.score);
          } else if (current[member.id] == null) {
            current[member.id] = "";
          }
        }
        next[team.teamKey] = current;
      }
      return next;
    });
  }, [query.data?.teams]);

  const analyzeMutation = useMutation({
    mutationFn: (teamKey: string) => analyzeProyectoFinalCommits(selectedGroupId, teamKey),
    onSuccess: () => {
      setError("");
      refresh();
    },
    onError: (err) => setError(getApiErrorMessage(err)),
  });
  const reviewMutation = useMutation({
    mutationFn: (payload: { teamKey: string; text: string; studentId?: string | null }) =>
      addProyectoFinalReview(selectedGroupId, payload),
    onSuccess: (_data, variables) => {
      setError("");
      setReviewText((prev) => ({ ...prev, [variables.teamKey]: "" }));
      refresh();
    },
    onError: (err) => setError(getApiErrorMessage(err)),
  });
  const scoresMutation = useMutation({
    mutationFn: (payload: { teamKey: string; scores: Array<{ studentId: string; points: number }> }) =>
      saveProyectoFinalScores(selectedGroupId, payload),
    onSuccess: () => {
      setError("");
      refresh();
    },
    onError: (err) => setError(getApiErrorMessage(err)),
  });
  const suggestMutation = useMutation({
    mutationFn: (teamKey: string) => suggestProyectoFinalScores(selectedGroupId, teamKey),
    onSuccess: () => {
      setError("");
      refresh();
    },
    onError: (err) => setError(getApiErrorMessage(err)),
  });
  const closeMutation = useMutation({
    mutationFn: (payload: { teamKey: string; closed: boolean }) => closeProyectoFinalReviews(selectedGroupId, payload),
    onSuccess: () => {
      setError("");
      refresh();
    },
    onError: (err) => setError(getApiErrorMessage(err)),
  });

  return (
    <div>
      {hideGroupPicker ? null : (
        <div className="mb-4 flex flex-wrap gap-2">
          {groups.map((group) => (
            <button
              key={group.id}
              type="button"
              onClick={() => onSelectGroup(group.id)}
              className={`rounded-xl border px-4 py-2 text-sm font-semibold ${
                group.id === selectedGroupId
                  ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-100"
                  : "border-white/10 bg-white/5 text-slate-300"
              }`}
            >
              Grupo {group.code}
            </button>
          ))}
        </div>
      )}
      <section className="glass mb-6 p-4 sm:p-6">
        <p className="text-xs font-bold uppercase tracking-widest text-emerald-300">Actividad Scrum · publicada</p>
        <h2 className="mt-1 text-2xl font-bold text-white">{PROYECTO_FINAL_TITULO}</h2>
        <p className="mt-2 max-w-3xl text-sm text-slate-300">
          Grupo {selectedGroup?.code ?? "—"}. {PROYECTO_FINAL_CRITERIOS} Puedes pedir provisionales automáticas (commits,
          asignaciones del reporte y notas negativas). Solo tú las ves; al{" "}
          <span className="font-semibold text-white">cerrar revisiones</span> se publican a los alumnos (0 a{" "}
          {PROYECTO_FINAL_PUNTOS}). Candado en 301 y 302: si algún integrante debe una actividad del parcial, el equipo no
          puede guardar la liga del proyecto.
        </p>
        {error ? <p className="mt-3 text-sm text-rose-200">{error}</p> : null}
        {query.isError ? <p className="mt-3 text-sm text-rose-200">{getApiErrorMessage(query.error)}</p> : null}
      </section>
      {query.isLoading ? <p className="text-sm text-slate-400">Cargando equipos...</p> : null}
      <ul className="grid grid-cols-1 gap-3 xl:grid-cols-2">
        {(query.data?.teams ?? []).map((team) => {
          const snapshot = team.commitSnapshot;
          const draft = scoreDraft[team.teamKey] ?? {};
          return (
            <li key={team.teamKey} className="glass p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-lg font-bold text-white">{team.teamName}</p>
                  <p className="text-sm text-slate-300">{team.leaderName ? `Líder: ${team.leaderName}` : "Sin líder"}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {team.deliveryLock?.locked ? (
                    <span className="rounded-full border border-rose-400/40 bg-rose-500/15 px-3 py-1 text-xs font-bold uppercase tracking-wide text-rose-100">
                      Candado
                    </span>
                  ) : null}
                  <span
                    className={`rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-wide ${
                      team.reviewsClosed
                        ? "border-amber-400/40 bg-amber-500/15 text-amber-100"
                        : "border-emerald-400/40 bg-emerald-500/15 text-emerald-100"
                    }`}
                  >
                    {team.reviewsClosed ? "Cerrada" : "Abierta"}
                  </span>
                </div>
              </div>

              <ProjectDeliveryLockBanner lock={team.deliveryLock} compact />

              {team.link ? (
                <a href={team.link} target="_blank" rel="noreferrer" className="mt-2 block text-sm text-sky-200 underline">
                  {team.link}
                </a>
              ) : (
                <p className="mt-2 text-sm text-amber-100">Sin liga. Avisa al líder.</p>
              )}

              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={!team.link || analyzeMutation.isPending}
                  onClick={() => analyzeMutation.mutate(team.teamKey)}
                  className="rounded-lg bg-sky-500 px-3 py-1.5 text-xs font-bold text-slate-950 disabled:opacity-50"
                >
                  {analyzeMutation.isPending ? "Analizando..." : "Analizar actividad desde publicación"}
                </button>
                <button
                  type="button"
                  disabled={closeMutation.isPending}
                  onClick={() => closeMutation.mutate({ teamKey: team.teamKey, closed: !team.reviewsClosed })}
                  className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-semibold text-slate-100 disabled:opacity-50"
                >
                  {team.reviewsClosed ? "Reabrir (ocultar notas a alumnos)" : "Cerrar y publicar notas a alumnos"}
                </button>
              </div>

              {snapshot ? (
                <div
                  className={`mt-3 rounded-xl border p-3 ${
                    snapshot.status === "ok"
                      ? "border-emerald-300/30 bg-emerald-500/10"
                      : "border-rose-300/40 bg-rose-500/15"
                  }`}
                >
                  <p className="text-xs font-bold uppercase tracking-widest text-slate-200">
                    {etiquetaSnapshot(snapshot.status)}
                  </p>
                  <p className="mt-1 text-sm text-slate-100">{snapshot.message}</p>
                  {snapshot.status === "ok" ? (
                    <>
                      <p className="mt-1 text-xs text-slate-400">
                        {snapshot.fullName ?? "repo"} · {snapshot.totalCommits} commits
                        {snapshot.repoCreatedAt
                          ? ` · publicado ${formatoHoraProyectoFinal(snapshot.repoCreatedAt)}`
                          : ""}
                        {snapshot.fetchedAt ? ` · leído ${formatoHoraProyectoFinal(snapshot.fetchedAt)}` : ""}
                        {snapshot.truncated ? " · tope de análisis" : ""}
                      </p>
                      <ul className="mt-2 space-y-2 text-sm text-slate-100">
                        {snapshot.authors.map((author) => (
                          <li key={`${author.name}-${author.login ?? ""}-${author.email ?? ""}`}>
                            <div className="flex flex-wrap justify-between gap-2">
                              <span>
                                <span className="font-semibold">{author.name}</span>
                                {author.login ? ` (@${author.login})` : ""}
                                {" · "}
                                {author.matchedStudentName ?? "sin emparejar"}
                              </span>
                              <span className="text-slate-300">
                                {author.significantCommits ?? 0} con código
                                {(author.trivialCommits ?? 0) > 0
                                  ? ` · ${author.trivialCommits} triviales`
                                  : ""}
                                {" · "}
                                {author.commits} total
                              </span>
                            </div>
                            <p className="text-xs text-slate-400">
                              {author.firstCommitAt
                                ? `Desde ${formatoHoraProyectoFinal(author.firstCommitAt)}`
                                : "Sin fecha inicial"}
                              {author.lastCommitAt ? ` → ${formatoHoraProyectoFinal(author.lastCommitAt)}` : ""}
                              {author.lastMessage ? ` · ${author.lastMessage}` : ""}
                            </p>
                          </li>
                        ))}
                      </ul>
                    </>
                  ) : snapshot.status === "private" ? (
                    <p className="mt-2 text-sm font-semibold text-rose-50">
                      El repositorio no es público. Avisa al líder para que lo haga público.
                    </p>
                  ) : null}
                </div>
              ) : (
                <p className="mt-3 text-sm text-slate-400">Todavía no has analizado la actividad de este equipo.</p>
              )}

              <div className="mt-3 rounded-xl border border-amber-300/30 bg-amber-400/10 p-3">
                <p className="text-xs font-bold uppercase tracking-widest text-amber-100">
                  Anotaciones REPORTE PROYECTO
                </p>
                <p className="mt-1 text-xs text-amber-50/90">
                  Estas notas diarias son la evidencia de quién trabajó cada día. Al calcular provisionales, quien
                  faltó días (sin “qué hace” en el reporte) no hereda el 8 del equipo: se aplica un factor por
                  días trabajados × techo de Git/reporte.
                </p>
                <ul className="mt-2 space-y-3">
                  {(team.reporte?.days?.length ? team.reporte.days : REPORTE_DIAS.map((d) => d.id)).map((dayId) => {
                    const label = REPORTE_DIAS.find((day) => day.id === dayId)?.label ?? dayId;
                    const dia = team.reporte?.reports?.[dayId];
                    const conTexto =
                      dia &&
                      (dia.commitsNote.trim() ||
                        dia.members.some(
                          (member) =>
                            member.doing.trim() || member.observation.trim() || member.teacherNote.trim(),
                        ));
                    return (
                      <li key={dayId} className="rounded-lg border border-white/10 bg-slate-950/30 p-2">
                        <p className="text-sm font-semibold text-white">{label}</p>
                        {!conTexto ? (
                          <p className="mt-1 text-xs text-slate-400">Sin anotaciones ese día.</p>
                        ) : (
                          <>
                            {dia.commitsNote.trim() ? (
                              <p className="mt-1 text-xs text-slate-200">
                                <span className="font-semibold">Commits del día:</span> {dia.commitsNote}
                              </p>
                            ) : null}
                            <ul className="mt-1 space-y-1 text-xs text-slate-100">
                              {dia.members
                                .filter(
                                  (member) =>
                                    member.doing.trim() ||
                                    member.observation.trim() ||
                                    member.teacherNote.trim(),
                                )
                                .map((member) => (
                                  <li key={`${dayId}-${member.id}`}>
                                    <span className="font-semibold">{member.displayName}:</span>{" "}
                                    {member.doing.trim() || "Sin actividad anotada"}
                                    {member.observation.trim() ? ` · Obs: ${member.observation}` : ""}
                                    {member.teacherNote.trim() ? (
                                      <span className="text-amber-100"> · Tu nota: {member.teacherNote}</span>
                                    ) : null}
                                  </li>
                                ))}
                            </ul>
                          </>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>

              <div className="mt-3 rounded-xl border border-white/10 p-3">
                <p className="text-xs font-bold uppercase tracking-widest text-slate-300">Revisiones</p>
                {(team.reviews ?? []).length > 0 ? (
                  <ul className="mt-2 space-y-1 text-sm text-slate-100">
                    {team.reviews.map((review) => (
                      <li key={review.id}>
                        <span className="text-slate-400">
                          {review.at ? formatoHoraProyectoFinal(review.at) : ""}
                          {review.studentName ? ` · ${review.studentName}` : " · Equipo"}:
                        </span>{" "}
                        {review.text}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-1 text-sm text-slate-400">Sin revisiones todavía.</p>
                )}
                {!team.reviewsClosed ? (
                  <div className="mt-2 space-y-2">
                    <select
                      value={reviewStudent[team.teamKey] ?? ""}
                      onChange={(event) =>
                        setReviewStudent((prev) => ({ ...prev, [team.teamKey]: event.target.value }))
                      }
                      className="w-full rounded-lg border border-white/15 bg-slate-950/70 px-3 py-2 text-sm text-white"
                    >
                      <option value="">Para todo el equipo</option>
                      {team.members.map((member) => (
                        <option key={member.id} value={member.id}>
                          {member.displayName}
                        </option>
                      ))}
                    </select>
                    <textarea
                      value={reviewText[team.teamKey] ?? ""}
                      onChange={(event) => setReviewText((prev) => ({ ...prev, [team.teamKey]: event.target.value }))}
                      rows={3}
                      maxLength={800}
                      placeholder="Escribe la revisión..."
                      className="w-full rounded-lg border border-white/15 bg-slate-950/70 px-3 py-2 text-sm text-white"
                    />
                    <button
                      type="button"
                      disabled={reviewMutation.isPending || !(reviewText[team.teamKey] ?? "").trim()}
                      onClick={() =>
                        reviewMutation.mutate({
                          teamKey: team.teamKey,
                          text: (reviewText[team.teamKey] ?? "").trim(),
                          studentId: reviewStudent[team.teamKey] || null,
                        })
                      }
                      className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-slate-950 disabled:opacity-50"
                    >
                      Guardar revisión
                    </button>
                  </div>
                ) : null}
              </div>

              <div className="mt-3 rounded-xl border border-white/10 p-3">
                <p className="text-xs font-bold uppercase tracking-widest text-slate-300">
                  Calificación provisional 0–{PROYECTO_FINAL_PUNTOS}
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Individual: no copies el 8 del equipo a todos. Usa “Calcular provisionales” (Git + días del
                  REPORTE). Ajusta a mano si hace falta. Al cerrar revisiones se publica a cada alumno.
                </p>
                <ul className="mt-2 space-y-3">
                  {team.members.map((member) => {
                    const dayIds =
                      team.reporte?.days?.length
                        ? team.reporte.days
                        : REPORTE_DIAS.map((day) => day.id);
                    const daysWithDoing = dayIds.filter((dayId) =>
                      Boolean(
                        team.reporte?.reports?.[dayId]?.members
                          .find((row) => row.id === member.id)
                          ?.doing.trim(),
                      ),
                    ).length;
                    return (
                    <li key={member.id} className="rounded-lg border border-white/10 bg-slate-950/30 p-2 text-sm text-slate-100">
                      <div className="flex items-center justify-between gap-2">
                        <span>
                          {member.displayName}
                          {member.isLeader ? " · líder" : ""}
                          <span className="ml-2 text-xs font-normal text-slate-400">
                            reporte {daysWithDoing}/{dayIds.length} días
                          </span>
                        </span>
                        <input
                          type="number"
                          min={0}
                          max={PROYECTO_FINAL_PUNTOS}
                          step={0.5}
                          disabled={team.reviewsClosed || scoresMutation.isPending || suggestMutation.isPending}
                          value={draft[member.id] ?? ""}
                          onChange={(event) =>
                            setScoreDraft((prev) => ({
                              ...prev,
                              [team.teamKey]: { ...(prev[team.teamKey] ?? {}), [member.id]: event.target.value },
                            }))
                          }
                          className="w-20 rounded-lg border border-white/15 bg-slate-950/70 px-2 py-1 text-right text-sm text-white disabled:opacity-50"
                        />
                      </div>
                      {(member.scoreReasons ?? []).length > 0 ? (
                        <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs text-slate-400">
                          {member.scoreReasons!.map((reason) => (
                            <li key={reason}>{reason}</li>
                          ))}
                        </ul>
                      ) : null}
                    </li>
                    );
                  })}
                </ul>
                {!team.reviewsClosed ? (
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={suggestMutation.isPending || !team.link}
                      onClick={() => suggestMutation.mutate(team.teamKey)}
                      className="rounded-lg bg-sky-500 px-3 py-1.5 text-xs font-bold text-slate-950 disabled:opacity-50"
                    >
                      {suggestMutation.isPending ? "Calculando..." : "Calcular provisionales (Git + días reporte)"}
                    </button>
                    <button
                      type="button"
                      disabled={scoresMutation.isPending}
                      onClick={() => {
                        const scores = team.members
                          .map((member) => {
                            const raw = Number(draft[member.id]);
                            if (!Number.isFinite(raw)) return null;
                            return {
                              studentId: member.id,
                              points: Math.max(0, Math.min(PROYECTO_FINAL_PUNTOS, raw)),
                            };
                          })
                          .filter((row): row is { studentId: string; points: number } => row != null);
                        if (!scores.length) {
                          setError("Escribe al menos una calificación de 0 a 8.");
                          return;
                        }
                        scoresMutation.mutate({ teamKey: team.teamKey, scores });
                      }}
                      className="rounded-lg bg-violet-500 px-3 py-1.5 text-xs font-bold text-white disabled:opacity-50"
                    >
                      Guardar provisionales (solo yo)
                    </button>
                  </div>
                ) : (
                  <p className="mt-2 text-sm text-amber-100">Publicadas. Reabre para cambiar las notas.</p>
                )}
                {!team.link ? (
                  <p className="mt-2 text-xs text-amber-100">Necesitas la liga de GitHub para calcular provisionales.</p>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

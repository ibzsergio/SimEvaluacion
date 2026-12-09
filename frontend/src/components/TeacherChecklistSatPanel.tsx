import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  fetchTeacherChecklistSat,
  getApiErrorMessage,
  publishTeacherChecklistSat,
  saveTeacherChecklistSat,
  unpublishTeacherChecklistSat,
  type ChecklistSatEvaluation,
} from "../lib/api";
import {
  CHECKLIST_SAT_DICTAMEN_LABEL,
  CHECKLIST_SAT_FUENTE,
  CHECKLIST_SAT_ITEM_IDS,
  CHECKLIST_SAT_PUNTOS,
  CHECKLIST_SAT_SECTIONS,
  CHECKLIST_SAT_SUBTITULO,
  CHECKLIST_SAT_TITULO,
  CHECKLIST_SAT_TOTAL,
  checklistSatPorcentaje,
  checklistSatPuntosSugeridos,
  type ChecklistSatDictamen,
} from "../lib/checklistSat";
import type { ClassGroup } from "../lib/types";
import ProjectDeliveryLockBanner from "./ProjectDeliveryLockBanner";

type Draft = {
  checked: Set<string>;
  observations: string;
  dictamen: ChecklistSatDictamen;
  score: string;
};

function draftFromEval(ev: ChecklistSatEvaluation): Draft {
  return {
    checked: new Set(ev.checked),
    observations: ev.observations ?? "",
    dictamen: ev.dictamen ?? "",
    score: ev.score != null ? String(ev.score) : String(ev.suggested ?? checklistSatPuntosSugeridos(ev.checked)),
  };
}

export default function TeacherChecklistSatPanel({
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
  const [openTeam, setOpenTeam] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const selectedGroup = groups.find((group) => group.id === selectedGroupId);
  const query = useQuery({
    queryKey: ["checklist-sat", selectedGroupId],
    queryFn: () => fetchTeacherChecklistSat(selectedGroupId),
    enabled: !!selectedGroupId,
    refetchInterval: 20_000,
  });
  const refresh = () => qc.invalidateQueries({ queryKey: ["checklist-sat", selectedGroupId] });

  useEffect(() => {
    const teams = query.data?.teams ?? [];
    setDrafts((prev) => {
      const next = { ...prev };
      for (const team of teams) {
        if (!next[team.teamKey]) next[team.teamKey] = draftFromEval(team.evaluation);
      }
      return next;
    });
  }, [query.data?.teams]);

  const saveMutation = useMutation({
    mutationFn: (teamKey: string) => {
      const draft = drafts[teamKey];
      if (!draft) throw new Error("Sin borrador");
      const scoreNum = draft.score.trim() === "" ? null : Number(draft.score);
      return saveTeacherChecklistSat(selectedGroupId, {
        teamKey,
        checked: [...draft.checked],
        observations: draft.observations,
        dictamen: draft.dictamen,
        score: scoreNum != null && Number.isFinite(scoreNum) ? scoreNum : null,
      });
    },
    onSuccess: () => {
      setError("");
      refresh();
    },
    onError: (err) => setError(getApiErrorMessage(err)),
  });

  const publishMutation = useMutation({
    mutationFn: async (teamKey: string) => {
      const draft = drafts[teamKey];
      if (!draft) throw new Error("Sin borrador");
      const scoreNum = draft.score.trim() === "" ? null : Number(draft.score);
      await saveTeacherChecklistSat(selectedGroupId, {
        teamKey,
        checked: [...draft.checked],
        observations: draft.observations,
        dictamen: draft.dictamen,
        score: scoreNum != null && Number.isFinite(scoreNum) ? scoreNum : null,
      });
      return publishTeacherChecklistSat(selectedGroupId, {
        teamKey,
        score: scoreNum != null && Number.isFinite(scoreNum) ? scoreNum : null,
      });
    },
    onSuccess: () => {
      setError("");
      refresh();
    },
    onError: (err) => setError(getApiErrorMessage(err)),
  });

  const unpublishMutation = useMutation({
    mutationFn: (teamKey: string) => unpublishTeacherChecklistSat(selectedGroupId, teamKey),
    onSuccess: () => {
      setError("");
      refresh();
    },
    onError: (err) => setError(getApiErrorMessage(err)),
  });

  const busy = saveMutation.isPending || publishMutation.isPending || unpublishMutation.isPending;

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
                  ? "border-amber-400/50 bg-amber-500/15 text-amber-100"
                  : "border-white/10 bg-white/5 text-slate-300"
              }`}
            >
              Grupo {group.code}
            </button>
          ))}
        </div>
      )}

      <section className="glass mb-6 p-4 sm:p-6">
        <p className="text-xs font-bold uppercase tracking-widest text-amber-300">Actividad Scrum · publicada</p>
        <h2 className="mt-1 text-2xl font-bold text-white">{CHECKLIST_SAT_TITULO}</h2>
        <p className="mt-1 text-sm font-semibold text-amber-100">{CHECKLIST_SAT_SUBTITULO}</p>
        <p className="mt-2 max-w-3xl text-sm text-slate-300">
          Grupo {selectedGroup?.code ?? "—"}. Marca cada criterio verificado en la aplicación del equipo. El avance
          sugiere una calificación de 0 a {CHECKLIST_SAT_PUNTOS} (puedes ajustarla). Al publicar, la nota queda en
          la actividad del parcial para todos los integrantes. Hay {CHECKLIST_SAT_TOTAL} criterios. Si el equipo tiene
          candado (alguien debe actividades), no debería presentar hasta ponerse al día.
        </p>
        <p className="mt-2 text-xs text-slate-500">{CHECKLIST_SAT_FUENTE}</p>
        {error ? <p className="mt-3 text-sm text-rose-200">{error}</p> : null}
        {query.isError ? <p className="mt-3 text-sm text-rose-200">{getApiErrorMessage(query.error)}</p> : null}
      </section>

      {query.isLoading ? <p className="text-sm text-slate-400">Cargando equipos...</p> : null}

      <ul className="space-y-3">
        {(query.data?.teams ?? []).map((team) => {
          const draft = drafts[team.teamKey] ?? draftFromEval(team.evaluation);
          const checkedList = [...draft.checked];
          const percent = checklistSatPorcentaje(checkedList);
          const suggested = checklistSatPuntosSugeridos(checkedList);
          const open = openTeam === team.teamKey;
          return (
            <li key={team.teamKey} className="glass p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-lg font-bold text-white">{team.teamName}</p>
                  <p className="text-sm text-slate-300">
                    {team.leaderName ? `Líder: ${team.leaderName}` : "Sin líder"} · {checkedList.length}/
                    {CHECKLIST_SAT_TOTAL} · {percent}% · sugerido {suggested}/{CHECKLIST_SAT_PUNTOS}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {team.deliveryLock?.locked ? (
                    <span className="rounded-full border border-rose-400/40 bg-rose-500/15 px-3 py-1 text-xs font-bold uppercase tracking-wide text-rose-100">
                      Candado
                    </span>
                  ) : null}
                  <span
                    className={`rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-wide ${
                      team.evaluation.published
                        ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-100"
                        : "border-amber-400/40 bg-amber-500/15 text-amber-100"
                    }`}
                  >
                    {team.evaluation.published ? "Publicada" : "Borrador"}
                  </span>
                  <button
                    type="button"
                    onClick={() => setOpenTeam(open ? null : team.teamKey)}
                    className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-bold text-slate-100"
                  >
                    {open ? "Ocultar checklist" : "Evaluar checklist"}
                  </button>
                </div>
              </div>

              <ProjectDeliveryLockBanner lock={team.deliveryLock} compact />

              {open ? (
                <TeamChecklistEditor
                  draft={draft}
                  busy={busy}
                  onChange={(next) => setDrafts((prev) => ({ ...prev, [team.teamKey]: next }))}
                  onSave={() => saveMutation.mutate(team.teamKey)}
                  onPublish={() => publishMutation.mutate(team.teamKey)}
                  onUnpublish={() => unpublishMutation.mutate(team.teamKey)}
                  published={team.evaluation.published}
                  suggested={suggested}
                  percent={percent}
                />
              ) : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function TeamChecklistEditor({
  draft,
  busy,
  onChange,
  onSave,
  onPublish,
  onUnpublish,
  published,
  suggested,
  percent,
}: {
  draft: Draft;
  busy: boolean;
  onChange: (draft: Draft) => void;
  onSave: () => void;
  onPublish: () => void;
  onUnpublish: () => void;
  published: boolean;
  suggested: number;
  percent: number;
}) {
  const allIds = useMemo(() => CHECKLIST_SAT_ITEM_IDS, []);

  const toggle = (id: string) => {
    const next = new Set(draft.checked);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    onChange({
      ...draft,
      checked: next,
      score: String(checklistSatPuntosSugeridos([...next])),
    });
  };

  const setSection = (ids: string[], checked: boolean) => {
    const next = new Set(draft.checked);
    for (const id of ids) {
      if (checked) next.add(id);
      else next.delete(id);
    }
    onChange({
      ...draft,
      checked: next,
      score: String(checklistSatPuntosSugeridos([...next])),
    });
  };

  return (
    <div className="mt-4 space-y-4 border-t border-white/10 pt-4">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() =>
            onChange({
              ...draft,
              checked: new Set(allIds),
              score: String(checklistSatPuntosSugeridos(allIds)),
            })
          }
          className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-semibold text-slate-200 disabled:opacity-50"
        >
          Marcar todo
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => onChange({ ...draft, checked: new Set(), score: "0" })}
          className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-semibold text-slate-200 disabled:opacity-50"
        >
          Limpiar
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => onChange({ ...draft, score: String(suggested) })}
          className="rounded-lg border border-amber-400/30 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-100 disabled:opacity-50"
        >
          Usar sugerido ({suggested})
        </button>
      </div>

      {CHECKLIST_SAT_SECTIONS.map((section) => {
        const ids = section.items.map((item) => item.id);
        const done = ids.filter((id) => draft.checked.has(id)).length;
        return (
          <div key={section.id} className="rounded-2xl border border-white/10 bg-slate-950/40 p-3">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-bold text-white">
                {section.title}{" "}
                <span className="font-normal text-slate-400">
                  ({done}/{ids.length})
                </span>
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setSection(ids, true)}
                  className="text-xs font-semibold text-emerald-200 disabled:opacity-50"
                >
                  Marcar sección
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setSection(ids, false)}
                  className="text-xs font-semibold text-slate-400 disabled:opacity-50"
                >
                  Limpiar
                </button>
              </div>
            </div>
            <ul className="space-y-2">
              {section.items.map((item) => {
                const on = draft.checked.has(item.id);
                return (
                  <li key={item.id}>
                    <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-transparent px-2 py-1.5 hover:border-white/10 hover:bg-white/5">
                      <input
                        type="checkbox"
                        checked={on}
                        disabled={busy}
                        onChange={() => toggle(item.id)}
                        className="mt-1 h-4 w-4 accent-amber-400"
                      />
                      <span>
                        <span className={`text-sm ${on ? "text-white" : "text-slate-300"}`}>{item.label}</span>
                        {item.detail ? <span className="mt-0.5 block text-xs text-slate-500">{item.detail}</span> : null}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm text-slate-300">
          Dictamen
          <select
            value={draft.dictamen}
            disabled={busy}
            onChange={(e) => onChange({ ...draft, dictamen: e.target.value as ChecklistSatDictamen })}
            className="mt-1 w-full rounded-lg border border-white/15 bg-slate-950/70 px-3 py-2 text-sm text-white disabled:opacity-50"
          >
            <option value="">Sin dictamen</option>
            {(Object.keys(CHECKLIST_SAT_DICTAMEN_LABEL) as Array<Exclude<ChecklistSatDictamen, "">>).map((key) => (
              <option key={key} value={key}>
                {CHECKLIST_SAT_DICTAMEN_LABEL[key]}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm text-slate-300">
          Calificación (0–{CHECKLIST_SAT_PUNTOS}) · avance {percent}%
          <input
            type="number"
            min={0}
            max={CHECKLIST_SAT_PUNTOS}
            step={0.5}
            value={draft.score}
            disabled={busy}
            onChange={(e) => onChange({ ...draft, score: e.target.value })}
            className="mt-1 w-full rounded-lg border border-white/15 bg-slate-950/70 px-3 py-2 text-sm text-white disabled:opacity-50"
          />
        </label>
      </div>

      <label className="block text-sm text-slate-300">
        Observaciones
        <textarea
          value={draft.observations}
          disabled={busy}
          rows={4}
          onChange={(e) => onChange({ ...draft, observations: e.target.value })}
          className="mt-1 w-full rounded-lg border border-white/15 bg-slate-950/70 px-3 py-2 text-sm text-white disabled:opacity-50"
          placeholder="Anota hallazgos, pendientes o acuerdos de la defensa."
        />
      </label>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={onSave}
          className="rounded-xl bg-slate-100 px-4 py-2 text-sm font-bold text-slate-950 disabled:opacity-50"
        >
          Guardar borrador
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={onPublish}
          className="rounded-xl bg-amber-400 px-4 py-2 text-sm font-bold text-slate-950 disabled:opacity-50"
        >
          Publicar calificación
        </button>
        {published ? (
          <button
            type="button"
            disabled={busy}
            onClick={onUnpublish}
            className="rounded-xl border border-white/20 px-4 py-2 text-sm font-semibold text-slate-200 disabled:opacity-50"
          >
            Retirar publicación
          </button>
        ) : null}
      </div>
    </div>
  );
}

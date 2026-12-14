/** Escala con proyecto (puntos reales): actividades máx. 2 + proyecto máx. 8 = 10. */
export const SCALE_MAX = 2;
export const PROJECT_MAX = 8;
/**
 * Cómo se escriben en LISTAS F1 (solo presentación; el total real no cambia):
 * Escala ← proyecto remapeado a 0–6 · Examen ← cuaderno/actividades remapeado a 0–4.
 */
export const LISTAS_ESCALA_MAX = 6;
export const LISTAS_EXAMEN_MAX = 4;
/** Escala legada (parciales sin proyecto): actividades máx. 6 + examen máx. 4 = 10. */
export const LEGACY_SCALE_MAX = 6;
export const LEGACY_EXAM_MAX = 4;
/** @deprecated Compatibilidad; el tope real depende del modo del parcial. */
export const EXAM_MAX = PROJECT_MAX;
export const ACTIVITY_WEIGHT = 5;
export const PARTICIPATION_WEIGHT = 1;
export const STARS_PER_DAY = 3;

/** Actividades que cuentan como “proyecto” (hasta 8), no como el bloque de actividades. */
export const PROJECT_ACTIVITY_NAMES = ["Proyecto Final", "Checklist SAT"] as const;

export type ScaleMode = "project" | "exam";

export type ScaleConfig = {
  mode: ScaleMode;
  scaleMax: number;
  secondMax: number;
  examMax: number;
  projectMax: number;
  description: string;
};

export function scaleConfigForPartial(hasProjectActivities: boolean): ScaleConfig {
  if (hasProjectActivities) {
    return {
      mode: "project",
      scaleMax: SCALE_MAX,
      secondMax: PROJECT_MAX,
      examMax: PROJECT_MAX,
      projectMax: PROJECT_MAX,
      description:
        "La calificación del parcial suma dos partes reales: actividades/cuaderno máx. 2 + proyecto máx. 8 = 10. En LISTAS F1 (solo columnas): Escala muestra el proyecto en escala 0–6 y Examen el cuaderno en 0–4; el Total sigue siendo la suma real (no cambia).",
    };
  }
  return {
    mode: "exam",
    scaleMax: LEGACY_SCALE_MAX,
    secondMax: LEGACY_EXAM_MAX,
    examMax: LEGACY_EXAM_MAX,
    projectMax: LEGACY_EXAM_MAX,
    description:
      "La escala (máximo 6) usa los mismos puntos del ranking: trabajos + estrellas de participación. Quien va 1° obtiene 6. El resto: sus puntos ÷ puntos del 1° × 6. El examen (hasta 4) lo captura el docente. Total = escala + examen (máximo 10).",
  };
}

export const SCALE_RULE = {
  scaleMax: SCALE_MAX,
  projectMax: PROJECT_MAX,
  examMax: PROJECT_MAX,
  activityWeight: ACTIVITY_WEIGHT,
  participationWeight: PARTICIPATION_WEIGHT,
  starsPerDay: STARS_PER_DAY,
  description: scaleConfigForPartial(true).description,
} as const;

function round1(n: number) {
  return Math.round(n * 10) / 10;
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

export function rankingScoreForScale(activityPoints: number, participationStars: number) {
  return Math.max(0, activityPoints) + Math.max(0, participationStars);
}

/** Escala relativa al 1er lugar (tope según el parcial: 2 con proyecto, 6 legado). */
export function computeScale6(params: {
  rankingScore: number;
  firstPlaceScore: number;
  scaleMax?: number;
}): { scale6: number } {
  const score = Math.max(0, params.rankingScore);
  const first = Math.max(0, params.firstPlaceScore);
  const max = params.scaleMax ?? SCALE_MAX;
  if (first <= 0) return { scale6: 0 };
  return { scale6: round1(clamp((score / first) * max, 0, max)) };
}

/** % oficial: solo la falta injustificada (F) baja. Presente, retardo y justificada cuentan. */
export function attendanceRatePercent(summary: {
  classDays: number;
  absent: number;
}): number {
  if (summary.classDays <= 0) return 100;
  const missed = Math.min(Math.max(0, summary.absent), summary.classDays);
  return Math.round(((summary.classDays - missed) / summary.classDays) * 100);
}

export function clampExamScore4(n: number, max = PROJECT_MAX) {
  return round1(clamp(n, 0, max));
}

export function clampProjectScore8(n: number) {
  return round1(clamp(n, 0, PROJECT_MAX));
}

export function finalGrade10(scale6: number, examScore4: number) {
  return round1(clamp(scale6 + examScore4, 0, 10));
}

/** Proyecto real (0–8) → valor de columna Escala en LISTAS (0–6). */
export function projectToListasEscala(projectScore: number) {
  return round1(clamp((projectScore / PROJECT_MAX) * LISTAS_ESCALA_MAX, 0, LISTAS_ESCALA_MAX));
}

/** Valor Escala LISTAS (0–6) → proyecto real (0–8). */
export function listasEscalaToProject(escalaDisplay: number) {
  return round1(clamp((escalaDisplay / LISTAS_ESCALA_MAX) * PROJECT_MAX, 0, PROJECT_MAX));
}

/** Actividades reales (0–2) → valor de columna Examen en LISTAS (0–4). */
export function activitiesToListasExamen(activitiesScore: number) {
  return round1(clamp((activitiesScore / SCALE_MAX) * LISTAS_EXAMEN_MAX, 0, LISTAS_EXAMEN_MAX));
}

export function isProjectActivityName(name: string) {
  return (PROJECT_ACTIVITY_NAMES as readonly string[]).includes(name);
}

/** Promedio de calificaciones de proyecto (0–8). */
export function projectScoreFromGrades(grades: Array<number | null | undefined>) {
  const values = grades
    .map((value) => (typeof value === "number" && Number.isFinite(value) ? value : null))
    .filter((value): value is number => value != null);
  if (!values.length) return null;
  const avg = values.reduce((acc, value) => acc + value, 0) / values.length;
  return clampProjectScore8(avg);
}

/** Puntos reales del parcial con proyecto. */
export const TRUE_ACTIVITIES_MAX = 2;
export const TRUE_PROJECT_MAX = 8;

/** Cómo se muestran en columnas LISTAS F1 (solo presentación). */
export const LISTAS_ESCALA_MAX = 6;
export const LISTAS_EXAMEN_MAX = 4;

function round1(n: number) {
  return Math.round(n * 10) / 10;
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

/** Proyecto real (0–8) → Escala LISTAS (0–6). */
export function projectToListasEscala(projectScore: number) {
  return round1(clamp((projectScore / TRUE_PROJECT_MAX) * LISTAS_ESCALA_MAX, 0, LISTAS_ESCALA_MAX));
}

/** Escala LISTAS (0–6) → proyecto real (0–8). */
export function listasEscalaToProject(escalaDisplay: number) {
  return round1(clamp((escalaDisplay / LISTAS_ESCALA_MAX) * TRUE_PROJECT_MAX, 0, TRUE_PROJECT_MAX));
}

/** Actividades reales (0–2) → Examen LISTAS (0–4). */
export function activitiesToListasExamen(activitiesScore: number) {
  return round1(
    clamp((activitiesScore / TRUE_ACTIVITIES_MAX) * LISTAS_EXAMEN_MAX, 0, LISTAS_EXAMEN_MAX),
  );
}

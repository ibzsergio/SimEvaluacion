import axios from "axios";
import { IMPRO_FIRMAS_MAX } from "./improScrum";
import { BASEDATOS_ACTIVITY_NAME, BASEDATOS_FIRMAS_MAX } from "./basedatosScrum";
import { MAQUINA_ACTIVITY_NAME, MAQUINA_FIRMAS_MAX } from "./maquinaScrum";
import {
  POPUP_ANNOUNCEMENT_TITLE,
  POPUP_GRADE_NAME,
  improSessionFromProjectTeams,
  interfaceSessionAsExtra,
  noteFromPreset,
  popupGradeRows,
  popupStateFromAnnouncements,
  serializePopupState,
  withTeamNames,
  type PopupLiveState,
} from "./popupLive";
import { TKINTER_GIT_FIRMAS, TKINTER_GIT_TITULO } from "./tkinterGit";
import {
  serializeTkinterGitState,
  tkinterGitGradeRows,
  tkinterGitNote,
  tkinterGitSessionFromTeams,
  tkinterGitStateFromAnnouncements,
  type TkinterGitLiveState,
} from "./tkinterGitLive";
import {
  MAQUINA_ANNOUNCEMENT_TITLE,
  maquinaGradeRows,
  maquinaNote,
  maquinaSessionFromProjectTeams,
  maquinaStateFromAnnouncements,
  serializeMaquinaState,
  withTeamNames as withMaquinaTeamNames,
  type MaquinaLiveState,
} from "./maquinaLive";
import {
  BASEDATOS_ANNOUNCEMENT_TITLE,
  basedatosGradeRows,
  basedatosNote,
  basedatosSessionFromTeams,
  basedatosStateFromAnnouncements,
  serializeBasedatosState,
  withBasedatosTeamNames,
  type BasedatosLiveState,
} from "./basedatosLive";
import {
  CRUD_ANNOUNCEMENT_TITLE,
  isCrudAnnouncement,
  crudNote,
  crudStateFromAnnouncements,
  serializeCrudState,
  type CrudLiveState,
} from "./crudLive";
import { crudPuntosDe } from "./crudScrum";
import { sqlScrumPuntosDe, type SqlScrumKey } from "./sqlScrum";
import { serializeSqlScrumState, sqlScrumNote, sqlScrumStateFromAnnouncements, sqlScrumTitle } from "./sqlScrumLive";
import type {
  Activity,
  ClassGroup,
  ClassDaySheet,
  GradeRow,
  GradesMatrix,
  ImportResult,
  ImportWorkbookResult,
  GroupRanking,
  GroupWeeks,
  PartialSummary,
  SeatingMode,
  SeatingPlan,
  SeatingTheme,
  OfficeExamTeacherData,
  OfficeExamState,
  StudentCommsData,
  StudentProgress,
  TeacherCommsData,
  User,
  ListasF1Preview,
  LecturaSession,
  TorreSession,
  AvionSession,
  StudentTorre,
  StudentAvion,
  StudentLectura,
  SkillRole,
} from "./types";

/** Normaliza VITE_API_URL (sin barra final ni sufijo /api de desarrollo). */
export function getApiBaseUrl(): string {
  let raw = import.meta.env.VITE_API_URL?.trim();
  if (!raw) return "/api";
  // Error frecuente en Netlify: pegar "VITE_API_URL=https://..." como valor.
  raw = raw.replace(/^VITE_API_URL\s*=\s*/i, "").trim();
  const httpMatch = raw.match(/https?:\/\/[^\s]+/);
  if (httpMatch) raw = httpMatch[0];
  let url = raw.replace(/\/$/, "");
  if (url.endsWith("/api")) url = url.slice(0, -4);
  return url;
}

const baseURL = getApiBaseUrl();

export function getApiErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (!error.response) {
      const local =
        typeof window !== "undefined" && /localhost|127\.0\.0\.1/.test(window.location.hostname);
      if (local) return "No se pudo conectar al servidor. Verifica que el backend esté en ejecución (puerto 4000).";
      const url = String(error.config?.url ?? "");
      if (/delivery|\/file|glosario|arbol/.test(url)) {
        return "La subida se interrumpió. Vuelve a elegir el PDF e inténtalo otra vez.";
      }
      return "No hubo respuesta del servidor. Inténtalo otra vez.";
    }
    const code = error.response.data?.error;
    if (code === "invalid_body") {
      return "Datos inválidos. Revisa los campos.";
    }
    if (code === "password_mismatch") return "Las contraseñas no coinciden.";
    if (code === "password_already_set") return "Este alumno ya tiene contraseña. Inicia sesión.";
    if (code === "password_not_set") return "Primera vez: crea tu contraseña abajo.";
    if (code === "group_id_required") return "Selecciona un grupo.";
    if (code === "file_required") return "Selecciona un archivo Excel (.xlsx).";
    if (code === "no_sheets_matched") {
      return (
        (error.response.data as { message?: string })?.message ??
        "Nombra las hojas del Excel con el código de cada grupo (ej. 301 y 302, o Grupo 301)."
      );
    }
    if (code === "empty_file") {
      return (
        (error.response.data as { message?: string })?.message ??
        "El archivo no tiene alumnos válidos."
      );
    }
    if (code === "invalid_token" || code === "missing_token") {
      return "Sesión expirada. Vuelve a iniciar sesión.";
    }
    if (code === "invalid_credentials") return "Usuario o contraseña incorrectos.";
    if (code === "preview_readonly") {
      return (
        (error.response.data as { message?: string })?.message ??
        "La cuenta de prueba solo sirve para ver la plataforma."
      );
    }
    if (code === "student_not_found") {
      return (
        (error.response.data as { message?: string })?.message ??
        "Número de control no encontrado."
      );
    }
    if (code === "partial_closed") {
      return (error.response.data as { message?: string })?.message ?? "El parcial está cerrado.";
    }
    if (code === "partial_limit") {
      return (
        (error.response.data as { message?: string })?.message ??
        "Ya estás en el último parcial disponible."
      );
    }
    if (code === "partial_not_closed") {
      return (
        (error.response.data as { message?: string })?.message ??
        "El diploma estará disponible cuando el docente cierre el parcial y active los diplomas."
      );
    }
    if (code === "diploma_not_enabled") {
      return (
        (error.response.data as { message?: string })?.message ??
        "El docente está validando calificaciones. El diploma se habilitará cuando lo autorice."
      );
    }
    if (code === "diploma_requires_close") {
      return (
        (error.response.data as { message?: string })?.message ??
        "Cierra el parcial y valida las calificaciones antes de activar diplomas."
      );
    }
    if (code === "group_not_found") {
      return "No se encontró el grupo. Cierra sesión, vuelve a entrar y selecciona tu grupo.";
    }
    if (code === "invalid_confirm_phrase") {
      return "Escribe exactamente NUEVO SEMESTRE para confirmar.";
    }
    if (code === "group_already_exists") {
      return "Ya existe un grupo con ese código.";
    }
    if (code === "calendar_not_found") {
      return "No hay calendario escolar publicado.";
    }
    if (code === "listas_f1_not_found") {
      return (
        (error.response.data as { message?: string })?.message ??
        "No se encontró la plantilla LISTAS F1 en el servidor."
      );
    }
    if (code === "activity_not_found") {
      return "No se encontró la actividad. Recarga la página e inténtalo de nuevo.";
    }
    if (code === "class_day_not_ready") {
      return (
        (error.response.data as { message?: string })?.message ??
        "Asistencia no está lista en la base de datos. Espera 1 minuto y recarga."
      );
    }
    if (code === "class_day_failed") {
      const message = (error.response.data as { message?: string })?.message;
      return message ?? "No se pudo guardar el pase de lista.";
    }
    if (code === "incomplete_answers") {
      return "Contesta todas las preguntas de la encuesta (1 a 5).";
    }
    if (code === "not_enough_completed") {
      return (
        (error.response.data as { message?: string })?.message ??
        "Asigna rol a por lo menos 4 alumnos para sugerir equipos."
      );
    }
    if (code === "extra_failed") {
      return (
        (error.response.data as { message?: string })?.message ??
        "No se pudo actualizar Plan de Acción Proyecto."
      );
    }
    if (code === "invalid_team_size") {
      return "Cada equipo debe tener 4 a 6 integrantes. En 302: de 5, y un equipo de 6.";
    }
    if (code === "student_already_in_team") {
      return "Uno o más alumnos ya están en otro equipo.";
    }
    if (code === "seating_not_ready") {
      return (
        (error.response.data as { message?: string })?.message ??
        "Butacas aún no está listo en el servidor. Espera 1–2 minutos tras el despliegue en Railway."
      );
    }
    if (code === "seating_failed") {
      const detail = (error.response.data as { detail?: string })?.detail;
      return detail
        ? `Error en butacas: ${detail}`
        : "No se pudo guardar el acomodo de butacas. Inténtalo de nuevo.";
    }
    if (code === "no_teams") {
      return (
        (error.response.data as { message?: string })?.message ??
        "No hay equipos con alumnos activos. Asigna butacas primero."
      );
    }
    if (code === "not_leader") {
      return (
        (error.response.data as { message?: string })?.message ??
        "Solo el líder del equipo puede activar el reloj."
      );
    }
    if (code === "paused") {
      return (
        (error.response.data as { message?: string })?.message ??
        "El docente pausó el reto. El reloj está congelado."
      );
    }
    if (code === "already_started") {
      return (
        (error.response.data as { message?: string })?.message ??
        "El reloj ya está corriendo. Ya no se puede cambiar de líder."
      );
    }
    if (code === "invalid_leader") {
      return (
        (error.response.data as { message?: string })?.message ??
        "Elige a alguien de tu mismo equipo."
      );
    }
    if (code === "not_released") {
      return (
        (error.response.data as { message?: string })?.message ??
        "El docente aún no libera la actividad."
      );
    }
    if (code === "not_ready") {
      return (
        (error.response.data as { message?: string })?.message ??
        "Todavía no terminan el reloj todos los equipos."
      );
    }
    if (code === "topic_required") {
      return (
        (error.response.data as { message?: string })?.message ??
        "Escribe el tema principal de la semana."
      );
    }
    if (code === "not_found") {
      const path = (error.response.data as { path?: string })?.path;
      if (path?.includes("torre-pause")) {
        return "El servidor todavía está actualizando la pausa. Recarga en 1 o 2 minutos. Los relojes ya están congelados en la base de datos.";
      }
      if (path?.includes("impro")) {
        return "No se pudo guardar Pop-Up. Recarga la página e inténtalo de nuevo.";
      }
      return (
        "Esa función aún no está en el servidor (Railway está desplegando). Espera 1 o 2 minutos y recarga. " +
        `Base: ${getApiBaseUrl()}`
      );
    }
    if (error.response.status === 404) {
      const message = (error.response.data as { message?: string })?.message;
      if (message) return message;
      return `No encontrado (404). Si persiste, recarga la página o vuelve a iniciar sesión.`;
    }
    if (error.response.status >= 500) {
      const message = (error.response.data as { message?: string })?.message;
      const detail = (error.response.data as { detail?: string })?.detail;
      if (message && detail) return `${message} (${detail})`;
      if (message) return message;
      if (detail) return detail;
    }
    const message = (error.response.data as { message?: string })?.message;
    if (message) return message;
    return `Error del servidor (${error.response.status}).`;
  }
  if (error instanceof Error && error.message) return error.message;
  return "Ocurrió un error inesperado.";
}

export const api = axios.create({ baseURL });

const AUTH_STORAGE_KEY = "simeval_auth";

function tokenFromStorage(): string | null {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { token?: string };
    return parsed.token?.trim() || null;
  } catch {
    return null;
  }
}

export function setAuthToken(token: string | null) {
  if (token) api.defaults.headers.common.Authorization = `Bearer ${token}`;
  else delete api.defaults.headers.common.Authorization;
}

api.interceptors.request.use((config) => {
  const header = config.headers.Authorization;
  if (!header) {
    const token = tokenFromStorage();
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let refreshInFlight: Promise<string | null> | null = null;

function persistAuthToken(token: string, user?: User) {
  setAuthToken(token);
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    const prev = raw ? (JSON.parse(raw) as { token?: string; user?: User }) : {};
    localStorage.setItem(
      AUTH_STORAGE_KEY,
      JSON.stringify({ token, user: user ?? prev.user }),
    );
  } catch {
    /* ignore */
  }
}

function renewAuthToken(): Promise<string | null> {
  if (!refreshInFlight) {
    refreshInFlight = api
      .post<{ token: string; user: User }>("/auth/refresh")
      .then(({ data }) => {
        persistAuthToken(data.token, data.user);
        return data.token;
      })
      .catch(() => null)
      .finally(() => {
        refreshInFlight = null;
      });
  }
  return refreshInFlight;
}

api.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (!axios.isAxiosError(error) || !error.config) return Promise.reject(error);
    const original = error.config as typeof error.config & { _retry?: boolean };
    if (error.response?.status !== 401) return Promise.reject(error);
    if (original._retry) return Promise.reject(error);
    if (original.url?.includes("/auth/refresh") || original.url?.includes("/auth/login")) {
      return Promise.reject(error);
    }
    original._retry = true;
    const stored = tokenFromStorage();
    if (stored) {
      original.headers = original.headers ?? {};
      original.headers.Authorization = `Bearer ${stored}`;
      setAuthToken(stored);
    }
    const renewed = await renewAuthToken();
    if (renewed) {
      original.headers = original.headers ?? {};
      original.headers.Authorization = `Bearer ${renewed}`;
      return api.request(original);
    }
    if (stored) return api.request(original);
    return Promise.reject(error);
  },
);

export async function refreshAuthSession() {
  const { data } = await api.post<{ token: string; user: User }>("/auth/refresh");
  return data;
}

export async function loginTeacher(email: string, password: string) {
  const { data } = await api.post<{ token: string; user: User }>("/auth/login/teacher", {
    email,
    password,
  });
  return data;
}

export async function loginStudent(controlNumber: string, password?: string) {
  const payload: { controlNumber: string; password?: string } = {
    controlNumber: controlNumber.trim().replace(/\s/g, ""),
  };
  if (password && password.trim().length >= 4) {
    payload.password = password.trim();
  }
  const { data } = await api.post<{ token: string; user: User }>("/auth/login/student", payload);
  return data;
}

export type PasswordNotSetResponse = {
  error: "password_not_set";
  student: { controlNumber: string; displayName: string };
};

export function isPasswordNotSetError(error: unknown): error is { response: { data: PasswordNotSetResponse } } {
  return (
    axios.isAxiosError(error) &&
    error.response?.status === 403 &&
    error.response?.data?.error === "password_not_set"
  );
}

export async function createStudentPassword(
  controlNumber: string,
  password: string,
  confirmPassword: string,
) {
  const { data } = await api.post<{ token: string; user: User }>("/auth/student/create-password", {
    controlNumber,
    password,
    confirmPassword,
  });
  return data;
}

export async function devSeed() {
  const { data } = await api.post("/auth/dev-seed");
  return data;
}

export async function fetchGroups() {
  const { data } = await api.get<{ groups: ClassGroup[] }>("/teacher/groups");
  return data.groups;
}

export async function fetchPreviewStudent() {
  const { data } = await api.get<{
    controlNumber: string;
    password: string;
    displayName: string;
    groupCode: string;
  }>("/teacher/preview-student");
  return data;
}

export async function updateGroupProgressSettings(
  groupId: string,
  payload: { plannedActivities?: number | null; progressClosed?: boolean },
) {
  const { data } = await api.put<{ group: ClassGroup }>(`/teacher/groups/${groupId}/progress-settings`, payload);
  return data.group;
}

export async function updateGroupPartialSettings(groupId: string, payload: { partialClosed: boolean }) {
  const { data } = await api.put<{ group: ClassGroup }>(`/teacher/groups/${groupId}/partial-settings`, payload);
  return data.group;
}

export async function startNextPartial(groupId: string) {
  const { data } = await api.post<{ group: ClassGroup }>(
    `/teacher/groups/${groupId}/start-next-partial`,
  );
  return data.group;
}

export async function updateGroupDiplomaSettings(groupId: string, payload: { diplomaEnabled: boolean }) {
  const { data } = await api.put<{ group: ClassGroup }>(
    `/teacher/groups/${groupId}/diploma-settings`,
    payload,
  );
  return data.group;
}

export async function fetchLecturaSession(groupId: string) {
  const { data } = await api.get<LecturaSession>(`/teacher/groups/${groupId}/lectura-session`);
  return data;
}

export async function generateLecturaSession(groupId: string, payload: { topic: string }) {
  const { data } = await api.post<LecturaSession>(`/teacher/groups/${groupId}/lectura-generate`, payload);
  return data;
}

export async function updateGroupLecturaSettings(groupId: string, payload: { released: boolean }) {
  const { data } = await api.put<LecturaSession>(`/teacher/groups/${groupId}/lectura-settings`, payload);
  return data;
}

export async function resetLecturaSession(groupId: string) {
  const { data } = await api.post<LecturaSession>(`/teacher/groups/${groupId}/lectura-reset`);
  return data;
}

export async function chooseStudentLecturaLeader(leaderId: string) {
  const { data } = await api.post<{ lectura: StudentLectura | null }>("/student/lectura/leader", { leaderId });
  return data.lectura;
}

export async function startStudentLecturaTimer() {
  const { data } = await api.post<{ lectura: StudentLectura | null }>("/student/lectura/start");
  return data.lectura;
}

export async function fetchExtraSession(groupId: string) {
  const { data } = await api.get<import("./types").ExtraSession>(`/teacher/groups/${groupId}/extra-session`);
  return data;
}

export async function updateGroupExtraSettings(groupId: string, payload: { released: boolean }) {
  const { data } = await api.put<import("./types").ExtraSession>(
    `/teacher/groups/${groupId}/extra-settings`,
    payload,
  );
  return data;
}

export async function resetExtraSession(groupId: string) {
  const { data } = await api.post<import("./types").ExtraSession>(`/teacher/groups/${groupId}/extra-reset`);
  return data;
}

export async function setExtraPaused(groupId: string, paused: boolean) {
  const { data } = await api.post<import("./types").ExtraSession>(`/teacher/groups/${groupId}/extra-pause`, {
    paused,
  });
  return data;
}

export async function chooseStudentExtraLeader(leaderId: string) {
  const { data } = await api.post<{ extra: import("./types").StudentExtra | null }>(
    "/student/extra/leader",
    { leaderId },
  );
  return data.extra;
}

export async function startStudentExtraTimer() {
  const { data } = await api.post<{ extra: import("./types").StudentExtra | null }>("/student/extra/start");
  return data.extra;
}

export async function addExtraNote(
  groupId: string,
  payload: { teamKey: string; code: string; label?: string; points?: number; studentId?: string | null },
) {
  const { data } = await api.post<import("./types").ExtraSession>(
    `/teacher/groups/${groupId}/extra-note`,
    payload,
  );
  return data;
}

export async function removeExtraNote(groupId: string, payload: { teamKey: string; noteId: string }) {
  const { data } = await api.post<import("./types").ExtraSession>(
    `/teacher/groups/${groupId}/extra-note-remove`,
    payload,
  );
  return data;
}

function missingImproRoute(error: unknown) {
  if (!axios.isAxiosError(error) || error.response?.status !== 404) return false;
  const code = (error.response.data as { error?: string } | undefined)?.error;
  return code === "not_found";
}

async function projectTeamsForPopup(groupId: string) {
  try {
    const extra = await fetchExtraSession(groupId);
    if (extra.teams.length > 0) return extra;
  } catch (error) {
    if (!missingImproRoute(error) && axios.isAxiosError(error) && error.response?.status !== 404) {
      throw error;
    }
  }
  const design = await fetchInterfaceSession(groupId);
  return interfaceSessionAsExtra(design);
}

async function savePopupState(groupId: string, state: PopupLiveState) {
  const comms = await fetchTeacherComms();
  const previous = comms.announcements.filter(
    (item) => item.title === POPUP_ANNOUNCEMENT_TITLE && item.groupId === groupId,
  );
  await Promise.all(previous.map((item) => deleteAnnouncement(item.id)));
  await createAnnouncement({
    title: POPUP_ANNOUNCEMENT_TITLE,
    body: serializePopupState(state),
    groupId,
  });
}

async function popupSession(groupId: string, mutate?: (state: PopupLiveState) => PopupLiveState) {
  const [base, comms] = await Promise.all([projectTeamsForPopup(groupId), fetchTeacherComms()]);
  const current = popupStateFromAnnouncements(comms.announcements, groupId);
  const next = withTeamNames(mutate ? mutate(current) : current, base.teams);
  if (mutate) await savePopupState(groupId, next);
  return improSessionFromProjectTeams(base, next, true);
}

async function writePopupGrades(groupId: string, session: import("./types").ImproSession, teamKey?: string) {
  const rows = popupGradeRows(session, teamKey);
  if (rows.length === 0) return;
  const activities = await fetchActivities(groupId);
  let activity = activities.find((item) => item.name === POPUP_GRADE_NAME);
  if (!activity) {
    const now = new Date();
    const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    activity = await createActivity({
      groupId,
      date,
      name: POPUP_GRADE_NAME,
      maxPoints: IMPRO_FIRMAS_MAX,
    });
  }
  await saveGradesBatch(
    groupId,
    rows.map((row) => ({ activityId: activity.id, studentId: row.studentId, points: row.points })),
  );
}

export async function fetchImproSession(groupId: string) {
  try {
    const { data } = await api.get<import("./types").ImproSession>(`/teacher/groups/${groupId}/impro-session`);
    return data;
  } catch (error) {
    if (!missingImproRoute(error)) throw error;
    return popupSession(groupId);
  }
}

export async function updateGroupImproSettings(groupId: string, payload: { released: boolean }) {
  try {
    const { data } = await api.put<import("./types").ImproSession>(
      `/teacher/groups/${groupId}/impro-settings`,
      payload,
    );
    return data;
  } catch (error) {
    if (!missingImproRoute(error)) throw error;
    return popupSession(groupId, (state) => ({ ...state, released: payload.released }));
  }
}

export async function startImproTimers(groupId: string) {
  try {
    const { data } = await api.post<import("./types").ImproSession>(`/teacher/groups/${groupId}/impro-start`);
    return data;
  } catch (error) {
    if (!missingImproRoute(error)) throw error;
    return popupSession(groupId, (state) => ({
      ...state,
      released: true,
      pausedAt: null,
      startedAt: state.startedAt ?? new Date().toISOString(),
    }));
  }
}

export async function resetImproSession(groupId: string) {
  try {
    const { data } = await api.post<import("./types").ImproSession>(`/teacher/groups/${groupId}/impro-reset`);
    return data;
  } catch (error) {
    if (!missingImproRoute(error)) throw error;
    return popupSession(groupId, (state) => ({ ...state, startedAt: null, pausedAt: null }));
  }
}

export async function setImproPaused(groupId: string, paused: boolean) {
  try {
    const { data } = await api.post<import("./types").ImproSession>(`/teacher/groups/${groupId}/impro-pause`, {
      paused,
    });
    return data;
  } catch (error) {
    if (!missingImproRoute(error)) throw error;
    return popupSession(groupId, (state) => {
      if (paused) return { ...state, pausedAt: state.pausedAt ?? new Date().toISOString() };
      if (!state.pausedAt || !state.startedAt) return { ...state, pausedAt: null };
      const pauseMs = Math.max(0, Date.now() - new Date(state.pausedAt).getTime());
      return {
        ...state,
        pausedAt: null,
        startedAt: new Date(new Date(state.startedAt).getTime() + pauseMs).toISOString(),
      };
    });
  }
}

export async function chooseStudentImproLeader(leaderId: string) {
  const { data } = await api.post<{ impro: import("./types").StudentImpro | null }>("/student/impro/leader", {
    leaderId,
  });
  return data.impro;
}

export async function startStudentImproTimer() {
  const { data } = await api.post<{ impro: import("./types").StudentImpro | null }>("/student/impro/start");
  return data.impro;
}

export async function addImproNote(
  groupId: string,
  payload: { teamKey: string; code: string; label?: string; points?: number; studentId?: string | null },
) {
  try {
    const { data } = await api.post<import("./types").ImproSession>(`/teacher/groups/${groupId}/impro-note`, payload);
    return data;
  } catch (error) {
    if (!missingImproRoute(error)) throw error;
    const base = await projectTeamsForPopup(groupId);
    const team = base.teams.find((item) => item.key === payload.teamKey);
    if (!team) throw new Error("No encontré ese equipo de proyecto.");
    const note = noteFromPreset(payload.code, team, payload.studentId);
    if (payload.label) note.label = payload.label;
    if (payload.points != null) note.points = payload.points;
    return popupSession(groupId, (state) => ({
      ...state,
      notes: {
        ...state.notes,
        [payload.teamKey]: [...(state.notes[payload.teamKey] ?? []), note],
      },
    }));
  }
}

export async function removeImproNote(groupId: string, payload: { teamKey: string; noteId: string }) {
  try {
    const { data } = await api.post<import("./types").ImproSession>(
      `/teacher/groups/${groupId}/impro-note-remove`,
      payload,
    );
    return data;
  } catch (error) {
    if (!missingImproRoute(error)) throw error;
    return popupSession(groupId, (state) => ({
      ...state,
      notes: {
        ...state.notes,
        [payload.teamKey]: (state.notes[payload.teamKey] ?? []).filter((note) => note.id !== payload.noteId),
      },
    }));
  }
}

export async function applyImproFirmas(groupId: string, teamKey?: string) {
  try {
    const { data } = await api.post<import("./types").ImproSession>(
      `/teacher/groups/${groupId}/impro-award`,
      teamKey ? { teamKey } : {},
    );
    return data;
  } catch (error) {
    if (!missingImproRoute(error)) throw error;
    const preview = await popupSession(groupId);
    const keys = teamKey ? [teamKey] : preview.teams.map((team) => team.key);
    if (teamKey && !preview.teams.some((team) => team.key === teamKey)) {
      throw new Error("No encontré ese equipo de proyecto.");
    }
    const saved = await popupSession(groupId, (state) => ({
      ...state,
      released: true,
      awarded: [...new Set([...state.awarded, ...keys])],
    }));
    await writePopupGrades(groupId, saved, teamKey);
    return saved;
  }
}

async function saveMaquinaState(groupId: string, state: MaquinaLiveState) {
  const comms = await fetchTeacherComms();
  const previous = comms.announcements.filter(
    (item) => item.title === MAQUINA_ANNOUNCEMENT_TITLE && item.groupId === groupId,
  );
  const fresh = maquinaStateFromAnnouncements(comms.announcements, groupId);
  const merged: MaquinaLiveState = { ...state };
  if (!merged.startedAt && fresh.startedAt && !merged.resetClock) {
    merged.startedAt = fresh.startedAt;
    merged.pausedAt = merged.pausedAt ?? fresh.pausedAt;
  }
  const created = await createAnnouncement({
    title: MAQUINA_ANNOUNCEMENT_TITLE,
    body: serializeMaquinaState(merged),
    groupId,
  });
  await Promise.all(previous.filter((item) => item.id !== created.id).map((item) => deleteAnnouncement(item.id)));
  return merged;
}

async function maquinaSession(groupId: string, mutate?: (state: MaquinaLiveState) => MaquinaLiveState) {
  const [base, comms] = await Promise.all([projectTeamsForPopup(groupId), fetchTeacherComms()]);
  const current = maquinaStateFromAnnouncements(comms.announcements, groupId);
  const next = withMaquinaTeamNames(mutate ? mutate(current) : current, base.teams);
  const saved = mutate ? await saveMaquinaState(groupId, next) : next;
  return maquinaSessionFromProjectTeams(base, saved);
}

async function writeMaquinaGrades(groupId: string, session: import("./types").ImproSession, teamKey?: string) {
  const rows = maquinaGradeRows(session, teamKey);
  if (rows.length === 0) return;
  const activities = await fetchActivities(groupId);
  let activity = activities.find((item) => item.name === MAQUINA_ACTIVITY_NAME);
  if (!activity) {
    const now = new Date();
    const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    activity = await createActivity({
      groupId,
      date,
      name: MAQUINA_ACTIVITY_NAME,
      maxPoints: MAQUINA_FIRMAS_MAX,
    });
  }
  await saveGradesBatch(
    groupId,
    rows.map((row) => ({ activityId: activity.id, studentId: row.studentId, points: row.points })),
  );
}

export async function fetchMaquinaSession(groupId: string) {
  return maquinaSession(groupId);
}

export async function updateMaquinaReleased(groupId: string, released: boolean) {
  return maquinaSession(groupId, (state) => ({ ...state, released }));
}

export async function startMaquinaTimers(groupId: string) {
  return maquinaSession(groupId, (state) => ({
    ...state,
    released: true,
    pausedAt: null,
    startedAt: state.startedAt ?? new Date().toISOString(),
    resetClock: false,
  }));
}

export async function restoreMaquinaElapsed(groupId: string, elapsedMinutes: number) {
  const elapsedMs = Math.max(0, Math.round(elapsedMinutes * 60 * 1000));
  return maquinaSession(groupId, (state) => ({
    ...state,
    released: true,
    pausedAt: null,
    resetClock: false,
    startedAt: new Date(Date.now() - elapsedMs).toISOString(),
  }));
}

export async function resetMaquinaSession(groupId: string) {
  return maquinaSession(groupId, (state) => ({ ...state, startedAt: null, pausedAt: null, resetClock: true }));
}

export async function setMaquinaPaused(groupId: string, paused: boolean) {
  return maquinaSession(groupId, (state) => {
    if (paused) return { ...state, pausedAt: state.pausedAt ?? new Date().toISOString() };
    if (!state.pausedAt || !state.startedAt) return { ...state, pausedAt: null };
    const pauseMs = Math.max(0, Date.now() - new Date(state.pausedAt).getTime());
    return {
      ...state,
      pausedAt: null,
      startedAt: new Date(new Date(state.startedAt).getTime() + pauseMs).toISOString(),
    };
  });
}

export async function addMaquinaNote(
  groupId: string,
  payload: { teamKey: string; code: string; label?: string; points?: number },
) {
  const base = await projectTeamsForPopup(groupId);
  const team = base.teams.find((item) => item.key === payload.teamKey);
  if (!team) throw new Error("No encontré ese equipo de proyecto.");
  const custom =
    payload.code === "custom" && payload.label && payload.points != null
      ? { label: payload.label, points: payload.points }
      : undefined;
  const note = maquinaNote(payload.code, custom);
  return maquinaSession(groupId, (state) => ({
    ...state,
    notes: {
      ...state.notes,
      [payload.teamKey]: [...(state.notes[payload.teamKey] ?? []), note],
    },
  }));
}

export async function removeMaquinaNote(groupId: string, payload: { teamKey: string; noteId: string }) {
  return maquinaSession(groupId, (state) => ({
    ...state,
    notes: {
      ...state.notes,
      [payload.teamKey]: (state.notes[payload.teamKey] ?? []).filter((note) => note.id !== payload.noteId),
    },
  }));
}

async function saveTkinterGitState(groupId: string, state: TkinterGitLiveState) {
  const comms = await fetchTeacherComms();
  const previous = comms.announcements.filter((item) => item.title === TKINTER_GIT_TITULO && item.groupId === groupId);
  const created = await createAnnouncement({
    title: TKINTER_GIT_TITULO,
    body: serializeTkinterGitState(state),
    groupId,
  });
  await Promise.all(previous.filter((item) => item.id !== created.id).map((item) => deleteAnnouncement(item.id)));
  return state;
}

async function tkinterGitSession(groupId: string, mutate?: (state: TkinterGitLiveState) => TkinterGitLiveState) {
  const [base, comms] = await Promise.all([projectTeamsForPopup(groupId), fetchTeacherComms()]);
  const current = tkinterGitStateFromAnnouncements(comms.announcements, groupId);
  const next = mutate ? mutate(current) : current;
  const saved = mutate ? await saveTkinterGitState(groupId, next) : next;
  return tkinterGitSessionFromTeams(base, saved);
}

export async function fetchTkinterGitSession(groupId: string) {
  return tkinterGitSession(groupId);
}

export async function updateTkinterGitReleased(groupId: string, released: boolean) {
  return tkinterGitSession(groupId, (state) => ({ ...state, released }));
}

export async function startTkinterGitTimer(groupId: string) {
  return tkinterGitSession(groupId, (state) => ({
    ...state,
    pausedAt: null,
    startedAt: state.startedAt ?? new Date().toISOString(),
    resetClock: false,
  }));
}

export async function setTkinterGitPaused(groupId: string, paused: boolean) {
  return tkinterGitSession(groupId, (state) => {
    if (paused) return { ...state, pausedAt: state.pausedAt ?? new Date().toISOString() };
    if (!state.pausedAt || !state.startedAt) return { ...state, pausedAt: null };
    const pauseMs = Math.max(0, Date.now() - new Date(state.pausedAt).getTime());
    return {
      ...state,
      pausedAt: null,
      startedAt: new Date(new Date(state.startedAt).getTime() + pauseMs).toISOString(),
    };
  });
}

export async function resetTkinterGitTimer(groupId: string) {
  return tkinterGitSession(groupId, (state) => ({ ...state, startedAt: null, pausedAt: null, resetClock: true }));
}

export async function restoreTkinterGitElapsed(groupId: string, elapsedMinutes: number) {
  const elapsedMs = Math.max(0, Math.round(elapsedMinutes * 60 * 1000));
  return tkinterGitSession(groupId, (state) => ({
    ...state,
    pausedAt: null,
    resetClock: false,
    startedAt: new Date(Date.now() - elapsedMs).toISOString(),
  }));
}

export async function addTkinterGitNote(
  groupId: string,
  payload: { teamKey: string; code: string; label?: string; points?: number },
) {
  const base = await projectTeamsForPopup(groupId);
  const team = base.teams.find((item) => item.key === payload.teamKey);
  if (!team) throw new Error("No encontré ese equipo de proyecto.");
  const custom =
    payload.code === "custom" && payload.label && payload.points != null
      ? { label: payload.label, points: payload.points }
      : undefined;
  const note = tkinterGitNote(payload.code, custom);
  return tkinterGitSession(groupId, (state) => ({
    ...state,
    notes: {
      ...state.notes,
      [payload.teamKey]: [...(state.notes[payload.teamKey] ?? []), note],
    },
  }));
}

export async function removeTkinterGitNote(groupId: string, payload: { teamKey: string; noteId: string }) {
  return tkinterGitSession(groupId, (state) => ({
    ...state,
    notes: {
      ...state.notes,
      [payload.teamKey]: (state.notes[payload.teamKey] ?? []).filter((note) => note.id !== payload.noteId),
    },
  }));
}

export async function applyTkinterGitFirmas(groupId: string, teamKey?: string) {
  const preview = await tkinterGitSession(groupId);
  const keys = teamKey ? [teamKey] : preview.teams.map((team) => team.key);
  if (teamKey && !preview.teams.some((team) => team.key === teamKey)) {
    throw new Error("No encontré ese equipo de proyecto.");
  }
  const saved = await tkinterGitSession(groupId, (state) => ({
    ...state,
    awarded: [...new Set([...state.awarded, ...keys])],
  }));
  const rows = tkinterGitGradeRows(saved, teamKey);
  if (rows.length > 0) {
    const activities = await fetchActivities(groupId);
    let activity = activities.find((item) => item.name === TKINTER_GIT_TITULO);
    if (!activity) {
      const now = new Date();
      const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
      activity = await createActivity({ groupId, date, name: TKINTER_GIT_TITULO, maxPoints: TKINTER_GIT_FIRMAS });
    }
    await saveGradesBatch(
      groupId,
      rows.map((row) => ({ activityId: activity.id, studentId: row.studentId, points: row.points })),
    );
  }
  return saved;
}

export async function applyMaquinaFirmas(groupId: string, teamKey?: string) {
  const preview = await maquinaSession(groupId);
  const keys = teamKey ? [teamKey] : preview.teams.map((team) => team.key);
  if (teamKey && !preview.teams.some((team) => team.key === teamKey)) {
    throw new Error("No encontré ese equipo de proyecto.");
  }
  const saved = await maquinaSession(groupId, (state) => ({
    ...state,
    released: true,
    awarded: [...new Set([...state.awarded, ...keys])],
  }));
  await writeMaquinaGrades(groupId, saved, teamKey);
  return saved;
}

export async function applyExtraFirmas(groupId: string, teamKey?: string) {
  const { data } = await api.post<import("./types").ExtraSession>(
    `/teacher/groups/${groupId}/extra-award`,
    teamKey ? { teamKey } : {},
  );
  return data;
}

export async function fetchTorreSession(groupId: string) {
  const { data } = await api.get<TorreSession>(`/teacher/groups/${groupId}/torre-session`);
  return data;
}

export async function updateGroupCompilerSettings(groupId: string, payload: { released: boolean }) {
  const { data } = await api.put<{ groupId: string; code: string; compilerReleased: boolean }>(
    `/teacher/groups/${groupId}/compiler-settings`,
    payload,
  );
  return data;
}

export async function updateGroupTorreSettings(groupId: string, payload: { released: boolean }) {
  const { data } = await api.put<TorreSession>(`/teacher/groups/${groupId}/torre-settings`, payload);
  return data;
}

export async function resetTorreSession(groupId: string) {
  const { data } = await api.post<TorreSession>(`/teacher/groups/${groupId}/torre-reset`);
  return data;
}

export async function setTorrePaused(groupId: string, paused: boolean) {
  const { data } = await api.post<TorreSession>(`/teacher/groups/${groupId}/torre-pause`, { paused });
  return data;
}

export async function chooseStudentTorreLeader(leaderId: string) {
  const { data } = await api.post<{ torre: StudentTorre | null }>("/student/torre/leader", { leaderId });
  return data.torre;
}

export async function startStudentTorreTimer() {
  const { data } = await api.post<{ torre: StudentTorre | null }>("/student/torre/start");
  return data.torre;
}

export async function fetchAvionSession(groupId: string) {
  const { data } = await api.get<AvionSession>(`/teacher/groups/${groupId}/avion-session`);
  return data;
}

export async function updateGroupAvionSettings(groupId: string, payload: { released: boolean }) {
  const { data } = await api.put<AvionSession>(`/teacher/groups/${groupId}/avion-settings`, payload);
  return data;
}

export async function resetAvionSession(groupId: string) {
  const { data } = await api.post<AvionSession>(`/teacher/groups/${groupId}/avion-reset`);
  return data;
}

export async function setAvionPaused(groupId: string, paused: boolean) {
  const { data } = await api.post<AvionSession>(`/teacher/groups/${groupId}/avion-pause`, { paused });
  return data;
}

export async function saveAvionTeams(
  groupId: string,
  teams: Array<{ key: string; memberIds: string[] }>,
) {
  const { data } = await api.put<AvionSession>(`/teacher/groups/${groupId}/avion-teams`, { teams });
  return data;
}

export async function resetAvionTeamsToSeating(groupId: string) {
  const { data } = await api.post<AvionSession>(`/teacher/groups/${groupId}/avion-teams/seating`);
  return data;
}

export async function setAvionMarcha(groupId: string, released: boolean) {
  const { data } = await api.post<AvionSession>(`/teacher/groups/${groupId}/avion-marcha`, { released });
  return data;
}

export async function saveAvionMarchaPairs(
  groupId: string,
  pairs: Array<{ a: string; b: string }>,
) {
  const { data } = await api.put<AvionSession>(`/teacher/groups/${groupId}/avion-marcha-pairs`, { pairs });
  return data;
}

export async function chooseStudentAvionLeader(leaderId: string) {
  const { data } = await api.post<{ avion: StudentAvion | null }>("/student/avion/leader", { leaderId });
  return data.avion;
}

async function saveBasedatosState(groupId: string, state: BasedatosLiveState) {
  const comms = await fetchTeacherComms();
  const previous = comms.announcements.filter(
    (item) => item.title === BASEDATOS_ANNOUNCEMENT_TITLE && item.groupId === groupId,
  );
  const created = await createAnnouncement({
    title: BASEDATOS_ANNOUNCEMENT_TITLE,
    body: serializeBasedatosState(state),
    groupId,
  });
  await Promise.all(previous.filter((item) => item.id !== created.id).map((item) => deleteAnnouncement(item.id)));
  return state;
}

async function basedatosSession(groupId: string, mutate?: (state: BasedatosLiveState) => BasedatosLiveState) {
  const [base, comms] = await Promise.all([projectTeamsForPopup(groupId), fetchTeacherComms()]);
  const current = withBasedatosTeamNames(basedatosStateFromAnnouncements(comms.announcements, groupId), base.teams);
  const next = mutate ? withBasedatosTeamNames(mutate(current), base.teams) : current;
  if (mutate) await saveBasedatosState(groupId, next);
  return basedatosSessionFromTeams(base, next);
}

function todayIso() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

async function ensureBasedatosActivity(groupId: string) {
  const activities = await fetchActivities(groupId);
  const today = todayIso();
  const activity = activities.find((item) => item.name === BASEDATOS_ACTIVITY_NAME);
  if (!activity) {
    return createActivity({
      groupId,
      date: today,
      name: BASEDATOS_ACTIVITY_NAME,
      maxPoints: BASEDATOS_FIRMAS_MAX,
    });
  }
  const date = activity.date.slice(0, 10);
  if (activity.maxPoints !== BASEDATOS_FIRMAS_MAX || date !== today) {
    return updateActivity(activity.id, {
      date: today,
      name: BASEDATOS_ACTIVITY_NAME,
      maxPoints: BASEDATOS_FIRMAS_MAX,
    });
  }
  return activity;
}

async function writeBasedatosGrades(groupId: string, session: import("./types").ImproSession, teamKey?: string) {
  const rows = basedatosGradeRows(session, teamKey);
  if (rows.length === 0) return;
  const activity = await ensureBasedatosActivity(groupId);
  await saveGradesBatch(
    groupId,
    rows.map((row) => ({ activityId: activity.id, studentId: row.studentId, points: row.points })),
  );
}

export async function fetchBasedatosSession(groupId: string) {
  return basedatosSession(groupId);
}

async function saveCrudState(groupId: string, state: CrudLiveState) {
  const comms = await fetchTeacherComms();
  const previous = comms.announcements.filter(
    (item) => isCrudAnnouncement(item.title) && item.groupId === groupId,
  );
  const created = await createAnnouncement({
    title: CRUD_ANNOUNCEMENT_TITLE,
    body: serializeCrudState(state),
    groupId,
  });
  await Promise.all(previous.filter((item) => item.id !== created.id).map((item) => deleteAnnouncement(item.id)));
  return state;
}

export async function fetchCrudSession(groupId: string) {
  const comms = await fetchTeacherComms();
  return crudStateFromAnnouncements(comms.announcements, groupId);
}

export async function releaseCrudSession(groupId: string) {
  const current = await fetchCrudSession(groupId);
  return saveCrudState(groupId, { ...current, v: 1, released: true });
}

export async function hideCrudSession(groupId: string) {
  const current = await fetchCrudSession(groupId);
  return saveCrudState(groupId, { ...current, v: 1, released: false });
}

async function syncCrudNoteGrades(groupId: string, teamKey: string) {
  const [comms, deliveries, activities, base] = await Promise.all([
    fetchTeacherComms(),
    fetchTeacherCrudDeliveries(groupId),
    fetchActivities(groupId),
    projectTeamsForPopup(groupId),
  ]);
  if (!deliveries.deliveries.some((item) => item.teamKey === teamKey)) return;
  const activity = activities.find((item) => item.name === "CRUDS BD" || item.name === "TEST");
  const team = base.teams.find((item) => item.key === teamKey);
  if (!activity || !team) return;
  const notes = crudStateFromAnnouncements(comms.announcements, groupId).notes[teamKey] ?? [];
  await saveGradesBatch(
    groupId,
    team.members.map((member) => ({
      activityId: activity.id,
      studentId: member.studentId,
      points: crudPuntosDe(notes, member.studentId),
    })),
  );
}

export async function addCrudNote(
  groupId: string,
  payload: { teamKey: string; code: string; label?: string; points?: number; studentId?: string | null },
) {
  const base = await projectTeamsForPopup(groupId);
  const team = base.teams.find((item) => item.key === payload.teamKey);
  if (!team) throw new Error("No encontré ese equipo de proyecto.");
  const member = payload.studentId ? team.members.find((item) => item.studentId === payload.studentId) : null;
  if (payload.studentId && !member) throw new Error("Esa persona no está en el equipo.");
  const custom =
    payload.code === "custom" && payload.label && payload.points != null
      ? { label: payload.label, points: payload.points }
      : undefined;
  const note = crudNote(payload.code, member, custom);
  const current = await fetchCrudSession(groupId);
  const saved = await saveCrudState(groupId, {
    ...current,
    notes: {
      ...current.notes,
      [payload.teamKey]: [...(current.notes[payload.teamKey] ?? []), note],
    },
  });
  await syncCrudNoteGrades(groupId, payload.teamKey);
  return saved;
}

async function saveSqlScrumState(groupId: string, key: SqlScrumKey, notes: import("./sqlScrumLive").SqlScrumLiveState["notes"]) {
  const title = sqlScrumTitle(key);
  const comms = await fetchTeacherComms();
  const previous = comms.announcements.filter((item) => item.title === title && item.groupId === groupId);
  const created = await createAnnouncement({
    title,
    body: serializeSqlScrumState(key, { v: 1, notes }),
    groupId,
  });
  await Promise.all(previous.filter((item) => item.id !== created.id).map((item) => deleteAnnouncement(item.id)));
}

async function syncSqlScrumGrades(groupId: string, key: SqlScrumKey, teamKey: string) {
  const [comms, deliveries, activities, base] = await Promise.all([
    fetchTeacherComms(),
    fetchTeacherSqlDeliveries(groupId, key),
    fetchActivities(groupId),
    projectTeamsForPopup(groupId),
  ]);
  if (!deliveries.deliveries.some((item) => item.teamKey === teamKey)) return;
  const title = sqlScrumTitle(key);
  const activity = activities.find((item) => item.name === title);
  const team = base.teams.find((item) => item.key === teamKey);
  if (!activity || !team) return;
  const notes = sqlScrumStateFromAnnouncements(comms.announcements, key, groupId).notes[teamKey] ?? [];
  await saveGradesBatch(
    groupId,
    team.members.map((member) => ({
      activityId: activity.id,
      studentId: member.studentId,
      points: sqlScrumPuntosDe(notes, member.studentId),
    })),
  );
}

export async function addSqlScrumNote(
  groupId: string,
  key: SqlScrumKey,
  payload: { teamKey: string; code: string; label?: string; points?: number; studentId?: string | null },
) {
  const base = await projectTeamsForPopup(groupId);
  const team = base.teams.find((item) => item.key === payload.teamKey);
  if (!team) throw new Error("No encontré ese equipo de proyecto.");
  const member = payload.studentId ? team.members.find((item) => item.studentId === payload.studentId) : null;
  if (payload.studentId && !member) throw new Error("Esa persona no está en el equipo.");
  const custom =
    payload.code === "custom" && payload.label && payload.points != null
      ? { label: payload.label, points: payload.points }
      : undefined;
  const note = sqlScrumNote(payload.code, member, custom);
  const comms = await fetchTeacherComms();
  const current = sqlScrumStateFromAnnouncements(comms.announcements, key, groupId);
  const notes = {
    ...current.notes,
    [payload.teamKey]: [...(current.notes[payload.teamKey] ?? []), note],
  };
  await saveSqlScrumState(groupId, key, notes);
  await syncSqlScrumGrades(groupId, key, payload.teamKey);
  return { v: 1 as const, notes };
}

export async function removeSqlScrumNote(
  groupId: string,
  key: SqlScrumKey,
  payload: { teamKey: string; noteId: string },
) {
  const comms = await fetchTeacherComms();
  const current = sqlScrumStateFromAnnouncements(comms.announcements, key, groupId);
  const notes = {
    ...current.notes,
    [payload.teamKey]: (current.notes[payload.teamKey] ?? []).filter((note) => note.id !== payload.noteId),
  };
  await saveSqlScrumState(groupId, key, notes);
  await syncSqlScrumGrades(groupId, key, payload.teamKey);
  return { v: 1 as const, notes };
}

export type SqlScrumDeliveryFile = {
  teamKey: string;
  teamName: string;
  fileName: string;
  sizeBytes: number;
  uploadedAt: string;
  uploadedByName: string;
};

export async function fetchStudentSqlDelivery(key: SqlScrumKey) {
  const { data } = await api.get<{
    allowed: boolean;
    teamKey: string;
    teamName: string;
    uploadOpen: boolean;
    uploadText: string;
    delivery: SqlScrumDeliveryFile | null;
  }>(`/student/sql-scrum/${key}/delivery`);
  return data;
}

export async function uploadSqlPdf(key: SqlScrumKey, file: File) {
  const form = new FormData();
  form.append("file", file);
  form.append("completo", "si");
  const { data } = await api.post<{ delivery: SqlScrumDeliveryFile }>(`/student/sql-scrum/${key}/delivery`, form, {
    timeout: 120_000,
  });
  return data.delivery;
}

export async function fetchTeacherSqlDeliveries(groupId: string, key: SqlScrumKey) {
  const { data } = await api.get<{
    groupCode: string;
    teams: Array<{
      key: string;
      name: string;
      members: Array<{ id: string; displayName: string; listNumber: number | null }>;
    }>;
    deliveries: SqlScrumDeliveryFile[];
  }>(`/teacher/groups/${groupId}/sql-scrum/${key}/deliveries`);
  return data;
}

export async function fetchStudentTkinterGit() {
  const { data } = await api.get<import("./tkinterGit").TkinterGitResponse>("/student/tkinter-git");
  return data;
}

export async function fetchStudentTkinterGitDelivery() {
  const { data } = await api.get<{
    released: boolean;
    teamKey: string;
    teamName: string;
    repoUrl: string | null;
    delivery: { teamKey: string; teamName: string; fileName: string; sizeBytes: number; uploadedAt: string; uploadedByName: string } | null;
  }>("/student/tkinter-git/delivery");
  return data;
}

export async function saveTkinterGitRepo(url: string) {
  const { data } = await api.post<{ repoUrl: string }>("/student/tkinter-git/repo", { url });
  return data.repoUrl;
}

export async function uploadTkinterGitPdf(file: File) {
  const form = new FormData();
  form.append("file", file);
  form.append("completo", "si");
  const { data } = await api.post<{ delivery: { fileName: string; uploadedByName: string } }>("/student/tkinter-git/delivery", form);
  return data.delivery;
}

export async function fetchTeacherTkinterGitDeliveries(groupId: string) {
  const { data } = await api.get<{
    deliveries: Array<{ teamKey: string; teamName: string; fileName: string; sizeBytes: number; uploadedAt: string; uploadedByName: string }>;
    links: Record<string, string>;
  }>(`/teacher/groups/${groupId}/tkinter-git/deliveries`);
  return data;
}

export async function downloadTkinterGitPdf(groupId: string, teamKey: string, fileName: string) {
  await downloadTeacherBlob(`/teacher/groups/${groupId}/tkinter-git/${encodeURIComponent(teamKey)}/file`, fileName);
}

export type RepoProyectoStudent = {
  preview?: boolean;
  groupCode: string;
  teamKey: string;
  teamName: string;
  isLeader: boolean;
  hasLeader: boolean;
  members: Array<{ id: string; displayName: string; isLeader: boolean }>;
  startedAt: string | null;
  endsAt: string | null;
  link: string | null;
  leaderNotes: import("./repoProyecto").RepoLeaderNote[];
  delivery: { fileName: string; sizeBytes: number; uploadedAt: string; uploadedByName: string } | null;
};

export async function fetchStudentRepoProyecto() {
  const { data } = await api.get<RepoProyectoStudent>("/student/repo-proyecto");
  return data;
}

export async function startRepoProyectoClock() {
  const { data } = await api.post<{ startedAt: string; endsAt: string }>("/student/repo-proyecto/start");
  return data;
}

export async function saveRepoProyectoLink(url: string) {
  const { data } = await api.post<{ link: string }>("/student/repo-proyecto/repo", { url });
  return data.link;
}

export async function addRepoLeaderNote(payload: { studentId: string; code: string; comment?: string }) {
  await api.post("/student/repo-proyecto/leader-notes", payload);
}

export async function removeRepoLeaderNote(noteId: string) {
  await api.post("/student/repo-proyecto/leader-notes/remove", { noteId });
}

export async function uploadRepoProyectoPdf(file: File) {
  const form = new FormData();
  form.append("file", file);
  form.append("completo", "si");
  const { data } = await api.post<{ delivery: { fileName: string; uploadedByName: string } }>(
    "/student/repo-proyecto/delivery",
    form,
    { timeout: 120_000 },
  );
  return data.delivery;
}

export type RepoProyectoTeacher = {
  groupCode: string;
  teams: Array<{
    teamKey: string;
    teamName: string;
    leaderId: string | null;
    startedAt: string | null;
    endsAt: string | null;
    link: string | null;
    notes: Array<{ id: string; code: string; label: string; points: number; studentId: string | null; studentName: string | null }>;
    leaderNotes: import("./repoProyecto").RepoLeaderNote[];
    members: Array<{ id: string; displayName: string; isLeader: boolean }>;
  }>;
  deliveries: Array<{ teamKey: string; teamName: string; fileName: string; sizeBytes: number; uploadedAt: string; uploadedByName: string }>;
};

export async function fetchTeacherRepoProyecto(groupId: string) {
  const { data } = await api.get<RepoProyectoTeacher>(`/teacher/groups/${groupId}/repo-proyecto`);
  return data;
}

export async function addRepoProyectoNote(
  groupId: string,
  payload: { teamKey: string; code?: string; label?: string; points?: number; studentId?: string; studentName?: string },
) {
  await api.post(`/teacher/groups/${groupId}/repo-proyecto/notes`, payload);
}

export async function removeRepoProyectoNote(groupId: string, payload: { teamKey: string; noteId: string }) {
  await api.post(`/teacher/groups/${groupId}/repo-proyecto/notes/remove`, payload);
}

export async function applyRepoProyectoGrades(groupId: string, teamKey?: string) {
  await api.post(`/teacher/groups/${groupId}/repo-proyecto/grades`, teamKey ? { teamKey } : {});
}

export async function downloadRepoProyectoPdf(groupId: string, teamKey: string, fileName: string) {
  await downloadTeacherBlob(`/teacher/groups/${groupId}/repo-proyecto/${encodeURIComponent(teamKey)}/file`, fileName);
}

export type GlosarioEnglish = { fileName: string; sizeBytes: number; uploadedAt: string; uploadedByName: string } | null;

export type GlosarioStudent = {
  preview?: boolean;
  groupCode: string;
  teamKey: string;
  teamName: string;
  delivery: { fileName: string; sizeBytes: number; uploadedAt: string; uploadedByName: string; points: number } | null;
  english?: GlosarioEnglish;
};

export async function fetchStudentGlosario() {
  const { data } = await api.get<GlosarioStudent>("/student/glosario");
  return data;
}

export async function uploadGlosarioPdf(file: File) {
  const form = new FormData();
  form.append("file", file);
  form.append("completo", "si");
  const { data } = await api.post<{ delivery: GlosarioStudent["delivery"] }>("/student/glosario/delivery", form, {
    timeout: 120_000,
  });
  return data.delivery;
}

export async function downloadStudentGlosarioPdf(fileName: string) {
  await downloadTeacherBlob("/student/glosario/file", fileName);
}

export async function uploadGlosarioEnglishPdf(file: File) {
  const form = new FormData();
  form.append("file", file);
  form.append("completo", "si");
  const { data } = await api.post<{ english: GlosarioEnglish }>("/student/glosario/english", form, {
    timeout: 120_000,
  });
  return data.english;
}

export async function downloadStudentGlosarioEnglishPdf(fileName: string) {
  await downloadTeacherBlob("/student/glosario/english/file", fileName);
}

export type ArbolArchivo = { fileName: string; sizeBytes: number; uploadedAt: string } | null;

export type ArbolStudent = {
  preview?: boolean;
  groupCode: string;
  released: boolean;
  text: string;
  updatedAt?: string | null;
  file: ArbolArchivo;
};

export type ArbolTeacherStudent = {
  id: string;
  displayName: string;
  text: string;
  updatedAt: string | null;
  file: ArbolArchivo;
};

export type ArbolTeacher = {
  groupCode: string;
  released: boolean;
  students: ArbolTeacherStudent[];
};

export async function fetchStudentArbol() {
  const { data } = await api.get<ArbolStudent>("/student/arbol-navidad");
  return data;
}

export async function saveStudentArbol(text: string) {
  const { data } = await api.post<{ text: string; updatedAt: string }>("/student/arbol-navidad", { text });
  return data;
}

export async function uploadStudentArbolPdf(file: File) {
  const form = new FormData();
  form.append("file", file, file.name || "propuesta-arbol.pdf");
  const { data } = await api.post<{ file: ArbolArchivo }>("/student/arbol-navidad/file", form, {
    timeout: 120_000,
    maxBodyLength: Infinity,
    maxContentLength: Infinity,
  });
  return data.file;
}

export async function downloadStudentArbolPdf(fileName: string) {
  await downloadTeacherBlob("/student/arbol-navidad/file", fileName);
}

export async function fetchTeacherArbol(groupId: string) {
  const { data } = await api.get<ArbolTeacher>(`/teacher/groups/${groupId}/arbol-navidad`);
  return data;
}

export async function setArbolReleased(groupId: string, released: boolean) {
  const { data } = await api.post<{ released: boolean }>(`/teacher/groups/${groupId}/arbol-navidad/release`, { released });
  return data;
}

export async function downloadTeacherArbolPdf(groupId: string, studentId: string, fileName: string) {
  await downloadTeacherBlob(`/teacher/groups/${groupId}/arbol-navidad/${studentId}/file`, fileName);
}

export type ReporteArchivo = { fileName: string; sizeBytes: number } | null;

export type ReporteMember = {
  id: string;
  displayName: string;
  isLeader: boolean;
  doing: string;
  observation: string;
  teacherNote?: string;
  file: ReporteArchivo;
};

export type ReporteDia = {
  commitsNote: string;
  commitsFile: ReporteArchivo;
  members: ReporteMember[];
};

export type ReporteStudent = {
  preview?: boolean;
  groupCode: string;
  open: boolean;
  today: string;
  days: string[];
  teamKey: string;
  teamName: string;
  isLeader: boolean;
  hasLeader: boolean;
  studentId?: string;
  members: Array<{ id: string; displayName: string; isLeader: boolean }>;
  reports: Record<string, ReporteDia>;
};

export async function fetchStudentReporte() {
  const { data } = await api.get<ReporteStudent>("/student/reporte-proyecto");
  return data;
}

export async function saveReporteDia(payload: {
  day: string;
  commitsNote: string;
  members: Array<{ studentId: string; doing: string; observation: string }>;
}) {
  await api.post("/student/reporte-proyecto", payload);
}

export async function uploadReporteArchivo(day: string, who: string, file: File) {
  const form = new FormData();
  form.append("day", day);
  form.append("who", who);
  form.append("file", file);
  const { data } = await api.post<{ file: { fileName: string; sizeBytes: number } }>("/student/reporte-proyecto/file", form);
  return data.file;
}

export async function downloadStudentReporteArchivo(day: string, who: string, fileName: string) {
  await downloadTeacherBlob(`/student/reporte-proyecto/file?day=${encodeURIComponent(day)}&who=${encodeURIComponent(who)}`, fileName);
}

export type ReporteTeacher = {
  groupCode: string;
  open: boolean;
  today: string;
  days: string[];
  teams: Array<{
    teamKey: string;
    teamName: string;
    leaderName: string | null;
    reports: Record<string, ReporteDia>;
  }>;
};

export async function fetchTeacherReporte(groupId: string) {
  const { data } = await api.get<ReporteTeacher>(`/teacher/groups/${groupId}/reporte-proyecto`);
  return data;
}

export async function saveTeacherReporteNote(groupId: string, payload: { teamKey: string; day: string; studentId: string; note: string }) {
  await api.post(`/teacher/groups/${groupId}/reporte-proyecto/note`, payload);
}

export async function downloadTeacherReporteArchivo(groupId: string, teamKey: string, day: string, who: string, fileName: string) {
  await downloadTeacherBlob(
    `/teacher/groups/${groupId}/reporte-proyecto/${encodeURIComponent(teamKey)}/file?day=${encodeURIComponent(day)}&who=${encodeURIComponent(who)}`,
    fileName,
  );
}

export type GlosarioNote = {
  id: string;
  code: string;
  label: string;
  points: number;
  studentId: string | null;
  studentName: string | null;
};

export type GlosarioTeacher = {
  groupCode: string;
  teams: Array<{
    teamKey: string;
    teamName: string;
    leaderName: string | null;
    notes: GlosarioNote[];
    members: Array<{ id: string; displayName: string; isLeader: boolean }>;
  }>;
  deliveries: Array<{ teamKey: string; teamName: string; fileName: string; sizeBytes: number; uploadedAt: string; uploadedByName: string; points: number }>;
  englishDeliveries?: Array<{ teamKey: string; teamName: string; fileName: string; sizeBytes: number; uploadedAt: string; uploadedByName: string }>;
};

export async function fetchTeacherGlosario(groupId: string) {
  const { data } = await api.get<GlosarioTeacher>(`/teacher/groups/${groupId}/glosario`);
  return data;
}

export async function downloadGlosarioPdf(groupId: string, teamKey: string, fileName: string) {
  await downloadTeacherBlob(`/teacher/groups/${groupId}/glosario/${encodeURIComponent(teamKey)}/file`, fileName);
}

export async function downloadGlosarioEnglishPdf(groupId: string, teamKey: string, fileName: string) {
  await downloadTeacherBlob(`/teacher/groups/${groupId}/glosario/${encodeURIComponent(teamKey)}/english`, fileName);
}

export async function addGlosarioNote(
  groupId: string,
  payload: { teamKey: string; code: string; studentId?: string; studentName?: string },
) {
  await api.post(`/teacher/groups/${groupId}/glosario/notes`, payload);
}

export async function removeGlosarioNote(groupId: string, payload: { teamKey: string; noteId: string }) {
  await api.post(`/teacher/groups/${groupId}/glosario/notes/remove`, payload);
}

export async function publishGlosarioGrade(groupId: string, teamKey: string) {
  await api.post(`/teacher/groups/${groupId}/glosario/grades`, { teamKey });
}

export type ChecklistSatEvaluation = {
  checked: string[];
  checkedCount: number;
  total: number;
  percent: number;
  suggested: number;
  score: number | null;
  effectiveScore: number | null;
  observations: string;
  dictamen: import("./checklistSat").ChecklistSatDictamen;
  published: boolean;
  updatedAt: string | null;
};

export type ProjectDeliveryLock = {
  locked: boolean;
  message: string;
  debtors: Array<{
    studentId: string;
    displayName: string;
    missing: Array<{ activityId: string; name: string; date: string }>;
  }>;
};

export type ChecklistSatStudent = {
  preview?: boolean;
  groupCode: string;
  teamKey: string;
  teamName: string;
  members?: Array<{ id: string; displayName: string; isLeader: boolean }>;
  maxPoints: number;
  total: number;
  deliveryLock?: ProjectDeliveryLock;
  evaluation: ChecklistSatEvaluation | null;
};

export async function fetchStudentChecklistSat() {
  const { data } = await api.get<ChecklistSatStudent>("/student/checklist-sat");
  return data;
}

export type ChecklistSatTeacher = {
  groupCode: string;
  maxPoints: number;
  total: number;
  teams: Array<{
    teamKey: string;
    teamName: string;
    leaderName: string | null;
    members: Array<{ id: string; displayName: string; isLeader: boolean }>;
    evaluation: ChecklistSatEvaluation;
    deliveryLock?: ProjectDeliveryLock;
  }>;
};

export async function fetchTeacherChecklistSat(groupId: string) {
  const { data } = await api.get<ChecklistSatTeacher>(`/teacher/groups/${groupId}/checklist-sat`);
  return data;
}

export async function saveTeacherChecklistSat(
  groupId: string,
  payload: {
    teamKey: string;
    checked: string[];
    observations?: string;
    dictamen?: import("./checklistSat").ChecklistSatDictamen;
    score?: number | null;
  },
) {
  const { data } = await api.post<{ ok: true; evaluation: ChecklistSatEvaluation }>(
    `/teacher/groups/${groupId}/checklist-sat`,
    payload,
  );
  return data.evaluation;
}

export async function publishTeacherChecklistSat(
  groupId: string,
  payload: { teamKey: string; score?: number | null },
) {
  const { data } = await api.post<{ ok: true; evaluation: ChecklistSatEvaluation }>(
    `/teacher/groups/${groupId}/checklist-sat/publish`,
    payload,
  );
  return data.evaluation;
}

export async function unpublishTeacherChecklistSat(groupId: string, teamKey: string) {
  const { data } = await api.post<{ ok: true; evaluation: ChecklistSatEvaluation }>(
    `/teacher/groups/${groupId}/checklist-sat/unpublish`,
    { teamKey },
  );
  return data.evaluation;
}

export type ProyectoFinalStudent = {
  preview?: boolean;
  groupCode: string;
  teamKey: string;
  teamName: string;
  isLeader: boolean;
  hasLeader: boolean;
  link: string | null;
  reviewsClosed: boolean;
  myScore: number | null;
  members: Array<{ id: string; displayName: string; isLeader: boolean }>;
  reviews: import("./proyectoFinal").ProyectoFinalReview[];
  scores: Record<string, number>;
  commitSnapshot: import("./proyectoFinal").ProyectoFinalCommitSnapshot | null;
  maxPoints: number;
  deliveryLock?: ProjectDeliveryLock;
  criteria?: { github: string; reporte: string };
};

export async function fetchStudentProyectoFinal() {
  const { data } = await api.get<ProyectoFinalStudent>("/student/proyecto-final");
  return data;
}

export async function saveProyectoFinalLink(url: string) {
  const { data } = await api.post<{ link: string }>("/student/proyecto-final/repo", { url });
  return data.link;
}

export type ProyectoFinalTeacher = {
  groupCode: string;
  maxPoints: number;
  criteria?: { github: string; reporte: string; publish?: string };
  teams: Array<{
    teamKey: string;
    teamName: string;
    leaderId: string | null;
    leaderName: string | null;
    link: string | null;
    reviewsClosed: boolean;
    reviews: import("./proyectoFinal").ProyectoFinalReview[];
    members: Array<{
      id: string;
      displayName: string;
      isLeader: boolean;
      score: number | null;
      scoreReasons?: string[];
    }>;
    commitSnapshot: import("./proyectoFinal").ProyectoFinalCommitSnapshot | null;
    reporte: import("./proyectoFinal").ProyectoFinalReporte;
    repoNotes?: {
      notes: Array<{ id: string; label: string; studentId: string | null; points: number }>;
      leaderNotes: Array<{ id: string; label: string; studentId: string; studentName: string }>;
    };
    deliveryLock?: ProjectDeliveryLock;
  }>;
};

export async function fetchTeacherProyectoFinal(groupId: string) {
  const { data } = await api.get<ProyectoFinalTeacher>(`/teacher/groups/${groupId}/proyecto-final`);
  return data;
}

export async function analyzeProyectoFinalCommits(groupId: string, teamKey: string) {
  const { data } = await api.post<{
    ok: true;
    commitSnapshot: import("./proyectoFinal").ProyectoFinalCommitSnapshot;
  }>(`/teacher/groups/${groupId}/proyecto-final/analyze`, { teamKey });
  return data.commitSnapshot;
}

export async function addProyectoFinalReview(
  groupId: string,
  payload: { teamKey: string; text: string; studentId?: string | null },
) {
  const { data } = await api.post<{ ok: true; review: import("./proyectoFinal").ProyectoFinalReview }>(
    `/teacher/groups/${groupId}/proyecto-final/review`,
    payload,
  );
  return data.review;
}

export async function saveProyectoFinalScores(
  groupId: string,
  payload: { teamKey: string; scores: Array<{ studentId: string; points: number }> },
) {
  const { data } = await api.post<{ ok: true; scores: Record<string, number> }>(
    `/teacher/groups/${groupId}/proyecto-final/scores`,
    payload,
  );
  return data.scores;
}

export async function closeProyectoFinalReviews(groupId: string, payload: { teamKey: string; closed: boolean }) {
  const { data } = await api.post<{ ok: true; reviewsClosed: boolean }>(
    `/teacher/groups/${groupId}/proyecto-final/close`,
    payload,
  );
  return data.reviewsClosed;
}

export async function suggestProyectoFinalScores(groupId: string, teamKey: string) {
  const { data } = await api.post<{
    ok: true;
    published: false;
    scores: Record<string, number>;
    reasons: Record<string, string[]>;
    commitSnapshot: import("./proyectoFinal").ProyectoFinalCommitSnapshot | null;
  }>(`/teacher/groups/${groupId}/proyecto-final/suggest`, { teamKey });
  return data;
}

export async function fetchTeacherTkinterGit(groupId: string) {
  const { data } = await api.get<import("./tkinterGit").TkinterGitResponse>(`/teacher/groups/${groupId}/tkinter-git`);
  return data;
}

export async function downloadSqlPdf(groupId: string, key: SqlScrumKey, teamKey: string, fileName: string) {
  await downloadTeacherBlob(
    `/teacher/groups/${groupId}/sql-scrum/${key}/${encodeURIComponent(teamKey)}/file`,
    fileName,
  );
}

export async function removeCrudNote(groupId: string, payload: { teamKey: string; noteId: string }) {
  const current = await fetchCrudSession(groupId);
  const saved = await saveCrudState(groupId, {
    ...current,
    notes: {
      ...current.notes,
      [payload.teamKey]: (current.notes[payload.teamKey] ?? []).filter((note) => note.id !== payload.noteId),
    },
  });
  await syncCrudNoteGrades(groupId, payload.teamKey);
  return saved;
}

export async function releaseBasedatosSession(groupId: string) {
  const session = await basedatosSession(groupId, (state) => ({ ...state, released: true }));
  await ensureBasedatosActivity(groupId);
  return session;
}

export type BasedatosDeliveryFile = {
  teamKey: string;
  teamName: string;
  fileName: string;
  sizeBytes: number;
  uploadedAt: string;
  uploadedByName: string;
};

export async function fetchStudentBasedatosDelivery() {
  const { data } = await api.get<{
    released: boolean;
    teamKey: string;
    teamName: string;
    uploadOpen: boolean;
    uploadText: string | null;
    delivery: BasedatosDeliveryFile | null;
  }>("/student/basedatos/delivery");
  return data;
}

export async function uploadBasedatosPdf(file: File) {
  const form = new FormData();
  form.append("file", file);
  form.append("completo", "si");
  const { data } = await api.post<{ delivery: BasedatosDeliveryFile }>("/student/basedatos/delivery", form);
  return data.delivery;
}

export async function fetchTeacherBasedatosDeliveries(groupId: string) {
  const { data } = await api.get<{ deliveries: BasedatosDeliveryFile[] }>(
    `/teacher/groups/${groupId}/basedatos/deliveries`,
  );
  return data.deliveries;
}

export async function downloadBasedatosPdf(groupId: string, teamKey: string, fileName: string) {
  await downloadTeacherBlob(
    `/teacher/groups/${groupId}/basedatos/deliveries/${encodeURIComponent(teamKey)}/file`,
    fileName,
  );
}

export type ExamDeliveryFile = {
  fileName: string;
  sizeBytes: number;
  uploadedAt: string;
};

export async function fetchStudentExamDelivery() {
  const { data } = await api.get<{
    allowed: boolean;
    uploadOpen: boolean;
    uploadText: string | null;
    delivery: ExamDeliveryFile | null;
  }>("/student/examen/delivery");
  return data;
}

export async function uploadExamPdf(file: File) {
  const form = new FormData();
  form.append("file", file);
  form.append("completo", "si");
  const { data } = await api.post<{ delivery: ExamDeliveryFile }>("/student/examen/delivery", form);
  return data.delivery;
}

export async function fetchTeacherExamDeliveries(groupId: string) {
  const { data } = await api.get<{
    groupCode: string;
    onlyGroup: string;
    uploadText: string;
    uploadOpen: boolean;
    deliveries: Array<ExamDeliveryFile & { studentId: string }>;
  }>(`/teacher/groups/${groupId}/examen/deliveries`);
  return data;
}

export async function downloadExamPdf(groupId: string, studentId: string, fileName: string) {
  await downloadTeacherBlob(
    `/teacher/groups/${groupId}/examen/${encodeURIComponent(studentId)}/file`,
    fileName,
  );
}

export type CrudDeliveryFile = {
  teamKey: string;
  teamName: string;
  fileName: string;
  sizeBytes: number;
  uploadedAt: string;
  uploadedByName: string;
};

export async function fetchStudentCrudDelivery() {
  const { data } = await api.get<{
    allowed: boolean;
    teamKey: string;
    teamName: string;
    delivery: CrudDeliveryFile | null;
  }>("/student/crud/delivery");
  return data;
}

export async function uploadCrudPdf(file: File) {
  const form = new FormData();
  form.append("file", file);
  form.append("completo", "si");
  const { data } = await api.post<{ delivery: CrudDeliveryFile }>("/student/crud/delivery", form);
  return data.delivery;
}

export async function fetchTeacherCrudDeliveries(groupId: string) {
  const { data } = await api.get<{
    groupCode: string;
    teams: Array<{
      key: string;
      name: string;
      members: Array<{ id: string; displayName: string; listNumber: number | null }>;
    }>;
    deliveries: CrudDeliveryFile[];
  }>(`/teacher/groups/${groupId}/crud/deliveries`);
  return data;
}

export async function downloadCrudPdf(groupId: string, teamKey: string, fileName: string) {
  await downloadTeacherBlob(
    `/teacher/groups/${groupId}/crud/${encodeURIComponent(teamKey)}/file`,
    fileName,
  );
}

export async function hideBasedatosSession(groupId: string) {
  return basedatosSession(groupId, (state) => ({ ...state, released: false }));
}

export async function addBasedatosNote(
  groupId: string,
  payload: { teamKey: string; code: string; label?: string; points?: number; studentId?: string | null },
) {
  const base = await projectTeamsForPopup(groupId);
  const team = base.teams.find((item) => item.key === payload.teamKey);
  if (!team) throw new Error("No encontré ese equipo de proyecto.");
  const member = payload.studentId ? team.members.find((item) => item.studentId === payload.studentId) : null;
  if (payload.studentId && !member) throw new Error("Esa persona no está en el equipo.");
  const custom =
    payload.code === "custom" && payload.label && payload.points != null
      ? { label: payload.label, points: payload.points }
      : undefined;
  const note = basedatosNote(payload.code, member, custom);
  return basedatosSession(groupId, (state) => ({
    ...state,
    notes: {
      ...state.notes,
      [payload.teamKey]: [...(state.notes[payload.teamKey] ?? []), note],
    },
  }));
}

export async function removeBasedatosNote(groupId: string, payload: { teamKey: string; noteId: string }) {
  return basedatosSession(groupId, (state) => ({
    ...state,
    notes: {
      ...state.notes,
      [payload.teamKey]: (state.notes[payload.teamKey] ?? []).filter((note) => note.id !== payload.noteId),
    },
  }));
}

export async function applyBasedatosFirmas(groupId: string, teamKey?: string) {
  const preview = await basedatosSession(groupId);
  const keys = teamKey ? [teamKey] : preview.teams.map((team) => team.key);
  if (teamKey && !preview.teams.some((team) => team.key === teamKey)) {
    throw new Error("No encontré ese equipo de proyecto.");
  }
  const saved = await basedatosSession(groupId, (state) => ({
    ...state,
    awarded: [...new Set([...state.awarded, ...keys])],
  }));
  await writeBasedatosGrades(groupId, saved, teamKey);
  return saved;
}

export async function startStudentAvionTimer() {
  const { data } = await api.post<{ avion: StudentAvion | null }>("/student/avion/start");
  return data.avion;
}

export async function fetchListasF1Preview(groupId: string) {
  const { data } = await api.get<ListasF1Preview>("/teacher/listas-f1/preview", {
    params: { groupId },
  });
  return data;
}

export async function downloadListasF1Excel() {
  await downloadTeacherBlob("/teacher/listas-f1.xlsx", "LISTAS F1_2026-2027.xlsx");
}

export async function saveGroupExamScores(
  groupId: string,
  scores: Array<{ studentId: string; examScore4: number | null }>,
) {
  const { data } = await api.put<{ saved: number; cleared: number }>(
    `/teacher/groups/${groupId}/exam-scores`,
    { scores },
  );
  return data;
}

export type GroupStudent = {
  id: string;
  controlNumber: string | null;
  listNumber: number | null;
  displayName: string;
  passwordSet: boolean;
  passwordLabel: string;
};

export async function fetchGroupRanking(groupId: string) {
  const { data } = await api.get<GroupRanking>(`/teacher/groups/${groupId}/ranking`);
  return data;
}

export async function fetchGroupWeeks(groupId: string) {
  const { data } = await api.get<GroupWeeks>(`/teacher/groups/${groupId}/weeks`);
  return data;
}

export async function closeCurrentGroupWeek(groupId: string) {
  const { data } = await api.post(`/teacher/groups/${groupId}/weeks/close`);
  return data;
}

export async function fetchPartialSummary(groupId: string) {
  const { data } = await api.get<PartialSummary>(`/teacher/groups/${groupId}/partial-summary`);
  return data;
}

export async function fetchGroupStudents(groupId: string) {
  const { data } = await api.get<{ group: ClassGroup; students: GroupStudent[] }>(
    `/teacher/groups/${groupId}/students`,
  );
  return data;
}

export async function dedupeStudents() {
  const { data } = await api.post<{
    removed: number;
    details: string[];
    message: string;
  }>("/teacher/students/dedupe");
  return data;
}

export async function importStudentsWorkbook(file: File) {
  const form = new FormData();
  form.append("file", file);
  const { data } = await api.post<ImportWorkbookResult>("/teacher/students/import-workbook", form, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
}

export async function importStudentsExcel(groupId: string, file: File) {
  const form = new FormData();
  form.append("file", file);
  const { data } = await api.post<ImportResult>(`/teacher/groups/${groupId}/students/import`, form, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
}

export async function deleteGroupStudent(groupId: string, studentId: string) {
  const { data } = await api.delete<{
    ok: true;
    deletedId: string;
    displayName: string;
    controlNumber: string | null;
  }>(`/teacher/groups/${groupId}/students/${studentId}`);
  return data;
}

export async function resetStudentPassword(groupId: string, studentId: string, newPassword: string) {
  const { data } = await api.put<{
    controlNumber: string | null;
    displayName: string;
    newPassword: string;
    message: string;
  }>(`/teacher/groups/${groupId}/students/${studentId}/reset-password`, { newPassword });
  return data;
}

export type GradeImportMode = "full" | "activitiesOnly" | "gradesOnly";

export type GradeImportSummary = {
  activitiesCreated: number;
  activitiesMatched: number;
  activitiesMissing: string[];
  gradesUpserted: number;
  gradesSkipped: number;
  unknownControls: string[];
  unknownStudents: string[];
  activityDetails?: { name: string; date: string; action: "created" | "matched" | "missing" }[];
};

export type GradesImportResult = {
  group: { id: string; code: string; shift: string };
  sheetName: string;
  mode: GradeImportMode;
  summary: GradeImportSummary;
};

export type GradesImportWorkbookResult = {
  mode: GradeImportMode;
  results: { groupCode: string; sheetName: string; summary: GradeImportSummary }[];
  skippedSheets: string[];
};

export async function importGradesWorkbook(file: File, mode: GradeImportMode = "full") {
  const form = new FormData();
  form.append("file", file);
  const { data } = await api.post<GradesImportWorkbookResult>(
    `/teacher/grades/import-workbook?mode=${mode}`,
    form,
    {
      headers: { "Content-Type": "multipart/form-data" },
    },
  );
  return data;
}

export async function importGradesExcel(
  groupId: string,
  file: File,
  mode: GradeImportMode = "full",
) {
  const form = new FormData();
  form.append("file", file);
  const { data } = await api.post<GradesImportResult>(
    `/teacher/groups/${groupId}/grades/import?mode=${mode}`,
    form,
    {
      headers: { "Content-Type": "multipart/form-data" },
    },
  );
  return data;
}

export async function downloadGradesTemplate(groupId: string) {
  const { data } = await api.get<Blob>(`/teacher/groups/${groupId}/grades/template`, {
    responseType: "blob",
  });
  const url = URL.createObjectURL(data);
  const link = document.createElement("a");
  link.href = url;
  link.download = "plantilla_calificaciones.csv";
  link.click();
  URL.revokeObjectURL(url);
}

export async function downloadStudentsTemplate(groupId: string) {
  const { data } = await api.get<Blob>(`/teacher/groups/${groupId}/students/template`, {
    responseType: "blob",
  });
  const url = URL.createObjectURL(data);
  const link = document.createElement("a");
  link.href = url;
  link.download = "plantilla_alumnos.csv";
  link.click();
  URL.revokeObjectURL(url);
}

export async function downloadBothGroupsTotalsExcel(groups?: ClassGroup[]) {
  const { data } = await api.get<Blob>("/teacher/reports/totals.xlsx", {
    responseType: "blob",
  });
  const suffix =
    groups && groups.length > 0
      ? [...new Set(groups.map((g) => g.code))].sort((a, b) => a.localeCompare(b, "es")).join("_")
      : "grupos";
  const url = URL.createObjectURL(data);
  const link = document.createElement("a");
  link.href = url;
  link.download = `calificaciones_${suffix}.xlsx`;
  link.click();
  URL.revokeObjectURL(url);
}

export async function fetchActivities(groupId: string) {
  const { data } = await api.get<{ activities: Activity[] }>("/teacher/activities", {
    params: { groupId },
  });
  return data.activities;
}

export async function createActivity(payload: {
  groupId: string;
  date: string;
  name: string;
  maxPoints: number;
}) {
  const { data } = await api.post<{ activity: Activity }>("/teacher/activities", payload);
  return data.activity;
}

export type InterfacePeerEvaluator = {
  studentId: string;
  displayName: string;
  teamKey: string;
  teamName: string;
  isLeader: boolean;
  done: boolean;
  points: number | null;
  missed: string[];
};

export type InterfacePeerBoard = {
  published: boolean;
  pointsMax: number;
  teams: Array<{
    key: string;
    name: string;
    hex: string;
    teacherPoints: number;
    peerAverage: number | null;
    finalPoints?: number;
    received: number;
    expected: number;
    evaluators: InterfacePeerEvaluator[];
  }>;
};

export type StudentInterfacePeer = {
  isLeader: boolean;
  pointsMax: number;
  peerAverage: number | null;
  evaluatingUs: Array<{
    studentId: string;
    displayName: string;
    teamName: string;
    isLeader: boolean;
    done: boolean;
  }>;
  toReview: Array<{
    key: string;
    name: string;
    hex: string;
    done: boolean;
    points: number | null;
    missed: string[];
  }>;
};

export type InterfaceSession = {
  groupId: string;
  groupCode: string;
  released: boolean;
  activityId: string | null;
  pointsMax: number;
  peer?: InterfacePeerBoard;
  teams: Array<{
    key: string;
    name: string;
    hex: string;
    leaderId: string | null;
    leaderName: string | null;
    awardedDays: string[];
    members: Array<{
      studentId: string;
      displayName: string;
      listNumber: number | null;
      role: string | null;
      points: number;
    }>;
    notes: Array<{
      id: string;
      code: string;
      label: string;
      points: number;
      day: string;
      studentId: string | null;
      studentName: string | null;
    }>;
  }>;
};

export async function fetchInterfaceSession(groupId: string) {
  const { data } = await api.get<InterfaceSession>(`/teacher/groups/${groupId}/interface-session`);
  return data;
}

export async function addInterfaceNote(
  groupId: string,
  payload: {
    teamKey: string;
    code: string;
    day: string;
    label?: string;
    points?: number;
    studentId?: string | null;
  },
) {
  const { data } = await api.post<InterfaceSession>(`/teacher/groups/${groupId}/interface-note`, payload);
  return data;
}

export async function removeInterfaceNote(groupId: string, payload: { teamKey: string; noteId: string }) {
  const { data } = await api.post<InterfaceSession>(
    `/teacher/groups/${groupId}/interface-note-remove`,
    payload,
  );
  return data;
}

export async function applyInterfacePoints(
  groupId: string,
  payload: { day: string; teamKey?: string },
) {
  const { data } = await api.post<InterfaceSession>(`/teacher/groups/${groupId}/interface-award`, payload);
  return data;
}

export async function setInterfacePeerPublished(groupId: string, published: boolean) {
  const { data } = await api.put<InterfaceSession>(`/teacher/groups/${groupId}/interface-peer-publish`, {
    published,
  });
  return data;
}

export type StudentInterfaceDesign = {
  teamName: string | null;
  leaderName: string | null;
  points: number | null;
  teacherPoints?: number | null;
  pointsMax: number;
  awarded: boolean;
  closed?: boolean;
  notes: Array<{ id: string; label: string; points: number; day?: string; studentName: string | null }>;
  peer?: StudentInterfacePeer | null;
};

export async function fetchStudentInterfaceDesign() {
  const { data } = await api.get<{ interfaceDesign: StudentInterfaceDesign | null }>("/student/interface-design");
  return data.interfaceDesign;
}

export async function submitInterfacePeerReview(payload: { targetTeamKey: string; missed: string[] }) {
  const { data } = await api.post<{ interfaceDesign: StudentInterfaceDesign }>(
    "/student/interface-peer",
    payload,
  );
  return data.interfaceDesign;
}

export async function setActivityStudentRelease(activityId: string, released: boolean) {
  const { data } = await api.put<{ released: boolean; releasedCount: number; activity: Activity | null }>(
    `/teacher/activities/${activityId}/student-release`,
    { released },
  );
  return data;
}

export async function updateActivity(
  activityId: string,
  payload: { date: string; name: string; maxPoints: number },
) {
  const { data } = await api.put<{ activity: Activity }>(`/teacher/activities/${activityId}`, payload);
  return data.activity;
}

export async function deleteActivity(activityId: string) {
  const { data } = await api.delete<{ ok: boolean; deletedId: string }>(
    `/teacher/activities/${activityId}`,
  );
  return data;
}

export async function fetchActivityGrades(activityId: string) {
  const { data } = await api.get<{ activity: Activity; rows: GradeRow[] }>(
    `/teacher/activities/${activityId}/grades`,
  );
  return data;
}

export async function fetchGradesMatrix(groupId: string, partialNumber: number) {
  const { data } = await api.get<GradesMatrix>(
    `/teacher/groups/${groupId}/grades-matrix`,
    { params: { partialNumber } },
  );
  return data;
}

export async function saveGradesBatch(
  groupId: string,
  grades: Array<{ activityId: string; studentId: string; points: number }>,
) {
  const { data } = await api.put<{ saved: number }>(`/teacher/groups/${groupId}/grades-batch`, {
    grades,
  });
  return data;
}

export async function saveGrade(
  activityId: string,
  studentId: string,
  payload: { points: number },
) {
  const { data } = await api.put(`/teacher/activities/${activityId}/grades/${studentId}`, payload);
  return data.grade;
}

export async function fetchStudentProgress() {
  const { data } = await api.get<StudentProgress>("/student/progress");
  return data;
}

export async function downloadStudentDiploma() {
  const { data } = await api.get<Blob>("/student/diploma.pdf", {
    responseType: "blob",
  });
  const url = URL.createObjectURL(data);
  const link = document.createElement("a");
  link.href = url;
  link.download = "diploma_parcial.pdf";
  link.click();
  URL.revokeObjectURL(url);
}

export async function fetchOfficeExamTeacher() {
  const { data } = await api.get<OfficeExamTeacherData>("/teacher/office-exam");
  return data;
}

export async function updateOfficeExamSettings(enabledForStudents: boolean) {
  const { data } = await api.put<{ exam: { enabledForStudents: boolean } }>(
    "/teacher/office-exam/settings",
    { enabledForStudents },
  );
  return data;
}

export async function recalculateOfficeExamGrades() {
  const { data } = await api.post<{ updated: number; total: number }>("/teacher/office-exam/recalculate");
  return data;
}

async function downloadOfficeExamGradesBlob(path: string) {
  const { data } = await api.get<Blob>(path, { responseType: "blob" });
  return data;
}

export async function downloadOfficeExamGradesExcel(groupId: string, groupCode: string) {
  const blob = await downloadOfficeExamGradesBlob(`/teacher/office-exam/grades/${groupId}.xlsx`);
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `calificaciones_examen_office_grupo_${groupCode}.xlsx`;
  link.click();
  URL.revokeObjectURL(url);
}

export async function downloadOfficeExamGradesExcelBoth(groups?: ClassGroup[]) {
  const blob = await downloadOfficeExamGradesBlob("/teacher/office-exam/grades.xlsx");
  const suffix =
    groups && groups.length > 0
      ? [...new Set(groups.map((g) => g.code))].sort((a, b) => a.localeCompare(b, "es")).join("_")
      : "grupos";
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `calificaciones_examen_office_${suffix}.xlsx`;
  link.click();
  URL.revokeObjectURL(url);
}

export async function fetchStudentOfficeExam() {
  const { data } = await api.get<OfficeExamState>("/student/office-exam");
  return data;
}

export async function startOfficeExam() {
  const { data } = await api.post<OfficeExamState>("/student/office-exam/start");
  return data;
}

export async function syncOfficeExamAnswers(answers: Record<string, string>) {
  const { data } = await api.put<{ ok: boolean; lastSavedAt: string }>("/student/office-exam/answers", {
    answers,
  });
  return data;
}

export async function submitOfficeExam(answers: Record<string, string>) {
  const { data } = await api.post<OfficeExamState>("/student/office-exam/submit", { answers });
  return data;
}

async function fetchTeacherDiplomaBlob(
  path: string,
  downloadName: string,
  inline: boolean,
) {
  const { data } = await api.get<Blob>(path, {
    responseType: "blob",
    params: inline ? { inline: "1" } : undefined,
  });
  return { blob: data, downloadName };
}

export async function previewTeacherDiplomaBlobUrl(groupId: string) {
  const { blob } = await fetchTeacherDiplomaBlob(
    `/teacher/groups/${groupId}/diploma/preview.pdf`,
    "muestra_diploma.pdf",
    true,
  );
  return URL.createObjectURL(blob);
}

export async function openTeacherDiplomaPreview(groupId: string) {
  const url = await previewTeacherDiplomaBlobUrl(groupId);
  window.open(url, "_blank", "noopener,noreferrer");
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export async function downloadTeacherStudentDiploma(
  groupId: string,
  studentId: string,
  studentName: string,
) {
  const safe = studentName.replace(/[^\w\sáéíóúñÁÉÍÓÚÑ.-]/g, "").trim() || "alumno";
  const { blob, downloadName } = await fetchTeacherDiplomaBlob(
    `/teacher/groups/${groupId}/students/${studentId}/diploma.pdf`,
    `diploma_${safe.replace(/\s+/g, "_")}.pdf`,
    false,
  );
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = downloadName;
  link.click();
  URL.revokeObjectURL(url);
}

export async function fetchTeacherComms() {
  const { data } = await api.get<TeacherCommsData>("/teacher/comms");
  return data;
}

export async function createAnnouncement(payload: {
  title: string;
  body: string;
  groupId?: string | null;
}) {
  const { data } = await api.post<{ announcement: TeacherCommsData["announcements"][0] }>(
    "/teacher/comms/announcements",
    payload,
  );
  return data.announcement;
}

export async function deleteAnnouncement(id: string) {
  await api.delete(`/teacher/comms/announcements/${id}`);
}

export async function createTask(payload: {
  title: string;
  body: string;
  groupId?: string | null;
  dueDate?: string | null;
}) {
  const { data } = await api.post<{ task: TeacherCommsData["tasks"][0] }>(
    "/teacher/comms/tasks",
    payload,
  );
  return data.task;
}

export async function deleteTask(id: string) {
  await api.delete(`/teacher/comms/tasks/${id}`);
}

export async function uploadSchoolCalendar(file: File, title: string, semesterLabel: string) {
  const fd = new FormData();
  fd.append("file", file);
  fd.append("title", title);
  if (semesterLabel.trim()) fd.append("semesterLabel", semesterLabel.trim());
  const { data } = await api.post<{ calendar: TeacherCommsData["calendar"] }>(
    "/teacher/comms/calendar",
    fd,
  );
  return data.calendar;
}

export async function deleteSchoolCalendar() {
  await api.delete("/teacher/comms/calendar");
}

export async function downloadTeacherCalendarFile(fileName = "calendario_escolar") {
  await downloadTeacherBlob("/teacher/comms/calendar/file", fileName);
}

export async function resetSemester(confirmPhrase: string, clearComms = false) {
  const { data } = await api.post<{
    groupsReset: number;
    studentsRemoved: number;
    examAttemptsRemoved: number;
  }>("/teacher/comms/semester/reset", { confirmPhrase, clearComms });
  return data;
}

export async function createTeacherGroup(code: string, shift: string) {
  const { data } = await api.post<{ group: ClassGroup }>("/teacher/comms/groups", { code, shift });
  return data.group;
}

export async function deleteTeacherGroup(groupId: string) {
  await api.delete(`/teacher/comms/groups/${groupId}`);
}

export async function fetchStudentComms() {
  const { data } = await api.get<StudentCommsData>("/student/comms");
  return data;
}

export async function downloadStudentCalendarFile(fileName = "calendario_escolar") {
  await downloadTeacherBlob("/student/calendar/file", fileName);
}

export async function fetchClassDaySheet(groupId: string, date: string) {
  const { data } = await api.get<ClassDaySheet>(`/teacher/groups/${groupId}/class-day`, {
    params: { date },
  });
  return data;
}

export async function saveClassDayRecords(
  groupId: string,
  date: string,
  records: Array<{ studentId: string; attendance: string; stars: number }>,
) {
  const { data } = await api.put<{
    saved: number;
    unchanged?: boolean;
    message?: string;
  }>(`/teacher/groups/${groupId}/class-day`, {
    date,
    records,
  });
  return data;
}

export async function downloadMasterAttendanceExcel() {
  await downloadTeacherBlob(
    "/teacher/attendance/master.xlsx",
    "LISTAS DE ASISTENCIA 26-27.xlsx",
  );
}

async function parseBlobError(data: Blob) {
  const text = await data.text();
  try {
    const parsed = JSON.parse(text) as { message?: string; error?: string };
    if (parsed.error === "calendar_not_found" || parsed.error === "not_found") {
      return "No hay calendario escolar publicado.";
    }
    return parsed.message ?? parsed.error ?? text;
  } catch {
    return text || "No se pudo descargar el archivo.";
  }
}

function filenameFromDisposition(header: string | undefined, fallback: string) {
  if (!header) return fallback;
  const utf = /filename\*=UTF-8''([^;]+)/i.exec(header);
  if (utf?.[1]) {
    try {
      return decodeURIComponent(utf[1].trim());
    } catch {
      /* ignore */
    }
  }
  const ascii = /filename="([^"]+)"/i.exec(header) ?? /filename=([^;]+)/i.exec(header);
  return ascii?.[1]?.trim() || fallback;
}

function saveBlobFile(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4_000);
}

async function downloadTeacherBlob(path: string, downloadName: string) {
  try {
    const { data, headers } = await api.get<Blob>(path, { responseType: "blob" });
    const contentType = String(headers["content-type"] ?? data.type ?? "");
    if (contentType.includes("json")) {
      throw new Error(await parseBlobError(data));
    }
    const typed =
      data.type && !contentType.includes("octet-stream")
        ? data
        : new Blob([data], { type: contentType || data.type || "application/octet-stream" });
    saveBlobFile(typed, filenameFromDisposition(headers["content-disposition"], downloadName));
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.data instanceof Blob) {
      throw new Error(await parseBlobError(error.response.data));
    }
    throw error;
  }
}

export async function downloadDayAttendanceExcel(groupId: string, groupCode: string, date: string) {
  await downloadTeacherBlob(
    `/teacher/groups/${groupId}/attendance/day.xlsx?date=${encodeURIComponent(date)}`,
    `asistencia_grupo_${groupCode}_${date}.xlsx`,
  );
}

export async function downloadDayAttendancePdf(groupId: string, groupCode: string, date: string) {
  await downloadTeacherBlob(
    `/teacher/groups/${groupId}/attendance/day.pdf?date=${encodeURIComponent(date)}`,
    `asistencia_grupo_${groupCode}_${date}.pdf`,
  );
}

export async function downloadWeekAttendanceExcel(
  groupId: string,
  groupCode: string,
  anchorDate: string,
) {
  await downloadTeacherBlob(
    `/teacher/groups/${groupId}/attendance/week.xlsx?date=${encodeURIComponent(anchorDate)}`,
    `asistencia_semana_grupo_${groupCode}_${anchorDate}.xlsx`,
  );
}

export async function downloadWeekAttendancePdf(
  groupId: string,
  groupCode: string,
  anchorDate: string,
) {
  await downloadTeacherBlob(
    `/teacher/groups/${groupId}/attendance/week.pdf?date=${encodeURIComponent(anchorDate)}`,
    `asistencia_semana_grupo_${groupCode}_${anchorDate}.pdf`,
  );
}

export async function fetchGroupDeliveryStatus(groupId: string) {
  const { data } = await api.get<{
    group: { id: string; code: string; shift: string };
    activities: Array<{
      id: string;
      name: string;
      date: string;
      maxPoints: number;
      sortOrder: number;
      index: number;
      isPastDue: boolean;
    }>;
    rows: Array<{
      student: {
        id: string;
        displayName: string;
        listNumber: number | null;
        controlNumber: string | null;
        listPosition: number;
      };
      summary: {
        graded: number;
        pending: number;
        overdue: number;
        total: number;
        deliveryPercent: number;
      };
      cells: Array<{
        activityId: string;
        status: "graded" | "pending" | "overdue";
        points: number | null;
        maxPoints: number;
        gradedAt: string | null;
      }>;
    }>;
    totals: {
      students: number;
      activities: number;
      fullyComplete: number;
      withOverdue: number;
      withPending: number;
    };
  }>(`/teacher/groups/${groupId}/delivery-status`);
  return data;
}

export type LagLevel = "al_dia" | "seguimiento" | "atrasado";

export type LagReport = {
  generatedAt: string;
  reportDate: string;
  reportDateLabel: string;
  isFriday: boolean;
  weekFriday: string;
  weekFridayLabel: string;
  group: {
    id: string;
    code: string;
    shift: string;
    currentPartial: number;
    partialNumber: number;
    partialLabel: string;
  };
  partialInventory: Array<{
    partialNumber: number;
    label: string;
    published: number;
    due: number;
    upcoming: number;
    isCurrent: boolean;
  }>;
  activities: Array<{
    id: string;
    name: string;
    date: string;
    dateLabel: string;
    maxPoints: number;
    due: boolean;
    ungradedStudents: number;
  }>;
  counts: {
    published: number;
    due: number;
    upcoming: number;
    students: number;
    onTrack: number;
    watch: number;
    behind: number;
  };
  onTrackNames: string[];
  behind: Array<{
    id: string;
    displayName: string;
    listNumber: number | null;
    controlNumber: string | null;
    graded: number;
    missing: number;
    due: number;
    level: Exclude<LagLevel, "al_dia">;
    levelLabel: string;
    missingActivities: Array<{ id: string; name: string; dateLabel: string }>;
  }>;
};

export async function fetchLagReport(groupId: string, partialNumber?: number) {
  const { data } = await api.get<LagReport>(`/teacher/groups/${groupId}/lag-report`, {
    params: partialNumber ? { partialNumber } : undefined,
  });
  return data;
}

export async function downloadGroupLagReport(groupId: string, groupCode: string, partialNumber?: number, reportDate?: string) {
  const query = partialNumber ? `?partialNumber=${partialNumber}` : "";
  await downloadTeacherBlob(
    `/teacher/groups/${groupId}/lag-report.pdf${query}`,
    `reporte_tercer_parcial_grupo_${groupCode}${reportDate ? `_${reportDate}` : ""}.pdf`,
  );
}

export async function downloadFridayLagReport(reportDate?: string) {
  await downloadTeacherBlob(
    "/teacher/reports/lag-friday.pdf",
    `reporte_tercer_parcial_todos_los_grupos${reportDate ? `_${reportDate}` : ""}.pdf`,
  );
}

export async function fetchSeatingPlan(groupId: string, date: string) {
  const { data } = await api.get<SeatingPlan>(`/teacher/groups/${groupId}/seating`, {
    params: { date },
  });
  return data;
}

export async function shuffleSeatingPlan(
  groupId: string,
  date: string,
  options: { mode?: SeatingMode; theme?: SeatingTheme } = {},
) {
  const { data } = await api.post<SeatingPlan>(`/teacher/groups/${groupId}/seating/shuffle`, {
    date,
    mode: options.mode ?? "random",
    theme: options.theme ?? "column_colors",
  });
  return data;
}

// El alumno ya no registra entregas. La actividad se considera entregada al calificar.

export async function fetchStudentSkillSurvey() {
  const { data } = await api.get<import("./types").StudentSkillSurveyState>("/student/skill-survey");
  return data;
}

export async function chooseStudentProjectLeader(leaderId: string) {
  const { data } = await api.post<import("./types").StudentSkillSurveyState>(
    "/student/project-team/leader",
    { leaderId },
  );
  return data;
}

export async function fetchTeacherSkillSurvey(groupId: string) {
  const { data } = await api.get<import("./types").TeacherSkillSurveyBoard>(
    `/teacher/groups/${groupId}/skill-survey`,
  );
  return data;
}

export async function assignTeacherStudentRole(groupId: string, studentId: string, role: SkillRole) {
  const { data } = await api.put<import("./types").TeacherSkillSurveyBoard>(
    `/teacher/groups/${groupId}/project-roles/${studentId}`,
    { role },
  );
  return data;
}

export async function suggestTeacherProjectTeams(groupId: string) {
  const { data } = await api.post<import("./types").TeamSuggestion>(
    `/teacher/groups/${groupId}/project-teams/suggest`,
  );
  return data;
}

export async function replaceTeacherProjectTeams(
  groupId: string,
  teams: Array<{ name: string; members: Array<{ studentId: string; role: string }> }>,
) {
  const { data } = await api.post<import("./types").TeacherSkillSurveyBoard>(
    `/teacher/groups/${groupId}/project-teams/replace`,
    { teams },
  );
  return data;
}

export async function createTeacherProjectTeam(
  groupId: string,
  name: string,
  members: Array<{ studentId: string; role: string }>,
) {
  const { data } = await api.post(`/teacher/groups/${groupId}/project-teams`, { name, members });
  return data;
}

export async function updateTeacherProjectTeam(
  groupId: string,
  teamId: string,
  name: string,
  members: Array<{ studentId: string; role: string }>,
) {
  const { data } = await api.put(`/teacher/groups/${groupId}/project-teams/${teamId}`, {
    name,
    members,
  });
  return data;
}

export async function deleteTeacherProjectTeam(groupId: string, teamId: string) {
  const { data } = await api.delete(`/teacher/groups/${groupId}/project-teams/${teamId}`);
  return data;
}

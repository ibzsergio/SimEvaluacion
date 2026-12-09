import { Router } from "express";
import { z } from "zod";
import { prisma } from "./prisma.js";
import { todayClassDayDate } from "./classDayService.js";
import { requireAuth, requireStudent, requireTeacher, type AuthedRequest } from "./middleware.js";
import { getPreviewViewGroup, isPreviewControlNumber } from "./previewStudent.js";
import { getTeamProjectDeliveryLock } from "./projectDeliveryLock.js";

const PUNTOS = 8;
const TITLE = "Checklist SAT";
const MARK = "[[checklist-sat-state]]";

const ITEM_IDS = [
  "acceso-login-director",
  "acceso-login-docente",
  "acceso-rechazo",
  "acceso-bloqueo",
  "acceso-logout",
  "dir-kpi",
  "dir-kpi-detalle",
  "dir-grupos",
  "dir-crud",
  "dir-csv",
  "dir-cartas",
  "dir-alertas",
  "dir-reportes",
  "doc-inicio",
  "doc-alumnos",
  "doc-lista",
  "doc-historial",
  "doc-justificantes",
  "doc-incidencia",
  "doc-resumen",
  "doc-aislamiento",
  "alerta-umbral",
  "alerta-kpi",
  "alerta-genera",
  "alerta-vistas",
  "alerta-carta",
  "alerta-flujo",
  "usa-menu",
  "datos-mysql-init",
  "datos-red",
  "datos-csv",
  "datos-evidencias",
  "datos-mysql-off",
  "rub-docs",
  "rub-equipo",
  "rub-nombre",
  "rub-perfiles",
  "rub-bd",
  "rub-masivas",
  "rub-ui",
  "rub-limites",
  "alc-modulos",
  "alc-grupos",
  "alc-infra",
] as const;

const ITEM_SET = new Set<string>(ITEM_IDS);
const TOTAL = ITEM_IDS.length;

type Dictamen = "satisfactorio" | "con_observaciones" | "insuficiente" | "";

type TeamEval = {
  checked: string[];
  observations: string;
  dictamen: Dictamen;
  score: number | null;
  published: boolean;
  updatedAt: string | null;
};

type Estado = {
  v: 1;
  teams: Record<string, TeamEval>;
};

const EMPTY_EVAL: TeamEval = {
  checked: [],
  observations: "",
  dictamen: "",
  score: null,
  published: false,
  updatedAt: null,
};

const EMPTY: Estado = { v: 1, teams: {} };

function clip(value: unknown, max: number) {
  return String(value ?? "").trim().slice(0, max);
}

function normalizeChecked(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw) {
    const id = String(item ?? "");
    if (!ITEM_SET.has(id) || seen.has(id)) continue;
    seen.add(id);
    out.push(id);
  }
  return out;
}

function normalizeDictamen(raw: unknown): Dictamen {
  const value = String(raw ?? "");
  if (value === "satisfactorio" || value === "con_observaciones" || value === "insuficiente") return value;
  return "";
}

function normalizeScore(raw: unknown): number | null {
  if (raw == null || raw === "") return null;
  const n = Number(raw);
  if (!Number.isFinite(n)) return null;
  return Math.max(0, Math.min(PUNTOS, Math.round(n * 2) / 2));
}

function evalDe(raw: unknown): TeamEval {
  if (!raw || typeof raw !== "object") return { ...EMPTY_EVAL };
  const row = raw as Partial<TeamEval>;
  return {
    checked: normalizeChecked(row.checked),
    observations: clip(row.observations, 4000),
    dictamen: normalizeDictamen(row.dictamen),
    score: normalizeScore(row.score),
    published: row.published === true,
    updatedAt: typeof row.updatedAt === "string" ? row.updatedAt : null,
  };
}

function estadoDe(body: string): Estado {
  const idx = body.indexOf(MARK);
  if (idx < 0) return { ...EMPTY, teams: {} };
  try {
    const parsed = JSON.parse(body.slice(idx + MARK.length).trim()) as Partial<Estado>;
    if (parsed?.v !== 1 || !parsed.teams || typeof parsed.teams !== "object") return { ...EMPTY, teams: {} };
    const teams: Record<string, TeamEval> = {};
    for (const [key, value] of Object.entries(parsed.teams)) {
      if (!key.startsWith("project:")) continue;
      teams[key] = evalDe(value);
    }
    return { v: 1, teams };
  } catch {
    return { ...EMPTY, teams: {} };
  }
}

function serializar(estado: Estado) {
  return `${TITLE}\n\n${MARK}\n${JSON.stringify(estado)}`;
}

function porcentajeDe(checked: string[]) {
  if (TOTAL <= 0) return 0;
  return Math.round((checked.length / TOTAL) * 1000) / 10;
}

function sugeridoDe(checked: string[]) {
  if (TOTAL <= 0) return 0;
  return Math.max(0, Math.min(PUNTOS, Math.round((checked.length / TOTAL) * PUNTOS * 2) / 2));
}

function scoreEfectivo(ev: TeamEval) {
  if (ev.score != null) return ev.score;
  return sugeridoDe(ev.checked);
}

async function anuncioDelGrupo(groupId: string) {
  return prisma.announcement.findFirst({
    where: { groupId, title: TITLE },
    orderBy: { createdAt: "desc" },
  });
}

async function leerEstado(groupId: string) {
  const anuncio = await anuncioDelGrupo(groupId);
  return { anuncio, estado: anuncio ? estadoDe(anuncio.body) : { ...EMPTY, teams: {} } };
}

async function guardarEstado(groupId: string, estado: Estado, anuncioId?: string) {
  const body = serializar(estado);
  if (anuncioId) {
    await prisma.announcement.update({ where: { id: anuncioId }, data: { body } });
    return;
  }
  const group = await prisma.classGroup.findUnique({ where: { id: groupId }, select: { teacherId: true } });
  if (!group) throw new Error("group_not_found");
  await prisma.announcement.create({
    data: { teacherId: group.teacherId, groupId, title: TITLE, body },
  });
}

async function ensureActivity(groupId: string, teacherId: string) {
  const group = await prisma.classGroup.findUnique({ where: { id: groupId }, select: { currentPartial: true } });
  const existing = await prisma.activity.findFirst({
    where: { groupId, name: TITLE },
    select: { id: true, maxPoints: true },
  });
  if (existing) {
    if (existing.maxPoints !== PUNTOS) {
      await prisma.activity.update({ where: { id: existing.id }, data: { maxPoints: PUNTOS } });
    }
    return existing.id;
  }
  const lastOrder = await prisma.activity.aggregate({ where: { groupId }, _max: { sortOrder: true } });
  const created = await prisma.activity.create({
    data: {
      date: todayClassDayDate(),
      name: TITLE,
      maxPoints: PUNTOS,
      signatureMax: 0,
      sortOrder: (lastOrder._max.sortOrder ?? -1) + 1,
      partialNumber: group?.currentPartial ?? 1,
      releasedToStudents: true,
      groupId,
      createdById: teacherId,
    },
    select: { id: true },
  });
  return created.id;
}

async function awardTeam(groupId: string, teamKey: string, points: number) {
  const teamId = teamKey.startsWith("project:") ? teamKey.slice("project:".length) : "";
  const [team, group] = await Promise.all([
    prisma.projectTeam.findFirst({
      where: { id: teamId, groupId },
      select: { members: { select: { studentId: true } } },
    }),
    prisma.classGroup.findUnique({ where: { id: groupId }, select: { teacherId: true } }),
  ]);
  if (!team || !group) return;
  const activityId = await ensureActivity(groupId, group.teacherId);
  const gradedAt = new Date();
  const value = Math.max(0, Math.min(PUNTOS, Math.round(points * 2) / 2));
  for (const member of team.members) {
    await prisma.grade.upsert({
      where: { activityId_studentId: { activityId, studentId: member.studentId } },
      update: { points: value, signatures: 0, gradedById: group.teacherId },
      create: {
        activityId,
        studentId: member.studentId,
        points: value,
        signatures: 0,
        gradedById: group.teacherId,
        gradedAt,
      },
    });
  }
}

function resumenEval(ev: TeamEval) {
  const checkedCount = ev.checked.length;
  const percent = porcentajeDe(ev.checked);
  const suggested = sugeridoDe(ev.checked);
  const score = scoreEfectivo(ev);
  return {
    checked: ev.checked,
    checkedCount,
    total: TOTAL,
    percent,
    suggested,
    score: ev.score,
    effectiveScore: score,
    observations: ev.observations,
    dictamen: ev.dictamen,
    published: ev.published,
    updatedAt: ev.updatedAt,
  };
}

async function equiposDelGrupo(groupId: string) {
  const teams = await prisma.projectTeam.findMany({
    where: { groupId },
    select: {
      id: true,
      name: true,
      leaderId: true,
      members: { select: { student: { select: { id: true, displayName: true } } } },
    },
  });
  return [...teams].sort((a, b) => a.name.localeCompare(b.name, "es", { numeric: true }) || a.id.localeCompare(b.id));
}

async function equipoDelAlumno(studentId: string) {
  const member = await prisma.projectTeamMember.findUnique({
    where: { studentId },
    include: {
      student: { select: { groupId: true, group: { select: { code: true } } } },
      team: {
        select: {
          id: true,
          name: true,
          groupId: true,
          leaderId: true,
          members: { select: { student: { select: { id: true, displayName: true } } } },
        },
      },
    },
  });
  if (!member?.student.groupId || member.team.groupId !== member.student.groupId) return null;
  const members = [...member.team.members].sort((a, b) => {
    if (a.student.id === member.team.leaderId) return -1;
    if (b.student.id === member.team.leaderId) return 1;
    return a.student.displayName.localeCompare(b.student.displayName, "es");
  });
  return {
    groupId: member.student.groupId,
    groupCode: member.student.group?.code ?? "",
    teamKey: `project:${member.team.id}`,
    teamName: member.team.name,
    members: members.map((item) => ({
      id: item.student.id,
      displayName: item.student.displayName,
      isLeader: item.student.id === member.team.leaderId,
    })),
  };
}

async function vistaDePrueba(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { controlNumber: true, group: { select: { teacherId: true } } },
  });
  if (!user?.group || !isPreviewControlNumber(user.controlNumber)) return null;
  const view = await getPreviewViewGroup(user.group.teacherId);
  const code = view?.code;
  if (code !== "301" && code !== "302") return null;
  return {
    preview: true,
    groupCode: code,
    teamKey: "preview",
    teamName: "Vista de prueba",
    maxPoints: PUNTOS,
    total: TOTAL,
    evaluation: null as ReturnType<typeof resumenEval> | null,
  };
}

const saveBody = z.object({
  teamKey: z.string().min(1),
  checked: z.array(z.string()).default([]),
  observations: z.string().max(4000).optional(),
  dictamen: z.enum(["satisfactorio", "con_observaciones", "insuficiente", ""]).optional(),
  score: z.number().min(0).max(PUNTOS).nullable().optional(),
});

export const checklistSatTeacherRouter = Router();
checklistSatTeacherRouter.use(requireAuth, requireTeacher);

checklistSatTeacherRouter.get("/groups/:groupId/checklist-sat", async (req: AuthedRequest, res) => {
  const groupId = String(req.params.groupId);
  const group = await prisma.classGroup.findFirst({
    where: { id: groupId, teacherId: req.auth!.userId },
    select: { id: true, code: true },
  });
  if (!group) return res.status(404).json({ error: "group_not_found" });
  const [{ estado }, teams] = await Promise.all([leerEstado(groupId), equiposDelGrupo(groupId)]);
  const teamPayload = teams.map((team) => {
    const teamKey = `project:${team.id}`;
    const ev = estado.teams[teamKey] ?? EMPTY_EVAL;
    const members = [...team.members]
      .sort((a, b) => a.student.displayName.localeCompare(b.student.displayName, "es"))
      .map((member) => ({
        id: member.student.id,
        displayName: member.student.displayName,
        isLeader: member.student.id === team.leaderId,
      }));
    return {
      teamKey,
      teamName: team.name,
      leaderName: team.members.find((m) => m.student.id === team.leaderId)?.student.displayName ?? null,
      members,
      evaluation: resumenEval(ev),
    };
  });
  const locks = await Promise.all(
    teamPayload.map(async (team) => ({
      teamKey: team.teamKey,
      deliveryLock: await getTeamProjectDeliveryLock(groupId, team.members),
    })),
  );
  const lockByTeam = new Map(locks.map((row) => [row.teamKey, row.deliveryLock]));
  return res.json({
    groupCode: group.code,
    maxPoints: PUNTOS,
    total: TOTAL,
    teams: teamPayload.map((team) => ({
      ...team,
      deliveryLock: lockByTeam.get(team.teamKey) ?? { locked: false, message: "", debtors: [] },
    })),
  });
});

checklistSatTeacherRouter.post("/groups/:groupId/checklist-sat", async (req: AuthedRequest, res) => {
  const groupId = String(req.params.groupId);
  const group = await prisma.classGroup.findFirst({
    where: { id: groupId, teacherId: req.auth!.userId },
    select: { id: true },
  });
  if (!group) return res.status(404).json({ error: "group_not_found" });
  const parsed = saveBody.safeParse(req.body);
  if (!parsed.success || !parsed.data.teamKey.startsWith("project:")) {
    return res.status(400).json({ error: "invalid_body", message: "Revisa el equipo y los criterios marcados." });
  }
  const teamId = parsed.data.teamKey.slice("project:".length);
  const team = await prisma.projectTeam.findFirst({ where: { id: teamId, groupId }, select: { id: true } });
  if (!team) return res.status(404).json({ error: "team_not_found", message: "Ese equipo no existe en el grupo." });

  const { anuncio, estado } = await leerEstado(groupId);
  const prev = estado.teams[parsed.data.teamKey] ?? EMPTY_EVAL;
  const next: TeamEval = {
    checked: normalizeChecked(parsed.data.checked),
    observations: clip(parsed.data.observations ?? prev.observations, 4000),
    dictamen: parsed.data.dictamen !== undefined ? normalizeDictamen(parsed.data.dictamen) : prev.dictamen,
    score: parsed.data.score !== undefined ? normalizeScore(parsed.data.score) : prev.score,
    published: prev.published,
    updatedAt: new Date().toISOString(),
  };
  estado.teams[parsed.data.teamKey] = next;
  await guardarEstado(groupId, estado, anuncio?.id);
  return res.json({ ok: true, evaluation: resumenEval(next) });
});

checklistSatTeacherRouter.post("/groups/:groupId/checklist-sat/publish", async (req: AuthedRequest, res) => {
  const groupId = String(req.params.groupId);
  const group = await prisma.classGroup.findFirst({
    where: { id: groupId, teacherId: req.auth!.userId },
    select: { id: true },
  });
  if (!group) return res.status(404).json({ error: "group_not_found" });
  const teamKey = String(req.body?.teamKey ?? "");
  if (!teamKey.startsWith("project:")) {
    return res.status(400).json({ error: "invalid_body", message: "Elige un equipo." });
  }
  const teamId = teamKey.slice("project:".length);
  const team = await prisma.projectTeam.findFirst({ where: { id: teamId, groupId }, select: { id: true } });
  if (!team) return res.status(404).json({ error: "team_not_found", message: "Ese equipo no existe en el grupo." });

  const { anuncio, estado } = await leerEstado(groupId);
  const prev = estado.teams[teamKey] ?? EMPTY_EVAL;
  const score =
    req.body?.score !== undefined && req.body?.score !== null
      ? normalizeScore(req.body.score)
      : prev.score != null
        ? prev.score
        : sugeridoDe(prev.checked);
  if (score == null) {
    return res.status(400).json({ error: "invalid_score", message: "Indica una calificación de 0 a 8." });
  }
  const next: TeamEval = {
    ...prev,
    score,
    published: true,
    updatedAt: new Date().toISOString(),
  };
  estado.teams[teamKey] = next;
  await guardarEstado(groupId, estado, anuncio?.id);
  await awardTeam(groupId, teamKey, score);
  return res.json({ ok: true, evaluation: resumenEval(next) });
});

checklistSatTeacherRouter.post("/groups/:groupId/checklist-sat/unpublish", async (req: AuthedRequest, res) => {
  const groupId = String(req.params.groupId);
  const group = await prisma.classGroup.findFirst({
    where: { id: groupId, teacherId: req.auth!.userId },
    select: { id: true },
  });
  if (!group) return res.status(404).json({ error: "group_not_found" });
  const teamKey = String(req.body?.teamKey ?? "");
  if (!teamKey.startsWith("project:")) {
    return res.status(400).json({ error: "invalid_body", message: "Elige un equipo." });
  }
  const { anuncio, estado } = await leerEstado(groupId);
  const prev = estado.teams[teamKey] ?? EMPTY_EVAL;
  const next: TeamEval = { ...prev, published: false, updatedAt: new Date().toISOString() };
  estado.teams[teamKey] = next;
  await guardarEstado(groupId, estado, anuncio?.id);
  return res.json({ ok: true, evaluation: resumenEval(next) });
});

export function registerStudentChecklistSatRoutes(app: import("express").Express) {
  app.get("/student/checklist-sat", requireAuth, requireStudent, async (req: AuthedRequest, res) => {
    const team = await equipoDelAlumno(req.auth!.userId);
    if (!team) {
      const vista = await vistaDePrueba(req.auth!.userId);
      if (vista) return res.json(vista);
      return res.status(400).json({
        error: "no_team",
        message: "No estás en un equipo de proyecto. Pide al docente que te asigne en Roles / Equipos.",
      });
    }
    const [{ estado }, deliveryLock] = await Promise.all([
      leerEstado(team.groupId),
      getTeamProjectDeliveryLock(team.groupId, team.members),
    ]);
    const ev = estado.teams[team.teamKey] ?? EMPTY_EVAL;
    const published = ev.published;
    return res.json({
      preview: false,
      groupCode: team.groupCode,
      teamKey: team.teamKey,
      teamName: team.teamName,
      members: team.members,
      maxPoints: PUNTOS,
      total: TOTAL,
      deliveryLock,
      evaluation: published
        ? resumenEval(ev)
        : {
            checked: [] as string[],
            checkedCount: 0,
            total: TOTAL,
            percent: 0,
            suggested: 0,
            score: null,
            effectiveScore: null,
            observations: "",
            dictamen: "" as Dictamen,
            published: false,
            updatedAt: null,
          },
    });
  });
}

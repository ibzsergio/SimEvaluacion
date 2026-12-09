import { prisma } from "./prisma.js";
import { formatClassDayIso } from "./classDayService.js";
import { INTERFACE_ACTIVITY_NAME, interfaceDesignClosed } from "./interfaceDesignActivity.js";

/** Actividades del propio proyecto: no cuentan como “deuda” para el candado. */
const EXCLUDED_ACTIVITY_NAMES = new Set([
  "Proyecto Final",
  "Checklist SAT",
  "REPORTE PROYECTO",
]);

export type ProjectDebtItem = {
  activityId: string;
  name: string;
  date: string;
};

export type ProjectDebtor = {
  studentId: string;
  displayName: string;
  missing: ProjectDebtItem[];
};

export type ProjectDeliveryLock = {
  locked: boolean;
  message: string;
  debtors: ProjectDebtor[];
};

const OPEN: ProjectDeliveryLock = {
  locked: false,
  message: "",
  debtors: [],
};

/**
 * Candado de entrega del proyecto (301/302):
 * si algún integrante debe al menos una actividad liberada del parcial actual, el equipo no puede entregar.
 */
export async function getTeamProjectDeliveryLock(
  groupId: string,
  members: Array<{ id: string; displayName: string }>,
): Promise<ProjectDeliveryLock> {
  if (!members.length) return OPEN;

  const group = await prisma.classGroup.findUnique({
    where: { id: groupId },
    select: { code: true, currentPartial: true },
  });
  if (!group) return OPEN;
  const code = group.code.trim();
  if (code !== "301" && code !== "302") return OPEN;

  const currentPartial = group.currentPartial ?? 1;
  const interfaceClosed = interfaceDesignClosed();
  const activities = await prisma.activity.findMany({
    where: {
      groupId,
      releasedToStudents: true,
      OR: interfaceClosed
        ? [{ partialNumber: currentPartial }, { name: INTERFACE_ACTIVITY_NAME }]
        : [{ partialNumber: currentPartial, name: { not: INTERFACE_ACTIVITY_NAME } }],
    },
    select: { id: true, name: true, date: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });

  const relevant = activities.filter((activity) => !EXCLUDED_ACTIVITY_NAMES.has(activity.name));
  if (!relevant.length) return OPEN;

  const studentIds = members.map((member) => member.id);
  const grades = await prisma.grade.findMany({
    where: {
      studentId: { in: studentIds },
      activityId: { in: relevant.map((activity) => activity.id) },
    },
    select: { studentId: true, activityId: true },
  });
  const graded = new Set(grades.map((grade) => `${grade.studentId}:${grade.activityId}`));

  const debtors: ProjectDebtor[] = [];
  for (const member of members) {
    const missing: ProjectDebtItem[] = [];
    for (const activity of relevant) {
      if (graded.has(`${member.id}:${activity.id}`)) continue;
      missing.push({
        activityId: activity.id,
        name: activity.name,
        date: formatClassDayIso(activity.date),
      });
    }
    if (missing.length > 0) {
      debtors.push({
        studentId: member.id,
        displayName: member.displayName,
        missing,
      });
    }
  }

  if (!debtors.length) return OPEN;

  const names = debtors.map((debtor) => debtor.displayName).join(", ");
  const totalMissing = debtors.reduce((acc, debtor) => acc + debtor.missing.length, 0);
  return {
    locked: true,
    message:
      debtors.length === 1
        ? `${names} debe ${debtors[0]!.missing.length === 1 ? "1 actividad" : `${debtors[0]!.missing.length} actividades`}. Mientras haya pendientes, el equipo no puede entregar el proyecto.`
        : `Hay ${debtors.length} integrantes con actividades pendientes (${totalMissing} en total: ${names}). Mientras alguien deba una sola actividad, el equipo no puede entregar el proyecto.`,
    debtors,
  };
}

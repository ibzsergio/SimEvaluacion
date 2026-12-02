import { firstNameFromDisplayName, getDailyMotivation } from "./dailyMotivation.js";
import { getExemptionStatus, type ExemptionStatus } from "./exemptionStatus.js";
import type { RankingEntry } from "./ranking.js";

export type StudentMotivation = {
  displayName: string;
  firstName: string;
  dailyDate: string;
  dailyEmoji: string;
  dailyMessage: string;
  place: number;
  totalStudents: number;
  inTop10: boolean;
  emoji: string;
  title: string;
  message: string;
  /** Puntos que le faltan al #10 para empatar (solo si va después del 10). */
  pointsToTop10: number | null;
  exemption: ExemptionStatus;
};

export function buildStudentMotivation(
  studentId: string,
  displayName: string,
  place: number,
  totalStudents: number,
  myScore: number,
  ranking: RankingEntry[],
  partialClosed = false,
  currentPartial = 1,
): StudentMotivation {
  const daily = getDailyMotivation(studentId);
  const exemption = getExemptionStatus(place, partialClosed, currentPartial);
  const base = {
    displayName,
    firstName: firstNameFromDisplayName(displayName),
    dailyDate: daily.date,
    dailyEmoji: daily.emoji,
    dailyMessage: daily.message,
  };
  const tenth = ranking[9];
  const pointsToTop10 =
    place > 10 && tenth ? Math.max(0, tenth.score - myScore) : place > 10 ? null : null;

  if (place === 1) {
    return {
      ...base,
      place,
      totalStudents,
      inTop10: true,
      emoji: "🥇",
      title: "¡LUGAR #1!",
      message:
        "Vas en el 1er lugar del parcial. El ranking se respeta; en este ciclo el proyecto tiene gran valor, así que mantén ese nivel en la entrega final.",
      pointsToTop10: null,
      exemption,
    };
  }

  if (place === 2) {
    return {
      ...base,
      place,
      totalStudents,
      inTop10: true,
      emoji: "🥈",
      title: "¡LUGAR #2!",
      message:
        "Estás en 2° lugar. Formas parte del Top 10. Cuida el proyecto: en este parcial pesa mucho en tu calificación.",
      pointsToTop10: null,
      exemption,
    };
  }

  if (place === 3) {
    return {
      ...base,
      place,
      totalStudents,
      inTop10: true,
      emoji: "🥉",
      title: "¡LUGAR #3!",
      message:
        "Vas en 3er lugar. Estás en el podio y en el Top 10. El proyecto tiene gran valor: no aflojes en esa entrega.",
      pointsToTop10: null,
      exemption,
    };
  }

  if (place <= 10) {
    return {
      ...base,
      place,
      totalStudents,
      inTop10: true,
      emoji: "⭐",
      title: `Top 10 · lugar #${place}`,
      message: `Estás en el lugar #${place} del Top 10. El ranking se respeta; en este parcial el proyecto tiene gran valor, así que cuida esa entrega.`,
      pointsToTop10: null,
      exemption,
    };
  }

  if (place <= 20) {
    return {
      ...base,
      place,
      totalStudents,
      inTop10: false,
      emoji: "🎯",
      title: exemption.label,
      message:
        "Estás entre los lugares 11 y 20. Vas muy bien: con el proyecto y las entregas que faltan puedes subir al Top 10.",
      pointsToTop10: tenth ? Math.max(0, tenth.score - myScore) : null,
      exemption,
    };
  }

  const gapText =
    pointsToTop10 != null && pointsToTop10 > 0
      ? ` Te faltan ${pointsToTop10} punto${pointsToTop10 === 1 ? "" : "s"} para alcanzar al #10.`
      : pointsToTop10 === 0
        ? " Estás muy cerca del Top 10: con la siguiente actividad bien hecha puedes entrar."
        : "";

  return {
    ...base,
    place,
    totalStudents,
    inTop10: false,
    emoji: "💪",
    title: exemption.label,
    message: `Vas en el lugar #${place} de ${totalStudents}. Sigue sumando puntos y no decaigas.${gapText}`,
    pointsToTop10,
    exemption,
  };
}

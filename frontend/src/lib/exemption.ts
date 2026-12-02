import type { ExemptionStatus } from "./types";

export const EXEMPTION_PARTIAL = 3;

/** Este ciclo no confirma exención de examen. */
export function isExemptionPartial(_currentPartial = 1) {
  return false;
}

/** Reconocimiento por ranking sin etiqueta EXENTADO (el proyecto tiene gran valor). */
export function getExemptionStatus(
  place: number,
  _partialClosed = false,
  _currentPartial = 1,
): ExemptionStatus {
  if (place <= 10) {
    return { tier: "keep_going", label: "¡TOP 10!", shortLabel: "TOP 10" };
  }
  if (place <= 20) {
    return { tier: "keep_going", label: "¡CERCA DEL TOP 10!", shortLabel: "TOP 20" };
  }
  return { tier: "keep_going", label: "¡ESTÁS CERCA, NO DECAIGAS!", shortLabel: "NO DECAIGAS" };
}

export function getDiplomaHeadline(place: number): string {
  if (place === 1) return "Referente excepcional del parcial";
  if (place === 2) return "Excelencia que inspira al grupo";
  if (place === 3) return "Talento de podio, carácter de líder";
  if (place <= 10) return "Élite del desempeño: Top 10";
  if (place <= 20) return "Cerca de la cima, con rumbo claro";
  return "Constancia que construye un gran futuro";
}

export function getDiplomaEncouragement(
  place: number,
  totalStudents: number,
  firstName?: string,
  _currentPartial = 1,
): string {
  const name = firstName?.trim() || "";
  const vocative = name ? `${name}, ` : "";
  const total = Math.max(1, totalStudents);

  if (place === 1) {
    return `${vocative}ocupaste el lugar #1 de ${total}. No fue casualidad: tu constancia, la calidad de tus entregas y tu presencia en clase te convierten en el referente excepcional de este parcial. Este diploma reconoce una trayectoria que ya marca la diferencia. ¡Felicitaciones por un desempeño extraordinario!`;
  }
  if (place === 2) {
    return `${vocative}llegaste al lugar #2 de ${total}. Estuviste a un paso de la cima y tu trabajo se siente en cada actividad. Eres ejemplo de excelencia y de cómo el esfuerzo constante inspira a todo el grupo. ¡Sigue brillando con esa misma fuerza!`;
  }
  if (place === 3) {
    return `${vocative}cerraste el parcial en el lugar #3 de ${total}. Subiste al podio con mérito propio: disciplina, entrega y carácter. Este reconocimiento celebra a alguien que ya lidera con resultados. ¡El siguiente salto está a tu alcance!`;
  }
  if (place <= 10) {
    return `${vocative}formaste parte de la élite: lugar #${place} de ${total}. Tu lugar en el Top 10 reconoce un semestre trabajado con seriedad. En este parcial el proyecto tiene gran valor: cuida esa entrega con el mismo nivel. ¡Orgullo merecido!`;
  }
  if (place <= 20) {
    return `${vocative}concluiste en el lugar #${place} de ${total}. Estás en la zona alta del grupo y muy cerca de la élite. Una racha más de entregas impecables —sobre todo el proyecto— te puede llevar al Top 10. ¡No aflojes ahora!`;
  }
  return `${vocative}finalizaste en el lugar #${place} de ${total}. Tu esfuerzo cuenta y se nota. Este diploma no cierra tu historia: afirma que ya empezaste el camino. Cada actividad bien hecha te acerca a un lugar más alto. ¡Sigue, porque tu mejor parcial todavía puede escribirse!`;
}

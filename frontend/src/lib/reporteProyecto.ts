export const REPORTE_TITULO = "REPORTE PROYECTO";
export const REPORTE_INICIO = "2026-11-20T00:00:00-06:00";
export const REPORTE_CIERRE = "2026-12-11T00:00:00-06:00";
export const REPORTE_FILE_MAX_BYTES = 4 * 1024 * 1024;
export const REPORTE_CIERRE_TEXTO =
  "El reporte se llena en días hábiles, del viernes 20 de noviembre al jueves 10 de diciembre. Sábado y domingo no se reportan. Después del jueves 10 ya no se puede modificar.";

export const REPORTE_DIAS = [
  { id: "2026-11-20", label: "Vie 20 nov" },
  { id: "2026-11-23", label: "Lun 23 nov" },
  { id: "2026-11-24", label: "Mar 24 nov" },
  { id: "2026-11-25", label: "Mié 25 nov" },
  { id: "2026-11-26", label: "Jue 26 nov" },
  { id: "2026-11-27", label: "Vie 27 nov" },
  { id: "2026-11-30", label: "Lun 30 nov" },
  { id: "2026-12-01", label: "Mar 1 dic" },
  { id: "2026-12-02", label: "Mié 2 dic" },
  { id: "2026-12-03", label: "Jue 3 dic" },
  { id: "2026-12-04", label: "Vie 4 dic" },
  { id: "2026-12-07", label: "Lun 7 dic" },
  { id: "2026-12-08", label: "Mar 8 dic" },
  { id: "2026-12-09", label: "Mié 9 dic" },
  { id: "2026-12-10", label: "Jue 10 dic" },
] as const;

export function reporteAbierto(at = Date.now()) {
  return at >= new Date(REPORTE_INICIO).getTime() && at < new Date(REPORTE_CIERRE).getTime();
}

export function reporteHoy(at = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Mexico_City",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(at);
}

export function reporteDiaInicial(today = reporteHoy()) {
  const first = REPORTE_DIAS[0];
  const last = REPORTE_DIAS[REPORTE_DIAS.length - 1];
  if (!first || !last) return "2026-11-20";
  if (REPORTE_DIAS.some((day) => day.id === today)) return today;
  if (today < first.id) return first.id;
  return last.id;
}

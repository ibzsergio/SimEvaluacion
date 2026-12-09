export const CHECKLIST_SAT_TITULO = "Checklist SAT";
export const CHECKLIST_SAT_SUBTITULO =
  "Sistema de Alerta Temprana · Primaria Nezahualcoyotl";
export const CHECKLIST_SAT_PUNTOS = 8;
export const CHECKLIST_SAT_FUENTE = "Análisis del proyecto proyecto.py (PAEC).";

export type ChecklistSatDictamen = "satisfactorio" | "con_observaciones" | "insuficiente" | "";

export type ChecklistSatItem = {
  id: string;
  label: string;
  detail?: string;
};

export type ChecklistSatSection = {
  id: string;
  title: string;
  items: ChecklistSatItem[];
};

/** Criterios oficiales de evaluación del sistema SAT. */
export const CHECKLIST_SAT_SECTIONS: ChecklistSatSection[] = [
  {
    id: "acceso",
    title: "1. Acceso, roles y sesión",
    items: [
      { id: "acceso-login-director", label: "Login Director con credenciales válidas", detail: "Accede al panel de Dirección" },
      { id: "acceso-login-docente", label: "Login Docente con usuario de base de datos", detail: "Solo ve su grupo asignado" },
      { id: "acceso-rechazo", label: "Rechazo de usuario/contraseña incorrectos", detail: "Mensaje claro + conteo de intentos" },
      { id: "acceso-bloqueo", label: "Bloqueo temporal tras varios fallos", detail: "3 intentos → espera ~30 s" },
      { id: "acceso-logout", label: "Cerrar sesión vuelve al login con confirmación" },
    ],
  },
  {
    id: "direccion",
    title: "2. Panel Dirección",
    items: [
      {
        id: "dir-kpi",
        label: "Inicio: KPI de alumnos, asistencia, retardos, faltas, incidencias y justificantes",
      },
      { id: "dir-kpi-detalle", label: "Los KPI abren detalle o módulo relacionado" },
      { id: "dir-grupos", label: "Grupos solo 1° a 6°" },
      { id: "dir-crud", label: "CRUD de alumnos, docente y grupos", detail: "Agregar / editar / eliminar con validación" },
      { id: "dir-csv", label: "Alta individual y carga masiva CSV de alumnos y docentes" },
      {
        id: "dir-cartas",
        label: "Cartas compromiso",
        detail: "Texto oficial y candidatos por umbral + imprimir PDF",
      },
      { id: "dir-alertas", label: "Alertas de asistencia y semáforo de campañas" },
      { id: "dir-reportes", label: "Reportes: exportar CSV (asistencia / alumnos)" },
    ],
  },
  {
    id: "docente",
    title: "3. Panel Docente",
    items: [
      { id: "doc-inicio", label: "Inicio con resumen del grupo asignado" },
      { id: "doc-alumnos", label: "Mis alumnos: consulta + seguimiento" },
      { id: "doc-lista", label: "Pase de lista A / F / R / J" },
      { id: "doc-historial", label: "Historial de asistencia del grupo" },
      { id: "doc-justificantes", label: "Justificantes: alta con evidencia", detail: "Imagen ≤ 2 MB" },
      { id: "doc-incidencia", label: "Reportar incidencia hacia Dirección" },
      { id: "doc-resumen", label: "Resumen del grupo + export CSV" },
      { id: "doc-aislamiento", label: "No puede ver ni editar otros grupos" },
    ],
  },
  {
    id: "alerta",
    title: "4. Reglas de negocio y alerta temprana",
    items: [
      { id: "alerta-umbral", label: "Umbral de faltas visible", detail: "P. ej. 3 faltas" },
      { id: "alerta-kpi", label: "Retardos y faltas se reflejan en KPI y alertas" },
      { id: "alerta-genera", label: "Se genera alerta al alcanzar el umbral en asistencia" },
      { id: "alerta-vistas", label: "Dirección ve alertas pendientes y puede marcarlas como vistas" },
      { id: "alerta-carta", label: "Carta compromiso aparece para casos críticos" },
      { id: "alerta-flujo", label: "Flujo demostrable: falta → alerta → justificante/carta" },
    ],
  },
  {
    id: "usabilidad",
    title: "5. Usabilidad, tema y táctil",
    items: [
      { id: "usa-menu", label: "Menú de opciones legible y botón Cerrar sesión visible" },
    ],
  },
  {
    id: "datos",
    title: "6. Datos, red y robustez",
    items: [
      { id: "datos-mysql-init", label: "MySQL se crea/inicializa al arrancar", detail: "Tablas + datos base" },
      { id: "datos-red", label: "Varios equipos apuntan al mismo servidor y ven los mismos datos" },
      { id: "datos-csv", label: "CSV de grupos/alumnos/asistencia/justificantes importa sin romper la BD" },
      { id: "datos-evidencias", label: "Evidencias se guardan y se pueden abrir" },
      { id: "datos-mysql-off", label: "Mensaje claro si MySQL está apagado" },
    ],
  },
  {
    id: "rubrica",
    title: "7. Rúbrica académica / entrega",
    items: [
      { id: "rub-docs", label: "Documentación completa en carpeta", detail: "14 etapas con evidencia c/u" },
      {
        id: "rub-equipo",
        label: "Trabajo en equipo",
        detail: "Comunicación, asignación de tareas, se respetaron roles dentro del proyecto",
      },
      { id: "rub-nombre", label: "Nombre del sistema y escuela visibles", detail: "SAT / Primaria Nezahualcoyotl" },
      { id: "rub-perfiles", label: "Dos perfiles claramente diferenciados", detail: "Dirección vs Docente" },
      { id: "rub-bd", label: "Base de datos centralizada", detail: "MySQL en red local" },
      { id: "rub-masivas", label: "Cargas masivas para operación realista en escuela" },
      { id: "rub-ui", label: "Interfaz usable por personal no técnico" },
      { id: "rub-limites", label: "Limitaciones conocidas documentadas o explicadas en la defensa" },
    ],
  },
  {
    id: "alcance",
    title: "Alcance del sistema",
    items: [
      { id: "alc-modulos", label: "Asistencia, alertas, justificantes, mensajes y comunicados" },
      { id: "alc-grupos", label: "Grupos 1°–6°, docentes, bitácora, calendario, cartas compromiso" },
      { id: "alc-infra", label: "MySQL en red, CSV masivo, tema claro/oscuro" },
    ],
  },
];

export const CHECKLIST_SAT_ITEM_IDS = CHECKLIST_SAT_SECTIONS.flatMap((section) =>
  section.items.map((item) => item.id),
);

export const CHECKLIST_SAT_TOTAL = CHECKLIST_SAT_ITEM_IDS.length;

export const CHECKLIST_SAT_DICTAMEN_LABEL: Record<Exclude<ChecklistSatDictamen, "">, string> = {
  satisfactorio: "Satisfactorio",
  con_observaciones: "Satisfactorio con observaciones",
  insuficiente: "Insuficiente",
};

export function checklistSatPorcentaje(checked: string[]) {
  if (CHECKLIST_SAT_TOTAL <= 0) return 0;
  const valid = new Set(CHECKLIST_SAT_ITEM_IDS);
  const n = checked.filter((id) => valid.has(id)).length;
  return Math.round((n / CHECKLIST_SAT_TOTAL) * 1000) / 10;
}

/** Sugiere calificación 0–8 en medios puntos según el avance del checklist. */
export function checklistSatPuntosSugeridos(checked: string[]) {
  if (CHECKLIST_SAT_TOTAL <= 0) return 0;
  const valid = new Set(CHECKLIST_SAT_ITEM_IDS);
  const n = checked.filter((id) => valid.has(id)).length;
  return Math.max(0, Math.min(CHECKLIST_SAT_PUNTOS, Math.round((n / CHECKLIST_SAT_TOTAL) * CHECKLIST_SAT_PUNTOS * 2) / 2));
}

export function checklistSatGruposAbiertos(groupCode?: string | null) {
  const code = (groupCode ?? "").trim();
  return code === "301" || code === "302";
}

export const PROYECTO_FINAL_TITULO = "Proyecto Final";
export const PROYECTO_FINAL_PUNTOS = 8;

export type ProyectoFinalReview = {
  id: string;
  studentId: string | null;
  studentName: string | null;
  text: string;
  at: string;
};

export type ProyectoFinalCommitAuthor = {
  login: string | null;
  name: string;
  email: string | null;
  commits: number;
  lastCommitAt: string | null;
  lastMessage: string | null;
  matchedStudentId: string | null;
  matchedStudentName: string | null;
};

export type ProyectoFinalCommitSnapshot = {
  fetchedAt: string;
  status: "ok" | "private" | "not_found" | "rate_limit" | "error";
  message: string;
  fullName: string | null;
  defaultBranch: string | null;
  totalCommits: number;
  authors: ProyectoFinalCommitAuthor[];
};

export function formatoHoraProyectoFinal(at: number | string) {
  return new Date(at).toLocaleString("es-MX", {
    dateStyle: "short",
    timeStyle: "short",
    hour12: true,
  });
}

export function etiquetaSnapshot(status: ProyectoFinalCommitSnapshot["status"]) {
  if (status === "private") return "El repositorio no es público";
  if (status === "not_found") return "No se encontró el repositorio";
  if (status === "rate_limit") return "Límite de GitHub alcanzado";
  if (status === "error") return "No se pudo analizar";
  return "Commits leídos";
}

import { Router } from "express";
import { z } from "zod";
import { prisma } from "./prisma.js";
import { todayClassDayDate } from "./classDayService.js";
import { requireAuth, requireStudent, requireTeacher, type AuthedRequest } from "./middleware.js";
import { getPreviewViewGroup, isPreviewControlNumber, requireNotPreviewStudent } from "./previewStudent.js";
import { resumenReporteParaEquipos, type ResumenReporteDia } from "./reporteProyecto.js";
import { notasRepoParaEquipos } from "./repoProyecto.js";
import { getTeamProjectDeliveryLock } from "./projectDeliveryLock.js";

const PUNTOS = 8;
const TITLE = "Proyecto Final";
const MARK = "[[proyecto-final-state]]";
const CACHE_MS = 8 * 60 * 1000;
const MAX_COMMITS = 500;
const MAX_PAGES = 5;

type Review = {
  id: string;
  studentId: string | null;
  studentName: string | null;
  text: string;
  at: string;
};

type CommitAuthor = {
  login: string | null;
  name: string;
  email: string | null;
  commits: number;
  significantCommits: number;
  trivialCommits: number;
  firstCommitAt: string | null;
  lastCommitAt: string | null;
  lastMessage: string | null;
  matchedStudentId: string | null;
  matchedStudentName: string | null;
};

type CommitSnapshot = {
  fetchedAt: string;
  status: "ok" | "private" | "not_found" | "rate_limit" | "error";
  message: string;
  fullName: string | null;
  defaultBranch: string | null;
  repoCreatedAt: string | null;
  totalCommits: number;
  truncated: boolean;
  authors: CommitAuthor[];
};

type Estado = {
  v: 1;
  links: Record<string, string>;
  reviews: Record<string, Review[]>;
  scores: Record<string, Record<string, number>>;
  scoreReasons: Record<string, Record<string, string[]>>;
  reviewsClosed: Record<string, boolean>;
  commitSnapshots: Record<string, CommitSnapshot>;
};

const EMPTY: Estado = {
  v: 1,
  links: {},
  reviews: {},
  scores: {},
  scoreReasons: {},
  reviewsClosed: {},
  commitSnapshots: {},
};

const memoryCache = new Map<string, { at: number; snapshot: CommitSnapshot }>();

function clip(value: unknown, max: number) {
  return String(value ?? "").trim().slice(0, max);
}

function estadoDe(body: string): Estado {
  const idx = body.indexOf(MARK);
  if (idx < 0) return { ...EMPTY };
  try {
    const parsed = JSON.parse(body.slice(idx + MARK.length).trim()) as Partial<Estado>;
    if (parsed?.v !== 1) return { ...EMPTY };
    return {
      v: 1,
      links: parsed.links && typeof parsed.links === "object" ? parsed.links : {},
      reviews: reviewsDe(parsed.reviews),
      scores: scoresDe(parsed.scores),
      scoreReasons: reasonsDe(parsed.scoreReasons),
      reviewsClosed: closedDe(parsed.reviewsClosed),
      commitSnapshots: snapshotsDe(parsed.commitSnapshots),
    };
  } catch {
    return { ...EMPTY };
  }
}

function reasonsDe(raw: unknown): Record<string, Record<string, string[]>> {
  if (!raw || typeof raw !== "object") return {};
  const out: Record<string, Record<string, string[]>> = {};
  for (const [teamKey, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!value || typeof value !== "object") continue;
    const reasons: Record<string, string[]> = {};
    for (const [studentId, list] of Object.entries(value as Record<string, unknown>)) {
      if (!Array.isArray(list)) continue;
      reasons[studentId] = list.map((item) => clip(item, 180)).filter(Boolean).slice(0, 12);
    }
    out[teamKey] = reasons;
  }
  return out;
}

function reviewsDe(raw: unknown): Record<string, Review[]> {
  if (!raw || typeof raw !== "object") return {};
  const out: Record<string, Review[]> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!Array.isArray(value)) continue;
    out[key] = value.flatMap((item) => {
      if (!item || typeof item !== "object") return [];
      const row = item as Partial<Review>;
      if (!row.id || !row.text) return [];
      return [
        {
          id: String(row.id),
          studentId: row.studentId ? String(row.studentId) : null,
          studentName: row.studentName ? clip(row.studentName, 120) : null,
          text: clip(row.text, 800),
          at: String(row.at ?? ""),
        },
      ];
    });
  }
  return out;
}

function scoresDe(raw: unknown): Record<string, Record<string, number>> {
  if (!raw || typeof raw !== "object") return {};
  const out: Record<string, Record<string, number>> = {};
  for (const [teamKey, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!value || typeof value !== "object") continue;
    const scores: Record<string, number> = {};
    for (const [studentId, points] of Object.entries(value as Record<string, unknown>)) {
      const n = Number(points);
      if (!Number.isFinite(n)) continue;
      scores[studentId] = Math.max(0, Math.min(PUNTOS, Math.round(n * 10) / 10));
    }
    out[teamKey] = scores;
  }
  return out;
}

function closedDe(raw: unknown): Record<string, boolean> {
  if (!raw || typeof raw !== "object") return {};
  const out: Record<string, boolean> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    out[key] = Boolean(value);
  }
  return out;
}

function snapshotsDe(raw: unknown): Record<string, CommitSnapshot> {
  if (!raw || typeof raw !== "object") return {};
  const out: Record<string, CommitSnapshot> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!value || typeof value !== "object") continue;
    const row = value as Partial<CommitSnapshot>;
    out[key] = {
      fetchedAt: String(row.fetchedAt ?? ""),
      status: (row.status as CommitSnapshot["status"]) ?? "error",
      message: clip(row.message, 300),
      fullName: row.fullName ? clip(row.fullName, 200) : null,
      defaultBranch: row.defaultBranch ? clip(row.defaultBranch, 80) : null,
      repoCreatedAt: row.repoCreatedAt ? String(row.repoCreatedAt) : null,
      totalCommits: Number(row.totalCommits) || 0,
      truncated: Boolean(row.truncated),
      authors: Array.isArray(row.authors)
        ? row.authors.flatMap((author) => {
            if (!author || typeof author !== "object") return [];
            const a = author as Partial<CommitAuthor>;
            return [
              {
                login: a.login ? clip(a.login, 80) : null,
                name: clip(a.name, 120) || "Sin nombre",
                email: a.email ? clip(a.email, 120) : null,
                commits: Number(a.commits) || 0,
                significantCommits: Number(a.significantCommits) || 0,
                trivialCommits: Number(a.trivialCommits) || 0,
                firstCommitAt: a.firstCommitAt ? String(a.firstCommitAt) : null,
                lastCommitAt: a.lastCommitAt ? String(a.lastCommitAt) : null,
                lastMessage: a.lastMessage ? clip(a.lastMessage, 200) : null,
                matchedStudentId: a.matchedStudentId ? String(a.matchedStudentId) : null,
                matchedStudentName: a.matchedStudentName ? clip(a.matchedStudentName, 120) : null,
              },
            ];
          })
        : [],
    };
  }
  return out;
}

function serializar(estado: Estado) {
  return `${TITLE}\n\n${MARK}\n${JSON.stringify(estado)}`;
}

function ligaValida(raw: unknown) {
  const url = String(raw ?? "").trim();
  if (url.length < 18 || url.length > 300) return null;
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();
    if (parsed.protocol !== "https:") return null;
    if (host !== "github.com" && host !== "www.github.com") return null;
    const parts = parsed.pathname.split("/").filter(Boolean);
    const owner = parts[0];
    const repo = parts[1];
    if (!owner || !repo) return null;
    return `https://github.com/${owner}/${repo.replace(/\.git$/i, "")}`;
  } catch {
    return null;
  }
}

function partesGithub(url: string) {
  const parsed = new URL(url);
  const parts = parsed.pathname.split("/").filter(Boolean);
  const owner = parts[0];
  const repo = parts[1]?.replace(/\.git$/i, "");
  if (!owner || !repo) return null;
  return { owner, repo };
}

function normalizarNombre(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokensDe(value: string, min = 3) {
  return normalizarNombre(value)
    .split(" ")
    .filter((token) => token.length >= min);
}

function emparejarAutor(
  author: { name: string; login: string | null; email?: string | null },
  members: Array<{ id: string; displayName: string }>,
) {
  const authorTokens = new Set([
    ...tokensDe(author.name, 2),
    ...tokensDe(author.login ?? "", 2),
    ...tokensDe((author.email ?? "").split("@")[0] ?? "", 3),
  ]);
  if (!authorTokens.size) return null;
  let best: { id: string; displayName: string; score: number } | null = null;
  for (const member of members) {
    const memberTokens = tokensDe(member.displayName, 2);
    if (!memberTokens.length) continue;
    const strong = memberTokens.filter((token) => token.length >= 4 && authorTokens.has(token));
    const hits = memberTokens.filter((token) => authorTokens.has(token));
    if (!hits.length) continue;
    // Un apellido o nombre fuerte basta; evita dejar "sin emparejar" por nombres largos.
    const score = strong.length
      ? Math.max(0.5, strong.length / Math.max(1, memberTokens.filter((t) => t.length >= 4).length))
      : hits.length / memberTokens.length;
    if (!best || score > best.score) best = { id: member.id, displayName: member.displayName, score };
  }
  if (!best || best.score < 0.28) return null;
  return best;
}

const CODE_EXT =
  /\.(py|js|jsx|ts|tsx|mjs|cjs|html?|css|scss|sass|less|sql|java|c|cc|cpp|cxx|h|hpp|cs|php|vue|svelte|go|rs|kt|kts|swift|rb|sh|bash|bat|ps1|xml|json|ya?ml|toml|ini|cfg|gradle|ktm|dart|r|m|mm)$/i;

function esArchivoCodigo(path: string) {
  const base = path.split("/").pop() ?? path;
  if (/^readme/i.test(base) || /\.(md|txt|pdf|png|jpe?g|gif|webp|svg|ico)$/i.test(base)) return false;
  return CODE_EXT.test(base);
}

function lineaEsComentario(line: string) {
  const body = line.replace(/^[\s+-]*/, "").trim();
  if (!body) return true;
  return (
    body.startsWith("#") ||
    body.startsWith("//") ||
    body.startsWith("*") ||
    body.startsWith("/*") ||
    body.startsWith("*/") ||
    body.startsWith("<!--") ||
    body.startsWith("-- ") ||
    body === "--"
  );
}

function patchTieneCodigo(patch: string | undefined) {
  if (!patch) return false;
  const changed = patch.split("\n").filter((line) => {
    if (!(line.startsWith("+") || line.startsWith("-"))) return false;
    if (line.startsWith("+++") || line.startsWith("---")) return false;
    return true;
  });
  if (!changed.length) return false;
  return changed.some((line) => !lineaEsComentario(line));
}

function mensajeTrivial(message: string | null | undefined) {
  const text = String(message ?? "").trim().toLowerCase();
  if (!text) return true;
  return /^(merge(\s|$)|merged\b|merge pull|update(\s+readme)?$|readme$|docs?\b|documentation\b|typo\b|fix(\s|$)|wip\b|test$|asdf|comentario\b|comment(\s+only)?\b|only comment|bump\b|\.+)$/i.test(
    text,
  );
}

async function clasificarCommit(
  owner: string,
  repo: string,
  sha: string,
  message: string | null,
): Promise<"significant" | "trivial" | "unknown"> {
  if (mensajeTrivial(message)) return "trivial";
  const detail = await githubJson(`https://api.github.com/repos/${owner}/${repo}/commits/${sha}`);
  if (detail.status === 403) return "unknown";
  if (detail.status >= 400 || !detail.data || typeof detail.data !== "object") {
    return mensajeTrivial(message) ? "trivial" : "significant";
  }
  const files = Array.isArray((detail.data as { files?: unknown }).files)
    ? ((detail.data as { files: Array<{ filename?: string; patch?: string; status?: string }> }).files)
    : [];
  if (!files.length) return "trivial";
  let tocoCodigo = false;
  for (const file of files) {
    const name = String(file.filename ?? "");
    if (!esArchivoCodigo(name)) continue;
    if (file.status === "removed" || file.status === "renamed" || file.status === "added") {
      tocoCodigo = true;
      break;
    }
    if (patchTieneCodigo(file.patch)) {
      tocoCodigo = true;
      break;
    }
  }
  return tocoCodigo ? "significant" : "trivial";
}

async function githubJson(url: string) {
  const res = await fetch(url, {
    headers: {
      Accept: "application/vnd.github+json",
      "User-Agent": "SimEvaluacion-ProyectoFinal",
      "X-GitHub-Api-Version": "2022-11-28",
    },
  });
  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  return { status: res.status, data, remaining: res.headers.get("x-ratelimit-remaining") };
}

function snapshotError(
  status: CommitSnapshot["status"],
  message: string,
  extra?: Partial<Pick<CommitSnapshot, "fullName" | "defaultBranch" | "repoCreatedAt">>,
): CommitSnapshot {
  return {
    fetchedAt: new Date().toISOString(),
    status,
    message,
    fullName: extra?.fullName ?? null,
    defaultBranch: extra?.defaultBranch ?? null,
    repoCreatedAt: extra?.repoCreatedAt ?? null,
    totalCommits: 0,
    truncated: false,
    authors: [],
  };
}

async function analizarCommits(
  link: string,
  members: Array<{ id: string; displayName: string }>,
): Promise<CommitSnapshot> {
  const partes = partesGithub(link);
  if (!partes) return snapshotError("error", "La liga de GitHub no es válida.");
  const cacheKey = `v3:${partes.owner}/${partes.repo}`.toLowerCase();
  const cached = memoryCache.get(cacheKey);
  if (cached && Date.now() - cached.at < CACHE_MS) {
    return {
      ...cached.snapshot,
      authors: cached.snapshot.authors.map((author) => {
        const match = emparejarAutor(author, members);
        return {
          ...author,
          significantCommits: author.significantCommits ?? 0,
          trivialCommits: author.trivialCommits ?? 0,
          firstCommitAt: author.firstCommitAt ?? null,
          matchedStudentId: match?.id ?? null,
          matchedStudentName: match?.displayName ?? null,
        };
      }),
    };
  }

  const repoRes = await githubJson(`https://api.github.com/repos/${partes.owner}/${partes.repo}`);
  if (repoRes.status === 403) {
    return snapshotError("rate_limit", "GitHub limitó las consultas. Espera unos minutos e inténtalo otra vez.");
  }
  if (repoRes.status === 404) {
    return snapshotError(
      "private",
      "El repositorio no es público o no existe. Avisa al líder para que lo haga público.",
    );
  }
  if (repoRes.status >= 400 || !repoRes.data || typeof repoRes.data !== "object") {
    return snapshotError("error", "No se pudo leer el repositorio en GitHub.");
  }
  const repo = repoRes.data as {
    private?: boolean;
    full_name?: string;
    default_branch?: string;
    created_at?: string;
  };
  const repoMeta = {
    fullName: repo.full_name ?? `${partes.owner}/${partes.repo}`,
    defaultBranch: repo.default_branch ?? null,
    repoCreatedAt: repo.created_at ?? null,
  };
  if (repo.private) {
    return snapshotError("private", "El repositorio no es público. Avisa al líder para que lo haga público.", repoMeta);
  }

  type RawCommit = {
    sha?: string;
    commit?: { author?: { name?: string; email?: string; date?: string }; message?: string };
    author?: { login?: string } | null;
  };
  const commits: RawCommit[] = [];
  let truncated = false;
  for (let page = 1; page <= MAX_PAGES && commits.length < MAX_COMMITS; page += 1) {
    const pageRes = await githubJson(
      `https://api.github.com/repos/${partes.owner}/${partes.repo}/commits?per_page=100&page=${page}`,
    );
    if (pageRes.status === 403) {
      return snapshotError(
        "rate_limit",
        "GitHub limitó las consultas. Espera unos minutos e inténtalo otra vez.",
        repoMeta,
      );
    }
    if (pageRes.status >= 400 || !Array.isArray(pageRes.data)) break;
    const batch = pageRes.data as RawCommit[];
    commits.push(...batch);
    if (batch.length < 100) break;
    if (page === MAX_PAGES || commits.length >= MAX_COMMITS) truncated = true;
  }

  type Acc = {
    login: string | null;
    name: string;
    email: string | null;
    commits: number;
    significantCommits: number;
    trivialCommits: number;
    firstCommitAt: string | null;
    lastCommitAt: string | null;
    lastMessage: string | null;
    samples: Array<{ sha: string; message: string | null }>;
  };
  const byKey = new Map<string, Acc>();
  for (const row of commits) {
    const login = row.author?.login?.trim() || null;
    const name = clip(row.commit?.author?.name, 120) || login || "Sin nombre";
    const email = row.commit?.author?.email ? clip(row.commit.author.email, 120) : null;
    const key = (login || email || name).toLowerCase();
    const prev = byKey.get(key);
    const at = row.commit?.author?.date ?? null;
    const message = row.commit?.message ? clip(row.commit.message.split("\n")[0], 200) : null;
    const sha = row.sha ? String(row.sha) : "";
    if (!prev) {
      byKey.set(key, {
        login,
        name,
        email,
        commits: 1,
        significantCommits: 0,
        trivialCommits: 0,
        firstCommitAt: at,
        lastCommitAt: at,
        lastMessage: message,
        samples: sha ? [{ sha, message }] : [],
      });
      continue;
    }
    prev.commits += 1;
    if (sha && prev.samples.length < 5) prev.samples.push({ sha, message });
    if (at && (!prev.lastCommitAt || at > prev.lastCommitAt)) {
      prev.lastCommitAt = at;
      prev.lastMessage = message;
    }
    if (at && (!prev.firstCommitAt || at < prev.firstCommitAt)) {
      prev.firstCommitAt = at;
    }
  }

  // Revisa archivos de unos commits por autor: cuenta si tocó código (no solo comentarios).
  for (const author of byKey.values()) {
    let significant = 0;
    let trivial = 0;
    let unknown = 0;
    for (const sample of author.samples) {
      const kind = await clasificarCommit(partes.owner, partes.repo, sample.sha, sample.message);
      if (kind === "significant") significant += 1;
      else if (kind === "trivial") trivial += 1;
      else unknown += 1;
    }
    const sampled = author.samples.length;
    if (sampled <= 0) {
      author.significantCommits = Math.max(0, author.commits - (mensajeTrivial(author.lastMessage) ? 1 : 0));
      author.trivialCommits = author.commits - author.significantCommits;
      continue;
    }
    // Extrapola la proporción de commits con código al total del autor.
    const ratio = significant / sampled;
    const trivialRatio = trivial / sampled;
    author.significantCommits = Math.max(
      significant,
      Math.round(author.commits * ratio),
    );
    author.trivialCommits = Math.min(
      author.commits - author.significantCommits,
      Math.max(trivial, Math.round(author.commits * trivialRatio)),
    );
    if (author.significantCommits === 0 && unknown > 0 && !mensajeTrivial(author.lastMessage)) {
      // Beneficio de la duda si hubo actividad y no se pudo leer el diff.
      author.significantCommits = Math.max(1, Math.round(author.commits * (unknown / sampled)));
      author.trivialCommits = Math.max(0, author.commits - author.significantCommits);
    }
  }

  const authors: CommitAuthor[] = [...byKey.values()]
    .map(({ samples: _samples, ...author }) => author)
    .sort(
      (a, b) =>
        b.significantCommits - a.significantCommits ||
        b.commits - a.commits ||
        a.name.localeCompare(b.name, "es"),
    )
    .map((author) => {
      const match = emparejarAutor(author, members);
      return {
        ...author,
        matchedStudentId: match?.id ?? null,
        matchedStudentName: match?.displayName ?? null,
      };
    });

  const significantTotal = authors.reduce((sum, author) => sum + author.significantCommits, 0);
  const createdTxt = repoMeta.repoCreatedAt
    ? ` Desde que se publicó el repo (${new Date(repoMeta.repoCreatedAt).toLocaleString("es-MX", {
        timeZone: "America/Mexico_City",
        dateStyle: "short",
        timeStyle: "short",
      })}).`
    : "";
  const truncTxt = truncated
    ? ` Se leyeron los ${commits.length} commits más recientes (tope de análisis).`
    : "";
  const snapshot: CommitSnapshot = {
    fetchedAt: new Date().toISOString(),
    status: "ok",
    message: authors.length
      ? `Se analizó la actividad pública (${commits.length} commits; ${significantTotal} con cambios de código). Los que solo mueven comentarios no cuentan.${createdTxt}${truncTxt}`
      : `El repositorio es público, pero todavía no tiene commits legibles.${createdTxt}`,
    fullName: repoMeta.fullName,
    defaultBranch: repoMeta.defaultBranch,
    repoCreatedAt: repoMeta.repoCreatedAt,
    totalCommits: commits.length,
    truncated,
    authors,
  };
  memoryCache.set(cacheKey, { at: Date.now(), snapshot });
  return snapshot;
}

async function anuncioDelGrupo(groupId: string) {
  return prisma.announcement.findFirst({
    where: { groupId, title: TITLE },
    orderBy: { createdAt: "desc" },
  });
}

async function leerEstado(groupId: string) {
  const anuncio = await anuncioDelGrupo(groupId);
  return {
    anuncio,
    estado: anuncio
      ? estadoDe(anuncio.body)
      : { ...EMPTY },
  };
}

function redondearMedia(value: number) {
  return Math.max(0, Math.min(PUNTOS, Math.round(value * 2) / 2));
}

function sugerirNotasEquipo(input: {
  members: Array<{ id: string; displayName: string; isLeader: boolean }>;
  snapshot: CommitSnapshot | null;
  reporte: { days: string[]; reports: Record<string, ResumenReporteDia> };
  leaderNotes: Array<{ studentId: string; label: string }>;
  teacherNotes: Array<{ studentId: string | null; label: string; points: number }>;
}) {
  const significantByStudent = new Map<string, number>();
  const trivialByStudent = new Map<string, number>();
  const unmatchedSignificant = (input.snapshot?.status === "ok" ? input.snapshot.authors : [])
    .filter((author) => !author.matchedStudentId && author.significantCommits > 0)
    .reduce((sum, author) => sum + author.significantCommits, 0);

  for (const author of input.snapshot?.status === "ok" ? input.snapshot.authors : []) {
    if (!author.matchedStudentId) continue;
    significantByStudent.set(
      author.matchedStudentId,
      (significantByStudent.get(author.matchedStudentId) ?? 0) + (author.significantCommits || 0),
    );
    trivialByStudent.set(
      author.matchedStudentId,
      (trivialByStudent.get(author.matchedStudentId) ?? 0) + (author.trivialCommits || 0),
    );
  }
  const maxSignificant = Math.max(
    1,
    ...input.members.map((member) => significantByStudent.get(member.id) ?? 0),
  );
  const dayIds = input.reporte.days.length
    ? input.reporte.days
    : Object.keys(input.reporte.reports);
  const dayCount = Math.max(1, dayIds.length);
  const scores: Record<string, number> = {};
  const reasons: Record<string, string[]> = {};

  for (const member of input.members) {
    const why: string[] = [];
    const significant = significantByStudent.get(member.id) ?? 0;
    const trivial = trivialByStudent.get(member.id) ?? 0;

    let daysWithDoing = 0;
    let daysWithObs = 0;
    let daysWithTeacherNote = 0;
    for (const dayId of dayIds) {
      const row = input.reporte.reports[dayId]?.members.find((item) => item.id === member.id);
      if (row?.doing.trim()) daysWithDoing += 1;
      if (row?.observation.trim()) daysWithObs += 1;
      if (row?.teacherNote.trim()) daysWithTeacherNote += 1;
    }
    const reporteRatio = daysWithDoing / dayCount;
    const hasCode = significant > 0;
    const hasReporte = daysWithDoing > 0;
    const relative = hasCode ? significant / maxSignificant : 0;
    const daysMissed = Math.max(0, dayCount - daysWithDoing);

    // 1) Techo por evidencia (Git + reporte). El 8 del equipo NO se copia a todos.
    let ceiling = 0;
    if (!input.snapshot || input.snapshot.status !== "ok") {
      ceiling = hasReporte ? 7 : 0;
      why.push(
        hasReporte
          ? "Techo: aún sin lectura completa del repo; se usa el REPORTE PROYECTO (techo 7)."
          : "Techo: sin lectura del repo y sin actividad en el reporte → 0.",
      );
    } else if (hasCode) {
      ceiling = 6.5 + relative * 1.5;
      why.push(
        "Techo Git: hay commits con modificación de código (no solo comentarios).",
      );
      why.push(
        `Evidencia Git: ${significant} commit(s) con código` +
          (trivial ? `; ${trivial} triviales/comentarios no suman` : "") +
          `. Aporte relativo en el equipo: ${Math.round(relative * 100)}%.`,
      );
    } else if (hasReporte && unmatchedSignificant > 0) {
      ceiling = 6.5;
      why.push(
        "Techo: reportó trabajo y en el repo sí hay código; su usuario de Git no empató del todo (techo 6.5).",
      );
    } else if (hasReporte) {
      ceiling = trivial > 0 ? 5.5 : 6;
      why.push(
        trivial > 0
          ? `Techo: solo reporte + commits triviales/comentarios (${trivial}) → techo 5.5.`
          : "Techo: solo evidencia en el REPORTE PROYECTO (sin código claro a su nombre) → techo 6.",
      );
    } else if (trivial > 0) {
      ceiling = 1;
      why.push(
        `Techo: solo commits triviales/comentarios (${trivial}) y sin actividad en el reporte → techo 1.`,
      );
    } else {
      ceiling = 0;
      why.push("Techo: no aportó (sin código y sin actividad en el reporte) → 0.");
    }

    // 2) Factor por días trabajados del REPORTE: quien faltó varios días no hereda el 8 del equipo.
    //    100% de días → factor 1.  0 días → factor 0 (o 0.15 si solo hay Git sin reporte).
    let dayFactor = reporteRatio;
    if (!hasReporte && hasCode) {
      dayFactor = 0.15;
      why.push(
        "REPORTE PROYECTO: 0 días con asignación/actividad. Solo hay Git → se aplica factor 15% (no se merece el techo completo).",
      );
    } else if (hasReporte) {
      why.push(
        `REPORTE PROYECTO: actividad anotada en ${daysWithDoing} de ${dayCount} días hábiles` +
          (daysMissed > 0 ? ` (faltó ${daysMissed} día(s) según el reporte)` : " (asistencia completa al reporte)") +
          ` → factor ${Math.round(dayFactor * 100)}%.`,
      );
    } else {
      why.push("REPORTE PROYECTO: sin actividad anotada ningún día → factor 0%.");
    }

    let raw = ceiling * dayFactor;
    why.push(
      `Aplicación: techo ${redondearMedia(ceiling)} × factor de días ${Math.round(dayFactor * 100)}% = ${redondearMedia(raw)}.`,
    );

    const leaderHits = input.leaderNotes.filter((note) => note.studentId === member.id);
    if (leaderHits.length) {
      const penalty = hasCode || hasReporte
        ? Math.min(1.5, leaderHits.length * 0.4)
        : Math.min(2.5, leaderHits.length * 0.6);
      raw -= penalty;
      why.push(
        `Ajuste −${penalty.toFixed(1)}: notas del líder (${leaderHits
          .slice(0, 3)
          .map((note) => note.label)
          .join("; ")}${leaderHits.length > 3 ? "…" : ""}).`,
      );
    }

    const teacherHits = input.teacherNotes.filter((note) => note.studentId === member.id);
    if (teacherHits.length) {
      const penalty = Math.min(1.5, teacherHits.length * 0.4);
      raw -= penalty;
      why.push(
        `Ajuste −${penalty.toFixed(1)}: notas tuyas en el repositorio (${teacherHits
          .slice(0, 3)
          .map((note) => note.label)
          .join("; ")}${teacherHits.length > 3 ? "…" : ""}).`,
      );
    }

    if (daysWithTeacherNote) {
      const penalty = Math.min(1.2, daysWithTeacherNote * 0.3);
      raw -= penalty;
      why.push(`Ajuste −${penalty.toFixed(1)}: tus anotaciones en el reporte (${daysWithTeacherNote} día(s)).`);
    }
    if (daysWithObs) {
      const penalty = Math.min(0.8, daysWithObs * 0.2);
      raw -= penalty;
      why.push(`Ajuste −${penalty.toFixed(1)}: observaciones del líder en el reporte (${daysWithObs} día(s)).`);
    }

    if (member.isLeader && dayFactor >= 0.7 && (hasCode || hasReporte)) {
      raw += 0.25;
      why.push("Ajuste +0.25: líder con asistencia alta al reporte y evidencia de trabajo.");
    }

    // Sin piso alto: quien apenas reportó no se queda en 6–6.5 por default.
    const points = redondearMedia(raw);
    why.push(
      `Nota provisional justificada: ${points} de ${PUNTOS}. Puedes subirla o bajarla; al publicar se congela para el alumno.`,
    );
    scores[member.id] = points;
    reasons[member.id] = why;
  }

  return { scores, reasons };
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
    leaderId: member.team.leaderId,
    isLeader: member.team.leaderId === studentId,
    members: members.map((item) => ({
      id: item.student.id,
      displayName: item.student.displayName,
      isLeader: item.student.id === member.team.leaderId,
    })),
  };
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

async function aplicarPuntos(groupId: string, teamKey: string, estado: Estado, studentIds?: string[]) {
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
  const scores = estado.scores[teamKey] ?? {};
  const targets = studentIds?.length
    ? team.members.filter((member) => studentIds.includes(member.studentId))
    : team.members;
  const gradedAt = new Date();
  for (const member of targets) {
    const raw = scores[member.studentId];
    if (raw == null || !Number.isFinite(raw)) continue;
    const points = Math.max(0, Math.min(PUNTOS, Math.round(Number(raw) * 10) / 10));
    await prisma.grade.upsert({
      where: { activityId_studentId: { activityId, studentId: member.studentId } },
      update: { points, signatures: 0, gradedById: group.teacherId },
      create: {
        activityId,
        studentId: member.studentId,
        points,
        signatures: 0,
        gradedById: group.teacherId,
        gradedAt,
      },
    });
  }
}

async function retirarPuntos(groupId: string, teamKey: string) {
  const teamId = teamKey.startsWith("project:") ? teamKey.slice("project:".length) : "";
  const [team, activity] = await Promise.all([
    prisma.projectTeam.findFirst({
      where: { id: teamId, groupId },
      select: { members: { select: { studentId: true } } },
    }),
    prisma.activity.findFirst({
      where: { groupId, title: TITLE, archivedAt: null },
      select: { id: true },
    }),
  ]);
  if (!team || !activity) return;
  await prisma.grade.deleteMany({
    where: {
      activityId: activity.id,
      studentId: { in: team.members.map((member) => member.studentId) },
    },
  });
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
    isLeader: false,
    hasLeader: true,
    link: null,
    reviewsClosed: false,
    myScore: null,
    members: [],
    reviews: [],
    scores: {},
    commitSnapshot: null,
  };
}

export const proyectoFinalTeacherRouter = Router();
proyectoFinalTeacherRouter.use(requireAuth, requireTeacher);

proyectoFinalTeacherRouter.get("/groups/:groupId/proyecto-final", async (req: AuthedRequest, res) => {
  const groupId = String(req.params.groupId);
  const group = await prisma.classGroup.findFirst({
    where: { id: groupId, teacherId: req.auth!.userId },
    select: { id: true, code: true },
  });
  if (!group) return res.status(404).json({ error: "group_not_found" });
  const [{ estado }, teams] = await Promise.all([
    leerEstado(groupId),
    prisma.projectTeam.findMany({
      where: { groupId },
      select: {
        id: true,
        name: true,
        leaderId: true,
        members: { select: { student: { select: { id: true, displayName: true } } } },
      },
    }),
  ]);
  const ordered = [...teams].sort((a, b) => a.name.localeCompare(b.name, "es", { numeric: true }) || a.id.localeCompare(b.id));
  const teamRows = ordered.map((team) => {
    const teamKey = `project:${team.id}`;
    const members = [...team.members]
      .sort((a, b) => {
        if (a.student.id === team.leaderId) return -1;
        if (b.student.id === team.leaderId) return 1;
        return a.student.displayName.localeCompare(b.student.displayName, "es");
      })
      .map((item) => ({
        id: item.student.id,
        displayName: item.student.displayName,
        isLeader: item.student.id === team.leaderId,
        score: estado.scores[teamKey]?.[item.student.id] ?? null,
        scoreReasons: estado.scoreReasons[teamKey]?.[item.student.id] ?? [],
      }));
    return {
      teamKey,
      teamName: team.name,
      leaderId: team.leaderId,
      leaderName: members.find((member) => member.isLeader)?.displayName ?? null,
      link: estado.links[teamKey] ?? null,
      reviewsClosed: Boolean(estado.reviewsClosed[teamKey]),
      reviews: estado.reviews[teamKey] ?? [],
      members,
      commitSnapshot: estado.commitSnapshots[teamKey] ?? null,
    };
  });
  const [reportes, repoNotas, locks] = await Promise.all([
    resumenReporteParaEquipos(
      groupId,
      teamRows.map((team) => ({
        teamKey: team.teamKey,
        members: team.members.map((member) => ({
          id: member.id,
          displayName: member.displayName,
          isLeader: member.isLeader,
        })),
      })),
    ),
    notasRepoParaEquipos(
      groupId,
      teamRows.map((team) => team.teamKey),
    ),
    Promise.all(
      teamRows.map(async (team) => ({
        teamKey: team.teamKey,
        deliveryLock: await getTeamProjectDeliveryLock(
          groupId,
          team.members.map((member) => ({ id: member.id, displayName: member.displayName })),
        ),
      })),
    ),
  ]);
  const lockByTeam = new Map(locks.map((row) => [row.teamKey, row.deliveryLock]));
  return res.json({
    groupCode: group.code,
    maxPoints: PUNTOS,
    criteria: {
      github: "Toda la actividad pública de cada integrante desde que se publicó el repositorio en GitHub.",
      reporte: "Las anotaciones diarias del REPORTE PROYECTO (qué hizo cada quien, observaciones y notas del docente).",
      publish:
        "Las calificaciones provisionales solo las ves tú. Al cerrar revisiones se publican a los alumnos (máximo 8).",
    },
    teams: teamRows.map((team) => ({
      ...team,
      reporte: reportes[team.teamKey] ?? { days: [], reports: {} },
      repoNotes: repoNotas[team.teamKey] ?? { notes: [], leaderNotes: [] },
      deliveryLock: lockByTeam.get(team.teamKey) ?? { locked: false, message: "", debtors: [] },
    })),
  });
});

proyectoFinalTeacherRouter.post("/groups/:groupId/proyecto-final/analyze", async (req: AuthedRequest, res) => {
  const groupId = String(req.params.groupId);
  const body = z.object({ teamKey: z.string().min(1) }).safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: "invalid_body", message: "Elige el equipo." });
  const group = await prisma.classGroup.findFirst({
    where: { id: groupId, teacherId: req.auth!.userId },
    select: { id: true },
  });
  if (!group) return res.status(404).json({ error: "group_not_found" });
  const teamId = body.data.teamKey.startsWith("project:") ? body.data.teamKey.slice("project:".length) : "";
  const team = await prisma.projectTeam.findFirst({
    where: { id: teamId, groupId },
    select: {
      id: true,
      members: { select: { student: { select: { id: true, displayName: true } } } },
    },
  });
  if (!team) return res.status(400).json({ error: "invalid_body", message: "Ese equipo no existe." });
  const { anuncio, estado } = await leerEstado(groupId);
  const link = estado.links[body.data.teamKey];
  if (!link) {
    return res.status(400).json({
      error: "link_required",
      message: "El líder todavía no compartió la liga del repositorio.",
    });
  }
  const members = team.members.map((item) => ({ id: item.student.id, displayName: item.student.displayName }));
  const snapshot = await analizarCommits(link, members);
  estado.commitSnapshots[body.data.teamKey] = snapshot;
  await guardarEstado(groupId, estado, anuncio?.id);
  return res.json({ ok: true, commitSnapshot: snapshot });
});

proyectoFinalTeacherRouter.post("/groups/:groupId/proyecto-final/review", async (req: AuthedRequest, res) => {
  const groupId = String(req.params.groupId);
  const body = z
    .object({
      teamKey: z.string().min(1),
      text: z.string().min(1).max(800),
      studentId: z.string().min(1).optional().nullable(),
    })
    .safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: "invalid_body", message: "Escribe la revisión." });
  const group = await prisma.classGroup.findFirst({
    where: { id: groupId, teacherId: req.auth!.userId },
    select: { id: true },
  });
  if (!group) return res.status(404).json({ error: "group_not_found" });
  const teamId = body.data.teamKey.startsWith("project:") ? body.data.teamKey.slice("project:".length) : "";
  const team = await prisma.projectTeam.findFirst({
    where: { id: teamId, groupId },
    select: { members: { select: { studentId: true, student: { select: { displayName: true } } } } },
  });
  if (!team) return res.status(400).json({ error: "invalid_body", message: "Ese equipo no existe." });
  const { anuncio, estado } = await leerEstado(groupId);
  if (estado.reviewsClosed[body.data.teamKey]) {
    return res.status(403).json({
      error: "reviews_closed",
      message: "Las revisiones de este equipo ya están cerradas. Reábreas para agregar otra.",
    });
  }
  let studentName: string | null = null;
  if (body.data.studentId) {
    const member = team.members.find((item) => item.studentId === body.data.studentId);
    if (!member) {
      return res.status(400).json({ error: "invalid_body", message: "Ese alumno no está en el equipo." });
    }
    studentName = member.student.displayName;
  }
  const review: Review = {
    id: `rev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`,
    studentId: body.data.studentId ?? null,
    studentName,
    text: clip(body.data.text, 800),
    at: new Date().toISOString(),
  };
  estado.reviews[body.data.teamKey] = [...(estado.reviews[body.data.teamKey] ?? []), review];
  await guardarEstado(groupId, estado, anuncio?.id);
  return res.json({ ok: true, review });
});

proyectoFinalTeacherRouter.post("/groups/:groupId/proyecto-final/scores", async (req: AuthedRequest, res) => {
  const groupId = String(req.params.groupId);
  const body = z
    .object({
      teamKey: z.string().min(1),
      scores: z.array(z.object({ studentId: z.string().min(1), points: z.number().min(0).max(PUNTOS) })).min(1),
    })
    .safeParse(req.body);
  if (!body.success) {
    return res.status(400).json({ error: "invalid_body", message: "Indica la calificación de 0 a 8." });
  }
  const group = await prisma.classGroup.findFirst({
    where: { id: groupId, teacherId: req.auth!.userId },
    select: { id: true },
  });
  if (!group) return res.status(404).json({ error: "group_not_found" });
  const teamId = body.data.teamKey.startsWith("project:") ? body.data.teamKey.slice("project:".length) : "";
  const team = await prisma.projectTeam.findFirst({
    where: { id: teamId, groupId },
    select: { members: { select: { studentId: true } } },
  });
  if (!team) return res.status(400).json({ error: "invalid_body", message: "Ese equipo no existe." });
  const { anuncio, estado } = await leerEstado(groupId);
  if (estado.reviewsClosed[body.data.teamKey]) {
    return res.status(403).json({
      error: "reviews_closed",
      message: "Las revisiones ya están cerradas. Reábreas para cambiar la calificación.",
    });
  }
  const allowed = new Set(team.members.map((member) => member.studentId));
  const next = { ...(estado.scores[body.data.teamKey] ?? {}) };
  const touched: string[] = [];
  for (const row of body.data.scores) {
    if (!allowed.has(row.studentId)) continue;
    next[row.studentId] = Math.max(0, Math.min(PUNTOS, Math.round(row.points * 10) / 10));
    touched.push(row.studentId);
  }
  estado.scores[body.data.teamKey] = next;
  await guardarEstado(groupId, estado, anuncio?.id);
  // Provisionales: no se publican a Grade hasta cerrar revisiones.
  return res.json({ ok: true, scores: next, published: false });
});

proyectoFinalTeacherRouter.post("/groups/:groupId/proyecto-final/suggest", async (req: AuthedRequest, res) => {
  const groupId = String(req.params.groupId);
  const body = z.object({ teamKey: z.string().min(1) }).safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: "invalid_body", message: "Elige el equipo." });
  const group = await prisma.classGroup.findFirst({
    where: { id: groupId, teacherId: req.auth!.userId },
    select: { id: true },
  });
  if (!group) return res.status(404).json({ error: "group_not_found" });
  const teamId = body.data.teamKey.startsWith("project:") ? body.data.teamKey.slice("project:".length) : "";
  const team = await prisma.projectTeam.findFirst({
    where: { id: teamId, groupId },
    select: {
      id: true,
      leaderId: true,
      members: { select: { student: { select: { id: true, displayName: true } } } },
    },
  });
  if (!team) return res.status(400).json({ error: "invalid_body", message: "Ese equipo no existe." });
  const { anuncio, estado } = await leerEstado(groupId);
  if (estado.reviewsClosed[body.data.teamKey]) {
    return res.status(403).json({
      error: "reviews_closed",
      message: "Las revisiones ya están cerradas. Reábreas para recalcular provisionales.",
    });
  }
  const members = [...team.members]
    .sort((a, b) => {
      if (a.student.id === team.leaderId) return -1;
      if (b.student.id === team.leaderId) return 1;
      return a.student.displayName.localeCompare(b.student.displayName, "es");
    })
    .map((item) => ({
      id: item.student.id,
      displayName: item.student.displayName,
      isLeader: item.student.id === team.leaderId,
    }));

  const link = estado.links[body.data.teamKey];
  let snapshot = estado.commitSnapshots[body.data.teamKey] ?? null;
  // Siempre reanaliza al sugerir: aplica emparejado nuevo y commits con código (no solo comentarios).
  if (link) {
    snapshot = await analizarCommits(link, members);
    estado.commitSnapshots[body.data.teamKey] = snapshot;
  }

  const [reportes, repoNotas] = await Promise.all([
    resumenReporteParaEquipos(groupId, [{ teamKey: body.data.teamKey, members }]),
    notasRepoParaEquipos(groupId, [body.data.teamKey]),
  ]);
  const reporte = reportes[body.data.teamKey] ?? { days: [], reports: {} };
  const notas = repoNotas[body.data.teamKey] ?? { notes: [], leaderNotes: [] };
  const suggested = sugerirNotasEquipo({
    members,
    snapshot,
    reporte,
    leaderNotes: notas.leaderNotes,
    teacherNotes: notas.notes,
  });
  estado.scores[body.data.teamKey] = suggested.scores;
  estado.scoreReasons[body.data.teamKey] = suggested.reasons;
  await guardarEstado(groupId, estado, anuncio?.id);
  return res.json({
    ok: true,
    published: false,
    commitSnapshot: snapshot,
    scores: suggested.scores,
    reasons: suggested.reasons,
  });
});

proyectoFinalTeacherRouter.post("/groups/:groupId/proyecto-final/close", async (req: AuthedRequest, res) => {
  const groupId = String(req.params.groupId);
  const body = z
    .object({
      teamKey: z.string().min(1),
      closed: z.boolean(),
    })
    .safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: "invalid_body", message: "Elige el equipo." });
  const group = await prisma.classGroup.findFirst({
    where: { id: groupId, teacherId: req.auth!.userId },
    select: { id: true },
  });
  if (!group) return res.status(404).json({ error: "group_not_found" });
  const teamId = body.data.teamKey.startsWith("project:") ? body.data.teamKey.slice("project:".length) : "";
  const team = await prisma.projectTeam.findFirst({
    where: { id: teamId, groupId },
    select: { id: true },
  });
  if (!team) return res.status(400).json({ error: "invalid_body", message: "Ese equipo no existe." });
  const { anuncio, estado } = await leerEstado(groupId);
  estado.reviewsClosed[body.data.teamKey] = body.data.closed;
  await guardarEstado(groupId, estado, anuncio?.id);
  if (body.data.closed) await aplicarPuntos(groupId, body.data.teamKey, estado);
  else await retirarPuntos(groupId, body.data.teamKey);
  return res.json({ ok: true, reviewsClosed: body.data.closed });
});

export function registerStudentProyectoFinalRoutes(app: import("express").Express) {
  app.get("/student/proyecto-final", requireAuth, requireStudent, async (req: AuthedRequest, res) => {
    const team = await equipoDelAlumno(req.auth!.userId);
    if (!team) {
      const vista = await vistaDePrueba(req.auth!.userId);
      if (vista) return res.json(vista);
      return res.status(400).json({
        error: "no_team",
        message: "No estás en un equipo de proyecto. Pide al docente que te asigne en Roles / Equipos.",
      });
    }
    if (team.groupCode !== "301" && team.groupCode !== "302") {
      return res.status(403).json({ error: "closed", message: "Esta actividad es para los grupos 301 y 302." });
    }
    const [{ estado }, deliveryLock] = await Promise.all([
      leerEstado(team.groupId),
      getTeamProjectDeliveryLock(
        team.groupId,
        team.members.map((member) => ({ id: member.id, displayName: member.displayName })),
      ),
    ]);
    const reviews = (estado.reviews[team.teamKey] ?? []).filter(
      (review) => !review.studentId || review.studentId === req.auth!.userId || team.isLeader,
    );
    return res.json({
      preview: false,
      groupCode: team.groupCode,
      teamKey: team.teamKey,
      teamName: team.teamName,
      isLeader: team.isLeader,
      hasLeader: Boolean(team.leaderId),
      link: estado.links[team.teamKey] ?? null,
      reviewsClosed: Boolean(estado.reviewsClosed[team.teamKey]),
      myScore: estado.reviewsClosed[team.teamKey]
        ? estado.scores[team.teamKey]?.[req.auth!.userId] ?? null
        : null,
      members: team.members,
      reviews,
      scores:
        team.isLeader && estado.reviewsClosed[team.teamKey] ? estado.scores[team.teamKey] ?? {} : {},
      commitSnapshot: null,
      maxPoints: PUNTOS,
      deliveryLock,
      criteria: {
        github: "Toda la actividad pública de cada integrante desde que se publicó el repositorio en GitHub.",
        reporte: "Las anotaciones diarias del REPORTE PROYECTO.",
      },
    });
  });

  app.post("/student/proyecto-final/repo", requireAuth, requireStudent, requireNotPreviewStudent, async (req: AuthedRequest, res) => {
    const team = await equipoDelAlumno(req.auth!.userId);
    if (!team) {
      return res.status(400).json({
        error: "no_team",
        message: "No estás en un equipo de proyecto. Pide al docente que te asigne en Roles / Equipos.",
      });
    }
    if (team.groupCode !== "301" && team.groupCode !== "302") {
      return res.status(403).json({ error: "closed", message: "Esta actividad es para los grupos 301 y 302." });
    }
    if (!team.isLeader) {
      return res.status(403).json({ error: "not_leader", message: "Solo el líder del proyecto guarda la liga de GitHub." });
    }
    const deliveryLock = await getTeamProjectDeliveryLock(
      team.groupId,
      team.members.map((member) => ({ id: member.id, displayName: member.displayName })),
    );
    if (deliveryLock.locked) {
      return res.status(403).json({
        error: "project_locked",
        message: deliveryLock.message,
        deliveryLock,
      });
    }
    const { anuncio, estado } = await leerEstado(team.groupId);
    if (estado.reviewsClosed[team.teamKey]) {
      return res.status(403).json({
        error: "reviews_closed",
        message: "Las revisiones de este equipo ya están cerradas. Ya no se puede cambiar la liga.",
      });
    }
    const link = ligaValida(req.body?.url);
    if (!link) {
      return res.status(400).json({
        error: "invalid_url",
        message: "Pega la liga completa del repositorio. Tiene que empezar con https://github.com/ y traer el usuario y el nombre del proyecto.",
      });
    }
    estado.links[team.teamKey] = link;
    delete estado.commitSnapshots[team.teamKey];
    await guardarEstado(team.groupId, estado, anuncio?.id);
    return res.json({ link });
  });
}

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchAvionSession, fetchBasedatosSession, fetchCrudSession, fetchExtraSession, fetchImproSession, fetchMaquinaSession, fetchTeacherArbol } from "../lib/api";
import { BASEDATOS_TITULO } from "../lib/basedatosScrum";
import { CRUD_TITULO } from "../lib/crudScrum";
import { EXAMEN_TITULO } from "../lib/examScrum";
import { IMPRO_TITULO } from "../lib/improScrum";
import { MAQUINA_TITULO } from "../lib/maquinaScrum";
import type { ClassGroup } from "../lib/types";
import TeacherAvionPanel from "./TeacherAvionPanel";
import TeacherBasedatosPanel from "./TeacherBasedatosPanel";
import TeacherCrudPanel from "./TeacherCrudPanel";
import TeacherSqlScrumPanel from "./TeacherSqlScrumPanel";
import TeacherArbolNavidadPanel from "./TeacherArbolNavidadPanel";
import TeacherReporteProyectoPanel from "./TeacherReporteProyectoPanel";
import TeacherProyectoFinalPanel from "./TeacherProyectoFinalPanel";
import TeacherChecklistSatPanel from "./TeacherChecklistSatPanel";
import TeacherGlosarioPanel from "./TeacherGlosarioPanel";
import TeacherRepoProyectoPanel from "./TeacherRepoProyectoPanel";
import TeacherTkinterGitPanel from "./TeacherTkinterGitPanel";
import TeacherExamenPanel from "./TeacherExamenPanel";
import TeacherExtraPanel from "./TeacherExtraPanel";
import TeacherImproPanel from "./TeacherImproPanel";
import TeacherInterfacePanel from "./TeacherInterfacePanel";
import TeacherMaquinaPanel from "./TeacherMaquinaPanel";
import TeacherTorrePanel from "./TeacherTorrePanel";

export default function TeacherScrumActivitiesPanel({
  groups,
  selectedGroupId,
  onSelectGroup,
}: {
  groups: ClassGroup[];
  selectedGroupId: string;
  onSelectGroup: (id: string) => void;
}) {
  const [current, setCurrent] = useState<
    "list" | "torre" | "avion" | "extra" | "interfaces" | "impro" | "maquina" | "basedatos" | "examen" | "crud" | "bd2" | "bd3" | "tkinter-git" | "repo-proyecto" | "glosario" | "reporte-proyecto" | "proyecto-final" | "checklist-sat" | "arbol-navidad"
  >("list");
  const avionQuery = useQuery({
    queryKey: ["avion-session", selectedGroupId],
    queryFn: () => fetchAvionSession(selectedGroupId),
    enabled: !!selectedGroupId,
  });
  const extraQuery = useQuery({
    queryKey: ["extra-session", selectedGroupId],
    queryFn: () => fetchExtraSession(selectedGroupId),
    enabled: !!selectedGroupId,
  });
  const avionReleased = avionQuery.data?.released ?? false;
  const extraReleased = extraQuery.data?.released ?? false;
  const improQuery = useQuery({
    queryKey: ["impro-session", selectedGroupId],
    queryFn: () => fetchImproSession(selectedGroupId),
    enabled: !!selectedGroupId,
  });
  const improReleased = improQuery.data?.released ?? false;
  const maquinaQuery = useQuery({
    queryKey: ["maquina-session", selectedGroupId],
    queryFn: () => fetchMaquinaSession(selectedGroupId),
    enabled: !!selectedGroupId && current === "list",
  });
  const maquinaReleased = maquinaQuery.data?.released ?? false;
  const basedatosQuery = useQuery({
    queryKey: ["basedatos-session", selectedGroupId],
    queryFn: () => fetchBasedatosSession(selectedGroupId),
    enabled: !!selectedGroupId && current === "list",
  });
  const basedatosReleased = basedatosQuery.data?.released ?? false;
  const crudQuery = useQuery({
    queryKey: ["crud-session", selectedGroupId],
    queryFn: () => fetchCrudSession(selectedGroupId),
    enabled: !!selectedGroupId && current === "list",
  });
  const crudReleased = crudQuery.data?.released ?? false;
  const selectedCode = groups.find((group) => group.id === selectedGroupId)?.code;
  const arbolQuery = useQuery({
    queryKey: ["arbol-navidad", selectedGroupId],
    queryFn: () => fetchTeacherArbol(selectedGroupId),
    enabled: !!selectedGroupId && selectedCode === "301" && (current === "list" || current === "arbol-navidad"),
  });
  const arbolReleased = arbolQuery.data?.released ?? false;

  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-2">
        {groups.map((g) => (
          <button
            key={g.id}
            type="button"
            onClick={() => onSelectGroup(g.id)}
            className={`rounded-xl border px-4 py-2 text-sm font-semibold ${
              g.id === selectedGroupId
                ? "border-sky-400/50 bg-sky-500/15 text-sky-100"
                : "border-white/10 bg-white/5 text-slate-300"
            }`}
          >
            Grupo {g.code}
          </button>
        ))}
      </div>

      {current !== "list" ? (
        <button
          type="button"
          onClick={() => setCurrent("list")}
          className="mb-4 text-sm font-semibold text-sky-200 hover:text-white"
        >
          ← Todas las actividades Scrum
        </button>
      ) : null}

      {current === "arbol-navidad" ? (
        <TeacherArbolNavidadPanel
          groups={groups}
          selectedGroupId={selectedGroupId}
          onSelectGroup={onSelectGroup}
          hideGroupPicker
        />
      ) : current === "reporte-proyecto" ? (
        <TeacherReporteProyectoPanel
          groups={groups}
          selectedGroupId={selectedGroupId}
          onSelectGroup={onSelectGroup}
          hideGroupPicker
        />
      ) : current === "proyecto-final" ? (
        <TeacherProyectoFinalPanel
          groups={groups}
          selectedGroupId={selectedGroupId}
          onSelectGroup={onSelectGroup}
          hideGroupPicker
        />
      ) : current === "checklist-sat" ? (
        <TeacherChecklistSatPanel
          groups={groups}
          selectedGroupId={selectedGroupId}
          onSelectGroup={onSelectGroup}
          hideGroupPicker
        />
      ) : current === "glosario" ? (
        <TeacherGlosarioPanel
          groups={groups}
          selectedGroupId={selectedGroupId}
          onSelectGroup={onSelectGroup}
          hideGroupPicker
        />
      ) : current === "repo-proyecto" ? (
        <TeacherRepoProyectoPanel
          groups={groups}
          selectedGroupId={selectedGroupId}
          onSelectGroup={onSelectGroup}
          hideGroupPicker
        />
      ) : current === "tkinter-git" ? (
        <TeacherTkinterGitPanel
          groups={groups}
          selectedGroupId={selectedGroupId}
          onSelectGroup={onSelectGroup}
          hideGroupPicker
        />
      ) : current === "bd2" || current === "bd3" ? (
        <TeacherSqlScrumPanel
          activityKey={current}
          groups={groups}
          selectedGroupId={selectedGroupId}
          onSelectGroup={onSelectGroup}
          hideGroupPicker
        />
      ) : current === "crud" ? (
        <TeacherCrudPanel
          groups={groups}
          selectedGroupId={selectedGroupId}
          onSelectGroup={onSelectGroup}
          hideGroupPicker
        />
      ) : current === "examen" ? (
        <TeacherExamenPanel
          groups={groups}
          selectedGroupId={selectedGroupId}
          onSelectGroup={onSelectGroup}
          hideGroupPicker
        />
      ) : current === "basedatos" ? (
        <TeacherBasedatosPanel
          groups={groups}
          selectedGroupId={selectedGroupId}
          onSelectGroup={onSelectGroup}
          hideGroupPicker
        />
      ) : current === "maquina" ? (
        <TeacherMaquinaPanel
          groups={groups}
          selectedGroupId={selectedGroupId}
          onSelectGroup={onSelectGroup}
          hideGroupPicker
        />
      ) : current === "impro" ? (
        <TeacherImproPanel
          groups={groups}
          selectedGroupId={selectedGroupId}
          onSelectGroup={onSelectGroup}
          hideGroupPicker
        />
      ) : current === "interfaces" ? (
        <TeacherInterfacePanel
          groups={groups}
          selectedGroupId={selectedGroupId}
          onSelectGroup={onSelectGroup}
          hideGroupPicker
        />
      ) : current === "extra" ? (
        <TeacherExtraPanel
          groups={groups}
          selectedGroupId={selectedGroupId}
          onSelectGroup={onSelectGroup}
          hideGroupPicker
        />
      ) : current === "torre" ? (
        <TeacherTorrePanel
          groups={groups}
          selectedGroupId={selectedGroupId}
          onSelectGroup={onSelectGroup}
          concluded
          hideGroupPicker
        />
      ) : current === "avion" ? (
        <TeacherAvionPanel
          groups={groups}
          selectedGroupId={selectedGroupId}
          onSelectGroup={onSelectGroup}
          hideGroupPicker
        />
      ) : (
        <div className="space-y-4">
          <section className="glass p-5">
            <h2 className="text-lg font-bold text-white">Actividades — Scrum</h2>
            <p className="mt-1 text-sm text-slate-400">
              Hoy está abierto REPORTE PROYECTO, en días hábiles del 20 de noviembre al 10 de diciembre. Es el reporte diario del líder y todavía no lleva calificación.
            </p>
          </section>

          <button
            type="button"
            onClick={() => setCurrent("arbol-navidad")}
            className="glass flex w-full items-start justify-between gap-3 p-5 text-left hover:bg-white/5"
          >
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-rose-200">Actividad Scrum · grupo 301</p>
              <h3 className="mt-1 text-xl font-bold text-white">Propuesta Árbol de Navidad</h3>
              <p className="mt-1 text-sm text-slate-400">
                Cada alumno escribe su propuesta y sube un PDF de imágenes de máximo 5 MB. No hay calificación.
                {selectedCode === "301"
                  ? arbolReleased
                    ? " Ya está liberada."
                    : " Sin liberar: los alumnos no la ven."
                  : " Ábrela con el grupo 301 seleccionado."}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setCurrent("reporte-proyecto")}
            className="glass flex w-full items-start justify-between gap-3 p-5 text-left hover:bg-white/5"
          >
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-sky-300">Actividad Scrum · hoy</p>
              <h3 className="mt-1 text-xl font-bold text-white">REPORTE PROYECTO</h3>
              <p className="mt-1 text-sm text-slate-400">
                El líder reporta cada día hábil, del viernes 20 de noviembre al jueves 10 de diciembre, qué hace cada
                integrante, su evidencia y los commits del repositorio. Las observaciones te llegan aquí. Por ahora no pone
                calificación.
              </p>
            </div>
            <span className="shrink-0 rounded-full border border-sky-400/40 bg-sky-500/15 px-3 py-1 text-xs font-bold uppercase tracking-wide text-sky-100">
              Publicada
            </span>
          </button>

          <button
            type="button"
            onClick={() => setCurrent("proyecto-final")}
            className="glass flex w-full items-start justify-between gap-3 p-5 text-left hover:bg-white/5"
          >
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-emerald-300">Actividad Scrum · hoy</p>
              <h3 className="mt-1 text-xl font-bold text-white">Proyecto Final</h3>
              <p className="mt-1 text-sm text-slate-400">
                Calificación 0–8 según toda la actividad en GitHub desde que se publicó el repo y las anotaciones diarias
                del REPORTE PROYECTO. Dejas revisiones y notas (provisional hasta cerrar). Grupos 301 y 302.
              </p>
            </div>
            <span className="shrink-0 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3 py-1 text-xs font-bold uppercase tracking-wide text-emerald-100">
              Publicada
            </span>
          </button>

          <button
            type="button"
            onClick={() => setCurrent("checklist-sat")}
            className="glass flex w-full items-start justify-between gap-3 p-5 text-left hover:bg-white/5"
          >
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-amber-300">Actividad Scrum · hoy</p>
              <h3 className="mt-1 text-xl font-bold text-white">Checklist SAT</h3>
              <p className="mt-1 text-sm text-slate-400">
                Evalúa el Sistema de Alerta Temprana (Primaria Nezahualcoyotl) con la checklist oficial. Marcas
                criterios, anotas observaciones y publicas hasta 8 puntos por equipo. Los alumnos ven la checklist y,
                al publicar, su avance y calificación.
              </p>
            </div>
            <span className="shrink-0 rounded-full border border-amber-400/40 bg-amber-500/15 px-3 py-1 text-xs font-bold uppercase tracking-wide text-amber-100">
              Publicada
            </span>
          </button>

          <button
            type="button"
            onClick={() => setCurrent("glosario")}
            className="glass flex w-full items-start justify-between gap-3 p-5 text-left hover:bg-white/5"
          >
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-teal-300">Actividad Scrum · hoy</p>
              <h3 className="mt-1 text-xl font-bold text-white">Glosario Bilingüe</h3>
              <p className="mt-1 text-sm text-slate-400">
                Palabra clave y su descripción, más el reporte de cómo funciona la aplicación, para quién va y su objetivo.
                Un PDF de máximo 3 MB. Los grupos 301 y 302 lo pueden subir hasta las 6:00 p. m. del miércoles 25, con máxima de 1000.
              </p>
            </div>
            <span className="shrink-0 rounded-full border border-teal-400/40 bg-teal-500/15 px-3 py-1 text-xs font-bold uppercase tracking-wide text-teal-100">
              Publicada
            </span>
          </button>

          <button
            type="button"
            onClick={() => setCurrent("repo-proyecto")}
            className="glass flex w-full items-start justify-between gap-3 p-5 text-left hover:bg-white/5"
          >
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-violet-300">Actividad Scrum · hoy</p>
              <h3 className="mt-1 text-xl font-bold text-white">Repositorio Proyecto en GitHub</h3>
              <p className="mt-1 text-sm text-slate-400">
                Grupos 301 y 302, hasta las 6:00 p. m. del miércoles 25, máxima 3000. El líder
                anota a cada compañero las veces que haga falta. Tú ves esas notas y publicas la calificación.
              </p>
            </div>
            <span className="shrink-0 rounded-full border border-violet-400/40 bg-violet-500/15 px-3 py-1 text-xs font-bold uppercase tracking-wide text-violet-100">
              Publicada
            </span>
          </button>

          <details className="glass p-4">
            <summary className="cursor-pointer list-none text-sm font-semibold text-slate-200 [&::-webkit-details-marker]:hidden">
              Actividades Scrum anteriores
            </summary>
            <div className="mt-3 space-y-3">
          <button
            type="button"
            onClick={() => setCurrent("tkinter-git")}
            className="glass flex w-full items-start justify-between gap-3 p-5 text-left hover:bg-white/5"
          >
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-sky-300">Actividad Scrum · hoy</p>
              <h3 className="mt-1 text-xl font-bold text-white">ACTIVIDAD TKINTER EN GIT</h3>
              <p className="mt-1 text-sm text-slate-400">
                Cada equipo tiene un programa distinto, con base de datos y CRUD. Los grupos 301 y 302 suben el PDF
                hasta las 6:00 p. m. del miércoles 25. La liberas cuando quieras.
              </p>
            </div>
            <span className="shrink-0 rounded-full border border-amber-400/40 bg-amber-500/15 px-3 py-1 text-xs font-bold uppercase tracking-wide text-amber-100">
              La liberas tú
            </span>
          </button>

          <button
            type="button"
            onClick={() => setCurrent("bd2")}
            className="glass flex w-full items-start justify-between gap-3 p-5 text-left hover:bg-white/5"
          >
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-emerald-300">Actividad Scrum · hoy</p>
              <h3 className="mt-1 text-xl font-bold text-white">ACTIVIDAD BASE DE DATOS II</h3>
              <p className="mt-1 text-sm text-slate-400">
                Base UNIFORME. Los grupos 301 y 302 la pueden subir hasta las 6:00 p. m. del miércoles 25 y vale 2000 puntos.
              </p>
            </div>
            <span className="shrink-0 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3 py-1 text-xs font-bold uppercase tracking-wide text-emerald-100">
              Publicada
            </span>
          </button>

          <button
            type="button"
            onClick={() => setCurrent("bd3")}
            className="glass flex w-full items-start justify-between gap-3 p-5 text-left hover:bg-white/5"
          >
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-emerald-300">Actividad Scrum · hoy</p>
              <h3 className="mt-1 text-xl font-bold text-white">ACTIVIDAD BASE DE DATOS III</h3>
              <p className="mt-1 text-sm text-slate-400">
                Base TALLER. Los grupos 301 y 302 la pueden subir hasta las 6:00 p. m. del miércoles 25 y vale 2000 puntos.
              </p>
            </div>
            <span className="shrink-0 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3 py-1 text-xs font-bold uppercase tracking-wide text-emerald-100">
              Publicada
            </span>
          </button>

          <button
            type="button"
            onClick={() => setCurrent("crud")}
            className="glass flex w-full items-start justify-between gap-3 p-5 text-left hover:bg-white/5"
          >
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-emerald-300">Actividad Scrum</p>
              <h3 className="mt-1 text-xl font-bold text-white">{CRUD_TITULO}</h3>
              <p className="mt-1 text-sm text-slate-400">
                El líder asigna grupos, docentes, alumnos, asistencias e incidencias. Cada integrante crea la base y su
                tabla. Un compañero sube el PDF donde se ve a todos trabajando y los resultados.
              </p>
            </div>
            <span
              className={`shrink-0 rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-wide ${
                crudReleased
                  ? "border-amber-400/40 bg-amber-500/15 text-amber-100"
                  : "border-emerald-400/40 bg-emerald-500/15 text-emerald-100"
              }`}
            >
              {crudReleased ? "Liberada en este grupo" : "Lista para liberar"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setCurrent("examen")}
            className="glass flex w-full items-start justify-between gap-3 p-5 text-left hover:bg-white/5"
          >
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-amber-200">Cierre del parcial</p>
              <h3 className="mt-1 text-xl font-bold text-white">{EXAMEN_TITULO}</h3>
              <p className="mt-1 text-sm text-slate-400">
                Solo el grupo 302. Cada alumno sube un PDF de su examen, con carátula, nombre, fecha y
                margen amarillo. Máximo 3 MB. Hoy, hasta las 5:00 p. m.
              </p>
            </div>
            <span className="shrink-0 rounded-full border border-amber-400/40 bg-amber-500/15 px-3 py-1 text-xs font-bold uppercase tracking-wide text-amber-100">
              Solo 302
            </span>
          </button>

          <button
            type="button"
            onClick={() => setCurrent("basedatos")}
            className="glass flex w-full items-start justify-between gap-3 p-5 text-left hover:bg-white/5"
          >
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-sky-300">Actividad Scrum</p>
              <h3 className="mt-1 text-xl font-bold text-white">{BASEDATOS_TITULO}</h3>
              <p className="mt-1 text-sm text-slate-400">
                Hoy. Un PDF por equipo, máximo 5 MB, con carátula. Cada sección lleva título: diagrama,
                modelo relacional, el script completo y capturas de todas las pantallas. 3000 puntos.
              </p>
            </div>
            <span
              className={`shrink-0 rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-wide ${
                basedatosReleased
                  ? "border-amber-400/40 bg-amber-500/15 text-amber-100"
                  : "border-sky-400/40 bg-sky-500/15 text-sky-100"
              }`}
            >
              {basedatosReleased ? "Liberada en este grupo" : "Lista para liberar"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setCurrent("maquina")}
            className="glass flex w-full items-start justify-between gap-3 p-5 text-left hover:bg-white/5"
          >
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-lime-300">Actividad Scrum</p>
              <h3 className="mt-1 text-xl font-bold text-white">{MAQUINA_TITULO}</h3>
              <p className="mt-1 text-sm text-slate-400">
                Equipos de Roles / Equipos. 60 minutos. Construyen una máquina de por lo menos 40 cm. La
                pieza entra por la boca verde, cruza las 12 etapas como obstáculos y sale por la boca roja. 1000 Firmas.
              </p>
            </div>
            <span
              className={`shrink-0 rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-wide ${
                maquinaReleased
                  ? "border-amber-400/40 bg-amber-500/15 text-amber-100"
                  : "border-lime-400/40 bg-lime-500/15 text-lime-100"
              }`}
            >
              {maquinaReleased ? "Liberada en este grupo" : "Lista para liberar"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setCurrent("impro")}
            className="glass flex w-full items-start justify-between gap-3 p-5 text-left hover:bg-white/5"
          >
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-orange-300">Actividad Scrum</p>
              <h3 className="mt-1 text-xl font-bold text-white">{IMPRO_TITULO}</h3>
              <p className="mt-1 text-sm text-slate-400">
                Equipos de Roles / Equipos. 50 minutos. El pop-up muestra una parte de su programa. Al
                iniciar el reloj salen por más material. Mide mínimo 30 cm de ancho por 30 cm de alto.
                1000 Firmas.
              </p>
            </div>
            <span
              className={`shrink-0 rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-wide ${
                improReleased
                  ? "border-amber-400/40 bg-amber-500/15 text-amber-100"
                  : "border-orange-400/40 bg-orange-500/15 text-orange-100"
              }`}
            >
              {improReleased ? "Liberada en este grupo" : "Lista para liberar"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setCurrent("interfaces")}
            className="glass flex w-full items-start justify-between gap-3 p-5 text-left hover:bg-white/5"
          >
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-violet-300">Actividad de equipo</p>
              <h3 className="mt-1 text-xl font-bold text-white">Diseño de Interfaces Proyecto</h3>
              <p className="mt-1 text-sm text-slate-400">
                Equipos de Roles / Equipos. Lista de cotejo de 3,000 firmas. El puntaje es el promedio de
                tu evaluación y la coevaluación de los líderes.
              </p>
            </div>
            <span className="shrink-0 rounded-full border border-violet-400/40 bg-violet-500/15 px-3 py-1 text-xs font-bold uppercase tracking-wide text-violet-100">
              Notas en vivo
            </span>
          </button>

          <button
            type="button"
            onClick={() => setCurrent("extra")}
            className="glass flex w-full items-start justify-between gap-3 p-5 text-left hover:bg-white/5"
          >
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-rose-300">Actividad Scrum</p>
              <h3 className="mt-1 text-xl font-bold text-white">Plan de Acción Proyecto</h3>
              <p className="mt-1 text-sm text-slate-400">
                Paso 3: interfaces de su app Tkinter. Equipos de Roles / Equipos en 301 y 302. 3000
                Firmas (bajan con tus notas). Cartulina, hojas, pegamento, diurex, periódico/revistas.
              </p>
            </div>
            <span
              className={`shrink-0 rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-wide ${
                extraReleased
                  ? "border-amber-400/40 bg-amber-500/15 text-amber-100"
                  : "border-rose-400/40 bg-rose-500/15 text-rose-100"
              }`}
            >
              {extraReleased ? "Liberada en 301 y 302" : "Lista para liberar"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setCurrent("torre")}
            className="glass flex w-full items-start justify-between gap-3 p-5 text-left hover:bg-white/5"
          >
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Reto colaborativo</p>
              <h3 className="mt-1 text-xl font-bold text-white">Torre Tkinter</h3>
              <p className="mt-1 text-sm text-slate-400">
                Torre de popotes con banderillas Tkinter. Ya se realizó; queda como registro.
              </p>
            </div>
            <span className="shrink-0 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3 py-1 text-xs font-bold uppercase tracking-wide text-emerald-100">
              Concluido
            </span>
          </button>

          <button
            type="button"
            onClick={() => setCurrent("avion")}
            className="glass flex w-full items-start justify-between gap-3 p-5 text-left hover:bg-white/5"
          >
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-sky-300">Actividad Scrum</p>
              <h3 className="mt-1 text-xl font-bold text-white">Sprint aéreo</h3>
              <p className="mt-1 text-sm text-slate-400">
                Avión de cascarón, palillos y palos de paleta que vuele lejos y no se desarme. Nombre del
                equipo, diseño y 45 minutos. Todos construyen.
              </p>
            </div>
            <span
              className={`shrink-0 rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-wide ${
                avionReleased
                  ? "border-amber-400/40 bg-amber-500/15 text-amber-100"
                  : "border-sky-400/40 bg-sky-500/15 text-sky-100"
              }`}
            >
              {avionReleased ? "Liberada" : "Solo prueba"}
            </span>
          </button>
            </div>
          </details>
        </div>
      )}
    </div>
  );
}

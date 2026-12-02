import type { ReactNode } from "react";

/** Contrae actividades Scrum anteriores; el alumno puede expandirlas al tocar. */
export default function StudentScrumFold({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="mb-6">
      <summary className="glass cursor-pointer list-none border border-white/10 px-4 py-3 [&::-webkit-details-marker]:hidden">
        <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
          Actividad Scrum anterior · tocar para ver
        </p>
        <p className="mt-1 text-lg font-bold text-white">{title}</p>
      </summary>
      <div className="mt-2">{children}</div>
    </details>
  );
}

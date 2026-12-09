import type { ProjectDeliveryLock } from "../lib/api";

export default function ProjectDeliveryLockBanner({
  lock,
  compact = false,
}: {
  lock?: ProjectDeliveryLock | null;
  compact?: boolean;
}) {
  if (!lock?.locked) return null;

  return (
    <div
      className={`rounded-2xl border border-rose-400/40 bg-rose-500/10 ${compact ? "mt-3 p-3" : "mt-4 p-4"}`}
    >
      <p className="text-xs font-bold uppercase tracking-widest text-rose-200">Candado de entrega</p>
      <p className={`mt-1 font-semibold text-rose-50 ${compact ? "text-sm" : "text-sm sm:text-base"}`}>
        {lock.message}
      </p>
      {lock.debtors.length > 0 ? (
        <ul className="mt-3 space-y-2">
          {lock.debtors.map((debtor) => (
            <li key={debtor.studentId} className="rounded-xl border border-rose-400/20 bg-slate-950/40 p-3">
              <p className="text-sm font-semibold text-white">{debtor.displayName}</p>
              <p className="mt-1 text-xs text-rose-100/90">
                Debe: {debtor.missing.map((item) => item.name).join(" · ")}
              </p>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

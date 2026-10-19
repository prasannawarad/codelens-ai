import { SCORE_BANDS, SEVERITY_META, SEVERITY_ORDER } from '../lib/score';

// Explains the color language used across the report: score bands and issue severities.
export default function ColorLegend() {
  return (
    <details className="panel group px-4 py-3 text-xs" open={false}>
      <summary className="flex min-h-[32px] cursor-pointer list-none items-center justify-between gap-3">
        <span className="microlabel">How to read the colors</span>
        <span className="font-mono text-fog transition-transform group-open:rotate-180" aria-hidden="true">
          ▾
        </span>
      </summary>
      <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <p className="microlabel mb-2">Score</p>
          <ul className="space-y-1.5">
            {SCORE_BANDS.map((b) => (
              <li key={b.name} className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: b.hex }} />
                <span className="w-14 font-mono text-mist">{b.range}</span>
                <span className="text-fog">
                  <span className="capitalize text-mist">{b.name}</span> — {b.hint}
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="microlabel mb-2">Issue severity</p>
          <ul className="space-y-1.5">
            {SEVERITY_ORDER.map((s) => (
              <li key={s} className="flex items-center gap-2">
                <span className={`h-2.5 w-1 shrink-0 rounded-sm ${SEVERITY_META[s].bar}`} />
                <span className="w-16 font-mono text-mist">
                  {SEVERITY_META[s].glyph} {SEVERITY_META[s].label}
                </span>
                <span className="text-fog">{SEVERITY_META[s].hint}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </details>
  );
}

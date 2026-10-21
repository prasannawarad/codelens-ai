// Per-file static metrics table from Audit.staticMetrics.
const WARN_COMPLEXITY = 10;
const WARN_DUP_PCT = 10;

export default function MetricsPanel({ staticMetrics }) {
  if (!staticMetrics?.perFile?.length) return null;
  const { perFile, totals } = staticMetrics;
  return (
    <div className="panel overflow-hidden">
      <div className="panel-header">
        <div>
          <h3 className="text-sm font-semibold text-snow">Static metrics</h3>
          <p className="mt-0.5 text-xs text-fog">
            Deterministic, no AI — token and line-window approximations.
          </p>
        </div>
        <span className="hidden font-mono text-[11px] text-fog sm:inline">
          {totals.loc} LOC · avg cx {totals.avgComplexity} · dup {totals.duplicationPct}%
        </span>
      </div>
      <ul className="divide-y divide-edge/70 md:hidden">
        {perFile.map((f) => (
          <li key={f.filename} className="px-4 py-3">
            <p className="truncate font-mono text-xs text-snow">{f.filename}</p>
            <dl className="mt-2 grid grid-cols-4 gap-2 font-mono text-xs">
              {[
                ['LOC', f.loc, false],
                ['Cx', f.complexity, f.complexity > WARN_COMPLEXITY],
                ['Max fn', f.maxFunctionLength, false],
                ['Dup', `${f.duplicationPct}%`, f.duplicationPct > WARN_DUP_PCT],
              ].map(([k, v, warn]) => (
                <div key={k}>
                  <dt className="microlabel !text-[9.5px]">{k}</dt>
                  <dd className={warn ? 'text-amber-400' : 'text-mist'}>{v}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-left text-sm">
          <thead>
            <tr>
              {['File', 'LOC', 'Complexity', 'Max fn length', 'Duplication'].map((h) => (
                <th key={h} className="microlabel px-4 py-2.5 !font-medium">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="font-mono text-xs">
            {perFile.map((f) => (
              <tr key={f.filename} className="border-t border-edge/70 text-mist transition-colors hover:bg-ink-850">
                <td className="px-4 py-2.5">{f.filename}</td>
                <td className="px-4 py-2.5">{f.loc}</td>
                <td className={`px-4 py-2.5 ${f.complexity > WARN_COMPLEXITY ? 'text-amber-400' : ''}`}>
                  {f.complexity}
                </td>
                <td className="px-4 py-2.5">{f.maxFunctionLength}</td>
                <td className={`px-4 py-2.5 ${f.duplicationPct > WARN_DUP_PCT ? 'text-amber-400' : ''}`}>
                  {f.duplicationPct}%
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

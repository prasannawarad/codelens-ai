// Per-file static metrics table from Audit.staticMetrics.
const WARN_COMPLEXITY = 10;
const WARN_DUP_PCT = 10;

// Over-threshold values carry a glyph and hidden text, so amber is not the only cue.
function Metric({ value, limit, unit = '' }) {
  if (!(value > limit)) return `${value}${unit}`;
  return (
    <span className="relative whitespace-nowrap text-amber-400">
      {value}
      {unit}
      <span aria-hidden="true" className="ml-1">
        {'\u26A0\uFE0E'}
      </span>
      <span className="sr-only">
        {' '}
        over the {limit}
        {unit} threshold
      </span>
    </span>
  );
}

export default function MetricsPanel({ staticMetrics }) {
  if (!staticMetrics?.perFile?.length) return null;
  const { perFile, totals } = staticMetrics;
  return (
    <div className="panel overflow-hidden">
      <div className="panel-header max-sm:flex-wrap">
        <div>
          <h3 className="text-sm font-semibold text-snow">Static metrics</h3>
          <p className="mt-0.5 text-xs text-fog">
            Deterministic, no AI — token and line-window approximations.
          </p>
        </div>
        <span className="font-mono text-[11px] text-fog">
          {totals.loc} LOC · avg cx {totals.avgComplexity} · dup {totals.duplicationPct}%
        </span>
      </div>
      <ul className="divide-y divide-edge/70 md:hidden">
        {perFile.map((f) => (
          <li key={f.filename} className="px-4 py-3">
            <p className="truncate font-mono text-xs text-snow" title={f.filename}>{f.filename}</p>
            <dl className="mt-2 grid grid-cols-4 gap-2 font-mono text-xs">
              {[
                ['LOC', f.loc],
                ['Cx', <Metric value={f.complexity} limit={WARN_COMPLEXITY} />],
                ['Max fn', f.maxFunctionLength],
                ['Dup', <Metric value={f.duplicationPct} limit={WARN_DUP_PCT} unit="%" />],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt className="microlabel !text-[9.5px]">{k}</dt>
                  <dd className="text-mist">{v}</dd>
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
                <td className="px-4 py-2.5">
                  <span className="block max-w-[15rem] truncate lg:max-w-[30rem] xl:max-w-[44rem]" title={f.filename}>
                    {f.filename}
                  </span>
                </td>
                <td className="px-4 py-2.5">{f.loc}</td>
                <td className="px-4 py-2.5">
                  <Metric value={f.complexity} limit={WARN_COMPLEXITY} />
                </td>
                <td className="px-4 py-2.5">{f.maxFunctionLength}</td>
                <td className="px-4 py-2.5">
                  <Metric value={f.duplicationPct} limit={WARN_DUP_PCT} unit="%" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

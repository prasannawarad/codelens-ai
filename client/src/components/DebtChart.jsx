import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { scoreBand } from '../lib/score';

function BandDot({ cx, cy, payload, dataKey }) {
  if (cx == null || cy == null) return null;
  const band = scoreBand(payload[dataKey]);
  return <circle cx={cx} cy={cy} r={4} fill={band.hex} stroke="#08090c" strokeWidth={1.5} />;
}

function AuditTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const audit = payload[0].payload;
  return (
    <div className="rounded-lg border border-edge-bright bg-ink-900 px-3 py-2.5 text-xs shadow-2xl">
      <p className="mb-1 font-mono text-fog">{audit.label}</p>
      <p className="text-snow">
        Overall <span className="font-mono font-semibold">{audit.overallScore ?? '—'}</span> · Debt{' '}
        <span className="font-mono font-semibold">{audit.debtScore ?? '—'}</span>
      </p>
      <p className="mt-0.5 text-fog">
        {audit.totalIssues} issues ({audit.criticalCount} critical)
        {audit.incremental
          ? ` · ${audit.analyzedFileCount} analyzed / ${audit.reusedFileCount} reused`
          : ''}
      </p>
    </div>
  );
}

// Line chart of overallScore + debtScore across completed audits.
export default function DebtChart({ audits }) {
  const data = audits
    .filter((a) => a.status === 'completed')
    .map((a) => {
      const when = new Date(a.completedAt || a.createdAt);
      return {
        ...a,
        day: when.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        label: when.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
      };
    });

  if (data.length === 0) {
    return (
      <p className="p-8 text-center text-sm text-fog">
        No completed audits yet — run one to start the timeline.
      </p>
    );
  }

  // Recharts animates lines in JS, so the reduced-motion rule in index.css cannot reach it.
  const animate = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  return (
    <div className="h-60 sm:h-80">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 10, right: 28, bottom: 5, left: -15 }}>
          <CartesianGrid stroke="var(--color-edge)" strokeDasharray="3 3" />
          <XAxis dataKey="day" minTickGap={28} tick={{ fill: 'var(--color-fog)', fontSize: 11, fontFamily: 'IBM Plex Mono' }} stroke="var(--color-edge-bright)" />
          <YAxis domain={[0, 100]} tick={{ fill: 'var(--color-fog)', fontSize: 11, fontFamily: 'IBM Plex Mono' }} stroke="var(--color-edge-bright)" />
          <Tooltip content={<AuditTooltip />} />
          <Legend wrapperStyle={{ fontSize: 12, color: 'var(--color-mist)' }} />
          <Line
            name="Overall score"
            type="monotone"
            dataKey="overallScore"
            stroke="#bdef3f"
            strokeWidth={2}
            dot={<BandDot dataKey="overallScore" />}
            isAnimationActive={animate}
          />
          <Line
            name="Debt score"
            type="monotone"
            dataKey="debtScore"
            stroke="#7d8494"
            strokeWidth={1.5}
            strokeDasharray="5 3"
            dot={<BandDot dataKey="debtScore" />}
            isAnimationActive={animate}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

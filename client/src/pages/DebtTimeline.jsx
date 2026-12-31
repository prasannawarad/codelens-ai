import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api, { apiError } from '../api/client';
import DebtChart from '../components/DebtChart';
import Skeleton from '../components/Skeleton';
import { timeAgo, scoreBand, statusClass } from '../lib/score';

export default function DebtTimeline() {
  const { id } = useParams();
  const [audits, setAudits] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api
      .get(`/api/projects/${id}/audits`)
      .then(({ data }) => setAudits(data))
      .catch((err) => setError(apiError(err, 'Failed to load audit history')));
  }, [id]);

  const rows = (audits || []).slice().reverse();

  if (error) return <p className="alert-error">{error}</p>;
  if (!audits) {
    return (
      <div className="space-y-6" role="status" aria-label="Loading audit history">
        <Skeleton className="h-12 w-full max-w-md" />
        <Skeleton className="h-72" />
        <Skeleton className="h-48" />
      </div>
    );
  }

  return (
    <div>
      <div className="rise mb-6 flex flex-wrap items-center gap-3">
        <div>
          <h1 className="font-display text-[clamp(1.25rem,1rem+1.2vw,1.375rem)] font-semibold tracking-tight text-snow">
            Debt timeline
          </h1>
          <p className="mt-0.5 text-sm text-fog">
            Overall and debt scores across every completed audit — the trend is the point.
          </p>
        </div>
        <Link to={`/projects/${id}`} className="btn-ghost ml-auto">
          Back to project
        </Link>
      </div>

      <div className="rise panel mb-6 p-4" style={{ animationDelay: '60ms' }}>
        <DebtChart audits={audits} />
      </div>

      <div className="rise panel overflow-hidden" style={{ animationDelay: '120ms' }}>
        <div className="panel-header">
          <h2 className="text-sm font-semibold text-snow">Audit history</h2>
          <span className="font-mono text-[11px] text-fog">{audits.length} runs</span>
        </div>
        <ul className="divide-y divide-edge/70 md:hidden">
          {rows.map((a) => {
              const band = scoreBand(a.overallScore);
              return (
                <li key={a.id} className="flex items-center gap-3 px-4 py-3">
                  <div className="flex shrink-0 flex-col items-center gap-1">
                    <span
                      className={`flex h-11 w-11 items-center justify-center rounded-full border font-mono text-sm font-semibold ${band.text} ${band.bg}`}
                      style={{ borderColor: band.hex + '66' }}
                    >
                      {a.overallScore != null ? Math.round(a.overallScore) : '—'}
                    </span>
                    {a.overallScore != null && (
                      <span className={`font-mono text-[9px] font-medium uppercase leading-none tracking-[0.1em] ${band.text}`}>
                        {band.name}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-snow">
                      {timeAgo(a.completedAt || a.createdAt)}
                      <span
                        className={`ml-2 font-mono text-xs ${statusClass(a.status)}`}
                      >
                        {a.status}
                      </span>
                    </p>
                    <p className="font-mono text-xs text-fog">
                      debt {a.debtScore != null ? Math.round(a.debtScore) : '—'}
                      {a.status === 'completed' ? ` · ${a.totalIssues} issues (${a.criticalCount}\u00a0crit)` : ''}
                      {' · '}
                      {a.incremental ? 'incremental' : 'full'}
                      {a.trigger === 'ci' ? ' · ci' : ''}
                    </p>
                  </div>
                  {a.status === 'completed' && (
                    <Link
                      to={`/audits/${a.id}`}
                      className="flex min-h-[44px] items-center px-2 text-xs font-medium text-volt-400"
                    >
                      View
                    </Link>
                  )}
                </li>
              );
            })}
        </ul>
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-left text-sm">
            <thead>
              <tr>
                {['When', 'Status', 'Overall', 'Debt', 'Issues', 'Mode', ''].map((h, i) => (
                  <th key={i} className="microlabel px-4 py-2.5 !font-medium">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((a) => {
                  const band = scoreBand(a.overallScore);
                  return (
                    <tr key={a.id} className="border-t border-edge/70 transition-colors hover:bg-ink-850">
                      <td className="px-4 py-2.5 text-fog">{timeAgo(a.completedAt || a.createdAt)}</td>
                      <td className="px-4 py-2.5">
                        <span
                          className={`font-mono text-xs ${statusClass(a.status)}`}
                        >
                          {a.status}
                        </span>
                      </td>
                      <td className={`px-4 py-2.5 font-mono font-semibold ${band.text}`}>
                        {a.overallScore != null ? Math.round(a.overallScore) : '—'}{' '}
                        {a.overallScore != null && (
                          <span className="text-xs font-medium">{band.name}</span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-mist">
                        {a.debtScore != null ? Math.round(a.debtScore) : '—'}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-mist">
                        {a.status === 'completed' ? `${a.totalIssues} (${a.criticalCount} crit)` : '—'}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-xs text-fog">
                        {a.incremental
                          ? `incr ${a.analyzedFileCount}/${a.analyzedFileCount + a.reusedFileCount}`
                          : 'full'}
                        {a.trigger === 'ci' ? ' · ci' : ''}
                      </td>
                      <td className="px-4 py-2.5">
                        {a.status === 'completed' && (
                          <Link
                            to={`/audits/${a.id}`}
                            className="text-xs font-medium text-volt-400 hover:text-volt-300"
                          >
                            View report
                          </Link>
                        )}
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

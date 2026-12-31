// Score bands (§10): 0–40 red, 41–70 amber, 71–85 blue, 86–100 green.
// One table drives scoreBand() and the ColorLegend, so they cannot drift.
export const SCORE_BANDS = [
  { max: 40, name: 'poor', range: '0–40', hex: '#f4564e', text: 'text-red-400', bg: 'bg-red-500/15', hint: 'Needs urgent work' },
  { max: 70, name: 'fair', range: '41–70', hex: '#f5a623', text: 'text-amber-400', bg: 'bg-amber-500/15', hint: 'Room to improve' },
  { max: 85, name: 'good', range: '71–85', hex: '#4d9fff', text: 'text-blue-400', bg: 'bg-blue-500/15', hint: 'Solid' },
  { max: 100, name: 'great', range: '86–100', hex: '#3ddc84', text: 'text-emerald-400', bg: 'bg-emerald-500/15', hint: 'Excellent' },
];
const NO_SCORE = { name: 'none', hex: '#7d8494', text: 'text-fog', bg: 'bg-ink-800' };

export function scoreBand(score) {
  if (score == null) return NO_SCORE;
  return SCORE_BANDS.find((b) => score <= b.max) || SCORE_BANDS[SCORE_BANDS.length - 1];
}

export const SEVERITY_ORDER = ['critical', 'high', 'medium', 'low'];

// Severity carries a glyph + label as well as a hue, so it never relies on color alone.
export const SEVERITY_META = {
  critical: { label: 'Critical', glyph: '●', hint: 'Fix before shipping', bar: 'bg-red-500', chip: 'text-red-400 border-red-500/40 bg-red-500/10' },
  high: { label: 'High', glyph: '▲', hint: 'Fix soon', bar: 'bg-orange-400', chip: 'text-orange-400 border-orange-500/40 bg-orange-500/10' },
  medium: { label: 'Medium', glyph: '◆', hint: 'Plan a fix', bar: 'bg-amber-300', chip: 'text-amber-300 border-amber-500/40 bg-amber-500/10' },
  low: { label: 'Low', glyph: '○', hint: 'Nice to have', bar: 'bg-slate-500', chip: 'text-fog border-edge-bright bg-ink-800/60' },
};

export const SEVERITY_STYLES = Object.fromEntries(
  Object.entries(SEVERITY_META).map(([k, v]) => [k, v.chip])
);

export function statusClass(status) {
  if (status === 'completed') return 'text-emerald-400';
  if (status === 'failed') return 'text-red-400';
  return 'text-amber-400';
}

export function timeAgo(dateish) {
  if (!dateish) return 'never';
  const seconds = Math.floor((Date.now() - new Date(dateish).getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(dateish).toLocaleDateString();
}

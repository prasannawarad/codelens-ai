// Score bands (§10): 0–40 red, 41–70 amber, 71–85 blue, 86–100 green.
export function scoreBand(score) {
  if (score == null) return { name: 'none', hex: '#7d8494', text: 'text-fog', bg: 'bg-ink-800' };
  if (score <= 40) return { name: 'poor', hex: '#f4564e', text: 'text-red-400', bg: 'bg-red-500/15' };
  if (score <= 70) return { name: 'fair', hex: '#f5a623', text: 'text-amber-400', bg: 'bg-amber-500/15' };
  if (score <= 85) return { name: 'good', hex: '#4d9fff', text: 'text-blue-400', bg: 'bg-blue-500/15' };
  return { name: 'great', hex: '#3ddc84', text: 'text-emerald-400', bg: 'bg-emerald-500/15' };
}

export const SEVERITY_ORDER = ['critical', 'high', 'medium', 'low'];

export const SEVERITY_STYLES = {
  critical: 'text-red-400 border-red-500/40 bg-red-500/10',
  high: 'text-orange-400 border-orange-500/40 bg-orange-500/10',
  medium: 'text-amber-300 border-amber-500/40 bg-amber-500/10',
  low: 'text-fog border-edge-bright bg-ink-800/60',
};

// Severity carries a glyph + label as well as a hue, so it never relies on color alone.
export const SEVERITY_META = {
  critical: { label: 'Critical', glyph: '●', bar: 'bg-red-500', hint: 'Fix before shipping' },
  high: { label: 'High', glyph: '▲', bar: 'bg-orange-400', hint: 'Fix soon' },
  medium: { label: 'Medium', glyph: '◆', bar: 'bg-amber-300', hint: 'Plan a fix' },
  low: { label: 'Low', glyph: '○', bar: 'bg-slate-500', hint: 'Nice to have' },
};

export const SCORE_BANDS = [
  { name: 'poor', range: '0–40', hex: '#f4564e', hint: 'Needs urgent work' },
  { name: 'fair', range: '41–70', hex: '#f5a623', hint: 'Room to improve' },
  { name: 'good', range: '71–85', hex: '#4d9fff', hint: 'Solid' },
  { name: 'great', range: '86–100', hex: '#3ddc84', hint: 'Excellent' },
];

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

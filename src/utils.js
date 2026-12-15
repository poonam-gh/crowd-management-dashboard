// Start of a calendar day (+offsetDays) in an IANA timezone, as UTC epoch millis.
export function dayStartMs(tz, offsetDays = 0, now = Date.now()) {
  const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' });
  const [y, m, d] = fmt.format(now).split('-').map(Number);
  const guess = Date.UTC(y, m - 1, d + offsetDays);
  // correct for tz offset at that instant
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: tz, hour12: false, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
  }).formatToParts(guess).reduce((a, p) => ((a[p.type] = p.value), a), {});
  const asUtc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour % 24, parts.minute, parts.second);
  return guess - (asUtc - guess);
}

export function safeTz(tz) {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return tz;
  } catch {
    return 'UTC';
  }
}

export const fmtTime = (ms, tz, opts = { hour: '2-digit', minute: '2-digit' }) =>
  ms == null ? '—' : new Intl.DateTimeFormat('en-GB', { timeZone: tz, ...opts }).format(ms);

export const fmtDateTime = (ms, tz) =>
  ms == null ? '—' : new Intl.DateTimeFormat('en-GB', { timeZone: tz, dateStyle: 'medium', timeStyle: 'short' }).format(ms);

export function fmtDwell(min) {
  if (min == null || Number.isNaN(min)) return '—';
  const m = Math.round(min);
  return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m} min`;
}

export function pctChange(cur, prev) {
  if (prev == null || cur == null) return null;
  if (prev === 0) return cur === 0 ? 0 : null;
  return ((cur - prev) / prev) * 100;
}

// The occupancy/demographics response shapes are only loosely specified in Swagger,
// so parse them defensively.
const pickArray = (data) => {
  if (Array.isArray(data)) return data;
  if (!data || typeof data !== 'object') return [];
  for (const k of ['buckets', 'data', 'timeseries', 'timeSeries', 'series', 'items', 'records', 'result']) {
    if (Array.isArray(data[k])) return data[k];
  }
  const arr = Object.values(data).find(Array.isArray);
  return arr || [];
};
const num = (v) => (typeof v === 'number' ? v : Number(v));
const pickNum = (o, keys) => {
  for (const k of keys) if (o[k] != null && !Number.isNaN(num(o[k]))) return num(o[k]);
  return null;
};
const pickTime = (o) => {
  const v = pickNum(o, ['fromUtc', 'startUtc', 'hourUtc', 'bucketUtc', 'timeUtc', 'timestamp', 'ts', 'time', 'utc', 'hour']);
  if (v != null) return v;
  const s = o.bucket || o.local || o.label;
  const p = s ? Date.parse(s) : NaN;
  return Number.isNaN(p) ? null : p;
};

export function parseOccupancy(data) {
  return pickArray(data)
    .map((o) => ({ t: pickTime(o), occupancy: pickNum(o, ['avg', 'average', 'occupancy', 'count', 'value', 'avgOccupancy', 'total']) }))
    .filter((r) => r.t != null && r.occupancy != null)
    .sort((a, b) => a.t - b.t);
}

export function parseDemographics(data) {
  return pickArray(data)
    .map((o) => ({
      t: pickTime(o),
      male: pickNum(o, ['male', 'Male', 'maleCount', 'males']) ?? pickNum(o.counts || {}, ['male', 'Male']) ?? 0,
      female: pickNum(o, ['female', 'Female', 'femaleCount', 'females']) ?? pickNum(o.counts || {}, ['female', 'Female']) ?? 0,
    }))
    .filter((r) => r.t != null)
    .sort((a, b) => a.t - b.t);
}

// Minimal CSV/TXT parser for numeric signal files. Detects a header row, the delimiter and a time column.
const TIME_NAMES = /^(t|time|time_s|times|timestamp|seconds|sec|s|ms|time_ms|sample|index)$/i;

export function parseSignalText(text) {
  const lines = text.split(/\r?\n/).filter((l) => l.trim() && !l.trim().startsWith('#'));
  if (!lines.length) throw new Error('The file is empty.');
  const first = lines[0];
  const delim = [',', ';', '\t', ' '].map((d) => [d, first.split(d).length]).sort((a, b) => b[1] - a[1])[0][0];
  const split = (l) => l.split(delim).map((v) => v.trim()).filter((v, i, arr) => !(delim === ' ' && v === ''));
  const head = split(first);
  const hasHeader = head.some((v) => v !== '' && isNaN(Number(v)));
  const names = hasHeader ? head : head.map((_, i) => `column_${i + 1}`);
  const rows = hasHeader ? lines.slice(1) : lines;
  const cols = names.map(() => []);
  for (const line of rows) {
    const vals = split(line);
    for (let c = 0; c < names.length; c++) cols[c].push(vals[c] === undefined || vals[c] === '' ? NaN : Number(vals[c]));
  }
  const columns = names.map((name, i) => ({ name, values: Float64Array.from(cols[i]) }))
    .filter((c) => c.values.some((v) => Number.isFinite(v)));
  if (!columns.length) throw new Error('No numeric columns were found.');
  const timeCol = columns.find((c) => TIME_NAMES.test(c.name));
  const signalColumns = columns.filter((c) => c !== timeCol);
  let inferredFs = null;
  if (timeCol && timeCol.values.length > 2) {
    const v = timeCol.values, diffs = [];
    for (let i = 1; i < Math.min(v.length, 2000); i++) if (Number.isFinite(v[i]) && Number.isFinite(v[i - 1])) diffs.push(v[i] - v[i - 1]);
    diffs.sort((a, b) => a - b);
    const dt = diffs[Math.floor(diffs.length / 2)];
    if (dt > 0) {
      const ms = /ms/i.test(timeCol.name);
      const isIndex = /^(sample|index)$/i.test(timeCol.name);
      if (!isIndex) inferredFs = Math.round((ms ? 1000 : 1) / dt * 1000) / 1000;
    }
  }
  return { columns: signalColumns.length ? signalColumns : columns, timeColumn: timeCol?.name || null, inferredFs, rows: rows.length };
}

// Remove NaN/inf samples (counted, so quality checks can report them).
export function cleanSamples(values) {
  const out = []; let dropped = 0;
  for (const v of values) { if (Number.isFinite(v)) out.push(v); else dropped++; }
  return { values: Float64Array.from(out), dropped };
}

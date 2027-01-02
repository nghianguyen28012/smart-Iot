// Averages are read-only calculations over the same history shown in the chart.
// Missing/non-finite readings do not count as zero.
export function summarizeHistory(history = []) {
  const rows = Array.isArray(history) ? history : [];
  const metric = key => {
    let count = 0, sum = 0;
    for (const row of rows) {
      const value = row?.[key];
      if (typeof value === 'number' && Number.isFinite(value)) {
        sum += value;
        count += 1;
      }
    }
    return { value: count ? sum / count : null, count };
  };
  const dates = rows.map(row => row?.receivedAt ? Date.parse(row.receivedAt) : NaN).filter(Number.isFinite);
  return {
    temperature: metric('temperature'),
    humidity: metric('humidity'),
    total: rows.length,
    from: dates.length ? new Date(Math.min(...dates)).toISOString() : null,
    to: dates.length ? new Date(Math.max(...dates)).toISOString() : null,
  };
}

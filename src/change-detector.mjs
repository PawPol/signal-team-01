// The app's change detector (server side). It slides along a list of numbers and compares
// the average of `width` readings with the average of the next `width` readings. When they
// differ by `threshold` or more it reports one change there. A run of big differences counts
// once, until the difference falls back below half the threshold.
//
// Example: detect([10, 10, 10, 40, 40, 40], { width: 3, threshold: 15 })
//   → [{ at: 3, issued: 5, direction: 1, before: 10, after: 40 }]
// `at` is the index of the first reading after the change; direction is 1 (up) or -1 (down).
const mean = (values) => values.reduce((a, b) => a + b, 0) / values.length;

export function detect(values, { width, threshold, direction = 'either' }) {
  if (!Array.isArray(values) || !Number.isInteger(width) || width < 1 || !Number.isFinite(threshold) || threshold <= 0)
    throw new Error('Invalid detector settings.');
  const alarms = [];
  let active = 0;
  for (let end = 2 * width - 1; end < values.length; end++) {
    const offset = end - 2 * width + 1;
    const before = mean(values.slice(offset, offset + width));
    const after = mean(values.slice(offset + width, end + 1));
    const delta = after - before;
    const sign = Math.sign(delta);
    if (Math.abs(delta) < threshold / 2) active = 0;
    if (Math.abs(delta) < threshold || sign === active) continue;
    active = sign;
    if ((direction === 'up' && sign < 0) || (direction === 'down' && sign > 0)) continue;
    alarms.push({ at: offset + width, issued: end, direction: sign, before, after });
  }
  return alarms;
}

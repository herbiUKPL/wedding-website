import fs from 'node:fs';

// What's new: CHANGELOG.md at the repo root, shown to admins on Admin → What's new.
// The layout is strict so it stays easy to read here and on GitHub:
//
//   # What's new
//
//   ## 1.1.0 · 14 December 2026
//   For: anything (optional)
//
//   - One short line per change.
//
// Newest first. Read once, on first use. A missing or broken file gives no entries, never an error page.

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const HEADING = /^## (?:(\d+\.\d+\.\d+) · )?(\d{1,2}) ([A-Z][a-z]+) (\d{4})$/;

// Returns { entries, errors }. Each entry: { version, date (yyyy-mm-dd), for, items }.
export function parseChangelog(text) {
  const entries = [];
  const errors = [];
  const lines = String(text ?? '').replace(/\r\n?/g, '\n').split('\n');
  if (lines[0] !== '# What\'s new') errors.push('line 1 must be "# What\'s new"');
  let entry = null;
  lines.slice(1).forEach((line, i) => {
    const n = i + 2;
    if (!line.trim()) return;
    if (line.startsWith('## ')) {
      const m = HEADING.exec(line);
      const month = m ? MONTHS.indexOf(m[3]) : -1;
      const day = m ? Number(m[2]) : 0;
      if (!m || month < 0 || day < 1 || day > 31) {
        errors.push(`line ${n}: heading must be "## 1.2.3 · 14 December 2026" or "## 14 December 2026"`);
        entry = null;
        return;
      }
      entry = { version: m[1] || null, date: `${m[4]}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`, for: null, items: [] };
      entries.push(entry);
    } else if (!entry) {
      errors.push(`line ${n}: text before the first release heading`);
    } else if (line.startsWith('For: ') && !entry.items.length && !entry.for) {
      entry.for = line.slice(5).trim();
    } else if (line.startsWith('- ') && line.slice(2).trim()) {
      entry.items.push(line.slice(2).trim());
    } else {
      errors.push(`line ${n}: only "For: …" and lines starting with "- " go under a heading`);
    }
  });
  entries.forEach((e) => {
    if (e.items.length < 1 || e.items.length > 6) errors.push(`${e.version || e.date}: needs 1 to 6 lines, has ${e.items.length}`);
  });
  for (let i = 1; i < entries.length; i++) {
    if (entries[i].date > entries[i - 1].date) errors.push(`${entries[i].version || entries[i].date}: newest must come first`);
  }
  return { entries, errors };
}

const FILE = new URL('../CHANGELOG.md', import.meta.url);
let cached = null;

// The entries to show. Empty when the file is missing or doesn't follow the layout.
export function changelog() {
  if (cached) return cached;
  try {
    const { entries, errors } = parseChangelog(fs.readFileSync(FILE, 'utf8'));
    if (errors.length) console.warn(`CHANGELOG.md: ${errors[0]}`);
    cached = errors.length ? [] : entries;
  } catch {
    cached = [];
  }
  return cached;
}

// "14 December 2026" from "2026-12-14".
export function longDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

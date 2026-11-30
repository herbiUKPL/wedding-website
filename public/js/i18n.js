// Interface text for the current page's language, written into the page by the server.
export const ui = JSON.parse(document.getElementById('ui').textContent);

export function fill(text, values) {
  return text.replace(/\{(\w+)\}/g, (match, key) => (key in values ? String(values[key]) : match));
}

// Picks the right plural form ({ one, few, many, other }) for the language, e.g. Polish 1 / 2–4 / 5+.
export function plural(forms, n) {
  const category = new Intl.PluralRules(ui.lang).select(n);
  return fill(forms[category] || forms.other, { n });
}

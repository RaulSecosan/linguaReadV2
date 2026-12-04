export function normalizeWordMeanings(values, contextualTranslation = "") {
  if (!Array.isArray(values)) return [];
  const keyFor = (text) => text.normalize("NFC").toLocaleLowerCase("ro-RO").trim()
    .replace(/[.!?;]+$/, "").replace(/\s*\([^()]*\)$/, "");
  const seen = new Set([keyFor(String(contextualTranslation || ""))]);
  const result = [];
  for (const value of values) {
    if (typeof value !== "string") continue;
    const label = value.replace(/\s+/g, " ").trim();
    if (!label || label.length > 64 || seen.has(keyFor(label))) continue;
    seen.add(keyFor(label));
    result.push(label);
    if (result.length === 4) break;
  }
  return result;
}

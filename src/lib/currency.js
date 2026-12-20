export const ILS_MINOR_UNIT = 100;

export function parseMinorUnits(value) {
  if (typeof value !== "string") return null;
  const normalized = value.normalize("NFKC").trim()
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace("٫", ".");
  if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) return null;
  const [whole, fraction = ""] = normalized.split(".");
  const minor = Number(whole + fraction.padEnd(2, "0"));
  return Number.isSafeInteger(minor) ? minor : null;
}

export function formatMinorUnits(minor, language = "en") {
  if (!Number.isSafeInteger(minor) || minor < 0) return "";
  const locale = language === "ar" ? "ar-PS" : "en-IL";
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "ILS",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(minor / ILS_MINOR_UNIT);
}

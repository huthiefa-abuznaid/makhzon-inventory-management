import { preferenceChoices, preferencePrefix } from "@/config/navigation";

export function readPreference(key) {
  const valid = preferenceChoices[key];
  try {
    const stored =
      typeof window === "undefined"
        ? null
        : window.localStorage.getItem(preferencePrefix + key);
    return valid?.includes(stored) ? stored : valid?.[0];
  } catch {
    return valid?.[0];
  }
}

export function savePreference(key, value) {
  if (!preferenceChoices[key]?.includes(value) || typeof window === "undefined")
    return false;
  try {
    window.localStorage.setItem(preferencePrefix + key, value);
    return true;
  } catch {
    return false;
  }
}

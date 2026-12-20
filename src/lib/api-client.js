export async function apiRequest(url, options = {}) {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has("Content-Type"))
    headers.set("Content-Type", "application/json");
  const response = await fetch(url, { ...options, headers });
  const payload = await response.json();
  if (!response.ok) {
    const error = new Error(payload.error?.message || "Request failed.");
    error.code = payload.error?.code;
    error.status = response.status;
    error.fields = payload.error?.fields;
    throw error;
  }
  return payload;
}

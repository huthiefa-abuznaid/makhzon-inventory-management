import { InputError } from "@/lib/inventory-validation";

export function success(data, status = 200, meta) {
  return Response.json({ data, ...(meta ? { meta } : {}) }, { status });
}

export function failure(error) {
  if (typeof error?.digest === "string" && error.digest.startsWith("NEXT_PRERENDER_")) throw error;
  if (error instanceof InputError) {
    return Response.json(
      { error: { code: error.code, message: error.message, fields: error.fields } },
      { status: error.status },
    );
  }
  if (error?.code === "P2002") {
    return Response.json(
      { error: { code: "DUPLICATE_VALUE", message: "A unique value is already in use." } },
      { status: 409 },
    );
  }
  if (error?.code === "P2025") {
    return Response.json(
      { error: { code: "NOT_FOUND", message: "The requested record was not found." } },
      { status: 404 },
    );
  }
  if (error?.code === "P2003") {
    return Response.json(
      { error: { code: "RELATED_RECORD", message: "The operation conflicts with related records." } },
      { status: 409 },
    );
  }
  if (error?.code === "P2034") {
    return Response.json(
      { error: { code: "CONCURRENT_UPDATE", message: "The record changed concurrently. Retry the request." } },
      { status: 409 },
    );
  }
  if (error?.code === "P1001" || error?.code === "P1002" || error?.code === "P2024") {
    return Response.json(
      { error: { code: "DATABASE_UNAVAILABLE", message: "The local database is unavailable." } },
      { status: 503 },
    );
  }
  console.error("Inventory API request failed", error);
  return Response.json(
    { error: { code: "INTERNAL_ERROR", message: "The request could not be completed." } },
    { status: 500 },
  );
}

export async function readJson(request) {
  try {
    return await request.json();
  } catch {
    throw new InputError("Request body must contain valid JSON.");
  }
}

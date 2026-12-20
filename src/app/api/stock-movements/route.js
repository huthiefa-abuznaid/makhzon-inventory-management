import { failure, readJson, success } from "@/lib/api-response";
import { createStockMovement, listStockMovements } from "@/lib/inventory-service";

export async function GET(request) {
  try {
    const result = await listStockMovements(new URL(request.url).searchParams);
    return success(result.items, 200, result.meta);
  } catch (error) {
    return failure(error);
  }
}

export async function POST(request) {
  try {
    const movement = await createStockMovement(
      await readJson(request),
      request.headers.get("Idempotency-Key"),
    );
    return success(movement, 201);
  } catch (error) {
    return failure(error);
  }
}

import { failure, success } from "@/lib/api-response";
import { alertProducts } from "@/lib/inventory-service";

export async function GET(request) {
  try {
    const result = await alertProducts(new URL(request.url).searchParams);
    return success(result.items, 200, result.meta);
  } catch (error) {
    return failure(error);
  }
}

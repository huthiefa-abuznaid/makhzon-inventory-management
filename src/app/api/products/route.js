import { failure, readJson, success } from "@/lib/api-response";
import { createProduct, listProducts } from "@/lib/inventory-service";

export async function GET(request) {
  try {
    const result = await listProducts(new URL(request.url).searchParams);
    return success(result.items, 200, result.meta);
  } catch (error) {
    return failure(error);
  }
}

export async function POST(request) {
  try {
    const product = await createProduct(await readJson(request));
    return success(product, 201);
  } catch (error) {
    return failure(error);
  }
}

import { failure, readJson, success } from "@/lib/api-response";
import { createCategory, listCategories } from "@/lib/inventory-service";

export async function GET() {
  try {
    return success(await listCategories());
  } catch (error) {
    return failure(error);
  }
}

export async function POST(request) {
  try {
    return success(await createCategory(await readJson(request)), 201);
  } catch (error) {
    return failure(error);
  }
}

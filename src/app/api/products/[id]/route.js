import { failure, readJson, success } from "@/lib/api-response";
import { deleteProduct, getProduct, updateProduct } from "@/lib/inventory-service";

export async function GET(_request, context) {
  try {
    const { id } = await context.params;
    return success(await getProduct(id));
  } catch (error) {
    return failure(error);
  }
}

export async function PATCH(request, context) {
  try {
    const { id } = await context.params;
    return success(await updateProduct(id, await readJson(request)));
  } catch (error) {
    return failure(error);
  }
}

export async function DELETE(_request, context) {
  try {
    const { id } = await context.params;
    return success(await deleteProduct(id));
  } catch (error) {
    return failure(error);
  }
}

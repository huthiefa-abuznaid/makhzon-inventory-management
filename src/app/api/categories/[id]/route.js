import { failure, readJson, success } from "@/lib/api-response";
import { deleteCategory, updateCategory } from "@/lib/inventory-service";

export async function PATCH(request, context) {
  try {
    const { id } = await context.params;
    return success(await updateCategory(id, await readJson(request)));
  } catch (error) {
    return failure(error);
  }
}

export async function DELETE(_request, context) {
  try {
    const { id } = await context.params;
    return success(await deleteCategory(id));
  } catch (error) {
    return failure(error);
  }
}

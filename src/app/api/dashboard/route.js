import { failure, success } from "@/lib/api-response";
import { dashboardData } from "@/lib/inventory-service";

export async function GET() {
  try {
    return success(await dashboardData());
  } catch (error) {
    return failure(error);
  }
}

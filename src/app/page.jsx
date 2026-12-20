import { connection } from "next/server";
import InventoryDashboard from "@/components/dashboard/inventory-dashboard";
import { DatabaseState } from "@/components/shared/database-state";
import { dashboardData } from "@/lib/inventory-service";

export const instant = false;

async function loadDashboardData() {
  await connection();
  try {
    return await dashboardData();
  } catch (error) {
    console.error("Could not load the inventory dashboard", error);
    return null;
  }
}

export default async function Dashboard() {
  const data = await loadDashboardData();
  return data ? <InventoryDashboard data={data} /> : <DatabaseState />;
}

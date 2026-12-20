import { describe,expect,test } from "vitest";
import { categoryPreview,productPreview,movementPreview } from "@/data/inventory-preview";
import { inventoryStats,stockStatus } from "@/lib/inventory-format";

describe("read-only inventory preview",()=>{
  test("fixture counts and stock categories",()=>{
    expect(categoryPreview).toHaveLength(8);
    expect(productPreview).toHaveLength(24);
    expect(movementPreview).toHaveLength(30);
    expect(Object.isFrozen(productPreview)).toBe(true);
    expect(Object.isFrozen(movementPreview)).toBe(true);
    expect(productPreview.some(p=>p.quantity===0)).toBe(true);
    expect(productPreview.some(p=>p.quantity>0&&p.quantity<=p.lowStockThreshold)).toBe(true);
  });
  test("derived dashboard stats remain consistent",()=>{
    const stats=inventoryStats(productPreview,categoryPreview);
    expect(stats.units).toBe(productPreview.reduce((n,p)=>n+p.quantity,0));
    expect(stats.low).toBe(productPreview.filter(p=>stockStatus(p)==="low").length);
    expect(stats.out).toBe(productPreview.filter(p=>stockStatus(p)==="out").length);
  });
});

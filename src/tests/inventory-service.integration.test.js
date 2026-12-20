// @vitest-environment node

import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { prisma } from "@/lib/db";
import {
  alertProducts,
  createCategory,
  createProduct,
  createStockMovement,
  dashboardData,
  deleteProduct,
  listProducts,
} from "@/lib/inventory-service";
import { InputError, validateDateRange } from "@/lib/inventory-validation";

const categoryIds = [];
const productIds = [];
let categoryId;
let product;
let lowProduct;
let outProduct;

describe("inventory service against isolated test database", () => {
  beforeAll(async () => {
    const databaseUrl = new URL(process.env.DATABASE_URL);
    if (
      databaseUrl.hostname !== "127.0.0.1" ||
      databaseUrl.port !== "55432" ||
      databaseUrl.pathname !== "/makhzon_test"
    )
      throw new Error("Inventory integration tests are restricted to makhzon_test on the isolated local cluster.");

    const category = await createCategory({
      name: `Integration ${crypto.randomUUID()}`,
      description: "Test-only category",
      color: "#2563EB",
      icon: "package",
    });
    categoryIds.push(category.id);
    categoryId = category.id;

    product = await createProduct({
      name: "Integration stock item",
      sku: `TEST-${crypto.randomUUID()}`,
      categoryId,
      initialQuantity: 12,
      purchasePriceMinor: 125,
      sellingPriceMinor: 250,
      lowStockThreshold: 5,
    });
    productIds.push(product.id);

    lowProduct = await createProduct({
      name: "Integration low item",
      sku: `TEST-${crypto.randomUUID()}`,
      categoryId,
      initialQuantity: 2,
      purchasePriceMinor: 100,
      sellingPriceMinor: 200,
      lowStockThreshold: 5,
    });
    productIds.push(lowProduct.id);

    outProduct = await createProduct({
      name: "Integration empty item",
      sku: `TEST-${crypto.randomUUID()}`,
      categoryId,
      initialQuantity: 0,
      purchasePriceMinor: 100,
      sellingPriceMinor: 200,
      lowStockThreshold: 2,
    });
    productIds.push(outProduct.id);
  });

  afterAll(async () => {
    if (productIds.length) {
      await prisma.stockMovement.deleteMany({ where: { productId: { in: productIds } } });
      await prisma.product.deleteMany({ where: { id: { in: productIds } } });
    }
    if (categoryIds.length)
      await prisma.category.deleteMany({ where: { id: { in: categoryIds } } });
    await prisma.$disconnect();
  });

  test("atomically applies movements, replays idempotently, and rejects key reuse", async () => {
    const key = `integration-${crypto.randomUUID()}`;
    const request = { productId: product.id, type: "OUT", quantity: 3, reference: "TEST", note: null };
    const first = await createStockMovement(request, key);
    const replay = await createStockMovement(request, key);
    expect(first.id).toBe(replay.id);
    expect(first.previousQuantity).toBe(12);
    expect(first.resultingQuantity).toBe(9);
    await expect(createStockMovement({ ...request, quantity: 4 }, key)).rejects.toMatchObject({
      code: "IDEMPOTENCY_CONFLICT",
      status: 409,
    });
    const adjustment = await createStockMovement(
      { productId: product.id, type: "ADJUSTMENT", targetQuantity: 7, note: "Counted stock" },
      `integration-${crypto.randomUUID()}`,
    );
    expect(adjustment.quantity).toBe(2);
    expect(adjustment.resultingQuantity).toBe(7);
    await expect(
      createStockMovement({ productId: product.id, type: "OUT", quantity: 10 }, `integration-${crypto.randomUUID()}`),
    ).rejects.toMatchObject({ code: "INSUFFICIENT_STOCK" });
    const current = await prisma.product.findUnique({ where: { id: product.id } });
    expect(current.quantity).toBe(7);
    expect(await prisma.stockMovement.count({ where: { productId: product.id } })).toBe(3);
  });

  test("filters by stock status and returns correctly derived alerts", async () => {
    const base = `categoryId=${encodeURIComponent(categoryId)}&pageSize=50`;
    const [low, out, normal] = await Promise.all([
      listProducts(new URLSearchParams(`${base}&stockStatus=LOW`)),
      listProducts(new URLSearchParams(`${base}&stockStatus=OUT`)),
      listProducts(new URLSearchParams(`${base}&stockStatus=IN_STOCK`)),
    ]);
    expect(low.items.map((item) => item.id)).toContain(lowProduct.id);
    expect(out.items.map((item) => item.id)).toContain(outProduct.id);
    expect(normal.items.map((item) => item.id)).toContain(product.id);

    const alerts = await alertProducts(new URLSearchParams(`categoryId=${encodeURIComponent(categoryId)}&pageSize=50`));
    expect(alerts.items.map((item) => item.id)).toEqual(expect.arrayContaining([lowProduct.id, outProduct.id]));
    expect(alerts.meta.summary).toEqual({ outOfStock: 1, lowStock: 1 });
  });

  test("dashboard aggregates values from persisted rows", async () => {
    const data = await dashboardData();
    const category = data.categoryDistribution.find((entry) => entry.id === categoryId);
    expect(category.value).toBe(9);
    const value = data.inventoryValueByCategory.find((entry) => entry.id === categoryId);
    expect(value.costMinor).toBe(1075);
  });

  test("deletion preserves movement history by archiving products", async () => {
    const result = await deleteProduct(product.id);
    expect(result.archived).toBe(true);
    const archived = await prisma.product.findUnique({ where: { id: product.id } });
    expect(archived.archivedAt).toBeInstanceOf(Date);
    expect(await prisma.stockMovement.count({ where: { productId: product.id } })).toBe(3);
  });

  test("rejects malformed dates instead of normalizing them", async () => {
    expect(() => validateDateRange("2025-02-31")).toThrow(InputError);
  });
});

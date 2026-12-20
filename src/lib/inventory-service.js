import { randomUUID } from "node:crypto";
import { Prisma } from "@prisma/client";
import { maxInventoryInteger, pageSizes } from "@/config/inventory-options";
import { prisma } from "@/lib/db";
import {
  InputError,
  validateCategoryCreate,
  validateCategoryPatch,
  validateDateRange,
  validateMovement,
  validateProductCreate,
  validateProductPatch,
} from "@/lib/inventory-validation";

const productInclude = { category: true };
const maxSafe = BigInt(Number.MAX_SAFE_INTEGER);

function safeNumber(value, label) {
  if (value > maxSafe) throw new RangeError(`${label} exceeds safe integer range`);
  return Number(value);
}

function addSafe(total, value, label) {
  const result = total + value;
  if (!Number.isSafeInteger(result)) throw new RangeError(`${label} exceeds safe integer range`);
  return result;
}

function safeValue(products, field) {
  const total = products.reduce(
    (sum, product) =>
      sum + BigInt(product.quantity) * BigInt(product[field]),
    0n,
  );
  return safeNumber(total, field);
}

function pagination(searchParams) {
  const page = Number(searchParams.get("page") ?? 1);
  const pageSize = Number(searchParams.get("pageSize") ?? 10);
  if (!Number.isSafeInteger(page) || page < 1 || (page - 1) * pageSize > Number.MAX_SAFE_INTEGER)
    throw new InputError("Page must be a positive integer.");
  if (!pageSizes.includes(pageSize))
    throw new InputError("Page size must be 10, 25, or 50.");
  return { page, pageSize, skip: (page - 1) * pageSize, take: pageSize };
}

function parseBound(searchParams, key) {
  const raw = searchParams.get(key);
  if (raw === null || raw === "") return undefined;
  if (!/^\d+$/.test(raw)) throw new InputError(`Invalid ${key} value.`);
  const value = Number(raw);
  if (!Number.isSafeInteger(value) || value > maxInventoryInteger)
    throw new InputError(`Invalid ${key} value.`);
  return value;
}

function validateQueryKeys(searchParams, allowed) {
  for (const key of searchParams.keys()) {
    if (!allowed.includes(key)) throw new InputError(`Unsupported query parameter: ${key}`);
  }
}

async function ensureCategoryExists(tx, categoryId) {
  const exists = await tx.category.findUnique({ where: { id: categoryId }, select: { id: true } });
  if (!exists) throw new InputError("Category was not found.", 404, "CATEGORY_NOT_FOUND");
}

function mapProduct(product) {
  return {
    ...product,
    stockStatus:
      product.quantity === 0
        ? "OUT"
        : product.quantity <= product.lowStockThreshold
          ? "LOW"
          : "IN_STOCK",
  };
}

export async function listProducts(searchParams) {
  validateQueryKeys(searchParams, [
    "q",
    "categoryId",
    "status",
    "stockStatus",
    "purchaseMin",
    "purchaseMax",
    "sellingMin",
    "sellingMax",
    "sort",
    "page",
    "pageSize",
  ]);
  const { page, pageSize, skip, take } = pagination(searchParams);
  const q = searchParams.get("q")?.trim();
  const categoryId = searchParams.get("categoryId");
  const status = searchParams.get("status");
  const stockStatus = searchParams.get("stockStatus");
  const purchaseMin = parseBound(searchParams, "purchaseMin");
  const purchaseMax = parseBound(searchParams, "purchaseMax");
  const sellingMin = parseBound(searchParams, "sellingMin");
  const sellingMax = parseBound(searchParams, "sellingMax");
  const sort = searchParams.get("sort") ?? "newest";
  const orders = {
    newest: [{ createdAt: "desc" }, { id: "desc" }],
    oldest: [{ createdAt: "asc" }, { id: "asc" }],
    nameAsc: [{ name: "asc" }, { id: "asc" }],
    nameDesc: [{ name: "desc" }, { id: "desc" }],
    quantityAsc: [{ quantity: "asc" }, { id: "asc" }],
    quantityDesc: [{ quantity: "desc" }, { id: "desc" }],
    priceAsc: [{ sellingPriceMinor: "asc" }, { id: "asc" }],
    priceDesc: [{ sellingPriceMinor: "desc" }, { id: "desc" }],
  };
  if (!orders[sort]) throw new InputError("Invalid product sort order.");
  if (status && !["ACTIVE", "INACTIVE", "ARCHIVED"].includes(status))
    throw new InputError("Invalid product status filter.");
  if (stockStatus && !["OUT", "LOW", "IN_STOCK"].includes(stockStatus))
    throw new InputError("Invalid stock status filter.");
  if (purchaseMin !== undefined && purchaseMax !== undefined && purchaseMin > purchaseMax)
    throw new InputError("Purchase price minimum cannot exceed maximum.");
  if (sellingMin !== undefined && sellingMax !== undefined && sellingMin > sellingMax)
    throw new InputError("Selling price minimum cannot exceed maximum.");

  const where = {
    archivedAt: status === "ARCHIVED" ? { not: null } : null,
    ...(status && status !== "ARCHIVED" ? { status } : {}),
    ...(categoryId ? { categoryId } : {}),
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { sku: { contains: q, mode: "insensitive" } },
            { barcode: { contains: q, mode: "insensitive" } },
            { category: { is: { name: { contains: q, mode: "insensitive" } } } },
          ],
        }
      : {}),
    ...(purchaseMin !== undefined || purchaseMax !== undefined
      ? {
          purchasePriceMinor: {
            ...(purchaseMin !== undefined ? { gte: purchaseMin } : {}),
            ...(purchaseMax !== undefined ? { lte: purchaseMax } : {}),
          },
        }
      : {}),
    ...(sellingMin !== undefined || sellingMax !== undefined
      ? {
          sellingPriceMinor: {
            ...(sellingMin !== undefined ? { gte: sellingMin } : {}),
            ...(sellingMax !== undefined ? { lte: sellingMax } : {}),
          },
        }
      : {}),
  };

  if (stockStatus) {
    const stockCondition =
      stockStatus === "OUT"
        ? Prisma.sql`"quantity" = 0`
        : stockStatus === "LOW"
          ? Prisma.sql`"quantity" > 0 AND "quantity" <= "lowStockThreshold"`
          : Prisma.sql`"quantity" > "lowStockThreshold"`;
    const ids = await prisma.$queryRaw`
      SELECT "id" FROM "Product"
      WHERE "archivedAt" IS NULL AND ${stockCondition}
    `;
    where.id = { in: ids.map((row) => row.id) };
  }
  const [total, products] = await prisma.$transaction([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      include: productInclude,
      orderBy: orders[sort],
      skip,
      take,
    }),
  ]);
  return {
    items: products.map(mapProduct),
    meta: { page, pageSize, total, pages: Math.ceil(total / pageSize) },
  };
}

export async function getProduct(id) {
  const product = await prisma.product.findFirst({
    where: { id, archivedAt: null },
    include: productInclude,
  });
  if (!product) throw new InputError("Product was not found.", 404, "NOT_FOUND");
  return mapProduct(product);
}

export async function createProduct(input) {
  const data = validateProductCreate(input);
  const id = `prod_${randomUUID()}`;
  const { initialQuantity, ...productData } = data;
  return prisma.$transaction(async (tx) => {
    await ensureCategoryExists(tx, productData.categoryId);
    const product = await tx.product.create({
      data: {
        ...productData,
        skuNormalized: productData.sku,
        barcodeNormalized: productData.barcode,
        quantity: initialQuantity,
        id,
      },
      include: productInclude,
    });
    if (initialQuantity > 0) {
      await tx.stockMovement.create({
        data: {
          productId: product.id,
          type: "IN",
          quantity: initialQuantity,
          previousQuantity: 0,
          resultingQuantity: initialQuantity,
          reference: "OPENING",
          note: "Opening stock",
          idempotencyKey: `opening:${product.id}`,
        },
      });
    }
    return mapProduct(product);
  });
}

export async function updateProduct(id, input) {
  const patch = validateProductPatch(input);
  const data = { ...patch };
  if (patch.sku) data.skuNormalized = patch.sku;
  if ("barcode" in patch) data.barcodeNormalized = patch.barcode;
  return prisma.$transaction(async (tx) => {
    if (patch.categoryId) await ensureCategoryExists(tx, patch.categoryId);
    const current = await tx.product.findFirst({ where: { id, archivedAt: null } });
    if (!current) throw new InputError("Product was not found.", 404, "NOT_FOUND");
    const updated = await tx.product.update({
      where: { id },
      data,
      include: productInclude,
    });
    return mapProduct(updated);
  });
}

export async function deleteProduct(id) {
  return prisma.$transaction(async (tx) => {
    const product = await tx.product.findFirst({ where: { id, archivedAt: null } });
    if (!product) throw new InputError("Product was not found.", 404, "NOT_FOUND");
    const movementCount = await tx.stockMovement.count({ where: { productId: id } });
    if (product.quantity > 0 || movementCount > 0) {
      const archived = await tx.product.update({
        where: { id },
        data: { status: "INACTIVE", archivedAt: new Date() },
        include: productInclude,
      });
      return { archived: true, product: mapProduct(archived) };
    }
    await tx.product.delete({ where: { id } });
    return { archived: false, productId: id };
  });
}

export async function listCategories() {
  const [categories, totals] = await prisma.$transaction([
    prisma.category.findMany({ orderBy: [{ name: "asc" }, { id: "asc" }] }),
    prisma.product.groupBy({
      by: ["categoryId"],
      where: { archivedAt: null },
      _count: { _all: true },
      _sum: { quantity: true },
    }),
  ]);
  const totalsByCategory = new Map(totals.map((entry) => [entry.categoryId, entry]));
  return categories.map((category) => {
    const total = totalsByCategory.get(category.id);
    return {
      ...category,
      productCount: total?._count._all ?? 0,
      totalUnits: total?._sum.quantity ?? 0,
    };
  });
}

export async function createCategory(input) {
  const data = validateCategoryCreate(input);
  return prisma.category.create({ data });
}

export async function updateCategory(id, input) {
  const data = validateCategoryPatch(input);
  const exists = await prisma.category.findUnique({ where: { id }, select: { id: true } });
  if (!exists) throw new InputError("Category was not found.", 404, "NOT_FOUND");
  return prisma.category.update({ where: { id }, data });
}

export async function deleteCategory(id) {
  return prisma.$transaction(async (tx) => {
    const category = await tx.category.findUnique({
      where: { id },
      include: { _count: { select: { products: true } } },
    });
    if (!category) throw new InputError("Category was not found.", 404, "NOT_FOUND");
    if (category._count.products)
      throw new InputError(
        "Category cannot be deleted while products are associated with it.",
        409,
        "CATEGORY_IN_USE",
      );
    await tx.category.delete({ where: { id } });
    return { id };
  });
}

async function serializable(work, attempts = 3) {
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      return await prisma.$transaction(work, {
        isolationLevel: "Serializable",
        maxWait: 5000,
        timeout: 10000,
      });
    } catch (error) {
      if (error?.code !== "P2034" || attempt === attempts) throw error;
    }
  }
  throw new Error("Transaction retry limit exceeded.");
}

function getIdempotentMovement(existing, data) {
  const sameRequest =
    existing.productId === data.productId &&
    existing.type === data.type &&
    existing.reference === data.reference &&
    existing.note === data.note &&
    (data.type === "ADJUSTMENT"
      ? existing.resultingQuantity === data.targetQuantity
      : existing.quantity === data.quantity);
  if (!sameRequest)
    throw new InputError(
      "This Idempotency-Key was already used for a different request.",
      409,
      "IDEMPOTENCY_CONFLICT",
    );
  return existing;
}

export async function createStockMovement(input, idempotencyKey) {
  const data = validateMovement(input);
  if (
    typeof idempotencyKey !== "string" ||
    !/^[A-Za-z0-9._:-]{8,128}$/.test(idempotencyKey)
  )
    throw new InputError("A valid Idempotency-Key header is required.");
  try {
    return await serializable(async (tx) => {
      const existing = await tx.stockMovement.findUnique({
        where: { idempotencyKey },
        include: { product: { include: { category: true } } },
      });
      if (existing) return getIdempotentMovement(existing, data);
      const product = await tx.product.findFirst({
        where: { id: data.productId, archivedAt: null },
      });
      if (!product) throw new InputError("Product was not found.", 404, "NOT_FOUND");
      if (product.status !== "ACTIVE")
        throw new InputError("Inactive products cannot receive stock movements.", 409, "PRODUCT_INACTIVE");
      const previousQuantity = product.quantity;
      const resultingQuantity =
        data.type === "IN"
          ? previousQuantity + data.quantity
          : data.type === "OUT"
            ? previousQuantity - data.quantity
            : data.targetQuantity;
      if (resultingQuantity < 0)
        throw new InputError("Insufficient stock for this movement.", 409, "INSUFFICIENT_STOCK");
      if (resultingQuantity > maxInventoryInteger)
        throw new InputError("Resulting quantity exceeds the supported limit.");
      if (resultingQuantity === previousQuantity)
        throw new InputError("Stock adjustment must change the quantity.");
      const movementQuantity =
        data.type === "ADJUSTMENT"
          ? Math.abs(resultingQuantity - previousQuantity)
          : data.quantity;
      const updated = await tx.product.updateMany({
        where: { id: product.id, quantity: previousQuantity, status: "ACTIVE", archivedAt: null },
        data: { quantity: resultingQuantity },
      });
      if (updated.count !== 1)
        throw new InputError("Product stock changed concurrently. Retry the request.", 409, "CONCURRENT_UPDATE");
      const movement = await tx.stockMovement.create({
        data: {
          productId: product.id,
          type: data.type,
          quantity: movementQuantity,
          previousQuantity,
          resultingQuantity,
          reference: data.reference,
          note: data.note,
          idempotencyKey,
        },
        include: { product: { include: { category: true } } },
      });
      return movement;
    });
  } catch (error) {
    if (error?.code === "P2002") {
      const existing = await prisma.stockMovement.findUnique({
        where: { idempotencyKey },
        include: { product: { include: { category: true } } },
      });
      if (existing) return getIdempotentMovement(existing, data);
    }
    throw error;
  }
}

export async function listStockMovements(searchParams) {
  validateQueryKeys(searchParams, ["productId", "type", "from", "to", "q", "page", "pageSize"]);
  const { page, pageSize, skip, take } = pagination(searchParams);
  const productId = searchParams.get("productId");
  const type = searchParams.get("type");
  const q = searchParams.get("q")?.trim();
  if (type && !["IN", "OUT", "ADJUSTMENT"].includes(type))
    throw new InputError("Invalid movement type.");
  const from = searchParams.get("from");
  const to = searchParams.get("to");
  const createdAt = validateDateRange(from, to);
  const where = {
    ...(productId ? { productId } : {}),
    ...(type ? { type } : {}),
    ...(Object.keys(createdAt).length ? { createdAt } : {}),
    ...(q
      ? {
          OR: [
            { reference: { contains: q, mode: "insensitive" } },
            { note: { contains: q, mode: "insensitive" } },
            {
              product: {
                is: {
                  OR: [
                    { name: { contains: q, mode: "insensitive" } },
                    { sku: { contains: q, mode: "insensitive" } },
                  ],
                },
              },
            },
          ],
        }
      : {}),
  };
  const [total, items] = await prisma.$transaction([
    prisma.stockMovement.count({ where }),
    prisma.stockMovement.findMany({
      where,
      include: { product: { include: { category: true } } },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip,
      take,
    }),
  ]);
  return { items, meta: { page, pageSize, total, pages: Math.ceil(total / pageSize) } };
}

export async function dashboardData() {
  const [categories, products, movementCount] = await prisma.$transaction([
    prisma.category.findMany({ orderBy: { name: "asc" } }),
    prisma.product.findMany({
      where: { status: "ACTIVE", archivedAt: null },
      include: { category: true },
    }),
    prisma.stockMovement.count(),
  ]);
  const categoryMap = new Map(
    categories.map((category) => [
      category.id,
      { id: category.id, name: category.name, color: category.color, products: 0, units: 0, costMinor: 0n, retailMinor: 0n },
    ]),
  );
  for (const product of products) {
    const group = categoryMap.get(product.categoryId);
    if (group) {
      group.products++;
      group.units = addSafe(group.units, product.quantity, "Category stock units");
      group.costMinor += BigInt(product.quantity) * BigInt(product.purchasePriceMinor);
      group.retailMinor += BigInt(product.quantity) * BigInt(product.sellingPriceMinor);
    }
  }
  const todayKey = new Date().toISOString().slice(0, 10);
  const [year, month, day] = todayKey.split("-").map(Number);
  const start = new Date(Date.UTC(year, month - 1, day - 29));
  const [movements, recentMovements] = await prisma.$transaction([
    prisma.stockMovement.findMany({ where: { createdAt: { gte: start } }, select: { type: true, quantity: true, createdAt: true } }),
    prisma.stockMovement.findMany({
      take: 8,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      include: { product: { include: { category: true } } },
    }),
  ]);
  const movementTotals = { IN: 0, OUT: 0, ADJUSTMENT: 0 };
  const days = new Map();
  for (let i = 0; i < 30; i++) {
    const date = new Date(start.getTime() + i * 86400000);
    days.set(date.toISOString().slice(0, 10), { date: date.toISOString().slice(0, 10), IN: 0, OUT: 0, ADJUSTMENT: 0 });
  }
  for (const movement of movements) {
    movementTotals[movement.type] = addSafe(
      movementTotals[movement.type],
      movement.quantity,
      "Movement total",
    );
    const key = movement.createdAt.toISOString().slice(0, 10);
    const day = days.get(key);
    if (day) day[movement.type] = addSafe(day[movement.type], movement.quantity, "Daily movement total");
  }
  const groups = [...categoryMap.values()];
  const totalUnits = products.reduce(
    (sum, product) => addSafe(sum, product.quantity, "Total stock units"),
    0,
  );
  const lowProducts = products.filter((p) => p.quantity > 0 && p.quantity <= p.lowStockThreshold);
  const outProducts = products.filter((p) => p.quantity === 0);
  return {
    stats: {
      totalProducts: products.length,
      totalCategories: categories.length,
      totalStockUnits: totalUnits,
      inventoryCostMinor: safeValue(products, "purchasePriceMinor"),
      inventoryRetailMinor: safeValue(products, "sellingPriceMinor"),
      potentialGrossProfitMinor:
        safeValue(products, "sellingPriceMinor") - safeValue(products, "purchasePriceMinor"),
      lowStockProducts: lowProducts.length,
      outOfStockProducts: outProducts.length,
      movementCount,
    },
    categoryDistribution: groups.map((group) => ({ id: group.id, name: group.name, color: group.color, value: group.units })),
    inventoryValueByCategory: groups.map((group) => ({
      id: group.id,
      name: group.name,
      color: group.color,
      costMinor: safeNumber(group.costMinor, "category cost"),
      retailMinor: safeNumber(group.retailMinor, "category retail"),
    })),
    movementTotals,
    movementTrend: [...days.values()],
    recentMovements,
    lowStock: lowProducts.slice(0, 8),
    outOfStock: outProducts.slice(0, 8),
  };
}

export async function alertProducts(searchParams) {
  validateQueryKeys(searchParams, ["q", "categoryId", "stockStatus", "page", "pageSize"]);
  const { page, pageSize, skip, take } = pagination(searchParams);
  const q = searchParams.get("q")?.trim();
  const categoryId = searchParams.get("categoryId");
  const stockStatus = searchParams.get("stockStatus");
  if (stockStatus && !["LOW", "OUT"].includes(stockStatus))
    throw new InputError("Invalid alert stock status.");
  const ids = await prisma.$queryRaw`
    SELECT "id" FROM "Product"
    WHERE "status" = 'ACTIVE' AND "archivedAt" IS NULL AND "quantity" <= "lowStockThreshold"
  `;
  const counts = await prisma.$queryRaw`
    SELECT
      COUNT(*) FILTER (WHERE "quantity" = 0)::int AS "outOfStock",
      COUNT(*) FILTER (WHERE "quantity" > 0)::int AS "lowStock"
    FROM "Product"
    WHERE "status" = 'ACTIVE' AND "archivedAt" IS NULL
      AND "quantity" <= "lowStockThreshold"
  `;
  const where = {
    id: { in: ids.map((r) => r.id) },
    status: "ACTIVE",
    archivedAt: null,
    ...(categoryId ? { categoryId } : {}),
    ...(stockStatus === "OUT" ? { quantity: 0 } : {}),
    ...(stockStatus === "LOW" ? { quantity: { gt: 0 } } : {}),
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { sku: { contains: q, mode: "insensitive" } },
            { barcode: { contains: q, mode: "insensitive" } },
            { category: { is: { name: { contains: q, mode: "insensitive" } } } },
          ],
        }
      : {}),
  };
  const [total, items] = await prisma.$transaction([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      include: productInclude,
      orderBy: [{ quantity: "asc" }, { name: "asc" }, { id: "asc" }],
      skip,
      take,
    }),
  ]);
  return {
    items: items.map(mapProduct),
    meta: {
      page,
      pageSize,
      total,
      pages: Math.ceil(total / pageSize),
      summary: {
        outOfStock: counts[0]?.outOfStock ?? 0,
        lowStock: counts[0]?.lowStock ?? 0,
      },
    },
  };
}


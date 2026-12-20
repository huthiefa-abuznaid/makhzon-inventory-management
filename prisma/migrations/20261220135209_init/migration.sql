-- CreateEnum
CREATE TYPE "MovementType" AS ENUM ('IN', 'OUT', 'ADJUSTMENT');

-- CreateEnum
CREATE TYPE "ProductStatus" AS ENUM ('ACTIVE', 'INACTIVE');

-- CreateTable
CREATE TABLE "Category" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "nameNormalized" TEXT NOT NULL,
    "description" TEXT,
    "color" TEXT NOT NULL,
    "icon" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Category_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Product" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "sku" TEXT NOT NULL,
    "skuNormalized" TEXT NOT NULL,
    "barcode" TEXT,
    "barcodeNormalized" TEXT,
    "description" TEXT,
    "categoryId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 0,
    "purchasePriceMinor" INTEGER NOT NULL,
    "sellingPriceMinor" INTEGER NOT NULL,
    "lowStockThreshold" INTEGER NOT NULL DEFAULT 0,
    "status" "ProductStatus" NOT NULL DEFAULT 'ACTIVE',
    "archivedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Product_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StockMovement" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "type" "MovementType" NOT NULL,
    "quantity" INTEGER NOT NULL,
    "previousQuantity" INTEGER NOT NULL,
    "resultingQuantity" INTEGER NOT NULL,
    "reference" TEXT,
    "note" TEXT,
    "idempotencyKey" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StockMovement_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Category_nameNormalized_key" ON "Category"("nameNormalized");

-- CreateIndex
CREATE INDEX "Category_name_idx" ON "Category"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Product_skuNormalized_key" ON "Product"("skuNormalized");

-- CreateIndex
CREATE UNIQUE INDEX "Product_barcodeNormalized_key" ON "Product"("barcodeNormalized");

-- CreateIndex
CREATE INDEX "Product_categoryId_idx" ON "Product"("categoryId");

-- CreateIndex
CREATE INDEX "Product_status_idx" ON "Product"("status");

-- CreateIndex
CREATE INDEX "Product_quantity_idx" ON "Product"("quantity");

-- CreateIndex
CREATE UNIQUE INDEX "StockMovement_idempotencyKey_key" ON "StockMovement"("idempotencyKey");

-- CreateIndex
CREATE INDEX "StockMovement_productId_createdAt_idx" ON "StockMovement"("productId", "createdAt");

-- CreateIndex
CREATE INDEX "StockMovement_type_idx" ON "StockMovement"("type");

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockMovement" ADD CONSTRAINT "StockMovement_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Product"
    ADD CONSTRAINT "Product_quantity_nonnegative_check" CHECK ("quantity" >= 0),
    ADD CONSTRAINT "Product_purchasePriceMinor_nonnegative_check" CHECK ("purchasePriceMinor" >= 0),
    ADD CONSTRAINT "Product_sellingPriceMinor_nonnegative_check" CHECK ("sellingPriceMinor" >= 0),
    ADD CONSTRAINT "Product_lowStockThreshold_nonnegative_check" CHECK ("lowStockThreshold" >= 0);

ALTER TABLE "StockMovement"
    ADD CONSTRAINT "StockMovement_quantities_nonnegative_check"
        CHECK ("quantity" > 0 AND "previousQuantity" >= 0 AND "resultingQuantity" >= 0),
    ADD CONSTRAINT "StockMovement_balance_consistent_check"
        CHECK (
            ("type" = 'IN' AND "resultingQuantity"::bigint = "previousQuantity"::bigint + "quantity"::bigint)
            OR ("type" = 'OUT' AND "quantity" <= "previousQuantity" AND "resultingQuantity" = "previousQuantity" - "quantity")
            OR ("type" = 'ADJUSTMENT' AND "quantity"::bigint = abs("resultingQuantity"::bigint - "previousQuantity"::bigint))
        );

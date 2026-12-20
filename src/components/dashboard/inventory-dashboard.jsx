"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowLeftRight,
  BadgeDollarSign,
  Boxes,
  CircleX,
  Package,
  Plus,
  Shapes,
  TriangleAlert,
} from "lucide-react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  LineChart,
  Line,
} from "recharts";
import { usePreferences } from "@/hooks/use-preferences";
import { formatILS, stockStatus } from "@/lib/inventory-format";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/shared/dialog";

function Card({ icon: Icon, label, value }) {
  return (
    <article className="rounded-2xl border bg-card p-4 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm text-muted-foreground">{label}</span>
        <span className="grid size-10 place-items-center rounded-xl bg-highlight text-primary">
          <Icon size={19} />
        </span>
      </div>
      <strong className="mt-3 block text-2xl">{value}</strong>
    </article>
  );
}

function ChartCard({ title, children }) {
  return (
    <article className="min-w-0 rounded-2xl border bg-card p-4">
      <h2 className="mb-3 font-bold">{title}</h2>
      <div className="h-64 min-w-0">{children}</div>
    </article>
  );
}

export default function InventoryDashboard({ data }) {
  const { t, language } = usePreferences();
  const [selectedMovement, setSelectedMovement] = useState(null);
  const locale = language === "ar" ? "ar-PS" : "en-IL";
  const stockData = data.categoryDistribution.map((category) => ({
    ...category,
    name: category.name,
  }));
  const valueData = data.inventoryValueByCategory.map((category) => ({
    ...category,
    value: category.costMinor,
  }));
  const flowData = [
    { name: t.stockIn, value: data.movementTotals.IN },
    { name: t.stockOut, value: data.movementTotals.OUT },
    { name: t.adjustment, value: data.movementTotals.ADJUSTMENT },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="mb-2 inline-flex rounded-full bg-highlight px-3 py-1 text-xs font-bold text-primary">
            {t.liveData}
          </div>
          <h1 className="text-2xl font-bold">{t.dashboard}</h1>
          <p className="mt-1 text-muted-foreground">{t.demoNotice}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 font-semibold text-white" href="/products">
            <Plus size={18} />
            {t.addProduct}
          </Link>
          <Link className="inline-flex min-h-11 items-center gap-2 rounded-xl border px-4 font-semibold" href="/stock">
            <ArrowLeftRight size={18} />
            {t.addMovement}
          </Link>
        </div>
      </div>

      <section aria-label={t.dashboard} className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        <Card icon={Package} label={t.totalProducts} value={data.stats.totalProducts} />
        <Card icon={Shapes} label={t.totalCategories} value={data.stats.totalCategories} />
        <Card icon={Boxes} label={t.totalUnits} value={data.stats.totalStockUnits.toLocaleString(locale)} />
        <Card icon={BadgeDollarSign} label={t.inventoryCost} value={formatILS(data.stats.inventoryCostMinor, language)} />
        <Card icon={TriangleAlert} label={t.lowStock} value={data.stats.lowStockProducts} />
        <Card icon={CircleX} label={t.outOfStock} value={data.stats.outOfStockProducts} />
      </section>

      {data.stats.totalProducts === 0 ? (
        <section className="rounded-2xl border border-dashed p-8 text-center text-muted-foreground">
          {t.dashboardEmpty}
        </section>
      ) : (
        <>
          <section className="grid gap-4 xl:grid-cols-3">
            <ChartCard title={t.stockByCategory}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={stockData} dataKey="value" nameKey="name" innerRadius="58%" outerRadius="82%">
                    {stockData.map((item) => <Cell key={item.id} fill={item.color} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </ChartCard>
            <ChartCard title={t.stockFlow}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={flowData} accessibilityLayer>
                  <CartesianGrid stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="value" fill="var(--primary)" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>
            <ChartCard title={t.valueByCategory}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={valueData} accessibilityLayer>
                  <CartesianGrid stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="name" hide />
                  <YAxis tickFormatter={(value) => `₪${Math.round(value / 100)}`} />
                  <Tooltip formatter={(value) => formatILS(Number(value), language)} />
                  <Line type="monotone" dataKey="value" stroke="var(--primary)" strokeWidth={3} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </ChartCard>
          </section>

          <section className="grid gap-4 xl:grid-cols-2">
            <article className="rounded-2xl border bg-card p-4">
              <h2 className="mb-3 font-bold">{t.recentMovements}</h2>
              <div className="grid gap-2">
                {data.recentMovements.map((movement) => (
                  <button
                    key={movement.id}
                    onClick={() => setSelectedMovement(movement)}
                    className="grid min-h-14 grid-cols-[1fr_auto] items-center gap-3 rounded-xl border p-3 text-start hover:bg-muted"
                  >
                    <span>
                      <strong>{movement.product.name}</strong>
                      <small className="block text-muted-foreground">
                        {t[movement.type === "IN" ? "stockIn" : movement.type === "OUT" ? "stockOut" : "adjustment"]} · {movement.quantity}
                      </small>
                    </span>
                    <time className="text-xs text-muted-foreground">
                      {new Date(movement.createdAt).toLocaleDateString(locale)}
                    </time>
                  </button>
                ))}
                {data.recentMovements.length === 0 && <p className="text-sm text-muted-foreground">{t.noResults}</p>}
              </div>
            </article>
            <article className="rounded-2xl border bg-card p-4">
              <h2 className="mb-3 font-bold">{t.lowStock}</h2>
              <div className="grid gap-2">
                {[...data.outOfStock, ...data.lowStock].slice(0, 8).map((product) => {
                  const status = stockStatus(product);
                  return (
                    <Link
                      key={product.id}
                      href="/alerts"
                      className={`flex min-h-14 items-center justify-between gap-3 rounded-xl border p-3 ${
                        status === "out" ? "border-destructive/40 bg-destructive/5" : "border-amber-500/40 bg-amber-500/5"
                      }`}
                    >
                      <span>
                        <strong>{product.name}</strong>
                        <small className="block text-muted-foreground">{product.sku}</small>
                      </span>
                      <bdi>{product.quantity} / {product.lowStockThreshold}</bdi>
                    </Link>
                  );
                })}
                {data.outOfStock.length + data.lowStock.length === 0 && (
                  <p className="text-sm text-muted-foreground">{t.noResults}</p>
                )}
              </div>
            </article>
          </section>
        </>
      )}

      {selectedMovement && (
        <Dialog title={t.details} close={() => setSelectedMovement(null)}>
          <dl className="grid gap-3 rounded-xl bg-muted p-4 text-sm">
            <div><dt className="text-muted-foreground">{t.product}</dt><dd className="font-bold">{selectedMovement.product.name}</dd></div>
            <div>{t.movementType}: {selectedMovement.type}</div>
            <div>{t.quantity}: {selectedMovement.quantity}</div>
            <div>{t.previous}: {selectedMovement.previousQuantity}</div>
            <div>{t.resulting}: {selectedMovement.resultingQuantity}</div>
            <div>{t.reference}: {selectedMovement.reference || "—"}</div>
          </dl>
        </Dialog>
      )}
    </div>
  );
}

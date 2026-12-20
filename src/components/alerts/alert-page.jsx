"use client";

import { useEffect, useMemo, useState } from "react";
import { TriangleAlert, CircleX } from "lucide-react";
import { apiRequest } from "@/lib/api-client";
import { usePreferences } from "@/hooks/use-preferences";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/shared/dialog";
import { Toast } from "@/components/shared/toast";

const pageSize = 10;

export default function AlertPage() {
  const { t } = usePreferences();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [meta, setMeta] = useState({ pages: 0, total: 0, summary: { outOfStock: 0, lowStock: 0 } });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [modal, setModal] = useState(null);
  const [amount, setAmount] = useState(1);
  const [toast, setToast] = useState(null);
  const [refresh, setRefresh] = useState(0);
  const params = useMemo(() => {
    const search = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
    if (query.trim()) search.set("q", query.trim());
    if (category) search.set("categoryId", category);
    if (status) search.set("stockStatus", status);
    return search.toString();
  }, [page, query, category, status]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const [alertsResponse, categoriesResponse] = await Promise.all([
          apiRequest(`/api/alerts?${params}`, { signal: controller.signal }),
          apiRequest("/api/categories", { signal: controller.signal }),
        ]);
        setItems(alertsResponse.data);
        setMeta(alertsResponse.meta);
        setCategories(categoriesResponse.data);
        setError(false);
      } catch (requestError) {
        if (requestError.name !== "AbortError") setError(true);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 200);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [params, refresh]);

  async function restock() {
    try {
      await apiRequest("/api/stock-movements", {
        method: "POST",
        headers: { "Idempotency-Key": crypto.randomUUID() },
        body: JSON.stringify({
          productId: modal.id,
          type: "IN",
          quantity: Number(amount),
          reference: "RESTOCK",
          note: null,
        }),
      });
      setModal(null);
      setToast("movementCreated");
      setRefresh((value) => value + 1);
    } catch {
      setToast("operationFailed");
    }
  }

  return (
    <div className="space-y-5">
      <div><h1 className="text-2xl font-bold">{t.alerts}</h1></div>
      <section className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-red-300 bg-red-50 p-5 text-red-950 dark:bg-red-950/20 dark:text-red-100"><CircleX className="mb-2" /><strong>{t.outOfStock}</strong><p className="mt-1 text-2xl font-bold">{meta.summary.outOfStock}</p></div>
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-5 text-amber-950 dark:bg-amber-950/20 dark:text-amber-100"><TriangleAlert className="mb-2" /><strong>{t.lowStock}</strong><p className="mt-1 text-2xl font-bold">{meta.summary.lowStock}</p></div>
      </section>
      <section className="flex flex-wrap gap-2 rounded-2xl border bg-card p-3">
        <input aria-label={t.search} placeholder={t.search} value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} className="min-w-56 flex-1" />
        <select aria-label={t.category} value={category} onChange={(event) => { setCategory(event.target.value); setPage(1); }}><option value="">{t.category}: {t.reset}</option>{categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
        <select aria-label={t.stockStatus} value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}><option value="">{t.stockStatus}: {t.reset}</option><option value="OUT">{t.outOfStock}</option><option value="LOW">{t.lowStock}</option></select>
        <Button onClick={() => { setQuery(""); setCategory(""); setStatus(""); setPage(1); }}>{t.reset}</Button>
      </section>
      {error && <p role="alert" className="rounded-xl border border-destructive/40 p-4 text-destructive">{t.operationFailed}</p>}
      {loading ? <p role="status" className="p-8 text-center text-muted-foreground">{t.loading}</p> : items.length === 0 ? <p className="rounded-2xl border border-dashed p-12 text-center">{t.noResults}</p> : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{items.map((product) => {
          const out = product.quantity === 0;
          return <article key={product.id} className={`rounded-2xl border p-4 ${out ? "border-red-300" : "border-amber-300"}`}>
            <div className="flex items-start justify-between"><span className={`grid size-10 place-items-center rounded-xl ${out ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-700"}`}>{out ? <CircleX size={20} /> : <TriangleAlert size={20} />}</span><span className="text-xs text-muted-foreground">{product.sku}</span></div>
            <h2 className="mt-3 font-bold">{product.name}</h2><p className="text-sm text-muted-foreground">{product.category.name}</p>
            <div className="mt-4 flex items-end justify-between gap-3"><p className="text-sm">{t.quantity}<strong className="block text-xl">{product.quantity}</strong></p><p className="text-end text-sm">{t.threshold}<strong className="block">{product.lowStockThreshold}</strong></p></div>
            <Button className="mt-4 w-full border" onClick={() => { setAmount(Math.max(1, product.lowStockThreshold - product.quantity + 1)); setModal(product); }}>{t.restock}</Button>
          </article>;
        })}</div>
      )}
      <nav aria-label={t.pagination} className="flex items-center justify-center gap-3"><Button disabled={page <= 1 || loading} onClick={() => setPage((value) => value - 1)}>‹</Button><span className="text-sm">{t.page} {page} {t.of} {meta.pages || 1}</span><Button disabled={page >= meta.pages || loading} onClick={() => setPage((value) => value + 1)}>›</Button></nav>
      {modal && <Dialog title={t.restock} close={() => setModal(null)}><form onSubmit={(event) => { event.preventDefault(); restock(); }}>
        <p className="font-bold">{modal.name}</p><p className="mt-2 text-sm text-muted-foreground">{t.currentStock}: {modal.quantity}</p>
        <label className="mt-4 grid gap-1">{t.quantity}<input required type="number" min="1" step="1" value={amount} onChange={(event) => setAmount(event.target.value)} /></label>
        <p className="my-4 text-sm text-muted-foreground">{t.stockTransactionNotice}</p>
        <div className="flex justify-end gap-2"><Button type="button" onClick={() => setModal(null)}>{t.cancel}</Button><Button className="bg-primary text-white">{t.restock}</Button></div>
      </form></Dialog>}
      {toast && <Toast message={toast} variant={toast === "operationFailed" ? "error" : "success"} close={() => setToast(null)} />}
    </div>
  );
}

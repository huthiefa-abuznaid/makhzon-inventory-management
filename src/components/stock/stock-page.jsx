"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowDownToLine, ArrowUpFromLine, RefreshCcw, Eye } from "lucide-react";
import { apiRequest } from "@/lib/api-client";
import { usePreferences } from "@/hooks/use-preferences";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/shared/dialog";
import { Toast } from "@/components/shared/toast";

const pageSize = 10;

function MovementForm({ close, onSaved, initialProductId }) {
  const { t } = usePreferences();
  const [products, setProducts] = useState([]);
  const [productId, setProductId] = useState(initialProductId ?? "");
  const [type, setType] = useState("IN");
  const [amount, setAmount] = useState(1);
  const [reference, setReference] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    apiRequest("/api/products?status=ACTIVE&pageSize=50&sort=nameAsc", { signal: controller.signal })
      .then((response) => {
        setProducts(response.data);
        if (response.data[0]) setProductId((current) => current || response.data[0].id);
      })
      .catch((requestError) => { if (requestError.name !== "AbortError") setError(t.operationFailed); });
    return () => controller.abort();
  }, [t.operationFailed]);

  const product = products.find((item) => item.id === productId);
  const current = product?.quantity ?? 0;
  const numericAmount = Number(amount);
  const resulting = type === "IN" ? current + numericAmount : type === "OUT" ? current - numericAmount : numericAmount;

  async function submit(event) {
    event.preventDefault();
    setError("");
    setSaving(true);
    const body = {
      productId,
      type,
      ...(type === "ADJUSTMENT" ? { targetQuantity: numericAmount } : { quantity: numericAmount }),
      reference: reference || null,
      note: note || null,
    };
    try {
      await apiRequest("/api/stock-movements", {
        method: "POST",
        headers: { "Idempotency-Key": crypto.randomUUID() },
        body: JSON.stringify(body),
      });
      onSaved();
      close();
    } catch {
      setError(t.operationFailed);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
      <label className="grid gap-1 text-sm font-medium sm:col-span-2">{t.product} *
        <select required value={productId} onChange={(event) => setProductId(event.target.value)}>{products.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.sku}</option>)}</select>
      </label>
      <label className="grid gap-1 text-sm font-medium">{t.movementType}
        <select value={type} onChange={(event) => setType(event.target.value)}><option value="IN">{t.stockIn}</option><option value="OUT">{t.stockOut}</option><option value="ADJUSTMENT">{t.adjustment}</option></select>
      </label>
      <label className="grid gap-1 text-sm font-medium">{type === "ADJUSTMENT" ? t.targetQuantity : t.quantity} *
        <input required type="number" min={type === "ADJUSTMENT" ? 0 : 1} step="1" value={amount} onChange={(event) => setAmount(event.target.value)} />
      </label>
      <label className="grid gap-1 text-sm font-medium">{t.reference}<input maxLength={120} value={reference} onChange={(event) => setReference(event.target.value)} /></label>
      <label className="grid gap-1 text-sm font-medium">{t.note}<input maxLength={500} required={type === "ADJUSTMENT"} value={note} onChange={(event) => setNote(event.target.value)} /></label>
      <div className="grid grid-cols-2 gap-3 rounded-xl bg-muted p-4 sm:col-span-2"><p>{t.currentStock}<strong className="block">{current}</strong></p><p>{t.resultingStock}<strong className={`block ${resulting < 0 ? "text-destructive" : ""}`}>{resulting}</strong></p></div>
      <p className="text-sm text-muted-foreground sm:col-span-2">{t.stockTransactionNotice}</p>
      {error && <p role="alert" className="text-sm text-destructive sm:col-span-2">{error}</p>}
      <div className="flex justify-end gap-2 sm:col-span-2"><Button type="button" onClick={close}>{t.cancel}</Button><Button disabled={saving || !product || resulting < 0 || (type === "ADJUSTMENT" && resulting === current)} type="submit" className="bg-primary text-white">{saving ? t.loading : t.save}</Button></div>
    </form>
  );
}

export default function StockPage() {
  const { t, language } = usePreferences();
  const [query, setQuery] = useState("");
  const [type, setType] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({ pages: 0, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [modal, setModal] = useState(null);
  const [toast, setToast] = useState(null);
  const [refresh, setRefresh] = useState(0);
  const params = useMemo(() => {
    const search = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
    if (query.trim()) search.set("q", query.trim());
    if (type) search.set("type", type);
    if (from) search.set("from", from);
    if (to) search.set("to", to);
    return search.toString();
  }, [page, query, type, from, to]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setLoading(true);
      apiRequest(`/api/stock-movements?${params}`, { signal: controller.signal })
        .then((response) => { setRows(response.data); setMeta(response.meta); setError(false); })
        .catch((requestError) => { if (requestError.name !== "AbortError") setError(true); })
        .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    }, 200);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [params, refresh]);

  function saved() {
    setModal(null);
    setToast("movementCreated");
    setRefresh((value) => value + 1);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-2xl font-bold">{t.stock}</h1><p className="text-muted-foreground">{meta.total} {t.movements}</p></div><Button className="bg-primary text-white" onClick={() => setModal({ mode: "form" })}>{t.addMovement}</Button></div>
      <section className="flex flex-wrap gap-2 rounded-2xl border bg-card p-3">
        <label className="min-w-56 flex-1"><input aria-label={t.search} placeholder={t.search} value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} /></label>
        <select aria-label={t.movementType} value={type} onChange={(event) => { setType(event.target.value); setPage(1); }}><option value="">{t.movementType}: {t.reset}</option><option value="IN">{t.stockIn}</option><option value="OUT">{t.stockOut}</option><option value="ADJUSTMENT">{t.adjustment}</option></select>
        <label className="grid gap-1 text-xs">{t.from}<input aria-label={t.from} type="date" value={from} onChange={(event) => { setFrom(event.target.value); setPage(1); }} /></label>
        <label className="grid gap-1 text-xs">{t.to}<input aria-label={t.to} type="date" value={to} onChange={(event) => { setTo(event.target.value); setPage(1); }} /></label>
        <Button onClick={() => { setQuery(""); setType(""); setFrom(""); setTo(""); setPage(1); }}>{t.reset}</Button>
      </section>
      {error && <p role="alert" className="rounded-xl border border-destructive/40 p-4 text-destructive">{t.operationFailed}</p>}
      {loading ? <p role="status" className="p-8 text-center text-muted-foreground">{t.loading}</p> : rows.length === 0 ? <p className="rounded-2xl border border-dashed p-12 text-center">{t.noResults}</p> : (
        <div className="overflow-x-auto rounded-2xl border bg-card"><table className="w-full min-w-[940px] text-sm">
          <thead className="border-b text-muted-foreground"><tr>{["product", "sku", "movementType", "quantity", "previous", "resulting", "reference", "dateTime", "actions"].map((key) => <th key={key} className="p-3 text-start">{t[key]}</th>)}</tr></thead>
          <tbody>{rows.map((movement) => {
            const Icon = movement.type === "IN" ? ArrowDownToLine : movement.type === "OUT" ? ArrowUpFromLine : RefreshCcw;
            const style = movement.type === "IN" ? "text-green-700" : movement.type === "OUT" ? "text-red-700" : "text-cyan-700";
            return <tr key={movement.id} className="border-b last:border-0"><td className="p-3 font-semibold">{movement.product.name}</td><td className="p-3">{movement.product.sku}</td><td className="p-3"><span className={`inline-flex items-center gap-2 font-semibold ${style}`}><Icon size={16} />{t[movement.type === "IN" ? "stockIn" : movement.type === "OUT" ? "stockOut" : "adjustment"]}</span></td><td className="p-3">{movement.quantity}</td><td className="p-3">{movement.previousQuantity}</td><td className="p-3 font-bold">{movement.resultingQuantity}</td><td className="p-3">{movement.reference || "—"}</td><td className="p-3">{new Date(movement.createdAt).toLocaleString(language === "ar" ? "ar-PS" : "en-IL")}</td><td className="p-3"><Button aria-label={`${t.details} ${movement.id}`} onClick={() => setModal({ mode: "details", item: movement })}><Eye size={17} /></Button></td></tr>;
          })}</tbody>
        </table></div>
      )}
      <nav aria-label={t.pagination} className="flex items-center justify-center gap-3"><Button disabled={page <= 1 || loading} onClick={() => setPage((value) => value - 1)}>‹</Button><span className="text-sm">{t.page} {page} {t.of} {meta.pages || 1}</span><Button disabled={page >= meta.pages || loading} onClick={() => setPage((value) => value + 1)}>›</Button></nav>
      {modal && <Dialog title={modal.mode === "details" ? t.details : t.addMovement} close={() => setModal(null)}>
        {modal.mode === "details" ? <dl className="grid gap-3 rounded-xl bg-muted p-4 text-sm"><p><strong>{modal.item.product.name}</strong></p><p>{t.sku}: {modal.item.product.sku}</p><p>{t.movementType}: {modal.item.type}</p><p>{t.quantity}: {modal.item.quantity}</p><p>{t.previous}: {modal.item.previousQuantity}</p><p>{t.resulting}: {modal.item.resultingQuantity}</p><p>{t.reference}: {modal.item.reference || "—"}</p><p>{t.note}: {modal.item.note || "—"}</p></dl> : <MovementForm close={() => setModal(null)} onSaved={saved} initialProductId={modal.productId} />}
      </Dialog>}
      {toast && <Toast message={toast} close={() => setToast(null)} />}
    </div>
  );
}

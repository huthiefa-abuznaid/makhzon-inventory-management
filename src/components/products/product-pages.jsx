"use client";

import { useEffect, useMemo, useState } from "react";
import { Package, Search, Table2, LayoutGrid, Eye, Pencil, Trash2 } from "lucide-react";
import { usePreferences } from "@/hooks/use-preferences";
import { apiRequest } from "@/lib/api-client";
import { formatILS, stockStatus } from "@/lib/inventory-format";
import { parseMinorUnits } from "@/lib/currency";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/shared/dialog";
import { Toast } from "@/components/shared/toast";

const pageSize = 10;

function ProductForm({ item, categories, onClose, onSaved }) {
  const { t } = usePreferences();
  const [values, setValues] = useState({
    name: item?.name ?? "",
    sku: item?.sku ?? "",
    barcode: item?.barcode ?? "",
    description: item?.description ?? "",
    categoryId: item?.categoryId ?? categories[0]?.id ?? "",
    initialQuantity: item?.quantity ?? 0,
    purchasePrice: item ? (item.purchasePriceMinor / 100).toFixed(2) : "",
    sellingPrice: item ? (item.sellingPriceMinor / 100).toFixed(2) : "",
    lowStockThreshold: item?.lowStockThreshold ?? 0,
    status: item?.status ?? "ACTIVE",
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const update = (key) => (event) => setValues((current) => ({ ...current, [key]: event.target.value }));

  async function submit(event) {
    event.preventDefault();
    setError("");
    const purchasePriceMinor = parseMinorUnits(values.purchasePrice);
    const sellingPriceMinor = parseMinorUnits(values.sellingPrice);
    if (purchasePriceMinor === null || sellingPriceMinor === null) {
      setError(t.operationFailed);
      return;
    }
    const body = {
      name: values.name,
      sku: values.sku,
      barcode: values.barcode || null,
      description: values.description || null,
      categoryId: values.categoryId,
      purchasePriceMinor,
      sellingPriceMinor,
      lowStockThreshold: Number(values.lowStockThreshold),
      status: values.status,
      ...(!item ? { initialQuantity: Number(values.initialQuantity) } : {}),
    };
    setSaving(true);
    try {
      await apiRequest(item ? `/api/products/${encodeURIComponent(item.id)}` : "/api/products", {
        method: item ? "PATCH" : "POST",
        body: JSON.stringify(body),
      });
      onSaved(item ? "productUpdated" : "productCreated");
      onClose();
    } catch {
      setError(t.operationFailed);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
      {[
        ["name", t.name, true, "text"],
        ["sku", t.sku, true, "text"],
        ["barcode", t.barcode, false, "text"],
        ["description", t.description, false, "text"],
      ].map(([key, label, required, type]) => (
        <label className={`grid gap-1 text-sm font-medium ${key === "description" ? "sm:col-span-2" : ""}`} key={key}>
          {label}{required && " *"}
          <input required={required} value={values[key]} onChange={update(key)} maxLength={key === "description" ? 1000 : 150} />
        </label>
      ))}
      <label className="grid gap-1 text-sm font-medium">
        {t.category} *
        <select required value={values.categoryId} onChange={update("categoryId")}>
          {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
        </select>
      </label>
      {!item && (
        <label className="grid gap-1 text-sm font-medium">
          {t.quantity}
          <input type="number" min="0" step="1" value={values.initialQuantity} onChange={update("initialQuantity")} />
        </label>
      )}
      {[
        ["purchasePrice", t.purchasePrice],
        ["sellingPrice", t.sellingPrice],
      ].map(([key, label]) => (
        <label className="grid gap-1 text-sm font-medium" key={key}>
          {label} *
          <input required type="number" min="0" step="0.01" value={values[key]} onChange={update(key)} />
        </label>
      ))}
      <label className="grid gap-1 text-sm font-medium">
        {t.threshold}
        <input type="number" min="0" step="1" value={values.lowStockThreshold} onChange={update("lowStockThreshold")} />
      </label>
      <label className="grid gap-1 text-sm font-medium">
        {t.productStatus}
        <select value={values.status} onChange={update("status")}>
          <option value="ACTIVE">{t.active}</option>
          <option value="INACTIVE">{t.inactive}</option>
        </select>
      </label>
      {item && <p className="rounded-xl bg-muted p-3 text-sm sm:col-span-2">{t.quantity}: <strong>{item.quantity}</strong> — {t.quantityReadOnly}</p>}
      {error && <p role="alert" className="text-sm text-destructive sm:col-span-2">{error}</p>}
      <div className="flex justify-end gap-2 sm:col-span-2">
        <Button type="button" onClick={onClose}>{t.cancel}</Button>
        <Button type="submit" disabled={saving || !categories.length} className="bg-primary text-white">{saving ? t.loading : t.save}</Button>
      </div>
    </form>
  );
}

export default function ProductsPage() {
  const { t, language, productView, choose } = usePreferences();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");
  const [stock, setStock] = useState("");
  const [sort, setSort] = useState("newest");
  const [purchaseMin, setPurchaseMin] = useState("");
  const [purchaseMax, setPurchaseMax] = useState("");
  const [page, setPage] = useState(1);
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [meta, setMeta] = useState({ total: 0, pages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [modal, setModal] = useState(null);
  const [toast, setToast] = useState(null);
  const [refresh, setRefresh] = useState(0);

  const params = useMemo(() => {
    const search = new URLSearchParams({ page: String(page), pageSize: String(pageSize), sort });
    if (query.trim()) search.set("q", query.trim());
    if (category) search.set("categoryId", category);
    if (status) search.set("status", status);
    if (stock) search.set("stockStatus", stock);
    if (purchaseMin) search.set("purchaseMin", String(parseMinorUnits(purchaseMin) ?? "invalid"));
    if (purchaseMax) search.set("purchaseMax", String(parseMinorUnits(purchaseMax) ?? "invalid"));
    return search.toString();
  }, [page, sort, query, category, status, stock, purchaseMin, purchaseMax]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      setError(false);
      try {
        const [productsResponse, categoriesResponse] = await Promise.all([
          apiRequest(`/api/products?${params}`, { signal: controller.signal }),
          apiRequest("/api/categories", { signal: controller.signal }),
        ]);
        setItems(productsResponse.data);
        setMeta(productsResponse.meta);
        setCategories(categoriesResponse.data);
      } catch (requestError) {
        if (requestError.name !== "AbortError") setError(true);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 200);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [params, refresh]);

  function saved(message) {
    setModal(null);
    setToast(message);
    setRefresh((value) => value + 1);
  }

  async function deleteItem(product) {
    try {
      const response = await apiRequest(`/api/products/${encodeURIComponent(product.id)}`, { method: "DELETE" });
      saved(response.data.archived ? "archived" : "deleted");
    } catch {
      setError(true);
      setModal(null);
    }
  }

  const reset = () => {
    setQuery("");
    setCategory("");
    setStatus("");
    setStock("");
    setPurchaseMin("");
    setPurchaseMax("");
    setSort("newest");
    setPage(1);
  };
  const statusLabel = (product) => {
    const value = stockStatus(product);
    return value === "out" ? t.outOfStock : value === "low" ? t.lowStock : t.normal;
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-2xl font-bold">{t.products}</h1><p className="text-muted-foreground">{meta.total} {t.products}</p></div>
        <Button className="bg-primary text-white" onClick={() => setModal({ mode: "add" })}><Package size={18} />{t.addProduct}</Button>
      </div>
      <section className="flex flex-wrap gap-2 rounded-2xl border bg-card p-3">
        <label className="flex min-w-56 flex-1 items-center gap-2"><Search size={17} /><input aria-label={t.search} placeholder={t.search} value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} /></label>
        <select aria-label={t.category} value={category} onChange={(event) => { setCategory(event.target.value); setPage(1); }}><option value="">{t.category}: {t.reset}</option>{categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
        <select aria-label={t.productStatus} value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}><option value="">{t.productStatus}: {t.reset}</option><option value="ACTIVE">{t.active}</option><option value="INACTIVE">{t.inactive}</option><option value="ARCHIVED">{t.archivedStatus}</option></select>
        <select aria-label={t.stockStatus} value={stock} onChange={(event) => { setStock(event.target.value); setPage(1); }}><option value="">{t.stockStatus}: {t.reset}</option><option value="IN_STOCK">{t.normal}</option><option value="LOW">{t.lowStock}</option><option value="OUT">{t.outOfStock}</option></select>
        <select aria-label={t.sort} value={sort} onChange={(event) => setSort(event.target.value)}><option value="newest">{t.newest}</option><option value="oldest">{t.oldest}</option><option value="nameAsc">{t.name}</option><option value="quantityDesc">{t.quantity}</option><option value="priceDesc">{t.price}</option></select>
        <label className="grid gap-1 text-xs">{t.purchasePrice}<input aria-label={`${t.purchasePrice} ${t.from}`} type="number" min="0" step="0.01" value={purchaseMin} onChange={(event) => { setPurchaseMin(event.target.value); setPage(1); }} placeholder={t.from} /></label>
        <label className="grid gap-1 text-xs">{t.purchasePrice}<input aria-label={`${t.purchasePrice} ${t.to}`} type="number" min="0" step="0.01" value={purchaseMax} onChange={(event) => { setPurchaseMax(event.target.value); setPage(1); }} placeholder={t.to} /></label>
        <div className="ms-auto flex rounded-xl border p-1"><Button aria-label={t.tableView} aria-pressed={productView === "table"} onClick={() => choose("productView", "table")}><Table2 size={18} /></Button><Button aria-label={t.cardView} aria-pressed={productView === "cards"} onClick={() => choose("productView", "cards")}><LayoutGrid size={18} /></Button></div>
        <Button onClick={reset}>{t.reset}</Button>
      </section>

      {error && <p role="alert" className="rounded-xl border border-destructive/40 p-4 text-destructive">{t.operationFailed}</p>}
      {loading ? <p role="status" className="p-8 text-center text-muted-foreground">{t.loading}</p> : !items.length ? (
        <div role="status" className="rounded-2xl border border-dashed p-12 text-center">{t.noResults}</div>
      ) : productView === "table" ? (
        <div className="overflow-x-auto rounded-2xl border bg-card"><table className="w-full min-w-[940px] border-collapse text-sm">
          <thead className="border-b text-muted-foreground"><tr>{["name", "sku", "barcode", "category", "quantity", "purchasePrice", "sellingPrice", "stockStatus", "productStatus", "actions"].map((key) => <th key={key} className="p-3 text-start">{t[key]}</th>)}</tr></thead>
          <tbody>{items.map((product) => <tr key={product.id} className="border-b last:border-0 hover:bg-muted/40">
            <td className="p-3 font-semibold">{product.name}</td><td className="p-3">{product.sku}</td><td className="p-3">{product.barcode || "—"}</td><td className="p-3">{product.category.name}</td><td className="p-3">{product.quantity}</td><td className="p-3">{formatILS(product.purchasePriceMinor, language)}</td><td className="p-3">{formatILS(product.sellingPriceMinor, language)}</td>
            <td className="p-3">{statusLabel(product)}</td><td className="p-3">{product.status === "ACTIVE" ? t.active : t.inactive}</td>
            <td className="p-3"><div className="flex"><Button aria-label={`${t.details} ${product.name}`} onClick={() => setModal({ mode: "details", item: product })}><Eye size={17} /></Button><Button aria-label={`${t.edit} ${product.name}`} onClick={() => setModal({ mode: "edit", item: product })}><Pencil size={17} /></Button><Button aria-label={`${t.delete} ${product.name}`} onClick={() => setModal({ mode: "delete", item: product })}><Trash2 size={17} /></Button></div></td>
          </tr>)}</tbody>
        </table></div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{items.map((product) => <article key={product.id} className="rounded-2xl border bg-card p-4">
          <div className="flex justify-between gap-2"><span className="text-xs text-muted-foreground">{product.sku}</span><span className="text-xs">{statusLabel(product)}</span></div><h2 className="mt-3 font-bold">{product.name}</h2><p className="text-sm text-muted-foreground">{product.category.name} · {product.barcode || "—"}</p>
          <div className="mt-4 grid grid-cols-2 gap-3 text-sm"><p>{t.quantity}<strong className="block">{product.quantity}</strong></p><p>{t.sellingPrice}<strong className="block">{formatILS(product.sellingPriceMinor, language)}</strong></p></div>
          <div className="mt-4 flex justify-end gap-1"><Button aria-label={`${t.details} ${product.name}`} onClick={() => setModal({ mode: "details", item: product })}><Eye size={17} /></Button><Button aria-label={`${t.edit} ${product.name}`} onClick={() => setModal({ mode: "edit", item: product })}><Pencil size={17} /></Button><Button aria-label={`${t.delete} ${product.name}`} onClick={() => setModal({ mode: "delete", item: product })}><Trash2 size={17} /></Button></div>
        </article>)}</div>
      )}
      <nav aria-label={t.pagination} className="flex items-center justify-center gap-3"><Button disabled={page <= 1 || loading} onClick={() => setPage((value) => value - 1)}>‹</Button><span className="text-sm">{t.page} {page} {t.of} {meta.pages || 1}</span><Button disabled={page >= meta.pages || loading} onClick={() => setPage((value) => value + 1)}>›</Button></nav>

      {modal && <Dialog title={modal.mode === "add" ? t.addProduct : modal.mode === "details" ? t.details : modal.mode === "delete" ? t.delete : t.edit} close={() => setModal(null)}>
        {modal.mode === "details" ? <dl className="grid gap-3 rounded-xl bg-muted p-4 text-sm">
          <div><dt className="text-muted-foreground">{t.name}</dt><dd className="font-bold">{modal.item.name}</dd></div><div>{t.sku}: {modal.item.sku}</div><div>{t.barcode}: {modal.item.barcode || "—"}</div><div>{t.category}: {modal.item.category.name}</div><div>{t.quantity}: {modal.item.quantity}</div><div>{t.purchasePrice}: {formatILS(modal.item.purchasePriceMinor, language)}</div><div>{t.sellingPrice}: {formatILS(modal.item.sellingPriceMinor, language)}</div><div>{t.description}: {modal.item.description || "—"}</div>
        </dl> : modal.mode === "delete" ? <div><p>{t.confirmDelete} <strong>{modal.item.name}</strong>?</p><p className="my-4 text-sm text-muted-foreground">{t.deleteHistoryNotice}</p><div className="flex justify-end gap-2"><Button onClick={() => setModal(null)}>{t.cancel}</Button><Button className="bg-destructive text-white" onClick={() => deleteItem(modal.item)}>{t.delete}</Button></div></div> : (
          categories.length ? <ProductForm item={modal.mode === "edit" ? modal.item : null} categories={categories} onClose={() => setModal(null)} onSaved={saved} /> : <p className="text-muted-foreground">{t.noCategories}</p>
        )}
      </Dialog>}
      {toast && <Toast message={toast} close={() => setToast(null)} />}
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { Package, Briefcase, Coffee, SprayCan, Wrench, Shield, Armchair, Tag, Pencil, Trash2 } from "lucide-react";
import { apiRequest } from "@/lib/api-client";
import { usePreferences } from "@/hooks/use-preferences";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/shared/dialog";
import { Toast } from "@/components/shared/toast";

const iconMap = { cpu: Package, briefcase: Briefcase, coffee: Coffee, spray: SprayCan, wrench: Wrench, shield: Shield, chair: Armchair, package: Package };
const colors = ["#2563EB", "#0891B2", "#16A34A", "#7C3AED", "#D97706", "#DC2626", "#4F46E5", "#64748B"];
const icons = ["cpu", "briefcase", "coffee", "spray", "wrench", "shield", "chair", "package"];

function CategoryForm({ item, close, onSaved }) {
  const { t } = usePreferences();
  const [name, setName] = useState(item?.name ?? "");
  const [description, setDescription] = useState(item?.description ?? "");
  const [color, setColor] = useState(item?.color ?? colors[0]);
  const [icon, setIcon] = useState(item?.icon ?? icons[0]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const PreviewIcon = iconMap[icon] || Tag;

  async function submit(event) {
    event.preventDefault();
    setError("");
    setSaving(true);
    try {
      await apiRequest(item ? `/api/categories/${encodeURIComponent(item.id)}` : "/api/categories", {
        method: item ? "PATCH" : "POST",
        body: JSON.stringify({ name, description, color, icon }),
      });
      onSaved(item ? "categoryUpdated" : "categoryCreated");
      close();
    } catch {
      setError(t.operationFailed);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-4">
      <label className="grid gap-1 text-sm font-medium">{t.name} *<input required minLength={2} maxLength={50} value={name} onChange={(event) => setName(event.target.value)} /></label>
      <label className="grid gap-1 text-sm font-medium">{t.description}<textarea rows={3} maxLength={500} value={description ?? ""} onChange={(event) => setDescription(event.target.value)} /></label>
      <fieldset><legend className="mb-2 font-medium">{t.color}</legend><div className="flex flex-wrap gap-2">{colors.map((value) => <button type="button" key={value} aria-label={value} aria-pressed={color === value} onClick={() => setColor(value)} className="size-10 rounded-full border-2" style={{ background: value, borderColor: color === value ? "var(--foreground)" : "transparent" }} />)}</div></fieldset>
      <fieldset><legend className="mb-2 font-medium">{t.icon}</legend><div className="flex flex-wrap gap-2">{icons.map((value) => { const Icon = iconMap[value]; return <button type="button" key={value} aria-label={value} aria-pressed={icon === value} onClick={() => setIcon(value)} className="grid size-11 place-items-center rounded-xl border"><Icon size={18} /></button>; })}</div></fieldset>
      <div className="flex items-center gap-3 rounded-xl bg-muted p-4"><span className="grid size-11 place-items-center rounded-xl text-white" style={{ background: color }}><PreviewIcon size={20} /></span><strong>{name || t.name}</strong></div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <div className="flex justify-end gap-2"><Button type="button" onClick={close}>{t.cancel}</Button><Button disabled={saving} type="submit" className="bg-primary text-white">{saving ? t.loading : t.save}</Button></div>
    </form>
  );
}

export default function CategoryPage() {
  const { t } = usePreferences();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [modal, setModal] = useState(null);
  const [toast, setToast] = useState(null);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    apiRequest("/api/categories", { signal: controller.signal })
      .then((response) => { setCategories(response.data); setError(false); })
      .catch((requestError) => { if (requestError.name !== "AbortError") setError(true); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [refresh]);

  function saved(message) {
    setModal(null);
    setToast(message);
    setRefresh((value) => value + 1);
  }

  async function deleteCategory(category) {
    try {
      await apiRequest(`/api/categories/${encodeURIComponent(category.id)}`, { method: "DELETE" });
      saved("deleted");
    } catch (requestError) {
      setToast(requestError.code === "CATEGORY_IN_USE" ? "categoryInUse" : "operationFailed");
      setModal(null);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-2xl font-bold">{t.categories}</h1></div><Button className="bg-primary text-white" onClick={() => setModal({ mode: "add" })}>{t.addCategory}</Button></div>
      {error && <p role="alert" className="rounded-xl border border-destructive/40 p-4 text-destructive">{t.operationFailed}</p>}
      {loading ? <p role="status" className="p-8 text-center text-muted-foreground">{t.loading}</p> : categories.length === 0 ? <p className="rounded-2xl border border-dashed p-12 text-center">{t.noResults}</p> : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{categories.map((category) => {
          const Icon = iconMap[category.icon] || Package;
          return <article key={category.id} className="rounded-2xl border bg-card p-5">
            <div className="flex items-start justify-between"><span className="grid size-12 place-items-center rounded-xl text-white" style={{ background: category.color }}><Icon size={22} /></span><div className="flex"><Button aria-label={`${t.edit} ${category.name}`} onClick={() => setModal({ mode: "edit", item: category })}><Pencil size={17} /></Button><Button aria-label={`${t.delete} ${category.name}`} onClick={() => setModal({ mode: "delete", item: category })}><Trash2 size={17} /></Button></div></div>
            <h2 className="mt-4 font-bold">{category.name}</h2><p className="mt-1 min-h-10 text-sm text-muted-foreground">{category.description || "—"}</p>
            <div className="mt-4 grid grid-cols-2 border-t pt-3 text-sm"><span>{t.products}<strong className="block">{category.productCount}</strong></span><span>{t.quantity}<strong className="block">{category.totalUnits}</strong></span></div>
          </article>;
        })}</div>
      )}
      {modal && <Dialog title={modal.mode === "delete" ? t.delete : modal.mode === "edit" ? t.editCategory : t.addCategory} close={() => setModal(null)}>
        {modal.mode === "delete" ? <div><p>{t.confirmDelete} <strong>{modal.item.name}</strong>?</p><p className="my-4 text-sm text-muted-foreground">{t.categoryDeleteNotice}</p><div className="flex justify-end gap-2"><Button onClick={() => setModal(null)}>{t.cancel}</Button><Button className="bg-destructive text-white" onClick={() => deleteCategory(modal.item)}>{t.delete}</Button></div></div> : <CategoryForm item={modal.mode === "edit" ? modal.item : null} close={() => setModal(null)} onSaved={saved} />}
      </Dialog>}
      {toast && <Toast message={toast} variant={toast === "categoryInUse" || toast === "operationFailed" ? "error" : "success"} close={() => setToast(null)} />}
    </div>
  );
}

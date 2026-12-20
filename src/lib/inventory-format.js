import { formatMinorUnits } from "@/lib/currency";
export function stockStatus(product) {
  if (product.quantity === 0) return "out";
  if (product.quantity <= product.lowStockThreshold) return "low";
  return "normal";
}
export function inventoryStats(products,categories) {
  const cost=products.reduce((sum,p)=>sum+BigInt(p.quantity)*BigInt(p.purchasePriceMinor),0n);
  return {
    products:products.length,categories:categories.length,
    units:products.reduce((sum,p)=>sum+p.quantity,0),
    cost:Number(cost),low:products.filter(p=>p.quantity>0&&p.quantity<=p.lowStockThreshold).length,
    out:products.filter(p=>p.quantity===0).length,
  };
}
export function formatILS(minor,language="en"){return formatMinorUnits(minor,language);}

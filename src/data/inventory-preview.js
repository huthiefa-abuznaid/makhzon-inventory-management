export const categoryPreview = Object.freeze([
  { id:"electronics", name:"Electronics", nameAr:"الإلكترونيات", description:"Phones, computers and accessories", color:"#2563EB", icon:"cpu", count:4 },
  { id:"office", name:"Office Supplies", nameAr:"مستلزمات المكتب", description:"Stationery and workplace essentials", color:"#0891B2", icon:"briefcase", count:3 },
  { id:"food", name:"Food & Beverage", nameAr:"المواد الغذائية", description:"Packaged food and drinks", color:"#16A34A", icon:"coffee", count:3 },
  { id:"cleaning", name:"Cleaning", nameAr:"مواد التنظيف", description:"Cleaning and sanitation supplies", color:"#7C3AED", icon:"spray", count:3 },
  { id:"tools", name:"Tools", nameAr:"الأدوات", description:"Hand tools and hardware", color:"#D97706", icon:"wrench", count:3 },
  { id:"safety", name:"Safety", nameAr:"السلامة", description:"Protective and safety equipment", color:"#DC2626", icon:"shield", count:3 },
  { id:"furniture", name:"Furniture", nameAr:"الأثاث", description:"Office and storage furniture", color:"#4F46E5", icon:"chair", count:3 },
  { id:"packaging", name:"Packaging", nameAr:"التغليف", description:"Boxes, labels and packing materials", color:"#64748B", icon:"package", count:2 },
].map(Object.freeze));

const rows = [
["Wireless Mouse","MK-EL-001","729001001","electronics",84,1250,2890,15,"ACTIVE"],
["Mechanical Keyboard","MK-EL-002","729001002","electronics",32,4100,7990,10,"ACTIVE"],
["27-inch Monitor","MK-EL-003","729001003","electronics",8,220000,329000,5,"ACTIVE"],
["USB-C Hub","MK-EL-004","729001004","electronics",0,8500,14900,12,"INACTIVE"],
["A4 Paper Ream","MK-OF-001","729002001","office",120,2400,4200,30,"ACTIVE"],
["Gel Pen Box","MK-OF-002","729002002","office",18,900,1800,20,"ACTIVE"],
["Desk Notebook","MK-OF-003","729002003","office",45,1100,2200,10,"ACTIVE"],
["Arabian Coffee","MK-FD-001","729003001","food",5,4800,7900,8,"ACTIVE"],
["Mineral Water Pack","MK-FD-002","729003002","food",72,1500,2600,20,"ACTIVE"],
["Olive Oil 1L","MK-FD-003","729003003","food",0,2900,4500,10,"ACTIVE"],
["Floor Cleaner","MK-CL-001","729004001","cleaning",14,3200,5100,12,"ACTIVE"],
["Disinfectant Spray","MK-CL-002","729004002","cleaning",6,2100,3600,10,"ACTIVE"],
["Microfiber Cloth","MK-CL-003","729004003","cleaning",96,600,1200,25,"ACTIVE"],
["Cordless Drill","MK-TL-001","729005001","tools",11,14800,21900,4,"ACTIVE"],
["Socket Set","MK-TL-002","729005002","tools",3,7800,12900,5,"ACTIVE"],
["Precision Screwdriver","MK-TL-003","729005003","tools",28,3900,6500,8,"ACTIVE"],
["Safety Helmet","MK-SF-001","729006001","safety",22,2700,4800,6,"ACTIVE"],
["Work Gloves","MK-SF-002","729006002","safety",0,900,1700,15,"ACTIVE"],
["Safety Goggles","MK-SF-003","729006003","safety",9,1500,2900,8,"ACTIVE"],
["Office Chair","MK-FU-001","729007001","furniture",7,48500,69900,3,"ACTIVE"],
["Storage Cabinet","MK-FU-002","729007002","furniture",4,65000,89900,2,"ACTIVE"],
["Adjustable Desk","MK-FU-003","729007003","furniture",2,92000,139900,2,"INACTIVE"],
["Shipping Box","MK-PK-001","729008001","packaging",150,220,450,40,"ACTIVE"],
["Packing Tape","MK-PK-002","729008002","packaging",35,110,260,12,"ACTIVE"],
];

export const productPreview = Object.freeze(rows.map((r,i)=>Object.freeze({
  id:`product-${i+1}`, name:r[0], sku:r[1], barcode:r[2], description:"Demonstration inventory item.",
  categoryId:r[3], quantity:r[4], purchasePriceMinor:r[5], sellingPriceMinor:r[6],
  lowStockThreshold:r[7], status:r[8], createdAt:`2026-${String((i%12)+1).padStart(2,"0")}-${String((i%27)+1).padStart(2,"0")}T09:00:00.000Z`,
})));

const movementTemplates = [
["IN",18,4,"PO-2026-001"],["OUT",6,2,"SO-2026-014"],["ADJUSTMENT",2,0,"COUNT-041"],
["IN",24,8,"PO-2026-008"],["OUT",11,3,"SO-2026-018"],["IN",40,12,"PO-2026-010"],
];
export const movementPreview = Object.freeze(Array.from({length:30},(_,i)=>{
  const product=productPreview[(i*5+2)%productPreview.length];
  const [type,qty,index,reference]=movementTemplates[i%movementTemplates.length];
  const previous=Math.max(0,product.quantity+(i%3)*7-(type==="IN"?qty:0));
  const resulting=type==="IN"?previous+qty:type==="OUT"?Math.max(0,previous-qty):Math.max(0,qty-index);
  return Object.freeze({id:`movement-${i+1}`,productId:product.id,type,quantity:type==="ADJUSTMENT"?Math.abs(resulting-previous):qty,
    previousQuantity:previous,resultingQuantity:resulting,reference,note:"Demonstration stock movement.",
    createdAt:`2026-12-${String(20-Math.floor(i/2)).padStart(2,"0")}T${String(9+(i%8)).padStart(2,"0")}:30:00.000Z`});
}));

import {
  categoryColors,
  categoryIcons,
  maxInventoryInteger,
  movementTypes,
  productStatuses,
} from "@/config/inventory-options";
import { parseMinorUnits } from "@/lib/currency";

export class InputError extends Error {
  constructor(message, status = 400, code = "VALIDATION_ERROR", fields = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

export function requireObject(value) {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new InputError("Request body must be an object.");
  return value;
}

export function rejectUnknownFields(value, allowed) {
  const unknown = Object.keys(value).filter((key) => !allowed.includes(key));
  if (unknown.length)
    throw new InputError("Unsupported request fields.", 400, "UNKNOWN_FIELDS", {
      fields: unknown,
    });
}

export function requiredText(value, field, min, max) {
  if (typeof value !== "string")
    throw new InputError("Invalid text field.", 400, "VALIDATION_ERROR", {
      [field]: "required",
    });
  const text = value.normalize("NFKC").trim();
  if (text.length < min || text.length > max)
    throw new InputError("Invalid text field.", 400, "VALIDATION_ERROR", {
      [field]: "length",
    });
  return text;
}

export function optionalText(value, field, max) {
  if (value === undefined) return undefined;
  if (value === null || value === "") return null;
  if (typeof value !== "string")
    throw new InputError("Invalid text field.", 400, "VALIDATION_ERROR", {
      [field]: "invalid",
    });
  const text = value.normalize("NFKC").trim();
  if (text.length > max)
    throw new InputError("Invalid text field.", 400, "VALIDATION_ERROR", {
      [field]: "length",
    });
  return text || null;
}

export function nonNegativeInteger(value, field, { required = true } = {}) {
  if (value === undefined && !required) return undefined;
  if (!Number.isSafeInteger(value) || value < 0 || value > maxInventoryInteger)
    throw new InputError("Invalid non-negative integer.", 400, "VALIDATION_ERROR", {
      [field]: "range",
    });
  return value;
}

export function positiveInteger(value, field) {
  const parsed = nonNegativeInteger(value, field);
  if (parsed < 1)
    throw new InputError("Value must be positive.", 400, "VALIDATION_ERROR", {
      [field]: "positive",
    });
  return parsed;
}

export function monetaryMinor(value, field, { required = true } = {}) {
  if (value === undefined && !required) return undefined;
  if (Number.isSafeInteger(value) && value >= 0 && value <= maxInventoryInteger)
    return value;
  const parsed = typeof value === "string" ? parseMinorUnits(value) : null;
  if (parsed !== null && parsed <= maxInventoryInteger) return parsed;
  throw new InputError("Invalid monetary amount.", 400, "VALIDATION_ERROR", {
    [field]: "amount",
  });
}

export function normalizedCode(value, field, max = 80, required = true) {
  if (value === undefined && !required) return undefined;
  if (value === null || value === "") {
    if (!required) return null;
    throw new InputError("Invalid code.", 400, "VALIDATION_ERROR", {
      [field]: "required",
    });
  }
  const code = requiredText(value, field, 1, max);
  if (!/^[\p{L}\p{N}][\p{L}\p{N}._/-]*$/u.test(code))
    throw new InputError("Invalid code.", 400, "VALIDATION_ERROR", {
      [field]: "format",
    });
  return code.toLocaleUpperCase("en-US");
}

export function validateProductCreate(input) {
  requireObject(input);
  rejectUnknownFields(input, [
    "name",
    "sku",
    "barcode",
    "description",
    "categoryId",
    "initialQuantity",
    "purchasePriceMinor",
    "sellingPriceMinor",
    "lowStockThreshold",
    "status",
  ]);
  return {
    name: requiredText(input.name, "name", 2, 150),
    sku: normalizedCode(input.sku, "sku"),
    barcode: normalizedCode(input.barcode, "barcode", 120, false) ?? null,
    description: optionalText(input.description, "description", 1000) ?? null,
    categoryId: requiredText(input.categoryId, "categoryId", 1, 100),
    initialQuantity: nonNegativeInteger(input.initialQuantity ?? 0, "initialQuantity"),
    purchasePriceMinor: monetaryMinor(input.purchasePriceMinor, "purchasePriceMinor"),
    sellingPriceMinor: monetaryMinor(input.sellingPriceMinor, "sellingPriceMinor"),
    lowStockThreshold: nonNegativeInteger(input.lowStockThreshold ?? 0, "lowStockThreshold"),
    status: validateStatus(input.status ?? "ACTIVE"),
  };
}

export function validateProductPatch(input) {
  requireObject(input);
  const allowed = [
    "name",
    "sku",
    "barcode",
    "description",
    "categoryId",
    "purchasePriceMinor",
    "sellingPriceMinor",
    "lowStockThreshold",
    "status",
  ];
  rejectUnknownFields(input, allowed);
  if (!Object.keys(input).length) throw new InputError("No changes provided.");
  const data = {};
  if ("name" in input) data.name = requiredText(input.name, "name", 2, 150);
  if ("sku" in input) data.sku = normalizedCode(input.sku, "sku");
  if ("barcode" in input) data.barcode = normalizedCode(input.barcode, "barcode", 120, false) ?? null;
  if ("description" in input) data.description = optionalText(input.description, "description", 1000) ?? null;
  if ("categoryId" in input) data.categoryId = requiredText(input.categoryId, "categoryId", 1, 100);
  if ("purchasePriceMinor" in input) data.purchasePriceMinor = monetaryMinor(input.purchasePriceMinor, "purchasePriceMinor");
  if ("sellingPriceMinor" in input) data.sellingPriceMinor = monetaryMinor(input.sellingPriceMinor, "sellingPriceMinor");
  if ("lowStockThreshold" in input) data.lowStockThreshold = nonNegativeInteger(input.lowStockThreshold, "lowStockThreshold");
  if ("status" in input) data.status = validateStatus(input.status);
  return data;
}

export function validateStatus(status) {
  if (!productStatuses.includes(status))
    throw new InputError("Invalid product status.", 400, "VALIDATION_ERROR", {
      status: "invalid",
    });
  return status;
}

export function validateCategoryCreate(input) {
  requireObject(input);
  rejectUnknownFields(input, ["name", "description", "color", "icon"]);
  const name = requiredText(input.name, "name", 2, 50);
  const color = input.color;
  const icon = input.icon;
  if (!categoryColors.includes(color))
    throw new InputError("Invalid category color.", 400, "VALIDATION_ERROR", {
      color: "invalid",
    });
  if (!categoryIcons.includes(icon))
    throw new InputError("Invalid category icon.", 400, "VALIDATION_ERROR", {
      icon: "invalid",
    });
  return {
    name,
    nameNormalized: name.toLocaleLowerCase("en-US"),
    description: optionalText(input.description, "description", 500) ?? null,
    color,
    icon,
  };
}

export function validateCategoryPatch(input) {
  requireObject(input);
  rejectUnknownFields(input, ["name", "description", "color", "icon"]);
  if (!Object.keys(input).length) throw new InputError("No changes provided.");
  const data = {};
  if ("name" in input) {
    data.name = requiredText(input.name, "name", 2, 50);
    data.nameNormalized = data.name.toLocaleLowerCase("en-US");
  }
  if ("description" in input) data.description = optionalText(input.description, "description", 500) ?? null;
  if ("color" in input) {
    if (!categoryColors.includes(input.color))
      throw new InputError("Invalid category color.", 400, "VALIDATION_ERROR", {
        color: "invalid",
      });
    data.color = input.color;
  }
  if ("icon" in input) {
    if (!categoryIcons.includes(input.icon))
      throw new InputError("Invalid category icon.", 400, "VALIDATION_ERROR", {
        icon: "invalid",
      });
    data.icon = input.icon;
  }
  return data;
}

export function validateMovement(input) {
  requireObject(input);
  const type = input.type;
  if (!movementTypes.includes(type))
    throw new InputError("Invalid stock movement type.", 400, "VALIDATION_ERROR", {
      type: "invalid",
    });
  const allowed = [
    "productId",
    "type",
    ...(type === "ADJUSTMENT" ? ["targetQuantity"] : ["quantity"]),
    "reference",
    "note",
  ];
  rejectUnknownFields(input, allowed);
  const result = {
    productId: requiredText(input.productId, "productId", 1, 100),
    type,
    reference: optionalText(input.reference, "reference", 120) ?? null,
    note: optionalText(input.note, "note", 500) ?? null,
  };
  if (type === "ADJUSTMENT") {
    result.targetQuantity = nonNegativeInteger(input.targetQuantity, "targetQuantity");
    if (!result.note)
      throw new InputError("A reason is required for stock adjustments.", 400, "VALIDATION_ERROR", {
        note: "required",
      });
  } else {
    result.quantity = positiveInteger(input.quantity, "quantity");
  }
  return result;
}

export function validateDateRange(from, to) {
  const datePattern = /^\d{4}-\d{2}-\d{2}$/;
  if ((from && !datePattern.test(from)) || (to && !datePattern.test(to)))
    throw new InputError("Invalid date range.", 400, "VALIDATION_ERROR");
  for (const date of [from, to]) {
    if (date) {
      const timestamp = Date.parse(`${date}T00:00:00.000Z`);
      if (!Number.isFinite(timestamp) || new Date(timestamp).toISOString().slice(0, 10) !== date)
        throw new InputError("Invalid date range.", 400, "VALIDATION_ERROR");
    }
  }
  if (from && to && from > to)
    throw new InputError("Start date must not be after end date.", 400, "VALIDATION_ERROR");
  return {
    ...(from ? { gte: new Date(`${from}T00:00:00.000Z`) } : {}),
    ...(to ? { lt: new Date(Date.parse(`${to}T00:00:00.000Z`) + 86400000) } : {}),
  };
}

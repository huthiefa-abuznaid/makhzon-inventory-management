export const navigation = [
  { href: "/", key: "dashboard", icon: "dashboard" },
  { href: "/products", key: "products", icon: "products" },
  { href: "/categories", key: "categories", icon: "categories" },
  { href: "/stock", key: "stock", icon: "stock" },
  { href: "/alerts", key: "alerts", icon: "alerts" },
  { href: "/settings", key: "settings", icon: "settings" },
];

export const preferenceChoices = {
  language: ["en", "ar"],
  theme: ["system", "light", "dark"],
  sidebar: ["expanded", "collapsed"],
  productView: ["table", "cards"],
  density: ["comfortable", "compact"],
};

export const preferencePrefix = "makhzon.preferences.";

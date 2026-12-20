import { describe, expect, test, beforeEach } from "vitest";
import userEvent from "@testing-library/user-event";
import { screen } from "@testing-library/react";
import Settings from "@/app/settings/page";
import { renderShell } from "./render-shell";

describe("Makhzon preferences", () => {
  beforeEach(() => localStorage.clear());

  test("language and theme switch with RTL and persistence", async () => {
    const user = userEvent.setup();
    renderShell(<Settings />);
    await user.selectOptions(screen.getByLabelText("Language"), "ar");
    expect(document.documentElement.lang).toBe("ar");
    expect(document.documentElement.dir).toBe("rtl");
    await user.selectOptions(
      screen.getByRole("combobox", { name: "المظهر" }),
      "dark",
    );
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(localStorage.getItem("makhzon.preferences.language")).toBe("ar");
    expect(localStorage.getItem("makhzon.preferences.theme")).toBe("dark");
  });

  test("navigation exposes the six routes", () => {
    renderShell(<Settings />);
    for (const name of ["Dashboard", "Products", "Categories", "Stock Movements", "Low Stock Alerts", "Settings"])
      expect(screen.getAllByRole("link", { name }).length).toBeGreaterThan(0);
  });
});

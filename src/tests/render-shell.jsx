import { render } from "@testing-library/react";
import { PreferencesProvider } from "@/context/preferences-context";
import AppShell from "@/components/layout/app-shell";

export function renderShell(children) {
  return render(
    <PreferencesProvider>
      <AppShell>{children}</AppShell>
    </PreferencesProvider>,
  );
}

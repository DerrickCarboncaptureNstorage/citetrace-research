import { AppShell } from "@/components/layout/app-shell";
import { SafetyBanner } from "@/components/safety-banner";
import { RiskCheckClient } from "./risk-check-client";

export default function FreeRiskCheckPage() {
  return (
    <AppShell>
      <SafetyBanner />
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        <RiskCheckClient />
      </main>
    </AppShell>
  );
}

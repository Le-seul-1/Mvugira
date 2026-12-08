import { createFileRoute } from "@tanstack/react-router";

import { ProtectedRoute } from "@/components/ProtectedRoute";
import { StaffLayout } from "@/components/StaffLayout";
import { PartnerDashboard } from "@/components/PartnerDashboard";

export const Route = createFileRoute("/partner")({
  component: PartnerLayout,
});

function PartnerLayout() {
  return (
    <ProtectedRoute roles={["PARTNER"]}>
      <StaffLayout variant="partner">
        <PartnerDashboard />
      </StaffLayout>
    </ProtectedRoute>
  );
}

import { createFileRoute, Outlet } from "@tanstack/react-router";

import { ProtectedRoute } from "@/components/ProtectedRoute";
import { StaffLayout } from "@/components/StaffLayout";

export const Route = createFileRoute("/admin")({
  component: AdminLayout,
});

function AdminLayout() {
  return (
    <ProtectedRoute roles={["ADMIN_MVUGIRA"]}>
      <StaffLayout variant="admin">
        <Outlet />
      </StaffLayout>
    </ProtectedRoute>
  );
}

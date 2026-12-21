import { AppSidebar } from "@/components/layout/app-sidebar";
import { AuthGuard } from "@/components/auth-guard";
import { DashboardContent } from "@/components/dashboard-content";

export default function Home() {
  return (
    <AuthGuard>
      <main className="flex min-h-screen bg-[#0D0B12] text-[#F5F3FA]">
        <AppSidebar />
        <DashboardContent />
      </main>
    </AuthGuard>
  );
}
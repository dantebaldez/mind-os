import { AppSidebar } from "@/components/layout/app-sidebar";
import { AuthGuard } from "@/components/auth-guard";
import { DashboardContent } from "@/components/dashboard-content";
import styles from "./page.module.css";

export default function Home() {
  return (
    <AuthGuard>
      <main className={styles.page}>
        <AppSidebar />
        <DashboardContent />
      </main>
    </AuthGuard>
  );
}
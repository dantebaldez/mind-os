"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  FileText,
  Folder,
  LayoutDashboard,
  LoaderCircle,
  LogOut,
  Plus,
  Settings,
  Sparkles,
} from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import styles from "./app-sidebar.module.css";

const folders = [
  { name: "Desenvolvimento", count: 12 },
  { name: "Estudos", count: 8 },
  { name: "Projetos", count: 5 },
];

export function AppSidebar() {
  const router = useRouter();
  const [isSigningOut, setIsSigningOut] = useState(false);

  async function handleSignOut() {
    setIsSigningOut(true);

    const supabase = createSupabaseBrowserClient();
    await supabase.auth.signOut();

    router.replace("/login");
    router.refresh();
  }

  return (
    <aside className={styles.sidebar}>
      <a href="/" className={styles.brand}>
        <span className={styles.brandMark}>M</span>
        <span className={styles.brandName}>MindOS</span>
      </a>

      <button type="button" className={styles.newNoteButton}>
        <Plus size={17} />
        Nova nota
      </button>

      <nav className={styles.navigation}>
        <a href="/" className={`${styles.navLink} ${styles.navLinkActive}`}>
          <LayoutDashboard size={17} />
          Visão geral
        </a>

        <a href="/library" className={styles.navLink}>
          <FileText size={17} />
          Minha biblioteca
        </a>

        <a href="/mind-ai" className={styles.navLink}>
          <Sparkles size={17} />
          Mind AI
        </a>
      </nav>

      <section className={styles.foldersSection}>
        <div className={styles.foldersHeader}>
          <p className={styles.foldersTitle}>Pastas</p>
          <button
            type="button"
            aria-label="Adicionar pasta"
            className={styles.addFolderButton}
          >
            +
          </button>
        </div>

        <div className={styles.folderList}>
          {folders.map((folder) => (
            <a
              key={folder.name}
              href="/library"
              className={styles.folderLink}
            >
              <span className={styles.folderName}>
                <Folder size={16} className={styles.folderIcon} />
                {folder.name}
              </span>
              <span className={styles.folderCount}>{folder.count}</span>
            </a>
          ))}
        </div>
      </section>

      <div className={styles.accountSection}>
        <a href="#" className={styles.settingsLink}>
          <Settings size={16} />
          Configurações
        </a>

        <div className={styles.accountRow}>
          <div className={styles.avatar}>DB</div>

          <div className={styles.accountInfo}>
            <p className={styles.accountName}>Minha conta</p>
            <p className={styles.accountPlan}>Plano gratuito</p>
          </div>

          <button
            type="button"
            onClick={() => void handleSignOut()}
            disabled={isSigningOut}
            aria-label="Sair da conta"
            title="Sair da conta"
            className={styles.signOutButton}
          >
            {isSigningOut ? (
              <LoaderCircle size={16} className="animate-spin" />
            ) : (
              <LogOut size={16} />
            )}
          </button>
        </div>
      </div>
    </aside>
  );
}
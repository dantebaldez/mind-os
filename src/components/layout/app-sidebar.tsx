"use client";

import { useEffect, useState } from "react";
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
import { createFolder, getFolders } from "@/lib/folders";
import { getNotes } from "@/lib/notes";
import type { FolderRecord } from "@/lib/folders";
import styles from "./app-sidebar.module.css";

type SidebarFolder = {
  name: string;
  count: number;
};

export function AppSidebar() {
  const router = useRouter();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [folders, setFolders] = useState<SidebarFolder[]>([]);
  const [isLoadingFolders, setIsLoadingFolders] = useState(true);
  const [isAddingFolder, setIsAddingFolder] = useState(false);
  const [folderError, setFolderError] = useState("");

  useEffect(() => {
    let isMounted = true;

    async function loadFolders() {
      try {
        const [savedFolders, notes] = await Promise.all([
          getFolders(),
          getNotes(),
        ]);

        if (!isMounted) return;

        setFolders(
          savedFolders
            .map((folder: FolderRecord) => ({
              name: folder.name,
              count: notes.filter((note) => note.folder === folder.name).length,
            }))
            .sort((a, b) => a.name.localeCompare(b.name, "pt-BR")),
        );
      } catch (caughtError) {
        if (isMounted) {
          setFolderError(
            caughtError instanceof Error
              ? caughtError.message
              : "Não foi possível carregar as pastas.",
          );
        }
      } finally {
        if (isMounted) setIsLoadingFolders(false);
      }
    }

    void loadFolders();

    return () => {
      isMounted = false;
    };
  }, []);

  async function handleAddFolder() {
    const enteredName = window.prompt("Nome da nova pasta:");
    const cleanName = enteredName?.trim();

    if (!cleanName) return;

    setIsAddingFolder(true);
    setFolderError("");

    try {
      const savedFolder = await createFolder(cleanName);

      setFolders((currentFolders) =>
        [...currentFolders, { name: savedFolder.name, count: 0 }].sort(
          (a, b) => a.name.localeCompare(b.name, "pt-BR"),
        ),
      );

      window.dispatchEvent(new Event("mindos:folders-changed"));
    } catch (caughtError) {
      setFolderError(
        caughtError instanceof Error
          ? caughtError.message
          : "Não foi possível criar a pasta.",
      );
    } finally {
      setIsAddingFolder(false);
    }
  }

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
            title="Adicionar pasta"
            onClick={() => void handleAddFolder()}
            disabled={isAddingFolder}
            className={styles.addFolderButton}
          >
            {isAddingFolder ? (
              <LoaderCircle size={17} className={styles.spinner} />
            ) : (
              "+"
            )}
          </button>
        </div>

        {isLoadingFolders ? (
          <p className={styles.folderMessage}>Carregando pastas...</p>
        ) : (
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
        )}

        {folderError && (
          <p role="alert" className={styles.folderError}>
            {folderError}
          </p>
        )}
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
              <LoaderCircle size={16} className={styles.spinner} />
            ) : (
              <LogOut size={16} />
            )}
          </button>
        </div>
      </div>
    </aside>
  );
}
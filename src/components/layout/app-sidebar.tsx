"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  FileText,
  Folder,
  LayoutDashboard,
  LoaderCircle,
  LogOut,
  Menu,
  Pencil,
  Plus,
  Settings,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  createFolder,
  deleteFolder,
  getFolders,
  renameFolder,
} from "@/lib/folders";
import { getNotes } from "@/lib/notes";
import type { FolderRecord } from "@/lib/folders";
import styles from "./app-sidebar.module.css";

type SidebarFolder = {
  id: string;
  name: string;
  count: number;
};

export function AppSidebar() {
  const router = useRouter();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [folders, setFolders] = useState<SidebarFolder[]>([]);
  const [isLoadingFolders, setIsLoadingFolders] = useState(true);
  const [isAddingFolder, setIsAddingFolder] = useState(false);
  const [renamingFolderId, setRenamingFolderId] = useState<string | null>(null);
  const [deletingFolderId, setDeletingFolderId] = useState<string | null>(null);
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
              id: folder.id,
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

    function handleNotesChanged() {
      void loadFolders();
    }

    void loadFolders();
    window.addEventListener("mindos:notes-changed", handleNotesChanged);

    return () => {
      isMounted = false;
      window.removeEventListener("mindos:notes-changed", handleNotesChanged);
    };
  }, []);

  function closeMobileMenu() {
    setIsMobileMenuOpen(false);
  }

  async function handleAddFolder() {
    const enteredName = window.prompt("Nome da nova pasta:");
    const cleanName = enteredName?.trim();

    if (!cleanName) return;

    setIsAddingFolder(true);
    setFolderError("");

    try {
      const savedFolder = await createFolder(cleanName);

      setFolders((currentFolders) =>
        [
          ...currentFolders,
          { id: savedFolder.id, name: savedFolder.name, count: 0 },
        ].sort((a, b) => a.name.localeCompare(b.name, "pt-BR")),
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

  async function handleRenameFolder(folder: SidebarFolder) {
    const enteredName = window.prompt("Novo nome da pasta:", folder.name);
    const cleanName = enteredName?.trim();

    if (!cleanName || cleanName === folder.name) return;

    setRenamingFolderId(folder.id);
    setFolderError("");

    try {
      const savedFolder = await renameFolder(folder.id, cleanName);

      setFolders((currentFolders) =>
        currentFolders
          .map((item) =>
            item.id === folder.id ? { ...item, name: savedFolder.name } : item,
          )
          .sort((a, b) => a.name.localeCompare(b.name, "pt-BR")),
      );

      window.dispatchEvent(new Event("mindos:folders-changed"));
      window.dispatchEvent(new Event("mindos:notes-changed"));
    } catch (caughtError) {
      setFolderError(
        caughtError instanceof Error
          ? caughtError.message
          : "Não foi possível renomear a pasta.",
      );
    } finally {
      setRenamingFolderId(null);
    }
  }

  async function handleDeleteFolder(folder: SidebarFolder) {
    const confirmed = window.confirm(
      `Excluir a pasta "${folder.name}"? As notas dela serão mantidas em "Sem pasta".`,
    );

    if (!confirmed) return;

    setDeletingFolderId(folder.id);
    setFolderError("");

    try {
      await deleteFolder(folder.id);

      setFolders((currentFolders) =>
        currentFolders.filter((item) => item.id !== folder.id),
      );

      window.dispatchEvent(new Event("mindos:folders-changed"));
      window.dispatchEvent(new Event("mindos:notes-changed"));

      if (
        window.location.pathname === "/library" &&
        new URLSearchParams(window.location.search).get("folder") ===
          folder.name
      ) {
        window.location.assign("/library");
      } else {
        window.location.reload();
      }
    } catch (caughtError) {
      setFolderError(
        caughtError instanceof Error
          ? caughtError.message
          : "Não foi possível excluir a pasta.",
      );
    } finally {
      setDeletingFolderId(null);
    }
  }

  function handleNewNote() {
    closeMobileMenu();

    if (window.location.pathname === "/") {
      window.dispatchEvent(new Event("mindos:open-note-form"));
      return;
    }

    sessionStorage.setItem("mindos:open-note-form", "true");
    router.push("/");
  }

  async function handleSignOut() {
    setIsSigningOut(true);

    const supabase = createSupabaseBrowserClient();
    await supabase.auth.signOut();

    router.replace("/login");
    router.refresh();
  }

  return (
    <>
      <button
        type="button"
        aria-label={isMobileMenuOpen ? "Fechar menu" : "Abrir menu"}
        aria-expanded={isMobileMenuOpen}
        aria-controls="mindos-sidebar"
        onClick={() => setIsMobileMenuOpen((open) => !open)}
        className={styles.mobileMenuButton}
      >
        {isMobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
      </button>

      {isMobileMenuOpen && (
        <button
          type="button"
          aria-label="Fechar menu"
          onClick={closeMobileMenu}
          className={styles.mobileBackdrop}
        />
      )}

      <aside
        id="mindos-sidebar"
        className={`${styles.sidebar} ${
          isMobileMenuOpen ? styles.sidebarOpen : ""
        }`}
      >
        <div className={styles.brandRow}>
          <a href="/" onClick={closeMobileMenu} className={styles.brand}>
            <span className={styles.brandMark}>M</span>
            <span className={styles.brandName}>MindOS</span>
          </a>

          <button
            type="button"
            aria-label="Fechar menu"
            onClick={closeMobileMenu}
            className={styles.mobileCloseButton}
          >
            <X size={19} />
          </button>
        </div>

        <button
          type="button"
          onClick={handleNewNote}
          className={styles.newNoteButton}
        >
          <Plus size={17} />
          Nova nota
        </button>

        <nav className={styles.navigation}>
          <a
            href="/"
            onClick={closeMobileMenu}
            className={`${styles.navLink} ${styles.navLinkActive}`}
          >
            <LayoutDashboard size={17} />
            Visão geral
          </a>

          <a
            href="/library"
            onClick={closeMobileMenu}
            className={styles.navLink}
          >
            <FileText size={17} />
            Minha biblioteca
          </a>

          <a
            href="/mind-ai"
            onClick={closeMobileMenu}
            className={styles.navLink}
          >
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
              {folders.map((folder) => {
                const isBusy =
                  renamingFolderId === folder.id ||
                  deletingFolderId === folder.id;

                return (
                  <div key={folder.id} className={styles.folderRow}>
                    <a
                      href={`/library?folder=${encodeURIComponent(folder.name)}`}
                      onClick={closeMobileMenu}
                      className={styles.folderLink}
                    >
                      <span className={styles.folderName}>
                        <Folder size={16} className={styles.folderIcon} />
                        {folder.name}
                      </span>
                      <span className={styles.folderCount}>{folder.count}</span>
                    </a>

                    <button
                      type="button"
                      aria-label={`Renomear pasta ${folder.name}`}
                      title={`Renomear pasta ${folder.name}`}
                      onClick={() => void handleRenameFolder(folder)}
                      disabled={isBusy}
                      className={styles.renameFolderButton}
                    >
                      {renamingFolderId === folder.id ? (
                        <LoaderCircle size={14} className={styles.spinner} />
                      ) : (
                        <Pencil size={14} />
                      )}
                    </button>

                    <button
                      type="button"
                      aria-label={`Excluir pasta ${folder.name}`}
                      title={`Excluir pasta ${folder.name}`}
                      onClick={() => void handleDeleteFolder(folder)}
                      disabled={isBusy}
                      className={styles.deleteFolderButton}
                    >
                      {deletingFolderId === folder.id ? (
                        <LoaderCircle size={14} className={styles.spinner} />
                      ) : (
                        <Trash2 size={14} />
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {folderError && (
            <p role="alert" className={styles.folderError}>
              {folderError}
            </p>
          )}
        </section>

        <div className={styles.accountSection}>
          <a
            href="/settings"
            onClick={closeMobileMenu}
            className={styles.settingsLink}
          >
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
    </>
  );
}
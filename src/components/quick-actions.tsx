"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowDownToLine, LoaderCircle, Plus, X } from "lucide-react";
import { uploadPdf } from "@/lib/documents";
import { getFolders, type FolderRecord } from "@/lib/folders";
import styles from "./quick-actions.module.css";

export type NewNoteData = {
  title: string;
  folder: string;
};

type QuickActionsProps = {
  onCreateNote: (note: NewNoteData) => Promise<void>;
};

export function QuickActions({ onCreateNote }: QuickActionsProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isNoteFormOpen, setIsNoteFormOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [folder, setFolder] = useState("Sem pasta");
  const [folders, setFolders] = useState<FolderRecord[]>([]);
  const [isLoadingFolders, setIsLoadingFolders] = useState(true);
  const [folderLoadError, setFolderLoadError] = useState("");
  const [formError, setFormError] = useState("");
  const [uploadMessage, setUploadMessage] = useState("");
  const [uploadProgress, setUploadProgress] = useState("");
  const [uploadError, setUploadError] = useState("");
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    let isMounted = true;

    async function loadFolders() {
      try {
        const savedFolders = await getFolders();
        if (isMounted) setFolders(savedFolders);
      } catch (caughtError) {
        if (isMounted) {
          setFolderLoadError(
            caughtError instanceof Error
              ? caughtError.message
              : "Não foi possível carregar as pastas.",
          );
        }
      } finally {
        if (isMounted) setIsLoadingFolders(false);
      }
    }

    function handleFoldersChanged() {
      setIsLoadingFolders(true);
      setFolderLoadError("");
      void loadFolders();
    }

    function handleOpenNoteForm() {
      setFormError("");
      setIsNoteFormOpen(true);
    }

    void loadFolders();

    window.addEventListener("mindos:folders-changed", handleFoldersChanged);
    window.addEventListener("mindos:open-note-form", handleOpenNoteForm);

    if (sessionStorage.getItem("mindos:open-note-form") === "true") {
      sessionStorage.removeItem("mindos:open-note-form");
      handleOpenNoteForm();
    }

    return () => {
      isMounted = false;
      window.removeEventListener(
        "mindos:folders-changed",
        handleFoldersChanged,
      );
      window.removeEventListener(
        "mindos:open-note-form",
        handleOpenNoteForm,
      );
    };
  }, []);

  async function handleNoteSubmit(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();
    setFormError("");

    const cleanTitle = title.trim();
    if (!cleanTitle) return;

    try {
      await onCreateNote({ title: cleanTitle, folder });
      setTitle("");
      setFolder("Sem pasta");
      setIsNoteFormOpen(false);
    } catch (caughtError) {
      setFormError(
        caughtError instanceof Error
          ? caughtError.message
          : "Não foi possível salvar a nota.",
      );
    }
  }

  async function handleFileChange(
    event: React.ChangeEvent<HTMLInputElement>,
  ) {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) return;

    setUploadMessage("");
    setUploadError("");
    setUploadProgress("Preparando envio...");
    setIsUploading(true);

    try {
      await uploadPdf(file, setUploadProgress);
      setUploadMessage(`PDF enviado e processado: ${file.name}`);
    } catch (caughtError) {
      setUploadError(
        caughtError instanceof Error
          ? caughtError.message
          : "Não foi possível enviar o PDF.",
      );
    } finally {
      setIsUploading(false);
      setUploadProgress("");
    }
  }

  function closeNoteForm() {
    setFormError("");
    setIsNoteFormOpen(false);
  }

  return (
    <>
      <div className={styles.actions}>
        <button
          type="button"
          onClick={() => setIsNoteFormOpen(true)}
          className={`${styles.actionButton} ${styles.createNoteButton}`}
        >
          <span className={`${styles.actionIcon} ${styles.noteIcon}`}>
            <Plus size={20} />
          </span>
          <span className={styles.actionTitle}>Criar uma nota</span>
          <span className={styles.actionDescription}>
            Registre uma ideia ou aprendizado.
          </span>
        </button>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={isUploading}
          className={`${styles.actionButton} ${styles.uploadButton}`}
        >
          <span className={`${styles.actionIcon} ${styles.uploadIcon}`}>
            {isUploading ? (
              <LoaderCircle size={20} className={styles.spinningIcon} />
            ) : (
              <ArrowDownToLine size={20} />
            )}
          </span>
          <span className={styles.actionTitle}>
            {isUploading ? uploadProgress || "Importando PDF..." : "Importar documento"}
          </span>
          <span className={styles.actionDescription}>
            {isUploading
              ? "O processamento pode levar alguns minutos."
              : "PDF de até 20 MB."}
          </span>
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept="application/pdf,.pdf"
          onChange={handleFileChange}
          className={styles.hiddenInput}
        />
      </div>

      {isUploading && (
        <p role="status" className={styles.progressMessage}>
          {uploadProgress}
        </p>
      )}

      {uploadMessage && (
        <p role="status" className={styles.statusMessage}>
          {uploadMessage}
        </p>
      )}

      {uploadError && (
        <p role="alert" className={styles.errorMessage}>
          {uploadError}
        </p>
      )}

      {isNoteFormOpen && (
        <div
          className={styles.modalBackdrop}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeNoteForm();
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="new-note-title"
            className={styles.modal}
          >
            <div className={styles.modalHeader}>
              <div>
                <h2 id="new-note-title" className={styles.modalTitle}>
                  Criar uma nota
                </h2>
                <p className={styles.modalDescription}>
                  Comece registrando uma ideia.
                </p>
              </div>

              <button
                type="button"
                aria-label="Fechar formulário"
                onClick={closeNoteForm}
                className={styles.closeButton}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleNoteSubmit} className={styles.form}>
              <label className={styles.field}>
                <span className={styles.labelText}>Título</span>
                <input
                  autoFocus
                  required
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="Ex.: Ideias para meu projeto"
                  className={styles.textInput}
                />
              </label>

              <label className={styles.field}>
                <span className={styles.labelText}>Pasta</span>
                <select
                  value={folder}
                  onChange={(event) => setFolder(event.target.value)}
                  disabled={isLoadingFolders}
                  className={styles.select}
                >
                  <option value="Sem pasta">Sem pasta</option>
                  {folders.map((item) => (
                    <option key={item.id} value={item.name}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </label>

              {folderLoadError && (
                <p role="alert" className={styles.errorMessage}>
                  {folderLoadError}
                </p>
              )}

              {formError && (
                <p role="alert" className={styles.errorMessage}>
                  {formError}
                </p>
              )}

              <div className={styles.formActions}>
                <button
                  type="button"
                  onClick={closeNoteForm}
                  className={styles.cancelButton}
                >
                  Cancelar
                </button>
                <button type="submit" className={styles.submitButton}>
                  Criar nota
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </>
  );
}
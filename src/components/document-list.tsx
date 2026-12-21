"use client";

import { useEffect, useState } from "react";
import { ExternalLink, FileText, LoaderCircle, Trash2 } from "lucide-react";
import {
  deleteDocument,
  getDocumentUrl,
  getDocuments,
  type DocumentRecord,
} from "@/lib/documents";
import styles from "./document-list.module.css";

export function DocumentList() {
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [openingId, setOpeningId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;

    async function loadDocuments() {
      try {
        const savedDocuments = await getDocuments();
        if (isMounted) setDocuments(savedDocuments);
      } catch (caughtError) {
        if (isMounted) {
          setError(
            caughtError instanceof Error
              ? caughtError.message
              : "Não foi possível carregar os documentos.",
          );
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    void loadDocuments();

    return () => {
      isMounted = false;
    };
  }, []);

  async function openDocument(document: DocumentRecord) {
    setOpeningId(document.id);
    setError("");

    try {
      const url = await getDocumentUrl(document.storage_path);
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Não foi possível abrir o PDF.",
      );
    } finally {
      setOpeningId(null);
    }
  }

  async function handleDelete(document: DocumentRecord) {
    const confirmed = window.confirm(
      `Excluir "${document.file_name}"? Essa ação não pode ser desfeita.`,
    );

    if (!confirmed) return;

    setDeletingId(document.id);
    setError("");

    try {
      await deleteDocument(document.id);
      setDocuments((current) =>
        current.filter((item) => item.id !== document.id),
      );
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Não foi possível excluir o PDF.",
      );
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section className={styles.section}>
      <div className={styles.heading}>
        <h2 className={styles.title}>Documentos importados</h2>
        <p className={styles.description}>PDFs guardados na sua biblioteca.</p>
      </div>

      {isLoading && (
        <p className={styles.loadingMessage}>Carregando documentos...</p>
      )}

      {!isLoading && error && (
        <p role="alert" className={styles.errorMessage}>
          {error}
        </p>
      )}

      {!isLoading && documents.length === 0 && (
        <div className={styles.emptyState}>
          <FileText className={styles.emptyIcon} size={22} />
          <p className={styles.emptyMessage}>
            Você ainda não importou nenhum PDF.
          </p>
        </div>
      )}

      {!isLoading && documents.length > 0 && (
        <div className={styles.list}>
          {documents.map((document, index) => (
            <div
              key={document.id}
              className={`${styles.documentRow} ${
                index > 0 ? styles.documentRowSeparated : ""
              }`}
            >
              <div className={styles.documentInfo}>
                <span className={styles.documentIconBox}>
                  <FileText size={17} />
                </span>

                <div className={styles.documentText}>
                  <p className={styles.fileName}>{document.file_name}</p>
                  <p className={styles.uploadDate}>
                    Enviado{" "}
                    {new Date(document.created_at).toLocaleDateString("pt-BR")}
                  </p>
                </div>
              </div>

              <div className={styles.actions}>
                <button
                  type="button"
                  onClick={() => void openDocument(document)}
                  disabled={
                    openingId === document.id || deletingId === document.id
                  }
                  aria-label={`Abrir ${document.file_name}`}
                  className={styles.openButton}
                >
                  {openingId === document.id ? (
                    <LoaderCircle size={15} className={styles.spinner} />
                  ) : (
                    <ExternalLink size={15} />
                  )}
                  <span className={styles.openLabel}>Abrir PDF</span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleDelete(document)}
                  disabled={
                    deletingId === document.id || openingId === document.id
                  }
                  aria-label={`Excluir ${document.file_name}`}
                  className={styles.deleteButton}
                >
                  {deletingId === document.id ? (
                    <LoaderCircle size={15} className={styles.spinner} />
                  ) : (
                    <Trash2 size={15} />
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
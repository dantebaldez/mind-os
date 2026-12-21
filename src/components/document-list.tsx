"use client";

import { useEffect, useState } from "react";
import { ExternalLink, FileText, LoaderCircle, Trash2 } from "lucide-react";
import {
  deleteDocument,
  getDocumentUrl,
  getDocuments,
  type DocumentRecord,
} from "@/lib/documents";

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
    <section className="mt-10">
      <div className="mb-4">
        <h2 className="text-lg font-semibold">Documentos importados</h2>
        <p className="mt-1 text-sm text-[#A9A2B8]">
          PDFs guardados na sua biblioteca.
        </p>
      </div>

      {isLoading && (
        <p className="text-sm text-[#A9A2B8]">Carregando documentos...</p>
      )}

      {!isLoading && error && (
        <p role="alert" className="mb-4 text-sm text-red-300">
          {error}
        </p>
      )}

      {!isLoading && documents.length === 0 && (
        <div className="rounded-2xl border border-dashed border-[#30283D] bg-[#17141F] px-5 py-8 text-center">
          <FileText className="mx-auto mb-3 text-[#A78BFA]" size={22} />
          <p className="text-sm text-[#A9A2B8]">
            Você ainda não importou nenhum PDF.
          </p>
        </div>
      )}

      {!isLoading && documents.length > 0 && (
        <div className="overflow-hidden rounded-2xl border border-[#30283D] bg-[#17141F]">
          {documents.map((document, index) => (
            <div
              key={document.id}
              className={`flex items-center justify-between gap-4 px-4 py-4 sm:px-5 ${
                index > 0 ? "border-t border-[#30283D]" : ""
              }`}
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-violet-500/15 text-[#A78BFA]">
                  <FileText size={17} />
                </span>

                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">
                    {document.file_name}
                  </p>
                  <p className="mt-1 text-xs text-[#81798F]">
                    Enviado{" "}
                    {new Date(document.created_at).toLocaleDateString("pt-BR")}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => void openDocument(document)}
                  disabled={
                    openingId === document.id || deletingId === document.id
                  }
                  aria-label={`Abrir ${document.file_name}`}
                  className="flex items-center gap-2 rounded-lg border border-[#30283D] px-3 py-2 text-xs text-[#D7D2E0] transition hover:bg-[#211C2B] disabled:opacity-60"
                >
                  {openingId === document.id ? (
                    <LoaderCircle size={15} className="animate-spin" />
                  ) : (
                    <ExternalLink size={15} />
                  )}
                  <span className="hidden sm:inline">Abrir PDF</span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleDelete(document)}
                  disabled={
                    deletingId === document.id || openingId === document.id
                  }
                  aria-label={`Excluir ${document.file_name}`}
                  className="rounded-lg border border-red-500/30 p-2 text-red-300 transition hover:bg-red-500/10 disabled:opacity-60"
                >
                  {deletingId === document.id ? (
                    <LoaderCircle size={15} className="animate-spin" />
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
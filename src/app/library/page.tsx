"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { ExternalLink, FileText, Folder, Search } from "lucide-react";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AuthGuard } from "@/components/auth-guard";
import { DocumentList } from "@/components/document-list";
import { getNotes, type Note } from "@/lib/notes";
import { getDocumentUrl, getDocuments } from "@/lib/documents";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import styles from "./library.module.css";

type SearchResult = {
  id: string;
  document_id: string;
  content: string;
  file_name: string;
  similarity: number;
};

export default function LibraryPage() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [search, setSearch] = useState("");
  const [selectedFolder, setSelectedFolder] = useState("Todas as pastas");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const [semanticQuery, setSemanticQuery] = useState("");
  const [semanticResults, setSemanticResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [semanticError, setSemanticError] = useState("");
  const [openingSourceId, setOpeningSourceId] = useState<string | null>(null);
	
	useEffect(() => {
  const folderFromUrl = new URLSearchParams(window.location.search).get(
    "folder",
  );

  if (folderFromUrl) {
    setSelectedFolder(folderFromUrl);
  }
}, []);

  useEffect(() => {
    let isMounted = true;

    async function loadNotes() {
      try {
        const savedNotes = await getNotes();
        if (isMounted) setNotes(savedNotes);
      } catch (caughtError) {
        if (isMounted) {
          setError(
            caughtError instanceof Error
              ? caughtError.message
              : "Não foi possível carregar suas notas.",
          );
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    void loadNotes();

    return () => {
      isMounted = false;
    };
  }, []);

  const folders = useMemo(
    () => ["Todas as pastas", ...new Set(notes.map((note) => note.folder))],
    [notes],
  );

  const filteredNotes = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase("pt-BR");

    return notes.filter((note) => {
      const titleMatches = note.title
        .toLocaleLowerCase("pt-BR")
        .includes(normalizedSearch);

      const contentMatches = (note.content ?? "")
        .toLocaleLowerCase("pt-BR")
        .includes(normalizedSearch);

      const matchesSearch = titleMatches || contentMatches;
      const matchesFolder =
        selectedFolder === "Todas as pastas" || note.folder === selectedFolder;

      return matchesSearch && matchesFolder;
    });
  }, [notes, search, selectedFolder]);

  async function handleSemanticSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const query = semanticQuery.trim();

    if (!query) {
      setSemanticError("Digite algo para buscar nos PDFs.");
      setSemanticResults([]);
      return;
    }

    setIsSearching(true);
    setSemanticError("");
    setSemanticResults([]);

    try {
      const supabase = createSupabaseBrowserClient();
      const { data, error: sessionError } = await supabase.auth.getSession();

      if (sessionError) throw sessionError;

      const accessToken = data.session?.access_token;

      if (!accessToken) {
        throw new Error("Entre na sua conta para buscar nos PDFs.");
      }

      const response = await fetch("/api/search", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ query }),
      });

      const payload = (await response.json()) as {
        results?: SearchResult[];
        error?: string;
      };

      if (!response.ok) {
        throw new Error(payload.error ?? "Não foi possível fazer a busca.");
      }

      setSemanticResults(payload.results ?? []);
    } catch (caughtError) {
      setSemanticError(
        caughtError instanceof Error
          ? caughtError.message
          : "Não foi possível buscar nos PDFs.",
      );
    } finally {
      setIsSearching(false);
    }
  }

  async function openSearchResultSource(result: SearchResult) {
    setOpeningSourceId(result.id);
    setSemanticError("");

    try {
      const documents = await getDocuments();
      const document = documents.find((item) => item.id === result.document_id);

      if (!document) {
        throw new Error("Não foi possível encontrar o PDF desta fonte.");
      }

      const url = await getDocumentUrl(document.storage_path);
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (caughtError) {
      setSemanticError(
        caughtError instanceof Error
          ? caughtError.message
          : "Não foi possível abrir o PDF.",
      );
    } finally {
      setOpeningSourceId(null);
    }
  }

  return (
    <AuthGuard>
      <main className={styles.page}>
        <AppSidebar />

        <section className={styles.content}>
          <header className={styles.header}>
            <h1 className={styles.pageTitle}>Minha biblioteca</h1>
          </header>

          <div className={styles.inner}>
            <p className={styles.intro}>
              Suas notas e aprendizados em um só lugar.
            </p>

            <div className={styles.noteFilters}>
              <label className={styles.searchLabel}>
                <Search size={17} className={styles.searchIcon} />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Buscar nas notas..."
                  className={styles.searchInput}
                />
              </label>

              <select
                value={selectedFolder}
                onChange={(event) => setSelectedFolder(event.target.value)}
                className={styles.folderSelect}
              >
                {folders.map((folder) => (
                  <option key={folder} value={folder}>
                    {folder}
                  </option>
                ))}
              </select>
            </div>

            <section className={styles.pdfSearch}>
              <h2 className={styles.pdfSearchTitle}>Buscar nos PDFs</h2>

              <p className={styles.pdfSearchDescription}>
                Pesquise palavras nos textos extraídos dos seus documentos.
              </p>

              <form
                onSubmit={handleSemanticSearch}
                className={styles.pdfSearchForm}
              >
                <label className={styles.searchLabel}>
                  <Search size={17} className={styles.searchIcon} />
                  <input
                    value={semanticQuery}
                    onChange={(event) => setSemanticQuery(event.target.value)}
                    placeholder="Ex.: ingredientes do bolo de mandioca"
                    className={`${styles.searchInput} ${styles.pdfSearchInput}`}
                  />
                </label>

                <button
                  type="submit"
                  disabled={isSearching}
                  className={styles.searchButton}
                >
                  {isSearching ? "Buscando..." : "Buscar nos PDFs"}
                </button>
              </form>

              {semanticError && (
                <p role="alert" className={styles.alert}>
                  {semanticError}
                </p>
              )}

              {!isSearching &&
                !semanticError &&
                semanticQuery.trim() &&
                semanticResults.length === 0 && (
                  <p className={styles.emptySearchMessage}>
                    Nenhum trecho encontrado. Tente outros termos ou confira se
                    o PDF foi processado.
                  </p>
                )}

              {semanticResults.length > 0 && (
                <div className={styles.results}>
                  {semanticResults.map((result) => (
                    <article key={result.id} className={styles.resultCard}>
                      <div className={styles.resultHeader}>
                        <button
                          type="button"
                          onClick={() => void openSearchResultSource(result)}
                          disabled={openingSourceId === result.id}
                          aria-label={`Abrir fonte ${result.file_name}`}
                          className={styles.sourceButton}
                        >
                          <span className={styles.sourceName}>
                            {result.file_name}
                          </span>
                          <ExternalLink
                            size={14}
                            className={styles.externalIcon}
                          />
                        </button>

                        <span className={styles.score}>
                          Pontuação: {result.similarity.toFixed(2)}
                        </span>
                      </div>

                      <p className={styles.resultText}>{result.content}</p>
                    </article>
                  ))}
                </div>
              )}
            </section>

            {isLoading && (
              <p className={styles.loadingMessage}>Carregando notas...</p>
            )}

            {!isLoading && error && (
              <p role="alert" className={styles.alert}>
                {error}
              </p>
            )}

            {!isLoading && !error && filteredNotes.length === 0 && (
              <div className={styles.emptyState}>
                <FileText
                  className={styles.emptyIcon}
                  size={24}
                />

                <h2 className={styles.emptyTitle}>
                  {notes.length === 0
                    ? "Sua biblioteca está vazia"
                    : "Nenhuma nota encontrada"}
                </h2>

                <p className={styles.emptyDescription}>
                  {notes.length === 0
                    ? "Crie uma nota no dashboard para começar."
                    : "Tente mudar a busca ou selecionar outra pasta."}
                </p>
              </div>
            )}

            {!isLoading && !error && filteredNotes.length > 0 && (
              <div className={styles.notesGrid}>
                {filteredNotes.map((note) => (
                  <Link
                    key={note.id}
                    href={`/notes/${note.id}`}
                    className={styles.noteCard}
                  >
                    <div className={styles.noteIconBox}>
                      <FileText size={19} />
                    </div>

                    <h2 className={styles.noteTitle}>{note.title}</h2>

                    <p className={styles.noteFolder}>
                      <Folder size={15} className={styles.noteFolderIcon} />
                      {note.folder}
                    </p>

                    <p className={styles.noteUpdated}>
                      Atualizada{" "}
                      {new Date(note.updated_at).toLocaleString("pt-BR", {
                        dateStyle: "short",
                        timeStyle: "short",
                      })}
                    </p>
                  </Link>
                ))}
              </div>
            )}

            <div className={styles.documentList}>
              <DocumentList />
            </div>
          </div>
        </section>
      </main>
    </AuthGuard>
  );
}
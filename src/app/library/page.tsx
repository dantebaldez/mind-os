"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { FileText, Folder, Search } from "lucide-react";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { getNotes, type Note } from "@/lib/notes";

export default function LibraryPage() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [search, setSearch] = useState("");
  const [selectedFolder, setSelectedFolder] = useState("Todas as pastas");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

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
      const matchesSearch = note.title
        .toLocaleLowerCase("pt-BR")
        .includes(normalizedSearch);

      const matchesFolder =
        selectedFolder === "Todas as pastas" || note.folder === selectedFolder;

      return matchesSearch && matchesFolder;
    });
  }, [notes, search, selectedFolder]);

  return (
    <main className="flex min-h-screen bg-[#0D0B12] text-[#F5F3FA]">
      <AppSidebar />

      <section className="min-w-0 flex-1">
        <header className="flex h-16 items-center border-b border-[#30283D] px-5 sm:px-8">
          <h1 className="text-lg font-semibold">Minha biblioteca</h1>
        </header>

        <div className="mx-auto max-w-6xl px-5 py-9 sm:px-8 sm:py-12">
          <p className="mb-8 text-sm text-[#A9A2B8]">
            Suas notas e aprendizados em um só lugar.
          </p>

          <div className="mb-6 flex flex-col gap-3 sm:flex-row">
            <label className="relative min-w-0 flex-1">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#81798F]"
              />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Buscar notas pelo título..."
                className="w-full rounded-xl border border-[#30283D] bg-[#17141F] py-3 pl-10 pr-4 text-sm outline-none placeholder:text-[#81798F] focus:border-violet-500"
              />
            </label>

            <select
              value={selectedFolder}
              onChange={(event) => setSelectedFolder(event.target.value)}
              className="rounded-xl border border-[#30283D] bg-[#17141F] px-4 py-3 text-sm outline-none focus:border-violet-500"
            >
              {folders.map((folder) => (
                <option key={folder} value={folder}>
                  {folder}
                </option>
              ))}
            </select>
          </div>

          {isLoading && (
            <p className="text-sm text-[#A9A2B8]">Carregando notas...</p>
          )}

          {!isLoading && error && (
            <p role="alert" className="text-sm text-red-300">
              {error}
            </p>
          )}

          {!isLoading && !error && filteredNotes.length === 0 && (
            <div className="rounded-2xl border border-dashed border-[#30283D] bg-[#17141F] px-5 py-12 text-center">
              <FileText className="mx-auto mb-3 text-[#A78BFA]" size={24} />
              <h2 className="font-medium">
                {notes.length === 0
                  ? "Sua biblioteca está vazia"
                  : "Nenhuma nota encontrada"}
              </h2>
              <p className="mt-2 text-sm text-[#A9A2B8]">
                {notes.length === 0
                  ? "Crie uma nota no dashboard para começar."
                  : "Tente mudar a busca ou selecionar outra pasta."}
              </p>
            </div>
          )}

          {!isLoading && !error && filteredNotes.length > 0 && (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {filteredNotes.map((note) => (
                <Link
                  key={note.id}
                  href={`/notes/${note.id}`}
                  className="rounded-2xl border border-[#30283D] bg-[#17141F] p-5 transition hover:border-violet-500/50"
                >
                  <div className="mb-5 flex size-10 items-center justify-center rounded-xl bg-violet-500/15 text-[#A78BFA]">
                    <FileText size={19} />
                  </div>

                  <h2 className="truncate font-medium">{note.title}</h2>

                  <p className="mt-2 flex items-center gap-2 text-sm text-[#A9A2B8]">
                    <Folder size={15} className="text-[#A78BFA]" />
                    {note.folder}
                  </p>

                  <p className="mt-4 text-xs text-[#81798F]">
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
        </div>
      </section>
    </main>
  );
}
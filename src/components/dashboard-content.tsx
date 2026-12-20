"use client";

import { useEffect, useState } from "react";
import { Search, Sparkles } from "lucide-react";
import { QuickActions, type NewNoteData } from "@/components/quick-actions";
import { RecentNotes } from "@/components/recent-notes";
import { createNote, getNotes } from "@/lib/notes";

type DashboardNote = {
  id: string;
  title: string;
  folder: string;
  updated: string;
  tag: string;
};

function formatUpdatedAt(value: string) {
  return new Date(value).toLocaleString("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  });
}

export function DashboardContent() {
  const [notes, setNotes] = useState<DashboardNote[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let isMounted = true;

    async function loadNotes() {
      try {
        const savedNotes = await getNotes();

        if (isMounted) {
          setNotes(
            savedNotes.map((note) => ({
              id: note.id,
              title: note.title,
              folder: note.folder,
              updated: formatUpdatedAt(note.updated_at),
              tag: note.folder === "Sem pasta" ? "Nota" : note.folder,
            })),
          );
        }
      } catch (error) {
        if (isMounted) {
          setLoadError(
            error instanceof Error
              ? error.message
              : "Não foi possível carregar as notas.",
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

  async function handleCreateNote(note: NewNoteData) {
    const savedNote = await createNote(note);

    setNotes((currentNotes) => [
      {
        id: savedNote.id,
        title: savedNote.title,
        folder: savedNote.folder,
        updated: "Criada agora",
        tag: savedNote.folder === "Sem pasta" ? "Nota" : savedNote.folder,
      },
      ...currentNotes,
    ]);
  }

  return (
    <section className="min-w-0 flex-1">
      <header className="flex h-16 items-center justify-between border-b border-[#30283D] px-5 sm:px-8">
        <div>
          <span className="text-lg font-semibold md:hidden">MindOS</span>
          <span className="hidden text-sm text-[#81798F] md:inline">
            Visão geral
          </span>
        </div>

        <button className="rounded-lg border border-[#30283D] px-3 py-2 text-sm text-[#A9A2B8] transition hover:border-[#7C3AED] hover:text-white">
          <Search className="mr-2 inline-block" size={16} />
          <span className="hidden sm:inline">Buscar na biblioteca</span>
          <span className="sm:hidden">Buscar</span>
        </button>
      </header>

      <div className="mx-auto max-w-6xl px-5 py-9 sm:px-8 sm:py-12">
        <div className="mb-9">
          <p className="mb-2 text-sm text-[#A9A2B8]">
            Seu espaço de conhecimento
          </p>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Bom dia
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-[#A9A2B8] sm:text-base">
            Suas ideias, notas e aprendizados conectados em um só lugar.
          </p>
        </div>

        <QuickActions onCreateNote={handleCreateNote} />

        {isLoading ? (
          <p className="mb-6 text-sm text-[#A9A2B8]">Carregando notas...</p>
        ) : loadError ? (
          <p role="alert" className="mb-6 text-sm text-red-300">
            {loadError}
          </p>
        ) : notes.length === 0 ? (
          <p className="mb-6 text-sm text-[#A9A2B8]">
            Ainda não há notas salvas. Crie sua primeira nota acima.
          </p>
        ) : (
          <RecentNotes notes={notes} />
        )}

        <section className="mt-8 rounded-2xl border border-[#30283D] bg-[#17141F] p-5 sm:p-6">
          <div className="mb-3 flex items-center gap-2">
            <Sparkles size={16} className="text-[#D4A94F]" />
            <h2 className="text-sm font-semibold">Uma ideia para explorar</h2>
          </div>
          <p className="text-sm leading-6 text-[#A9A2B8]">
            Quando sua biblioteca crescer, o Mind AI poderá encontrar relações
            entre suas notas e ajudar você a recuperar o que já aprendeu.
          </p>
        </section>
      </div>
    </section>
  );
}
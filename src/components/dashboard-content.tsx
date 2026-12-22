"use client";

import { useEffect, useState } from "react";
import { Search, Sparkles } from "lucide-react";
import { QuickActions, type NewNoteData } from "@/components/quick-actions";
import { RecentNotes } from "@/components/recent-notes";
import { createNote, getNotes } from "@/lib/notes";
import styles from "./dashboard-content.module.css";
import Link from "next/link";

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
		window.dispatchEvent(new Event("mindos:notes-changed"));
		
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
    <section className={styles.content}>
      <header className={styles.header}>
        <div>
          <span className={styles.mobileBrand}>MindOS</span>
          <span className={styles.desktopLabel}>Visão geral</span>
        </div>

        <Link href="/library" className={styles.searchButton}>
					<Search className={styles.searchIcon} size={16} />
					<span className={styles.searchFullLabel}>Buscar na biblioteca</span>
					<span className={styles.searchShortLabel}>Buscar</span>
				</Link>
      </header>

      <div className={styles.inner}>
        <div className={styles.intro}>
          <p className={styles.eyebrow}>Seu espaço de conhecimento</p>
          <h1 className={styles.title}>Bom dia</h1>
          <p className={styles.subtitle}>
            Suas ideias, notas e aprendizados conectados em um só lugar.
          </p>
        </div>

        <QuickActions onCreateNote={handleCreateNote} />

        {isLoading ? (
          <p className={styles.statusMessage}>Carregando notas...</p>
        ) : loadError ? (
          <p role="alert" className={styles.errorMessage}>
            {loadError}
          </p>
        ) : notes.length === 0 ? (
          <p className={styles.statusMessage}>
            Ainda não há notas salvas. Crie sua primeira nota acima.
          </p>
        ) : (
          <RecentNotes notes={notes} />
        )}

        <section className={styles.ideaCard}>
          <div className={styles.ideaHeading}>
            <Sparkles size={16} className={styles.ideaIcon} />
            <h2 className={styles.ideaTitle}>Uma ideia para explorar</h2>
          </div>
          <p className={styles.ideaText}>
            Quando sua biblioteca crescer, o Mind AI poderá encontrar relações
            entre suas notas e ajudar você a recuperar o que já aprendeu.
          </p>
        </section>
      </div>
    </section>
  );
}
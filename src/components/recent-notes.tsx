import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { NewNoteData } from "@/components/quick-actions";
import styles from "./recent-notes.module.css";

type Note = NewNoteData & {
  id: string;
  updated: string;
  tag: string;
};

type RecentNotesProps = {
  notes: Note[];
};

export function RecentNotes({ notes }: RecentNotesProps) {
  return (
    <section className={styles.section}>
      <div className={styles.heading}>
        <h2 className={styles.title}>Notas recentes</h2>

        <Link href="/library" className={styles.libraryLink}>
          Ver biblioteca
          <ChevronRight size={15} />
        </Link>
      </div>

      <div className={styles.list}>
        {notes.map((note) => (
          <Link
            key={note.id}
            href={`/notes/${note.id}`}
            className={`${styles.noteLink} ${
              note !== notes[0] ? styles.noteLinkSeparated : ""
            }`}
          >
            <div className={styles.noteInfo}>
              <p className={styles.noteTitle}>{note.title}</p>
              <p className={styles.noteDetails}>
                {note.folder} · {note.updated}
              </p>
            </div>

            <span className={styles.tag}>{note.tag}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
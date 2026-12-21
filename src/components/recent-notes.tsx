import { ChevronRight } from "lucide-react";
import type { NewNoteData } from "@/components/quick-actions";
import styles from "./recent-notes.module.css";

type Note = NewNoteData & {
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

        <a href="#" className={styles.libraryLink}>
          Ver biblioteca
          <ChevronRight size={15} />
        </a>
      </div>

      <div className={styles.list}>
        {notes.map((note, index) => (
          <a
            key={`${note.title}-${index}`}
            href="#"
            className={`${styles.noteLink} ${
              index > 0 ? styles.noteLinkSeparated : ""
            }`}
          >
            <div className={styles.noteInfo}>
              <p className={styles.noteTitle}>{note.title}</p>
              <p className={styles.noteDetails}>
                {note.folder} · {note.updated}
              </p>
            </div>

            <span className={styles.tag}>{note.tag}</span>
          </a>
        ))}
      </div>
    </section>
  );
}
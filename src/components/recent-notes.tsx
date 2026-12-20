import { ChevronRight } from "lucide-react";
import type { NewNoteData } from "@/components/quick-actions";

type Note = NewNoteData & {
  updated: string;
  tag: string;
};

type RecentNotesProps = {
  notes: Note[];
};

export function RecentNotes({ notes }: RecentNotesProps) {
  return (
    <section>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold">Notas recentes</h2>
        <a
          href="#"
          className="flex items-center gap-1 text-sm text-[#A78BFA] transition hover:text-[#C4B5FD]"
        >
          Ver biblioteca
          <ChevronRight size={15} />
        </a>
      </div>

      <div className="overflow-hidden rounded-2xl border border-[#30283D] bg-[#17141F]">
        {notes.map((note, index) => (
          <a
            key={`${note.title}-${index}`}
            href="#"
            className={`flex flex-col gap-3 px-4 py-4 transition hover:bg-[#211C2B] sm:flex-row sm:items-center sm:justify-between sm:px-5 ${
              index > 0 ? "border-t border-[#30283D]" : ""
            }`}
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{note.title}</p>
              <p className="mt-1 text-xs text-[#81798F]">
                {note.folder} · {note.updated}
              </p>
            </div>
            <span className="w-fit rounded-full border border-[#30283D] px-2.5 py-1 text-xs text-[#A9A2B8]">
              {note.tag}
            </span>
          </a>
        ))}
      </div>
    </section>
  );
}
"use client";

import { useState } from "react";
import { ArrowDownToLine, Plus, X } from "lucide-react";

export type NewNoteData = {
  title: string;
  folder: string;
};

type QuickActionsProps = {
  onCreateNote: (note: NewNoteData) => Promise<void>;
};

export function QuickActions({ onCreateNote }: QuickActionsProps) {
  const [isNoteFormOpen, setIsNoteFormOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [folder, setFolder] = useState("Sem pasta");
  const [formError, setFormError] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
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
      if (
				typeof caughtError === "object" &&
				caughtError !== null &&
				"message" in caughtError &&
				typeof caughtError.message === "string"
      ) {
        setFormError(caughtError.message);
      } else {
        setFormError("Não foi possível salvar a nota.");
      }
    }
  }

  function openNoteForm() {
    setFormError("");
    setIsNoteFormOpen(true);
  }

  function closeNoteForm() {
    setFormError("");
    setIsNoteFormOpen(false);
  }

  return (
    <>
      <div className="mb-10 grid gap-4 sm:grid-cols-2">
        <button
          type="button"
          onClick={openNoteForm}
          className="rounded-2xl border border-[#30283D] bg-[#17141F] p-5 text-left transition hover:border-violet-500/60 hover:bg-[#1B1725]"
        >
          <span className="mb-4 grid size-10 place-items-center rounded-xl bg-violet-500/15 text-[#A78BFA]">
            <Plus size={20} />
          </span>
          <span className="block font-medium">Criar uma nota</span>
          <span className="mt-1 block text-sm text-[#A9A2B8]">
            Registre uma ideia ou aprendizado.
          </span>
        </button>

        <button
          type="button"
          className="rounded-2xl border border-[#30283D] bg-[#17141F] p-5 text-left transition hover:border-[#D4A94F]/60 hover:bg-[#1B1725]"
        >
          <span className="mb-4 grid size-10 place-items-center rounded-xl bg-[#D4A94F]/10 text-[#D4A94F]">
            <ArrowDownToLine size={20} />
          </span>
          <span className="block font-medium">Importar documento</span>
          <span className="mt-1 block text-sm text-[#A9A2B8]">
            Adicione um PDF à sua biblioteca.
          </span>
        </button>
      </div>

      {isNoteFormOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeNoteForm();
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="new-note-title"
            className="w-full max-w-lg rounded-2xl border border-[#30283D] bg-[#17141F] p-6 shadow-2xl"
          >
            <div className="mb-6 flex items-start justify-between">
              <div>
                <h2 id="new-note-title" className="text-lg font-semibold">
                  Criar uma nota
                </h2>
                <p className="mt-1 text-sm text-[#A9A2B8]">
                  Comece registrando uma ideia.
                </p>
              </div>

              <button
                type="button"
                aria-label="Fechar formulário"
                onClick={closeNoteForm}
                className="rounded-lg p-2 text-[#A9A2B8] hover:bg-[#211C2B] hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <label className="block">
                <span className="mb-2 block text-sm text-[#D7D2E0]">
                  Título
                </span>
                <input
                  autoFocus
                  required
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="Ex.: Ideias para meu projeto"
                  className="w-full rounded-xl border border-[#30283D] bg-[#0D0B12] px-3 py-2.5 text-sm text-white outline-none placeholder:text-[#81798F] focus:border-violet-500"
                />
              </label>

              <label className="block">
                <span className="mb-2 block text-sm text-[#D7D2E0]">
                  Pasta
                </span>
                <select
                  value={folder}
                  onChange={(event) => setFolder(event.target.value)}
                  className="w-full rounded-xl border border-[#30283D] bg-[#0D0B12] px-3 py-2.5 text-sm text-white outline-none focus:border-violet-500"
                >
                  <option>Sem pasta</option>
                  <option>Desenvolvimento</option>
                  <option>Estudos</option>
                  <option>Projetos</option>
                </select>
              </label>

              {formError && (
                <p role="alert" className="text-sm text-red-300">
                  {formError}
                </p>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeNoteForm}
                  className="rounded-xl border border-[#30283D] px-4 py-2.5 text-sm text-[#D7D2E0] hover:bg-[#211C2B]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-violet-500"
                >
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
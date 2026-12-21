"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {
  ArrowLeft,
  Bold,
  Check,
  Italic,
  List,
  ListOrdered,
  LoaderCircle,
  Save,
  Trash2,
} from "lucide-react";
import { deleteNote, getNote, updateNote } from "@/lib/notes";
import { AuthGuard } from "@/components/auth-guard";

function NoteEditorContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const noteId = params.id;

  const [title, setTitle] = useState("");
  const [folder, setFolder] = useState("Sem pasta");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const editor = useEditor({
    extensions: [StarterKit],
    content: "",
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class:
          "min-h-[400px] px-5 py-4 text-[#F5F3FA] outline-none [&_h1]:mb-4 [&_h1]:text-3xl [&_h1]:font-semibold [&_h2]:mb-3 [&_h2]:mt-6 [&_h2]:text-2xl [&_h2]:font-semibold [&_p]:mb-4 [&_ul]:mb-4 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:mb-4 [&_ol]:list-decimal [&_ol]:pl-6 [&_blockquote]:my-4 [&_blockquote]:border-l-2 [&_blockquote]:border-violet-500 [&_blockquote]:pl-4 [&_blockquote]:text-[#A9A2B8]",
      },
    },
  });

  useEffect(() => {
    let isMounted = true;

    async function loadNote() {
      try {
        const note = await getNote(noteId);
        if (!isMounted) return;

        setTitle(note.title);
        setFolder(note.folder);
        editor?.commands.setContent(note.content || "<p></p>");
      } catch (caughtError) {
        if (isMounted) {
          setError(
            caughtError instanceof Error
              ? caughtError.message
              : "Não foi possível carregar a nota.",
          );
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    if (editor) void loadNote();

    return () => {
      isMounted = false;
    };
  }, [editor, noteId]);

  async function handleSave() {
    if (!editor) return;

    setIsSaving(true);
    setMessage("");
    setError("");

    try {
      await updateNote(noteId, {
        title: title.trim(),
        folder,
        content: editor.getHTML(),
      });
      setMessage("Nota salva.");
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Não foi possível salvar a nota.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete() {
    const shouldDelete = window.confirm(
      "Tem certeza de que deseja excluir esta nota? Essa ação não pode ser desfeita.",
    );

    if (!shouldDelete) return;

    setIsDeleting(true);
    setError("");

    try {
      await deleteNote(noteId);
      router.push("/library");
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Não foi possível excluir a nota.",
      );
      setIsDeleting(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#0D0B12] text-[#F5F3FA]">
      <header className="flex h-16 items-center justify-between border-b border-[#30283D] px-4 sm:px-8">
        <button
          type="button"
          onClick={() => router.push("/library")}
          className="flex items-center gap-2 text-sm text-[#A9A2B8] hover:text-white"
        >
          <ArrowLeft size={17} />
          Biblioteca
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleDelete}
            disabled={isLoading || isDeleting}
            className="flex items-center gap-2 rounded-xl border border-red-500/30 px-3 py-2.5 text-sm text-red-300 transition hover:bg-red-500/10 disabled:opacity-60"
          >
            {isDeleting ? (
              <LoaderCircle size={16} className="animate-spin" />
            ) : (
              <Trash2 size={16} />
            )}
            <span className="hidden sm:inline">
              {isDeleting ? "Excluindo..." : "Excluir"}
            </span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={isLoading || isSaving || isDeleting || !editor}
            className="flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-medium transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSaving ? (
              <LoaderCircle size={16} className="animate-spin" />
            ) : (
              <Save size={16} />
            )}
            {isSaving ? "Salvando..." : "Salvar"}
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-8 sm:py-12">
        {isLoading ? (
          <p className="text-sm text-[#A9A2B8]">Carregando nota...</p>
        ) : error ? (
          <p role="alert" className="text-sm text-red-300">
            {error}
          </p>
        ) : (
          <>
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              aria-label="Título da nota"
              className="mb-4 w-full bg-transparent text-3xl font-semibold tracking-tight outline-none placeholder:text-[#81798F] sm:text-4xl"
              placeholder="Título da nota"
            />

            <select
              value={folder}
              onChange={(event) => setFolder(event.target.value)}
              aria-label="Pasta da nota"
              className="mb-6 rounded-lg border border-[#30283D] bg-[#17141F] px-3 py-2 text-sm text-[#A9A2B8] outline-none focus:border-violet-500"
            >
              <option>Sem pasta</option>
              <option>Desenvolvimento</option>
              <option>Estudos</option>
              <option>Projetos</option>
            </select>

            <div className="overflow-hidden rounded-2xl border border-[#30283D] bg-[#17141F]">
              <div className="flex flex-wrap gap-1 border-b border-[#30283D] p-2">
                <button
                  type="button"
                  aria-label="Negrito"
                  onClick={() => editor?.chain().focus().toggleBold().run()}
                  className={`rounded-lg p-2 hover:bg-[#30283D] ${
                    editor?.isActive("bold")
                      ? "bg-[#30283D] text-white"
                      : "text-[#A9A2B8]"
                  }`}
                >
                  <Bold size={17} />
                </button>

                <button
                  type="button"
                  aria-label="Itálico"
                  onClick={() => editor?.chain().focus().toggleItalic().run()}
                  className={`rounded-lg p-2 hover:bg-[#30283D] ${
                    editor?.isActive("italic")
                      ? "bg-[#30283D] text-white"
                      : "text-[#A9A2B8]"
                  }`}
                >
                  <Italic size={17} />
                </button>

                <button
                  type="button"
                  aria-label="Lista com marcadores"
                  onClick={() => editor?.chain().focus().toggleBulletList().run()}
                  className="rounded-lg p-2 text-[#A9A2B8] hover:bg-[#30283D] hover:text-white"
                >
                  <List size={17} />
                </button>

                <button
                  type="button"
                  aria-label="Lista numerada"
                  onClick={() =>
                    editor?.chain().focus().toggleOrderedList().run()
                  }
                  className="rounded-lg p-2 text-[#A9A2B8] hover:bg-[#30283D] hover:text-white"
                >
                  <ListOrdered size={17} />
                </button>

                <span className="ml-auto flex items-center px-2 text-xs text-emerald-300">
                  {message && <Check size={14} className="mr-1" />}
                  {message}
                </span>
              </div>

              <EditorContent editor={editor} />
            </div>

            {error && (
              <p role="alert" className="mt-4 text-sm text-red-300">
                {error}
              </p>
            )}
          </>
        )}
      </div>
    </main>
  );
}

export default function NoteEditorPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#0D0B12] p-8 text-[#A9A2B8]">
          Carregando editor...
        </main>
      }
    >
      <AuthGuard>
        <NoteEditorContent />
      </AuthGuard>
    </Suspense>
  );
}
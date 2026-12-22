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
import { getFolders, type FolderRecord } from "@/lib/folders";
import { AuthGuard } from "@/components/auth-guard";
import styles from "./page.module.css";

function NoteEditorContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const noteId = params.id;

  const [title, setTitle] = useState("");
  const [folder, setFolder] = useState("Sem pasta");
  const [availableFolders, setAvailableFolders] = useState<FolderRecord[]>([]);
  const [folderLoadError, setFolderLoadError] = useState("");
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
        class: styles.editorContent,
      },
    },
  });

  useEffect(() => {
    let isMounted = true;

    async function loadFolders() {
      try {
        const savedFolders = await getFolders();
        if (isMounted) setAvailableFolders(savedFolders);
      } catch (caughtError) {
        if (isMounted) {
          setFolderLoadError(
            caughtError instanceof Error
              ? caughtError.message
              : "Não foi possível carregar as pastas.",
          );
        }
      }
    }

    void loadFolders();

    return () => {
      isMounted = false;
    };
  }, []);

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
      window.dispatchEvent(new Event("mindos:notes-changed"));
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
    <main className={styles.page}>
      <header className={styles.header}>
        <button
          type="button"
          onClick={() => router.push("/library")}
          className={styles.backButton}
        >
          <ArrowLeft size={17} />
          Biblioteca
        </button>

        <div className={styles.headerActions}>
          <button
            type="button"
            onClick={handleDelete}
            disabled={isLoading || isDeleting}
            className={styles.deleteButton}
          >
            {isDeleting ? (
              <LoaderCircle size={16} className={styles.spinner} />
            ) : (
              <Trash2 size={16} />
            )}
            <span className={styles.buttonLabel}>
              {isDeleting ? "Excluindo..." : "Excluir"}
            </span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={isLoading || isSaving || isDeleting || !editor}
            className={styles.saveButton}
          >
            {isSaving ? (
              <LoaderCircle size={16} className={styles.spinner} />
            ) : (
              <Save size={16} />
            )}
            {isSaving ? "Salvando..." : "Salvar"}
          </button>
        </div>
      </header>

      <div className={styles.editorContainer}>
        {isLoading ? (
          <p className={styles.loadingMessage}>Carregando nota...</p>
        ) : error ? (
          <p role="alert" className={styles.errorMessage}>
            {error}
          </p>
        ) : (
          <>
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              aria-label="Título da nota"
              className={styles.titleInput}
              placeholder="Título da nota"
            />

            <select
              value={folder}
              onChange={(event) => setFolder(event.target.value)}
              aria-label="Pasta da nota"
              className={styles.folderSelect}
            >
              <option value="Sem pasta">Sem pasta</option>

              {folder !== "Sem pasta" &&
                !availableFolders.some((item) => item.name === folder) && (
                  <option value={folder}>{folder}</option>
                )}

              {availableFolders.map((item) => (
                <option key={item.id} value={item.name}>
                  {item.name}
                </option>
              ))}
            </select>

            {folderLoadError && (
              <p role="alert" className={styles.errorMessage}>
                {folderLoadError}
              </p>
            )}

            <div className={styles.editorBox}>
              <div className={styles.toolbar}>
                <button
                  type="button"
                  aria-label="Negrito"
                  onClick={() => editor?.chain().focus().toggleBold().run()}
                  className={`${styles.toolbarButton} ${
                    editor?.isActive("bold") ? styles.toolbarButtonActive : ""
                  }`}
                >
                  <Bold size={17} />
                </button>

                <button
                  type="button"
                  aria-label="Itálico"
                  onClick={() => editor?.chain().focus().toggleItalic().run()}
                  className={`${styles.toolbarButton} ${
                    editor?.isActive("italic")
                      ? styles.toolbarButtonActive
                      : ""
                  }`}
                >
                  <Italic size={17} />
                </button>

                <button
                  type="button"
                  aria-label="Lista com marcadores"
                  onClick={() =>
                    editor?.chain().focus().toggleBulletList().run()
                  }
                  className={styles.toolbarButton}
                >
                  <List size={17} />
                </button>

                <button
                  type="button"
                  aria-label="Lista numerada"
                  onClick={() =>
                    editor?.chain().focus().toggleOrderedList().run()
                  }
                  className={styles.toolbarButton}
                >
                  <ListOrdered size={17} />
                </button>

                <span className={styles.saveMessage}>
                  {message && <Check size={14} />}
                  {message}
                </span>
              </div>

              <EditorContent editor={editor} />
            </div>

            {error && (
              <p
                role="alert"
                className={`${styles.errorMessage} ${styles.editorError}`}
              >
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
      fallback={<main className={styles.fallback}>Carregando editor...</main>}
    >
      <AuthGuard>
        <NoteEditorContent />
      </AuthGuard>
    </Suspense>
  );
}
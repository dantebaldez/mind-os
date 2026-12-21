import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export type Note = {
  id: string;
  title: string;
  folder: string;
  content: string;
  created_at: string;
  updated_at: string;
};

export type NewNote = {
  title: string;
  folder: string;
};

export type NoteUpdate = {
  title: string;
  folder: string;
  content: string;
};

const noteFields = "id, title, folder, content, created_at, updated_at";

export async function getNotes() {
  const supabase = createSupabaseBrowserClient();

  const { data: userData, error: userError } = await supabase.auth.getUser();

  if (userError) throw userError;
  if (!userData.user) throw new Error("Entre na sua conta para ver suas notas.");

  const { data, error } = await supabase
    .from("notes")
    .select(noteFields)
    .order("updated_at", { ascending: false });

  if (error) throw error;

  return data as Note[];
}

export async function getNote(id: string) {
  const supabase = createSupabaseBrowserClient();

  const { data: userData, error: userError } = await supabase.auth.getUser();

  if (userError) throw userError;
  if (!userData.user) throw new Error("Entre na sua conta para ver esta nota.");

  const { data, error } = await supabase
    .from("notes")
    .select(noteFields)
    .eq("id", id)
    .single();

  if (error) throw error;

  return data as Note;
}

export async function createNote(note: NewNote) {
  const supabase = createSupabaseBrowserClient();

  const { data: userData, error: userError } = await supabase.auth.getUser();

  if (userError) throw userError;
  if (!userData.user) throw new Error("Entre na sua conta para criar uma nota.");

  const { data, error } = await supabase
    .from("notes")
    .insert({
      user_id: userData.user.id,
      title: note.title,
      folder: note.folder,
    })
    .select(noteFields)
    .single();

  if (error) throw error;

  return data as Note;
}

export async function updateNote(id: string, note: NoteUpdate) {
  const supabase = createSupabaseBrowserClient();

  const { data: userData, error: userError } = await supabase.auth.getUser();

  if (userError) throw userError;
  if (!userData.user) {
    throw new Error("Entre na sua conta para editar uma nota.");
  }

  const { data, error } = await supabase
    .from("notes")
    .update({
      title: note.title,
      folder: note.folder,
      content: note.content,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select(noteFields)
    .single();

  if (error) throw error;

  return data as Note;
}

export async function deleteNote(id: string) {
  const supabase = createSupabaseBrowserClient();

  const { data: userData, error: userError } = await supabase.auth.getUser();

  if (userError) throw userError;
  if (!userData.user) {
    throw new Error("Entre na sua conta para excluir uma nota.");
  }

  const { error } = await supabase.from("notes").delete().eq("id", id);

  if (error) throw error;
}
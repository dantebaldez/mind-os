import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export type FolderRecord = {
  id: string;
  name: string;
  created_at: string;
};

export async function getFolders() {
  const supabase = createSupabaseBrowserClient();

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError) throw userError;
  if (!user) throw new Error("Entre na sua conta para ver suas pastas.");

  const { data, error } = await supabase
    .from("folders")
    .select("id, name, created_at")
    .eq("user_id", user.id)
    .order("name", { ascending: true });

  if (error) throw error;

  return data as FolderRecord[];
}

export async function createFolder(name: string) {
  const cleanName = name.trim();

  if (!cleanName) {
    throw new Error("Digite um nome para a pasta.");
  }

  if (cleanName.length > 60) {
    throw new Error("O nome da pasta deve ter até 60 caracteres.");
  }

  const supabase = createSupabaseBrowserClient();

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError) throw userError;
  if (!user) throw new Error("Entre na sua conta para criar uma pasta.");

  const { data, error } = await supabase
    .from("folders")
    .insert({
      user_id: user.id,
      name: cleanName,
    })
    .select("id, name, created_at")
    .single();

  if (error) throw error;

  return data as FolderRecord;
}
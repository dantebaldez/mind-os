import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export type FolderRecord = {
  id: string;
  name: string;
  created_at: string;
};

async function getCurrentUserId(
  supabase: ReturnType<typeof createSupabaseBrowserClient>,
) {
  const { data, error } = await supabase.auth.getUser();

  if (error) throw error;
  if (!data.user) {
    throw new Error("Entre na sua conta para acessar suas pastas.");
  }

  return data.user.id;
}

export async function getFolders() {
  const supabase = createSupabaseBrowserClient();
  const userId = await getCurrentUserId(supabase);

  const { data, error } = await supabase
    .from("folders")
    .select("id, name, created_at")
    .eq("user_id", userId)
    .order("name", { ascending: true });

  if (error) throw error;

  return (data ?? []) as FolderRecord[];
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
  const userId = await getCurrentUserId(supabase);

  const { data, error } = await supabase
    .from("folders")
    .insert({
      user_id: userId,
      name: cleanName,
    })
    .select("id, name, created_at")
    .single();

  if (error) throw error;

  return data as FolderRecord;
}

export async function renameFolder(id: string, newName: string) {
  const cleanName = newName.trim();

  if (!cleanName) {
    throw new Error("Digite um nome para a pasta.");
  }

  if (cleanName.length > 60) {
    throw new Error("O nome da pasta deve ter até 60 caracteres.");
  }

  const supabase = createSupabaseBrowserClient();
  await getCurrentUserId(supabase);

  const { data, error } = await supabase.rpc("rename_folder", {
    folder_id: id,
    new_name: cleanName,
  });

  if (error) throw error;
  if (!data) throw new Error("A pasta não foi renomeada.");

  return data as FolderRecord;
}

export async function deleteFolder(id: string) {
  const supabase = createSupabaseBrowserClient();
  await getCurrentUserId(supabase);

  const { error } = await supabase.rpc("delete_folder", {
    folder_id: id,
  });

  if (error) throw error;
}
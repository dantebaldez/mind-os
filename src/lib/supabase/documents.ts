import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export type DocumentRecord = {
  id: string;
  file_name: string;
  storage_path: string;
  mime_type: string;
  created_at: string;
};

const MAX_FILE_SIZE = 20 * 1024 * 1024;

export async function uploadPdf(file: File) {
  if (file.type !== "application/pdf") {
    throw new Error("Selecione um arquivo PDF.");
  }

  if (file.size > MAX_FILE_SIZE) {
    throw new Error("O PDF deve ter no máximo 20 MB.");
  }

  const supabase = createSupabaseBrowserClient();
  const { data: userData, error: userError } = await supabase.auth.getUser();

  if (userError) throw userError;
  if (!userData.user) {
    throw new Error("Entre na sua conta para enviar um documento.");
  }

  const safeFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const storagePath = `${userData.user.id}/${crypto.randomUUID()}-${safeFileName}`;

  const { error: storageError } = await supabase.storage
    .from("documents")
    .upload(storagePath, file, {
      contentType: "application/pdf",
      upsert: false,
    });

  if (storageError) throw storageError;

  const { data, error: databaseError } = await supabase
    .from("documents")
    .insert({
      user_id: userData.user.id,
      file_name: file.name,
      storage_path: storagePath,
      mime_type: "application/pdf",
    })
    .select("id, file_name, storage_path, mime_type, created_at")
    .single();

  if (databaseError) {
    await supabase.storage.from("documents").remove([storagePath]);
    throw databaseError;
  }

  return data as DocumentRecord;
}
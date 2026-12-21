import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export type DocumentRecord = {
  id: string;
  file_name: string;
  storage_path: string;
  mime_type: string;
  created_at: string;
};

const MAX_FILE_SIZE = 20 * 1024 * 1024;
const DOCUMENT_FIELDS = "id, file_name, storage_path, mime_type, created_at";

export async function uploadPdf(file: File) {
  if (file.type !== "application/pdf") {
    throw new Error("Selecione um arquivo PDF.");
  }

  if (file.size > MAX_FILE_SIZE) {
    throw new Error("O PDF deve ter no máximo 20 MB.");
  }

  const supabase = createSupabaseBrowserClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError) throw userError;
  if (!user) {
    throw new Error("Entre na sua conta para enviar um documento.");
  }

  const safeFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const storagePath = `${user.id}/${crypto.randomUUID()}-${safeFileName}`;

  const { error: storageError } = await supabase.storage
    .from("documents")
    .upload(storagePath, file, {
      contentType: "application/pdf",
      upsert: false,
    });

  if (storageError) throw storageError;

  const { data: document, error: databaseError } = await supabase
    .from("documents")
    .insert({
      user_id: user.id,
      file_name: file.name,
      storage_path: storagePath,
      mime_type: "application/pdf",
    })
    .select(DOCUMENT_FIELDS)
    .single();

  if (databaseError) {
    await supabase.storage.from("documents").remove([storagePath]);
    throw databaseError;
  }

  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession();

  if (sessionError) throw sessionError;
  if (!session) throw new Error("Sua sessão expirou. Entre novamente.");

  const response = await fetch("/api/documents/process", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${session.access_token}`,
    },
    body: JSON.stringify({ documentId: document.id }),
  });

  const result = (await response.json()) as {
    error?: string;
    chunks?: number;
  };

  if (!response.ok) {
    throw new Error(
      `O PDF foi enviado, mas não foi processado: ${
        result.error ?? "erro desconhecido"
      }`,
    );
  }

  return {
    ...(document as DocumentRecord),
    chunks: result.chunks ?? 0,
  };
}

export async function getDocuments() {
  const supabase = createSupabaseBrowserClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError) throw userError;
  if (!user) {
    throw new Error("Entre na sua conta para ver os documentos.");
  }

  const { data, error } = await supabase
    .from("documents")
    .select(DOCUMENT_FIELDS)
    .order("created_at", { ascending: false });

  if (error) throw error;

  return data as DocumentRecord[];
}

export async function getDocumentUrl(storagePath: string) {
  const supabase = createSupabaseBrowserClient();

  const { data, error } = await supabase.storage
    .from("documents")
    .createSignedUrl(storagePath, 60);

  if (error) throw error;

  return data.signedUrl;
}
export async function deleteDocument(documentId: string) {
  const supabase = createSupabaseBrowserClient();

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError) throw userError;
  if (!user) {
    throw new Error("Entre na sua conta para excluir um documento.");
  }

  const { data: document, error: lookupError } = await supabase
    .from("documents")
    .select("id, storage_path")
    .eq("id", documentId)
    .eq("user_id", user.id)
    .single();

  if (lookupError) throw lookupError;

  const { error: storageError } = await supabase.storage
    .from("documents")
    .remove([document.storage_path]);

  if (storageError) throw storageError;

  const { error: deleteError } = await supabase
    .from("documents")
    .delete()
    .eq("id", documentId)
    .eq("user_id", user.id);

  if (deleteError) throw deleteError;
}
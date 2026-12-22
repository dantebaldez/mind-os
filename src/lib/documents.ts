import { extractTextFromScannedPdf } from "@/lib/ocr-pdf";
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

type ProcessResult = {
  error?: string;
  chunks?: number;
};

type UploadProgressCallback = (message: string) => void;
type SupabaseBrowserClient = ReturnType<typeof createSupabaseBrowserClient>;

async function processDocument(
  documentId: string,
  accessToken: string,
  ocrText?: string,
) {
  const response = await fetch("/api/documents/process", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ documentId, ocrText }),
  });

  const result = (await response.json()) as ProcessResult;
  return { response, result };
}

async function cleanupFailedUpload(
  supabase: SupabaseBrowserClient,
  userId: string,
  documentId: string,
  storagePath: string,
): Promise<string | null> {
  try {
    const { error: chunksError } = await supabase
      .from("document_chunks")
      .delete()
      .eq("document_id", documentId)
      .eq("user_id", userId);

    if (chunksError) {
      return "O PDF continua salvo na biblioteca porque não foi possível limpar os trechos.";
    }

    const { error: storageError } = await supabase.storage
      .from("documents")
      .remove([storagePath]);

    if (storageError) {
      return "O PDF continua salvo na biblioteca porque não foi possível remover o arquivo.";
    }

    const { error: documentError } = await supabase
      .from("documents")
      .delete()
      .eq("id", documentId)
      .eq("user_id", userId);

    if (documentError) {
      return "O arquivo foi removido, mas o registro do PDF não pôde ser limpo. Atualize a biblioteca.";
    }

    return null;
  } catch {
    return "A limpeza automática falhou. Confira a biblioteca antes de tentar enviar o PDF novamente.";
  }
}

export async function uploadPdf(
  file: File,
  onProgress?: UploadProgressCallback,
) {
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

  onProgress?.("Enviando PDF...");

  const safeFileName = file.name.replace(/[^a-zA-Z0-9.\_-]/g, "_");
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
    const { error: storageCleanupError } = await supabase.storage
      .from("documents")
      .remove([storagePath]);

    if (storageCleanupError) {
      throw new Error(
        `${databaseError.message} O arquivo enviado também não pôde ser removido do armazenamento.`,
      );
    }

    throw databaseError;
  }

  try {
    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession();

    if (sessionError) throw sessionError;
    if (!session) throw new Error("Sua sessão expirou. Entre novamente.");

    onProgress?.("Extraindo texto do PDF...");

    let { response, result } = await processDocument(
      document.id,
      session.access_token,
    );

    if (!response.ok && response.status === 422) {
      onProgress?.("Preparando OCR em português...");

      const ocrText = await extractTextFromScannedPdf(
        file,
        (completedPages, totalPages) => {
          onProgress?.(
            `Lendo páginas do PDF: ${completedPages} de ${totalPages}...`,
          );
        },
      );

      if (!ocrText) {
        throw new Error(
          "Não foi possível reconhecer texto neste PDF. Confira se as páginas estão legíveis.",
        );
      }

      onProgress?.("Salvando texto extraído...");

      ({ response, result } = await processDocument(
        document.id,
        session.access_token,
        ocrText,
      ));
    }

    if (!response.ok) {
      throw new Error(
        `O processamento falhou: ${result.error ?? "erro desconhecido"}`,
      );
    }

    return {
      ...(document as DocumentRecord),
      chunks: result.chunks ?? 0,
    };
  } catch (caughtError) {
    onProgress?.("Limpando o PDF que falhou...");

    const originalMessage =
      caughtError instanceof Error
        ? caughtError.message
        : "Não foi possível processar o PDF.";

    const cleanupMessage = await cleanupFailedUpload(
      supabase,
      user.id,
      document.id,
      storagePath,
    );

    if (cleanupMessage) {
      throw new Error(`${originalMessage} ${cleanupMessage}`);
    }

    throw new Error(
      `${originalMessage} O PDF que falhou e seus dados foram removidos.`,
    );
  }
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

  const { error: chunksError } = await supabase
    .from("document_chunks")
    .delete()
    .eq("document_id", documentId)
    .eq("user_id", user.id);

  if (chunksError) throw chunksError;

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
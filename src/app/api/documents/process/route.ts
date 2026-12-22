import { createClient } from "@supabase/supabase-js";
import { extractText, getDocumentProxy } from "unpdf";
import { NextResponse } from "next/server";

function splitIntoChunks(text: string, size = 1200, overlap = 150) {
  const normalizedText = text.replace(/\s+/g, " ").trim();
  const chunks: string[] = [];

  let start = 0;

  while (start < normalizedText.length) {
    const end = Math.min(start + size, normalizedText.length);
    const chunk = normalizedText.slice(start, end).trim();

    if (chunk) chunks.push(chunk);
    if (end === normalizedText.length) break;

    start = end - overlap;
  }

  return chunks;
}

export async function POST(request: Request) {
  const authorization = request.headers.get("authorization");
  const accessToken = authorization?.replace(/^Bearer\s+/i, "");

  if (!accessToken) {
    return NextResponse.json(
      { error: "Sessão não encontrada." },
      { status: 401 },
    );
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl || !supabaseKey) {
    return NextResponse.json(
      { error: "Configuração do Supabase ausente." },
      { status: 500 },
    );
  }

  const supabase = createClient(supabaseUrl, supabaseKey, {
    global: {
      headers: { Authorization: `Bearer ${accessToken}` },
    },
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser(accessToken);

  if (authError || !user) {
    return NextResponse.json({ error: "Sessão inválida." }, { status: 401 });
  }

  let documentId = "";
  let ocrText = "";

  try {
    const body = (await request.json()) as {
      documentId?: string;
      ocrText?: string;
    };

    documentId = body.documentId ?? "";
    ocrText = body.ocrText?.trim() ?? "";

    if (!documentId) {
      return NextResponse.json(
        { error: "Identificador do documento ausente." },
        { status: 400 },
      );
    }
  } catch {
    return NextResponse.json(
      { error: "Requisição inválida." },
      { status: 400 },
    );
  }

  const { data: document, error: documentError } = await supabase
    .from("documents")
    .select("id, storage_path")
    .eq("id", documentId)
    .eq("user_id", user.id)
    .single();

  if (documentError || !document) {
    return NextResponse.json(
      { error: "Documento não encontrado ou sem acesso." },
      { status: 404 },
    );
  }

  let text = ocrText;
  let pdf: Awaited<ReturnType<typeof getDocumentProxy>> | undefined;

  try {
    if (!text) {
      const { data: file, error: downloadError } = await supabase.storage
        .from("documents")
        .download(document.storage_path);

      if (downloadError || !file) {
        return NextResponse.json(
          { error: "Não foi possível baixar o PDF para processamento." },
          { status: 500 },
        );
      }

      pdf = await getDocumentProxy(new Uint8Array(await file.arrayBuffer()));

      const result = await extractText(pdf, { mergePages: true });
      text = Array.isArray(result.text)
        ? result.text.join("\n")
        : result.text;
    }

    const chunks = splitIntoChunks(text);

    if (chunks.length === 0) {
      return NextResponse.json(
        {
          error:
            "Não foi encontrado texto no PDF. PDFs digitalizados como imagem precisam de OCR.",
        },
        { status: 422 },
      );
    }

    const { error: deleteError } = await supabase
      .from("document_chunks")
      .delete()
      .eq("document_id", documentId)
      .eq("user_id", user.id);

    if (deleteError) throw deleteError;

    const rows = chunks.map((content, index) => ({
      user_id: user.id,
      document_id: documentId,
      chunk_index: index,
      content,
    }));

    const { error: insertError } = await supabase
      .from("document_chunks")
      .insert(rows);

    if (insertError) throw insertError;

    return NextResponse.json({ success: true, chunks: chunks.length });
  } catch (caughtError) {
    const message =
      caughtError instanceof Error
        ? caughtError.message
        : "Erro ao processar o PDF.";

    return NextResponse.json({ error: message }, { status: 500 });
  } finally {
    if (pdf) {
      await pdf.loadingTask.destroy();
    }
  }
}
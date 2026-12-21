import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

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

  let query: string;

  try {
    const body = (await request.json()) as { query?: string };
    query = body.query?.trim() ?? "";

    if (!query) {
      return NextResponse.json(
        { error: "Digite algo para buscar." },
        { status: 400 },
      );
    }

    if (query.length > 2000) {
      return NextResponse.json(
        { error: "A busca deve ter até 2.000 caracteres." },
        { status: 400 },
      );
    }
  } catch {
    return NextResponse.json(
      { error: "Requisição inválida." },
      { status: 400 },
    );
  }

  try {
    const { data, error } = await supabase.rpc("match_document_chunks", {
      search_query: query,
      match_count: 5,
    });

    if (error) throw error;

    return NextResponse.json({
      results: data ?? [],
    });
  } catch (caughtError) {
    const message =
      caughtError instanceof Error
        ? caughtError.message
        : "Não foi possível fazer a busca nos PDFs.";

    return NextResponse.json({ error: message }, { status: 500 });
  }
}
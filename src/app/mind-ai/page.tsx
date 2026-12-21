"use client";

import { useState, type FormEvent } from "react";
import {
  ExternalLink,
  LoaderCircle,
  Search,
  Send,
  Sparkles,
} from "lucide-react";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AuthGuard } from "@/components/auth-guard";
import { getDocumentUrl, getDocuments } from "@/lib/documents";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

type SearchResult = {
  id: string;
  document_id: string;
  content: string;
  file_name: string;
  similarity: number;
};

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
  results?: SearchResult[];
};

function createMessageId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export default function MindAIPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [question, setQuestion] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [openingSourceId, setOpeningSourceId] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const query = question.trim();
    if (!query || isSearching) return;

    const userMessage: ChatMessage = {
      id: createMessageId(),
      role: "user",
      text: query,
    };

    setMessages((current) => [...current, userMessage]);
    setQuestion("");
    setError("");
    setIsSearching(true);

    try {
      const supabase = createSupabaseBrowserClient();
      const { data, error: sessionError } = await supabase.auth.getSession();

      if (sessionError) throw sessionError;

      const accessToken = data.session?.access_token;
      if (!accessToken) {
        throw new Error("Entre na sua conta para consultar seus documentos.");
      }

      const response = await fetch("/api/search", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ query }),
      });

      const payload = (await response.json()) as {
        results?: SearchResult[];
        error?: string;
      };

      if (!response.ok) {
        throw new Error(payload.error ?? "Não foi possível consultar os PDFs.");
      }

      const results = payload.results ?? [];

      const assistantMessage: ChatMessage = {
        id: createMessageId(),
        role: "assistant",
        text:
          results.length > 0
            ? `Encontrei ${results.length} trecho(s) relacionado(s) nos seus PDFs:`
            : "Não encontrei trechos correspondentes nos PDFs. Tente outras palavras.",
        results,
      };

      setMessages((current) => [...current, assistantMessage]);
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Não foi possível consultar seus documentos.",
      );
    } finally {
      setIsSearching(false);
    }
  }

  async function openSource(result: SearchResult) {
    setOpeningSourceId(result.id);
    setError("");

    try {
      const documents = await getDocuments();
      const document = documents.find((item) => item.id === result.document_id);

      if (!document) {
        throw new Error("Não foi possível encontrar o PDF desta fonte.");
      }

      const url = await getDocumentUrl(document.storage_path);
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Não foi possível abrir o PDF.",
      );
    } finally {
      setOpeningSourceId(null);
    }
  }

  return (
    <AuthGuard>
      <main className="flex min-h-screen bg-[#0D0B12] text-[#F5F3FA]">
        <AppSidebar />

        <section className="flex min-w-0 flex-1 flex-col">
          <header className="flex h-16 shrink-0 items-center border-b border-[#30283D] px-5 sm:px-8">
            <h1 className="text-lg font-semibold">Mind AI</h1>
          </header>

          <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-5 py-8 sm:px-8">
            {messages.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center py-12 text-center">
                <div className="mb-5 grid size-14 place-items-center rounded-2xl bg-violet-500/15 text-[#A78BFA]">
                  <Sparkles size={25} />
                </div>

                <h2 className="text-2xl font-semibold">
                  Pergunte à sua biblioteca
                </h2>

                <p className="mt-3 max-w-lg text-sm leading-6 text-[#A9A2B8]">
                  Pesquise palavras nos textos extraídos dos seus PDFs e veja os
                  trechos encontrados com suas fontes.
                </p>
              </div>
            ) : (
              <div
                role="log"
                aria-live="polite"
                className="flex-1 space-y-6 pb-8"
              >
                {messages.map((message) => (
                  <article
                    key={message.id}
                    className={
                      message.role === "user"
                        ? "ml-auto max-w-2xl rounded-2xl bg-violet-600/20 px-4 py-3"
                        : "max-w-3xl"
                    }
                  >
                    <p className="whitespace-pre-wrap text-sm leading-6">
                      {message.text}
                    </p>

                    {message.results && message.results.length > 0 && (
                      <div className="mt-4 space-y-3">
                        {message.results.map((result) => (
                          <div
                            key={result.id}
                            className="rounded-xl border border-[#30283D] bg-[#17141F] p-4"
                          >
                            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => void openSource(result)}
                                disabled={openingSourceId === result.id}
                                aria-label={`Abrir fonte ${result.file_name}`}
                                className="flex min-w-0 items-center gap-2 text-left text-sm font-medium text-[#C4B5FD] hover:underline disabled:opacity-60"
                              >
                                <span className="truncate">
                                  {result.file_name}
                                </span>
                                {openingSourceId === result.id ? (
                                  <LoaderCircle
                                    size={14}
                                    className="shrink-0 animate-spin"
                                  />
                                ) : (
                                  <ExternalLink
                                    size={14}
                                    className="shrink-0"
                                  />
                                )}
                              </button>

                              <span className="text-xs text-[#81798F]">
                                Pontuação: {result.similarity.toFixed(2)}
                              </span>
                            </div>

                            <p className="text-sm leading-6 text-[#A9A2B8]">
                              {result.content}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </article>
                ))}

                {isSearching && (
                  <div className="flex items-center gap-2 text-sm text-[#A9A2B8]">
                    <LoaderCircle size={16} className="animate-spin" />
                    Procurando nos documentos...
                  </div>
                )}
              </div>
            )}

            {error && (
              <p role="alert" className="mb-3 text-sm text-red-300">
                {error}
              </p>
            )}

            <form onSubmit={handleSubmit} className="shrink-0">
              <label htmlFor="mind-ai-question" className="sr-only">
                Sua pergunta
              </label>

              <div className="flex items-center gap-3 rounded-2xl border border-[#30283D] bg-[#17141F] p-2 focus-within:border-violet-500">
                <input
                  id="mind-ai-question"
                  value={question}
                  onChange={(event) => setQuestion(event.target.value)}
                  placeholder="Ex.: quais ingredientes vão no bolo?"
                  disabled={isSearching}
                  className="min-w-0 flex-1 bg-transparent px-3 py-2 text-sm outline-none placeholder:text-[#81798F] disabled:opacity-60"
                />

                <button
                  type="submit"
                  disabled={isSearching || !question.trim()}
                  aria-label="Buscar nos documentos"
                  className="grid size-10 shrink-0 place-items-center rounded-xl bg-violet-600 text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isSearching ? (
                    <LoaderCircle size={17} className="animate-spin" />
                  ) : (
                    <Send size={17} />
                  )}
                </button>
              </div>

              <p className="mt-2 text-center text-xs text-[#81798F]">
                A tela encontra trechos por palavras-chave e mostra suas fontes.
                Ela não gera respostas automáticas.
              </p>
            </form>
          </div>
        </section>
      </main>
    </AuthGuard>
  );
}
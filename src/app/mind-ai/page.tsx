"use client";

import { useState, type FormEvent } from "react";
import {
  ExternalLink,
  LoaderCircle,
  Send,
  Sparkles,
} from "lucide-react";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AuthGuard } from "@/components/auth-guard";
import { getDocumentUrl, getDocuments } from "@/lib/documents";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import styles from "./mind-ai.module.css";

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
      <main className={styles.page}>
        <AppSidebar />

        <section className={styles.content}>
          <header className={styles.header}>
            <h1 className={styles.title}>Mind AI</h1>
          </header>

          <div className={styles.chatContainer}>
            {messages.length === 0 ? (
              <div className={styles.welcome}>
                <div className={styles.welcomeIcon}>
                  <Sparkles size={25} />
                </div>

                <h2 className={styles.welcomeTitle}>
                  Pergunte à sua biblioteca
                </h2>

                <p className={styles.welcomeDescription}>
                  Pesquise palavras nos textos extraídos dos seus PDFs e veja os
                  trechos encontrados com suas fontes.
                </p>
              </div>
            ) : (
              <div
                role="log"
                aria-live="polite"
                className={styles.messages}
              >
                {messages.map((message) => (
                  <article
                    key={message.id}
                    className={
                      message.role === "user"
                        ? `${styles.message} ${styles.userMessage}`
                        : styles.message
                    }
                  >
                    <p className={styles.messageText}>{message.text}</p>

                    {message.results && message.results.length > 0 && (
                      <div className={styles.results}>
                        {message.results.map((result) => (
                          <div key={result.id} className={styles.resultCard}>
                            <div className={styles.resultHeader}>
                              <button
                                type="button"
                                onClick={() => void openSource(result)}
                                disabled={openingSourceId === result.id}
                                aria-label={`Abrir fonte ${result.file_name}`}
                                className={styles.sourceButton}
                              >
                                <span className={styles.fileName}>
                                  {result.file_name}
                                </span>
                                {openingSourceId === result.id ? (
                                  <LoaderCircle
                                    size={14}
                                    className={`${styles.sourceIcon} ${styles.spinner}`}
                                  />
                                ) : (
                                  <ExternalLink
                                    size={14}
                                    className={styles.sourceIcon}
                                  />
                                )}
                              </button>

                              <span className={styles.score}>
                                Pontuação: {result.similarity.toFixed(2)}
                              </span>
                            </div>

                            <p className={styles.resultText}>
                              {result.content}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </article>
                ))}

                {isSearching && (
                  <div className={styles.searching}>
                    <LoaderCircle size={16} className={styles.spinner} />
                    Procurando nos documentos...
                  </div>
                )}
              </div>
            )}

            {error && (
              <p role="alert" className={styles.error}>
                {error}
              </p>
            )}

            <form onSubmit={handleSubmit} className={styles.form}>
              <label
                htmlFor="mind-ai-question"
                className={styles.visuallyHidden}
              >
                Sua pergunta
              </label>

              <div className={styles.inputContainer}>
                <input
                  id="mind-ai-question"
                  value={question}
                  onChange={(event) => setQuestion(event.target.value)}
                  placeholder="Ex.: quais ingredientes vão no bolo?"
                  disabled={isSearching}
                  className={styles.questionInput}
                />

                <button
                  type="submit"
                  disabled={isSearching || !question.trim()}
                  aria-label="Buscar nos documentos"
                  className={styles.sendButton}
                >
                  {isSearching ? (
                    <LoaderCircle size={17} className={styles.spinner} />
                  ) : (
                    <Send size={17} />
                  )}
                </button>
              </div>

              <p className={styles.helperText}>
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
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
  answer?: string;
  results?: SearchResult[];
};

const stopWords = new Set([
  "a",
  "ao",
  "aos",
  "as",
  "com",
  "da",
  "das",
  "de",
  "do",
  "dos",
  "e",
  "em",
  "na",
  "nas",
  "no",
  "nos",
  "o",
  "os",
  "para",
  "pela",
  "pelas",
  "pelo",
  "pelos",
  "por",
  "pra",
  "que",
  "qual",
  "quais",
  "se",
  "um",
  "uma",
  "uns",
  "umas",
]);

const programmingLanguages = [
  "JavaScript",
  "TypeScript",
  "Python",
  "Java",
  "C#",
  "C++",
  "PHP",
  "Ruby",
  "Go",
  "Rust",
];

const frontEndTechnologies = [
  "React.js",
  "Next.js",
  "HTML5",
  "CSS3",
  "Styled Components",
  "Bulma",
  "Tailwind CSS",
];

function normalizeText(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("pt-BR");
}

function textMentionsTerm(text: string, term: string) {
  const normalizedText = normalizeText(text);
  const normalizedTerm = normalizeText(term).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  return new RegExp(
    `(^|[^a-z0-9])${normalizedTerm}($|[^a-z0-9])`,
    "i",
  ).test(normalizedText);
}

function createTechnologyAnswer(results: SearchResult[]) {
  const sourceText = results.map((result) => result.content).join(" ");

  const mentionedLanguages = programmingLanguages.filter((language) =>
    textMentionsTerm(sourceText, language),
  );

  const mentionedTechnologies = frontEndTechnologies.filter((technology) =>
    textMentionsTerm(sourceText, technology),
  );

  if (mentionedLanguages.length === 0 && mentionedTechnologies.length === 0) {
    return "Não encontrei linguagens ou tecnologias listadas explicitamente nos trechos localizados.";
  }

  const sentences: string[] = [];

  if (mentionedLanguages.length > 0) {
    sentences.push(
      `Como linguagem${mentionedLanguages.length > 1 ? "s" : ""} de programação, o currículo menciona ${mentionedLanguages.join(", ")}.`,
    );
  } else {
    sentences.push(
      "Não encontrei uma linguagem de programação citada explicitamente nos trechos localizados.",
    );
  }

  if (mentionedTechnologies.length > 0) {
    sentences.push(
      `Também aparecem tecnologias de front-end como ${mentionedTechnologies.join(", ")}.`,
    );
  }

  return sentences.join(" ");
}

function createLocalAnswer(query: string, results: SearchResult[]) {
  if (results.length === 0) return "";

  const normalizedQuery = normalizeText(query);
  const isIngredientQuestion = /\bingredientes?\b/.test(normalizedQuery);
  const isTechnologyQuestion =
    /\b(linguagem|linguagens|programacao|tecnologia|tecnologias|conhecimento|habilidades|competencias|skills)\b/.test(
      normalizedQuery,
    );

  if (isIngredientQuestion) {
    for (const result of results) {
      const ingredientSection = result.content.match(
        /\bingredientes?\b([\s\S]*?)(?=\bmodo de preparo\b|\bpreparo\b|$)/i,
      )?.[1];

      const cleanedSection = ingredientSection
        ?.replace(/\s+/g, " ")
        .replace(/^[\s:•·-]+/, "")
        .trim();

      if (cleanedSection && cleanedSection.length > 20) {
        return `Ingredientes encontrados no PDF: ${cleanedSection.slice(0, 1000)}`;
      }
    }
  }

  if (isTechnologyQuestion) {
    return createTechnologyAnswer(results);
  }

  const queryTerms = [
    ...new Set(
      normalizedQuery
        .match(/[a-z0-9]+/g)
        ?.filter((term) => term.length > 2 && !stopWords.has(term)) ?? [],
    ),
  ];

  const candidates = results.flatMap((result, resultIndex) => {
    const fragments = result.content
      .replace(/\s*•\s*/g, "\n")
      .replace(/([.!?])\s+/g, "$1\n")
      .split(/\n+/)
      .map((fragment) => fragment.trim())
      .filter((fragment) => fragment.length >= 25);

    return fragments.map((text, fragmentIndex) => {
      const words = new Set(normalizeText(text).match(/[a-z0-9]+/g) ?? []);
      const score = queryTerms.reduce(
        (total, term) => total + (words.has(term) ? 1 : 0),
        0,
      );

      return { text, score, resultIndex, fragmentIndex };
    });
  });

  const relevantFragments = candidates
    .filter((candidate) => candidate.score > 0)
    .sort(
      (a, b) =>
        b.score - a.score ||
        a.resultIndex - b.resultIndex ||
        a.fragmentIndex - b.fragmentIndex,
    )
    .slice(0, 2)
    .map((candidate) => candidate.text);

  if (relevantFragments.length > 0) {
    const conciseAnswer = relevantFragments.join(" ").slice(0, 500);
    return `Síntese dos trechos encontrados: ${conciseAnswer}`;
  }

  return `Encontrei informações relacionadas, mas não consegui montar uma síntese para essa pergunta. Confira os trechos nas fontes abaixo.`;
}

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
        answer: createLocalAnswer(query, results),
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
                  Faça perguntas sobre seus documentos. O Mind AI organiza os
                  fatos encontrados e mostra as fontes usadas.
                </p>
              </div>
            ) : (
              <div role="log" aria-live="polite" className={styles.messages}>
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

                    {message.answer && (
                      <section className={styles.answerCard}>
                        <h3 className={styles.answerTitle}>
                          Síntese baseada nas fontes
                        </h3>
                        <p className={styles.answerText}>{message.answer}</p>
                      </section>
                    )}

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
                As sínteses são organizadas localmente a partir dos documentos
                encontrados. Não é usada uma API de IA.
              </p>
            </form>
          </div>
        </section>
      </main>
    </AuthGuard>
  );
}
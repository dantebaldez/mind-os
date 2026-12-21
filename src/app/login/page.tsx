"use client";

import { useState } from "react";
import { Brain, LoaderCircle } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import styles from "./page.module.css";

export default function LoginPage() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");
    setIsLoading(true);

    const supabase = createSupabaseBrowserClient();

    try {
      if (mode === "signup") {
        const { error: signupError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/`,
          },
        });

        if (signupError) throw signupError;

        setMessage(
          "Cadastro iniciado. Confira seu e-mail para confirmar a conta.",
        );
      } else {
        const { error: loginError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (loginError) throw loginError;

        window.location.assign("/");
      }
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Não foi possível concluir. Tente novamente.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  async function handleGoogleLogin() {
    setMessage("");
    setError("");
    setIsGoogleLoading(true);

    try {
      const supabase = createSupabaseBrowserClient();
      const { error: googleError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/`,
        },
      });

      if (googleError) throw googleError;
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Não foi possível iniciar o login com Google.",
      );
      setIsGoogleLoading(false);
    }
  }

  return (
    <main className={styles.page}>
      <section className={styles.card}>
        <a href="/" className={styles.brand}>
          <span className={styles.brandIcon}>
            <Brain size={21} />
          </span>
          <span className={styles.brandName}>MindOS</span>
        </a>

        <div className={styles.intro}>
          <h1 className={styles.title}>
            {mode === "login" ? "Entre na sua conta" : "Crie sua conta"}
          </h1>
          <p className={styles.description}>
            {mode === "login"
              ? "Acesse seu espaço de conhecimento."
              : "Comece a conectar suas ideias."}
          </p>
        </div>

        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={isGoogleLoading || isLoading}
          className={styles.googleButton}
        >
          {isGoogleLoading ? (
            <LoaderCircle size={18} className={styles.spinner} />
          ) : (
            <span className={styles.googleMark}>G</span>
          )}
          Continuar com Google
        </button>

        <div className={styles.divider}>
          <span className={styles.dividerLine} />
          <span className={styles.dividerText}>ou use seu e-mail</span>
          <span className={styles.dividerLine} />
        </div>

        <form onSubmit={handleSubmit} className={styles.form}>
          <label className={styles.field}>
            <span className={styles.labelText}>E-mail</span>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className={styles.input}
              placeholder="voce@exemplo.com"
            />
          </label>

          <label className={styles.field}>
            <span className={styles.labelText}>Senha</span>
            <input
              type="password"
              required
              minLength={6}
              autoComplete={
                mode === "login" ? "current-password" : "new-password"
              }
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className={styles.input}
              placeholder="Pelo menos 6 caracteres"
            />
          </label>

          {error && (
            <p role="alert" className={styles.errorMessage}>
              {error}
            </p>
          )}

          {message && (
            <p role="status" className={styles.statusMessage}>
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={isLoading || isGoogleLoading}
            className={styles.submitButton}
          >
            {isLoading && (
              <LoaderCircle size={17} className={styles.spinner} />
            )}
            {isLoading
              ? "Aguarde..."
              : mode === "login"
                ? "Entrar"
                : "Criar conta"}
          </button>
        </form>

        <p className={styles.switchText}>
          {mode === "login" ? "Ainda não tem conta?" : "Já tem uma conta?"}{" "}
          <button
            type="button"
            onClick={() => {
              setMode(mode === "login" ? "signup" : "login");
              setError("");
              setMessage("");
            }}
            className={styles.switchButton}
          >
            {mode === "login" ? "Cadastre-se" : "Faça login"}
          </button>
        </p>
      </section>
    </main>
  );
}
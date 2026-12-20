"use client";

import { useState } from "react";
import { Brain, LoaderCircle } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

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
    <main className="flex min-h-screen items-center justify-center bg-[#0D0B12] px-4 py-10 text-[#F5F3FA]">
      <section className="w-full max-w-md rounded-2xl border border-[#30283D] bg-[#17141F] p-6 shadow-2xl sm:p-8">
        <a href="/" className="mb-8 flex items-center justify-center gap-3">
          <span className="grid size-10 place-items-center rounded-xl bg-violet-600">
            <Brain size={21} />
          </span>
          <span className="text-xl font-semibold">MindOS</span>
        </a>

        <div className="mb-6 text-center">
          <h1 className="text-2xl font-semibold">
            {mode === "login" ? "Entre na sua conta" : "Crie sua conta"}
          </h1>
          <p className="mt-2 text-sm text-[#A9A2B8]">
            {mode === "login"
              ? "Acesse seu espaço de conhecimento."
              : "Comece a conectar suas ideias."}
          </p>
        </div>

        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={isGoogleLoading || isLoading}
          className="flex w-full items-center justify-center gap-3 rounded-xl border border-[#30283D] bg-[#0D0B12] px-4 py-3 text-sm font-medium transition hover:bg-[#211C2B] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isGoogleLoading ? (
            <LoaderCircle size={18} className="animate-spin" />
          ) : (
            <span className="grid size-5 place-items-center rounded-full bg-white text-xs font-bold text-[#4285F4]">
              G
            </span>
          )}
          Continuar com Google
        </button>

        <div className="my-5 flex items-center gap-3">
          <span className="h-px flex-1 bg-[#30283D]" />
          <span className="text-xs text-[#81798F]">ou use seu e-mail</span>
          <span className="h-px flex-1 bg-[#30283D]" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block">
            <span className="mb-2 block text-sm text-[#D7D2E0]">E-mail</span>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="w-full rounded-xl border border-[#30283D] bg-[#0D0B12] px-3 py-2.5 text-sm outline-none focus:border-violet-500"
              placeholder="voce@exemplo.com"
            />
          </label>

          <label className="block">
            <span className="mb-2 block text-sm text-[#D7D2E0]">Senha</span>
            <input
              type="password"
              required
              minLength={6}
              autoComplete={
                mode === "login" ? "current-password" : "new-password"
              }
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="w-full rounded-xl border border-[#30283D] bg-[#0D0B12] px-3 py-2.5 text-sm outline-none focus:border-violet-500"
              placeholder="Pelo menos 6 caracteres"
            />
          </label>

          {error && (
            <p
              role="alert"
              className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300"
            >
              {error}
            </p>
          )}

          {message && (
            <p
              role="status"
              className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-300"
            >
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={isLoading || isGoogleLoading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-medium transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isLoading && <LoaderCircle size={17} className="animate-spin" />}
            {isLoading
              ? "Aguarde..."
              : mode === "login"
                ? "Entrar"
                : "Criar conta"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-[#A9A2B8]">
          {mode === "login" ? "Ainda não tem conta?" : "Já tem uma conta?"}{" "}
          <button
            type="button"
            onClick={() => {
              setMode(mode === "login" ? "signup" : "login");
              setError("");
              setMessage("");
            }}
            className="font-medium text-[#A78BFA] hover:text-[#C4B5FD]"
          >
            {mode === "login" ? "Cadastre-se" : "Faça login"}
          </button>
        </p>
      </section>
    </main>
  );
}
"use client";

import { useEffect, useState, type FormEvent } from "react";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AuthGuard } from "@/components/auth-guard";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import styles from "./settings.module.css";

export default function SettingsPage() {
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;

    async function loadAccount() {
      try {
        const supabase = createSupabaseBrowserClient();
        const { data, error: userError } = await supabase.auth.getUser();

        if (userError) throw userError;
        if (!data.user) throw new Error("Não foi possível carregar sua conta.");

        if (isMounted) setEmail(data.user.email ?? "");
      } catch (caughtError) {
        if (isMounted) {
          setError(
            caughtError instanceof Error
              ? caughtError.message
              : "Não foi possível carregar sua conta.",
          );
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    void loadAccount();

    return () => {
      isMounted = false;
    };
  }, []);

  async function handlePasswordSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");

    if (password.length < 6) {
      setError("A senha precisa ter pelo menos 6 caracteres.");
      return;
    }

    if (password !== confirmPassword) {
      setError("As senhas não são iguais.");
      return;
    }

    setIsSaving(true);

    try {
      const supabase = createSupabaseBrowserClient();
      const { error: updateError } = await supabase.auth.updateUser({
        password,
      });

      if (updateError) throw updateError;

      setPassword("");
      setConfirmPassword("");
      setMessage("Senha atualizada.");
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Não foi possível atualizar a senha.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <AuthGuard>
      <main className={styles.page}>
        <AppSidebar />

        <section className={styles.content}>
          <header className={styles.header}>
            <h1 className={styles.title}>Configurações</h1>
          </header>

          <div className={styles.inner}>
            <div className={styles.intro}>
              <h2 className={styles.heading}>Sua conta</h2>
              <p className={styles.description}>
                Consulte seu e-mail e atualize a senha da conta.
              </p>
            </div>

            <section className={styles.card}>
              <h3 className={styles.cardTitle}>Dados da conta</h3>

              {isLoading ? (
                <p className={styles.loading}>Carregando conta...</p>
              ) : (
                <>
                  <p className={styles.accountLabel}>E-mail</p>
                  <p className={styles.accountEmail}>{email || "Não informado"}</p>
                </>
              )}
            </section>

            <section className={styles.card}>
              <h3 className={styles.cardTitle}>Alterar senha</h3>

              <form
                onSubmit={handlePasswordSubmit}
                className={styles.form}
              >
                <label className={styles.field}>
                  <span className={styles.label}>Nova senha</span>
                  <input
                    type="password"
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    className={styles.input}
                    placeholder="Pelo menos 6 caracteres"
                  />
                </label>

                <label className={styles.field}>
                  <span className={styles.label}>Confirme a nova senha</span>
                  <input
                    type="password"
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    className={styles.input}
                    placeholder="Digite a senha novamente"
                  />
                </label>

                {error && (
                  <p role="alert" className={styles.error}>
                    {error}
                  </p>
                )}

                {message && (
                  <p role="status" className={styles.message}>
                    {message}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isSaving}
                  className={styles.button}
                >
                  {isSaving ? "Salvando..." : "Atualizar senha"}
                </button>
              </form>
            </section>
          </div>
        </section>
      </main>
    </AuthGuard>
  );
}
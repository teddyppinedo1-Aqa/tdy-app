"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Cloud, LogOut, ShieldCheck } from "lucide-react";
import {
  getAmplifyBrowserClient,
  isBrowserAmplifyConfigured,
} from "@/lib/amplify-browser-client";
import type { BadgeTheme, TdyVertical, UserGender } from "@/lib/types";

interface AmplifySessionUser {
  id: string;
  email?: string;
  name?: string;
}

export function AmplifyAuthForm({ onSuccess }: { onSuccess?: () => void }) {
  const [authMode, setAuthMode] = useState<"SIGNIN" | "SIGNUP">("SIGNUP");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [vertical, setVertical] = useState<TdyVertical>("MUJER_EMPRENDEDORA");
  const [district, setDistrict] = useState("Belén, Iquitos");
  const [badgeTheme, setBadgeTheme] = useState<BadgeTheme>("AGUILA");
  const [gender, setGender] = useState<UserGender>("F");
  const [sessionUser, setSessionUser] = useState<AmplifySessionUser | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const configured = isBrowserAmplifyConfigured();

  useEffect(() => {
    const client = getAmplifyBrowserClient();
    if (!client) return;
    client.auth.getSession().then(({ data }) => {
      if (data?.session?.user) {
        setSessionUser({
          id: data.session.user.id,
          email: data.session.user.email,
          name: data.session.user.name,
        });
      }
    });
  }, []);

  if (!configured) {
    return (
      <div className="rounded-2xl border border-amber-400/30 bg-amber-500/10 p-4 text-xs text-amber-100">
        La autenticación real de AWS Amplify Gen 3 se activa automáticamente en los entornos desplegados (`preview` y `production`).
      </div>
    );
  }

  const handleSignOut = async () => {
    const client = getAmplifyBrowserClient();
    if (!client) return;
    setBusy(true);
    await client.auth.signOut();
    setSessionUser(null);
    setMsg({ ok: true, text: "Sesión cerrada correctamente en AWS Amplify Auth." });
    setBusy(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const client = getAmplifyBrowserClient();
    if (!client) return;
    setBusy(true);
    setMsg(null);

    try {
      if (authMode === "SIGNUP") {
        const { data, error } = await client.auth.signUp.email({
          email: email.trim(),
          password,
          name: fullName.trim() || "Miembro TDY",
        });
        if (error) {
          setMsg({ ok: false, text: error.message || "No se pudo crear la cuenta." });
          setBusy(false);
          return;
        }
        const userId = data?.user?.id;
        if (userId) {
          // Guarda el perfil protegido por RLS (solo el propietario puede leer/editar)
          await client.from("tdy_member_profiles").upsert(
            {
              id: userId,
              owner_id: userId,
              full_name: fullName.trim() || "Miembro TDY",
              vertical,
              district,
              badge_theme: badgeTheme,
              gender,
              agreement_version: "TDY-ACUERDO-v3.0",
            },
            { onConflict: "id" }
          );
          setSessionUser({ id: userId, email: email.trim(), name: fullName.trim() });
        }
        setMsg({
          ok: true,
          text: "¡Cuenta real creada en AWS Amplify Auth y perfil guardado en PostgreSQL con RLS!",
        });
        if (onSuccess) setTimeout(onSuccess, 1200);
      } else {
        const { data, error } = await client.auth.signIn.email({
          email: email.trim(),
          password,
        });
        if (error) {
          setMsg({ ok: false, text: error.message || "Correo o contraseña incorrectos." });
          setBusy(false);
          return;
        }
        if (data?.user) {
          setSessionUser({
            id: data.user.id,
            email: data.user.email,
            name: data.user.name,
          });
        }
        setMsg({ ok: true, text: "Sesión iniciada correctamente en AWS Amplify Gen 3." });
        if (onSuccess) setTimeout(onSuccess, 1000);
      }
    } catch {
      setMsg({ ok: false, text: "Error de conexión con AWS Amplify Auth." });
    } finally {
      setBusy(false);
    }
  };

  if (sessionUser) {
    return (
      <div className="space-y-3 rounded-2xl border border-emerald-400/35 bg-emerald-950/50 p-4 text-xs">
        <div className="flex items-center gap-2 font-extrabold text-emerald-300">
          <CheckCircle2 className="h-4 w-4" />
          Sesión real activa en AWS Amplify Gen 3
        </div>
        <div className="text-slate-200">
          <div>
            <strong>Usuario:</strong> {sessionUser.name || "Miembro TDY"}
          </div>
          {sessionUser.email && (
            <div>
              <strong>Correo:</strong> {sessionUser.email}
            </div>
          )}
          <div className="mt-1 text-[11px] text-emerald-300">
            <ShieldCheck className="mr-1 inline h-3.5 w-3.5" />
            Perfil protegido por PostgreSQL RLS (`owner_id = auth.uid()`).
          </div>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={handleSignOut}
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 py-2.5 font-bold text-slate-200 ring-1 ring-slate-700 hover:bg-slate-800"
        >
          <LogOut className="h-3.5 w-3.5" />
          Cerrar sesión AWS
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3 text-xs">
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 font-bold text-emerald-300">
          <Cloud className="h-4 w-4" />
          AWS Amplify Gen 3 Auth (Real)
        </span>
        <div className="flex gap-1">
          <button
            type="button"
            onClick={() => setAuthMode("SIGNUP")}
            className={`rounded-lg px-2.5 py-1 font-bold ${
              authMode === "SIGNUP" ? "bg-emerald-500 text-slate-950" : "bg-slate-900 text-slate-300"
            }`}
          >
            Crear cuenta
          </button>
          <button
            type="button"
            onClick={() => setAuthMode("SIGNIN")}
            className={`rounded-lg px-2.5 py-1 font-bold ${
              authMode === "SIGNIN" ? "bg-emerald-500 text-slate-950" : "bg-slate-900 text-slate-300"
            }`}
          >
            Ingresar
          </button>
        </div>
      </div>

      {msg && (
        <div
          className={`rounded-xl border p-2.5 font-semibold ${
            msg.ok
              ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-200"
              : "border-rose-400/40 bg-rose-500/15 text-rose-200"
          }`}
        >
          {msg.text}
        </div>
      )}

      {authMode === "SIGNUP" && (
        <>
          <input
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Nombre completo *"
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white"
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              value={vertical}
              onChange={(e) => setVertical(e.target.value as TdyVertical)}
              className="rounded-xl border border-slate-700 bg-slate-950 px-2.5 py-2 text-white"
            >
              <option value="MUJER_EMPRENDEDORA">Emprendedora</option>
              <option value="ESTUDIANTE_UNIVERSITARIO">Estudiante</option>
              <option value="ADULTO_MAYOR_60">Adulto +60</option>
            </select>
            <select
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className="rounded-xl border border-slate-700 bg-slate-950 px-2.5 py-2 text-white"
            >
              <option>Belén, Iquitos</option>
              <option>Iquitos Centro</option>
              <option>Punchana, Iquitos</option>
              <option>San Juan Bautista, Iquitos</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <select
              value={badgeTheme}
              onChange={(e) => setBadgeTheme(e.target.value as BadgeTheme)}
              className="rounded-xl border border-slate-700 bg-slate-950 px-2.5 py-2 text-white"
            >
              <option value="AGUILA">Estilo Águila</option>
              <option value="HONOR">Estilo Honor</option>
              <option value="COMERCIO">Estilo Comercio</option>
            </select>
            <select
              value={gender}
              onChange={(e) => setGender(e.target.value as UserGender)}
              className="rounded-xl border border-slate-700 bg-slate-950 px-2.5 py-2 text-white"
            >
              <option value="F">Femenino</option>
              <option value="M">Masculino</option>
            </select>
          </div>
        </>
      )}

      <input
        required
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Correo electrónico *"
        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white"
      />
      <input
        required
        type="password"
        minLength={8}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="Contraseña (mín. 8 caracteres) *"
        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white"
      />

      <button
        type="submit"
        disabled={busy}
        className="w-full rounded-2xl bg-emerald-500 py-3 text-sm font-extrabold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
      >
        {busy
          ? "Conectando con AWS..."
          : authMode === "SIGNUP"
            ? "Registrarme en AWS Amplify"
            : "Iniciar sesión en AWS Amplify"}
      </button>
    </form>
  );
}

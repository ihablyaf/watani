import { View, usePrefs } from "./settings";
import { roles } from "../workflow";
import { Workshop } from "./workshop";
import { Verify } from "./evidence";
import React, { useState, useEffect } from "react";
import { Image, useWindowDimensions } from "react-native";
import { useApp, refNo } from "./session";
import {
  T,
  I,
  Tap,
  Btn,
  Field,
  Heading,
  SymbolBox,
  green,
  grey,
  gold,
  row,
  card,
} from "./ui";
import services from "../services.json";
import { api, save } from "./client";
export function Login({ params, nav }) {
  const { token, run, refresh, busy, user } = useApp();
  const [signup, toggle] = useState(false),
    [name, n] = useState(""),
    [email, e] = useState(""),
    [password, p] = useState("");
  const submit = () =>
    run(async () => {
      const result = await api("login", "", {
        email,
        password,
        name: signup ? name : undefined,
      });
      await save(result.token);
      token.current = result.token;
      const data = await refresh();
      nav.reset({ index: 0, routes: [{ name: "Accueil" }] });
      if (params.next && data.user.role === "citoyen")
        nav.navigate(params.next, params.params);
    });
  if (user) return <Account nav={nav} />;
  return (
    <>
      <View style={card}>
        <Heading title={signup ? "Créer un compte citoyen" : "Connexion"} />
        <T color={grey}>
          Simulation universitaire. Utilisez uniquement des informations
          fictives.
        </T>
        {signup && <Field title="Nom complet" value={name} on={n} />}
        <Field title="Adresse e-mail" mail value={email} on={e} />
        <Field title="Mot de passe" secret value={password} on={p} />
        <Btn
          disabled={busy}
          title={signup ? "Créer mon compte" : "Se connecter"}
          on={submit}
          icon="arrow-right"
        />
        <Btn
          light
          title={
            signup ? "Déjà inscrit ? Se connecter" : "Créer un compte citoyen"
          }
          on={() => toggle(!signup)}
        />
      </View>
      {!signup && <Workshop nav={nav} params={params} />}
    </>
  );
}
export function Account({ nav }) {
  const { user, token, set, run, cases } = useApp();
  const logout = () =>
    run(async () => {
      await api("logout", token.current);
      token.current = "";
      await save("");
      set({ cases: [], slots: [] });
      nav.reset({ index: 0, routes: [{ name: "Accueil" }] });
    });
  return (
    <>
      <Heading title="Mon compte" />
      <View style={{ ...card, backgroundColor: "#064c43" }}>
        <T b color={gold}>
          {roles[user.role]} • DÉMO
        </T>
        <T b size={23} color="white">
          {user.name}
        </T>
        <T color="white">{user.email}</T>
        <T color="#d1eae2">Profil fictif · {refNo(user.id)}</T>
      </View>
      <Btn
        light
        icon="users"
        title="Rôles et permissions"
        on={() => nav.navigate("Rôles")}
      />
      {user.role === "citoyen" ? (
        <Btn title="Mon portefeuille" on={() => nav.navigate("Portefeuille")} />
      ) : (
        <Btn title="Pilotage" on={() => nav.navigate("Pilotage")} />
      )}
      <Btn
        light
        title={
          "Dossiers validés (" +
          cases.filter((c) => c.status === "Validé").length +
          ")"
        }
        on={() => nav.navigate("Suivi", { filter: "Validé" })}
      />
      <Verify />
      {user.local && <Workshop nav={nav} />}
      <Btn title="Se déconnecter" on={logout} icon="log-out" />
    </>
  );
}

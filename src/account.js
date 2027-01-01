import { View, usePrefs } from "./settings";
import { roles, demoAccounts, pilot } from "../workflow";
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
import services from "./services";
import { api, save } from "./client";
export function Login({ params, nav }) {
  const { token, run, refresh, busy, user } = useApp();
  const [signup, toggle] = useState(false),
    [name, n] = useState(""),
    [email, e] = useState(""),
    [password, p] = useState("");
  const submit = (demoRole) =>
    run(async () => {
      const result = await api("login", "", {
        email: demoRole ? demoAccounts[demoRole] + "@watani.test" : email,
        password: demoRole ? "Watani26!" : password,
        name: signup ? name : undefined,
      });
      await save(result.token);
      token.current = result.token;
      const data = await refresh();
      nav.reset({ index: 0, routes: [{ name: "Accueil" }] });
      if (
        params.next &&
        data.user.role === "citoyen" &&
        (!data.user.casaDemo ||
          !params.params?.area ||
          params.params.area === pilot)
      )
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
          on={() => submit()}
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
      {!signup && (
        <View style={{ ...card, gap: 10 }}>
          <T b size={19}>
            Casablanca · Comptes connectés
          </T>
          <T color={grey} size={14}>
            Choisissez un profil pour vous connecter au serveur de
            démonstration. Les huit comptes partagent les dossiers de Casablanca
            selon leurs droits.
          </T>
          {Object.entries(demoAccounts).map(([role, id]) => (
            <Tap
              key={role}
              label={"Se connecter · " + roles[role]}
              disabled={busy}
              on={() => submit(role)}
              style={{
                ...row,
                paddingVertical: 9,
                borderTopWidth: 1,
                borderTopColor: "#dce7e3",
              }}
            >
              <View style={{ flex: 1 }}>
                <T b>{roles[role]}</T>
                <T color={grey} size={13}>
                  {id + "@watani.test"}
                </T>
              </View>
              <I n="log-in" s={18} />
            </Tap>
          ))}
        </View>
      )}
      {!signup && <Workshop nav={nav} params={params} />}
    </>
  );
}
export function Account({ nav }) {
  const { user, token, set, run, cases } = useApp();
  const logout = () =>
    run(async () => {
      await api("logout", token.current, {});
      token.current = "";
      await save("");
      set({ cases: [] });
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
        <T color="#d1eae2">
          {user.casaDemo
            ? "Casablanca · " +
              (user.local ? "Sur cet appareil" : "Serveur partagé")
            : "Profil fictif · " + refNo(user.id)}
        </T>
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

import { View, usePrefs } from "./settings";
import { roles, scopes } from "../workflow";
import React, { useState } from "react";
import {} from "react-native";
import { useApp } from "./session";
import { T, Btn, card, grey } from "./ui";
import places from "../data/places.json";
import { casa } from "./casablanca";
import { api, save } from "./client";
export function regionFor(role) {
  return ["commune", "chef"].includes(role)
    ? casa
    : role === "province"
      ? casa.slice(0, 6)
      : ["responsable", "technicien"].includes(role)
        ? "06"
        : "";
}

export function useCasa(nav) {
  const { token, run, refresh, user } = useApp();
  return (role) =>
    run(async () => {
      if (user && !user.casaDemo) return;
      const session = "local:" + role + ":" + regionFor(role) + ":casa";
      await save(session);
      token.current = session;
      await refresh();
      const routes = [{ name: "Accueil" }];
      if (role === "responsable")
        routes.push({ name: "Carte", params: { area: casa, activity: true } });
      nav.reset({ index: routes.length - 1, routes });
    });
}
export function StartCasa({ nav }) {
  const enter = useCasa(nav);
  return (
    <View style={card}>
      <T b size={18}>
        Casablanca · 6 cas fictifs
      </T>
      <T color={grey}>
        Explorez les signalements par quartier, puis changez de rôle pour suivre
        une intervention.
      </T>
      <Btn
        icon="map-pin"
        title="Démo Casablanca"
        on={() => enter("responsable")}
      />
      <Btn
        light
        title="Rôles et permissions"
        icon="users"
        on={() => nav.navigate("Rôles")}
      />
    </View>
  );
}
export function Workshop({ nav, params = {} }) {
  const { token, run, refresh, user, cases } = useApp();
  const [show, expand] = useState(false);
  const [confirm, ask] = useState(false);
  const demo = user?.casaDemo;
  const change = (role, region = "") =>
    run(async () => {
      token.current = "local:" + role + ":" + region + (demo ? ":casa" : "");
      await save(token.current);
      await refresh();
      nav.reset({ index: 0, routes: [{ name: "Accueil" }] });
      if (params.next && role === "citoyen")
        nav.navigate(params.next, params.params);
    });
  const region = demo
    ? "06"
    : cases.find((c) => c.area && c.status === "Affecté")?.area.slice(0, 2);
  return (
    <View style={card}>
      <T b size={19}>
        {demo ? "Démo Casablanca" : "Simulation hors ligne"}
      </T>
      <T size={14} color={grey}>
        Testez les différents rôles sur ce téléphone. Les dossiers fictifs
        restent sur l’appareil, séparés du serveur.
      </T>
      {demo && (
        <>
          <Btn
            title="Carte de Casablanca"
            on={() =>
              nav.navigate("Carte", {
                area: casa,
                activity: user.role !== "national",
              })
            }
          />
          {confirm ? (
            <>
              <T>
                Les modifications et les nouveaux dossiers de cette démo seront
                effacés.
              </T>
              <Btn
                title="Restaurer les six cas"
                on={() =>
                  run(async () => {
                    await api("restart-casa", token.current, {});
                    await refresh();
                    ask(false);
                    nav.reset({ index: 0, routes: [{ name: "Accueil" }] });
                  })
                }
              />
              <Btn light title="Annuler" on={() => ask(false)} />
            </>
          ) : (
            <Btn light title="Recommencer la démo" on={() => ask(true)} />
          )}
        </>
      )}
      {user?.role !== "citoyen" && (
        <Btn light title="Citoyen" icon="user" on={() => change("citoyen")} />
      )}
      {user?.role !== "agent" && (
        <Btn
          light
          title="Agent de coordination"
          icon="clipboard"
          on={() => change("agent")}
        />
      )}
      {Object.entries(
        demo
          ? { ...scopes, province: casa.slice(0, 6), commune: casa, chef: casa }
          : scopes,
      ).map(([role, k]) => (
        <Btn
          key={role}
          light
          title={roles[role] + (k ? " · " + places[k].name : "")}
          on={() => change(role, k || "")}
        />
      ))}
      {region && (
        <Btn
          title={"Équipe " + region + " · " + places[region].name}
          on={() => change("technicien", region)}
        />
      )}
      <Btn
        light
        title={show ? "Masquer les équipes" : "Équipes techniques"}
        icon="tool"
        on={() => expand(!show)}
      />
      <Btn
        light
        title="Responsables régionaux"
        icon="briefcase"
        on={() => expand(show === "chief" ? false : "chief")}
      />
      {show &&
        Object.keys(places)
          .filter((k) => k.length === 2 && (!demo || k === "06"))
          .sort()
          .map((k) => (
            <Btn
              light
              key={k}
              title={
                (show === "chief" ? "Responsable " : "Équipe ") +
                k +
                " · " +
                places[k].name
              }
              on={() =>
                change(show === "chief" ? "responsable" : "technicien", k)
              }
            />
          ))}
    </View>
  );
}

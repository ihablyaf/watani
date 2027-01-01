import { RoleGuide } from "./src/roleGuide";
import { City } from "./src/city";
import { useLive } from "./src/live";
import { Sites } from "./src/sites";
import { View, usePrefs } from "./src/settings";
import { Options, Inbox, Exercise } from "./src/hub";
import { SettingsProvider } from "./src/settings";
import { Guide, Wallet } from "./src/guide";
import { Board, Rural, Operations } from "./src/territory";
import { Atlas } from "./src/atlas";
import { Home, Catalogue } from "./src/catalogue";
import { Cases, Detail, Form } from "./src/dossiers";
import { Login, Account } from "./src/account";
import React, { useState, useEffect, useRef } from "react";
import {
  ScrollView,
  useWindowDimensions,
  ActivityIndicator,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { NavigationContainer, DefaultTheme } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import { T, I, Tap, Btn, green, grey, gold, row, iconBox } from "./src/ui";
import { api, read, save } from "./src/client";

const Stack = createNativeStackNavigator();
import { Context, useApp } from "./src/session";
const pages = {
  Accueil: Home,
  Rôles: RoleGuide,
  Implantation: Sites,
  Ville: City,
  Réglages: Options,
  Notifications: Inbox,
  Exercice: Exercise,
  Guide,
  Portefeuille: Wallet,
  Projets: Board,
  Rural,
  Pilotage: Operations,
  Services: Catalogue,
  Carte: Atlas,
  Suivi: Cases,
  Compte: Account,
  Demande: Form,
  Dossier: Detail,
  Connexion: Login,
};
export default function App() {
  return (
    <SettingsProvider>
      <Root />
    </SettingsProvider>
  );
}
function Root() {
  const { dark } = usePrefs();
  const [state, set] = useState({ cases: [], slots: [] }),
    [error, fail] = useState(""),
    [busy, lock] = useState(false),
    [ready, start] = useState(false);
  const token = useRef(""),
    pending = useRef(false);
  async function run(fn) {
    if (pending.current) return;
    pending.current = true;
    lock(true);
    fail("");
    try {
      await fn();
    } catch (e) {
      if (e.status === 401 && token.current) {
        token.current = "";
        set({ cases: [], slots: [] });
        await save("");
      }
      fail(e.message);
    } finally {
      pending.current = false;
      lock(false);
      start(true);
    }
  }
  async function refresh() {
    const data = await api("state", token.current);
    set(data);
    return data;
  }
  useEffect(() => {
    run(async () => {
      token.current = await read();
      if (token.current) await refresh();
    });
  }, []);
  const connection = useLive(state.user, token, pending, set, fail);
  const agent = !!state.user && state.user.role !== "citoyen";
  return (
    <SafeAreaProvider>
      <Context.Provider
        value={{
          ...state,
          ...connection,
          agent,
          token,
          error,
          fail,
          busy,
          run,
          refresh,
          set,
        }}
      >
        {!ready ? (
          <ActivityIndicator />
        ) : (
          <NavigationContainer
            theme={{
              ...DefaultTheme,
              colors: {
                ...DefaultTheme.colors,
                background: dark ? "#091e1c" : "#f7f8f3",
              },
            }}
          >
            <Stack.Navigator
              screenOptions={{ headerShown: false, animation: "fade" }}
            >
              {Object.keys(pages).map((name) => (
                <Stack.Screen key={name} name={name} component={Screen} />
              ))}
            </Stack.Navigator>
          </NavigationContainer>
        )}
      </Context.Provider>
    </SafeAreaProvider>
  );
}
function Screen({ navigation: nav, route }) {
  const { user, error, fail, busy, agent, run, refresh, token } = useApp();
  const { dark, lang } = usePrefs();
  const width = useWindowDimensions().width,
    small = width < 900;
  useEffect(
    () =>
      nav.addListener("focus", () => {
        if (
          token.current &&
          ["Suivi", "Accueil", "Dossier"].includes(route.name)
        )
          run(refresh);
      }),
    [nav],
  );
  const active = route.name,
    Body = pages[active],
    narrow = !["Accueil", "Carte", "Services", "Suivi"].includes(active);
  const go = (name, params = {}) => {
    fail("");
    if (
      ["Services", "Suivi", "Compte"].includes(name) &&
      nav.getState().routes.some((r) => r.name === name)
    )
      nav.popTo(name, params);
    else if (name === "Carte" && Object.keys(params).length)
      nav.push(name, params);
    else nav.navigate(name, params);
  };
  const home = () => {
    fail("");
    nav.popToTop();
  };
  function open(name, params = {}) {
    if (
      !user &&
      ![
        "Rôles",
        "Ville",
        "Implantation",
        "Réglages",
        "Exercice",
        "Services",
        "Carte",
        "Accueil",
        "Connexion",
        "Guide",
        "Rural",
        "Projets",
      ].includes(name)
    )
      go("Connexion", { next: name, params });
    else go(name, params);
  }
  const links = [
    ["Accueil", "home"],
    ...(agent ? [] : [["Services", "grid"]]),
    ["Carte", "map"],
    ["Suivi", "folder"],
    ["Compte", "user"],
  ];
  if (lang === 1) links.reverse();
  const menu = links.map(([name, icon]) => (
    <Tap
      key={name}
      on={() => (name === "Accueil" ? home() : open(name))}
      style={{
        ...row,
        flexDirection: small ? "column" : "row",
        gap: small ? 3 : 7,
        padding: small ? 4 : 10,
        flex: small ? 1 : undefined,
        borderRadius: 12,
        backgroundColor: active === name ? "#e6f4ee" : "transparent",
      }}
    >
      <I n={icon} s={small ? 20 : 17} c={active === name ? green : grey} />
      <T b size={small ? 11 : 14} color={active === name ? green : grey}>
        {name === "Suivi"
          ? small
            ? "Suivi"
            : agent
              ? "Demandes"
              : "Mes dossiers"
          : name}
      </T>
    </Tap>
  ));
  const wrap = {
    width: "100%",
    maxWidth: 1140,
    alignSelf: "center",
    paddingHorizontal: small ? 17 : 32,
  };
  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: dark ? "#091e1c" : "#f7f8f3" }}
    >
      <View
        style={{
          backgroundColor: "white",
          borderBottomWidth: 1,
          borderColor: "#dfebe5",
        }}
      >
        <View
          style={{
            ...wrap,
            ...row,
            justifyContent: "space-between",
            height: small ? 60 : 78,
          }}
        >
          <Tap on={home} style={row}>
            <View
              style={{
                ...iconBox,
                backgroundColor: green,
                width: 38,
                height: 38,
              }}
            >
              <T size={31} color={gold}>
                ۞
              </T>
            </View>
            <T b size={21} color="#064c43" style={{ letterSpacing: 2 }}>
              WATANI
            </T>
          </Tap>
          {!small && <View style={row}>{menu}</View>}
          <View style={{ ...row, gap: 5 }}>
            {user && (
              <Tap
                label="Notifications"
                style={{ padding: 7 }}
                on={() => open("Notifications")}
              >
                <I n="bell" s={19} />
              </Tap>
            )}
            <Tap
              label="Réglages"
              style={{ padding: 7 }}
              on={() => open("Réglages")}
            >
              <I n="sliders" s={19} />
            </Tap>
            {user ? (
              <Tap
                on={() => open("Compte")}
                style={{ ...iconBox, backgroundColor: "#ffedcc" }}
              >
                <T b>{user.name.slice(0, 2).toUpperCase()}</T>
              </Tap>
            ) : (
              <Btn title="Connexion" icon="log-in" on={() => go("Connexion")} />
            )}
          </View>
        </View>
      </View>
      {user?.local && (
        <Tap
          style={{
            backgroundColor: "#fff2d6",
            alignItems: "center",
            padding: 5,
          }}
          on={() => open("Compte")}
        >
          <T b size={12}>
            Simulation locale · {user.role} · Changer
          </T>
        </Tap>
      )}
      {busy && <ActivityIndicator color={green} />}
      {!!error && (
        <Tap
          on={() => fail("")}
          style={{ padding: 14, backgroundColor: "#ffe6df" }}
        >
          <T color="#982f21">{error} ×</T>
        </Tap>
      )}
      {active === "Carte" ? (
        <View
          style={{
            ...wrap,
            flex: 1,
            paddingHorizontal: small ? 10 : 32,
            paddingVertical: 10,
          }}
        >
          <Atlas
            {...{ small, go, home, open, nav, params: route.params || {} }}
          />
        </View>
      ) : (
        <ScrollView
          key={active}
          contentContainerStyle={{
            ...wrap,
            maxWidth: narrow ? 695 : 1140,
            paddingTop: small ? 18 : 32,
            paddingBottom: 42,
            gap: 20,
          }}
          keyboardShouldPersistTaps="handled"
        >
          {narrow && (
            <Tap
              style={row}
              on={() => {
                fail("");
                nav.canGoBack() ? nav.goBack() : home();
              }}
            >
              <I n="arrow-left" />
              <T b color={green}>
                Retour
              </T>
            </Tap>
          )}
          {!user &&
          narrow &&
          ![
            "Rôles",
            "Ville",
            "Implantation",
            "Réglages",
            "Exercice",
            "Connexion",
            "Rural",
            "Guide",
            "Projets",
          ].includes(active) ? (
            <Btn title="Se connecter" on={() => go("Connexion")} />
          ) : (
            <Body
              {...{ small, go, home, open, nav, params: route.params || {} }}
            />
          )}
          <T
            size={12}
            color={grey}
            style={{ textAlign: "center", marginTop: 10 }}
          >
            WATANI · Projet étudiant indépendant · Données fictives
          </T>
        </ScrollView>
      )}
      {small && (
        <View style={{ ...row, gap: 1, padding: 5, backgroundColor: "white" }}>
          {menu}
        </View>
      )}
    </SafeAreaView>
  );
}

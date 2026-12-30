import React, { useMemo, useState, useEffect } from "react";
import {
  View,
  useWindowDimensions,
  TextInput,
  Keyboard,
  ScrollView,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import places from "../data/places.json";
import villages from "../data/villages.json";
import shapes from "../data/shapes.json";
import { mapDocument } from "./mapDocument";
import MapFrame from "./MapFrame";
import { useApp } from "./session";
import { Tap, T, I, Btn, card, row, green, ink, grey } from "./ui";

const normalize = (s) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f\u064b-\u065f\s'’.-]/g, "")
    .replace(/[إأآ]/g, "ا");
const parent = (k) => (k.length > 6 ? k.slice(0, 6) : k.slice(0, -4));
const units = Object.keys(places).sort();
const index = units.map((k) => [
  k,
  normalize(places[k].name + " " + places[k].ar),
]);
const names = {
  region: "Région",
  province: "Province",
  prefecture: "Préfecture",
  rural: "Commune rurale",
  urban: "Commune urbaine",
};
const count = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
export function locationText(area, village) {
  if (!places[area]) return "";
  const douar = villages[area]?.find((v) => v[2] === village);
  return [douar?.[0], places[area].name, places[area.slice(0, 2)].name]
    .filter(Boolean)
    .join(" · ");
}
export function Atlas({ open, nav, params, small }) {
  const { user, agent, cases } = useApp(),
    { height } = useWindowDimensions();
  const [area, choose] = useState(params.area || ""),
    [village, selectVillage] = useState(null),
    [query, search] = useState(""),
    [max, limit] = useState(12),
    [saved, star] = useState("");
  const local = area.length > 6,
    entry = places[area],
    province = area.slice(0, 6),
    region = area.slice(0, 2);
  const key = "favorite-" + (user?.id ?? "guest");
  useEffect(() => {
    AsyncStorage.getItem(key)
      .then((v) => star(places[v] ? v : ""))
      .catch(() => {});
  }, [key]);
  const children = useMemo(
    () => units.filter((k) => parent(k) === area),
    [area],
  );
  const mapIds = useMemo(
    () => (local ? (shapes[area] ? [area] : [province]) : children),
    [area, children],
  );
  const html = useMemo(() => mapDocument(mapIds), [mapIds]);
  const q = normalize(query);
  const options = useMemo(() => {
    if (!q)
      return local
        ? (villages[area] || []).map((v) => [area, v])
        : children.map((k) => [k]);
    const list = index
      .filter(([k, n]) => n.includes(q) || k === query)
      .map(([k]) => [k]);
    if (/[\u0600-\u06ff]/.test(q))
      for (const [k, rows] of Object.entries(villages)) {
        for (const v of rows)
          if (normalize(v[0]).includes(q)) list.push([k, v]);
      }
    return list;
  }, [area, q, children]);
  const pick = (k, v = null) => {
    if (k && !places[k]) return;
    choose(k);
    selectVillage(v);
    search("");
    limit(12);
    Keyboard.dismiss();
  };
  const submit = (kind) =>
    open("Demande", { kind, area, village: village?.[2] || null });
  const target = area ? cases.filter((c) => c.area?.startsWith(area)) : cases;
  const info = (
    <View style={{ gap: 12 }}>
      <View style={{ ...row, justifyContent: "space-between" }}>
        <View style={{ flex: 1 }}>
          <T b size={22}>
            {village?.[0] || entry?.name || "Maroc"}
          </T>
          <T color={grey} size={14}>
            {village
              ? entry.name + " · " + village[1]
              : entry
                ? names[entry.type] + "  ·  " + entry.ar
                : "12 régions  ·  75 provinces et préfectures"}
          </T>
        </View>
        {local && (
          <Tap
            label="Commune favorite"
            style={{ padding: 12 }}
            on={async () => {
              const val = saved === area ? "" : area;
              await AsyncStorage.setItem(key, val);
              star(val);
            }}
          >
            <I
              n={saved === area ? "check-circle" : "star"}
              c={saved === area ? green : "#b96d16"}
              s={24}
            />
          </Tap>
        )}
      </View>
      {!village && (
        <View style={{ ...row, flexWrap: "wrap" }}>
          <T b color={green}>
            {entry ? count(entry.pop) + " habitants" : "1 503 communes"}
          </T>
          <T color={grey}>·</T>
          <T color={grey}>
            {!area
              ? "33 189 douars"
              : local
                ? (villages[area]?.length || 0) + " douars répertoriés"
                : children.length +
                  (region === area ? " provinces / préfectures" : " communes")}
          </T>
        </View>
      )}
      {!!village && (
        <T size={13} color={grey}>
          Le tracé représente la commune. Le douar n’est pas géolocalisé.
        </T>
      )}
      {local && !shapes[area] && (
        <T color={grey}>
          Contour communal indisponible. Affichage de la province.
        </T>
      )}
      {local && !agent && (
        <>
          <Btn
            title={
              params.kind != null
                ? "Choisir cette commune"
                : "Signaler un problème"
            }
            icon="map-pin"
            on={() =>
              params.kind != null
                ? nav.popTo("Demande", {
                    kind: params.kind,
                    area,
                    village: village?.[2] || null,
                  })
                : submit(2)
            }
          />
          {params.kind == null && (
            <View style={row}>
              <View style={{ flex: 1 }}>
                <Btn light title="Rendez-vous" on={() => submit(6)} />
              </View>
              <View style={{ flex: 1 }}>
                <Btn light title="Proposer" on={() => submit(5)} />
              </View>
            </View>
          )}
        </>
      )}
      {!!user && !!target.length && (
        <Btn
          light
          title={"Dossiers du territoire (" + target.length + ")"}
          icon="folder"
          on={() => open("Suivi", { area })}
        />
      )}
      {!area && !!saved && (
        <Btn
          light
          title={places[saved].name}
          icon="star"
          on={() => pick(saved)}
        />
      )}
    </View>
  );
  const list = (
    <View style={{ gap: 8 }}>
      <T b size={16}>
        {q
          ? "Résultats (" + options.length + ")"
          : local
            ? "Douars"
            : area
              ? "Choisir un territoire"
              : "Les 12 régions"}
      </T>
      {!options.length && (
        <T color={grey}>
          {q
            ? "Aucun résultat. Essayez un nom en arabe ou en français."
            : "Aucun douar répertorié pour cette commune."}
        </T>
      )}
      {options.slice(0, max).map(([k, v]) => (
        <Tap
          key={v?.[2] || k}
          style={{
            ...row,
            paddingVertical: 10,
            borderBottomWidth: 1,
            borderColor: "#e1ebe6",
          }}
          on={() => pick(k, v)}
        >
          <View
            style={{
              backgroundColor: "#e0f2ea",
              minWidth: 35,
              height: 35,
              borderRadius: 12,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {k.length === 2 ? (
              <T size={13} b color={green}>
                {k}
              </T>
            ) : (
              <I n={v ? "home" : "map-pin"} s={17} />
            )}
          </View>
          <View style={{ flex: 1 }}>
            <T b>{v?.[0] || places[k].name}</T>
            <T color={grey} size={13}>
              {v
                ? places[k].name +
                  " · " +
                  v[1] +
                  " · " +
                  places[k.slice(0, 2)].name
                : places[k].ar +
                  "  ·  " +
                  (q && k.length > 2
                    ? places[parent(k)].name
                    : count(places[k].pop) + " hab.")}
            </T>
          </View>
          <I n="chevron-right" s={17} />
        </Tap>
      ))}
      {options.length > max && (
        <Btn title="Afficher la suite" light on={() => limit(max + 20)} />
      )}
      <T color={grey} size={11}>
        HCP · RGPH 2024 via Morocco Communes (CC BY 4.0). Limites indicatives ©
        contributeurs OpenStreetMap (ODbL). Relief amplifié · Mapzen, USGS et
        NOAA. Les noms des douars sont disponibles en arabe.
      </T>
    </View>
  );
  return (
    <View style={{ flex: 1, gap: 10 }}>
      <View
        style={{
          ...row,
          backgroundColor: "white",
          borderRadius: 16,
          paddingHorizontal: 14,
          minHeight: 46,
          borderWidth: 1,
          borderColor: "#d7e6df",
        }}
      >
        <I n="search" />
        <TextInput
          accessibilityLabel="Rechercher un territoire"
          placeholder="Ville, commune ou دوار…"
          placeholderTextColor={grey}
          value={query}
          onChangeText={(v) => {
            search(v);
            limit(12);
          }}
          style={{ flex: 1, fontSize: 16, color: ink, paddingVertical: 11 }}
        />
        {!!query && (
          <Tap label="Effacer" on={() => search("")}>
            <I n="x" />
          </Tap>
        )}
      </View>
      {q ? (
        <ScrollView keyboardShouldPersistTaps="handled">{list}</ScrollView>
      ) : (
        <>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ flexGrow: 0, flexShrink: 0 }}
            contentContainerStyle={{ ...row, minHeight: 36 }}
          >
            {["", region, province, area]
              .filter((x, i, a) => a.indexOf(x) === i)
              .map((k) => (
                <Tap
                  key={"path" + k}
                  style={{ ...row, paddingVertical: 7 }}
                  on={() => pick(k)}
                >
                  <T size={14} color={green} b>
                    {k ? places[k].name : "Maroc"}
                  </T>
                  {k !== area && <I n="chevron-right" s={14} />}
                </Tap>
              ))}
          </ScrollView>
          <View
            style={{
              flex: 1,
              flexDirection: small ? "column" : "row",
              gap: 12,
              minHeight: 0,
            }}
          >
            <View
              style={{
                flex: small ? undefined : 1.45,
                height: small
                  ? Math.max(130, Math.min(height * 0.415, height - 455))
                  : undefined,
                borderRadius: 21,
                overflow: "hidden",
                backgroundColor: "#d1ece7",
              }}
            >
              <MapFrame
                html={html}
                onPick={(k) => {
                  if (mapIds.includes(k) && !local) pick(k);
                }}
              />
            </View>
            <ScrollView
              key={area + (village?.[2] || "")}
              style={{ flex: 1, backgroundColor: "white", borderRadius: 18 }}
              contentContainerStyle={{ padding: 16, gap: 18 }}
              keyboardShouldPersistTaps="handled"
            >
              {info}
              {list}
            </ScrollView>
          </View>
        </>
      )}
    </View>
  );
}

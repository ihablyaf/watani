import { View, usePrefs } from "./settings";
import React, { useMemo, useState } from "react";
import { Image, Platform } from "react-native";
import * as Picker from "expo-image-picker";
import { manipulateAsync, SaveFormat } from "expo-image-manipulator";
import qr from "qrcode-generator";
import { fromByteArray } from "base64-js";
import UPNG from "upng-js";
import { T, Btn, Field, grey, green, card, row } from "./ui";
import { api } from "./client";
import { useApp, refNo } from "./session";
import { photoOK } from "../workflow";
export function Proof({ photo }) {
  return photo ? (
    <Image
      source={{ uri: photo }}
      accessibilityLabel="Photo du dossier"
      style={{
        width: "100%",
        height: 185,
        borderRadius: 14,
        backgroundColor: "#e8f1ea",
      }}
      resizeMode="contain"
    />
  ) : null;
}
export function Attach({ photo, set }) {
  const { run } = useApp();
  const choose = (camera) =>
    run(async () => {
      if (camera && !(await Picker.requestCameraPermissionsAsync()).granted)
        throw Error("Accès à la caméra refusé.");
      const pick = camera
        ? Picker.launchCameraAsync
        : Picker.launchImageLibraryAsync;
      const result = await pick({
        mediaTypes: ["images"],
        exif: false,
        quality: 0.85,
      });
      if (result.canceled) return;
      const a = result.assets[0];
      const out = await manipulateAsync(
        a.uri,
        [{ resize: a.width >= a.height ? { width: 640 } : { height: 640 } }],
        { compress: 0.55, format: SaveFormat.JPEG, base64: true },
      );
      const jpg = "data:image/jpeg;base64," + out.base64;
      if (!photoOK(jpg)) throw Error("Choisissez une photo plus simple.");
      set(jpg);
    });
  return (
    <View style={{ gap: 8 }}>
      <Proof photo={photo} />
      <T size={13} color={grey}>
        Facultatif · image fictive sans visage, document ni plaque visible. La
        photo sera jointe au dossier.
      </T>
      {photo ? (
        <Btn light title="Retirer la photo" on={() => set(null)} />
      ) : (
        <>
          <Btn
            light
            title="Joindre une photo"
            icon="image"
            on={() => choose(false)}
          />
          {Platform.OS !== "web" && (
            <Btn
              light
              title="Prendre une photo"
              icon="camera"
              on={() => choose(true)}
            />
          )}
        </>
      )}
    </View>
  );
}
function png(value) {
  const q = qr(0, "M");
  q.addData(value);
  q.make();
  const n = q.getModuleCount(),
    w = (n + 8) * 4,
    buf = new Uint8Array(w * w * 4).fill(255);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++)
      if (q.isDark(y, x))
        for (let i = 0; i < 4; i++)
          for (let j = 0; j < 4; j++) {
            const p = 4 * ((4 * y + 16 + i) * w + 4 * x + 16 + j);
            buf[p] = 5;
            buf[p + 1] = 48;
            buf[p + 2] = 42;
          }
  return (
    "data:image/png;base64," +
    fromByteArray(new Uint8Array(UPNG.encode([buf.buffer], w, w, 0)))
  );
}
export function Receipt({ code }) {
  const [show, toggle] = useState(false);
  const uri = useMemo(() => (show ? png(code) : ""), [show, code]);
  return (
    <>
      <Btn
        title={show ? "Masquer le code" : "Afficher le QR du reçu"}
        light
        on={() => toggle(!show)}
      />
      {show && (
        <>
          <Image
            style={{ height: 180, width: 180, alignSelf: "center" }}
            source={{ uri }}
          />
          <T size={12} color={grey}>
            Toute personne connectée ayant ce code peut lire la référence et le
            statut de ce dépôt fictif.
          </T>
          <Field title="Code à copier" value={code} on={() => {}} />
        </>
      )}
    </>
  );
}
export function Verify() {
  const { token, run, user } = useApp();
  const [code, edit] = useState(""),
    [result, update] = useState(null);
  if (user.local) return null;
  return (
    <View style={card}>
      <T b>Contrôle d’un récépissé fictif</T>
      <Field
        title="Code lu par le téléphone"
        value={code}
        on={(v) => {
          edit(v);
          update(null);
        }}
      />
      <Btn
        title="Vérifier le dépôt"
        on={() =>
          run(async () =>
            update(
              await api("verify", token.current, {
                code: code.trim().toLowerCase(),
              }),
            ),
          )
        }
      />
      {result && (
        <T color={green} b>
          {refNo(result.id)} · {result.status}
        </T>
      )}
    </View>
  );
}
export function Samples() {
  const [kind, change] = useState("Identité");
  return (
    <View style={card}>
      <T b size={19}>
        Cartes de démonstration
      </T>
      <View style={{ ...row, flexWrap: "wrap" }}>
        {["Identité", "Permis", "Véhicule", "Étudiant", "Assurance"].map(
          (v) => (
            <Btn key={v} title={v} light={kind !== v} on={() => change(v)} />
          ),
        )}
      </View>
      <View
        style={{
          padding: 17,
          backgroundColor: "#f9edce",
          gap: 10,
          borderRadius: 16,
        }}
      >
        <T b color="#824b14">
          SPÉCIMEN · {kind.toUpperCase()}
        </T>
        <T b size={21}>
          Profil de démonstration
        </T>
        <T>Sans valeur administrative · exercice</T>
      </View>
    </View>
  );
}

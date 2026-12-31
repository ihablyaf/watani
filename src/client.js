import { simulate } from "./local";
import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";
import Constants from "expo-constants";
const web = Platform.OS === "web";
export const base =
  process.env.EXPO_PUBLIC_API_URL ||
  (web && !["8081", "8082", "19006"].includes(location.port)
    ? ""
    : "http://" +
      (web
        ? location.hostname
        : Constants.expoConfig?.hostUri?.split(":")[0] || "127.0.0.1") +
      ":4200");
export const read = () =>
  web ? sessionStorage.getItem("session") : SecureStore.getItemAsync("session");
export const save = (t) =>
  web
    ? sessionStorage.setItem("session", t)
    : SecureStore.setItemAsync("session", t);
export async function api(path, token, body, method = body ? "POST" : "GET") {
  if (token?.startsWith("local:")) return simulate(path, token, body);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);
  try {
    const resp = await fetch(base + "/api/" + path, {
      method,
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const data = await resp.json();
    if (!resp.ok)
      throw Object.assign(new Error(data.message), { status: resp.status });
    return data;
  } catch (e) {
    if (e.status) throw e;
    throw Object.assign(
      new Error(
        "Serveur inaccessible. Vérifiez votre connexion puis réessayez.",
      ),
      { network: true },
    );
  } finally {
    clearTimeout(timer);
  }
}

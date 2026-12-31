import { useState, useEffect, useRef } from "react";
import { Platform, AppState } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { api, base } from "./client";
export const requestId = () =>
  Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 12);
const key = (user) => "watani-outbox-" + user.id;
async function load(user) {
  return JSON.parse((await AsyncStorage.getItem(key(user))) || "[]");
}
export function useLive(user, token, pending, set, fail) {
  const [link, status] = useState("Connexion"),
    [outbox, list] = useState([]);
  const flushing = useRef(false);
  const wake = useRef(null);
  const save = async (items, u = user) => {
    await AsyncStorage.setItem(key(u), JSON.stringify(items));
    if (user?.id === u.id) list(items);
  };
  const send = async (path, body, method = "POST") => {
    try {
      return await api(path, token.current, body, method);
    } catch (e) {
      if (e.status || user.local || !e.network || flushing.current) throw e;
      const q = await load(user);
      const id = body.request || path;
      const item = { id, path, body, method };
      if (q.some((x) => x.id === id))
        throw Error("Déjà en attente. Consultez la file sur l’accueil.");
      await save([...q, item]);
      return { queued: true };
    }
  };
  useEffect(() => {
    let stopped = false,
      timer,
      ws,
      again = false,
      retry;
    const auth = token.current;
    list([]);
    if (!user || user.local) {
      status("Simulation locale");
      return;
    }
    const valid = () => !stopped && token.current === auth;
    const update = async () => {
      if (!valid()) return;
      if (pending.current || flushing.current) {
        again = true;
        clearTimeout(retry);
        retry = setTimeout(update, 1100);
        return;
      }
      again = false;
      flushing.current = true;
      try {
        const q = await load(user);
        let changed = false;
        for (const item of [...q]) {
          if (!valid() || pending.current || item.conflict) continue;
          try {
            await api(item.path, auth, item.body, item.method);
            q.splice(q.indexOf(item), 1);
            changed = true;
          } catch (e) {
            if (!e.status || e.status === 401) throw e;
            item.conflict = e.message;
            changed = true;
          }
          if (changed) await AsyncStorage.setItem(key(user), JSON.stringify(q));
        }
        if (valid()) list(q);
        const latest = await api("state", auth);
        if (valid() && !pending.current) set(latest);
      } catch (e) {
        if (valid() && e.status === 401)
          fail("Session expirée. Reconnectez-vous.");
      } finally {
        flushing.current = false;
        if (again && valid()) {
          clearTimeout(retry);
          retry = setTimeout(update, 600);
        }
      }
    };
    load(user)
      .then((q) => {
        if (valid()) list(q);
      })
      .catch(() => {});
    const connect = () => {
      if (!valid()) return;
      const url = (base || globalThis.location.origin).replace(/^http/, "ws");
      ws = new WebSocket(url + "/api/live");
      ws.onopen = () => {
        if (valid()) ws.send(auth);
      };
      ws.onmessage = () => {
        if (valid()) {
          status("En direct");
          update();
        }
      };
      ws.onerror = () => {};
      ws.onclose = (e) => {
        if (!valid()) return;
        status(e.code === 1008 ? "Session expirée" : "Reconnexion");
        if (e.code !== 1008) timer = setTimeout(connect, 4500);
      };
    };
    status("Connexion");
    connect();
    wake.current = update;
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active") update();
    });
    const tick = setInterval(() => {
      if (valid() && AppState.currentState !== "background") update();
    }, 60000);
    return () => {
      wake.current = null;
      stopped = true;
      clearInterval(tick);
      clearTimeout(timer);
      clearTimeout(retry);
      sub.remove();
      ws?.close();
    };
  }, [user?.id, user?.local]);
  useEffect(() => {
    if (!outbox.some((x) => !x.conflict)) return;
    const retry = setInterval(() => {
      if (AppState.currentState !== "background") wake.current?.();
    }, 8000);
    return () => clearInterval(retry);
  }, [outbox]);
  return {
    link,
    outbox,
    send,
    discard: async (id) => {
      if (flushing.current) throw Error("Synchronisation en cours.");
      await save((await load(user)).filter((x) => x.id !== id));
    },
  };
}

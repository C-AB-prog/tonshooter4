import { create } from "zustand";
import { apiFetch, ApiUser } from "../lib/api";

type State = {
  initData: string | null;
  user: ApiUser | null;
  error: string | null;
  inFlight: boolean;

  login: () => Promise<void>;
  refresh: () => Promise<void>;
  logout: () => void;
};

function getInitData(): string {
  const w: any = window as any;
  const tg = w?.Telegram?.WebApp;
  const initData = tg?.initData;
  // dev-режим: можно руками поставить localStorage tonshooter_dev_init=dev
  const dev = localStorage.getItem("tonshooter_dev_init");
  return initData && initData.length ? initData : dev === "dev" ? "dev" : "";
}

export const useSession = create<State>((set, get) => ({
  initData: getInitData() || null,
  user: null,
  error: null,
  inFlight: false,

  logout: () => {
    set({ initData: null, user: null, error: null, inFlight: false });
  },

  login: async () => {
    set({ inFlight: true, error: null });
    try {
      const initData = getInitData();
      if (!initData) {
        set({ inFlight: false, error: "no_init_data" });
        return;
      }

      set({ initData, inFlight: false, error: null });
      await get().refresh();
    } catch (e: any) {
      set({ inFlight: false, error: e?.code ?? "login_failed" });
      get().logout();
    }
  },

  refresh: async () => {
    const initData = get().initData;
    if (!initData) return;

    set({ inFlight: true, error: null });

    try {
      const r = await apiFetch<{ user: ApiUser }>("/api/user/profile", { initData });
      set({ user: r.user, inFlight: false, error: null });
    } catch (e: any) {
      console.error("[session.refresh] failed:", e);
      set({ inFlight: false, error: e?.code ?? "profile_load_failed" });
      // Не выходим при ошибке профиля, даем шанс повторить
    }
  },
}));

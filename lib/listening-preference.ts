"use client";

import { useSyncExternalStore } from "react";

const STORAGE_KEY = "lingo-skip-listening";
const CHANGE_EVENT = "lingo-listening-preference";

const getSnapshot = () => {
  try {
    return localStorage.getItem(STORAGE_KEY) === "true";
  } catch {
    return false;
  }
};

const subscribe = (callback: () => void) => {
  window.addEventListener(CHANGE_EVENT, callback);
  return () => window.removeEventListener(CHANGE_EVENT, callback);
};

export const useSkipListening = () =>
  useSyncExternalStore(subscribe, getSnapshot, () => false);

export const setSkipListening = (value: boolean) => {
  try {
    localStorage.setItem(STORAGE_KEY, String(value));
    window.dispatchEvent(new Event(CHANGE_EVENT));
    return true;
  } catch {
    return false;
  }
};

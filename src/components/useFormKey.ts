"use client";
import { useRef } from "react";

/**
 * React 19, action sonrası formu sıfırlar; <select defaultValue> ise eski değerine dönmez.
 * Her yeni sonuçta formu yeniden bağlamak (remount) için değişen bir anahtar üretir,
 * böylece kullanıcının girdiği değerler defaultValue üzerinden geri yüklenir.
 */
export function useFormKey(state: unknown): number {
  const last = useRef<unknown>(undefined);
  const n = useRef(0);
  if (state !== last.current) {
    last.current = state;
    n.current += 1;
  }
  return n.current;
}

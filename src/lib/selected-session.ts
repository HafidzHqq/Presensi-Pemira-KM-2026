/**
 * Sesi yang sedang dipilih di dasbor, disimpan di localStorage supaya
 * halaman monitor (tab lain di browser yang sama) ikut menampilkan sesi itu.
 */
export const SELECTED_SESSION_KEY = "absen:selectedSessionId";
export const SELECTED_SESSION_EVENT = "absen:selected-session";

export function getSelectedSessionId(): string {
  try {
    return window.localStorage.getItem(SELECTED_SESSION_KEY) || "";
  } catch {
    return "";
  }
}

export function setSelectedSessionId(id: string | null | undefined): void {
  try {
    if (id) window.localStorage.setItem(SELECTED_SESSION_KEY, id);
    else window.localStorage.removeItem(SELECTED_SESSION_KEY);
  } catch {
    // localStorage bisa diblokir (mode privat); abaikan.
  }
  // Event `storage` hanya terkirim ke tab lain, jadi beri tahu tab ini juga.
  window.dispatchEvent(new CustomEvent(SELECTED_SESSION_EVENT, { detail: id || "" }));
}

/** Panggil `onChange` setiap kali sesi terpilih berubah (tab ini maupun tab lain). */
export function subscribeSelectedSession(onChange: (id: string) => void): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key === SELECTED_SESSION_KEY) onChange(e.newValue || "");
  };
  const onLocal = (e: Event) => onChange((e as CustomEvent<string>).detail || "");
  window.addEventListener("storage", onStorage);
  window.addEventListener(SELECTED_SESSION_EVENT, onLocal);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(SELECTED_SESSION_EVENT, onLocal);
  };
}

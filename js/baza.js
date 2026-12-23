// Połączenie z Firebase. Bez uzupełnionej konfiguracji strona pokazuje same wpisy startowe.
import { firebaseConfig } from "./konfiguracja.js";
import { polaczWpisy } from "./wspolne.js";

const CDN = "https://www.gstatic.com/firebasejs/13.5.1/";
// Lokalne testy: http://localhost:PORT/?emulator
const emulator = ["localhost", "127.0.0.1"].includes(location.hostname) && new URLSearchParams(location.search).has("emulator");
const konfiguracja = emulator ? { apiKey: "demo", projectId: "demo-slodkosci" } : firebaseConfig;
export const skonfigurowana = Boolean(konfiguracja.apiKey && konfiguracja.projectId);

let polaczenie;
function polacz() {
  return (polaczenie ??= (async () => {
    const [{ initializeApp }, fs] = await Promise.all([import(CDN + "firebase-app.js"), import(CDN + "firebase-firestore-lite.js")]);
    const app = initializeApp(konfiguracja);
    const db = fs.getFirestore(app);
    if (emulator) fs.connectFirestoreEmulator(db, "127.0.0.1", 8080);
    return { app, db, fs };
  })());
}

let logowanie;
function polaczLogowanie() {
  return (logowanie ??= (async () => {
    const [{ app }, a] = await Promise.all([polacz(), import(CDN + "firebase-auth.js")]);
    const auth = a.getAuth(app);
    auth.languageCode = "pl";
    if (emulator) a.connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
    return { auth, a };
  })());
}

export async function wczytajStartowe() {
  const r = await fetch("dane/startowe.json");
  if (!r.ok) throw new Error("startowe.json: " + r.status);
  return r.json();
}

/** Zwraca { wpisy, blad }. Przy awarii bazy zostają wpisy startowe. */
export async function wczytajWpisy() {
  const startowe = await wczytajStartowe();
  if (!skonfigurowana) return { wpisy: startowe, blad: null };
  try {
    const { db, fs } = await polacz();
    const [w, u] = await Promise.all([fs.getDocs(fs.collection(db, "wpisy")), fs.getDocs(fs.collection(db, "ukryte"))]);
    const zBazy = w.docs.map((d) => ({ id: d.id, zBazy: true, ...d.data(), czas: d.data().utworzono?.toMillis() ?? 0 }));
    return { wpisy: polaczWpisy(zBazy, startowe, u.docs.map((d) => d.id)), blad: null };
  } catch (blad) {
    console.error(blad);
    return { wpisy: startowe, blad };
  }
}

const adresy = new Map();
/** rozmiar: "m" miniatura, "1" główne, "2" drugie zdjęcie */
export function adresZdjecia(wpis, rozmiar) {
  if (!wpis.zBazy) return Promise.resolve(rozmiar === "m" ? wpis.zdjecie.replace(".webp", "-m.webp") : wpis.zdjecie);
  const id = `${wpis.id}_${rozmiar}`;
  if (!adresy.has(id)) {
    const p = (async () => {
      const { db, fs } = await polacz();
      const d = await fs.getDoc(fs.doc(db, "zdjecia", id));
      if (!d.exists()) throw new Error("Brak zdjęcia " + id);
      return URL.createObjectURL(new Blob([d.data().dane.toUint8Array()], { type: "image/jpeg" }));
    })();
    p.catch(() => adresy.delete(id));
    adresy.set(id, p);
  }
  return adresy.get(id);
}

export async function dodajWpis(wpis, zdjecia) {
  const { db, fs } = await polacz();
  const ref = fs.doc(fs.collection(db, "wpisy"));
  const paczka = fs.writeBatch(db);
  paczka.set(ref, { ...wpis, maDrugie: Boolean(zdjecia["2"]), utworzono: fs.serverTimestamp() });
  for (const [rozmiar, bajty] of Object.entries(zdjecia)) {
    if (bajty) paczka.set(fs.doc(db, "zdjecia", `${ref.id}_${rozmiar}`), { dane: fs.Bytes.fromUint8Array(bajty) });
  }
  await paczka.commit();
}

export async function usunWpis(wpis) {
  const { db, fs } = await polacz();
  const paczka = fs.writeBatch(db);
  if (wpis.zBazy) {
    paczka.delete(fs.doc(db, "wpisy", wpis.id));
    for (const r of ["m", "1", "2"]) paczka.delete(fs.doc(db, "zdjecia", `${wpis.id}_${r}`));
  } else {
    // Wpisy startowe są plikami na GitHubie, więc zapisujemy, żeby ich nie pokazywać.
    paczka.set(fs.doc(db, "ukryte", wpis.id), { ukryte: true });
  }
  await paczka.commit();
}

export async function sledzLogowanie(funkcja) {
  const { auth, a } = await polaczLogowanie();
  a.onAuthStateChanged(auth, funkcja);
}
export async function zaloguj(email, haslo) {
  const { auth, a } = await polaczLogowanie();
  await a.signInWithEmailAndPassword(auth, email, haslo);
}
export async function wyloguj() {
  const { auth, a } = await polaczLogowanie();
  await a.signOut(auth);
}
export async function przypomnijHaslo(email) {
  const { auth, a } = await polaczLogowanie();
  await a.sendPasswordResetEmail(auth, email);
}

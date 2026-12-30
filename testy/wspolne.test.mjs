// Uruchom: node --test testy/*.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { NA_KONIEC, KATEGORIE, DLA_KOGO, CECHY, przefiltruj, polaczWpisy, rozbijSkladniki, dodajSkladniki, sprawdzWpis } from "../js/wspolne.js";

test("składniki wpisane z myślnikami i przecinkami", () => {
  assert.deepEqual(rozbijSkladniki("-mąka, - jajka\n• masło ,, "), ["mąka", "jajka", "masło"]);
  assert.deepEqual(rozbijSkladniki("mleko bez-laktozowe"), ["mleko bez-laktozowe"]);
});
test("składniki się nie powtarzają", () => assert.deepEqual(dodajSkladniki(["mąka"], "Mąka, cukier"), ["mąka", "cukier"]));
test("filtr zakładki i dla kogo", () => {
  const w = [{ id: 1, kategoria: "torty", dlaKogo: ["niej"] }, { id: 2, kategoria: "torty" }, { id: 3, kategoria: "ciasta" }];
  assert.deepEqual(przefiltruj(w, "torty").map((x) => x.id), [1, 2]);
  assert.deepEqual(przefiltruj(w, "torty", "niej").map((x) => x.id), [1]);
});
test("filtr ciast", () => {
  const w = [{ id: 1, kategoria: "ciasta", cechy: ["owoce", "galaretka"] }, { id: 2, kategoria: "ciasta" }, { id: 3, kategoria: "torty", dlaKogo: ["niej"] }];
  assert.deepEqual(przefiltruj(w, "ciasta").map((x) => x.id), [1, 2]);
  assert.deepEqual(przefiltruj(w, "ciasta", "galaretka").map((x) => x.id), [1]);
  assert.deepEqual(przefiltruj(w, "ciasta", "czekolada"), []);
});
test("reguły bazy znają wszystkie opcje filtrów", () => {
  const reguly = readFileSync(new URL("../firestore.rules", import.meta.url), "utf8");
  for (const { filtr } of Object.values(KATEGORIE)) {
    if (filtr) assert.ok(reguly.includes(`${filtr.pole}.hasOnly([${Object.keys(filtr.opcje).map((o) => `'${o}'`).join(",")}])`), filtr.pole);
  }
});
test("reguły bazy, strona i panel znają wszystkie kategorie", () => {
  const plik = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");
  assert.ok(KATEGORIE.desery);
  assert.ok(plik("firestore.rules").includes(`kategoria in [${Object.keys(KATEGORIE).map((k) => `'${k}'`).join(",")}]`));
  for (const [id, k] of Object.entries(KATEGORIE)) assert.ok(plik("index.html").includes(`<a href="#${id}">${k.nazwa}</a>`), id);
});
test("najnowsze pierwsze, ukryte startowe znikają", () =>
  assert.deepEqual(polaczWpisy([{ id: "a", czas: 1 }, { id: "b", czas: 2 }], [{ id: "s1" }, { id: "s2" }], ["s1"]).map((x) => x.id), ["b", "a", "s2"]));
test("wpisy z listy NA_KONIEC są ostatnie, w kolejności z listy", () => {
  const [a, b] = NA_KONIEC;
  assert.deepEqual(polaczWpisy([{ id: a, czas: 9 }, { id: "x", czas: 1 }], [{ id: b }, { id: "s" }], []).map((w) => w.id), ["x", "s", a, b]);
});
test("sprawdzanie wpisu", () => {
  assert.match(sprawdzWpis({ kategoria: "", nazwa: "x", zdjecie1: {} }), /Wybierz/);
  assert.match(sprawdzWpis({ kategoria: "torty", nazwa: "x" }), /zdjęcie/);
  assert.match(sprawdzWpis({ kategoria: "torty", nazwa: "  ", zdjecie1: {} }), /nazwę/);
  assert.equal(sprawdzWpis({ kategoria: "torty", nazwa: "x", zdjecie1: {} }), "");
});
test("wpisy startowe są poprawne i mają zdjęcia", () => {
  const s = JSON.parse(readFileSync(new URL("../dane/startowe.json", import.meta.url)));
  assert.equal(new Set(s.map((w) => w.id)).size, s.length);
  for (const w of s) {
    assert.ok(KATEGORIE[w.kategoria]);
    assert.ok(w.dlaKogo.every((d) => DLA_KOGO[d]));
    assert.ok((w.cechy || []).every((c) => CECHY[c]));
    if (w.kategoria === "ciasta") assert.ok(w.cechy?.length, w.id);
    for (const p of [w.zdjecie, w.zdjecie.replace(".webp", "-m.webp")]) assert.ok(existsSync(new URL("../" + p, import.meta.url)), p);
  }
});

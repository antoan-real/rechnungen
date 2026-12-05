// Bulgarisch-Kurs: eigene Inhalte, aufgeteilt in Abschnitte (kurs-bg-1/2/3.js).
// Einheit: { id, title, sub, tips: [[Überschrift, Text]], words: [[bulgarisch, deutsch]], sentences: [[bulgarisch, deutsch, ...weitere
// richtige Wortfolgen]], dialogs: [{ title, lines: [[Sprecher, bulgarisch, deutsch]], questions: [{ q, o, a }] }] }
// Das Alphabet hat statt Wörtern „groups“ (Buchstaben). IDs nie ändern: daran hängt der Lernstand.
import { ABSCHNITT_1 } from "./kurs-bg-1.js";
import { ABSCHNITT_2 } from "./kurs-bg-2.js";
import { ABSCHNITT_3 } from "./kurs-bg-3.js";

// Stimme je Sprecher: w = Frauenstimme, m = Männerstimme (für Aufnahmen und Figuren)
export const SPEAKERS = {
  Мария: "w", Елена: "w", Ани: "w", Мама: "w", Баба: "w", Продавачка: "w", Жена: "w", Лекарка: "w", Учителка: "w", Сервитьорка: "w",
  Секретарка: "w", Съседка: "w",
  Иван: "m", Тони: "m", Георги: "m", Татко: "m", Дядо: "m", Сервитьор: "m", Продавач: "m", Шофьор: "m", Служител: "m", Полицай: "m", Мъж: "m"
};

export const KURS_BG = {
  id: "bg",
  name: "Bulgarisch",
  sections: [ABSCHNITT_1, ABSCHNITT_2, ABSCHNITT_3]
};

import type { Scenario } from "../state";

export const STARTER_SCENES: Scenario[] = [
  {
    id: "first-dinner", title: "Erstes Abendessen", icon: "dinner", source: "starter",
    character: "Die Mutter der Freundin: herzlich, neugierig, anfangs etwas förmlich",
    setting: "Abends bei ihren Eltern. Der Tisch ist voll mit Selbstgekochtem, du hast dich gerade gesetzt.",
    goals: ["Begrüßung beantworten", "Das Essen loben", "Höflich noch etwas nehmen oder ablehnen"],
  },
  {
    id: "whatsapp-abend", title: "Nachricht: Was machst du?", icon: "phone", source: "starter",
    character: "Die Freundin am Handy: locker, schreibt kurz und so, wie man wirklich schreibt (napıyosun, geliyom)",
    setting: "Kurze Nachrichten am Nachmittag. Ihr plant den Abend.",
    goals: ["Sagen, was du gerade machst", "Fragen, wo sie ist", "Etwas für heute Abend vorschlagen"],
  },
  {
    id: "tea-with-dad", title: "Tee mit dem Vater", icon: "tea", source: "starter",
    character: "Der Vater: freundlich, wortkarg, liebt Fußball",
    setting: "Nach dem Essen auf dem Balkon, Tee in Tulpengläsern.",
    goals: ["Sagen, woher du kommst", "Erzählen, was du arbeitest", "Ihn nach seiner Mannschaft fragen"],
  },
  {
    id: "kitchen-help", title: "In der Küche helfen", icon: "pot", source: "starter",
    character: "Die Mutter: beschäftigt am Herd, erklärt gern",
    setting: "Die Küche, kurz bevor Gäste kommen. Etwas köchelt.",
    goals: ["Hilfe anbieten", "Fragen, wie etwas heißt", "Sagen, wo etwas steht"],
  },
  {
    id: "bayram-visit", title: "Bayram bei der Oma", icon: "gift", source: "starter",
    character: "Die Großmutter (babaanne): traditionell, sehr liebevoll, redet gern",
    setting: "Der Morgen des Festes. Verwandte kommen und gehen, es gibt Bonbons und Kaffee.",
    goals: ["Ein schönes Fest wünschen", "Nach ihrem Befinden fragen", "Dich bedanken"],
  },
  {
    id: "video-call", title: "Videoanruf am Sonntag", icon: "phone", source: "starter",
    character: "Die Mutter am Bildschirm, im Hintergrund winken alle",
    setting: "Sonntag, die Verbindung ruckelt ein bisschen.",
    goals: ["Erzählen, was du gestern gemacht hast", "Einen Plan für nächste Woche nennen", "Alle grüßen lassen"],
  },
  {
    id: "cousins", title: "Tante und Cousins", icon: "people", source: "starter",
    character: "Die Tante (teyze): gesprächig, neckt gern, stellt persönliche Fragen",
    setting: "Volles Wohnzimmer, alle reden durcheinander.",
    goals: ["Dich vorstellen", "Von deiner Familie erzählen", "Nach ihren Kindern fragen"],
  },
  {
    id: "bakkal", title: "Einkaufen für die Eltern", icon: "bag", source: "starter",
    character: "Der Ladenbesitzer (bakkal amca): gemütlich, kennt die ganze Familie",
    setting: "Der kleine Laden an der Ecke. Du sollst Brot und Tee holen.",
    goals: ["Sagen, was du brauchst", "Nach dem Preis fragen", "Dich höflich verabschieden"],
  },
];

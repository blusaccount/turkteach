// Starter deck: everyday Turkish for time with a partner's family.
// `note` says when a phrase is used. That matters as much as the words.

export type Topic =
  | "Höflich sein"
  | "Am Tisch"
  | "Familie"
  | "Small Talk"
  | "Besuch & Feste"
  | "Gefühle"
  | "Essen & Trinken"
  | "Zuhause"
  | "Menschen"
  | "Zeit"
  | "Zahlen"
  | "Verben"
  | "Beschreiben"
  | "Fragewörter";

export interface Phrase {
  id: string;
  tr: string;
  de: string;
  topic: Topic;
  note?: string;
}

/** Icon and order of the topic tiles. */
export const TOPICS: { id: Topic; icon: string }[] = [
  { id: "Höflich sein", icon: "hand" },
  { id: "Am Tisch", icon: "dinner" },
  { id: "Familie", icon: "people" },
  { id: "Small Talk", icon: "chat" },
  { id: "Besuch & Feste", icon: "gift" },
  { id: "Gefühle", icon: "heart" },
  { id: "Essen & Trinken", icon: "tea" },
  { id: "Zuhause", icon: "home" },
  { id: "Menschen", icon: "user" },
  { id: "Zeit", icon: "clock" },
  { id: "Zahlen", icon: "hash" },
  { id: "Verben", icon: "run" },
  { id: "Beschreiben", icon: "palette" },
  { id: "Fragewörter", icon: "question" },
];

/** Topic names of the first, English version of the app. */
export const OLD_TOPICS: Record<string, string> = {
  "Greetings & politeness": "Höflich sein",
  "At the table": "Am Tisch",
  Family: "Familie",
  "Small talk": "Small Talk",
  "Visits & holidays": "Besuch & Feste",
  "Feelings & reactions": "Gefühle",
  "Food & drink": "Essen & Trinken",
  Home: "Zuhause",
  People: "Menschen",
  Time: "Zeit",
  Numbers: "Zahlen",
  Verbs: "Verben",
  Describing: "Beschreiben",
  "Question words": "Fragewörter",
  "Grammar patterns": "Aus dem Traum",
  Dream: "Aus dem Traum",
  "From conversations": "Aus Gesprächen",
};

type Row = [tr: string, de: string, note?: string, id?: string];

const DECK: Record<Topic, Row[]> = {
  "Höflich sein": [
    ["Merhaba!", "Hallo!"],
    ["Hoş geldiniz!", "Willkommen! (höflich)", "Unter Freunden: „Hoş geldin!“"],
    ["Hoş bulduk.", "Danke, schön hier zu sein. (Antwort auf „Hoş geldiniz“)", "Immer die Antwort, wenn dich jemand mit „Hoş geldin(iz)“ begrüßt."],
    ["Nasılsınız?", "Wie geht es Ihnen?", "Mit -sınız bei den Eltern und allen Älteren."],
    ["İyiyim, teşekkür ederim. Siz nasılsınız?", "Mir geht es gut, danke. Und Ihnen?"],
    ["Memnun oldum.", "Freut mich. (beim Kennenlernen)"],
    ["Ben de memnun oldum.", "Freut mich auch."],
    ["Teşekkür ederim. / Teşekkürler.", "Danke.", "Teşekkürler ist kürzer und lockerer.", "teşekkür-ederim"],
    ["Çok sağ olun.", "Vielen Dank. (herzlich, höflich)", "Sehr üblich. Zu Gleichaltrigen: „sağ ol“."],
    ["Rica ederim.", "Bitte schön. / Gern geschehen."],
    ["Pardon, anlamadım.", "Entschuldigung, das habe ich nicht verstanden."],
    ["Biraz daha yavaş konuşur musunuz?", "Könnten Sie etwas langsamer sprechen?"],
    ["Türkçem henüz çok iyi değil ama öğreniyorum.", "Mein Türkisch ist noch nicht so gut, aber ich lerne.", undefined, "türkçem-daha-iyi-değil-ama-öğreniyorum"],
    ["İyi akşamlar!", "Guten Abend!"],
    ["İyi geceler!", "Gute Nacht!"],
    ["Görüşürüz!", "Bis dann!"],
    ["Hoşça kalın!", "Auf Wiedersehen! (sagt, wer geht)"],
    ["Güle güle!", "Tschüss! (sagt, wer bleibt)"],
  ],
  "Am Tisch": [
    ["Afiyet olsun!", "Guten Appetit!", "Vor, während und nach dem Essen, auch als Antwort auf ein Dankeschön fürs Essen."],
    ["Eline sağlık!", "Danke, lecker gekocht! (wörtlich: Gesundheit deinen Händen)", "Sag das jedes Mal zu der Person, die gekocht hat. Höflich: „Ellerinize sağlık“."],
    ["Ellerinize sağlık, çok lezzetli olmuş.", "Danke fürs Kochen, es ist sehr lecker geworden. (höflich)"],
    ["Çok güzel olmuş!", "Das ist toll geworden!"],
    ["Doydum, teşekkürler.", "Ich bin satt, danke.", "Man will dir oft mehrmals nachlegen. Freundlich und mehr als einmal ablehnen ist normal."],
    ["Biraz daha alabilir miyim?", "Könnte ich noch etwas haben?"],
    ["Tuzu uzatır mısınız?", "Könnten Sie mir das Salz reichen?"],
    ["Bu yemeğin adı ne?", "Wie heißt dieses Gericht?"],
    ["Bunu nasıl yapıyorsunuz?", "Wie machen Sie das?"],
    ["Çay ister misin?", "Möchtest du Tee?"],
    ["Evet, lütfen. / Yok, sağ olun.", "Ja, bitte. / Nein, danke.", "„Yok“ ist hier ein lockeres, freundliches Nein."],
    ["Şekersiz, lütfen.", "Ohne Zucker, bitte."],
    ["Yardım edebilir miyim?", "Kann ich helfen?", "Vielleicht lehnt man ab, aber das Angebot kommt immer gut an."],
    ["Sofrayı toplamaya yardım edeyim.", "Ich helfe beim Abräumen."],
  ],
  Familie: [
    ["anne / baba", "Mutter / Vater"],
    ["Teyze", "Tante (Schwester der Mutter)", "Höfliche Anrede auch für ältere Frauen, die nicht verwandt sind."],
    ["Hala", "Tante (Schwester des Vaters)"],
    ["Amca", "Onkel (Bruder des Vaters)", "Auch als Anrede für ältere Männer."],
    ["Dayı", "Onkel (Bruder der Mutter)"],
    ["Anneanne / Babaanne", "Oma (mütterlicherseits / väterlicherseits)"],
    ["Dede", "Opa"],
    ["Abla / Abi", "große Schwester / großer Bruder", "Auch respektvolle Anrede für etwas Ältere: „Ayşe Abla“."],
    ["Kardeş", "Bruder oder Schwester (oft jünger)"],
    ["Kız arkadaşım", "meine Freundin (Partnerin)"],
    ["Sevgilim", "mein Schatz"],
    ["Kaç kardeşsiniz?", "Wie viele Geschwister seid ihr?", "Man zählt sich selbst mit: „Üç kardeşiz“ heißt drei mit mir."],
    ["Ailem Almanya'da yaşıyor.", "Meine Familie lebt in Deutschland."],
    ["Annenize selamlar!", "Grüße an Ihre Mutter!"],
  ],
  "Small Talk": [
    ["Nerelisiniz?", "Woher kommen Sie?"],
    ["Ben Almanyalıyım.", "Ich komme aus Deutschland."],
    ["Ne iş yapıyorsunuz?", "Was machen Sie beruflich?"],
    ["Hava bugün çok güzel.", "Das Wetter ist heute sehr schön."],
    ["Türkiye'yi çok seviyorum.", "Ich mag die Türkei sehr."],
    ["Türkçe öğreniyorum.", "Ich lerne Türkisch."],
    ["Ne demek?", "Was heißt das?"],
    ["Türkçede … nasıl denir?", "Wie sagt man … auf Türkisch?", undefined, "türkçe-de-nasıl-denir"],
    ["Futbolu seviyor musunuz? Hangi takımı tutuyorsunuz?", "Mögen Sie Fußball? Für welche Mannschaft sind Sie?", "Der Klassiker mit türkischen Vätern.", "futbol-seviyor-musunuz-hangi-takımı-tutuyorsunuz"],
    ["Çok güzel bir eviniz var.", "Sie haben ein sehr schönes Zuhause."],
    ["Bugün ne yaptınız?", "Was haben Sie heute gemacht?"],
    ["Tabii!", "Natürlich!"],
    ["Aynen.", "Genau."],
  ],
  "Besuch & Feste": [
    ["Bayramınız mübarek olsun!", "Ein gesegnetes Fest!", "Zu Ramazan Bayramı und Kurban Bayramı."],
    ["İyi bayramlar!", "Schöne Feiertage!"],
    ["Elinizi öpeyim.", "Lassen Sie mich Ihre Hand küssen.", "Geste des Respekts am Bayram: Handrücken küssen, dann an die Stirn führen."],
    ["Kolay gelsin!", "Frohes Schaffen!", "Zu allen, die gerade etwas tun: kochen, putzen, arbeiten."],
    ["Geçmiş olsun!", "Gute Besserung!", "Bei Krankheit und nach jedem kleinen Unglück."],
    ["Doğum günün kutlu olsun!", "Alles Gute zum Geburtstag!"],
    ["Mutlu yıllar!", "Frohes neues Jahr!", "Auch zum Geburtstag."],
    ["Ayakkabılarımı çıkarayım mı?", "Soll ich die Schuhe ausziehen?", "Meistens ja. Oft bekommst du Hausschuhe (terlik)."],
    ["Size küçük bir hediye getirdim.", "Ich habe Ihnen ein kleines Geschenk mitgebracht."],
    ["Zahmet etmeyin.", "Machen Sie sich keine Umstände."],
    ["Ne zahmeti!", "Ach was, keine Umstände!"],
    ["Artık gitmemiz lazım.", "Wir müssen jetzt los."],
    ["Her şey için teşekkürler.", "Danke für alles."],
  ],
  Gefühle: [
    ["Maşallah!", "Wie schön! (Lob, schützt vor dem bösen Blick)", "Für Kinder, Essen, eine neue Wohnung und alles, was man bewundert."],
    ["İnşallah.", "Hoffentlich."],
    ["Allah Allah!", "Na so was!"],
    ["Hayırlı olsun!", "Alles Gute dafür! (für etwas Neues)", "Neuer Job, neues Auto, Verlobung …"],
    ["Tebrikler!", "Glückwunsch!"],
    ["Çok mutluyum.", "Ich bin sehr glücklich."],
    ["Biraz yorgunum.", "Ich bin ein bisschen müde."],
    ["Ne güzel!", "Wie schön!"],
    ["Olsun.", "Macht nichts."],
    ["Gerçekten mi?", "Wirklich?"],
    ["Sağlık olsun.", "Halb so wild, Hauptsache gesund.", "Wenn etwas kaputtgeht oder schiefläuft."],
  ],
  "Essen & Trinken": [
    ["ekmek", "Brot"], ["su", "Wasser"], ["çay", "Tee"],
    ["kahve", "Kaffee", "Türk kahvesi gibt es nach dem Essen, mit einem Glas Wasser."],
    ["süt", "Milch"], ["peynir", "Käse"], ["zeytin", "Olive"], ["yumurta", "Ei"], ["domates", "Tomate"],
    ["salatalık", "Gurke"], ["et", "Fleisch"], ["tavuk", "Hähnchen"], ["balık", "Fisch"], ["pilav", "Reis (gekocht)"],
    ["çorba", "Suppe", "Mercimek çorbası (Linsensuppe) gibt es überall."],
    ["salata", "Salat"], ["meyve", "Obst"], ["sebze", "Gemüse"], ["şeker", "Zucker / Bonbon"], ["tuz", "Salz"],
    ["kahvaltı", "Frühstück", "Am Wochenende ein großes Familienereignis."],
    ["öğle yemeği", "Mittagessen"], ["akşam yemeği", "Abendessen"], ["tabak", "Teller"], ["bardak", "Glas"],
    ["çatal / bıçak / kaşık", "Gabel / Messer / Löffel"], ["lezzetli", "lecker"],
    ["acıktım", "ich habe Hunger", "Wörtlich: Ich bin hungrig geworden."],
    ["susadım", "ich habe Durst"],
  ],
  Zuhause: [
    ["ev", "Haus / Zuhause"], ["oda", "Zimmer"], ["mutfak", "Küche"], ["banyo", "Bad"], ["salon", "Wohnzimmer"],
    ["balkon", "Balkon"], ["bahçe", "Garten"], ["kapı", "Tür"], ["pencere", "Fenster"], ["masa", "Tisch"],
    ["sandalye", "Stuhl"], ["koltuk", "Sessel / Sofa"], ["yatak", "Bett"],
    ["terlik", "Hausschuhe", "Gäste bekommen sie meist schon an der Tür."],
    ["anahtar", "Schlüssel"],
  ],
  Menschen: [
    ["aile", "Familie"], ["anne", "Mutter"], ["baba", "Vater"], ["kız kardeş", "Schwester"], ["erkek kardeş", "Bruder"],
    ["kuzen", "Cousin / Cousine"], ["yeğen", "Neffe / Nichte"], ["eş", "Ehepartner/in"], ["nişanlı", "Verlobte/r"],
    ["kayınvalide", "Schwiegermutter"], ["kayınpeder", "Schwiegervater"], ["çocuk", "Kind"], ["bebek", "Baby"],
    ["arkadaş", "Freund/in"], ["komşu", "Nachbar/in"],
    ["misafir", "Gast", "Gastfreundschaft ist Ehrensache."],
    ["kadın / erkek", "Frau / Mann"],
  ],
  Zeit: [
    ["bugün", "heute"], ["yarın", "morgen"], ["dün", "gestern"], ["şimdi", "jetzt"], ["sonra", "später / danach"],
    ["önce", "vorher / zuerst"], ["sabah", "Morgen (Tageszeit)"], ["öğleden sonra", "Nachmittag"], ["akşam", "Abend"], ["gece", "Nacht"],
    ["hafta", "Woche"], ["hafta sonu", "Wochenende"], ["ay", "Monat (auch: Mond)"], ["yıl", "Jahr"], ["her zaman", "immer"],
    ["bazen", "manchmal"], ["hiç", "nie / überhaupt nicht", "Das Verb wird zusätzlich verneint: hiç uyumadım (ich habe gar nicht geschlafen)."], ["Saat kaç?", "Wie spät ist es?"],
  ],
  Zahlen: [
    ["bir, iki, üç", "eins, zwei, drei"], ["dört, beş, altı", "vier, fünf, sechs"], ["yedi, sekiz, dokuz, on", "sieben, acht, neun, zehn"],
    ["yirmi", "zwanzig"], ["otuz", "dreißig"], ["kırk", "vierzig"], ["elli", "fünfzig"], ["yüz", "hundert"], ["bin", "tausend"],
    ["Kaç yaşındasınız?", "Wie alt sind Sie?"], ["Otuz yaşındayım.", "Ich bin dreißig Jahre alt."],
  ],
  Verben: [
    ["gelmek", "kommen", "Wohin? Mit -e: eve gelmek."], ["gitmek", "gehen", "Wohin? Mit -e: işe gitmek."],
    ["yemek", "essen (auch: das Essen)"], ["içmek", "trinken"], ["yapmak", "machen"],
    ["etmek", "tun (in Verbindungen)", "Zum Beispiel: yardım etmek (helfen), teşekkür etmek (danken)."],
    ["konuşmak", "sprechen"], ["anlamak", "verstehen"], ["bilmek", "wissen"],
    ["sevmek", "lieben / mögen", "Mit -i: seni seviyorum."], ["istemek", "wollen"], ["görmek", "sehen"],
    ["almak", "nehmen / kaufen"], ["vermek", "geben"], ["oturmak", "sitzen / wohnen"], ["çalışmak", "arbeiten / lernen (üben, büffeln)"],
    ["öğrenmek", "lernen (etwas Neues)"], ["beklemek", "warten", "Mit -i: seni bekliyorum (ich warte auf dich)."],
    ["uyumak", "schlafen"], ["pişirmek", "kochen"], ["tanışmak", "sich kennenlernen", "Mit -(y)le: annenle tanıştım."],
    ["düşünmek", "denken"],
    ["yardım etmek", "helfen", "Mit -e: anneme yardım ediyorum."],
    ["sormak", "fragen", "Mit -e: Ayşe'ye sor (frag Ayşe)."],
    ["bakmak", "schauen", "Mit -e: bana bak (schau mich an)."],
    ["hoşlanmak", "mögen (etwas gefällt mir)", "Mit -den: bu şarkıdan hoşlanıyorum."],
  ],
  Beschreiben: [
    ["güzel", "schön"], ["iyi / kötü", "gut / schlecht"], ["büyük / küçük", "groß / klein"], ["sıcak / soğuk", "heiß / kalt"],
    ["yeni / eski", "neu / alt (Dinge)"], ["genç / yaşlı", "jung / alt (Menschen)"], ["kolay / zor", "leicht / schwer"],
    ["çok", "sehr / viel"], ["biraz", "ein bisschen"], ["mutlu", "glücklich"], ["yorgun", "müde"],
    ["tatlı", "süß", "Auch über Menschen: „Çok tatlısın!“"], ["hazır", "bereit / fertig"], ["meşgul", "beschäftigt"],
  ],
  Fragewörter: [
    ["ne?", "was?"], ["kim?", "wer?"], ["nerede?", "wo?"], ["nereye?", "wohin?"], ["ne zaman?", "wann?"],
    ["neden? / niye?", "warum?"], ["nasıl?", "wie?"], ["kaç?", "wie viele?"], ["hangi?", "welche/r/s?"], ["ne kadar?", "wie viel?"],
  ],
};

export function cardId(tr: string): string {
  return tr
    .toLocaleLowerCase("tr")
    .replace(/[^a-z0-9çğıöşü]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);
}

export const PHRASES: Phrase[] = TOPICS.flatMap(({ id: topic }) =>
  DECK[topic].map(([tr, de, note, id]) => ({ id: id ?? cardId(tr), tr, de, topic, note })),
);

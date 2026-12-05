// Bulgarisch, Abschnitt 1 „Erste Schritte“ (A1). Format siehe kurs-bg.js. IDs nie ändern: daran hängt der Lernstand.
export const ABSCHNITT_1 = {
  id: "s1", title: "Erste Schritte", level: "A1", sub: "Alphabet, Begrüßen, Zahlen, Familie, Essen, Weg, Zeit",
  units: [
    {
      id: "abc", title: "Das Alphabet", sub: "Kyrillisch lesen und hören",
      tips: [
        ["30 Buchstaben", "Bulgarisch schreibt man kyrillisch. Viele Buchstaben kennst du schon (А, Е, К, М, О, Т), einige sehen nur bekannt aus."],
        ["Falsche Freunde", "В spricht man v (wie deutsches w), Н ist n, Р ist ein gerolltes r, С ist s, У ist u und Х klingt wie ch in „Bach“."],
        ["Ъ – der dumpfe Laut", "Ъ klingt wie das e in „bitte“. Er kommt sehr oft vor, z. B. in път (Weg) und съм (ich bin)."],
        ["Lesen wie geschrieben", "Fast jedes Wort spricht man so, wie es geschrieben ist. Wenn du die Buchstaben kannst, kannst du alles vorlesen."]
      ],
      // [Buchstabe, Umschrift, Aussprache-Hinweis, Beispielwort, Bedeutung]
      groups: [
        [["А", "a", "wie in „Vater“", "ананас", "Ananas"], ["О", "o", "wie in „oft“", "око", "Auge"], ["Е", "e", "wie in „Bett“", "есен", "Herbst"],
         ["И", "i", "wie in „Kino“", "име", "Name"], ["К", "k", "wie in „Kino“", "котка", "Katze"], ["М", "m", "wie in „Mama“", "майка", "Mutter"],
         ["Т", "t", "wie in „Tee“", "тук", "hier"]],
        [["Б", "b", "wie in „Ball“", "баба", "Oma"], ["В", "v", "wie deutsches w", "вода", "Wasser"], ["Г", "g", "wie in „gut“", "град", "Stadt"],
         ["Д", "d", "wie in „Dach“", "дом", "Zuhause"], ["З", "z", "weiches s wie in „Sonne“", "зима", "Winter"], ["Л", "l", "wie in „Licht“", "лято", "Sommer"],
         ["Н", "n", "wie in „Nase“", "нос", "Nase"], ["П", "p", "wie in „Post“", "път", "Weg"], ["Р", "r", "gerolltes r", "ръка", "Hand"],
         ["С", "s", "scharfes s wie in „Haus“", "слънце", "Sonne"], ["У", "u", "wie in „gut“", "ухо", "Ohr"]],
        [["Ж", "zh", "wie j in „Journal“", "жена", "Frau"], ["Ф", "f", "wie in „Film“", "филм", "Film"], ["Х", "h", "wie ch in „Bach“", "хляб", "Brot"],
         ["Ц", "ts", "wie z in „Zeit“", "цвете", "Blume"], ["Ч", "ch", "wie tsch in „Tschüss“", "чай", "Tee"], ["Ш", "sh", "wie sch in „Schule“", "шапка", "Mütze"],
         ["Щ", "sht", "wie scht in „Gischt“", "щастие", "Glück"], ["Й", "y", "wie j in „ja“", "май", "Mai"]],
        [["Ъ", "a", "dumpfer Laut wie e in „bitte“", "ъгъл", "Ecke"], ["Ь", "y", "nur vor о: „ьо“ klingt wie „jo“", "шофьор", "Fahrer"],
         ["Ю", "yu", "wie ju in „Jupiter“", "юли", "Juli"], ["Я", "ya", "wie ja in „Jacke“", "ябълка", "Apfel"]]
      ]
    },
    {
      id: "hallo", title: "Hallo und Tschüss", sub: "Begrüßen, danken, verabschieden",
      tips: [
        ["Du oder Sie?", "„Здравей“ sagst du zu einer Person, die du duzt. „Здравейте“ ist höflich oder für mehrere Leute."],
        ["Моля", "„Моля“ heißt „bitte“, aber auch „gern geschehen“ als Antwort auf „Благодаря“."],
        ["Kopfnicken!", "In Bulgarien bedeutet Kopfschütteln oft „ja“ und Nicken „nein“. Verlass dich lieber auf да und не."]
      ],
      words: [
        ["здравей", "hallo (zu einer Person)"], ["здравейте", "guten Tag (höflich)"], ["добро утро", "guten Morgen"], ["добър ден", "guten Tag"],
        ["добър вечер", "guten Abend"], ["лека нощ", "gute Nacht"], ["довиждане", "auf Wiedersehen"], ["чао", "tschüss"],
        ["благодаря", "danke"], ["моля", "bitte"], ["да", "ja"], ["не", "nein"], ["извинете", "Entschuldigung"]
      ],
      sentences: [
        ["Здравей, Мария!", "Hallo, Maria!"],
        ["Добро утро, мамо!", "Guten Morgen, Mama!"],
        ["Много благодаря!", "Vielen Dank!", "Благодаря много!"],
        ["Да, моля.", "Ja, bitte."],
        ["Не, благодаря.", "Nein, danke."],
        ["Довиждане и лека нощ!", "Auf Wiedersehen und gute Nacht!"],
        ["Добър вечер, бабо!", "Guten Abend, Oma!"]
      ],
      dialogs: [
        {
          title: "Kaffee am Morgen",
          lines: [
            ["Мария", "Добро утро, Иван!", "Guten Morgen, Ivan!"],
            ["Иван", "Добро утро! Кафе?", "Guten Morgen! Kaffee?"],
            ["Мария", "Да, моля.", "Ja, bitte."],
            ["Иван", "Заповядай.", "Bitte schön."],
            ["Мария", "Благодаря!", "Danke!"],
            ["Иван", "Моля.", "Gern geschehen."]
          ],
          questions: [
            { q: "Welche Tageszeit ist es?", o: ["Morgen", "Abend", "Nacht"], a: 0 },
            { q: "Möchte Maria einen Kaffee?", o: ["Ja", "Nein", "Sie möchte Tee"], a: 0 }
          ]
        },
        {
          title: "Abends bei Oma",
          lines: [
            ["Тони", "Добър вечер, бабо!", "Guten Abend, Oma!"],
            ["Баба", "Добър вечер! Чай?", "Guten Abend! Tee?"],
            ["Тони", "Не, благодаря.", "Nein, danke."],
            ["Тони", "Лека нощ, бабо!", "Gute Nacht, Oma!"],
            ["Баба", "Лека нощ! Сладки сънища!", "Gute Nacht! Süße Träume!"]
          ],
          questions: [
            { q: "Möchte Toni Tee?", o: ["Ja, gern", "Nein, danke", "Lieber Kaffee"], a: 1 },
            { q: "Was wünscht Oma am Ende?", o: ["Guten Appetit", "Süße Träume", "Viel Glück"], a: 1 }
          ]
        }
      ]
    },
    {
      id: "ich", title: "Ich stelle mich vor", sub: "Name, Herkunft, wie geht’s",
      tips: [
        ["съм = sein", "аз съм (ich bin), ти си (du bist), той/тя е (er/sie ist), ние сме, вие сте, те са."],
        ["Fragen mit ли", "Ja/Nein-Fragen bekommen das kleine Wort „ли“ nach dem betonten Wort: Говориш ли? (Sprichst du?)"],
        ["Wie heißt du?", "Wörtlich sagt man „Wie nennst du dich?“: Как се казваш? – Казвам се Тони."]
      ],
      words: [
        ["аз", "ich"], ["ти", "du"], ["той", "er"], ["тя", "sie"], ["аз съм", "ich bin"], ["казвам се", "ich heiße"], ["как", "wie"],
        ["откъде", "woher"], ["от", "aus, von"], ["Германия", "Deutschland"], ["България", "Bulgarien"], ["приятно ми е", "freut mich"], ["добре", "gut"]
      ],
      sentences: [
        ["Как се казваш?", "Wie heißt du?"],
        ["Казвам се Тони.", "Ich heiße Toni."],
        ["Откъде си?", "Woher kommst du?"],
        ["Аз съм от Германия.", "Ich komme aus Deutschland."],
        ["Тя е от България.", "Sie kommt aus Bulgarien."],
        ["Приятно ми е!", "Freut mich!"],
        ["Как си?", "Wie geht es dir?"],
        ["Добре съм, благодаря.", "Mir geht es gut, danke."]
      ],
      dialogs: [
        {
          title: "Kennenlernen",
          lines: [
            ["Елена", "Здравей! Как се казваш?", "Hallo! Wie heißt du?"],
            ["Тони", "Казвам се Тони. А ти?", "Ich heiße Toni. Und du?"],
            ["Елена", "Аз съм Елена. Приятно ми е!", "Ich bin Elena. Freut mich!"],
            ["Тони", "И на мен. Откъде си?", "Mich auch. Woher kommst du?"],
            ["Елена", "От България. А ти?", "Aus Bulgarien. Und du?"],
            ["Тони", "Аз съм от Германия.", "Ich komme aus Deutschland."]
          ],
          questions: [
            { q: "Wie heißt die Frau?", o: ["Elena", "Maria", "Ana"], a: 0 },
            { q: "Woher kommt Toni?", o: ["Aus Bulgarien", "Aus Deutschland", "Das sagt er nicht"], a: 1 }
          ]
        },
        {
          title: "Der erste Kurstag",
          lines: [
            ["Учителка", "Здравейте! Аз съм госпожа Петрова.", "Hallo! Ich bin Frau Petrova."],
            ["Тони", "Здравейте! Казвам се Тони.", "Hallo! Ich heiße Toni."],
            ["Учителка", "Откъде сте, Тони?", "Woher kommen Sie, Toni?"],
            ["Тони", "От Германия, но баба ми е от България.", "Aus Deutschland, aber meine Oma ist aus Bulgarien."],
            ["Учителка", "Чудесно! Добре дошли!", "Wunderbar! Willkommen!"]
          ],
          questions: [
            { q: "Wer ist Frau Petrova?", o: ["Tonis Oma", "Die Lehrerin", "Eine Nachbarin"], a: 1 },
            { q: "Woher kommt Tonis Oma?", o: ["Aus Deutschland", "Aus Bulgarien", "Aus Griechenland"], a: 1 }
          ]
        }
      ]
    },
    {
      id: "zahlen", title: "Zahlen", sub: "Zählen, Preise, Uhrzeit",
      tips: [
        ["Eins und zwei", "Beim Zählen sagt man едно, две. Vor männlichen Wörtern heißt es един und два: два килограма."],
        ["Euro", "Seit 2026 zahlt man in Bulgarien mit dem Euro: пет евро (fünf Euro)."],
        ["Uhrzeit", "Колко е часът? (Wie spät ist es?) – Часът е три. (Es ist drei Uhr.)"]
      ],
      words: [
        ["едно", "eins"], ["две", "zwei"], ["три", "drei"], ["четири", "vier"], ["пет", "fünf"], ["шест", "sechs"], ["седем", "sieben"],
        ["осем", "acht"], ["девет", "neun"], ["десет", "zehn"], ["двайсет", "zwanzig"], ["сто", "hundert"], ["колко", "wie viel"]
      ],
      sentences: [
        ["Колко струва?", "Wie viel kostet das?"],
        ["Пет евро.", "Fünf Euro."],
        ["Колко е часът?", "Wie spät ist es?"],
        ["Часът е три.", "Es ist drei Uhr."],
        ["Имам две сестри.", "Ich habe zwei Schwestern."],
        ["Десет евро, моля.", "Zehn Euro, bitte."]
      ],
      dialogs: [
        {
          title: "Auf dem Markt",
          lines: [
            ["Тони", "Добър ден! Колко струват ябълките?", "Guten Tag! Wie viel kosten die Äpfel?"],
            ["Продавачка", "Три евро килограмът.", "Drei Euro das Kilo."],
            ["Тони", "Два килограма, моля.", "Zwei Kilo, bitte."],
            ["Продавачка", "Шест евро, моля.", "Sechs Euro, bitte."],
            ["Тони", "Заповядайте.", "Bitte schön."],
            ["Продавачка", "Благодаря! Довиждане!", "Danke! Auf Wiedersehen!"]
          ],
          questions: [
            { q: "Was kostet ein Kilo Äpfel?", o: ["3 Euro", "6 Euro", "2 Euro"], a: 0 },
            { q: "Wie viel bezahlt Toni?", o: ["3 Euro", "6 Euro", "10 Euro"], a: 1 }
          ]
        },
        {
          title: "Die Telefonnummer",
          lines: [
            ["Ани", "Какъв е телефонът ти?", "Wie ist deine Telefonnummer?"],
            ["Тони", "Нула, осем, осем, седем...", "Null, acht, acht, sieben ..."],
            ["Ани", "По-бавно, моля!", "Langsamer, bitte!"],
            ["Тони", "Нула. Осем. Осем. Седем. Две. Пет.", "Null. Acht. Acht. Sieben. Zwei. Fünf."],
            ["Ани", "Благодаря! Ще ти пиша.", "Danke! Ich schreibe dir."]
          ],
          questions: [
            { q: "Was möchte Ani wissen?", o: ["Tonis Adresse", "Tonis Telefonnummer", "Tonis Alter"], a: 1 },
            { q: "Wie enden die Ziffern?", o: ["… zwei, fünf", "… drei, vier", "… sieben, acht"], a: 0 }
          ]
        }
      ]
    },
    {
      id: "familie", title: "Familie", sub: "Wer gehört zu wem",
      tips: [
        ["„mein“ kommt hinten", "майка ми (meine Mutter), баща ти (dein Vater), баба ми (meine Oma). Das kleine Wort steht nach dem Nomen."],
        ["Vokativ", "Wenn man jemanden ruft, ändert sich das Ende: мама → мамо, баба → бабо, Иван → Иване."]
      ],
      words: [
        ["семейство", "Familie"], ["майка", "Mutter"], ["баща", "Vater"], ["мама", "Mama"], ["татко", "Papa"], ["брат", "Bruder"], ["сестра", "Schwester"],
        ["син", "Sohn"], ["дъщеря", "Tochter"], ["баба", "Oma"], ["дядо", "Opa"], ["приятел", "Freund"], ["имам", "ich habe"], ["това е", "das ist"]
      ],
      sentences: [
        ["Това е майка ми.", "Das ist meine Mutter."],
        ["Това е баща ми.", "Das ist mein Vater."],
        ["Имам брат и сестра.", "Ich habe einen Bruder und eine Schwester."],
        ["Баба ми е от България.", "Meine Oma kommt aus Bulgarien."],
        ["Дядо ми обича кафе.", "Mein Opa liebt Kaffee."],
        ["Семейството ми е голямо.", "Meine Familie ist groß."]
      ],
      dialogs: [
        {
          title: "Das Familienfoto",
          lines: [
            ["Елена", "Кой е това?", "Wer ist das?"],
            ["Тони", "Това е баща ми.", "Das ist mein Vater."],
            ["Елена", "А това?", "Und das?"],
            ["Тони", "Това е сестра ми, Ана.", "Das ist meine Schwester Ana."],
            ["Елена", "А къде е баба ти?", "Und wo ist deine Oma?"],
            ["Тони", "Баба ми е в България.", "Meine Oma ist in Bulgarien."]
          ],
          questions: [
            { q: "Wer ist Ana?", o: ["Tonis Mutter", "Tonis Schwester", "Tonis Oma"], a: 1 },
            { q: "Wo ist Tonis Oma?", o: ["In Deutschland", "Auf dem Foto", "In Bulgarien"], a: 2 }
          ]
        },
        {
          title: "Geschwister",
          lines: [
            ["Георги", "Имаш ли братя и сестри?", "Hast du Geschwister?"],
            ["Тони", "Имам една сестра. А ти?", "Ich habe eine Schwester. Und du?"],
            ["Георги", "Имам двама братя.", "Ich habe zwei Brüder."],
            ["Тони", "По-големи ли са?", "Sind sie älter?"],
            ["Георги", "Не, по-малки са.", "Nein, sie sind jünger."]
          ],
          questions: [
            { q: "Wie viele Geschwister hat Toni?", o: ["Eine Schwester", "Zwei Brüder", "Keine"], a: 0 },
            { q: "Was stimmt über Georgis Brüder?", o: ["Sie sind älter", "Sie sind jünger", "Sie wohnen in Sofia"], a: 1 }
          ]
        }
      ]
    },
    {
      id: "essen", title: "Essen und Trinken", sub: "Bestellen und bezahlen",
      tips: [
        ["Ich möchte …", "„Искам …, моля.“ ist die einfachste Art zu bestellen. Noch höflicher: „Бих искал …“"],
        ["Шопска салата", "Der Klassiker: Tomaten, Gurken, Paprika, Zwiebeln und viel geriebener Weißkäse (сирене)."],
        ["Баница", "Blätterteig mit Käse, das typische Frühstück. Dazu trinkt man gern Ayran (айрян)."]
      ],
      words: [
        ["вода", "Wasser"], ["хляб", "Brot"], ["кафе", "Kaffee"], ["чай", "Tee"], ["мляко", "Milch"], ["сирене", "Weißkäse"], ["месо", "Fleisch"],
        ["салата", "Salat"], ["бира", "Bier"], ["вино", "Wein"], ["искам", "ich möchte"], ["сметката", "die Rechnung"], ["вкусно", "lecker"]
      ],
      sentences: [
        ["Искам кафе, моля.", "Ich möchte einen Kaffee, bitte."],
        ["Една вода, моля.", "Ein Wasser, bitte."],
        ["Сметката, моля.", "Die Rechnung, bitte."],
        ["Много е вкусно!", "Das ist sehr lecker!"],
        ["Искам салата и хляб.", "Ich möchte Salat und Brot."],
        ["Не пия бира.", "Ich trinke kein Bier."]
      ],
      dialogs: [
        {
          title: "Im Restaurant",
          lines: [
            ["Сервитьор", "Добър вечер! Какво ще желаете?", "Guten Abend! Was darf es sein?"],
            ["Тони", "Една шопска салата и хляб, моля.", "Einen Schopska-Salat und Brot, bitte."],
            ["Сервитьор", "А за пиене?", "Und zu trinken?"],
            ["Тони", "Една бира, моля.", "Ein Bier, bitte."],
            ["Тони", "Много е вкусно! Сметката, моля.", "Sehr lecker! Die Rechnung, bitte."],
            ["Сервитьор", "Веднага.", "Sofort."]
          ],
          questions: [
            { q: "Was trinkt Toni?", o: ["Wein", "Wasser", "Bier"], a: 2 },
            { q: "Wie findet Toni das Essen?", o: ["Sehr lecker", "Zu salzig", "Das sagt er nicht"], a: 0 }
          ]
        },
        {
          title: "Frühstück im Café",
          lines: [
            ["Сервитьорка", "Добро утро! Какво да бъде?", "Guten Morgen! Was darf’s sein?"],
            ["Ани", "Едно кафе с мляко и баница, моля.", "Einen Kaffee mit Milch und eine Baniza, bitte."],
            ["Сервитьорка", "Със сирене?", "Mit Käse?"],
            ["Ани", "Да, моля.", "Ja, bitte."],
            ["Сервитьорка", "Заповядайте. Приятен ден!", "Bitte schön. Schönen Tag!"]
          ],
          questions: [
            { q: "Was trinkt Ani?", o: ["Tee", "Kaffee mit Milch", "Ayran"], a: 1 },
            { q: "Womit ist die Baniza?", o: ["Mit Käse", "Mit Fleisch", "Mit Spinat"], a: 0 }
          ]
        }
      ]
    },
    {
      id: "sprechen", title: "Sprechen und Verstehen", sub: "Wenn du etwas nicht verstehst",
      tips: [
        ["„ich“ am Verb", "Die Verbendung zeigt die Person, „аз“ kann wegfallen: говоря (ich spreche), разбирам (ich verstehe)."],
        ["Verneinen", "„не“ steht direkt vor dem Verb: не разбирам (ich verstehe nicht), не говоря (ich spreche nicht)."],
        ["Rettungssätze", "Моля, говорете бавно. – Можете ли да повторите? Damit kommst du durch jedes Gespräch."]
      ],
      words: [
        ["говоря", "ich spreche"], ["разбирам", "ich verstehe"], ["не разбирам", "ich verstehe nicht"], ["уча", "ich lerne"], ["работя", "ich arbeite"],
        ["живея", "ich wohne"], ["обичам", "ich liebe, ich mag"], ["малко", "ein bisschen"], ["много", "sehr, viel"], ["български", "Bulgarisch"],
        ["немски", "Deutsch"], ["бавно", "langsam"]
      ],
      sentences: [
        ["Говоря малко български.", "Ich spreche ein bisschen Bulgarisch.", "Малко говоря български."],
        ["Не разбирам.", "Ich verstehe nicht."],
        ["Моля, говорете бавно.", "Bitte sprechen Sie langsam.", "Говорете бавно, моля."],
        ["Можете ли да повторите?", "Können Sie das wiederholen?"],
        ["Уча български.", "Ich lerne Bulgarisch."],
        ["Живея в Германия.", "Ich wohne in Deutschland."],
        ["Работя и уча.", "Ich arbeite und studiere."]
      ],
      dialogs: [
        {
          title: "Sprichst du Bulgarisch?",
          lines: [
            ["Елена", "Говориш ли български?", "Sprichst du Bulgarisch?"],
            ["Тони", "Малко. Уча български.", "Ein bisschen. Ich lerne Bulgarisch."],
            ["Елена", "Браво! Говориш много добре.", "Super! Du sprichst sehr gut."],
            ["Тони", "Благодаря! Но говори бавно, моля.", "Danke! Aber sprich bitte langsam."],
            ["Елена", "Добре. Разбираш ли ме?", "Okay. Verstehst du mich?"],
            ["Тони", "Да, разбирам.", "Ja, ich verstehe."]
          ],
          questions: [
            { q: "Was macht Toni gerade?", o: ["Er lernt Bulgarisch", "Er arbeitet in Bulgarien", "Er lernt Deutsch"], a: 0 },
            { q: "Worum bittet Toni?", o: ["Lauter zu sprechen", "Langsam zu sprechen", "Deutsch zu sprechen"], a: 1 }
          ]
        },
        {
          title: "An der Kasse",
          lines: [
            ["Продавач", "Искате ли торбичка?", "Möchten Sie eine Tüte?"],
            ["Тони", "Извинете, не разбирам.", "Entschuldigung, ich verstehe nicht."],
            ["Продавач", "Торбичка. За хляба.", "Eine Tüte. Für das Brot."],
            ["Тони", "А, да, моля!", "Ah, ja, bitte!"]
          ],
          questions: [
            { q: "Was bietet der Verkäufer an?", o: ["Eine Tüte", "Ein Brot", "Wechselgeld"], a: 0 },
            { q: "Wofür ist sie?", o: ["Für das Wasser", "Für das Brot", "Für die Äpfel"], a: 1 }
          ]
        }
      ]
    },
    {
      id: "unterwegs", title: "Unterwegs", sub: "Nach dem Weg fragen",
      tips: [
        ["Der Artikel hängt hinten", "гара (Bahnhof) → гарата (der Bahnhof), хотел → хотелът, летище → летището."],
        ["Къде е …?", "Mit „Къде е …?“ fragst du nach allem: Къде е гарата? Къде е тоалетната?"]
      ],
      words: [
        ["къде", "wo"], ["тук", "hier"], ["там", "dort"], ["наляво", "nach links"], ["надясно", "nach rechts"], ["направо", "geradeaus"],
        ["гара", "Bahnhof"], ["летище", "Flughafen"], ["хотел", "Hotel"], ["магазин", "Laden"], ["улица", "Straße"], ["тоалетна", "Toilette"],
        ["близо", "nah"], ["далеч", "weit weg"]
      ],
      sentences: [
        ["Къде е гарата?", "Wo ist der Bahnhof?"],
        ["Извинете, къде е тоалетната?", "Entschuldigung, wo ist die Toilette?"],
        ["Наляво и после направо.", "Links und dann geradeaus."],
        ["Хотелът е близо.", "Das Hotel ist nah."],
        ["Летището е далеч.", "Der Flughafen ist weit weg."],
        ["Магазинът е там.", "Der Laden ist dort."]
      ],
      dialogs: [
        {
          title: "Der Weg zum Bahnhof",
          lines: [
            ["Тони", "Извинете, къде е гарата?", "Entschuldigung, wo ist der Bahnhof?"],
            ["Жена", "Направо и после надясно.", "Geradeaus und dann rechts."],
            ["Тони", "Далеч ли е?", "Ist es weit?"],
            ["Жена", "Не, близо е. Пет минути.", "Nein, es ist nah. Fünf Minuten."],
            ["Тони", "Много благодаря!", "Vielen Dank!"]
          ],
          questions: [
            { q: "Wie kommt Toni zum Bahnhof?", o: ["Links, dann geradeaus", "Geradeaus, dann rechts", "Immer geradeaus"], a: 1 },
            { q: "Wie lange dauert der Weg?", o: ["Fünf Minuten", "Zehn Minuten", "Eine Stunde"], a: 0 }
          ]
        },
        {
          title: "Gibt es hier einen Laden?",
          lines: [
            ["Ани", "Извинете, има ли магазин наблизо?", "Entschuldigung, gibt es einen Laden in der Nähe?"],
            ["Мъж", "Да, на тази улица, вляво.", "Ja, in dieser Straße, links."],
            ["Ани", "Далеч ли е?", "Ist es weit?"],
            ["Мъж", "Не, на сто метра.", "Nein, hundert Meter."],
            ["Ани", "Благодаря!", "Danke!"]
          ],
          questions: [
            { q: "Wo ist der Laden?", o: ["Rechts", "In dieser Straße, links", "Am Bahnhof"], a: 1 },
            { q: "Wie weit ist es?", o: ["Hundert Meter", "Ein Kilometer", "Zehn Minuten"], a: 0 }
          ]
        }
      ]
    },
    {
      id: "zeit", title: "Tage und Zeit", sub: "Heute, morgen, Wochentage",
      tips: [
        ["Am Montag", "„в“ + Wochentag: в понеделник (am Montag), в събота (am Samstag). Vor в/ф wird в zu във: във вторник."],
        ["Kleinschreibung", "Wochentage und Monate schreibt man klein: понеделник, май."]
      ],
      words: [
        ["днес", "heute"], ["утре", "morgen"], ["вчера", "gestern"], ["сега", "jetzt"], ["понеделник", "Montag"], ["вторник", "Dienstag"],
        ["сряда", "Mittwoch"], ["четвъртък", "Donnerstag"], ["петък", "Freitag"], ["събота", "Samstag"], ["неделя", "Sonntag"],
        ["сутрин", "morgens"], ["вечер", "abends"]
      ],
      sentences: [
        ["Днес е понеделник.", "Heute ist Montag."],
        ["Утре е вторник.", "Morgen ist Dienstag."],
        ["Вчера беше неделя.", "Gestern war Sonntag."],
        ["Ще се видим утре.", "Wir sehen uns morgen."],
        ["Сега работя.", "Jetzt arbeite ich.", "Работя сега."],
        ["В петък вечер съм свободен.", "Am Freitagabend habe ich Zeit."]
      ],
      dialogs: [
        {
          title: "Verabredung",
          lines: [
            ["Елена", "Свободен ли си в петък?", "Hast du am Freitag Zeit?"],
            ["Тони", "В петък работя. А в събота?", "Am Freitag arbeite ich. Und am Samstag?"],
            ["Елена", "В събота е добре. Вечер?", "Samstag passt. Abends?"],
            ["Тони", "Да, в седем.", "Ja, um sieben."],
            ["Елена", "Супер! До събота!", "Super! Bis Samstag!"]
          ],
          questions: [
            { q: "Wann treffen sich die beiden?", o: ["Am Freitag", "Am Samstag", "Am Sonntag"], a: 1 },
            { q: "Um wie viel Uhr?", o: ["Um sechs", "Um sieben", "Um acht"], a: 1 }
          ]
        },
        {
          title: "Welcher Tag ist heute?",
          lines: [
            ["Тони", "Бабо, кой ден сме днес?", "Oma, welcher Tag ist heute?"],
            ["Баба", "Днес е сряда.", "Heute ist Mittwoch."],
            ["Тони", "Значи утре е четвъртък. Утре работя.", "Dann ist morgen Donnerstag. Morgen arbeite ich."],
            ["Баба", "А в неделя?", "Und am Sonntag?"],
            ["Тони", "В неделя съм при теб!", "Am Sonntag bin ich bei dir!"]
          ],
          questions: [
            { q: "Welcher Tag ist heute?", o: ["Dienstag", "Mittwoch", "Donnerstag"], a: 1 },
            { q: "Wann besucht Toni Oma?", o: ["Morgen", "Am Samstag", "Am Sonntag"], a: 2 }
          ]
        }
      ]
    },
    {
      id: "gefuehle", title: "Wie geht’s dir?", sub: "Gefühle und Befinden",
      tips: [
        ["Er oder sie?", "Adjektive richten sich nach dir: уморен съм (ich bin müde, Mann), уморена съм (Frau)."],
        ["Обичам те", "„Обичам те“ sagt man in der Familie und zu Partnern: Ich hab dich lieb / Ich liebe dich."]
      ],
      words: [
        ["много добре", "sehr gut"], ["лошо", "schlecht"], ["уморен", "müde"], ["гладен", "hungrig"], ["щастлив", "glücklich"], ["болен", "krank"],
        ["време", "Zeit"], ["нямам", "ich habe nicht"], ["обичам те", "ich hab dich lieb"], ["не се притеснявай", "mach dir keine Sorgen"]
      ],
      sentences: [
        ["Днес съм много уморен.", "Heute bin ich sehr müde."],
        ["Гладен ли си?", "Hast du Hunger?"],
        ["Нямам време сега.", "Ich habe jetzt keine Zeit.", "Сега нямам време."],
        ["Не се притеснявай.", "Mach dir keine Sorgen."],
        ["Обичам те!", "Ich hab dich lieb!"],
        ["Тя е много щастлива.", "Sie ist sehr glücklich."]
      ],
      dialogs: [
        {
          title: "Anruf von Mama",
          lines: [
            ["Тони", "Ало, мамо!", "Hallo, Mama!"],
            ["Мама", "Здравей, сине! Как си?", "Hallo, mein Sohn! Wie geht es dir?"],
            ["Тони", "Добре съм, но съм уморен.", "Mir geht es gut, aber ich bin müde."],
            ["Мама", "Яде ли днес?", "Hast du heute gegessen?"],
            ["Тони", "Да, мамо. Не се притеснявай.", "Ja, Mama. Mach dir keine Sorgen."],
            ["Мама", "Обичам те!", "Ich hab dich lieb!"],
            ["Тони", "И аз те обичам!", "Ich dich auch!"]
          ],
          questions: [
            { q: "Wie geht es Toni?", o: ["Schlecht, er ist krank", "Gut, aber er ist müde", "Er hat Hunger"], a: 1 },
            { q: "Was fragt Mama?", o: ["Ob er heute gegessen hat", "Wann er kommt", "Ob er arbeitet"], a: 0 }
          ]
        },
        {
          title: "Hunger!",
          lines: [
            ["Ани", "Гладен ли си?", "Hast du Hunger?"],
            ["Тони", "Много! Днес не съм ял.", "Sehr! Ich habe heute nichts gegessen."],
            ["Ани", "Хайде на пица!", "Komm, gehen wir Pizza essen!"],
            ["Тони", "Супер идея!", "Super Idee!"]
          ],
          questions: [
            { q: "Hat Toni Hunger?", o: ["Nein", "Ja, sehr", "Ein bisschen"], a: 1 },
            { q: "Was schlägt Ani vor?", o: ["Pizza essen", "Kochen", "Ins Café gehen"], a: 0 }
          ]
        }
      ]
    }
  ]
};

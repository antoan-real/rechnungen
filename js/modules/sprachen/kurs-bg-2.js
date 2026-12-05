// Bulgarisch, Abschnitt 2 „Alltag“ (A1–A2). Format siehe kurs-bg.js. IDs nie ändern.
export const ABSCHNITT_2 = {
  id: "s2", title: "Alltag", level: "A1–A2", sub: "Wohnung, Einkaufen, Arbeit, Freizeit, Wetter, Gesundheit, Stadt, Feste",
  units: [
    {
      id: "wohnung", title: "Zuhause", sub: "Wohnung, Zimmer, Möbel",
      tips: [
        ["Es gibt = има", "„Има“ heißt „es gibt“: Има три стаи. (Es gibt drei Zimmer.) Verneint: Няма балкон. (Es gibt keinen Balkon.)"],
        ["Artikel", "апартамент → апартаментът, кухня → кухнята, легло → леглото. Mehrzahl: стаи → стаите."]
      ],
      words: [
        ["къща", "Haus"], ["апартамент", "Wohnung"], ["стая", "Zimmer"], ["кухня", "Küche"], ["баня", "Bad"], ["спалня", "Schlafzimmer"],
        ["хол", "Wohnzimmer"], ["легло", "Bett"], ["маса", "Tisch"], ["стол", "Stuhl"], ["прозорец", "Fenster"], ["врата", "Tür"],
        ["голям", "groß"], ["малък", "klein"]
      ],
      sentences: [
        ["Живея в апартамент.", "Ich wohne in einer Wohnung."],
        ["Апартаментът е малък, но хубав.", "Die Wohnung ist klein, aber schön."],
        ["Кухнята е голяма.", "Die Küche ist groß."],
        ["Колко стаи има?", "Wie viele Zimmer gibt es?"],
        ["Има три стаи и една баня.", "Es gibt drei Zimmer und ein Bad."],
        ["Котката е на леглото.", "Die Katze ist auf dem Bett."],
        ["Отвори прозореца, моля.", "Mach bitte das Fenster auf."]
      ],
      dialogs: [
        {
          title: "Die neue Wohnung",
          lines: [
            ["Ани", "Имаш ли нов апартамент?", "Hast du eine neue Wohnung?"],
            ["Георги", "Да! Има две стаи и голяма кухня.", "Ja! Sie hat zwei Zimmer und eine große Küche."],
            ["Ани", "А има ли балкон?", "Und gibt es einen Balkon?"],
            ["Георги", "Да, малък балкон.", "Ja, einen kleinen Balkon."],
            ["Ани", "Супер! Кога да дойда?", "Super! Wann soll ich vorbeikommen?"],
            ["Георги", "Ела в събота.", "Komm am Samstag."]
          ],
          questions: [
            { q: "Wie viele Zimmer hat die Wohnung?", o: ["Eins", "Zwei", "Drei"], a: 1 },
            { q: "Wann kommt Ani vorbei?", o: ["Am Freitag", "Am Samstag", "Heute"], a: 1 }
          ]
        },
        {
          title: "Wo ist mein Handy?",
          lines: [
            ["Тони", "Мамо, къде е телефонът ми?", "Mama, wo ist mein Handy?"],
            ["Мама", "Не е ли в хола?", "Ist es nicht im Wohnzimmer?"],
            ["Тони", "Не, не е там.", "Nein, da ist es nicht."],
            ["Мама", "Виж в кухнята, на масата.", "Schau in der Küche, auf dem Tisch."],
            ["Тони", "Да, тук е! Благодаря!", "Ja, hier ist es! Danke!"]
          ],
          questions: [
            { q: "Was sucht Toni?", o: ["Seine Schlüssel", "Sein Handy", "Seine Tasche"], a: 1 },
            { q: "Wo ist es?", o: ["Im Wohnzimmer", "Auf dem Küchentisch", "Im Bad"], a: 1 }
          ]
        }
      ]
    },
    {
      id: "einkaufen", title: "Einkaufen", sub: "Preise, Kleidung, bezahlen",
      tips: [
        ["Dieser, diese, dieses", "този (m), тази (f), това (n), тези (Pl.): тази риза (dieses Hemd), тези обувки (diese Schuhe)."],
        ["Mit Karte?", "Мога ли да платя с карта? – In kleinen Läden und auf dem Markt zahlt man oft bar (в брой)."]
      ],
      words: [
        ["пазар", "Markt"], ["цена", "Preis"], ["евтино", "billig"], ["скъпо", "teuer"], ["пари", "Geld"], ["карта", "Karte"],
        ["риза", "Hemd"], ["панталон", "Hose"], ["обувки", "Schuhe"], ["рокля", "Kleid"], ["размер", "Größe"], ["купувам", "ich kaufe"],
        ["плащам", "ich bezahle"], ["търся", "ich suche"]
      ],
      sentences: [
        ["Колко струва тази риза?", "Wie viel kostet dieses Hemd?"],
        ["Много е скъпо.", "Das ist sehr teuer."],
        ["Търся обувки.", "Ich suche Schuhe."],
        ["Какъв размер?", "Welche Größe?"],
        ["Мога ли да платя с карта?", "Kann ich mit Karte zahlen?"],
        ["Ще взема роклята.", "Ich nehme das Kleid."],
        ["Купувам хляб и мляко.", "Ich kaufe Brot und Milch."]
      ],
      dialogs: [
        {
          title: "Im Kleidungsgeschäft",
          lines: [
            ["Продавачка", "Добър ден! Мога ли да помогна?", "Guten Tag! Kann ich helfen?"],
            ["Тони", "Търся риза.", "Ich suche ein Hemd."],
            ["Продавачка", "Какъв размер носите?", "Welche Größe tragen Sie?"],
            ["Тони", "Среден. Колко струва тази?", "Mittel. Was kostet dieses hier?"],
            ["Продавачка", "Двайсет и пет евро.", "Fünfundzwanzig Euro."],
            ["Тони", "Добре, ще я взема. Мога ли да платя с карта?", "Gut, ich nehme es. Kann ich mit Karte zahlen?"],
            ["Продавачка", "Разбира се.", "Natürlich."]
          ],
          questions: [
            { q: "Was kostet das Hemd?", o: ["15 Euro", "25 Euro", "50 Euro"], a: 1 },
            { q: "Wie bezahlt Toni?", o: ["Bar", "Mit Karte", "Gar nicht"], a: 1 }
          ]
        },
        {
          title: "Oma auf dem Markt",
          lines: [
            ["Баба", "Колко са доматите?", "Was kosten die Tomaten?"],
            ["Продавач", "Два евро килограмът.", "Zwei Euro das Kilo."],
            ["Баба", "Скъпо е!", "Das ist teuer!"],
            ["Продавач", "Но са много хубави, от село.", "Aber sie sind sehr gut, vom Dorf."],
            ["Баба", "Добре, дайте ми един килограм.", "Gut, geben Sie mir ein Kilo."]
          ],
          questions: [
            { q: "Was kauft Oma?", o: ["Äpfel", "Tomaten", "Käse"], a: 1 },
            { q: "Was sagt sie zum Preis?", o: ["Billig!", "Teuer!", "Gut!"], a: 1 }
          ]
        }
      ]
    },
    {
      id: "farben", title: "Farben und Beschreiben", sub: "Aussehen, Eigenschaften",
      tips: [
        ["Adjektive ändern sich", "червен (m), червена (f), червено (n), червени (Mehrzahl): червена кола, червено вино."],
        ["Lieblings-", "любим: любимият ми цвят (meine Lieblingsfarbe), любимата ми песен (mein Lieblingslied)."]
      ],
      words: [
        ["червен", "rot"], ["син", "blau"], ["зелен", "grün"], ["жълт", "gelb"], ["бял", "weiß"], ["черен", "schwarz"], ["хубав", "schön"],
        ["нов", "neu"], ["стар", "alt"], ["висок", "groß (Person)"], ["нисък", "klein (Person)"], ["млад", "jung"], ["интересен", "interessant"],
        ["любим", "Lieblings-"]
      ],
      sentences: [
        ["Колата е червена.", "Das Auto ist rot."],
        ["Небето е синьо.", "Der Himmel ist blau."],
        ["Любимият ми цвят е зелен.", "Meine Lieblingsfarbe ist Grün."],
        ["Брат ми е висок.", "Mein Bruder ist groß."],
        ["Това е стара къща.", "Das ist ein altes Haus."],
        ["Книгата е много интересна.", "Das Buch ist sehr interessant."],
        ["Имам ново колело.", "Ich habe ein neues Fahrrad."]
      ],
      dialogs: [
        {
          title: "Lieblingsfarben",
          lines: [
            ["Ани", "Кой е любимият ти цвят?", "Was ist deine Lieblingsfarbe?"],
            ["Тони", "Синьо. А твоят?", "Blau. Und deine?"],
            ["Ани", "Моят е жълто. Като слънцето!", "Meine ist Gelb. Wie die Sonne!"],
            ["Тони", "Затова ли имаш жълта кола?", "Hast du deshalb ein gelbes Auto?"],
            ["Ани", "Точно така!", "Genau!"]
          ],
          questions: [
            { q: "Was ist Tonis Lieblingsfarbe?", o: ["Gelb", "Blau", "Rot"], a: 1 },
            { q: "Was ist bei Ani gelb?", o: ["Ihr Auto", "Ihr Kleid", "Ihre Wohnung"], a: 0 }
          ]
        },
        {
          title: "Der neue Kollege",
          lines: [
            ["Елена", "Кой е онзи висок мъж?", "Wer ist der große Mann da?"],
            ["Мария", "Това е новият ми колега.", "Das ist mein neuer Kollege."],
            ["Елена", "Млад ли е?", "Ist er jung?"],
            ["Мария", "Да, на двайсет и пет години е.", "Ja, er ist fünfundzwanzig."],
            ["Елена", "И е много симпатичен!", "Und er ist sehr sympathisch!"]
          ],
          questions: [
            { q: "Wer ist der Mann?", o: ["Marias Bruder", "Marias neuer Kollege", "Elenas Freund"], a: 1 },
            { q: "Wie alt ist er?", o: ["25", "35", "52"], a: 0 }
          ]
        }
      ]
    },
    {
      id: "arbeit", title: "Arbeit und Studium", sub: "Berufe, Büro, Termine",
      tips: [
        ["Berufe", "Viele Berufe haben eine weibliche Form: учител → учителка, студент → студентка. Bei лекар sagt man oft auch „тя е лекар“."],
        ["Was arbeitest du?", "Какво работиш? – Работя като инженер. (Ich arbeite als Ingenieur.)"]
      ],
      words: [
        ["работа", "Arbeit"], ["офис", "Büro"], ["колега", "Kollege"], ["шеф", "Chef"], ["лекар", "Arzt"], ["учител", "Lehrer"],
        ["студент", "Student"], ["инженер", "Ingenieur"], ["фирма", "Firma"], ["среща", "Termin, Treffen"], ["заплата", "Gehalt"],
        ["свободен", "frei"], ["зает", "beschäftigt"], ["университет", "Universität"]
      ],
      sentences: [
        ["Какво работиш?", "Was arbeitest du?"],
        ["Аз съм студент.", "Ich bin Student."],
        ["Работя в голяма фирма.", "Ich arbeite in einer großen Firma."],
        ["Днес имам среща с шефа.", "Heute habe ich einen Termin mit dem Chef."],
        ["Тя е лекар.", "Sie ist Ärztin."],
        ["Съжалявам, зает съм.", "Tut mir leid, ich bin beschäftigt."],
        ["Уча в университета.", "Ich studiere an der Universität."]
      ],
      dialogs: [
        {
          title: "Was machst du beruflich?",
          lines: [
            ["Георги", "Какво работиш?", "Was machst du beruflich?"],
            ["Тони", "Уча и работя. Работя във фирма за имоти.", "Ich studiere und arbeite. Ich arbeite in einer Immobilienfirma."],
            ["Георги", "Интересно! Харесва ли ти?", "Interessant! Gefällt es dir?"],
            ["Тони", "Да, много. Колегите са супер.", "Ja, sehr. Die Kollegen sind super."],
            ["Георги", "А шефът?", "Und der Chef?"],
            ["Тони", "И той е добър.", "Der ist auch gut."]
          ],
          questions: [
            { q: "Wo arbeitet Toni?", o: ["In einer Bank", "In einer Immobilienfirma", "In einem Restaurant"], a: 1 },
            { q: "Wie findet er die Kollegen?", o: ["Super", "Langweilig", "Streng"], a: 0 }
          ]
        },
        {
          title: "Anruf im Büro",
          lines: [
            ["Секретарка", "Фирма „Слънце“, добър ден.", "Firma „Sonne“, guten Tag."],
            ["Тони", "Добър ден. Може ли господин Петров?", "Guten Tag. Kann ich Herrn Petrov sprechen?"],
            ["Секретарка", "Съжалявам, той е на среща.", "Tut mir leid, er ist in einem Termin."],
            ["Тони", "Кога ще е свободен?", "Wann ist er frei?"],
            ["Секретарка", "След един час.", "In einer Stunde."]
          ],
          questions: [
            { q: "Wo ist Herr Petrov?", o: ["Im Urlaub", "In einem Termin", "Zu Hause"], a: 1 },
            { q: "Wann ist er frei?", o: ["In einer Stunde", "Morgen", "Am Montag"], a: 0 }
          ]
        }
      ]
    },
    {
      id: "freizeit", title: "Freizeit", sub: "Hobbys, Sport, Kino",
      tips: [
        ["Ich … gern", "обичам да + Verb: Обичам да чета. (Ich lese gern.) Обичам да плувам. (Ich schwimme gern.)"],
        ["Lass uns …", "Да + Verb in der wir-Form: Да отидем на кино! (Lass uns ins Kino gehen!)"]
      ],
      words: [
        ["спорт", "Sport"], ["футбол", "Fußball"], ["музика", "Musik"], ["книга", "Buch"], ["кино", "Kino"], ["игра", "Spiel"],
        ["разходка", "Spaziergang"], ["плувам", "ich schwimme"], ["чета", "ich lese"], ["гледам", "ich schaue"], ["играя", "ich spiele"],
        ["пея", "ich singe"], ["свободно време", "Freizeit"], ["приятели", "Freunde"]
      ],
      sentences: [
        ["Какво правиш в свободното си време?", "Was machst du in deiner Freizeit?"],
        ["Обичам да чета книги.", "Ich lese gern Bücher."],
        ["Играя футбол с приятели.", "Ich spiele Fußball mit Freunden."],
        ["Вечер гледам филми.", "Abends schaue ich Filme.", "Гледам филми вечер."],
        ["Да отидем на кино!", "Lass uns ins Kino gehen!"],
        ["Тя пее много хубаво.", "Sie singt sehr schön."],
        ["В неделя ходим на разходка.", "Am Sonntag gehen wir spazieren."]
      ],
      dialogs: [
        {
          title: "Pläne fürs Wochenende",
          lines: [
            ["Ани", "Какво ще правиш в събота?", "Was machst du am Samstag?"],
            ["Тони", "Не знам още. Защо?", "Weiß ich noch nicht. Warum?"],
            ["Ани", "Има нов филм в киното.", "Im Kino läuft ein neuer Film."],
            ["Тони", "Какъв филм?", "Was für ein Film?"],
            ["Ани", "Комедия.", "Eine Komödie."],
            ["Тони", "Супер, идвам!", "Super, ich komme mit!"]
          ],
          questions: [
            { q: "Wohin wollen die beiden?", o: ["Ins Kino", "Ins Theater", "Zum Fußball"], a: 0 },
            { q: "Was für ein Film ist es?", o: ["Ein Krimi", "Eine Komödie", "Ein Liebesfilm"], a: 1 }
          ]
        },
        {
          title: "Sport",
          lines: [
            ["Георги", "Тренираш ли?", "Trainierst du?"],
            ["Тони", "Да, ходя на фитнес три пъти седмично.", "Ja, ich gehe dreimal pro Woche ins Fitnessstudio."],
            ["Георги", "Браво! Аз само плувам.", "Bravo! Ich schwimme nur."],
            ["Тони", "Плуването е много здравословно.", "Schwimmen ist sehr gesund."],
            ["Георги", "Да, и е приятно.", "Ja, und es macht Spaß."]
          ],
          questions: [
            { q: "Wie oft trainiert Toni?", o: ["Einmal pro Woche", "Dreimal pro Woche", "Jeden Tag"], a: 1 },
            { q: "Was macht Georgi?", o: ["Er schwimmt", "Er läuft", "Er spielt Fußball"], a: 0 }
          ]
        }
      ]
    },
    {
      id: "wetter", title: "Wetter und Jahreszeiten", sub: "Sonne, Regen, Schnee",
      tips: [
        ["Es regnet", "„Вали“ heißt „es regnet“. Schnee: вали сняг. Ohne „es“: Студено е. (Es ist kalt.)"],
        ["Grad", "Двайсет градуса (20 Grad). Minusgrade: минус пет градуса."]
      ],
      words: [
        ["времето", "das Wetter"], ["слънчево", "sonnig"], ["вали", "es regnet"], ["сняг", "Schnee"], ["студено", "kalt"], ["топло", "warm"],
        ["горещо", "heiß"], ["вятър", "Wind"], ["облачно", "bewölkt"], ["пролет", "Frühling"], ["градус", "Grad"], ["чадър", "Regenschirm"],
        ["яке", "Jacke"], ["навън", "draußen"]
      ],
      sentences: [
        ["Какво е времето днес?", "Wie ist das Wetter heute?"],
        ["Днес е слънчево и топло.", "Heute ist es sonnig und warm."],
        ["Вали дъжд.", "Es regnet."],
        ["Вземи чадър!", "Nimm einen Regenschirm mit!"],
        ["През зимата е много студено.", "Im Winter ist es sehr kalt."],
        ["Навън е двайсет градуса.", "Draußen sind es zwanzig Grad."],
        ["Утре ще вали сняг.", "Morgen wird es schneien."]
      ],
      dialogs: [
        {
          title: "Wetter am Telefon",
          lines: [
            ["Мама", "Как е времето в Германия?", "Wie ist das Wetter in Deutschland?"],
            ["Тони", "Студено е и вали. А при вас?", "Es ist kalt und regnet. Und bei euch?"],
            ["Мама", "Тук е слънчево. Петнайсет градуса.", "Hier ist es sonnig. Fünfzehn Grad."],
            ["Тони", "Завиждам ви!", "Ich beneide euch!"],
            ["Мама", "Облечи се топло!", "Zieh dich warm an!"]
          ],
          questions: [
            { q: "Wie ist das Wetter in Deutschland?", o: ["Sonnig und warm", "Kalt und regnerisch", "Es schneit"], a: 1 },
            { q: "Wie warm ist es bei Mama?", o: ["5 Grad", "15 Grad", "25 Grad"], a: 1 }
          ]
        },
        {
          title: "Ausflug in die Berge",
          lines: [
            ["Ани", "Да отидем на планина утре?", "Fahren wir morgen in die Berge?"],
            ["Георги", "Ще вали ли?", "Wird es regnen?"],
            ["Ани", "Не, ще е слънчево.", "Nein, es wird sonnig."],
            ["Георги", "Добре. Но горе е студено, вземи яке.", "Gut. Aber oben ist es kalt, nimm eine Jacke mit."],
            ["Ани", "Разбира се.", "Natürlich."]
          ],
          questions: [
            { q: "Wohin wollen sie fahren?", o: ["Ans Meer", "In die Berge", "In die Stadt"], a: 1 },
            { q: "Was soll Ani mitnehmen?", o: ["Einen Schirm", "Eine Jacke", "Essen"], a: 1 }
          ]
        }
      ]
    },
    {
      id: "koerper", title: "Körper und Gesundheit", sub: "Beim Arzt, in der Apotheke",
      tips: [
        ["Es tut weh", "„Боли ме“ + Körperteil mit Artikel: Боли ме главата. (Mir tut der Kopf weh.) Боли ме гърлото. (Mein Hals tut weh.)"],
        ["Gute Besserung", "Оздравявай бързо! sagt man zu Freunden, höflich: Оздравявайте бързо!"]
      ],
      words: [
        ["глава", "Kopf"], ["корем", "Bauch"], ["гърло", "Hals"], ["зъб", "Zahn"], ["крак", "Bein, Fuß"], ["гръб", "Rücken"],
        ["боли ме", "es tut mir weh"], ["аптека", "Apotheke"], ["лекарство", "Medikament"], ["температура", "Fieber"],
        ["настинка", "Erkältung"], ["болница", "Krankenhaus"], ["здраве", "Gesundheit"]
      ],
      sentences: [
        ["Боли ме главата.", "Ich habe Kopfschmerzen."],
        ["Боли ме гърлото.", "Ich habe Halsschmerzen."],
        ["Имам температура.", "Ich habe Fieber."],
        ["Къде е най-близката аптека?", "Wo ist die nächste Apotheke?"],
        ["Трябва да отидеш на лекар.", "Du musst zum Arzt gehen."],
        ["Пий много вода.", "Trink viel Wasser."],
        ["Оздравявай бързо!", "Gute Besserung!"]
      ],
      dialogs: [
        {
          title: "Beim Arzt",
          lines: [
            ["Лекарка", "Какво ви има?", "Was fehlt Ihnen?"],
            ["Тони", "Боли ме гърлото и имам температура.", "Ich habe Halsschmerzen und Fieber."],
            ["Лекарка", "От кога?", "Seit wann?"],
            ["Тони", "От вчера.", "Seit gestern."],
            ["Лекарка", "Това е настинка. Пийте чай и почивайте.", "Das ist eine Erkältung. Trinken Sie Tee und ruhen Sie sich aus."],
            ["Тони", "Благодаря, докторе.", "Danke, Frau Doktor."]
          ],
          questions: [
            { q: "Was hat Toni?", o: ["Bauchschmerzen", "Halsschmerzen und Fieber", "Rückenschmerzen"], a: 1 },
            { q: "Seit wann?", o: ["Seit gestern", "Seit einer Woche", "Seit heute Morgen"], a: 0 }
          ]
        },
        {
          title: "Gute Besserung",
          lines: [
            ["Ани", "Как си? Чух, че си болен.", "Wie geht’s dir? Ich habe gehört, du bist krank."],
            ["Тони", "Вече съм по-добре.", "Es geht mir schon besser."],
            ["Ани", "Трябва ли ти нещо?", "Brauchst du etwas?"],
            ["Тони", "Не, благодаря. Имам всичко.", "Nein, danke. Ich habe alles."],
            ["Ани", "Оздравявай бързо!", "Gute Besserung!"]
          ],
          questions: [
            { q: "Wie geht es Toni?", o: ["Schlechter", "Schon besser", "Er ist im Krankenhaus"], a: 1 },
            { q: "Braucht er etwas?", o: ["Ja, Medikamente", "Nein, er hat alles", "Ja, Essen"], a: 1 }
          ]
        }
      ]
    },
    {
      id: "stadt", title: "In der Stadt", sub: "Bus, U-Bahn, Taxi",
      tips: [
        ["Womit?", "„с“ = mit: с автобуса (mit dem Bus), с метрото (mit der U-Bahn). Zu Fuß: пеша."],
        ["Fahrkarte", "In Sofia kannst du in Bus und U-Bahn oft direkt mit der Bankkarte am Automaten bezahlen."]
      ],
      words: [
        ["автобус", "Bus"], ["трамвай", "Straßenbahn"], ["метро", "U-Bahn"], ["такси", "Taxi"], ["кола", "Auto"], ["влак", "Zug"],
        ["спирка", "Haltestelle"], ["билет", "Fahrkarte"], ["център", "Zentrum"], ["музей", "Museum"], ["банка", "Bank"], ["парк", "Park"],
        ["пеша", "zu Fuß"], ["карам", "ich fahre (Auto)"]
      ],
      sentences: [
        ["Къде е автобусната спирка?", "Wo ist die Bushaltestelle?"],
        ["Един билет, моля.", "Eine Fahrkarte, bitte."],
        ["Отивам в центъра.", "Ich fahre ins Zentrum."],
        ["С метрото е по-бързо.", "Mit der U-Bahn geht es schneller."],
        ["Ходя пеша на работа.", "Ich gehe zu Fuß zur Arbeit."],
        ["Колко струва таксито до летището?", "Was kostet das Taxi zum Flughafen?"],
        ["Музеят е до парка.", "Das Museum ist neben dem Park."]
      ],
      dialogs: [
        {
          title: "Im Taxi",
          lines: [
            ["Шофьор", "Добър ден! Къде отивате?", "Guten Tag! Wohin fahren Sie?"],
            ["Ани", "До гарата, моля.", "Zum Bahnhof, bitte."],
            ["Шофьор", "Бързате ли?", "Haben Sie es eilig?"],
            ["Ани", "Да, влакът ми е в десет.", "Ja, mein Zug fährt um zehn."],
            ["Шофьор", "Няма проблем, ще стигнем навреме.", "Kein Problem, wir sind rechtzeitig da."]
          ],
          questions: [
            { q: "Wohin will Ani?", o: ["Zum Flughafen", "Zum Bahnhof", "Ins Hotel"], a: 1 },
            { q: "Wann fährt ihr Zug?", o: ["Um neun", "Um zehn", "Um elf"], a: 1 }
          ]
        },
        {
          title: "Mit der U-Bahn",
          lines: [
            ["Тони", "Как да стигна до центъра?", "Wie komme ich ins Zentrum?"],
            ["Георги", "Вземи метрото. Само три спирки.", "Nimm die U-Bahn. Nur drei Stationen."],
            ["Тони", "А къде купувам билет?", "Und wo kaufe ich eine Fahrkarte?"],
            ["Георги", "На автомата или с карта.", "Am Automaten oder mit Karte."],
            ["Тони", "Благодаря!", "Danke!"]
          ],
          questions: [
            { q: "Wie viele Stationen sind es?", o: ["Zwei", "Drei", "Fünf"], a: 1 },
            { q: "Wo bekommt Toni eine Fahrkarte?", o: ["Beim Fahrer", "Am Automaten oder mit Karte", "Im Kiosk"], a: 1 }
          ]
        }
      ]
    },
    {
      id: "tag", title: "Mein Tag", sub: "Tagesablauf und Uhrzeit",
      tips: [
        ["Reflexiv mit се/си", "Manche Verben haben ein kleines се oder си: къпя се (ich dusche), лягам си (ich gehe ins Bett)."],
        ["Halb", "и половина = halb: в шест и половина (um halb sieben, wörtlich: um sechs und eine halbe)."]
      ],
      words: [
        ["ставам", "ich stehe auf"], ["закусвам", "ich frühstücke"], ["обядвам", "ich esse zu Mittag"], ["вечерям", "ich esse zu Abend"],
        ["лягам си", "ich gehe ins Bett"], ["спя", "ich schlafe"], ["къпя се", "ich dusche"], ["обличам се", "ich ziehe mich an"],
        ["връщам се", "ich komme zurück"], ["рано", "früh"], ["късно", "spät"], ["обикновено", "normalerweise"], ["винаги", "immer"],
        ["вкъщи", "zu Hause"]
      ],
      sentences: [
        ["Ставам в седем часа.", "Ich stehe um sieben Uhr auf."],
        ["Закусвам кафе и баница.", "Zum Frühstück gibt es Kaffee und Baniza."],
        ["Обядвам в един часа.", "Ich esse um ein Uhr zu Mittag."],
        ["Обикновено си лягам късно.", "Normalerweise gehe ich spät ins Bett."],
        ["Връщам се вкъщи в шест.", "Ich komme um sechs nach Hause."],
        ["Винаги пия кафе сутрин.", "Morgens trinke ich immer Kaffee."],
        ["В събота спя до късно.", "Am Samstag schlafe ich lange."]
      ],
      dialogs: [
        {
          title: "Ein normaler Tag",
          lines: [
            ["Ани", "Кога ставаш сутрин?", "Wann stehst du morgens auf?"],
            ["Тони", "В шест и половина.", "Um halb sieben."],
            ["Ани", "Толкова рано!", "So früh!"],
            ["Тони", "Да, работата започва в осем.", "Ja, die Arbeit beginnt um acht."],
            ["Ани", "А кога се връщаш?", "Und wann kommst du zurück?"],
            ["Тони", "Около пет.", "Gegen fünf."]
          ],
          questions: [
            { q: "Wann steht Toni auf?", o: ["Um sechs", "Um halb sieben", "Um acht"], a: 1 },
            { q: "Wann beginnt seine Arbeit?", o: ["Um sieben", "Um acht", "Um neun"], a: 1 }
          ]
        },
        {
          title: "Frühstück bei Oma",
          lines: [
            ["Баба", "Добро утро! Закуската е готова.", "Guten Morgen! Das Frühstück ist fertig."],
            ["Тони", "Какво има?", "Was gibt es?"],
            ["Баба", "Баница и айрян.", "Baniza und Ayran."],
            ["Тони", "Ммм, обичам баница!", "Mmm, ich liebe Baniza!"],
            ["Баба", "Яж, яж, че си слаб!", "Iss, iss, du bist so dünn!"]
          ],
          questions: [
            { q: "Was gibt es zum Frühstück?", o: ["Brot und Käse", "Baniza und Ayran", "Kaffee und Kuchen"], a: 1 },
            { q: "Was meint Oma?", o: ["Toni ist zu dünn", "Toni ist zu spät", "Toni ist müde"], a: 0 }
          ]
        }
      ]
    },
    {
      id: "feste", title: "Feste und Glückwünsche", sub: "Geburtstag, Weihnachten, Prost",
      tips: [
        ["Честит …", "„Честит“ passt zu fast jedem Anlass: Честит рожден ден! Честит имен ден! (Namenstag – in Bulgarien so wichtig wie ein Geburtstag)."],
        ["Наздраве", "Beim Anstoßen schaut man sich in die Augen und sagt „Наздраве!“ – gern auch „За здраве!“ (Auf die Gesundheit!)."]
      ],
      words: [
        ["празник", "Fest, Feiertag"], ["рожден ден", "Geburtstag"], ["подарък", "Geschenk"], ["торта", "Torte"], ["гости", "Gäste"],
        ["Коледа", "Weihnachten"], ["Великден", "Ostern"], ["Нова година", "Neujahr"], ["наздраве", "prost"], ["честито", "herzlichen Glückwunsch"],
        ["празнувам", "ich feiere"], ["каня", "ich lade ein"], ["хоро", "Horo (Reigentanz)"], ["ракия", "Rakija"]
      ],
      sentences: [
        ["Честит рожден ден!", "Alles Gute zum Geburtstag!"],
        ["Весела Коледа!", "Frohe Weihnachten!"],
        ["Честита Нова година!", "Frohes neues Jahr!"],
        ["Наздраве!", "Prost!"],
        ["Каня те на рожден ден.", "Ich lade dich zum Geburtstag ein."],
        ["Това е подарък за теб.", "Das ist ein Geschenk für dich."],
        ["Да играем хоро!", "Lass uns Horo tanzen!"]
      ],
      dialogs: [
        {
          title: "Anis Geburtstag",
          lines: [
            ["Тони", "Честит рожден ден, Ани!", "Alles Gute zum Geburtstag, Ani!"],
            ["Ани", "Благодаря! Колко мило!", "Danke! Wie lieb!"],
            ["Тони", "Това е за теб.", "Das ist für dich."],
            ["Ани", "Подарък? Не трябваше!", "Ein Geschenk? Das wäre doch nicht nötig gewesen!"],
            ["Тони", "Отвори го!", "Mach es auf!"],
            ["Ани", "Книга! Много ти благодаря!", "Ein Buch! Vielen Dank!"]
          ],
          questions: [
            { q: "Was feiert Ani?", o: ["Namenstag", "Geburtstag", "Neujahr"], a: 1 },
            { q: "Was schenkt Toni ihr?", o: ["Ein Buch", "Blumen", "Eine Torte"], a: 0 }
          ]
        },
        {
          title: "Am Tisch mit Opa",
          lines: [
            ["Дядо", "Хайде, наздраве!", "Komm, prost!"],
            ["Тони", "Наздраве! За здраве!", "Prost! Auf die Gesundheit!"],
            ["Дядо", "Опитай ракията, домашна е.", "Probier den Rakija, der ist selbst gebrannt."],
            ["Тони", "Силна е!", "Der ist stark!"],
            ["Дядо", "Ха-ха, така трябва!", "Haha, so muss das sein!"]
          ],
          questions: [
            { q: "Was trinken die beiden?", o: ["Wein", "Rakija", "Bier"], a: 1 },
            { q: "Wie findet Toni das Getränk?", o: ["Süß", "Stark", "Schwach"], a: 1 }
          ]
        }
      ]
    }
  ]
};

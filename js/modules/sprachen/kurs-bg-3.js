// Bulgarisch, Abschnitt 3 „Gespräche“ (A2). Format siehe kurs-bg.js. IDs nie ändern.
export const ABSCHNITT_3 = {
  id: "s3", title: "Gespräche", level: "A2", sub: "Vergangenheit, Pläne, Reisen, Meinungen, Vergleiche, Notfälle, Small Talk",
  units: [
    {
      id: "gestern", title: "Gestern und am Wochenende", sub: "Erzählen, was war",
      tips: [
        ["Vergangenheit", "Für abgeschlossene Ereignisse nimmt man den Aorist: аз бях (ich war), ти/той беше, ходих (ich war unterwegs), видях (ich sah)."],
        ["Endungen", "ich: -х (гледах, купих), du/er/sie: ohne -х (гледа, купи), wir: -хме (гледахме)."]
      ],
      words: [
        ["бях", "ich war"], ["беше", "er/sie war"], ["ходих", "ich war (unterwegs)"], ["видях", "ich sah"], ["ядох", "ich aß"], ["пих", "ich trank"],
        ["купих", "ich kaufte"], ["гледах", "ich schaute"], ["срещнах", "ich traf"], ["миналата седмица", "letzte Woche"], ["снощи", "gestern Abend"],
        ["уикенд", "Wochenende"], ["море", "Meer"], ["риба", "Fisch"]
      ],
      sentences: [
        ["Вчера бях на работа.", "Gestern war ich auf der Arbeit."],
        ["Снощи гледах филм.", "Gestern Abend habe ich einen Film geschaut."],
        ["Какво прави през уикенда?", "Was hast du am Wochenende gemacht?"],
        ["Ходих на море.", "Ich war am Meer."],
        ["Видях стар приятел.", "Ich habe einen alten Freund getroffen."],
        ["Ядох мусака.", "Ich habe Musaka gegessen."],
        ["Миналата седмица купих нова кола.", "Letzte Woche habe ich ein neues Auto gekauft."]
      ],
      dialogs: [
        {
          title: "Wie war dein Wochenende?",
          lines: [
            ["Ани", "Как мина уикендът?", "Wie war das Wochenende?"],
            ["Тони", "Много хубаво! Ходих на море.", "Sehr schön! Ich war am Meer."],
            ["Ани", "Къде?", "Wo?"],
            ["Тони", "Във Варна.", "In Varna."],
            ["Ани", "И какво прави там?", "Und was hast du dort gemacht?"],
            ["Тони", "Плувах, ядох риба и спах много.", "Ich bin geschwommen, habe Fisch gegessen und viel geschlafen."]
          ],
          questions: [
            { q: "Wo war Toni?", o: ["In Sofia", "In Varna", "In den Bergen"], a: 1 },
            { q: "Was hat er gegessen?", o: ["Fisch", "Pizza", "Musaka"], a: 0 }
          ]
        },
        {
          title: "Gestern Abend",
          lines: [
            ["Мама", "Защо не вдигна снощи?", "Warum bist du gestern Abend nicht rangegangen?"],
            ["Тони", "Бях на кино с Ани.", "Ich war mit Ani im Kino."],
            ["Мама", "Какво гледахте?", "Was habt ihr geschaut?"],
            ["Тони", "Една комедия. Беше много смешна.", "Eine Komödie. Sie war sehr lustig."],
            ["Мама", "Добре, следващия път ми пиши.", "Gut, nächstes Mal schreib mir."]
          ],
          questions: [
            { q: "Wo war Toni?", o: ["Im Kino", "Bei der Arbeit", "Im Restaurant"], a: 0 },
            { q: "Wie war der Film?", o: ["Langweilig", "Sehr lustig", "Traurig"], a: 1 }
          ]
        }
      ]
    },
    {
      id: "plaene", title: "Pläne", sub: "Zukunft mit ще",
      tips: [
        ["Zukunft = ще", "ще + Gegenwart: ще отида (ich werde gehen), ще видим (wir werden sehen). Verneint: няма да отида."],
        ["Heute Abend", "довечера = heute Abend, вдругиден = übermorgen, следващата седмица = nächste Woche."]
      ],
      words: [
        ["ще", "werden (Zukunft)"], ["вдругиден", "übermorgen"], ["довечера", "heute Abend"], ["следващата седмица", "nächste Woche"],
        ["планирам", "ich plane"], ["ваканция", "Ferien"], ["почивка", "Urlaub, Pause"], ["мечта", "Traum"], ["надявам се", "ich hoffe"],
        ["може би", "vielleicht"], ["сигурно", "sicher"], ["скоро", "bald"], ["по-късно", "später"], ["изпит", "Prüfung"]
      ],
      sentences: [
        ["Утре ще отида на пазар.", "Morgen gehe ich auf den Markt."],
        ["Следващата седмица ще бъда в България.", "Nächste Woche bin ich in Bulgarien."],
        ["Какво ще правиш довечера?", "Was machst du heute Abend?"],
        ["Може би ще дойда.", "Vielleicht komme ich."],
        ["Надявам се да те видя скоро.", "Ich hoffe, dich bald zu sehen."],
        ["Ще ти се обадя по-късно.", "Ich rufe dich später an."],
        ["Мечтата ми е да живея на морето.", "Mein Traum ist es, am Meer zu leben."]
      ],
      dialogs: [
        {
          title: "Sommerpläne",
          lines: [
            ["Георги", "Къде ще ходиш през лятото?", "Wohin fährst du im Sommer?"],
            ["Тони", "Ще отида в България при баба.", "Ich fahre zu Oma nach Bulgarien."],
            ["Георги", "За колко време?", "Für wie lange?"],
            ["Тони", "За три седмици.", "Für drei Wochen."],
            ["Георги", "Ще ходиш ли на море?", "Fährst du auch ans Meer?"],
            ["Тони", "Да, сигурно ще отидем до Бургас.", "Ja, wir fahren sicher nach Burgas."]
          ],
          questions: [
            { q: "Wie lange bleibt Toni?", o: ["Eine Woche", "Drei Wochen", "Einen Monat"], a: 1 },
            { q: "Wo fährt er ans Meer?", o: ["Nach Varna", "Nach Burgas", "Nach Sozopol"], a: 1 }
          ]
        },
        {
          title: "Heute Abend",
          lines: [
            ["Ани", "Какво ще правиш довечера?", "Was machst du heute Abend?"],
            ["Тони", "Ще уча за изпит.", "Ich lerne für eine Prüfung."],
            ["Ани", "Жалко! Ще ходим на ресторант.", "Schade! Wir gehen ins Restaurant."],
            ["Тони", "Може би ще дойда по-късно.", "Vielleicht komme ich später."],
            ["Ани", "Добре, ще ти пиша.", "Okay, ich schreibe dir."]
          ],
          questions: [
            { q: "Was macht Toni heute Abend?", o: ["Er arbeitet", "Er lernt für eine Prüfung", "Er trifft Georgi"], a: 1 },
            { q: "Wohin gehen die anderen?", o: ["Ins Kino", "Ins Restaurant", "In eine Bar"], a: 1 }
          ]
        }
      ]
    },
    {
      id: "reisen", title: "Reisen", sub: "Hotel, Flughafen, Gepäck",
      tips: [
        ["Haben Sie …?", "Höflich fragen mit „Имате ли …?“: Имате ли свободна стая? (Haben Sie ein Zimmer frei?)"],
        ["Inklusive?", "включен (m), включена (f): Закуската включена ли е? (Ist das Frühstück inklusive?)"]
      ],
      words: [
        ["пътувам", "ich reise"], ["резервация", "Reservierung"], ["ключ", "Schlüssel"], ["паспорт", "Pass"], ["куфар", "Koffer"],
        ["самолет", "Flugzeug"], ["полет", "Flug"], ["пристигам", "ich komme an"], ["заминавам", "ich reise ab"], ["нощувка", "Übernachtung"],
        ["закуска", "Frühstück"], ["изглед", "Aussicht"], ["рецепция", "Rezeption"], ["закъснява", "hat Verspätung"]
      ],
      sentences: [
        ["Имам резервация.", "Ich habe eine Reservierung."],
        ["Имате ли свободна стая?", "Haben Sie ein Zimmer frei?"],
        ["Колко струва нощувката?", "Was kostet die Übernachtung?"],
        ["Закуската включена ли е?", "Ist das Frühstück inklusive?"],
        ["Полетът ми закъснява.", "Mein Flug hat Verspätung."],
        ["Къде мога да оставя куфара?", "Wo kann ich den Koffer lassen?"],
        ["Стаята има изглед към морето.", "Das Zimmer hat Meerblick."]
      ],
      dialogs: [
        {
          title: "An der Rezeption",
          lines: [
            ["Служител", "Добър вечер! Заповядайте.", "Guten Abend! Bitte schön."],
            ["Ани", "Добър вечер. Имам резервация на името Петрова.", "Guten Abend. Ich habe eine Reservierung auf den Namen Petrova."],
            ["Служител", "Да, за две нощувки. Паспорта, моля.", "Ja, für zwei Nächte. Den Pass, bitte."],
            ["Ани", "Ето. В колко е закуската?", "Hier. Wann gibt es Frühstück?"],
            ["Служител", "От седем до десет. Ето ключа. Стая двеста и пет.", "Von sieben bis zehn. Hier ist der Schlüssel. Zimmer 205."]
          ],
          questions: [
            { q: "Wie viele Nächte bleibt Ani?", o: ["Eine", "Zwei", "Drei"], a: 1 },
            { q: "Welche Zimmernummer hat sie?", o: ["105", "205", "250"], a: 1 }
          ]
        },
        {
          title: "Verspätung",
          lines: [
            ["Тони", "Мамо, полетът закъснява с един час.", "Mama, der Flug hat eine Stunde Verspätung."],
            ["Мама", "О, не! Кога пристигаш?", "Oh nein! Wann kommst du an?"],
            ["Тони", "Около девет вечерта.", "Gegen neun Uhr abends."],
            ["Мама", "Татко ще те чака на летището.", "Papa holt dich am Flughafen ab."],
            ["Тони", "Супер, благодаря!", "Super, danke!"]
          ],
          questions: [
            { q: "Wie viel Verspätung hat der Flug?", o: ["Eine halbe Stunde", "Eine Stunde", "Zwei Stunden"], a: 1 },
            { q: "Wer holt Toni ab?", o: ["Mama", "Papa", "Oma"], a: 1 }
          ]
        }
      ]
    },
    {
      id: "land", title: "Bulgarien entdecken", sub: "Städte, Meer, Berge, Dorf",
      tips: [
        ["Hauptstadt", "София е столицата на България. Weitere große Städte: Пловдив, Варна, Бургас."],
        ["Auf dem Dorf", "на село = auf dem Dorf (ohne Artikel): Баба живее на село. Ins Gebirge: на планина."]
      ],
      words: [
        ["столица", "Hauptstadt"], ["планина", "Gebirge"], ["река", "Fluss"], ["село", "Dorf"], ["манастир", "Kloster"], ["плаж", "Strand"],
        ["красив", "schön"], ["известен", "bekannt"], ["традиция", "Tradition"], ["природа", "Natur"], ["тихо", "ruhig"], ["въздух", "Luft"],
        ["градина", "Garten"], ["за първи път", "zum ersten Mal"]
      ],
      sentences: [
        ["София е столицата на България.", "Sofia ist die Hauptstadt Bulgariens."],
        ["Пловдив е много стар град.", "Plovdiv ist eine sehr alte Stadt."],
        ["Рилският манастир е известен.", "Das Rila-Kloster ist berühmt."],
        ["Обичам българската природа.", "Ich liebe die bulgarische Natur."],
        ["Плажът във Варна е красив.", "Der Strand in Varna ist schön."],
        ["Баба ми живее на село.", "Meine Oma lebt auf dem Dorf."],
        ["През зимата ходим на планина.", "Im Winter fahren wir in die Berge."]
      ],
      dialogs: [
        {
          title: "Wohin in Bulgarien?",
          lines: [
            ["Тони", "За първи път съм в България. Къде да отида?", "Ich bin zum ersten Mal in Bulgarien. Wohin soll ich fahren?"],
            ["Георги", "Задължително в Пловдив. Старият град е прекрасен.", "Unbedingt nach Plovdiv. Die Altstadt ist wunderschön."],
            ["Тони", "А морето?", "Und das Meer?"],
            ["Георги", "През лятото – Варна или Созопол.", "Im Sommer Varna oder Sozopol."],
            ["Тони", "А планините?", "Und die Berge?"],
            ["Георги", "Рила и Пирин. Там е много красиво.", "Rila und Pirin. Dort ist es sehr schön."]
          ],
          questions: [
            { q: "Welche Stadt empfiehlt Georgi zuerst?", o: ["Sofia", "Plovdiv", "Burgas"], a: 1 },
            { q: "Welche Gebirge nennt er?", o: ["Rila und Pirin", "Alpen", "Balkan und Rhodopen"], a: 0 }
          ]
        },
        {
          title: "Auf dem Dorf",
          lines: [
            ["Баба", "Харесва ли ти селото?", "Gefällt dir das Dorf?"],
            ["Тони", "Много! Тук е толкова тихо.", "Sehr! Hier ist es so ruhig."],
            ["Баба", "А въздухът е чист.", "Und die Luft ist sauber."],
            ["Тони", "И доматите са най-вкусните!", "Und die Tomaten sind die leckersten!"],
            ["Баба", "Защото са от моята градина!", "Weil sie aus meinem Garten sind!"]
          ],
          questions: [
            { q: "Wie ist es auf dem Dorf?", o: ["Laut", "Ruhig", "Langweilig"], a: 1 },
            { q: "Woher kommen die Tomaten?", o: ["Vom Markt", "Aus Omas Garten", "Aus dem Supermarkt"], a: 1 }
          ]
        }
      ]
    },
    {
      id: "telefon", title: "Telefon und Nachrichten", sub: "Anrufen, schreiben, Fotos",
      tips: [
        ["Am Telefon", "Man meldet sich mit „Ало?“ und beendet mit „Чао“ oder „Хайде, чао“."],
        ["Anrufen", "обаждам се (ich rufe an): Ще ти се обадя. (Ich rufe dich an.) Обади ми се! (Ruf mich an!)"]
      ],
      words: [
        ["телефон", "Telefon, Handy"], ["обаждам се", "ich rufe an"], ["съобщение", "Nachricht"], ["пиша", "ich schreibe"], ["номер", "Nummer"],
        ["чувам", "ich höre"], ["връзка", "Verbindung"], ["батерия", "Akku"], ["имейл", "E-Mail"], ["снимка", "Foto"], ["изпращам", "ich schicke"],
        ["отговарям", "ich antworte"], ["сладък", "süß"], ["съседи", "Nachbarn"]
      ],
      sentences: [
        ["Не те чувам добре.", "Ich höre dich nicht gut."],
        ["Батерията ми свършва.", "Mein Akku ist fast leer."],
        ["Какъв е номерът ти?", "Wie ist deine Nummer?"],
        ["Пиши ми съобщение.", "Schreib mir eine Nachricht."],
        ["Изпратих ти снимка.", "Ich habe dir ein Foto geschickt."],
        ["Защо не отговаряш?", "Warum antwortest du nicht?"],
        ["Обади ми се довечера.", "Ruf mich heute Abend an."]
      ],
      dialogs: [
        {
          title: "Schlechte Verbindung",
          lines: [
            ["Тони", "Ало, Ани?", "Hallo, Ani?"],
            ["Ани", "Ало? Не те чувам добре!", "Hallo? Ich höre dich nicht gut!"],
            ["Тони", "Сега чуваш ли ме?", "Hörst du mich jetzt?"],
            ["Ани", "Да, сега е по-добре.", "Ja, jetzt ist es besser."],
            ["Тони", "Батерията ми свършва. Ще ти пиша.", "Mein Akku ist fast leer. Ich schreibe dir."],
            ["Ани", "Добре, чао!", "Okay, tschüss!"]
          ],
          questions: [
            { q: "Was ist das Problem?", o: ["Die Verbindung ist schlecht", "Ani ist müde", "Toni ist zu spät"], a: 0 },
            { q: "Warum will Toni schreiben?", o: ["Er hat keine Zeit", "Sein Akku ist fast leer", "Er ist im Kino"], a: 1 }
          ]
        },
        {
          title: "Ein Foto von Oma",
          lines: [
            ["Баба", "Тони, видя ли снимката?", "Toni, hast du das Foto gesehen?"],
            ["Тони", "Да, бабо! Котето е много сладко.", "Ja, Oma! Das Kätzchen ist sehr süß."],
            ["Баба", "То е на съседите.", "Es gehört den Nachbarn."],
            ["Тони", "Изпрати ми още снимки!", "Schick mir noch mehr Fotos!"],
            ["Баба", "Добре, сине.", "Okay, mein Junge."]
          ],
          questions: [
            { q: "Was ist auf dem Foto?", o: ["Ein Hund", "Ein Kätzchen", "Omas Garten"], a: 1 },
            { q: "Wem gehört es?", o: ["Oma", "Den Nachbarn", "Toni"], a: 1 }
          ]
        }
      ]
    },
    {
      id: "meinung", title: "Was gefällt dir?", sub: "Mögen, Meinung, Zustimmen",
      tips: [
        ["Es gefällt mir", "харесва ми (Einzahl), харесват ми (Mehrzahl): Харесва ми филмът. Харесват ми песните."],
        ["Meiner Meinung nach", "според мен = meiner Meinung nach. Мисля, че … = Ich denke, dass …"]
      ],
      words: [
        ["харесва ми", "es gefällt mir"], ["не ми харесва", "es gefällt mir nicht"], ["мисля", "ich denke"], ["според мен", "meiner Meinung nach"],
        ["прав си", "du hast recht"], ["скучен", "langweilig"], ["смешен", "lustig"], ["страхотен", "großartig"], ["ужасен", "schrecklich"],
        ["предпочитам", "ich mag lieber"], ["съгласен съм", "ich stimme zu"], ["песен", "Lied"], ["честно казано", "ehrlich gesagt"], ["наистина", "wirklich"]
      ],
      sentences: [
        ["Харесва ми този град.", "Diese Stadt gefällt mir."],
        ["Не ми харесва студът.", "Die Kälte gefällt mir nicht."],
        ["Според мен филмът беше скучен.", "Meiner Meinung nach war der Film langweilig."],
        ["Мисля, че си прав.", "Ich denke, du hast recht."],
        ["Предпочитам чай пред кафе.", "Ich mag Tee lieber als Kaffee."],
        ["Харесват ми българските песни.", "Mir gefallen die bulgarischen Lieder."],
        ["Съгласен съм с теб.", "Ich stimme dir zu."]
      ],
      dialogs: [
        {
          title: "Nach dem Kino",
          lines: [
            ["Ани", "Хареса ли ти филмът?", "Hat dir der Film gefallen?"],
            ["Тони", "Честно казано, не много. Беше скучен.", "Ehrlich gesagt, nicht sehr. Er war langweilig."],
            ["Ани", "Наистина ли? На мен ми хареса!", "Wirklich? Mir hat er gefallen!"],
            ["Тони", "Е, музиката беше страхотна.", "Na ja, die Musik war großartig."],
            ["Ани", "Ето, виждаш ли!", "Siehst du!"]
          ],
          questions: [
            { q: "Wie fand Toni den Film?", o: ["Großartig", "Langweilig", "Lustig"], a: 1 },
            { q: "Was fand er trotzdem gut?", o: ["Die Musik", "Die Schauspieler", "Das Popcorn"], a: 0 }
          ]
        },
        {
          title: "Musaka oder Sarmi?",
          lines: [
            ["Баба", "Какво предпочиташ – мусака или сарми?", "Was magst du lieber – Musaka oder Sarmi?"],
            ["Тони", "И двете ми харесват!", "Ich mag beides!"],
            ["Баба", "Трябва да избереш!", "Du musst dich entscheiden!"],
            ["Тони", "Добре... сарми.", "Okay ... Sarmi."],
            ["Баба", "Знаех си!", "Wusste ich’s doch!"]
          ],
          questions: [
            { q: "Zwischen welchen Gerichten soll Toni wählen?", o: ["Musaka und Sarmi", "Baniza und Ayran", "Salat und Brot"], a: 0 },
            { q: "Was wählt er am Ende?", o: ["Musaka", "Sarmi", "Beides"], a: 1 }
          ]
        }
      ]
    },
    {
      id: "vergleich", title: "Vergleichen", sub: "größer, am größten",
      tips: [
        ["по- und най-", "по- macht „mehr“: по-голям (größer). най- macht „am meisten“: най-голям (am größten). Mit Bindestrich!"],
        ["als = от", "Пловдив е по-малък от София. (Plovdiv ist kleiner als Sofia.)"]
      ],
      words: [
        ["по-голям", "größer"], ["по-малък", "kleiner"], ["най-добър", "der beste"], ["по-добре", "besser"], ["по-бързо", "schneller"],
        ["по-евтин", "billiger"], ["най-хубав", "der schönste"], ["от", "als"], ["като", "wie"], ["различен", "verschieden"], ["повече", "mehr"],
        ["по-малко", "weniger"], ["връх", "Gipfel"], ["бавен", "langsam"]
      ],
      sentences: [
        ["Пловдив е по-малък от София.", "Plovdiv ist kleiner als Sofia."],
        ["Влакът е по-евтин от самолета.", "Der Zug ist billiger als das Flugzeug."],
        ["Това е най-добрата баница!", "Das ist die beste Baniza!"],
        ["Брат ми е по-висок от мен.", "Mein Bruder ist größer als ich."],
        ["Говориш все по-добре.", "Du sprichst immer besser."],
        ["Кой е най-високият връх в България?", "Welcher ist der höchste Gipfel Bulgariens?"],
        ["Мусала е най-високият връх.", "Musala ist der höchste Gipfel."]
      ],
      dialogs: [
        {
          title: "Sofia oder Plovdiv?",
          lines: [
            ["Тони", "Кой град е по-хубав – София или Пловдив?", "Welche Stadt ist schöner – Sofia oder Plovdiv?"],
            ["Ани", "Според мен Пловдив. По-стар е и по-уютен.", "Ich finde Plovdiv. Es ist älter und gemütlicher."],
            ["Тони", "Но София е по-голяма.", "Aber Sofia ist größer."],
            ["Ани", "Да, но е и по-шумна.", "Ja, aber auch lauter."],
            ["Тони", "Добре, следващия път отивам в Пловдив.", "Gut, nächstes Mal fahre ich nach Plovdiv."]
          ],
          questions: [
            { q: "Welche Stadt findet Ani schöner?", o: ["Sofia", "Plovdiv", "Varna"], a: 1 },
            { q: "Was sagt sie über Sofia?", o: ["Größer und lauter", "Älter und gemütlicher", "Kleiner und ruhiger"], a: 0 }
          ]
        },
        {
          title: "Zug oder Bus?",
          lines: [
            ["Тони", "Кое е по-бързо до Варна – влакът или автобусът?", "Was ist schneller nach Varna – der Zug oder der Bus?"],
            ["Георги", "Автобусът е по-бърз.", "Der Bus ist schneller."],
            ["Тони", "А кое е по-евтино?", "Und was ist billiger?"],
            ["Георги", "Влакът. Но е много бавен.", "Der Zug. Aber er ist sehr langsam."],
            ["Тони", "Тогава ще взема автобуса.", "Dann nehme ich den Bus."]
          ],
          questions: [
            { q: "Was ist schneller?", o: ["Der Zug", "Der Bus", "Beide gleich"], a: 1 },
            { q: "Was nimmt Toni?", o: ["Den Zug", "Den Bus", "Das Flugzeug"], a: 1 }
          ]
        }
      ]
    },
    {
      id: "hilfe", title: "Hilfe und Probleme", sub: "Notfälle, verloren, verlaufen",
      tips: [
        ["Notruf", "In Bulgarien wie in ganz Europa: 112. Помощ! = Hilfe!"],
        ["Ich habe mich verlaufen", "Изгубих се. (wörtlich: Ich habe mich verloren.)"]
      ],
      words: [
        ["помощ", "Hilfe"], ["помогнете", "helfen Sie"], ["полиция", "Polizei"], ["линейка", "Krankenwagen"], ["пожар", "Feuer, Brand"],
        ["изгубих", "ich habe verloren"], ["портфейл", "Geldbörse"], ["лична карта", "Personalausweis"], ["спешно", "dringend"], ["опасно", "gefährlich"],
        ["проблем", "Problem"], ["внимавай", "pass auf"], ["повикайте", "rufen Sie"], ["изгубих се", "ich habe mich verlaufen"]
      ],
      sentences: [
        ["Помощ!", "Hilfe!"],
        ["Моля, помогнете ми!", "Bitte helfen Sie mir!"],
        ["Повикайте линейка!", "Rufen Sie einen Krankenwagen!"],
        ["Изгубих портфейла си.", "Ich habe meine Geldbörse verloren."],
        ["Откраднаха ми телефона.", "Man hat mir das Handy gestohlen."],
        ["Изгубих се. Къде съм?", "Ich habe mich verlaufen. Wo bin ich?"],
        ["Внимавай, опасно е!", "Pass auf, das ist gefährlich!"]
      ],
      dialogs: [
        {
          title: "Die Geldbörse",
          lines: [
            ["Ани", "Извинете, изгубих портфейла си.", "Entschuldigung, ich habe meine Geldbörse verloren."],
            ["Полицай", "Къде го изгубихте?", "Wo haben Sie sie verloren?"],
            ["Ани", "Мисля, че в автобуса.", "Ich glaube, im Bus."],
            ["Полицай", "Какво имаше в него?", "Was war darin?"],
            ["Ани", "Пари, лична карта и банкова карта.", "Geld, Personalausweis und Bankkarte."],
            ["Полицай", "Добре, ще направим протокол.", "Gut, wir nehmen das auf."]
          ],
          questions: [
            { q: "Wo hat Ani die Geldbörse verloren?", o: ["Im Café", "Im Bus", "Im Park"], a: 1 },
            { q: "Was war nicht darin?", o: ["Geld", "Ein Handy", "Ein Ausweis"], a: 1 }
          ]
        },
        {
          title: "Verlaufen",
          lines: [
            ["Тони", "Извинете, изгубих се. Търся хотел „Роза“.", "Entschuldigung, ich habe mich verlaufen. Ich suche das Hotel „Rosa“."],
            ["Жена", "Не е далеч. Вървете направо до църквата.", "Es ist nicht weit. Gehen Sie geradeaus bis zur Kirche."],
            ["Тони", "И после?", "Und dann?"],
            ["Жена", "После наляво. Хотелът е до аптеката.", "Dann links. Das Hotel ist neben der Apotheke."],
            ["Тони", "Много ви благодаря!", "Vielen Dank!"]
          ],
          questions: [
            { q: "Was sucht Toni?", o: ["Den Bahnhof", "Das Hotel „Rosa“", "Eine Apotheke"], a: 1 },
            { q: "Wo ist es?", o: ["Neben der Apotheke", "Hinter der Kirche", "Am Park"], a: 0 }
          ]
        }
      ]
    },
    {
      id: "smalltalk", title: "Small Talk", sub: "Nachbarn, Freunde, Neuigkeiten",
      tips: [
        ["Was gibt’s Neues?", "Какво ново? – Нищо особено. (Nichts Besonderes.) Die Standardfrage unter Bekannten."],
        ["Grüße ausrichten", "Предай поздрави на … (Grüß …): Предай поздрави на майка си!"]
      ],
      words: [
        ["съсед", "Nachbar"], ["съседка", "Nachbarin"], ["какво ново", "was gibt’s Neues"], ["нищо особено", "nichts Besonderes"],
        ["отдавна", "seit langem"], ["радвам се", "ich freue mich"], ["поздрави", "Grüße"], ["всичко наред", "alles in Ordnung"],
        ["слава богу", "Gott sei Dank"], ["между другото", "übrigens"], ["жалко", "schade"], ["успех", "viel Erfolg"], ["хайде", "komm, los"],
        ["купон", "Party"]
      ],
      sentences: [
        ["Какво ново?", "Was gibt’s Neues?"],
        ["Нищо особено.", "Nichts Besonderes."],
        ["Отдавна не сме се виждали!", "Wir haben uns lange nicht gesehen!"],
        ["Радвам се да те видя.", "Schön, dich zu sehen."],
        ["Предай поздрави на майка си.", "Grüß deine Mutter."],
        ["Всичко наред ли е?", "Ist alles in Ordnung?"],
        ["Хайде, успех!", "Na dann, viel Erfolg!"]
      ],
      dialogs: [
        {
          title: "Die Nachbarin",
          lines: [
            ["Съседка", "О, Тони! Отдавна не сме се виждали!", "Oh, Toni! Wir haben uns lange nicht gesehen!"],
            ["Тони", "Здравейте, госпожо Иванова! Как сте?", "Guten Tag, Frau Ivanova! Wie geht es Ihnen?"],
            ["Съседка", "Добре, слава богу. А ти? Какво ново?", "Gut, Gott sei Dank. Und dir? Was gibt’s Neues?"],
            ["Тони", "Уча в университета и работя.", "Ich studiere und arbeite."],
            ["Съседка", "Браво! Предай поздрави на майка си.", "Bravo! Grüß deine Mutter."],
            ["Тони", "Непременно. Довиждане!", "Mach ich. Auf Wiedersehen!"]
          ],
          questions: [
            { q: "Was macht Toni gerade?", o: ["Er studiert und arbeitet", "Er ist im Urlaub", "Er sucht Arbeit"], a: 0 },
            { q: "Wen soll er grüßen?", o: ["Seinen Vater", "Seine Mutter", "Seine Oma"], a: 1 }
          ]
        },
        {
          title: "Zufällig getroffen",
          lines: [
            ["Георги", "Тони! Какво правиш тук?", "Toni! Was machst du denn hier?"],
            ["Тони", "Пазарувам. А ти?", "Ich kaufe ein. Und du?"],
            ["Георги", "И аз. Между другото, в петък има купон у нас.", "Ich auch. Übrigens, am Freitag ist Party bei uns."],
            ["Тони", "Наистина ли? Ще дойда!", "Wirklich? Ich komme!"],
            ["Георги", "Супер! Доведи и Ани.", "Super! Bring Ani mit."]
          ],
          questions: [
            { q: "Was macht Toni gerade?", o: ["Er kauft ein", "Er joggt", "Er wartet auf den Bus"], a: 0 },
            { q: "Wann ist die Party?", o: ["Am Freitag", "Am Samstag", "Heute"], a: 0 }
          ]
        }
      ]
    }
  ]
};

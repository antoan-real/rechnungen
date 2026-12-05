// Listet die Sprachaufnahmen, die im Ordner (argv[2]) noch fehlen, als JSON. Erzeugt werden sie von sprachen-audio.py.
import { existsSync } from "node:fs";
import { join } from "node:path";
import { KURS_BG, SPEAKERS } from "../js/modules/sprachen/kurs-bg.js";
import { audioJobs, VOICES } from "../js/modules/sprachen/audio-keys.js";

const dir = process.argv[2] || "out/bg";
const all = audioJobs(KURS_BG, SPEAKERS);
const missing = all.filter(j => !existsSync(join(dir, j.file))).map(j => ({ ...j, voiceName: VOICES[j.voice] }));
console.error(`${all.length} Aufnahmen im Kurs, ${missing.length} fehlen`);
console.log(JSON.stringify(missing));

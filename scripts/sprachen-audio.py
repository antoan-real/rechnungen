# Erzeugt fehlende Sprachaufnahmen (jobs.json von sprachen-audio.mjs) mit neuronalen Stimmen (edge-tts).
# Fällt einzeln auf gTTS zurück, falls edge-tts für einen Text nicht klappt.
import asyncio, json, os, sys

import edge_tts

jobs = json.load(open(sys.argv[1]))
out = sys.argv[2]
os.makedirs(out, exist_ok=True)
sem = asyncio.Semaphore(6)
stats = {"edge": 0, "gtts": 0, "fail": 0}

def gtts_save(text, path):
    from gtts import gTTS
    gTTS(text, lang="bg").save(path)

async def one(job):
    path = os.path.join(out, job["file"])
    tmp = path + ".tmp"
    async with sem:
        for attempt in range(4):
            try:
                await edge_tts.Communicate(job["text"], job["voiceName"], rate="-8%").save(tmp)
                if os.path.getsize(tmp) > 500:
                    os.replace(tmp, path); stats["edge"] += 1; return
            except Exception as e:
                print(f"edge-tts Versuch {attempt + 1} fehlgeschlagen für {job['text']!r}: {e}", file=sys.stderr)
            await asyncio.sleep(1.5 * (attempt + 1))
        try:
            await asyncio.to_thread(gtts_save, job["text"], tmp)
            os.replace(tmp, path); stats["gtts"] += 1
        except Exception as e:
            stats["fail"] += 1
            print(f"Keine Aufnahme für {job['text']!r}: {e}", file=sys.stderr)

async def main():
    await asyncio.gather(*(one(j) for j in jobs))
    print(f"Fertig: {stats}")
    if jobs and stats["fail"] == len(jobs):
        sys.exit(1)

asyncio.run(main())

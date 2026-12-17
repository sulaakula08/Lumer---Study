"""Pre-records every narrated line with a neural voice (Microsoft Svetlana) into public/voice/.

Run after editing video scripts:
    node scripts/export-narration.mjs && python scripts/make-voice.py
Files are named by a hash of the text, so only new or changed lines are recorded.
"""
import asyncio, json, os, sys
import edge_tts

VOICE = os.environ.get('LUMEN_VOICE', 'ru-RU-SvetlanaNeural')
RATE, PITCH = '-4%', '+0Hz'
OUT = os.path.join('public', 'voice')


def fnv(text: str) -> str:
    h = 0x811C9DC5
    for b in text.encode('utf-8'):
        h ^= b
        h = (h * 0x01000193) & 0xFFFFFFFF
    return f'{h:08x}'


async def record(text: str, path: str, sem: asyncio.Semaphore):
    async with sem:
        for attempt in range(4):
            try:
                await edge_tts.Communicate(text, VOICE, rate=RATE, pitch=PITCH).save(path)
                return
            except Exception as e:  # network hiccup: retry
                if attempt == 3:
                    raise
                await asyncio.sleep(1.5 * (attempt + 1))


async def main():
    lines = json.load(open('scripts/narration.json', encoding='utf-8'))
    os.makedirs(OUT, exist_ok=True)
    sem = asyncio.Semaphore(4)
    jobs, manifest = [], {}
    for t in lines:
        k = fnv(VOICE + '|' + t)
        p = os.path.join(OUT, k + '.mp3')
        manifest[fnv(t)] = k
        if not os.path.exists(p):
            jobs.append(record(t, p, sem))
    print(f'{len(jobs)} new of {len(lines)}')
    await asyncio.gather(*jobs)
    # duration from the fixed 48 kbit/s mono stream edge-tts produces
    out = {h: {'f': k, 'ms': round(os.path.getsize(os.path.join(OUT, k + '.mp3')) * 8 / 48)} for h, k in manifest.items()}
    used = {k + '.mp3' for k in manifest.values()}
    for f in os.listdir(OUT):
        if f.endswith('.mp3') and f not in used:
            os.remove(os.path.join(OUT, f))
    json.dump({'voice': VOICE, 'lines': out}, open(os.path.join(OUT, 'manifest.json'), 'w', encoding='utf-8'), ensure_ascii=False)
    print('total', round(sum(v['ms'] for v in out.values()) / 1000), 's')


asyncio.run(main())

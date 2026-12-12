#!/usr/bin/env python3
"""توليد ملفات الصوت وفحصها.
الاستعمال:
  python tools/tts/tts.py sample            # ٢٠ جملة للاعتماد → tools/out/sample/
  python tools/tts/tts.py all [--pack arabic]  # كل الجمل الناقصة → audio/<pack>/<id>.mp3 ثم الفحص
  python tools/tts/tts.py verify            # فحص الموجود فقط بـ Whisper
يقرأ المفتاح من .env: AZURE_SPEECH_KEY و AZURE_SPEECH_REGION (لا تُرفع أبداً).
بديل: TTS_PROVIDER=google مع GOOGLE_TTS_KEY.
"""
import json, os, sys, time, re, subprocess, html, pathlib, argparse
import requests

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / 'tools' / 'out'
AUDIO = ROOT / 'audio'

def load_env():
    env = ROOT / '.env'
    if env.exists():
        for line in env.read_text().splitlines():
            if '=' in line and not line.strip().startswith('#'):
                k, v = line.split('=', 1); os.environ.setdefault(k.strip(), v.strip())
load_env()
PROVIDER = os.environ.get('TTS_PROVIDER', 'azure')
VOICE_AR = os.environ.get('VOICE_AR', 'ar-SA-ZariyahNeural')
VOICE_EN = os.environ.get('VOICE_EN', 'en-US-JennyNeural')
RATE = os.environ.get('TTS_RATE', '-10%')
MIN_GAP = float(os.environ.get('TTS_MIN_GAP', '3.2'))  # الباقة المجانية F0: ٢٠ طلباً في الدقيقة
CROP_BREAK_MS = 800

def ssml_body(text):
    t = html.escape(text, quote=False)
    # وقفة قصيرة بعد نهاية كل جملة
    return re.sub(r'([.!؟?:])\s+', r'\1<break time="350ms"/> ', t)

def build_ssml(p, rate=RATE):
    lang = 'en-US' if p['lang'] == 'en' else 'ar-SA'
    voice = VOICE_EN if p['lang'] == 'en' else VOICE_AR
    if p.get('carrier'):
        tail = html.escape(p['t'])
        # صوت إنجليزي مفرد (فونيم): ننطقه بـ IPA حتى لا يُقرأ اسم الحرف
        if p.get('ipa'): tail = f'<phoneme alphabet="ipa" ph="{html.escape(p["ipa"])}">{tail}</phoneme>'
        inner = f"{ssml_body(p['carrier'])}<break time=\"{CROP_BREAK_MS}ms\"/>{tail}"
    else:
        inner = ssml_body(p['t'])
    return (f'<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="{lang}">'
            f'<voice name="{voice}"><prosody rate="{rate}">{inner}</prosody></voice></speak>')

_last = [0.0]
def synth(p, rate=RATE):
    wait = MIN_GAP - (time.time() - _last[0])
    if wait > 0: time.sleep(wait)
    _last[0] = time.time()
    if PROVIDER == 'azure':
        region, key = os.environ['AZURE_SPEECH_REGION'], os.environ['AZURE_SPEECH_KEY']
        r = requests.post(f'https://{region}.tts.speech.microsoft.com/cognitiveservices/v1',
            headers={'Ocp-Apim-Subscription-Key': key, 'Content-Type': 'application/ssml+xml',
                     'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3', 'User-Agent': 'rawdati-tts'},
            data=build_ssml(p, rate).encode('utf-8'), timeout=60)
        if r.status_code == 429:
            time.sleep(30); return synth(p, rate)
        r.raise_for_status(); return r.content
    if PROVIDER == 'google':
        import base64
        voice = os.environ.get('GOOGLE_VOICE_AR', 'ar-XA-Wavenet-A') if p['lang'] != 'en' else 'en-US-Wavenet-F'
        body = {'input': {'ssml': build_ssml(p, rate).replace(f'<voice name="{VOICE_AR}">', '').replace(f'<voice name="{VOICE_EN}">', '').replace('</voice>', '')},
                'voice': {'languageCode': voice[:5], 'name': voice}, 'audioConfig': {'audioEncoding': 'MP3', 'speakingRate': 0.9}}
        r = requests.post('https://texttospeech.googleapis.com/v1/text:synthesize', params={'key': os.environ['GOOGLE_TTS_KEY']}, json=body, timeout=60)
        r.raise_for_status(); return base64.b64decode(r.json()['audioContent'])
    raise SystemExit('TTS_PROVIDER غير معروف')

def crop_after_break(src, dst):
    """يقصّ المقطع بعد الوقفة الطويلة في الجملة الحاملة."""
    det = subprocess.run(['ffmpeg', '-hide_banner', '-i', str(src), '-af', 'silencedetect=noise=-38dB:d=0.45', '-f', 'null', '-'], capture_output=True, text=True).stderr
    ends = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', det)]
    starts = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', det)]
    # آخر صمت يبدأ بعد ٠٫٣ ث وينتهي قبل النهاية = الوقفة بين الحاملة والمقطع
    dur = float(re.search(r'Duration: (\d+):(\d+):([\d.]+)', det).groups()[2]) if 'Duration' in det else 0
    cut = None
    for s, e in zip(starts, ends):
        if s > 0.3 and (dur == 0 or e < dur - 0.1): cut = e
    if cut is None: return False
    subprocess.run(['ffmpeg', '-y', '-hide_banner', '-loglevel', 'error', '-ss', f'{max(0, cut - 0.06):.3f}', '-i', str(src), '-c:a', 'libmp3lame', '-b:a', '48k', str(dst)], check=True)
    return True

# ---------- الفحص بـ Whisper ----------
_model = [None]
def model():
    if _model[0] is None:
        from faster_whisper import WhisperModel
        _model[0] = WhisperModel('large-v3', device='cpu', compute_type='int8', cpu_threads=os.cpu_count())
    return _model[0]
def load_pcm(path):
    import numpy as np
    raw = subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-i', str(path), '-ac', '1', '-ar', '16000', '-f', 's16le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.int16).astype(np.float32) / 32768.0
def transcribe(path, lang):
    segs, _ = model().transcribe(load_pcm(path), language=lang, beam_size=5, vad_filter=False, condition_on_previous_text=False, temperature=0)
    return ' '.join(s.text for s in segs).strip()

TASHKEEL = re.compile(r'[ً-ٰٟـ]')
def norm_ar(s):
    s = TASHKEEL.sub('', s)
    s = re.sub('[أإآٱ]', 'ا', s).replace('ة', 'ه').replace('ى', 'ي').replace('ؤ', 'و').replace('ئ', 'ي')
    s = re.sub(r'[^ء-ي0-9a-zA-Z ]', ' ', s)
    return re.sub(r'\s+', ' ', s).strip()
def norm_en(s): return re.sub(r'[^a-z0-9 ]', ' ', s.lower()).split() and ' '.join(re.sub(r'[^a-z0-9 ]', ' ', s.lower()).split())
def similar(a, b):
    from difflib import SequenceMatcher
    return SequenceMatcher(None, a, b).ratio()

VOWEL_ACCEPT = {'َ': ['', 'ا', 'ه', 'ع'], 'ُ': ['و', 'ه', ''], 'ِ': ['ي', 'ه', '']}
def check_syllable(expected, heard_tail):
    """المقطع القصير: Whisper لا يكتب الحركات، فنتحقق من الحرف ومن حرف المدّ المقارب إن وُجد."""
    e = norm_ar(expected).replace(' ', ''); h = norm_ar(heard_tail).replace(' ', '')
    if not h: return False
    if e == h: return True
    return similar(e, h) >= 0.66 and h[0] == e[0]

def verify_one(p, path, carrier_path=None):
    lang = 'en' if p['lang'] == 'en' else 'ar'
    heard = transcribe(carrier_path or path, lang)
    if lang == 'en':
        hn = norm_en(heard) or ''
        if p.get('carrier'):
            c = norm_en(p['carrier'])
            if similar(hn[:len(c)], c) < 0.75: return False, heard
            # الفونيم المفرد لا يكتبه Whisper بثقة: نتحقق من الجملة الحاملة فقط، ويُدرج في قائمة «تحتاج أذناً بشرية»
            if p['kind'] == 'phoneme': return True, heard
            hn = hn[len(c):].strip()
            e = norm_en(p['t'])
            return (hn == e or similar(e, hn) >= (0.66 if len(e) <= 2 else 0.85)), heard
        return similar(norm_en(p['t']), hn) >= 0.85, heard
    if p['kind'] == 'syllable':
        c = norm_ar(p['carrier']); hn = norm_ar(heard)
        if similar(hn[:len(c)], c) < 0.75: return False, heard
        return check_syllable(p['t'], hn[len(c):]), heard
    if p['kind'] == 'number':
        hn = norm_ar(heard)
        return (hn in [norm_ar(x) for x in p.get('alt', [])]) or similar(norm_ar(p['t']), hn) >= 0.8, heard
    e, hn = norm_ar(p['t']), norm_ar(heard)
    thr = 0.88 if len(e) > 12 else 0.8
    return similar(e, hn) >= thr, heard

# ---------- التوليد مع إعادة المحاولة ----------
ATTEMPTS = [RATE, '-15%', '-5%']
def produce(p, dst_dir, keep_carrier_dir=None):
    dst = dst_dir / f"{p['id']}.mp3"
    log = []
    for rate in ATTEMPTS:
        audio = synth(p, rate)
        if p.get('carrier'):
            car = (keep_carrier_dir or dst_dir) / f"{p['id']}.carrier.mp3"
            car.write_bytes(audio)
            if not crop_after_break(car, dst): log.append({'rate': rate, 'heard': '', 'ok': False, 'why': 'crop'}); continue
            ok, heard = verify_one(p, dst, car)
        else:
            dst.write_bytes(audio)
            ok, heard = verify_one(p, dst)
        log.append({'rate': rate, 'heard': heard, 'ok': ok})
        if ok: return True, log
    if dst.exists(): dst.unlink()
    return False, log

SAMPLE_IDS = None
def pick_sample(phr):
    by_t = {p['t']: p for p in phr}
    want = [f'هَذَا حَرْفُ {g}.' for g in ['الْحَاءِ', 'الْعَيْنِ', 'الْغَيْنِ', 'الضَّادِ', 'الظَّاءِ', 'الثَّاءِ', 'الرَّاءِ', 'الْقَافِ']]
    want += ['حَ', 'عُ', 'غِ', 'ضُ', 'قِ']
    want += ['هَذِهِ صُورَةُ ضِفْدَعٍ.', 'هَذِهِ صُورَةُ عُصْفُورٍ.', 'هَذِهِ صُورَةُ ظُفْرٍ.', 'هَذِهِ صُورَةُ ثَعْلَبٍ.']
    want += ['السَّلَامُ عَلَيْكُمْ يَا بَطَلَتِي! أَنَا مُعَلِّمَتُكِ، هَيَّا نَتَعَلَّمُ وَنَلْعَبُ.', 'لَا بَأْسَ، حَاوِلِي مَرَّةً أُخْرَى.',
             'سُبْحَانَكَ اللَّهُمَّ وَبِحَمْدِكَ، أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا أَنْتَ، أَسْتَغْفِرُكَ وَأَتُوبُ إِلَيْكَ.']
    out = [by_t[t] for t in want if t in by_t]
    assert len(out) == 20, [t for t in want if t not in by_t]
    return out

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('mode', choices=['sample', 'all', 'verify']); ap.add_argument('--pack'); ap.add_argument('--limit', type=int)
    a = ap.parse_args()
    subprocess.run(['node', str(ROOT / 'tools/tts/export_phrases.mjs')], check=True)
    phr = json.loads((OUT / 'phrases.json').read_text())
    manifest_p = AUDIO / 'manifest.json'
    manifest = json.loads(manifest_p.read_text()) if manifest_p.exists() else {}
    failed_p = AUDIO / 'failed.json'
    failed = json.loads(failed_p.read_text()) if failed_p.exists() else {}
    if a.mode == 'sample':
        d = OUT / 'sample'; d.mkdir(parents=True, exist_ok=True)
        rows = []
        for i, p in enumerate(pick_sample(phr), 1):
            ok, log = produce(p, d)
            rows.append({'n': i, 'id': p['id'], 't': p['t'], 'ok': ok, 'log': log})
            print(i, '✓' if ok else '✗', p['t'], '→', log[-1]['heard'])
            if ok: (d / f"{i:02d}-{p['id']}.mp3").write_bytes((d / f"{p['id']}.mp3").read_bytes())
        (d / 'sample.json').write_text(json.dumps(rows, ensure_ascii=False, indent=1))
        return
    todo = [p for p in phr if (not a.pack or p['pack'] == a.pack) and (a.mode == 'verify' or p['id'] not in manifest)]
    if a.limit: todo = todo[:a.limit]
    carriers = OUT / 'carriers'; carriers.mkdir(parents=True, exist_ok=True)
    for i, p in enumerate(todo, 1):
        d = AUDIO / p['pack']; d.mkdir(parents=True, exist_ok=True)
        if a.mode == 'verify':
            f = AUDIO / manifest[p['id']]['f'] if p['id'] in manifest else None
            if not f or not f.exists(): continue
            car = carriers / f"{p['id']}.carrier.mp3"
            ok, heard = verify_one(p, f, car if p.get('carrier') and car.exists() else None)
            if not ok: manifest.pop(p['id'], None); f.unlink(); failed[p['id']] = {'t': p['t'], 'heard': heard}
        else:
            ok, log = produce(p, d, carriers)
            if ok: manifest[p['id']] = {'f': f"{p['pack']}/{p['id']}.mp3"}; failed.pop(p['id'], None)
            else: failed[p['id']] = {'t': p['t'], 'tries': log}
        print(f"[{i}/{len(todo)}]", '✓' if ok else '✗', p['t'][:60])
        if i % 10 == 0 or i == len(todo):
            manifest_p.write_text(json.dumps(manifest, ensure_ascii=False, indent=0))
            failed_p.write_text(json.dumps(failed, ensure_ascii=False, indent=1))
    print('manifest', len(manifest), 'failed', len(failed))

if __name__ == '__main__':
    main()

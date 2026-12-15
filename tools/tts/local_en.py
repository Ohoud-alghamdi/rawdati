#!/usr/bin/env python3
"""توليد الصوت الإنجليزي محلياً ومجاناً بـ Piper (صوت نسائي en_US-amy، رخصة MIT/المجال المفتوح حسب بطاقة الصوت).
الاستعمال: PIPER_VOICE=path/en_US-amy-medium.onnx python tools/tts/local_en.py
الحروف والكلمات تُنطق وحدها (بلا الجملة الحاملة)، والأصوات المفردة (phonics) تُعطى للمحرك بالـ IPA مباشرة.
"""
import os, json, wave, subprocess, tempfile, pathlib, argparse
from piper import PiperVoice, SynthesisConfig

ROOT = pathlib.Path(__file__).resolve().parents[2]
AUDIO = ROOT / 'audio'
# الصوت المفرد: الأصوات المستمرة تُمدّ، والانفجارية يتبعها شوا خفيفة كما يعلّمها معلمو phonics
IPA = {'s': 'sːːː', 'a': 'æː', 't': 'tə', 'p': 'pə', 'i': 'ɪː', 'n': 'nːːː', 'm': 'mːːː', 'd': 'də', 'g': 'ɡə',
       'o': 'ɒː', 'c': 'kə', 'k': 'kə', 'e': 'ɛː', 'u': 'ʌː', 'r': 'ɹːːː', 'h': 'hə', 'b': 'bə', 'f': 'fːːː',
       'l': 'lːːː', 'j': 'dʒə', 'v': 'vːːː', 'w': 'wə', 'x': 'ks', 'y': 'jə', 'z': 'zːːː', 'q': 'kwə'}

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--redo', action='store_true'); a = ap.parse_args()
    phr = json.loads((ROOT / 'tools/out/phrases.json').read_text())
    mp = AUDIO / os.environ.get('MANIFEST', 'manifest.json')
    manifest = json.loads(mp.read_text()) if mp.exists() else {}
    voice = PiperVoice.load(os.environ['PIPER_VOICE'])
    todo = [p for p in phr if p['lang'] == 'en' and (a.redo or p['id'] not in manifest)]
    for i, p in enumerate(todo, 1):
        if p['kind'] == 'phoneme':
            text = f"[[ {IPA.get(p['t'].lower(), p['t'])} ]]"
            cfg = SynthesisConfig(length_scale=1.15)
        else:
            text = p['t']
            if p.get('carrier') == 'The letter': text = text.rstrip('.') + '.'
            cfg = SynthesisConfig(length_scale=1.15)
        d = AUDIO / p['pack']; d.mkdir(parents=True, exist_ok=True)
        with tempfile.NamedTemporaryFile(suffix='.wav') as tf:
            with wave.open(tf.name, 'wb') as w: voice.synthesize_wav(text, w, syn_config=cfg)
            subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', tf.name, '-af',
                            'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,adelay=80,apad=pad_dur=0.08,loudnorm=I=-18:TP=-1.5:LRA=11',
                            '-ar', '22050', '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '48k', str(d / f"{p['id']}.mp3")], check=True)
        manifest[p['id']] = {'f': f"{p['pack']}/{p['id']}.mp3", 'v': 'piper-amy'}
        mp.write_text(json.dumps(manifest, ensure_ascii=False, indent=0))
        print(f'[{i}/{len(todo)}]', text)

if __name__ == '__main__':
    main()

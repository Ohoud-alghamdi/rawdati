#!/usr/bin/env python3
"""توليد الصوت العربي محلياً ومجاناً بنموذج مفتوح المصدر (صوت نسائي سعودي)، ثم فحص كل ملف بـ Whisper.
النموذج: AhmedEladl/Magpie-TTS-Saudi-Arabic (CC BY-NC 4.0 — للاستعمال المنزلي غير التجاري)
مبني على nvidia/magpie_tts_multilingual_357m، مع nvidia/nemo-nano-codec-22khz-1.89kbps-21.5fps.

الاستعمال (داخل بيئة فيها nemo_toolkit[tts]==3.0.0 و faster-whisper):
  MAGPIE=path/saudi.nemo CODEC=path/codec.nemo python tools/tts/local_ar.py [--pack arabic] [--kind syllable] [--limit N]
يكتب audio/<pack>/<id>.mp3 ويحدّث audio/manifest.json، والفاشل في audio/failed.json.
"""
import os, sys, json, re, time, argparse, subprocess, pathlib, tempfile
from difflib import SequenceMatcher
import numpy as np, soundfile as sf, torch

ROOT = pathlib.Path(__file__).resolve().parents[2]
AUDIO = ROOT / 'audio'
# ENGINE=f5 (الافتراضي): IbrahimSalah/Arabic-F5-TTS-v2 — نطق فصيح صحيح، يستنسخ نبرة المعلّمة من مقطع مرجعي.
# ENGINE=magpie: AhmedEladl/Magpie-TTS-Saudi-Arabic — أكثر بشرية لكن نطقه للفصحى أضعف.
ENGINE = os.environ.get('ENGINE', 'f5')
SR = 24000 if ENGINE == 'f5' else 22050
torch.set_num_threads(int(os.environ.get('THREADS', os.cpu_count())))
if ENGINE == 'magpie':
    import nemo.collections.tts.parts.utils.tts_dataset_utils as U
    U.LANGUAGE_TOKENIZER_MAP.update({'ar-SA': ['arabic_SA_chartokenizer'], 'ar-MSA': ['arabic_MSA_chartokenizer']})
    from nemo.collections.tts.modules.magpietts_inference.utils import ModelLoadConfig, load_magpie_model
from faster_whisper import WhisperModel

TASHKEEL = re.compile(r'[ً-ْٰـ]')
def norm(s):
    s = TASHKEEL.sub('', s)
    s = re.sub('[أإآٱ]', 'ا', s).replace('ة', 'ه').replace('ى', 'ي').replace('ؤ', 'و').replace('ئ', 'ي')
    s = re.sub(r'[^ء-ي0-9 ]', ' ', s)
    return re.sub(r'\s+', ' ', s).strip()
def sim(a, b): return SequenceMatcher(None, a, b).ratio()

# المقطع: التنوين يُكتب نوناً ساكنة حتى ينطقه النموذج كما تنطقه المعلمة
def syl_text(t):
    return (t.replace('ًا', 'َنْ').replace('ً', 'َنْ')
             .replace('ٌ', 'ُنْ').replace('ٍ', 'ِنْ'))
VOWEL = {'\u064E': 'a', '\u064B': 'a', '\u064F': 'u', '\u064C': 'u', '\u0650': 'i', '\u064D': 'i'}
MADD = {'a': 'ا', 'u': 'و', 'i': 'ي'}
def syl_vowel(t):
    for ch in t:
        if ch in VOWEL: return VOWEL[ch]
    return 'a'
def heard_vowel(cons, rest):
    rest = rest.replace('ن', '') if rest.endswith('ن') else rest
    if 'و' in rest: return 'u'
    if 'ي' in rest: return 'i'
    if rest in ('', 'ا', 'ه', 'اه', 'ع'): return 'a' if (rest or cons not in 'وي') else None
    return None
def long_of(t):
    """المقطع القصير يُولَّد ممدوداً (أوضح للنموذج) ثم يُقصّ حتى يصير قصيراً."""
    return t + MADD[syl_vowel(t)]
def syl_shape(t):
    if re.search('[ً-ٍ]', t): return 'tanween'
    if len(TASHKEEL.sub('', t)) >= 2: return 'long'
    return 'short'
DUR = {'short': (0.22, 0.70), 'long': (0.45, 1.15), 'tanween': (0.40, 1.05)}

def trim(a):
    import librosa
    a, _ = librosa.effects.trim(a, top_db=38, frame_length=512, hop_length=128)
    return a

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--pack'); ap.add_argument('--kind'); ap.add_argument('--limit', type=int, default=0)
    ap.add_argument('--redo', action='store_true'); ap.add_argument('--only-failed', action='store_true'); ap.add_argument('--redo-engine', action='store_true', help='أعيدي توليد ما صُنع بمحرك آخر فقط'); ap.add_argument('--shard', default='0/1')
    a = ap.parse_args()
    subprocess.run(['node', str(ROOT / 'tools/tts/export_phrases.mjs')], check=True)
    phr = json.loads((ROOT / 'tools/out/phrases.json').read_text())
    k, n = map(int, a.shard.split('/'))
    mp = AUDIO / ('manifest.json' if n == 1 else f'manifest.part{k}.json'); fp = AUDIO / ('failed.json' if n == 1 else f'failed.part{k}.json')
    base = json.loads((AUDIO / 'manifest.json').read_text()) if (AUDIO / 'manifest.json').exists() else {}
    manifest = json.loads(mp.read_text()) if mp.exists() else {}
    failed = json.loads(fp.read_text()) if fp.exists() else {}
    todo = [p for p in phr if p['lang'] == 'ar' and (not a.pack or p['pack'] == a.pack)
            and (not a.kind or p['kind'] == a.kind) and (a.redo or (p['id'] not in manifest and p['id'] not in base)
                 or (a.redo_engine and {**base, **manifest}.get(p['id'], {}).get('v') != ENGINE))]
    if a.only_failed:
        bad = set(failed) | set(json.loads((AUDIO / 'failed.json').read_text()) if (AUDIO / 'failed.json').exists() else {})
        todo = [p for p in phr if p['lang'] == 'ar' and p['id'] in bad and (not a.kind or p['kind'] == a.kind)]
    todo = todo[k::n]
    if a.limit: todo = todo[:a.limit]
    print(len(todo), 'to generate', flush=True)
    if ENGINE == 'magpie':
        model, _ = load_magpie_model(ModelLoadConfig(nemo_file=os.environ['MAGPIE'], codecmodel_path=os.environ['CODEC']), device='cpu')
        model.eval()
    else:
        from omegaconf import OmegaConf
        from hydra.utils import get_class
        from f5_tts.infer.utils_infer import load_model, load_vocoder, infer_process, preprocess_ref_audio_text
        d5 = pathlib.Path(os.environ['F5_DIR'])
        cfg = OmegaConf.load(d5 / 'F5TTS_Base_8_18.yaml')
        vocoder = load_vocoder(vocoder_name='vocos', is_local=False, device='cpu')
        f5 = load_model(get_class(f"f5_tts.model.{cfg.model.backbone}"), cfg.model.arch, str(d5 / os.environ.get('F5_CKPT', 'model_547500_8_18.pt')),
                        mel_spec_type='vocos', vocab_file=str(d5 / 'vocab.txt'), device='cpu')
        ref_audio, ref_text = preprocess_ref_audio_text(os.environ['F5_REF'], os.environ['F5_REF_TEXT'], show_info=lambda *a: None)
    asr = WhisperModel('large-v3-turbo', device='cpu', compute_type='int8', cpu_threads=int(os.environ.get('THREADS', 4)))

    def tts(text, lang):
        if ENGINE == 'f5':
            # المحاولات المتتالية تختلف قليلاً في السرعة حتى لا تتكرر نفس النتيجة
            sp = 0.9 if lang == 'ar-MSA' else 0.85
            wav, sr, _ = infer_process(ref_audio, ref_text, text, f5, vocoder, mel_spec_type='vocos', nfe_step=int(os.environ.get('NFE', 32)),
                                       cfg_strength=1.8, speed=sp, device='cpu', show_info=lambda *a: None, progress=None)
            return np.asarray(wav, dtype=np.float32)
        with torch.no_grad():
            r = model.do_tts(transcript=text, language=lang, apply_TN=False)
        x = r[0].cpu().numpy()
        return (x[0] if x.ndim == 2 else x).astype(np.float32)
    def hear(x):
        import librosa
        y = librosa.resample(x, orig_sr=SR, target_sr=16000)
        segs, _ = asr.transcribe(y, language='ar', beam_size=5, temperature=0, condition_on_previous_text=False, vad_filter=False)
        return ' '.join(s.text for s in segs).strip()

    def score(p, x, heard):
        d = len(x) / SR
        if p['kind'] == 'syllable':
            lo, hi = DUR[syl_shape(p['t'])]
            e = norm(p['t']).replace(' ', ''); h = re.sub(r'(.)\1+', r'\1', norm(heard).replace(' ', ''))
            shape = syl_shape(p['t'])
            if shape == 'short': lo, hi = DUR['long']  # نفحص النسخة الممدودة قبل القصّ
            ok_c = bool(h) and h[0] == e[0] and len(h) <= 3
            hv = heard_vowel(h[0], h[1:]) if h else None
            raw = [VOWEL[c] for c in heard if c in VOWEL]
            if raw: hv = raw[0]
            elif shape == 'tanween' and h[1:] == 'ن': hv = syl_vowel(p['t'])  # Whisper لا يميّز حركة التنوين بلا تشكيل
            ok_v = hv == syl_vowel(p['t']) or (hv is None and h[1:] == '' and h[:1] in 'وي')
            ok_n = shape != 'tanween' or h.endswith('ن')
            in_d = lo <= d <= hi
            s = (0.35 if ok_c else 0) + (0.25 if ok_v and ok_n else 0) + (0.4 if in_d else 0.4 * max(0, 1 - min(abs(d - lo), abs(d - hi)) / max(hi, 0.5)))
            return s, ok_c and ok_v and ok_n and in_d
        e = norm(p['t']); h = norm(heard)
        s = sim(e, h)
        if p['kind'] == 'number' and h in [norm(x) for x in p.get('alt', [])]: s = 1.0
        # الحدّ الأعلى المعقول لطول الجملة
        if d > 0.11 * len(e) + 2.0: s -= 0.3
        return s, s >= (0.8 if p['kind'] == 'number' else float(os.environ.get('MIN_OK', 0.86)))

    t0 = time.time()
    for i, p in enumerate(todo, 1):
        short = p['kind'] == 'syllable' and syl_shape(p['t']) == 'short'
        text = syl_text(long_of(p['t']) if short else p['t']) if p['kind'] == 'syllable' else p['t']
        tries = int(os.environ.get('TRIES_SYL', 6)) if p['kind'] == 'syllable' else int(os.environ.get('TRIES', 4))
        best = None; log = []
        for k in range(tries):
            lang = 'ar-SA' if k % 3 == 2 else 'ar-MSA'  # الفصحى أولاً لأنها أدق نطقاً
            try:
                x = trim(tts(text, lang))
            except Exception as ex:
                log.append(f'err {ex}'); continue
            if len(x) < SR * 0.12: log.append('empty'); continue
            heard = hear(x)
            s, ok = score(p, x, heard)
            log.append(f'{lang} {len(x)/SR:.2f}s {s:.2f} {heard}')
            if not best or s > best[0]: best = (s, x, heard)
            if ok: break
        ok = best is not None and (best[0] >= (0.95 if p['kind'] == 'syllable' else float(os.environ.get('MIN_OK', 0.8))))
        prev = {**base, **manifest}.get(p['id'], {})
        # إن لم يصل الصوت المطلوب للدقة، نُبقي ملفاً سابقاً صحيح النطق من محرك آخر بدل استبداله بنطق خاطئ
        keep_prev = not ok and prev and prev.get('v') not in (None, ENGINE) and os.environ.get('KEEP_PREV') == '1'
        if keep_prev:
            failed[p['id']] = {'t': p['t'], 'kept': prev.get('v'), 'tries': log}
        elif best is not None and (ok or best[0] >= 0.6):
            d = AUDIO / p['pack']; d.mkdir(parents=True, exist_ok=True)
            x = best[1]
            if short:
                # نُبقي الحرف وبداية الحركة فقط، مع تلاشٍ ناعم
                keep = int(SR * max(0.26, min(0.34, 0.5 * len(x) / SR)))
                x = x[:keep].copy(); f = int(SR * 0.07); x[-f:] *= np.linspace(1, 0, f) ** 2
            pad = np.zeros(int(SR * 0.08), np.float32)
            with tempfile.NamedTemporaryFile(suffix='.wav') as tf:
                sf.write(tf.name, np.concatenate([pad, x, pad]), SR)
                subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', tf.name, '-af', 'loudnorm=I=-18:TP=-1.5:LRA=11',
                                '-ar', str(SR), '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '48k', str(d / f"{p['id']}.mp3")], check=True)
            manifest[p['id']] = {'f': f"{p['pack']}/{p['id']}.mp3", 'v': ENGINE}
            if ok: failed.pop(p['id'], None)
            else: failed[p['id']] = {'t': p['t'], 'kept': 'best-effort', 'tries': log}
        else:
            failed[p['id']] = {'t': p['t'], 'tries': log}
        el = time.time() - t0
        print(f"[{i}/{len(todo)}] {'✓' if ok else ('~' if p['id'] in manifest else '✗')} {p['t'][:50]} | {log[-1] if log else ''} | eta {el/i*(len(todo)-i)/60:.0f}m", flush=True)
        if i % 5 == 0 or i == len(todo):
            mp.write_text(json.dumps(manifest, ensure_ascii=False, indent=0))
            fp.write_text(json.dumps(failed, ensure_ascii=False, indent=1))
    print('manifest', len(manifest), 'failed', len(failed))

if __name__ == '__main__':
    main()

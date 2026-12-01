"""Live Photo の動画を Web 用に軽量化して site/video/ に書き出す。

対象: build/live_ids.txt に並んだ ID（重複除去後に残った live 写真）
出力: video/IMG_xxxx.mp4（H.264, 長辺720px, 音声なし, faststart）
既にある出力はスキップ。live_ids.txt に無い mp4 は削除する。
"""
import os, shutil, subprocess, sys
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.dirname(HERE)
SRC = os.path.join(os.path.dirname(SITE), 'photos')
OUT = os.path.join(SITE, 'video')


def find_ffmpeg():
    p = shutil.which('ffmpeg')
    if p:
        return p
    base = os.path.expandvars(r'%LOCALAPPDATA%\Microsoft\WinGet\Packages')
    for root, _, files in os.walk(base):
        if 'ffmpeg.exe' in files:
            return os.path.join(root, 'ffmpeg.exe')
    sys.exit('ffmpeg が見つかりません（winget install Gyan.FFmpeg）')


def main():
    ff = find_ffmpeg()
    ids = [l.strip() for l in open(os.path.join(HERE, 'live_ids.txt'), encoding='utf-8') if l.strip()]
    os.makedirs(OUT, exist_ok=True)
    keep = {i + '.mp4' for i in ids}
    for f in os.listdir(OUT):
        if f not in keep:
            os.remove(os.path.join(OUT, f))

    def conv(i):
        dst = os.path.join(OUT, i + '.mp4')
        src = os.path.join(SRC, i + '.MP4')
        if os.path.exists(dst) or not os.path.exists(src):
            return i, 'skip'
        r = subprocess.run([ff, '-v', 'error', '-y', '-i', src, '-an',
                            '-vf', "scale='if(gt(iw,ih),720,-2)':'if(gt(iw,ih),-2,720)'",
                            '-c:v', 'libx264', '-preset', 'slow', '-crf', '28', '-pix_fmt', 'yuv420p',
                            '-movflags', '+faststart', dst], capture_output=True, text=True)
        return i, 'ok' if r.returncode == 0 else 'ERR ' + r.stderr[-200:]

    with ThreadPoolExecutor(max_workers=max(2, (os.cpu_count() or 4) // 2)) as ex:
        for n, (i, st) in enumerate(ex.map(conv, ids), 1):
            if st != 'skip':
                print(f'[{n}/{len(ids)}] {i} {st}', flush=True)
    total = sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT))
    print(f'done: {len(os.listdir(OUT))} files, {total/1e6:.1f} MB')


if __name__ == '__main__':
    main()

"""
Generates sentence-aligned neural voiceover.wav and subtitles.srt from script.md
using edge-tts (zero-key local CLI) + ffmpeg concatenation with natural pauses.
"""
import os
import re
import subprocess
import tempfile

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DEMO_DIR = os.path.join(BASE_DIR, "examples", "the-server-that-shouldnt-exist")
SCRIPT_PATH = os.path.join(DEMO_DIR, "script.md")
OUT_WAV = os.path.join(DEMO_DIR, "voiceover.wav")
OUT_SRT = os.path.join(DEMO_DIR, "subtitles.srt")
VOICE = "en-US-AndrewNeural"
RATE = "-5%"


def parse_sentences(path):
    items = []
    with open(path, "r", encoding="utf-8") as f:
        for raw in f:
            line = raw.strip()
            if not line or line.startswith("#"):
                continue
            clean = re.sub(r"\[[^\]]+\]", "", line).strip()
            if clean:
                items.append(clean)
    return items


def probe_dur(wav):
    out = subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", wav],
        text=True,
    )
    return float(out.strip())


def fmt_srt(sec):
    ms = int(round(sec * 1000))
    h = ms // 3600000
    m = (ms % 3600000) // 60000
    s = (ms % 60000) // 1000
    r = ms % 1000
    return f"{h:02d}:{m:02d}:{s:02d},{r:03d}"


def synth_all(sentences, tmp_dir):
    clips = []
    for idx, text in enumerate(sentences):
        mp3 = os.path.join(tmp_dir, f"s_{idx:02d}.mp3")
        wav = os.path.join(tmp_dir, f"s_{idx:02d}.wav")
        subprocess.run(
            ["edge-tts", "--voice", VOICE, f"--rate={RATE}", "--text", text, "--write-media", mp3],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        subprocess.run(
            ["ffmpeg", "-y", "-v", "error", "-i", mp3, "-ar", "48000", "-ac", "2", wav],
            check=True,
        )
        clips.append((text, wav, probe_dur(wav)))
    return clips


def main():
    sentences = parse_sentences(SCRIPT_PATH)
    with tempfile.TemporaryDirectory() as tmp:
        clips = synth_all(sentences, tmp)
        # Generate silence gap files
        gap_short = os.path.join(tmp, "gap_short.wav")
        gap_long = os.path.join(tmp, "gap_long.wav")
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo", "-t", "0.45", gap_short], check=True)
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo", "-t", "1.10", gap_long], check=True)

        concat_list = os.path.join(tmp, "concat.txt")
        srt_lines = []
        cursor = 0.45  # brief 0.45s atmospheric open before first word
        with open(concat_list, "w", encoding="utf-8") as cf:
            cf.write(f"file '{gap_short}'\n")
            for i, (text, wav, dur) in enumerate(clips):
                start = cursor
                end = cursor + dur
                srt_lines.append(f"{i + 1}\n{fmt_srt(start)} --> {fmt_srt(end)}\n{text}\n")
                cf.write(f"file '{wav}'\n")
                pause = gap_long if i in (2, 5, 9, 11, len(clips) - 1) else gap_short
                pause_dur = 1.10 if i in (2, 5, 9, 11, len(clips) - 1) else 0.45
                cf.write(f"file '{pause}'\n")
                cursor = end + pause_dur

        subprocess.run(
            ["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", concat_list, "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le", OUT_WAV],
            check=True,
        )
        with open(OUT_SRT, "w", encoding="utf-8") as sf:
            sf.write("\n".join(srt_lines))
        print(f"Generated voiceover: {probe_dur(OUT_WAV):.2f}s across {len(clips)} cues")


if __name__ == "__main__":
    main()

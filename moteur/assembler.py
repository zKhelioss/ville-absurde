"""Colle les morceaux et ajoute le son. Usage : python moteur/assembler.py <episode> <nombre de morceaux>"""
import os, pathlib, subprocess, sys
ep, n = sys.argv[1], int(sys.argv[2]); d = pathlib.Path(f"travail/{ep}"); parts = sorted(d.glob("part-*.mp4"))
if len(parts) != n: sys.exit(f"{len(parts)} morceaux trouvés sur {n}")
(d / "liste.txt").write_text("".join(f"file '{p.name}'\n" for p in parts))
subprocess.run([os.environ.get("FFMPEG", "ffmpeg"), "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", str(d / "liste.txt"), "-i", str(d / "mix.wav"),
  "-c:v", "copy", "-af", "loudnorm=I=-14:TP=-1.5", "-ar", "48000", "-ac", "2", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", str(d / f"{ep}.mp4")], check=True)
print("vidéo prête :", round((d / f"{ep}.mp4").stat().st_size / 1e6, 1), "Mo")

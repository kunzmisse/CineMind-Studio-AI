import os, re, subprocess, tempfile, json, urllib.request, urllib.error
from pathlib import Path
from typing import List
from fastapi import FastAPI, Header, HTTPException
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field
from PIL import Image, ImageDraw, ImageFont

app = FastAPI(title="CineMind CPU Engine", version="0.1.1")
MAX_SCENES = 8
MAX_CHARS = 700

class RenderRequest(BaseModel):
    title: str = Field(default="Mon film", max_length=100)
    scenes: List[str] = Field(min_length=1, max_length=MAX_SCENES)

def require_user(authorization: str | None):
    token = authorization.removeprefix("Bearer ").strip() if authorization else ""
    supabase_url = os.getenv("SUPABASE_URL", "").rstrip("/")
    publishable_key = os.getenv("SUPABASE_PUBLISHABLE_KEY", "")
    if not token or not supabase_url or not publishable_key:
        raise HTTPException(status_code=503, detail="Authentification du moteur non configurée.")
    req = urllib.request.Request(
        supabase_url + "/auth/v1/user",
        headers={"apikey": publishable_key, "Authorization": "Bearer " + token}
    )
    try:
        with urllib.request.urlopen(req, timeout=8) as response:
            user = json.loads(response.read().decode("utf-8"))
            if not user.get("id"):
                raise HTTPException(status_code=401, detail="Session invalide.")
            return user["id"]
    except urllib.error.HTTPError:
        raise HTTPException(status_code=401, detail="Session invalide ou expirée.")
    except urllib.error.URLError:
        raise HTTPException(status_code=503, detail="Service d'authentification temporairement indisponible.")

def wrap_text(text, font, max_width, draw):
    words = text.split()
    lines, line = [], ""
    for word in words:
        candidate = (line + " " + word).strip()
        if draw.textbbox((0, 0), candidate, font=font)[2] <= max_width:
            line = candidate
        else:
            if line: lines.append(line)
            line = word
    if line: lines.append(line)
    return lines[:7]

def make_card(title, scene, number, path):
    w, h = 1280, 720
    img = Image.new("RGB", (w, h), (12, 14, 25))
    d = ImageDraw.Draw(img)
    try:
        big = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 28)
        head = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 54)
        body = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 34)
    except OSError:
        big = head = body = ImageFont.load_default()
    d.rectangle((72, 72, 1208, 648), outline=(190, 155, 78), width=3)
    d.text((110, 110), "CINEMIND STUDIO AI  /  SCÈNE %02d" % number, font=big, fill=(215, 184, 112))
    d.text((110, 220), title[:55], font=head, fill=(245, 242, 232))
    lines = wrap_text(scene, body, 1030, d)
    y = 340
    for line in lines:
        d.text((112, y), line, font=body, fill=(218, 220, 226))
        y += 52
    img.save(path)

@app.get("/health")
def health():
    return {"ok": True, "service": "CineMind CPU Engine", "mode": "cpu", "video_renderer": "ffmpeg", "voice": "espeak-ng"}

@app.post("/v1/render")
def render(req: RenderRequest, authorization: str | None = Header(default=None)):
    require_user(authorization)
    if any(not s.strip() or len(s) > MAX_CHARS for s in req.scenes):
        raise HTTPException(status_code=400, detail="Chaque scène doit contenir entre 1 et 700 caractères.")
    work = Path(tempfile.mkdtemp(prefix="cinemind-"))
    clips = []
    try:
        for i, scene in enumerate(req.scenes, 1):
            image = work / f"scene-{i:02d}.png"
            audio = work / f"scene-{i:02d}.wav"
            clip = work / f"scene-{i:02d}.mp4"
            make_card(req.title, scene, i, image)
            narration = re.sub(r"[^\w\s,.;:!?'-]", " ", scene, flags=re.UNICODE)[:MAX_CHARS]
            subprocess.run(["espeak-ng", "-v", "fr", "-s", "145", "-w", str(audio), narration], check=True, timeout=30)
            subprocess.run([
                "ffmpeg", "-y", "-loglevel", "error", "-loop", "1", "-i", str(image),
                "-i", str(audio), "-t", "5", "-vf", "format=yuv420p,scale=1280:720",
                "-r", "24", "-c:v", "libx264", "-preset", "ultrafast", "-af", "apad",
                "-c:a", "aac", "-b:a", "96k", str(clip)
            ], check=True, timeout=90)
            clips.append(clip)
        concat = work / "concat.txt"
        concat.write_text("".join(f"file '{p.as_posix()}'\n" for p in clips), encoding="utf-8")
        output = work / "cinemind-film.mp4"
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", str(concat), "-c", "copy", str(output)], check=True, timeout=120)
        return FileResponse(output, media_type="video/mp4", filename="cinemind-film.mp4")
    except subprocess.TimeoutExpired:
        raise HTTPException(status_code=504, detail="Le rendu CPU a dépassé le délai autorisé.")
    except subprocess.CalledProcessError:
        raise HTTPException(status_code=500, detail="Le rendu vidéo a échoué sur le serveur CPU.")

import json
import os
import re
import subprocess
import tempfile
import threading
import urllib.error
import urllib.request
import uuid
from pathlib import Path
from typing import List

from fastapi import BackgroundTasks, FastAPI, Header, HTTPException
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field
from PIL import Image, ImageDraw, ImageFont

app = FastAPI(title="CineMind CPU Engine", version="0.2.0")
MAX_SCENES = 8
MAX_CHARS = 700
JOBS: dict[str, dict] = {}
JOBS_LOCK = threading.Lock()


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
        headers={"apikey": publishable_key, "Authorization": "Bearer " + token},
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
            if line:
                lines.append(line)
            line = word
    if line:
        lines.append(line)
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
    for line_index, line in enumerate(wrap_text(scene, body, 1030, d)):
        d.text((112, 340 + line_index * 52), line, font=body, fill=(218, 220, 226))
    img.save(path)


def render_job(job_id: str, title: str, scenes: list[str]):
    with JOBS_LOCK:
        JOBS[job_id]["status"] = "processing"
        JOBS[job_id]["progress"] = 2
    work = Path(tempfile.mkdtemp(prefix="cinemind-"))
    clips = []
    try:
        for i, scene in enumerate(scenes, 1):
            image = work / f"scene-{i:02d}.png"
            audio = work / f"scene-{i:02d}.wav"
            clip = work / f"scene-{i:02d}.mp4"
            make_card(title, scene, i, image)
            narration = re.sub(r"[^\w\s,.;:!?'-]", " ", scene, flags=re.UNICODE)[:MAX_CHARS]
            subprocess.run(
                ["espeak-ng", "-v", "fr", "-s", "145", "-w", str(audio), narration],
                check=True, timeout=45,
            )
            subprocess.run(
                [
                    "ffmpeg", "-y", "-loglevel", "error", "-loop", "1", "-framerate", "24",
                    "-i", str(image), "-i", str(audio),
                    "-vf", "format=yuv420p,scale=1280:720",
                    "-r", "24", "-c:v", "libx264", "-preset", "ultrafast",
                    "-af", "apad", "-c:a", "aac", "-b:a", "96k", "-shortest", str(clip),
                ],
                check=True, timeout=240,
            )
            clips.append(clip)
            with JOBS_LOCK:
                JOBS[job_id]["progress"] = min(90, int(5 + 85 * i / len(scenes)))
        concat = work / "concat.txt"
        concat.write_text("".join(f"file '{p.as_posix()}'\n" for p in clips), encoding="utf-8")
        output = work / "cinemind-film.mp4"
        subprocess.run(
            ["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0",
             "-i", str(concat), "-c", "copy", str(output)],
            check=True, timeout=240,
        )
        with JOBS_LOCK:
            JOBS[job_id].update(status="completed", progress=100, output=str(output), workdir=str(work))
    except Exception as error:
        with JOBS_LOCK:
            JOBS[job_id].update(status="failed", progress=0, error=str(error)[:400], workdir=str(work))


@app.get("/health")
def health():
    return {"ok": True, "service": "CineMind CPU Engine", "mode": "cpu", "video_renderer": "ffmpeg", "voice": "espeak-ng", "job_mode": "background"}


@app.post("/v1/jobs", status_code=202)
def start_job(req: RenderRequest, background_tasks: BackgroundTasks, authorization: str | None = Header(default=None)):
    require_user(authorization)
    if any(not s.strip() or len(s) > MAX_CHARS for s in req.scenes):
        raise HTTPException(status_code=400, detail="Chaque scène doit contenir entre 1 et 700 caractères.")
    job_id = str(uuid.uuid4())
    with JOBS_LOCK:
        JOBS[job_id] = {"status": "queued", "progress": 0, "owner": require_user(authorization)}
    background_tasks.add_task(render_job, job_id, req.title, req.scenes)
    return {"job_id": job_id, "status": "queued", "progress": 0}


@app.get("/v1/jobs/{job_id}")
def get_job(job_id: str, authorization: str | None = Header(default=None)):
    owner = require_user(authorization)
    with JOBS_LOCK:
        job = JOBS.get(job_id)
        if not job or job.get("owner") != owner:
            raise HTTPException(status_code=404, detail="Génération introuvable.")
        return {"job_id": job_id, "status": job["status"], "progress": job["progress"], "error": job.get("error")}


@app.get("/v1/jobs/{job_id}/video")
def get_job_video(job_id: str, authorization: str | None = Header(default=None)):
    owner = require_user(authorization)
    with JOBS_LOCK:
        job = JOBS.get(job_id)
        if not job or job.get("owner") != owner:
            raise HTTPException(status_code=404, detail="Génération introuvable.")
        if job["status"] != "completed" or not job.get("output"):
            raise HTTPException(status_code=409, detail="La vidéo n'est pas encore prête.")
        output = job["output"]
    return FileResponse(output, media_type="video/mp4", filename="cinemind-film.mp4")

import json, os, subprocess, threading, urllib.error, urllib.request, uuid
from pathlib import Path
from typing import List
from fastapi import BackgroundTasks, FastAPI, Header, HTTPException
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field

app = FastAPI(title='CineMind Wan GPU Worker', version='1.0.0')
WAN_ROOT = Path(os.getenv('WAN_ROOT', '/opt/Wan2.2'))
MODEL_DIR = Path(os.getenv('WAN_MODEL_DIR', '/models/Wan2.2-TI2V-5B'))
OUTPUT_DIR = Path(os.getenv('WAN_OUTPUT_DIR', '/data/jobs'))
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
JOBS: dict[str, dict] = {}
LOCK = threading.Lock()

class RenderRequest(BaseModel):
    title: str = Field(default='Mon film', max_length=100)
    scenes: List[str] = Field(min_length=1, max_length=8)

def require_user(authorization: str | None):
    token = authorization.removeprefix('Bearer ').strip() if authorization else ''
    base = os.getenv('SUPABASE_URL', '').rstrip('/')
    key = os.getenv('SUPABASE_PUBLISHABLE_KEY', '')
    if not token or not base or not key:
        raise HTTPException(status_code=503, detail='Authentification GPU non configurée.')
    req = urllib.request.Request(base + '/auth/v1/user', headers={'apikey': key, 'Authorization': 'Bearer ' + token})
    try:
        with urllib.request.urlopen(req, timeout=10) as response:
            user = json.loads(response.read().decode('utf-8'))
            if not user.get('id'): raise HTTPException(status_code=401, detail='Session invalide.')
            return user['id']
    except urllib.error.HTTPError:
        raise HTTPException(status_code=401, detail='Session invalide ou expirée.')
    except urllib.error.URLError:
        raise HTTPException(status_code=503, detail='Authentification indisponible.')

def cuda_available():
    try:
        import torch
        return torch.cuda.is_available()
    except Exception: return False

def render_job(job_id: str, prompt: str):
    output = OUTPUT_DIR / (job_id + '.mp4')
    with LOCK: JOBS[job_id]['status'] = 'processing'; JOBS[job_id]['progress'] = 3
    try:
        if not (WAN_ROOT / 'generate.py').exists(): raise RuntimeError('Le dépôt Wan2.2 n’est pas installé.')
        if not MODEL_DIR.exists() or not any(MODEL_DIR.iterdir()): raise RuntimeError('Les poids Wan2.2-TI2V-5B sont absents.')
        command = ['python', str(WAN_ROOT / 'generate.py'), '--task', 'ti2v-5B', '--size', '1280*704', '--ckpt_dir', str(MODEL_DIR), '--offload_model', 'True', '--convert_model_dtype', '--t5_cpu', '--prompt', prompt[:12000], '--save_file', str(output)]
        process = subprocess.run(command, cwd=str(WAN_ROOT), capture_output=True, text=True, timeout=int(os.getenv('WAN_JOB_TIMEOUT_SECONDS', '2400')))
        if process.returncode != 0: raise RuntimeError((process.stderr or process.stdout or 'Wan inference failed')[-1600:])
        if not output.exists() or output.stat().st_size < 100000: raise RuntimeError('Wan n’a pas produit de vidéo valide.')
        with LOCK: JOBS[job_id].update(status='completed', progress=100, output=str(output))
    except Exception as exc:
        with LOCK: JOBS[job_id].update(status='failed', progress=0, error=str(exc)[:1200])

@app.get('/health')
def health():
    try:
        import torch
        gpu = torch.cuda.get_device_name(0) if torch.cuda.is_available() else None
    except Exception: gpu = None
    return {'ok': bool(gpu) and (WAN_ROOT / 'generate.py').exists(), 'service': 'CineMind Wan GPU Worker', 'mode': 'gpu' if gpu else 'unavailable', 'gpu': gpu, 'model': 'Wan2.2-TI2V-5B', 'model_downloaded': MODEL_DIR.exists() and any(MODEL_DIR.iterdir())}

@app.post('/v1/jobs', status_code=202)
def start_job(req: RenderRequest, background_tasks: BackgroundTasks, authorization: str | None = Header(default=None)):
    owner = require_user(authorization)
    if not cuda_available(): raise HTTPException(status_code=503, detail='Aucun GPU CUDA disponible sur ce worker.')
    if any(not s.strip() or len(s) > 1400 for s in req.scenes): raise HTTPException(status_code=400, detail='Chaque scène doit contenir entre 1 et 1400 caractères.')
    job_id = str(uuid.uuid4())
    prompt = 'Create a coherent cinematic shot. ' + ' '.join(req.scenes)
    with LOCK: JOBS[job_id] = {'status': 'queued', 'progress': 0, 'owner': owner}
    background_tasks.add_task(render_job, job_id, prompt)
    return {'job_id': job_id, 'status': 'queued', 'progress': 0}

@app.get('/v1/jobs/{job_id}')
def get_job(job_id: str, authorization: str | None = Header(default=None)):
    owner = require_user(authorization)
    with LOCK:
        job = JOBS.get(job_id)
        if not job or job.get('owner') != owner: raise HTTPException(status_code=404, detail='Génération introuvable.')
        return {'job_id': job_id, 'status': job['status'], 'progress': job['progress'], 'error': job.get('error')}

@app.get('/v1/jobs/{job_id}/video')
def get_video(job_id: str, authorization: str | None = Header(default=None)):
    owner = require_user(authorization)
    with LOCK:
        job = JOBS.get(job_id)
        if not job or job.get('owner') != owner: raise HTTPException(status_code=404, detail='Génération introuvable.')
        if job['status'] != 'completed' or not job.get('output'): raise HTTPException(status_code=409, detail='La vidéo n’est pas prête.')
        output = job['output']
    return FileResponse(output, media_type='video/mp4', filename='cinemind-ai-film.mp4')
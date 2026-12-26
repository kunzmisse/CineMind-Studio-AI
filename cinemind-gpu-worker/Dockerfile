FROM nvidia/cuda:12.4.1-cudnn-devel-ubuntu22.04
ENV DEBIAN_FRONTEND=noninteractive PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1
RUN apt-get update && apt-get install -y --no-install-recommends python3 python3-pip git ffmpeg libgl1 libglib2.0-0 build-essential && rm -rf /var/lib/apt/lists/*
RUN ln -sf /usr/bin/python3 /usr/bin/python
WORKDIR /opt
RUN git clone --depth 1 https://github.com/Wan-Video/Wan2.2.git
WORKDIR /opt/Wan2.2
RUN pip install --no-cache-dir --upgrade pip && pip install --no-cache-dir torch==2.5.1 torchvision==0.20.1 torchaudio==2.5.1 --index-url https://download.pytorch.org/whl/cu124
RUN grep -v -E '^(torch|torchvision|torchaudio|flash_attn)' requirements.txt > /tmp/wan-requirements.txt && pip install --no-cache-dir -r /tmp/wan-requirements.txt
RUN pip install --no-cache-dir fastapi==0.115.6 'uvicorn[standard]==0.34.0' 'huggingface_hub[cli]>=0.27.0' && pip install --no-build-isolation 'flash_attn>=2.7.0'
WORKDIR /app
COPY main.py /app/main.py
ENV WAN_ROOT=/opt/Wan2.2 WAN_MODEL_DIR=/models/Wan2.2-TI2V-5B WAN_OUTPUT_DIR=/data/jobs
RUN mkdir -p /models /data/jobs
EXPOSE 10000
CMD ["sh", "-c", "python -c 'from huggingface_hub import snapshot_download; import os; snapshot_download(repo_id=\"Wan-AI/Wan2.2-TI2V-5B\", local_dir=os.environ[\"WAN_MODEL_DIR\"])' && uvicorn main:app --host 0.0.0.0 --port ${PORT:-10000}"]
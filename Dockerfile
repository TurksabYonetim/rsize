# 1. Aşama: frontend derlemesi
FROM node:22-alpine AS frontend
WORKDIR /build
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# 2. Aşama: backend + statik dosyalar
FROM python:3.12-slim
WORKDIR /srv
COPY backend/requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt
# Her iki arka plan silme modelini build'de indir — ilk istek beklemesin
RUN python -c "from rembg import new_session; new_session('isnet-general-use'); new_session('birefnet-general')"
COPY backend/app ./app
COPY --from=frontend /build/dist ./static
EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=3s CMD python -c "import urllib.request; urllib.request.urlopen('http://localhost:8000/health')"
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]

FROM python:3.10-slim

ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

WORKDIR /app

# Устанавливаем зависимости
RUN apt-get update && apt-get install -y --no-install-recommends \
    curl \
    ffmpeg \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .

# Установка основных зависимостей (без ML для легкого образа)
# ML зависимости устанавливаются отдельно при необходимости
RUN pip install --upgrade pip && \
    pip install --no-cache-dir -r requirements.txt

# Опциональная установка ML зависимостей (тяжелый образ)
# ARG INSTALL_ML=false
# RUN if [ "$INSTALL_ML" = "true" ]; then \
#     pip install --no-cache-dir whisperx llama-cpp-python \
#     --extra-index-url https://abetlen.github.io/llama-cpp-python/whl/cu121; \
#     fi

COPY . .

EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]

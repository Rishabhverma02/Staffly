from celery import Celery

from app.core.config import get_settings

settings = get_settings()

celery_app = Celery(
    "staffly",
    broker=settings.redis_url,
    backend=settings.redis_url,
    include=["app.workers.tasks"],
)
celery_app.conf.update(
    task_acks_late=True,  # a crashed worker's message is retried, not lost
    worker_prefetch_multiplier=1,
    timezone="Asia/Kolkata",
)

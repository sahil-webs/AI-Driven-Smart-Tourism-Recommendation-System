"""Settings for the production server: gunicorn app:app"""

import os

from knowledge import search

bind = f"0.0.0.0:{os.environ.get('PORT', '5000')}"
# One process, because the rate limits are counted in memory and the free plan has 512 MB
workers = 1
threads = 8
timeout = 120


def post_worker_init(worker):
    search("Gangtok")  # load the search model before the first question

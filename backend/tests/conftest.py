import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parents[1]))

import app  # noqa: E402, F401 - sets up the limiter before it is turned off
from rate_limits import limiter  # noqa: E402

limiter.enabled = False  # tests send many requests; test_rate_limits.py turns it on

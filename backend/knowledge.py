"""Knowledge base and hybrid search for the chatbot.

Passages come from the same reviewed data as the trip planner
(data/sikkim.json, data/himachal.json) plus general travel facts for each
region (data/*_guide.json).
Search combines BM25 (exact words, place names) with embeddings (meaning)
using reciprocal rank fusion. Without fastembed it falls back to BM25 alone.
"""

import json
import logging
import math
import os
import re
from collections import Counter
from functools import lru_cache

from trip_planner import DATA_DIR, REGIONS, load_region

log = logging.getLogger(__name__)

EMBEDDING_MODEL = "sentence-transformers/all-MiniLM-L6-v2"
RRF_K = 60

STOPWORDS = set(
    "a an and any are as at be been by can could do does did for from get go going had has have how i if in "
    "is it its me my need of on or our please should so tell that the there this to us was we what when "
    "where which who will with would you your about much many".split())

# Other names travellers use for places in the data
ALIASES = {
    "tsomgo": "Changu Lake, Tsongmo", "nathula": "Nathu La, China border",
    "zero_point": "Yumesamdong", "yumthang": "Valley of Flowers",
    "buddha_park": "Tathagata Tsal, Rabong, Ravangla", "char_dham": "Siddheshwara Dham, Solophok, Shiva",
    "skywalk": "glass bridge, Chenrezig, Avalokiteshvara", "samdruptse": "Guru Rinpoche, Guru Padmasambhava",
    "ban_jhakri": "Banjhakri waterfall", "kanchenjunga_falls": "Kangchenjunga waterfall",
    "rabdentse": "old capital, palace", "yuksom": "Yuksam, first capital, Goecha La trek start",
    "sissu": "Lahaul, tunnel", "hadimba": "Hidimba Devi, Dhungri", "jogini": "Jogini Falls, trek",
    "manikaran": "gurudwara, Parvati Valley, kund", "dalai_lama_temple": "Tsuglagkhang, McLeod Ganj, monastery",
    "bhagsu": "Bhagsu falls", "key": "Ki Gompa, Kye", "chandratal": "Chandra Taal, moon lake",
    "hikkim": "highest post office", "billing": "paragliding, Bir Billing", "tosh": "Parvati Valley",
    "khecheopalri": "wishing lake", "mg_marg": "Mahatma Gandhi Marg, shopping, market",
}


def _place_passages(data):
    for key, place in data["places"].items():
        def note(kind):
            return " (our estimate, please confirm)" if place[f"{kind}_basis"] == "estimate" else ""

        text = [place["description"], f"Open {place['open']} to {place['close']}{note('hours')}."]
        if place.get("closed_weekdays"):
            text.append(f"Closed on {' and '.join(place['closed_weekdays'])}.")
        if place.get("closed_months_reason"):
            text.append(f"Seasonal closure: {place['closed_months_reason']}.")
        fee = f"Entry fee: Rs {place['fee']} per person" if place["fee"] else "No entry fee"
        if "fee_foreigner" in place:
            fee += f", Rs {place['fee_foreigner']} for foreign nationals"
        text.append(f"{fee}{note('fee')}.")
        if place.get("permit"):
            text.append(data["permits"][place["permit"]])
        base, (minutes, km, _) = min(
            ((b["name"], data["drives"][k][key]) for k, b in data["bases"].items()), key=lambda x: x[1][0])
        text.append(f"About {km} km and {minutes} minutes by road from {base}. "
                    f"Allow {place['visit_min']} minutes for a visit.")
        yield {"id": f"place_{key}", "title": place["name"], "text": " ".join(text),
               "aliases": f"{ALIASES.get(key, '')} {data['region']}".strip(), "sources": [data["sources"][s] for s in place["sources"]]}


def _road_passages(data):
    for road in data["roads"]:
        if road["a"] in data["bases"] and road["b"] in data["bases"]:
            a, b = data["bases"][road["a"]]["name"], data["bases"][road["b"]]["name"]
            yield {"id": f"road_{road['a']}_{road['b']}", "title": f"{a} to {b} by road",
                   "text": f"{a} to {b} is about {road['km']} km and takes about {road['min'] / 60:.1f} hours by "
                           f"road{' (our estimate)' if road['basis'] == 'estimate' else ''}. Mountain roads are slow, so map apps often show a time that is too short.",
                   "aliases": f"distance drive travel time {data['region']}", "sources": [data["sources"][s] for s in road.get("sources", [])]}


@lru_cache
def load_passages():
    passages = []
    for region, file in REGIONS.items():
        data = load_region(region)
        guide = json.loads((DATA_DIR / f"{file}_guide.json").read_text(encoding="utf-8"))
        passages += [*_place_passages(data), *_road_passages(data)]
        passages += [{"aliases": region, **p, "sources": [guide["sources"][s] for s in p["sources"]]}
                     for p in guide["passages"]]
    return passages


# -------------------------------------------------------------------- search

def tokenize(text):
    words = re.findall(r"[a-z0-9]+", text.lower())
    return [_stem(w) for w in words if w not in STOPWORDS]


def _stem(word):
    for suffix in ("ies", "ing", "ed", "es", "s"):
        if word.endswith(suffix) and len(word) - len(suffix) >= 3:
            return word[:-len(suffix)] + ("y" if suffix == "ies" else "")
    return word


class BM25:
    def __init__(self, documents, k1=1.5, b=0.75):
        self.k1, self.b = k1, b
        self.counts = [Counter(d) for d in documents]
        self.lengths = [len(d) for d in documents]
        self.average = sum(self.lengths) / len(documents)
        found_in = Counter(word for c in self.counts for word in c)
        self.idf = {w: math.log(1 + (len(documents) - n + 0.5) / (n + 0.5)) for w, n in found_in.items()}

    def scores(self, query):
        out = []
        for counts, length in zip(self.counts, self.lengths):
            norm = self.k1 * (1 - self.b + self.b * length / self.average)
            out.append(sum(self.idf[w] * counts[w] * (self.k1 + 1) / (counts[w] + norm)
                           for w in query if w in counts))
        return out


@lru_cache
def _bm25():
    # The title counts double: it says what the passage is about
    return BM25([tokenize(f"{p['title']} {p['title']} {p['aliases']} {p['text']}") for p in load_passages()])


@lru_cache
def _embedder():
    """(embed function, passage vectors), or None if embeddings aren't available."""
    try:
        from fastembed import TextEmbedding

        model = TextEmbedding(EMBEDDING_MODEL, specific_model_path=os.environ.get("EMBEDDING_MODEL_PATH"))
        vectors = list(model.embed([f"{p['title']}. {p['aliases']} {p['text']}" for p in load_passages()]))
    except Exception as error:  # not installed, or the first download failed
        log.warning("Embeddings unavailable, using keyword search only: %s", error)
        return None
    return (lambda text: next(iter(model.embed([text])))), vectors


def keyword_ranking(query):
    scores = _bm25().scores(tokenize(query))
    return [i for i in sorted(range(len(scores)), key=lambda i: -scores[i]) if scores[i] > 0]


def vector_ranking(query):
    if _embedder() is None:
        return []
    embed, vectors = _embedder()
    target = embed(query)
    scores = [float(v @ target) for v in vectors]  # vectors are normalised, so this is cosine
    return sorted(range(len(scores)), key=lambda i: -scores[i])


def search(query, limit=5, rankings=(keyword_ranking, vector_ranking)):
    """The passages that best match the query, best first."""
    fused = Counter()
    for ranking in rankings:
        for rank, index in enumerate(ranking(query)[:20]):
            fused[index] += 1 / (RRF_K + rank + 1)
    return [load_passages()[i] for i, _ in fused.most_common(limit)]

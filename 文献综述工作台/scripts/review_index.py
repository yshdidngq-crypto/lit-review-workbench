"""Sparse, unit length bilingual TF-IDF features for offline screening."""
import math
import re
import unicodedata
from collections import Counter

STOP = set("an and the in to of via on for a with based image images using from by is this we that are our".split())
FILLER = set("基于 一种 用于 提出 方法 研究 本文 图像 结果 通过 进行 实验".split())


def tokens(value):
    text = unicodedata.normalize("NFKC", str(value or "")).casefold()
    for part in re.findall(r"[a-z][a-z0-9]+|[\u3400-\u9fff]+", text):
        if part.isascii():
            if part not in STOP:
                yield part
        else:
            for i in range(len(part) - 1):
                pair = part[i:i+2]
                if pair not in FILLER:
                    yield pair


def index_records(records):
    counts, df = {}, Counter()
    for paper in records:
        pid = str(paper["id"])
        if pid in counts:
            raise ValueError("本地与外部文献编号重复 " + pid)
        c = Counter()
        for key, weight in (("title", 4), ("titleEn", 4), ("keywords", 3),
                            ("datasets", 2), ("overview", 1), ("method", 1), ("abstract", 1)):
            for word in tokens(paper.get(key)):
                c[word] += weight
        counts[pid] = c
        df.update(c.keys())
    vectors = {}
    for pid, c in counts.items():
        weights = Counter({word: (1+math.log(tf)) * (1+math.log((1+len(records))/(1+df[word])))
                           for word, tf in c.items() if 1 < df[word] < len(records)})
        top = weights.most_common(120)
        norm = math.sqrt(sum(v*v for _, v in top)) or 1
        vectors[pid] = {word: round(v/norm, 6) for word, v in top}
    return vectors

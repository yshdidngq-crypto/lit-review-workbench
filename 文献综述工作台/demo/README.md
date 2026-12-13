# RGBFusion · V5.2

24 篇本地论文、29 篇外部推荐、查新结果和 12 个视图。双击 `dist/RGBFusion_文献工作台.html` 即可使用。
本示例直接使用通用视图与详情标签。新项目请改用独立的 `lsKey` 并移除 `legacyLsKeys`。

```bash
# 在 Skill 根目录执行（顺序不能乱：landscape/link 要在 build 之前）
python scripts/landscape.py demo
python scripts/link.py      demo
python scripts/build.py     demo
node   scripts/validate.js "demo/dist/RGBFusion_文献工作台.html"
node   scripts/smoke.js    "demo/dist/RGBFusion_文献工作台.html"
```

`data/external.json` / `search_session.json` / `external_candidates.json` 是真实检索结果，
不必重跑 `discover.py`（重跑要联网，且结果会变）。想复现就执行：

```bash
python scripts/discover.py demo --en "uav multimodal image registration thermal visible" \
  --en "facade crack detection unmanned aerial vehicle thermography" \
  --platform "uav drone aerial" --object "building facade concrete crack" \
  --scenario "building facade crack detection" --modality "infrared thermal visible rgb"
```

---

## 为什么 demo 的档位是 60 / 45 / 35 / 28 / 0，而不是 85 / 70 / 50 / 30 / 0

这是本包里最值得学的一个细节。

`references/01_数据契约.md` 和 `SKILL.md` 给的推荐档位是 `85 / 70 / 50 / 30 / 0`，
那套数字适用于**完整批次**（300 篇以上、评分口径拉开）的情况。

但这 24 篇是抽样，它们的 `relevance` 实际分布是：

```
26 26 26 29 29 29 29 35 36 37 39 39 39 39 39 41 46 47 47 60 60 62 64 64
```

最高只有 **64**。如果照抄 85/70：

- 总览页「核心相关」永远显示 **0 篇**
- 「高相关」也永远 **0 篇**
- 「最接近本方向」这个主预设按钮，点下去是**空表**
- 相关档位分布图只剩两档，看不出结构

页面没报错、图表也画出来了，但**看起来像坏了**。这就是"阈值没落在真实分布上"的典型后果。

所以 demo 按分位数重定为 `60 / 45 / 35 / 28 / 0`，五档分别命中 5 / 3 / 9 / 4 / 3 篇，
四个预设分别命中 4 / 8 / 3 / 6 篇。

**你自己做项目时，第一件事就是统计 `relevance` 的分位数，再定 `bands.min`。**
判据：定完之后，最高档不该是空的，最低档也不该是空的，中间三档大致均匀。


`features.deriveBands` 启用后，构建脚本在内存中按阈值更新相关性档位，原始值保留在 `sourceBand`，不会改写 `papers.json`。

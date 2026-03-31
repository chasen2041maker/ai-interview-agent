# BERT 预训练与微调

## 核心概念

BERT（Bidirectional Encoder Representations from Transformers）是 Google 提出的预训练语言模型，采用 Encoder-only 架构，通过双向注意力机制同时看到上下文信息。BERT 使用两个预训练任务：MLM（Masked Language Model）和 NSP（Next Sentence Prediction），在大规模无标注语料上学习通用语言表示，然后通过微调适应下游任务。

## 关键架构

- **输入表示**: Token Embedding + Segment Embedding + Position Embedding
- **架构**: 12 层 Transformer Encoder（BERT-base），768 维隐藏层，12 个注意力头
- **参数量**: BERT-base 约 110M，BERT-large 约 340M
- **特殊 token**: [CLS]（句子级表示）、[SEP]（句子分隔）、[MASK]（遮蔽token）

## 面试高频问题与标准答案

### Q1: BERT 的 [CLS] 为什么能做分类？

**标准答案**: [CLS] 通过 NSP 预训练任务学到了句子级别的聚合表示。在 self-attention 中，[CLS] 能看到所有其他 token，经过多层 attention 后，它的表示融合了整个句子的语义信息。微调时，在 [CLS] 输出后接一个全连接层即可做分类。

**关键点**:
- NSP 任务训练了 [CLS] 的句子级表示能力
- Self-attention 让 [CLS] 能看到所有 token
- 微调时 [CLS] → FC → 分类

**评分要点**: 能解释 NSP 与 [CLS] 的关系得 70 分，能说清 attention 聚合机制得 90 分。

### Q2: MLM 和 NSP 分别是什么？

**标准答案**:
- **MLM (Masked Language Model)**: 随机遮蔽输入中 15% 的 token，让模型预测被遮蔽的词。其中 80% 替换为 [MASK]，10% 替换为随机词，10% 保持不变。这种设计是为了缓解预训练和微调之间的 mismatch（微调时没有 [MASK]）。
- **NSP (Next Sentence Prediction)**: 给定两个句子 A 和 B，判断 B 是否是 A 的下一句。50% 正例（连续句子）+ 50% 负例（随机句子）。

**关键点**:
- MLM: 15% 遮蔽，80/10/10 替换策略
- NSP: 句子对关系判断
- MLM 学词级表示，NSP 学句级关系

**评分要点**: 能说出两个任务得 60 分，能解释 80/10/10 策略的原因得 85 分。

### Q3: BERT 和 GPT 的核心区别？

**标准答案**:

| 维度 | BERT | GPT |
|------|------|-----|
| 架构 | Encoder-only | Decoder-only |
| 注意力 | 双向（看全文） | 单向（只看左边） |
| 预训练任务 | MLM + NSP | Next Token Prediction |
| 擅长 | 理解类任务（分类、NER） | 生成类任务（对话、续写） |
| 代表模型 | BERT、RoBERTa | GPT-4、LLaMA、Qwen |

现在主流是 decoder-only，因为自回归生成是统一范式——理解任务也可以转化为生成任务，而生成任务很难用 encoder-only 完成。Scaling law 也表明 decoder-only 在大规模下效果更好。

**关键点**:
- 双向 vs 单向注意力
- MLM vs 自回归
- 理解 vs 生成的范式统一

**评分要点**: 能列出 3+ 个维度对比得 70 分，能解释为什么主流转向 decoder-only 得 90 分。

### Q4: 为什么用 AdamW 而不是 Adam？

**标准答案**: AdamW 将 weight decay 从梯度更新中解耦。在 Adam 中，weight decay 被加到梯度上，与自适应学习率交互后效果不稳定；AdamW 直接在参数更新后减去权重衰减项，正则化效果更好，更稳定。

**关键点**:
- Weight decay 解耦
- 正则化效果更稳定

## 常见误区

1. 误以为 BERT 不能做生成任务（理论上可以但不擅长，因为没有自回归训练）
2. 混淆 RoBERTa 和 BERT（RoBERTa 去掉了 NSP，用更多数据和更大 batch 训练）
3. 忽略了预训练-微调 mismatch 的问题

## 与其他话题的关联

- Transformer/Attention（BERT 的底层架构）
- LoRA/PEFT（BERT 微调的参数高效方法）
- 知识蒸馏（BERT 压缩的核心技术）
- GPT/Decoder（与 BERT 的对比参考）

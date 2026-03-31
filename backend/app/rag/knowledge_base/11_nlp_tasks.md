# NLP 核心任务

## 核心概念

自然语言处理涵盖多类任务，主要分为理解类（分类、NER、关系抽取）和生成类（摘要、翻译、对话）。不同任务对应不同的模型架构和技术方案。

## 面试高频问题与标准答案

### Q1: 文本分类有哪些方法？

**标准答案**:
1. **传统方法**: TF-IDF + SVM/朴素贝叶斯/逻辑回归
2. **深度学习**: TextCNN、BiLSTM + Attention
3. **预训练模型**: BERT [CLS] + FC 层，目前效果最好
4. **大模型**: Zero-shot/Few-shot prompting，无需训练

选择建议：数据少用大模型 prompting；数据中等用 BERT 微调；数据海量且对延迟敏感用传统方法。

**关键点**:
- 四种方法层次递进
- 不同数据量选不同方案
- BERT 是当前标配

### Q2: NER（命名实体识别）怎么做？

**标准答案**: 序列标注任务，给每个 token 打标签（如 B-PER、I-PER、O）。
1. **规则方法**: 正则表达式 + 词典匹配
2. **传统 DL**: BiLSTM + CRF（CRF 保证标签转移合法性）
3. **预训练**: BERT + CRF 或 BERT + Softmax
4. **大模型**: Prompt-based extraction

CRF 的作用：约束标签序列的合法性，例如 I-PER 前面必须是 B-PER 或 I-PER，不能直接出现。

**关键点**:
- 序列标注任务
- BIO 标注体系
- CRF 保证标签合法性
- BERT + CRF 是主流

### Q3: Seq2Seq 架构是什么？

**标准答案**: Encoder-Decoder 架构。Encoder 将输入序列编码为上下文向量，Decoder 基于上下文向量自回归生成输出序列。应用：机器翻译、文本摘要、对话生成。经典实现：Transformer Encoder-Decoder（如 T5、BART）。

**关键点**:
- Encoder 编码 + Decoder 生成
- 自回归生成
- T5、BART 是代表模型

### Q4: 词嵌入（Word Embedding）的发展历程？

**标准答案**:
1. **One-Hot**: 稀疏、高维、无语义信息
2. **Word2Vec/GloVe**: 稠密向量、静态（一词一向量，不考虑上下文）
3. **ELMo**: 双向 LSTM 生成上下文相关的动态词向量
4. **BERT/GPT**: Transformer 生成的上下文表示，当前最先进

核心进步：从静态到动态（考虑上下文），从浅层到深层。

**关键点**:
- 静态 → 动态的发展
- One-Hot → Word2Vec → ELMo → BERT
- 上下文相关表示是关键突破

### Q5: 位置编码有哪些类型？

**标准答案**:
- **可学习位置编码**: BERT 使用，一个 (512, 768) 的 Embedding 矩阵，每个位置一个可训练向量
- **正弦位置编码**: 原始 Transformer 使用，PE(pos, 2i) = sin(pos / 10000^(2i/d))，可外推但不可学习
- **RoPE（旋转位置编码）**: LLaMA、Qwen 使用，将位置信息编码为旋转矩阵作用于 Q 和 K，天然支持相对位置，外推性好

**关键点**:
- 三种主要类型
- 可学习 vs 固定
- RoPE 是现代主流

## 常见误区

1. 混淆 NER 和关系抽取（NER 是实体识别，关系抽取是实体间关系）
2. 忽略 CRF 在 NER 中的作用（保证标签序列合法性）
3. 误以为 Word2Vec 能处理一词多义（不能，是静态向量）

## 与其他话题的关联

- Transformer/Attention（NLP 任务的底层架构）
- BERT（NLP 理解任务的标配模型）
- 传统 ML（文本分类 baseline）
- RAG（文档检索也是 NLP 任务）

# Transformer 与 Attention 机制

## 核心概念

Transformer 是现代 NLP 的基础架构，其核心创新是 Self-Attention 机制，取代了 RNN 的循环结构，实现了并行计算和全局依赖建模。Transformer 包含 Encoder 和 Decoder 两部分，通过 Multi-Head Attention 在不同子空间捕捉不同类型的依赖关系。

## 关键公式

### Self-Attention 计算

```
Attention(Q, K, V) = softmax(QK^T / √dk) × V
```

- Q, K, V 分别由输入 X 线性变换得到：Q=XW_Q, K=XW_K, V=XW_V
- QK^T 计算每对 token 之间的相关性得分
- softmax 归一化为注意力权重
- 加权求和 V 得到输出

### Multi-Head Attention

```
MultiHead = Concat(head_1, ..., head_h) × W_O
head_i = Attention(Q_i, K_i, V_i)
```

将 Q、K、V 分成 h 个 head，每个 head 维度为 dk/h，各自独立计算后拼接。

## 面试高频问题与标准答案

### Q1: 为什么除以 √dk？

**标准答案**: 假设 Q 和 K 的每个元素是独立的均值 0 方差 1 的随机变量，则 QK^T 中每个元素的方差为 dk。当 dk 很大时（如 768），点积值会非常大，softmax 会趋于 one-hot（几乎所有权重集中在一个位置），导致梯度消失。除以 √dk 将方差归一化为 1，保证 softmax 输入在合理范围内，梯度更稳定。

**关键点**:
- 方差归一化
- 防止 softmax 输出趋于 one-hot
- 梯度消失问题

**评分要点**: 能说出方差归一化得 60 分，能解释 softmax 梯度消失得 80 分，能推导方差为 dk 得 100 分。

### Q2: Multi-Head Attention 的作用是什么？

**标准答案**: 让模型从不同的子空间捕捉不同类型的依赖关系。例如：某个 head 学习语法依赖（主谓关系），某个 head 学习语义相似性，某个 head 学习位置关系（相邻词）。如果只有一个 head，所有 attention pattern 被压缩到同一个空间，表达能力受限。

**关键点**:
- 不同子空间捕捉不同依赖
- 增强模型表达能力
- 各 head 独立计算后拼接

**评分要点**: 能说"不同子空间不同依赖"得 70 分，能举具体例子（语法、语义、位置）得 90 分。

### Q3: Attention 的时间复杂度是多少？如何处理长序列？

**标准答案**: 时间复杂度为 O(n²d)，n 是序列长度，d 是维度。瓶颈在于 n² 的自注意力矩阵。处理长序列的方案包括：Flash Attention（IO优化，不改变计算量但大幅提升实际速度）、稀疏注意力（只计算部分 token 对的 attention）、滑动窗口注意力（Mistral 使用）、RoPE 外推（扩展位置编码到更长序列）。

**关键点**:
- O(n²d) 复杂度
- Flash Attention 是 IO 优化
- 稀疏注意力、滑动窗口

**评分要点**: 能说出 O(n²d) 得 50 分，能说出 2+ 种优化方案得 80 分。

## 常见误区

1. 误以为 Multi-Head 的总计算量是单 Head 的 h 倍（实际上每个 head 的维度是 dk/h，总计算量相同）
2. 混淆 self-attention 和 cross-attention（self 是同一序列内部，cross 是两个序列之间）
3. 忘记 attention 是排列不变的，必须加位置编码

## 与其他话题的关联

- 位置编码（本主题的必要补充）
- BERT（Encoder-only，使用双向 attention）
- GPT（Decoder-only，使用 causal attention mask）
- Flash Attention（Attention 的工程优化）

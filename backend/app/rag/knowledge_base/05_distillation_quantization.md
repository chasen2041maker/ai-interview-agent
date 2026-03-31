# 知识蒸馏与模型量化

## 核心概念

**知识蒸馏 (Knowledge Distillation)**: 用大模型（Teacher）的输出分布指导小模型（Student）学习，通过 soft label 传递 Teacher 的"暗知识"（dark knowledge），实现模型压缩同时保持性能。

**模型量化 (Quantization)**: 将模型权重和激活值从高精度（FP32）转换为低精度（INT8/INT4），减小模型体积和推理延迟。

## 关键公式

### 蒸馏 Loss

```
L = α × CE(y_true, σ(z_s)) + (1-α) × T² × KL(σ(z_t/T) || σ(z_s/T))

z_s, z_t: Student 和 Teacher 的 logits
σ: softmax 函数
T: 温度参数
α: hard label 和 soft label 的平衡系数
T²: 梯度缩放补偿
```

### INT8 量化

```
x_quant = round(x / scale) + zero_point
x_dequant = (x_quant - zero_point) × scale

scale = (max - min) / (2^8 - 1)
zero_point = round(-min / scale)
```

## 面试高频问题与标准答案

### Q1: 蒸馏的 loss 怎么设计？

**标准答案**: 总 loss 由两部分组成。第一项是 Student 对真实标签的交叉熵（hard label loss），第二项是 Student 模仿 Teacher 的软标签分布（soft label loss，用 KL 散度衡量）。α 控制两者的平衡。T² 是梯度缩放补偿，因为 softmax(z/T) 的梯度量级是 1/T²。

**关键点**:
- Hard label loss + Soft label loss
- α 平衡系数
- T² 梯度缩放补偿

**评分要点**: 能写出公式得 60 分，能解释 T² 的原因得 90 分。

### Q2: 温度 T 的作用？T=4 怎么选的？

**标准答案**: T 控制 softmax 输出的"平滑度"。T=1 时输出接近 one-hot [0.95, 0.05]，几乎没有类间关系信息；T=4 时输出变平滑 [0.68, 0.32]，保留了"虽然是正面，但有 32% 的负面倾向"这种暗知识。T 越大分布越平滑，类间关系越丰富，但过大（如 T=20）会趋于均匀分布，失去区分度。T=3~5 是常用范围。

**关键点**:
- 控制 softmax 平滑度
- 暗知识的传递
- T=3~5 常用范围

### Q3: soft label 比 hard label 好在哪？dark knowledge 是什么？

**标准答案**: Hard label 只说"这是正面"（one-hot），soft label 说"主要是正面，但和负面有 0.32 的相似度"。这种类间相似度关系就是 dark knowledge——不存在于原始标签中，是 Teacher 通过学习大量数据后隐式编码在输出分布中的知识。例如："房间还行，就是隔音差"，Teacher 输出 [0.6正面, 0.4负面]，比 hard label 包含更多信息量。

**关键点**:
- 类间相似度关系
- Teacher 隐式编码的知识
- 比 one-hot 标签信息量更丰富

### Q4: Student 为什么选 4 层？

**标准答案**: 在性能和效率之间的权衡。12 层 Teacher（102M 参数，393MB）；4 层 Student（45M 参数，172MB），推理速度约 2.5 倍。4 层的权重初始化直接从 Teacher 的前 4 层复制（layer 0-3）。选前 4 层而非后 4 层的原因：前层学通用低层特征（词义、短语），后层学任务相关高层特征。取前 4 层 + 蒸馏，用低层知识 + soft label 弥补高层缺失。

**关键点**:
- 56% 参数减少，2.5x 加速
- 从 Teacher 前 4 层初始化
- 前层通用特征 + 蒸馏弥补高层

### Q5: INT8 动态量化的原理？

**标准答案**: 将 FP32 的权重/激活映射到 INT8 的 [-128, 127] 范围。"动态"指激活值的 scale 和 zero_point 在推理时实时计算（每个 batch 分布不同），权重的量化参数提前算好。

**关键点**:
- FP32 → INT8 映射
- 动态 = 激活实时计算量化参数
- 权重量化参数预计算

### Q6: 为什么不量化 Embedding 和 LayerNorm？

**标准答案**: Embedding 是查表操作，不是矩阵乘法，INT8 加速无效，且量化会严重损害离散到连续的映射质量。LayerNorm 涉及均值/方差计算，对精度极其敏感，量化舍入误差会在归一化中被放大。Linear 层是计算密集型矩阵乘法，INT8 在这里加速收益最大，精度损失可控。

**关键点**:
- Embedding: 查表操作，量化无效
- LayerNorm: 精度敏感，误差放大
- Linear: 加速收益最大

### Q7: GPTQ vs AWQ 量化？

**标准答案**: GPTQ 基于二阶信息（Hessian 矩阵）逐层量化，用校准数据最小化量化误差；AWQ 基于激活感知，保护重要权重通道（激活值大的权重对精度影响更大）。AWQ 通常更快更稳定。

**关键点**:
- GPTQ: 二阶 Hessian 信息
- AWQ: 激活感知，保护重要通道
- AWQ 更快更稳

## 常见误区

1. 误以为蒸馏只能用于同架构模型（可以跨架构，如 BERT → BiLSTM）
2. 忽略 T² 的梯度补偿作用
3. 混淆对称量化和非对称量化的使用场景

## 与其他话题的关联

- LoRA/PEFT（另一种模型压缩/微调方法）
- BERT（蒸馏的常见 Teacher 模型）
- 数学基础（KL 散度、交叉熵）

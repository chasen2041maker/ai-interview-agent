# SFT、RLHF 与 DPO 对齐技术

## 核心概念

大模型对齐（Alignment）是让模型的输出符合人类期望的过程。主要三阶段/方法：SFT（监督微调）让模型学会按指令回答、RLHF（人类反馈强化学习）通过奖励模型优化输出质量、DPO（直接偏好优化）简化了 RLHF 流程。

## 面试高频问题与标准答案

### Q1: SFT、RLHF、DPO 分别是什么？关系是什么？

**标准答案**:
- **SFT（Supervised Fine-Tuning）**: 用高质量的 (instruction, response) 数据对基座模型微调，让模型学会"按指令格式回答问题"，相当于给模型上"规矩"
- **RLHF（Reinforcement Learning from Human Feedback）**: 训练 Reward Model（RM）对输出打分，用 PPO 算法优化策略：最大化 RM 评分 + KL 散度惩罚（防止偏离 SFT 模型太远）。需要 4 个模型（policy, reference, reward, value），训练复杂
- **DPO（Direct Preference Optimization）**: RLHF 的简化版，不需要训练 Reward Model。直接用偏好对 (chosen, rejected) 数据训练，将 RL 问题转化为分类 loss

关系：Pre-train → SFT → RLHF/DPO。SFT 是基础，RLHF/DPO 是进一步对齐人类偏好。DPO 是 RLHF 的更简单替代方案。

**关键点**:
- 三个阶段/方法的区别
- RLHF 需要 Reward Model，DPO 不需要
- 训练流程：Pre-train → SFT → Alignment

**评分要点**: 能说出三者区别得 60 分，能说清关系和流程得 80 分，能讨论 DPO 的 loss 公式得 100 分。

### Q2: DPO 的 loss 公式？

**标准答案**:
```
L = -log σ(β × (log π(chosen)/π_ref(chosen) - log π(rejected)/π_ref(rejected)))
```
其中 π 是当前策略模型，π_ref 是参考模型（SFT 后的模型），β 控制偏好的强度。本质上是让模型增大 chosen 的概率、降低 rejected 的概率，同时用 π_ref 约束不偏离太远。

**关键点**:
- 不需要 Reward Model
- 用 reference model 约束
- β 控制偏好强度

### Q3: In-context Learning vs Fine-tuning？

**标准答案**:
- **ICL（上下文学习）**: 在 prompt 里给几个示例，模型直接推理，不更新参数。如 few-shot prompting
- **Fine-tuning**: 用数据训练，更新模型参数

ICL 优点是零成本、即时生效；缺点是受限于 context 长度，效果不如微调稳定。Fine-tuning 效果更好但需要计算资源。

**关键点**:
- ICL 不更新参数，Fine-tuning 更新参数
- ICL 零成本但受 context 限制
- 各有适用场景

## 常见误区

1. 误以为 DPO 完全替代了 RLHF（某些场景 RLHF 仍有优势）
2. 忘记 RLHF 需要 KL 散度惩罚来防止模型退化
3. 混淆 SFT 和 Pre-training（SFT 是在预训练模型基础上用指令数据微调）

## 与其他话题的关联

- LoRA/PEFT（SFT 阶段常用 LoRA 进行参数高效微调）
- GPT（对齐技术主要用于 decoder-only 模型）
- Agent（对齐后的模型才能做好 Agent）

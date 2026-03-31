"""会话记忆管理"""

import json
import re
from collections import defaultdict
from datetime import datetime
from loguru import logger

from app.models.schemas import (
    QuestionData,
    GradingReport,
    DimensionScore,
    SessionStats,
    TopicStat,
    WeakArea,
)


class SessionMemory:
    """单个会话的记忆，包含对话历史、题目记录、评分统计。"""

    def __init__(self, session_id: str):
        self.session_id = session_id
        self.created_at = datetime.now()

        # 对话历史（直接按 Claude API messages 格式存储）
        self.messages: list[dict] = []

        # 题目记录
        self.questions_asked: list[str] = []
        self.current_question: QuestionData | None = None

        # 评分记录（topic -> [scores]）
        self.topic_scores: dict[str, list[int]] = defaultdict(list)
        self.grading_reports: list[GradingReport] = []

        # 用户偏好
        self.preferred_topic: str = "不限"
        self.difficulty: str = "medium"

    # ==================== 评分记录管理 ====================

    def add_grading_result(
        self, topic: str, overall_score: int, report: GradingReport | None = None
    ):
        self.topic_scores[topic].append(overall_score)
        if report:
            self.grading_reports.append(report)
        logger.info(
            "记录评分: session={}, topic={}, score={}, 累计答题={}",
            self.session_id,
            topic,
            overall_score,
            self.total_questions,
        )

    def parse_and_record_grading(
        self, agent_response: str, topic: str
    ) -> GradingReport | None:
        """从 Agent 响应文本中解析评分 JSON 并记录。"""
        # 策略1：从 markdown 代码块中提取
        code_block_match = re.search(r'```(?:json)?\s*(\{[\s\S]*?"overall_score"[\s\S]*?\})\s*```', agent_response)
        if code_block_match:
            json_str = code_block_match.group(1)
        else:
            # 策略2：直接找包含 overall_score 的 JSON
            json_match = re.search(r'\{[\s\S]*"overall_score"[\s\S]*\}', agent_response)
            if not json_match:
                logger.warning("未找到评分 JSON")
                return None
            json_str = json_match.group()

        try:
            data = json.loads(json_str)
            overall_score = int(data.get("overall_score", 0))

            dimensions = []
            for dim in data.get("dimensions", []):
                dimensions.append(
                    DimensionScore(
                        name=dim.get("name", ""),
                        name_en=dim.get("name_en", ""),
                        score=int(dim.get("score", 0)),
                        weight=float(dim.get("weight", 0)),
                        feedback=dim.get("feedback", ""),
                    )
                )

            report = GradingReport(
                question_id=(
                    self.current_question.question_id
                    if self.current_question
                    else "unknown"
                ),
                topic=topic,
                difficulty=(
                    self.current_question.difficulty
                    if self.current_question
                    else "medium"
                ),
                overall_score=overall_score,
                dimensions=dimensions,
                strengths=data.get("strengths", []),
                improvements=data.get("improvements", []),
                summary=data.get("summary", ""),
            )

            self.add_grading_result(topic, overall_score, report)
            return report

        except (json.JSONDecodeError, KeyError, ValueError) as e:
            logger.warning("解析评分 JSON 失败: {} | JSON 片段: {}", str(e), json_str[:200])
            return None

    # ==================== 统计与分析 ====================

    @property
    def total_questions(self) -> int:
        """已答题总数。"""
        return sum(len(scores) for scores in self.topic_scores.values())

    def get_stats(self) -> SessionStats:
        """获取完整的会话统计。"""
        topic_stats = []
        all_scores = []

        for topic, scores in self.topic_scores.items():
            avg = sum(scores) / len(scores) if scores else 0
            topic_stats.append(
                TopicStat(
                    topic=topic,
                    total_questions=len(scores),
                    average_score=round(avg, 1),
                    scores=scores,
                )
            )
            all_scores.extend(scores)

        topic_stats.sort(key=lambda x: x.average_score)

        weak = [ts.topic for ts in topic_stats if ts.average_score < 60]
        strong = [ts.topic for ts in topic_stats if ts.average_score >= 80]

        return SessionStats(
            session_id=self.session_id,
            total_questions=self.total_questions,
            answered_questions=self.total_questions,
            average_score=(
                round(sum(all_scores) / len(all_scores), 1) if all_scores else 0
            ),
            topic_stats=topic_stats,
            weak_areas=self.get_weak_areas(),
            strong_areas=strong,
        )

    def get_weak_areas(self, top_n: int = 3) -> list[WeakArea]:
        """获取薄弱领域（平均分最低的 top_n 个话题）。"""
        if not self.topic_scores:
            return []

        scored_topics = []
        for topic, scores in self.topic_scores.items():
            if scores:
                avg = sum(scores) / len(scores)
                scored_topics.append((topic, avg, len(scores)))

        scored_topics.sort(key=lambda x: x[1])

        weak_areas = []
        for topic, avg_score, times in scored_topics[:top_n]:
            suggestion = ""
            if avg_score < 40:
                suggestion = f"需要重点学习{topic}的核心概念，建议从基础开始复习"
            elif avg_score < 60:
                suggestion = f"对{topic}有基本理解，但需要补充技术细节和公式推导"
            elif avg_score < 80:
                suggestion = f"{topic}回答良好，可以通过深入学习拓展知识来进一步提分"

            weak_areas.append(
                WeakArea(
                    topic=topic,
                    average_score=round(avg_score, 1),
                    times_tested=times,
                    suggestion=suggestion,
                )
            )

        return weak_areas

    def get_history_summary(self) -> str:
        """生成对话历史的紧凑摘要，注入 system prompt。"""
        if self.total_questions == 0:
            return "暂无答题记录"

        parts = [f"已答{self.total_questions}题"]

        weak = self.get_weak_areas(top_n=3)
        if weak:
            weak_str = ", ".join(
                f"{w.topic}(均分{w.average_score})"
                for w in weak
                if w.average_score < 70
            )
            if weak_str:
                parts.append(f"薄弱领域: {weak_str}")

        strong = [
            topic
            for topic, scores in self.topic_scores.items()
            if scores and sum(scores) / len(scores) >= 80
        ]
        if strong:
            parts.append(f"擅长: {', '.join(strong)}")

        asked_topics = list(self.topic_scores.keys())
        if asked_topics:
            parts.append(f"已出过的话题: {', '.join(asked_topics)}")

        return "。".join(parts)


# ==================== 会话存储容器 ====================


class SessionStore:
    """
    会话存储（内存 dict 实现）+ TTL 自动清理。

    每次 get / create 时惰性检查过期会话并清除，
    避免长期运行导致内存无限增长。
    """

    SESSION_TTL_SECONDS = 2 * 60 * 60  # 2 小时过期
    MAX_SESSIONS = 100

    def __init__(self):
        self._sessions: dict[str, SessionMemory] = {}

    def _cleanup(self):
        """清理过期会话。"""
        now = datetime.now()
        expired = [
            sid for sid, s in self._sessions.items()
            if (now - s.created_at).total_seconds() > self.SESSION_TTL_SECONDS
        ]
        for sid in expired:
            del self._sessions[sid]
        if expired:
            logger.info("清理 {} 个过期会话, 剩余 {} 个", len(expired), len(self._sessions))

        if len(self._sessions) > self.MAX_SESSIONS:
            sorted_sessions = sorted(self._sessions.items(), key=lambda x: x[1].created_at)
            to_remove = len(self._sessions) - self.MAX_SESSIONS
            for sid, _ in sorted_sessions[:to_remove]:
                del self._sessions[sid]
            logger.info("超出上限，额外清理 {} 个最旧会话", to_remove)

    def create(self, session_id: str) -> SessionMemory:
        """创建新会话。"""
        self._cleanup()
        session = SessionMemory(session_id)
        self._sessions[session_id] = session
        logger.info("创建会话: {} (当前共 {} 个)", session_id, len(self._sessions))
        return session

    def get(self, session_id: str) -> SessionMemory | None:
        """获取会话，不存在返回 None。"""
        self._cleanup()
        return self._sessions.get(session_id)

    def get_or_create(self, session_id: str) -> SessionMemory:
        """获取或创建会话。"""
        self._cleanup()
        if session_id not in self._sessions:
            return self.create(session_id)
        return self._sessions[session_id]

    def delete(self, session_id: str) -> bool:
        """删除会话。"""
        if session_id in self._sessions:
            del self._sessions[session_id]
            return True
        return False

    def list_sessions(self) -> list[str]:
        """列出所有会话 ID。"""
        return list(self._sessions.keys())

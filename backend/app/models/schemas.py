"""Pydantic 数据模型"""

from datetime import datetime
from pydantic import BaseModel, Field


# ==================== API 请求/响应 ====================


class SessionCreateResponse(BaseModel):
    session_id: str
    created_at: str


class ChatRequest(BaseModel):
    session_id: str
    message: str


class ChatResponse(BaseModel):
    response: str
    question_generated: "QuestionData | None" = None
    grading_report: "GradingReport | None" = None


# ==================== 核心数据模型 ====================


class QuestionData(BaseModel):
    question_id: str
    topic: str
    difficulty: str = Field(description="easy / medium / hard")
    question_text: str
    key_points: list[str] = Field(default_factory=list, description="期望回答要点")
    reference_answer: str = Field(default="", description="参考答案（来自知识库）")


class DimensionScore(BaseModel):
    name: str
    name_en: str
    score: int = Field(ge=0, le=100)
    weight: float
    feedback: str


class GradingReport(BaseModel):
    question_id: str
    topic: str
    difficulty: str
    overall_score: int = Field(ge=0, le=100)
    dimensions: list[DimensionScore]
    strengths: list[str] = Field(default_factory=list, description="回答优点")
    improvements: list[str] = Field(default_factory=list, description="改进建议")
    summary: str = Field(default="", description="一句话总评")


# ==================== 统计数据 ====================


class TopicStat(BaseModel):
    topic: str
    total_questions: int
    average_score: float
    scores: list[int]


class WeakArea(BaseModel):
    topic: str
    average_score: float
    times_tested: int
    suggestion: str = ""


class SessionStats(BaseModel):
    session_id: str
    total_questions: int
    answered_questions: int
    average_score: float
    topic_stats: list[TopicStat] = Field(default_factory=list)
    weak_areas: list[WeakArea] = Field(default_factory=list)
    strong_areas: list[str] = Field(default_factory=list)


# ==================== RAG 相关 ====================


class RetrievedChunk(BaseModel):
    content: str
    metadata: dict = Field(default_factory=dict)
    relevance_score: float = 0.0

/** 前后端共享的 TypeScript 类型定义 */

export interface SessionCreateResponse {
  session_id: string;
  created_at: string;
}

export interface ChatResponse {
  response: string;
  grading_report: GradingReport | null;
}

export interface DimensionScore {
  name: string;
  name_en: string;
  score: number;
  weight: number;
  feedback: string;
}

export interface GradingReport {
  question_id: string;
  topic: string;
  difficulty: string;
  overall_score: number;
  dimensions: DimensionScore[];
  strengths: string[];
  improvements: string[];
  summary: string;
}

export interface TopicStat {
  topic: string;
  total_questions: number;
  average_score: number;
  scores: number[];
}

export interface WeakArea {
  topic: string;
  average_score: number;
  times_tested: number;
  suggestion: string;
}

export interface SessionStats {
  session_id: string;
  total_questions: number;
  answered_questions: number;
  average_score: number;
  topic_stats: TopicStat[];
  weak_areas: WeakArea[];
  strong_areas: string[];
}

export interface Topic {
  id: string;
  name: string;
  description: string;
}

export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
  gradingReport?: GradingReport | null;
  toolCalls?: string[];
}

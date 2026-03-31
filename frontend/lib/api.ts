/** 后端 API 封装 */

import type {
  SessionCreateResponse,
  ChatResponse,
  SessionStats,
  GradingReport,
  Topic,
} from "./types";

const API_BASE = "/api";

async function request<T>(
  path: string,
  options?: RequestInit,
  timeoutMs = 120000
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`${API_BASE}${path}`, {
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      ...options,
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`API ${res.status}: ${text}`);
    }
    return res.json();
  } finally {
    clearTimeout(timer);
  }
}

export async function createSession(): Promise<SessionCreateResponse> {
  return request("/session/new", { method: "POST" });
}

export async function sendMessage(
  sessionId: string,
  message: string
): Promise<ChatResponse> {
  // 评分可能需要 30-60 秒，给 2 分钟超时
  return request(
    "/chat",
    {
      method: "POST",
      body: JSON.stringify({ session_id: sessionId, message }),
    },
    120000
  );
}

/**
 * 流式发送消息（SSE），逐 token 回调
 */
export async function sendMessageStream(
  sessionId: string,
  message: string,
  onToken: (token: string) => void,
  onToolStart?: (tool: string, status: string) => void,
  onToolEnd?: (tool: string) => void,
  onError?: (error: string) => void
): Promise<{ content: string; grading_report?: any }> {
  const res = await fetch(`${API_BASE}/chat/stream`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ session_id: sessionId, message }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`API ${res.status}: ${text}`);
  }

  const reader = res.body!.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let finalContent = "";
  let gradingReport: any = null;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() || "";

    for (const line of lines) {
      if (!line.startsWith("data: ")) continue;
      const jsonStr = line.slice(6).trim();
      if (!jsonStr) continue;

      try {
        const data = JSON.parse(jsonStr);
        switch (data.type) {
          case "token":
            onToken(data.content);
            break;
          case "tool_start":
            onToolStart?.(data.tool, data.status);
            break;
          case "tool_end":
            onToolEnd?.(data.tool);
            break;
          case "done":
            finalContent = data.content;
            gradingReport = data.grading_report || null;
            break;
          case "error":
            onError?.(data.content);
            break;
        }
      } catch {
        // ignore malformed JSON
      }
    }
  }

  return { content: finalContent, grading_report: gradingReport };
}

export async function getSessionStats(
  sessionId: string
): Promise<SessionStats> {
  return request(`/session/${sessionId}/stats`);
}

export async function getSessionReport(sessionId: string): Promise<{
  latest_report: GradingReport | null;
  total_reports: number;
  reports: GradingReport[];
}> {
  return request(`/session/${sessionId}/report`);
}

export async function getTopics(): Promise<{ topics: Topic[] }> {
  return request("/topics");
}

export async function updateSessionSettings(
  sessionId: string,
  settings: { preferred_topic?: string; difficulty?: string }
): Promise<void> {
  return request(`/session/${sessionId}/settings`, {
    method: "POST",
    body: JSON.stringify(settings),
  });
}

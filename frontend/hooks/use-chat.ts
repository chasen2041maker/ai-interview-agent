"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import type { Message } from "@/lib/types";
import { sendMessageStream, createSession } from "@/lib/api";

interface SessionInfo {
  id: string;
  title: string;
  createdAt: string;
}

const SESSIONS_KEY = "quiz_agent_sessions";
const MSGS_PREFIX = "quiz_agent_msgs_";

function saveSessions(sessions: SessionInfo[]) {
  sessionStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
}

function loadMessages(sessionId: string): Message[] {
  try {
    const raw = sessionStorage.getItem(MSGS_PREFIX + sessionId);
    if (!raw) return [];
    return JSON.parse(raw).map((m: any) => ({
      ...m,
      timestamp: new Date(m.timestamp),
    }));
  } catch {
    return [];
  }
}

function saveMessages(sessionId: string, messages: Message[]) {
  sessionStorage.setItem(MSGS_PREFIX + sessionId, JSON.stringify(messages));
}

export function useChat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sessions, setSessions] = useState<SessionInfo[]>([]);
  const msgCounter = useRef(0);

  // 启动时清空旧会话缓存（后端内存已丢失，旧会话无法恢复）
  useEffect(() => {
    sessionStorage.removeItem(SESSIONS_KEY);
    // 清理所有旧消息缓存
    const keysToRemove: string[] = [];
    for (let i = 0; i < sessionStorage.length; i++) {
      const key = sessionStorage.key(i);
      if (key && key.startsWith(MSGS_PREFIX)) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach((k) => sessionStorage.removeItem(k));
  }, []);

  // messages 变化时自动保存
  useEffect(() => {
    if (sessionId && messages.length > 0) {
      saveMessages(sessionId, messages);
      // 更新会话标题（用第一条用户消息）
      setSessions((prev) => {
        const updated = prev.map((s) => {
          if (s.id === sessionId && s.title === "新会话") {
            const firstUserMsg = messages.find((m) => m.role === "user");
            if (firstUserMsg) {
              return { ...s, title: firstUserMsg.content.slice(0, 30) };
            }
          }
          return s;
        });
        saveSessions(updated);
        return updated;
      });
    }
  }, [messages, sessionId]);

  const initSession = useCallback(async () => {
    try {
      const res = await createSession();
      const newSession: SessionInfo = {
        id: res.session_id,
        title: "新会话",
        createdAt: res.created_at,
      };
      setSessionId(res.session_id);
      setMessages([]);
      setError(null);
      setSessions((prev) => {
        const updated = [newSession, ...prev];
        saveSessions(updated);
        return updated;
      });
      return res.session_id;
    } catch {
      setError("无法创建会话，请检查后端是否启动");
      return null;
    }
  }, []);

  const switchSession = useCallback(
    (targetId: string) => {
      if (targetId === sessionId) return;
      // 保存当前会话消息
      if (sessionId) {
        saveMessages(sessionId, messages);
      }
      // 加载目标会话消息
      const loaded = loadMessages(targetId);
      setSessionId(targetId);
      setMessages(loaded);
      setError(null);
      msgCounter.current = loaded.length;
    },
    [sessionId, messages]
  );

  const send = useCallback(
    async (content: string) => {
      if (!content.trim() || isLoading) return;

      let sid = sessionId;
      if (!sid) {
        sid = await initSession();
        if (!sid) return;
      }

      const userMsg: Message = {
        id: `msg_${++msgCounter.current}`,
        role: "user",
        content: content.trim(),
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, userMsg]);
      setIsLoading(true);
      setError(null);

      // 创建占位 assistant 消息，流式追加内容
      const assistantId = `msg_${++msgCounter.current}`;
      const collectedTools: string[] = [];
      setMessages((prev) => [
        ...prev,
        { id: assistantId, role: "assistant", content: "", timestamp: new Date() },
      ]);

      try {
        const result = await sendMessageStream(
          sid,
          content.trim(),
          // onToken: 逐 token 追加到 assistant 消息
          (token) => {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId ? { ...m, content: m.content + token } : m
              )
            );
          },
          // onToolStart: 收集工具名并实时更新到消息
          (tool) => {
            if (!collectedTools.includes(tool)) {
              collectedTools.push(tool);
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId ? { ...m, toolCalls: [...collectedTools] } : m
                )
              );
            }
          },
          // onToolEnd
          undefined,
          // onError
          (err) => setError(err)
        );

        // 流结束后，更新最终内容和评分报告
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? { ...m, content: result.content, gradingReport: result.grading_report, toolCalls: [...collectedTools] }
              : m
          )
        );
      } catch (e: any) {
        // 如果后端返回 404（session 过期/不存在），自动创建新 session 重试
        if (e.message && e.message.includes("404")) {
          const newSid = await initSession();
          if (newSid) {
            setError("会话已过期，已自动创建新会话，请重新发送");
          } else {
            setError("会话过期且无法创建新会话，请检查后端");
          }
        } else {
          setError(e.message || "发送失败，请重试");
        }
        // 移除空的占位消息
        setMessages((prev) => prev.filter((m) => m.id !== assistantId || m.content));
      } finally {
        setIsLoading(false);
      }
    },
    [sessionId, isLoading, initSession]
  );

  const reset = useCallback(async () => {
    // 保存当前会话
    if (sessionId) {
      saveMessages(sessionId, messages);
    }
    setMessages([]);
    setSessionId(null);
    setError(null);
    await initSession();
  }, [initSession, sessionId, messages]);

  return {
    messages,
    isLoading,
    sessionId,
    error,
    sessions,
    send,
    reset,
    initSession,
    switchSession,
  };
}

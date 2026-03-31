"use client";

import { useState, useEffect, useCallback } from "react";
import type { SessionStats, Topic } from "@/lib/types";
import { getSessionStats, getTopics, updateSessionSettings } from "@/lib/api";

export function useSession(sessionId: string | null) {
  const [stats, setStats] = useState<SessionStats | null>(null);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [selectedTopic, setSelectedTopic] = useState<string>("不限");
  const [difficulty, setDifficulty] = useState<string>("medium");

  useEffect(() => {
    getTopics()
      .then((res) => setTopics(res.topics))
      .catch(() => {});
  }, []);

  const refreshStats = useCallback(async () => {
    if (!sessionId) return;
    try {
      const s = await getSessionStats(sessionId);
      setStats(s);
    } catch (e) {
      console.error("刷新统计失败:", e);
    }
  }, [sessionId]);

  const updateSettings = useCallback(
    async (topic: string, diff: string) => {
      setSelectedTopic(topic);
      setDifficulty(diff);
      if (sessionId) {
        await updateSessionSettings(sessionId, {
          preferred_topic: topic,
          difficulty: diff,
        }).catch(() => {});
      }
    },
    [sessionId]
  );

  return {
    stats,
    topics,
    selectedTopic,
    difficulty,
    refreshStats,
    updateSettings,
  };
}

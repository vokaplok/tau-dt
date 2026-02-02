import { Session, QuestionExchange, VideoAnalysis, AnalysisStatus } from '../types';

const SESSIONS_KEY = 'tau_sessions';
const CURRENT_SESSION_KEY = 'tau_current_session';
const VIDEO_STORAGE_KEY = 'tau_videos'; // Separate storage for large video data

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
}

// ============ Video Storage (separate from sessions due to size) ============

export function storeVideoData(sessionId: string, base64Video: string): void {
  try {
    const videos = getVideoStorage();
    videos[sessionId] = base64Video;
    localStorage.setItem(VIDEO_STORAGE_KEY, JSON.stringify(videos));
  } catch (e) {
    console.error('Failed to store video (likely quota exceeded):', e);
  }
}

export function getVideoData(sessionId: string): string | null {
  const videos = getVideoStorage();
  return videos[sessionId] || null;
}

function getVideoStorage(): Record<string, string> {
  try {
    const data = localStorage.getItem(VIDEO_STORAGE_KEY);
    return data ? JSON.parse(data) : {};
  } catch {
    return {};
  }
}

export function deleteVideoData(sessionId: string): void {
  const videos = getVideoStorage();
  delete videos[sessionId];
  localStorage.setItem(VIDEO_STORAGE_KEY, JSON.stringify(videos));
}

// ============ Sessions DB ============

export function getSessions(): Session[] {
  try {
    const data = localStorage.getItem(SESSIONS_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

function saveSessions(sessions: Session[]): void {
  localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
}

export function getSessionById(id: string): Session | null {
  const sessions = getSessions();
  return sessions.find((s) => s.id === id) || null;
}

export function updateSession(sessionId: string, updates: Partial<Session>): void {
  const sessions = getSessions();
  const index = sessions.findIndex((s) => s.id === sessionId);
  if (index !== -1) {
    sessions[index] = { ...sessions[index], ...updates };
    saveSessions(sessions);
  }
}

export function getRecentSessions(limit: number = 10): Session[] {
  return getSessions()
    .filter((s) => s.exchanges.length > 0 || s.type === 'video')
    .sort((a, b) => b.startedAt - a.startedAt)
    .slice(0, limit);
}

export function getFailedVideoSessions(): Session[] {
  return getSessions()
    .filter((s) => s.type === 'video' && s.analysisStatus === 'failed')
    .sort((a, b) => b.startedAt - a.startedAt);
}

// ============ Current Session ============

export function createSession(type: 'text' | 'video' = 'text'): Session {
  const session: Session = {
    id: generateId(),
    type,
    startedAt: Date.now(),
    exchanges: [],
    feedbackGiven: false,
    analysisStatus: type === 'video' ? 'pending' : undefined,
  };

  localStorage.setItem(CURRENT_SESSION_KEY, JSON.stringify(session));
  return session;
}

export function getCurrentSession(): Session | null {
  try {
    const data = localStorage.getItem(CURRENT_SESSION_KEY);
    return data ? JSON.parse(data) : null;
  } catch {
    return null;
  }
}

export function updateCurrentSession(updates: Partial<Session>): void {
  const session = getCurrentSession();
  if (!session) return;

  const updated = { ...session, ...updates };
  localStorage.setItem(CURRENT_SESSION_KEY, JSON.stringify(updated));
}

export function setInitialPrompt(prompt: string): void {
  updateCurrentSession({ initialPrompt: prompt });
}

export function addQuestionToSession(question: string): void {
  const session = getCurrentSession();
  if (!session) return;

  const exchange: QuestionExchange = {
    question,
    timestamp: Date.now(),
  };

  session.exchanges.push(exchange);
  localStorage.setItem(CURRENT_SESSION_KEY, JSON.stringify(session));
}

export function rateLastQuestion(rating: number): void {
  const session = getCurrentSession();
  if (!session || session.exchanges.length === 0) return;

  session.exchanges[session.exchanges.length - 1].rating = rating;
  localStorage.setItem(CURRENT_SESSION_KEY, JSON.stringify(session));
}

export function setVideoAnalysis(analysis: VideoAnalysis): void {
  updateCurrentSession({
    videoAnalysis: analysis,
    analysisStatus: 'completed'
  });
}

export function setAnalysisStatus(status: AnalysisStatus, error?: string): void {
  updateCurrentSession({
    analysisStatus: status,
    analysisError: error
  });
}

export function endSession(): void {
  const session = getCurrentSession();
  if (!session) return;

  if (session.exchanges.length > 0 || session.type === 'video') {
    const sessions = getSessions();
    sessions.push(session);
    saveSessions(sessions);
  }

  localStorage.removeItem(CURRENT_SESSION_KEY);
}

export function saveCurrentSessionNow(): string | null {
  const session = getCurrentSession();
  if (!session) return null;

  const sessions = getSessions();
  const existingIndex = sessions.findIndex((s) => s.id === session.id);

  if (existingIndex !== -1) {
    sessions[existingIndex] = session;
  } else {
    sessions.push(session);
  }

  saveSessions(sessions);
  return session.id;
}

// ============ Feedback ============

export function getSessionNeedingFeedback(): Session | null {
  const sessions = getSessions();
  const now = Date.now();
  const SIX_HOURS = 6 * 60 * 60 * 1000;
  const TWENTY_FOUR_HOURS = 24 * 60 * 60 * 1000;

  for (const session of sessions) {
    if (session.feedbackGiven) continue;
    if (session.exchanges.length === 0 && !session.videoAnalysis) continue;

    const elapsed = now - session.startedAt;

    if (elapsed >= SIX_HOURS && elapsed <= TWENTY_FOUR_HOURS) {
      return session;
    }
  }

  return null;
}

export function saveFeedback(
  sessionId: string,
  rating: 'yes' | 'somewhat' | 'no' | 'dont_remember',
  freeText?: string
): void {
  const sessions = getSessions();
  const session = sessions.find((s) => s.id === sessionId);

  if (session) {
    session.feedbackGiven = true;
    session.feedback = {
      rating,
      freeText,
      submittedAt: Date.now(),
    };
    saveSessions(sessions);
  }
}

// ============ Analytics ============

export function getInteractionCount(): number {
  const session = getCurrentSession();
  return session ? session.exchanges.length : 0;
}

export function getAverageRatings(): { count: number; average: number } {
  const sessions = getSessions();
  let total = 0;
  let count = 0;

  for (const session of sessions) {
    for (const exchange of session.exchanges) {
      if (exchange.rating) {
        total += exchange.rating;
        count++;
      }
    }
  }

  return {
    count,
    average: count > 0 ? total / count : 0,
  };
}

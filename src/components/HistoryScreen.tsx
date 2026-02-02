import { Session } from '../types';

interface HistoryScreenProps {
  sessions: Session[];
  onSelectSession: (session: Session) => void;
  onReanalyze: (session: Session) => void;
  onRevealInFinder: (session: Session) => void;
  onBack: () => void;
}

export function HistoryScreen({
  sessions,
  onSelectSession,
  onReanalyze,
  onRevealInFinder,
  onBack,
}: HistoryScreenProps) {
  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffDays = Math.floor(
      (now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24)
    );

    if (diffDays === 0) {
      return `Today ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    }
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;

    return date.toLocaleDateString();
  };

  const getSessionPreview = (session: Session): string => {
    if (session.initialPrompt) {
      return session.initialPrompt.length > 80
        ? session.initialPrompt.substring(0, 80) + '...'
        : session.initialPrompt;
    }
    if (session.type === 'video') {
      if (session.analysisStatus === 'failed') {
        return 'Video journal (analysis failed)';
      }
      if (session.analysisStatus === 'completed' && session.videoAnalysis) {
        return session.videoAnalysis.overallSummary.substring(0, 80) + '...';
      }
      return 'Video journal entry';
    }
    return 'Session';
  };

  const getSessionStats = (session: Session): string => {
    const parts: string[] = [];

    if (session.exchanges.length > 0) {
      parts.push(`${session.exchanges.length} questions`);
    }

    const ratings = session.exchanges.filter((e) => e.rating);
    if (ratings.length > 0) {
      const avg = ratings.reduce((a, e) => a + (e.rating || 0), 0) / ratings.length;
      parts.push(`avg: ${avg.toFixed(1)}`);
    }

    if (session.type === 'video') {
      if (session.analysisStatus === 'failed') {
        parts.push('failed');
      } else if (session.analysisStatus === 'completed') {
        parts.push('analyzed');
      }
    }

    return parts.join(' · ');
  };

  const getStatusBadge = (session: Session) => {
    if (session.type === 'video') {
      if (session.analysisStatus === 'failed') {
        return <span className="status-badge failed">Failed</span>;
      }
      if (session.analysisStatus === 'analyzing') {
        return <span className="status-badge analyzing">Analyzing</span>;
      }
    }
    return null;
  };

  return (
    <div className="history-container">
      <h2 className="history-title">History</h2>

      {sessions.length === 0 ? (
        <p className="history-empty">No sessions yet</p>
      ) : (
        <div className="history-list">
          {sessions.map((session) => (
            <div key={session.id} className="history-item-wrapper">
              <button
                className="history-item"
                onClick={() => onSelectSession(session)}
                type="button"
              >
                <div className="history-item-header">
                  <span className="history-date">{formatDate(session.startedAt)}</span>
                  <div className="history-item-badges">
                    {getStatusBadge(session)}
                    <span className="history-type">
                      {session.type === 'video' ? '🎥' : '💭'}
                    </span>
                  </div>
                </div>
                <p className="history-preview">{getSessionPreview(session)}</p>
                <p className="history-stats">{getSessionStats(session)}</p>
              </button>

              {session.type === 'video' && (
                <div className="history-item-actions">
                  {session.analysisStatus === 'failed' && (
                    <button
                      className="reanalyze-button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onReanalyze(session);
                      }}
                      type="button"
                    >
                      Re-analyze
                    </button>
                  )}
                  {session.videoStoredOnServer && (
                    <button
                      className="finder-button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRevealInFinder(session);
                      }}
                      type="button"
                      title="Open video file in Finder"
                    >
                      Open in Finder
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <button className="back-link" onClick={onBack} type="button">
        Back
      </button>
    </div>
  );
}

import { useState, useRef, useEffect } from 'react';
import { Session } from '../types';

interface HomeScreenProps {
  sessions: Session[];
  onTextSubmit: (text: string) => void;
  onVoiceStart: () => void;
  onVideoStart: () => void;
  onSelectSession: (session: Session) => void;
  onReanalyze: (session: Session) => void;
  onRevealInFinder: (session: Session) => void;
  onSettingsClick: () => void;
  isLoading: boolean;
}

export function HomeScreen({
  sessions,
  onTextSubmit,
  onVoiceStart,
  onVideoStart,
  onSelectSession,
  onReanalyze,
  onRevealInFinder,
  onSettingsClick,
  isLoading,
}: HomeScreenProps) {
  const [inputText, setInputText] = useState('');
  const [isListening, setIsListening] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    // Setup speech recognition
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const SpeechRecognitionAPI = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (SpeechRecognitionAPI) {
      const recognition = new SpeechRecognitionAPI();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      recognition.onresult = (event: any) => {
        let transcript = '';
        for (let i = 0; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript;
        }
        setInputText(transcript);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognition.onerror = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
    };
  }, []);

  const handleVoiceToggle = () => {
    if (!recognitionRef.current) {
      onVoiceStart();
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      setInputText('');
      recognitionRef.current.start();
      setIsListening(true);
    }
  };

  const handleSubmit = () => {
    const text = inputText.trim();
    if (!text || isLoading) return;
    onTextSubmit(text);
    setInputText('');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffDays = Math.floor(
      (now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24)
    );

    if (diffDays === 0) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  const getSessionPreview = (session: Session): string => {
    if (session.initialPrompt) {
      return session.initialPrompt.length > 50
        ? session.initialPrompt.substring(0, 50) + '...'
        : session.initialPrompt;
    }
    if (session.type === 'video') {
      if (session.analysisStatus === 'failed') return 'Analysis failed';
      if (session.videoAnalysis?.overallSummary) {
        return session.videoAnalysis.overallSummary.substring(0, 50) + '...';
      }
      return 'Video journal';
    }
    return 'Session';
  };

  // Get emoji summary based on detected emotions
  const getEmotionEmojis = (session: Session): string => {
    if (session.type !== 'video' || !session.videoAnalysis) return '';

    const summary = session.videoAnalysis.overallSummary.toLowerCase();
    const emojis: string[] = [];

    // Map emotions to emojis
    if (summary.includes('anxiety') || summary.includes('anxious')) emojis.push('😰');
    if (summary.includes('fear')) emojis.push('😨');
    if (summary.includes('sad') || summary.includes('sadness')) emojis.push('😢');
    if (summary.includes('anger') || summary.includes('angry')) emojis.push('😠');
    if (summary.includes('joy') || summary.includes('happy')) emojis.push('😊');
    if (summary.includes('surprise')) emojis.push('😮');
    if (summary.includes('contempt')) emojis.push('😒');
    if (summary.includes('disgust')) emojis.push('🤢');
    if (summary.includes('confusion') || summary.includes('confused')) emojis.push('😕');
    if (summary.includes('stress')) emojis.push('😫');
    if (summary.includes('calm') || summary.includes('peace')) emojis.push('😌');
    if (summary.includes('interest') || summary.includes('curious')) emojis.push('🤔');
    if (summary.includes('determination') || summary.includes('focus')) emojis.push('💪');
    if (summary.includes('love') || summary.includes('affection')) emojis.push('❤️');
    if (summary.includes('hope')) emojis.push('🌟');

    // If no specific emotions detected, use a neutral emoji
    if (emojis.length === 0) emojis.push('📊');

    return emojis.slice(0, 3).join(' ');
  };

  return (
    <div className="home-screen">
      {/* Input Section at top - ChatGPT/Claude style */}
      <div className="home-input-section">
        <div className="home-input-container">
          <textarea
            ref={inputRef}
            className="home-input"
            placeholder="What is on your mind?"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={1}
            disabled={isLoading}
          />

          <div className="home-input-actions">
            <button
              className={`home-input-btn voice ${isListening ? 'listening' : ''}`}
              onClick={handleVoiceToggle}
              type="button"
              title="Voice input"
              disabled={isLoading}
            >
              🎤
            </button>

            <button
              className="home-input-btn video"
              onClick={onVideoStart}
              type="button"
              title="Record video"
              disabled={isLoading}
            >
              🎥
            </button>

            <button
              className="home-input-btn send"
              onClick={handleSubmit}
              type="button"
              title="Send"
              disabled={!inputText.trim() || isLoading}
            >
              {isLoading ? '...' : '→'}
            </button>
          </div>
        </div>
      </div>

      {/* History Section below input */}
      <div className="home-history-section">
        {sessions.length === 0 ? (
          <div className="home-empty">
            <p className="home-empty-subtitle">
              Your conversations will appear here
            </p>
          </div>
        ) : (
          <div className="home-sessions">
            {sessions.map((session) => (
              <div key={session.id} className="home-session-item">
                <button
                  className="home-session-content"
                  onClick={() => onSelectSession(session)}
                  type="button"
                >
                  <div className="home-session-icon">
                    {session.type === 'video' ? '🎥' : '💭'}
                  </div>
                  <div className="home-session-info">
                    <span className="home-session-preview">
                      {getSessionPreview(session)}
                    </span>
                    <span className="home-session-meta">
                      {formatDate(session.startedAt)}
                      {session.type === 'video' && session.analysisStatus === 'failed' && (
                        <span className="home-session-failed"> · Failed</span>
                      )}
                    </span>
                  </div>
                  {session.type === 'video' && session.videoAnalysis && (
                    <span className="home-session-emojis">{getEmotionEmojis(session)}</span>
                  )}
                </button>

                {session.type === 'video' && (
                  <div className="home-session-actions">
                    {session.analysisStatus === 'failed' && (
                      <button
                        className="home-action-btn retry"
                        onClick={() => onReanalyze(session)}
                        type="button"
                        title="Retry analysis"
                      >
                        ↻
                      </button>
                    )}
                    {session.videoStoredOnServer && (
                      <button
                        className="home-action-btn finder"
                        onClick={() => onRevealInFinder(session)}
                        type="button"
                        title="Open in Finder"
                      >
                        📁
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Settings at bottom */}
      <button
        className="home-settings-btn"
        onClick={onSettingsClick}
        type="button"
      >
        Settings
      </button>
    </div>
  );
}

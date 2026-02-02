import { useState } from 'react';
import { VideoAnalysis } from '../types';

interface VideoAnalysisScreenProps {
  analysis: VideoAnalysis;
  isLoading: boolean;
  progress?: string;
  error?: string | null;
  rawData?: string;
  onDone: () => void;
  onAskQuestion: (question: string) => void;
}

export function VideoAnalysisScreen({
  analysis,
  isLoading,
  progress,
  error,
  rawData,
  onDone,
  onAskQuestion,
}: VideoAnalysisScreenProps) {
  const [showDevPopup, setShowDevPopup] = useState(false);

  if (isLoading) {
    return (
      <div className="analysis-container">
        <p className="analysis-loading">Analyzing with Hume AI...</p>
        <div className="analysis-progress">
          <span className="progress-status">{progress || 'Starting...'}</span>
        </div>
        <div className="analysis-steps">
          <span>• Facial expressions (48 dimensions)</span>
          <span>• Voice prosody & stress patterns</span>
          <span>• Emotional arc over time</span>
        </div>
        <p className="analysis-timeout-note">This may take up to 3 minutes</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="analysis-container">
        <div className="analysis-error">
          <p className="error-title">Analysis Failed</p>
          <p className="error-text">{error}</p>
        </div>
        <button className="done-button" onClick={onDone} type="button">
          Back to Home
        </button>
      </div>
    );
  }

  const hasContent = analysis.overallSummary || analysis.insights.length > 0;

  if (!hasContent) {
    return (
      <div className="analysis-container">
        <p className="analysis-empty">No analysis data available</p>
        <button className="done-button" onClick={onDone} type="button">
          Done
        </button>
      </div>
    );
  }

  return (
    <div className="analysis-container">
      {/* Developer Popup */}
      {showDevPopup && rawData && (
        <div className="dev-popup-overlay" onClick={() => setShowDevPopup(false)}>
          <div className="dev-popup" onClick={(e) => e.stopPropagation()}>
            <div className="dev-popup-header">
              <span>Developer: Raw Analysis Data</span>
              <button onClick={() => setShowDevPopup(false)}>&times;</button>
            </div>
            <pre className="dev-popup-content">{rawData}</pre>
          </div>
        </div>
      )}

      <div className="analysis-header">
        <h2>Analysis Complete</h2>
        {rawData && (
          <button
            className="dev-toggle"
            onClick={() => setShowDevPopup(true)}
            type="button"
          >
            [DEV]
          </button>
        )}
      </div>

      {analysis.overallSummary && (
        <div className="analysis-section">
          <h3>Summary</h3>
          <p>{analysis.overallSummary}</p>
        </div>
      )}

      {analysis.emotionalArc && (
        <div className="analysis-section">
          <h3>Emotional Journey</h3>
          <p>{analysis.emotionalArc}</p>
        </div>
      )}

      {analysis.insights.length > 0 && (
        <div className="analysis-section">
          <h3>Insights</h3>
          <ul className="insights-list">
            {analysis.insights.map((insight, i) => (
              <li key={i}>{insight}</li>
            ))}
          </ul>
        </div>
      )}

      {analysis.voicePatterns && analysis.voicePatterns.tone && (
        <div className="analysis-section">
          <h3>Voice Patterns</h3>
          <p>Pace: {analysis.voicePatterns.pace}</p>
          <p>Tone: {analysis.voicePatterns.tone}</p>
          {analysis.voicePatterns.stressIndicators.length > 0 && (
            <p>
              Stress indicators:{' '}
              {analysis.voicePatterns.stressIndicators.join(', ')}
            </p>
          )}
        </div>
      )}

      {analysis.suggestedQuestions.length > 0 && (
        <div className="analysis-section">
          <h3>Questions to Explore</h3>
          <div className="suggested-questions">
            {analysis.suggestedQuestions.map((question, i) => (
              <button
                key={i}
                className="suggested-question"
                onClick={() => onAskQuestion(question)}
                type="button"
              >
                {question}
              </button>
            ))}
          </div>
        </div>
      )}

      <button className="done-button" onClick={onDone} type="button">
        Done
      </button>
    </div>
  );
}

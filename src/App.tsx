import { useState, useEffect } from 'react';
import { Screen, Session, VideoAnalysis } from './types';
import { HomeScreen } from './components/HomeScreen';
import { InputScreen } from './components/InputScreen';
import { QuestionDisplay } from './components/QuestionDisplay';
import { SafetyScreen } from './components/SafetyScreen';
import { FeedbackPrompt } from './components/FeedbackPrompt';
import { SettingsScreen } from './components/SettingsScreen';
import { VideoRecordScreen } from './components/VideoRecordScreen';
import { VideoAnalysisScreen } from './components/VideoAnalysisScreen';
import { HistoryScreen } from './components/HistoryScreen';
import { detectCrisis } from './safety/detector';
import {
  initClient,
  hasApiKey,
  generateQuestion,
  generateFollowUp,
  clearConversation,
} from './ai/client';
import {
  initHumeClient,
  hasHumeApiKey,
  analyzeVideoWithHume,
} from './ai/humeAnalysis';
import {
  createSession,
  endSession,
  addQuestionToSession,
  rateLastQuestion,
  setInitialPrompt,
  setVideoAnalysis,
  setAnalysisStatus,
  getSessionNeedingFeedback,
  getRecentSessions,
  saveFeedback,
  saveCurrentSessionNow,
  updateSession,
} from './storage/session';
import { uploadVideo, getVideo, revealInFinder } from './api/videoStorage';

export function App() {
  const [screen, setScreen] = useState<Screen>('home');
  const [currentQuestion, setCurrentQuestion] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analysisProgress, setAnalysisProgress] = useState<string>('');
  const [pendingFeedbackSessionId, setPendingFeedbackSessionId] = useState<string | null>(null);
  const [recentSessions, setRecentSessions] = useState<Session[]>([]);
  const [videoAnalysis, setVideoAnalysisState] = useState<VideoAnalysis | null>(null);
  const [rawAnalysisData, setRawAnalysisData] = useState<string>('');
  const [, setCurrentSessionId] = useState<string | null>(null);

  useEffect(() => {
    initClient();
    initHumeClient();
    refreshSessions();

    const session = getSessionNeedingFeedback();
    if (session) {
      setPendingFeedbackSessionId(session.id);
      setScreen('feedback');
    }
  }, []);

  const refreshSessions = () => {
    setRecentSessions(getRecentSessions(10));
  };

  const handleTextStart = () => {
    if (!hasApiKey()) {
      setScreen('settings');
      return;
    }

    const session = createSession('text');
    setCurrentSessionId(session.id);
    clearConversation();
    setScreen('input');
  };

  const handleDirectTextSubmit = async (text: string) => {
    if (!hasApiKey()) {
      setScreen('settings');
      return;
    }

    const session = createSession('text');
    setCurrentSessionId(session.id);
    clearConversation();

    // Submit directly without going to input screen
    await handleInputSubmit(text);
  };

  const handleVideoStart = () => {
    if (!hasHumeApiKey()) {
      setScreen('settings');
      return;
    }

    const session = createSession('video');
    setCurrentSessionId(session.id);
    setScreen('video-record');
  };

  const handleInputSubmit = async (input: string) => {
    if (detectCrisis(input)) {
      setScreen('safety');
      return;
    }

    setInitialPrompt(input);
    setIsLoading(true);
    setError(null);

    try {
      const question = await generateQuestion(input);

      if (question === 'CRISIS_DETECTED') {
        setScreen('safety');
        return;
      }

      addQuestionToSession(question);
      setCurrentQuestion(question);
      setScreen('question');
    } catch (err) {
      setError('Could not connect. Check your API key.');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleContinue = async (rating: number) => {
    rateLastQuestion(rating);
    setIsLoading(true);
    setError(null);

    try {
      const question = await generateFollowUp(rating);

      if (question === 'CRISIS_DETECTED') {
        setScreen('safety');
        return;
      }

      addQuestionToSession(question);
      setCurrentQuestion(question);
    } catch (err) {
      setError('Could not connect.');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSkip = async () => {
    setIsLoading(true);

    try {
      const question = await generateFollowUp();

      if (question === 'CRISIS_DETECTED') {
        setScreen('safety');
        return;
      }

      addQuestionToSession(question);
      setCurrentQuestion(question);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDone = () => {
    endSession();
    clearConversation();
    setCurrentQuestion('');
    setAnalysisProgress('');
    refreshSessions();
    setScreen('home');
  };

  const handleBack = () => {
    endSession();
    clearConversation();
    setCurrentQuestion('');
    setError(null);
    setVideoAnalysisState(null);
    setAnalysisProgress('');
    refreshSessions();
    setScreen('home');
  };

  const handleVideoComplete = async (videoBlob: Blob) => {
    setScreen('video-analysis');
    setIsLoading(true);
    setError(null);
    setAnalysisProgress('Starting analysis...');

    console.log('[Tau] Starting Hume video analysis, blob size:', videoBlob.size);

    // Save session immediately
    const sessionId = saveCurrentSessionNow();
    console.log('[Tau] Session saved:', sessionId);

    if (sessionId) {
      setCurrentSessionId(sessionId);
      setAnalysisStatus('analyzing');

      // Upload video to server filesystem
      try {
        console.log('[Tau] Uploading video to server...');
        const result = await uploadVideo(sessionId, videoBlob);
        console.log('[Tau] Video uploaded:', result.filePath);
        updateSession(sessionId, {
          videoStoredOnServer: true,
          videoFilePath: result.filePath,
        });
      } catch (e) {
        console.error('[Tau] Failed to upload video to server:', e);
        // Continue with analysis even if storage fails
      }
    }

    try {
      console.log('[Tau] Calling Hume AI...');
      const { humeData, summary } = await analyzeVideoWithHume(
        videoBlob,
        (status) => {
          console.log('[Tau]', status);
          setAnalysisProgress(status);
        }
      );

      console.log('[Tau] Hume analysis complete');
      setRawAnalysisData(JSON.stringify({ humeData, summary }, null, 2));
      setVideoAnalysis(summary);
      setVideoAnalysisState(summary);
      saveCurrentSessionNow();
    } catch (err) {
      console.error('[Tau] Analysis error:', err);
      const errorMsg = err instanceof Error ? err.message : String(err);
      setAnalysisStatus('failed', errorMsg);
      setError(`Analysis failed: ${errorMsg}`);
      saveCurrentSessionNow();
    } finally {
      setIsLoading(false);
      setAnalysisProgress('');
    }
  };

  const handleReanalyze = async (session: Session) => {
    if (!hasHumeApiKey()) {
      setScreen('settings');
      return;
    }

    setScreen('video-analysis');
    setIsLoading(true);
    setError(null);
    setAnalysisProgress('Fetching video from server...');
    setCurrentSessionId(session.id);

    updateSession(session.id, { analysisStatus: 'analyzing', analysisError: undefined });

    try {
      // Get video from server
      let videoBlob: Blob;
      if (session.videoStoredOnServer) {
        videoBlob = await getVideo(session.id);
        console.log('[Tau] Video fetched from server');
      } else {
        setError('Video not found on server. Cannot re-analyze.');
        setIsLoading(false);
        return;
      }

      setAnalysisProgress('Starting re-analysis...');
      const { humeData, summary } = await analyzeVideoWithHume(
        videoBlob,
        (status) => setAnalysisProgress(status)
      );

      setRawAnalysisData(JSON.stringify({ humeData, summary }, null, 2));
      setVideoAnalysisState(summary);

      updateSession(session.id, {
        videoAnalysis: summary,
        analysisStatus: 'completed',
        analysisError: undefined,
      });

      refreshSessions();
    } catch (err) {
      console.error(err);
      const errorMsg = err instanceof Error ? err.message : String(err);

      updateSession(session.id, {
        analysisStatus: 'failed',
        analysisError: errorMsg,
      });

      setError('Analysis failed. Try later.');
      refreshSessions();
    } finally {
      setIsLoading(false);
      setAnalysisProgress('');
    }
  };

  const handleAskSuggestedQuestion = (question: string) => {
    setCurrentQuestion(question);
    addQuestionToSession(question);
    setScreen('question');
  };

  const handleSettingsSave = () => {
    initClient();
    initHumeClient();
    setScreen('home');
  };

  const handleFeedbackSubmit = (
    rating: 'yes' | 'somewhat' | 'no' | 'dont_remember',
    freeText?: string
  ) => {
    if (pendingFeedbackSessionId) {
      saveFeedback(pendingFeedbackSessionId, rating, freeText);
      setPendingFeedbackSessionId(null);
    }
    setScreen('home');
  };

  const handleFeedbackDismiss = () => {
    if (pendingFeedbackSessionId) {
      saveFeedback(pendingFeedbackSessionId, 'dont_remember');
      setPendingFeedbackSessionId(null);
    }
    setScreen('home');
  };

  const handleSelectSession = (session: Session) => {
    if (session.type === 'video' && session.videoAnalysis) {
      setVideoAnalysisState(session.videoAnalysis);
      setRawAnalysisData(JSON.stringify(session.videoAnalysis, null, 2));
      setIsLoading(false);
      setScreen('video-analysis');
    }
  };

  const handleRevealInFinder = async (session: Session) => {
    if (!session.videoStoredOnServer) {
      setError('Video file not available on server');
      return;
    }

    try {
      await revealInFinder(session.id);
    } catch (err) {
      console.error('[Tau] Failed to reveal in Finder:', err);
      setError('Could not open Finder. Is the server running?');
    }
  };

  return (
    <div className="app">
      {screen === 'home' && (
        <HomeScreen
          sessions={recentSessions}
          onTextSubmit={handleDirectTextSubmit}
          onVoiceStart={handleTextStart}
          onVideoStart={handleVideoStart}
          onSelectSession={handleSelectSession}
          onReanalyze={handleReanalyze}
          onRevealInFinder={handleRevealInFinder}
          onSettingsClick={() => setScreen('settings')}
          isLoading={isLoading}
        />
      )}

      {screen === 'input' && (
        <InputScreen
          onSubmit={handleInputSubmit}
          onBack={handleBack}
          isLoading={isLoading}
          error={error}
        />
      )}

      {screen === 'question' && currentQuestion && (
        <QuestionDisplay
          question={currentQuestion}
          onContinue={handleContinue}
          onSkip={handleSkip}
          onDone={handleDone}
          isLoading={isLoading}
        />
      )}

      {screen === 'safety' && <SafetyScreen onBack={handleBack} />}

      {screen === 'feedback' && (
        <FeedbackPrompt
          onSubmit={handleFeedbackSubmit}
          onDismiss={handleFeedbackDismiss}
        />
      )}

      {screen === 'settings' && (
        <SettingsScreen onSave={handleSettingsSave} onBack={handleBack} />
      )}

      {screen === 'video-record' && (
        <VideoRecordScreen onComplete={handleVideoComplete} onBack={handleBack} />
      )}

      {screen === 'video-analysis' && (
        <VideoAnalysisScreen
          analysis={videoAnalysis || {
            frames: [],
            voicePatterns: { pace: 'normal', tone: '', stressIndicators: [], pauses: [] },
            overallSummary: '',
            emotionalArc: '',
            insights: [],
            suggestedQuestions: [],
          }}
          isLoading={isLoading}
          progress={analysisProgress}
          error={error}
          rawData={rawAnalysisData}
          onDone={handleDone}
          onAskQuestion={handleAskSuggestedQuestion}
        />
      )}

      {screen === 'history' && (
        <HistoryScreen
          sessions={getRecentSessions(20)}
          onSelectSession={handleSelectSession}
          onReanalyze={handleReanalyze}
          onRevealInFinder={handleRevealInFinder}
          onBack={handleBack}
        />
      )}
    </div>
  );
}

export type QuestionCategory =
  | 'clarification'
  | 'assumption_testing'
  | 'probability_calibration'
  | 'control_boundary'
  | 'perspective_shift';

export interface Question {
  id: string;
  category: QuestionCategory;
  text: string;
}

export interface QuestionExchange {
  question: string;
  rating?: number; // 1-5, how much it resonated
  timestamp: number;
}

export type AnalysisStatus = 'pending' | 'analyzing' | 'completed' | 'failed';

export interface Session {
  id: string;
  type: 'text' | 'video';
  startedAt: number;
  initialPrompt?: string;
  exchanges: QuestionExchange[];
  videoData?: string; // base64 encoded video for re-analysis (deprecated, use server)
  videoStoredOnServer?: boolean; // true if video is stored on filesystem
  videoFilePath?: string; // path to video file on server
  videoAnalysis?: VideoAnalysis;
  analysisStatus?: AnalysisStatus;
  analysisError?: string;
  feedbackGiven: boolean;
  feedback?: {
    rating: 'yes' | 'somewhat' | 'no' | 'dont_remember';
    freeText?: string;
    submittedAt: number;
  };
}

export interface VideoAnalysis {
  frames: FrameAnalysis[];
  voicePatterns: VoicePattern;
  overallSummary: string;
  emotionalArc: string;
  insights: string[];
  suggestedQuestions: string[];
}

export interface FrameAnalysis {
  timestamp: number;
  facialExpression: string;
  eyeMovement: string;
  microexpressions: string[];
  confidence: number;
}

export interface VoicePattern {
  pace: 'slow' | 'normal' | 'fast' | 'variable';
  tone: string;
  stressIndicators: string[];
  pauses: number[];
}

export type Screen =
  | 'home'
  | 'input'
  | 'question'
  | 'safety'
  | 'feedback'
  | 'settings'
  | 'video-record'
  | 'video-analysis'
  | 'history';

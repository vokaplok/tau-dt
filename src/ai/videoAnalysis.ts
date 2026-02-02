import Anthropic from '@anthropic-ai/sdk';
import { VideoAnalysis } from '../types';
import { getApiKey } from './client';

const VIDEO_ANALYSIS_PROMPT = `You are analyzing a video journal entry for emotional and psychological insights. The user is processing stress or anxiety.

Analyze the provided video frames and audio transcription for:

1. FACIAL EXPRESSIONS: Identify emotions shown (fear, sadness, frustration, confusion, relief, etc.)

2. EYE MOVEMENT PATTERNS:
   - Frequent looking away = avoidance or discomfort with topic
   - Looking up = accessing memories or constructing thoughts
   - Looking down = processing emotions or shame
   - Rapid blinking = stress or anxiety
   - Steady gaze = confidence or rehearsed content

3. MICROEXPRESSIONS: Brief flashes of emotion that contradict spoken words

4. VOICE PATTERNS (from transcription context):
   - Speaking pace changes
   - Hesitations or pauses
   - Topic avoidance

5. BODY LANGUAGE: Tension, self-soothing gestures, posture changes

Based on your analysis, provide:
- Overall emotional state
- Potential underlying concerns not directly stated
- Suggested Socratic questions to explore deeper

Respond in JSON format:
{
  "frames": [
    {
      "timestamp": 0,
      "facialExpression": "tense, worried",
      "eyeMovement": "frequently looking down and to the left",
      "microexpressions": ["brief flash of fear when mentioning work"],
      "confidence": 0.8
    }
  ],
  "voicePatterns": {
    "pace": "variable",
    "tone": "anxious with moments of forced calmness",
    "stressIndicators": ["voice rises when discussing deadline", "long pause before mentioning boss"],
    "pauses": [12, 34, 45]
  },
  "overallSummary": "User appears to be experiencing work-related anxiety...",
  "emotionalArc": "Started anxious, briefly relaxed when discussing solutions, tension returned at end",
  "insights": [
    "Avoidance pattern around direct confrontation",
    "Possible impostor syndrome indicators",
    "Physical stress manifesting in shoulder tension"
  ],
  "suggestedQuestions": [
    "What's the worst thing that could happen if you spoke up?",
    "When did you first start feeling this way about your work?"
  ]
}`;

const ANALYSIS_TIMEOUT = 3 * 60 * 1000; // 3 minutes

export class AnalysisTimeoutError extends Error {
  constructor() {
    super('Analysis timed out after 3 minutes');
    this.name = 'AnalysisTimeoutError';
  }
}

export async function analyzeVideo(
  frames: string[], // base64 encoded frames
  transcription?: string
): Promise<VideoAnalysis> {
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new Error('API key not set');
  }

  const client = new Anthropic({
    apiKey,
    dangerouslyAllowBrowser: true,
  });

  // Build content with frames
  const content: Anthropic.MessageCreateParams['messages'][0]['content'] = [];

  // Add frames as images (limit to 8 for performance)
  for (let i = 0; i < Math.min(frames.length, 8); i++) {
    content.push({
      type: 'image',
      source: {
        type: 'base64',
        media_type: 'image/jpeg',
        data: frames[i],
      },
    });
  }

  // Add transcription if available
  const textContent = transcription
    ? `Video transcription: "${transcription}"\n\nAnalyze these ${frames.length} frames from the video journal along with the transcription.`
    : `Analyze these ${frames.length} frames from a video journal entry.`;

  content.push({ type: 'text', text: textContent });

  // Create a promise that times out
  const timeoutPromise = new Promise<never>((_, reject) => {
    setTimeout(() => {
      reject(new AnalysisTimeoutError());
    }, ANALYSIS_TIMEOUT);
  });

  // Race between the API call and timeout
  const response = await Promise.race([
    client.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 2000,
      system: VIDEO_ANALYSIS_PROMPT,
      messages: [{ role: 'user', content }],
    }),
    timeoutPromise,
  ]);

  const responseText =
    response.content[0].type === 'text' ? response.content[0].text : '';

  // Parse JSON response
  try {
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]) as VideoAnalysis;
    }
  } catch (e) {
    console.error('Failed to parse video analysis:', e);
  }

  // Fallback structure
  return {
    frames: [],
    voicePatterns: {
      pace: 'normal',
      tone: 'Unable to analyze',
      stressIndicators: [],
      pauses: [],
    },
    overallSummary: responseText,
    emotionalArc: 'Unable to determine',
    insights: [],
    suggestedQuestions: [],
  };
}

export async function extractFramesFromVideo(
  videoBlob: Blob,
  frameCount: number = 6
): Promise<string[]> {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.src = URL.createObjectURL(videoBlob);
    video.muted = true;
    video.preload = 'auto';

    video.onloadedmetadata = () => {
      const duration = video.duration;
      const interval = duration / frameCount;
      const frames: string[] = [];
      let currentFrame = 0;

      const canvas = document.createElement('canvas');
      canvas.width = 480; // Reduced for faster processing
      canvas.height = 360;
      const ctx = canvas.getContext('2d')!;

      const captureFrame = () => {
        if (currentFrame >= frameCount) {
          URL.revokeObjectURL(video.src);
          resolve(frames);
          return;
        }

        video.currentTime = currentFrame * interval + 0.5; // +0.5 to avoid black frames
      };

      video.onseeked = () => {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.6); // Reduced quality for speed
        const base64 = dataUrl.split(',')[1];
        frames.push(base64);
        currentFrame++;
        captureFrame();
      };

      captureFrame();
    };

    video.onerror = () => {
      reject(new Error('Failed to load video'));
    };
  });
}

export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64 = reader.result as string;
      // Remove data URL prefix
      const base64Data = base64.split(',')[1];
      resolve(base64Data);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

export function base64ToBlob(base64: string, mimeType: string = 'video/webm'): Blob {
  const byteCharacters = atob(base64);
  const byteNumbers = new Array(byteCharacters.length);
  for (let i = 0; i < byteCharacters.length; i++) {
    byteNumbers[i] = byteCharacters.charCodeAt(i);
  }
  const byteArray = new Uint8Array(byteNumbers);
  return new Blob([byteArray], { type: mimeType });
}

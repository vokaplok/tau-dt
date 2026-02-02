import { VideoAnalysis } from '../types';

const HUME_KEY_STORAGE = 'tau_hume_api_key';
const HUME_API_BASE = 'https://api.hume.ai/v0/batch/jobs';

export function setHumeApiKey(key: string): void {
  localStorage.setItem(HUME_KEY_STORAGE, key);
}

export function getHumeApiKey(): string | null {
  return localStorage.getItem(HUME_KEY_STORAGE);
}

export function hasHumeApiKey(): boolean {
  return !!getHumeApiKey();
}

export function initHumeClient(): boolean {
  return hasHumeApiKey();
}

interface HumeFaceEmotion {
  name: string;
  score: number;
}

interface HumeProsodyEmotion {
  name: string;
  score: number;
}

interface HumePrediction {
  face?: {
    predictions: Array<{
      emotions: HumeFaceEmotion[];
      time?: { begin: number; end: number };
    }>;
  };
  prosody?: {
    predictions: Array<{
      emotions: HumeProsodyEmotion[];
      time?: { begin: number; end: number };
    }>;
  };
}

interface HumeJobStatus {
  state: {
    status: string;
    message?: string;
  };
}

export async function analyzeVideoWithHume(
  videoBlob: Blob,
  onProgress?: (status: string) => void
): Promise<{
  humeData: HumePrediction;
  summary: VideoAnalysis;
}> {
  const apiKey = getHumeApiKey();
  if (!apiKey) throw new Error('Hume API key not set');

  onProgress?.('Uploading video to Hume AI...');

  // Create form data with the video file
  const formData = new FormData();

  // Add the configuration as JSON
  const config = {
    models: {
      face: {
        fps_pred: 3,
        min_face_size: 60,
      },
      prosody: {},
    },
  };
  formData.append('json', JSON.stringify(config));

  // Add the video file
  const videoFile = new File([videoBlob], 'video.webm', { type: 'video/webm' });
  formData.append('file', videoFile);

  // Start the job
  const startResponse = await fetch(HUME_API_BASE, {
    method: 'POST',
    headers: {
      'X-Hume-Api-Key': apiKey,
    },
    body: formData,
  });

  if (!startResponse.ok) {
    const errorText = await startResponse.text();
    console.error('[Hume] Job start error:', errorText);
    throw new Error(`Failed to start Hume job: ${startResponse.status} - ${errorText}`);
  }

  const jobData = await startResponse.json();
  const jobId = jobData.job_id;

  if (!jobId) {
    throw new Error('No job ID returned from Hume');
  }

  console.log('[Hume] Job started:', jobId);
  onProgress?.('Starting expression analysis...');

  // Poll for job completion
  const startTime = Date.now();
  const TIMEOUT = 3 * 60 * 1000; // 3 minutes

  while (true) {
    const statusResponse = await fetch(`${HUME_API_BASE}/${jobId}`, {
      headers: {
        'X-Hume-Api-Key': apiKey,
      },
    });

    if (!statusResponse.ok) {
      throw new Error(`Failed to get job status: ${statusResponse.status}`);
    }

    const status: HumeJobStatus = await statusResponse.json();
    console.log('[Hume] Job status:', status.state.status);

    if (status.state.status === 'COMPLETED') {
      break;
    }

    if (status.state.status === 'FAILED') {
      throw new Error(`Hume analysis failed: ${status.state.message || 'Unknown error'}`);
    }

    if (Date.now() - startTime > TIMEOUT) {
      throw new Error('Analysis timed out after 3 minutes');
    }

    // Wait before polling again
    await new Promise(resolve => setTimeout(resolve, 2000));
    const elapsed = Math.round((Date.now() - startTime) / 1000);
    onProgress?.(`Analyzing... (${elapsed}s)`);
  }

  onProgress?.('Processing results...');

  // Get predictions
  const predictionsResponse = await fetch(`${HUME_API_BASE}/${jobId}/predictions`, {
    headers: {
      'X-Hume-Api-Key': apiKey,
    },
  });

  if (!predictionsResponse.ok) {
    throw new Error(`Failed to get predictions: ${predictionsResponse.status}`);
  }

  const predictions = await predictionsResponse.json();
  console.log('[Hume] Predictions received');

  // Parse Hume results into our format
  const humeData = parseHumePredictions(predictions);
  const summary = generateSummaryFromHume(humeData);

  return { humeData, summary };
}

function parseHumePredictions(predictions: unknown): HumePrediction {
  const result: HumePrediction = {};

  // The predictions array contains results for each file
  const predsArray = predictions as Array<{
    results?: {
      predictions?: Array<{
        models?: {
          face?: { grouped_predictions?: Array<{ predictions?: unknown[] }> };
          prosody?: { grouped_predictions?: Array<{ predictions?: unknown[] }> };
        };
      }>;
    };
  }>;

  if (predsArray && predsArray[0]?.results?.predictions) {
    for (const pred of predsArray[0].results.predictions) {
      if (pred.models?.face?.grouped_predictions) {
        result.face = {
          predictions: pred.models.face.grouped_predictions.flatMap(
            (g) => (g.predictions || []) as Array<{ emotions: HumeFaceEmotion[]; time?: { begin: number; end: number } }>
          ),
        };
      }
      if (pred.models?.prosody?.grouped_predictions) {
        result.prosody = {
          predictions: pred.models.prosody.grouped_predictions.flatMap(
            (g) => (g.predictions || []) as Array<{ emotions: HumeProsodyEmotion[]; time?: { begin: number; end: number } }>
          ),
        };
      }
    }
  }

  return result;
}

function generateSummaryFromHume(humeData: HumePrediction): VideoAnalysis {
  const frames: VideoAnalysis['frames'] = [];
  const insights: string[] = [];

  // Analyze facial expressions
  const topFaceEmotions: Map<string, number[]> = new Map();

  if (humeData.face?.predictions) {
    for (const pred of humeData.face.predictions) {
      if (!pred.emotions) continue;

      // Get top 5 emotions for this frame
      const sorted = [...pred.emotions].sort((a, b) => b.score - a.score);
      const top5 = sorted.slice(0, 5);

      // Track emotions over time
      for (const emotion of top5) {
        if (!topFaceEmotions.has(emotion.name)) {
          topFaceEmotions.set(emotion.name, []);
        }
        topFaceEmotions.get(emotion.name)!.push(emotion.score);
      }

      frames.push({
        timestamp: pred.time?.begin || 0,
        facialExpression: top5.map(e => `${e.name} (${(e.score * 100).toFixed(0)}%)`).join(', '),
        eyeMovement: extractEyeRelatedEmotions(pred.emotions),
        microexpressions: detectMicroexpressions(pred.emotions),
        confidence: top5[0]?.score || 0,
      });
    }
  }

  // Calculate dominant emotions
  const avgEmotions: Array<{ name: string; avg: number }> = [];
  for (const [name, scores] of topFaceEmotions.entries()) {
    const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
    avgEmotions.push({ name, avg });
  }
  avgEmotions.sort((a, b) => b.avg - a.avg);
  const dominantEmotions = avgEmotions.slice(0, 5);

  // Analyze voice prosody
  let voicePace: 'slow' | 'normal' | 'fast' | 'variable' = 'normal';
  let voiceTone = '';
  const stressIndicators: string[] = [];
  const pauses: number[] = [];

  if (humeData.prosody?.predictions) {
    const prosodyEmotions: Map<string, number[]> = new Map();

    for (const pred of humeData.prosody.predictions) {
      if (!pred.emotions) continue;

      const sorted = [...pred.emotions].sort((a, b) => b.score - a.score);
      for (const emotion of sorted.slice(0, 5)) {
        if (!prosodyEmotions.has(emotion.name)) {
          prosodyEmotions.set(emotion.name, []);
        }
        prosodyEmotions.get(emotion.name)!.push(emotion.score);
      }
    }

    // Determine voice characteristics
    const avgProsody: Array<{ name: string; avg: number }> = [];
    for (const [name, scores] of prosodyEmotions.entries()) {
      const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
      avgProsody.push({ name, avg });
    }
    avgProsody.sort((a, b) => b.avg - a.avg);

    voiceTone = avgProsody.slice(0, 3).map(e => e.name).join(', ');

    // Detect stress indicators
    const stressEmotions = ['Anxiety', 'Fear', 'Distress', 'Tension', 'Nervousness'];
    for (const emotion of avgProsody) {
      if (stressEmotions.some(s => emotion.name.toLowerCase().includes(s.toLowerCase())) && emotion.avg > 0.3) {
        stressIndicators.push(`${emotion.name} detected in voice`);
      }
    }
  }

  // Generate insights based on patterns
  if (dominantEmotions.length > 0) {
    const primary = dominantEmotions[0];
    insights.push(`Primary facial expression: ${primary.name} (${(primary.avg * 100).toFixed(0)}% average)`);
  }

  // Detect emotional changes
  if (frames.length > 1) {
    const firstHalf = frames.slice(0, Math.floor(frames.length / 2));
    const secondHalf = frames.slice(Math.floor(frames.length / 2));

    const emotionalShift = detectEmotionalShift(firstHalf, secondHalf);
    if (emotionalShift) {
      insights.push(emotionalShift);
    }
  }

  // Generate emotional arc
  const emotionalArc = generateEmotionalArc(frames);

  // Generate suggested questions based on detected emotions
  const suggestedQuestions = generateQuestionsFromEmotions(dominantEmotions, stressIndicators);

  // Overall summary
  const overallSummary = generateOverallSummary(dominantEmotions, voiceTone, stressIndicators);

  return {
    frames,
    voicePatterns: {
      pace: voicePace,
      tone: voiceTone || 'Unable to determine',
      stressIndicators,
      pauses,
    },
    overallSummary,
    emotionalArc,
    insights,
    suggestedQuestions,
  };
}

function extractEyeRelatedEmotions(emotions: HumeFaceEmotion[]): string {
  const eyeRelated = emotions.filter(e =>
    ['Concentration', 'Contemplation', 'Interest', 'Confusion', 'Doubt', 'Distraction']
      .some(name => e.name.includes(name))
  );

  if (eyeRelated.length === 0) return 'Steady gaze';

  const top = eyeRelated.sort((a, b) => b.score - a.score)[0];
  if (top.score > 0.3) {
    return `${top.name} indicated by eye patterns`;
  }
  return 'Normal eye movement';
}

function detectMicroexpressions(emotions: HumeFaceEmotion[]): string[] {
  const suppressed = emotions.filter(e => e.score > 0.15 && e.score < 0.4);
  const sorted = suppressed.sort((a, b) => b.score - a.score);
  return sorted.slice(0, 2).map(e => `Brief ${e.name.toLowerCase()}`);
}

function detectEmotionalShift(
  firstHalf: VideoAnalysis['frames'],
  secondHalf: VideoAnalysis['frames']
): string | null {
  if (firstHalf.length === 0 || secondHalf.length === 0) return null;

  const firstDominant = firstHalf[0]?.facialExpression.split(',')[0] || '';
  const lastDominant = secondHalf[secondHalf.length - 1]?.facialExpression.split(',')[0] || '';

  if (firstDominant !== lastDominant) {
    return `Emotional shift detected: started with ${firstDominant}, ended with ${lastDominant}`;
  }
  return null;
}

function generateEmotionalArc(
  frames: VideoAnalysis['frames']
): string {
  if (frames.length === 0) return 'Unable to determine emotional arc';

  const phases: string[] = [];
  const third = Math.floor(frames.length / 3);

  if (frames[0]) phases.push(`Started with ${frames[0].facialExpression.split(',')[0] || 'neutral'}`);
  if (frames[third]) phases.push(`Middle: ${frames[third].facialExpression.split(',')[0] || 'neutral'}`);
  if (frames[frames.length - 1]) phases.push(`Ended with ${frames[frames.length - 1].facialExpression.split(',')[0] || 'neutral'}`);

  return phases.join(' → ');
}

function generateQuestionsFromEmotions(
  emotions: Array<{ name: string; avg: number }>,
  stressIndicators: string[]
): string[] {
  const questions: string[] = [];

  const emotionQuestions: Record<string, string[]> = {
    Anxiety: [
      "What specifically feels uncertain right now?",
      "What would help you feel more in control?",
    ],
    Fear: [
      "What are you afraid might happen?",
      "What is the worst case scenario you are imagining?",
    ],
    Sadness: [
      "What feels lost or missing?",
      "When did this feeling start?",
    ],
    Anger: [
      "What boundary feels violated?",
      "What do you wish was different?",
    ],
    Confusion: [
      "What part is most unclear?",
      "What would help you understand this better?",
    ],
    Contempt: [
      "What feels unfair about this situation?",
      "What standard is not being met?",
    ],
    Disappointment: [
      "What were you hoping for?",
      "What expectation was not met?",
    ],
  };

  for (const emotion of emotions) {
    for (const [key, qs] of Object.entries(emotionQuestions)) {
      if (emotion.name.toLowerCase().includes(key.toLowerCase()) && emotion.avg > 0.2) {
        questions.push(...qs);
        break;
      }
    }
    if (questions.length >= 3) break;
  }

  if (stressIndicators.length > 0 && questions.length < 4) {
    questions.push("What feels most overwhelming right now?");
  }

  return questions.slice(0, 4);
}

function generateOverallSummary(
  emotions: Array<{ name: string; avg: number }>,
  voiceTone: string,
  stressIndicators: string[]
): string {
  const parts: string[] = [];

  if (emotions.length > 0) {
    const top3 = emotions.slice(0, 3).map(e => e.name.toLowerCase()).join(', ');
    parts.push(`Facial analysis detected ${top3}`);
  }

  if (voiceTone) {
    parts.push(`Voice patterns showed ${voiceTone.toLowerCase()}`);
  }

  if (stressIndicators.length > 0) {
    parts.push(`Stress indicators: ${stressIndicators.join('; ')}`);
  }

  return parts.join('. ') + '.' || 'Analysis complete.';
}

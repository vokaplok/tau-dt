import { useState, useRef, useCallback } from 'react';

interface UseVideoRecorderResult {
  isRecording: boolean;
  isPreviewing: boolean;
  videoUrl: string | null;
  videoBlob: Blob | null;
  error: string | null;
  startPreview: () => Promise<void>;
  startRecording: () => void;
  stopRecording: () => void;
  resetRecording: () => void;
  setVideoElement: (el: HTMLVideoElement | null) => void;
}

export function useVideoRecorder(): UseVideoRecorderResult {
  const [isRecording, setIsRecording] = useState(false);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoBlob, setVideoBlob] = useState<Blob | null>(null);
  const [error, setError] = useState<string | null>(null);

  const videoElementRef = useRef<HTMLVideoElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const setVideoElement = useCallback((el: HTMLVideoElement | null) => {
    videoElementRef.current = el;
  }, []);

  const startPreview = useCallback(async () => {
    try {
      setError(null);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: 640, height: 480 },
        audio: true,
      });

      streamRef.current = stream;

      if (videoElementRef.current) {
        videoElementRef.current.srcObject = stream;
        videoElementRef.current.muted = true;
        await videoElementRef.current.play();
      }

      setIsPreviewing(true);
    } catch (err) {
      setError('Could not access camera. Please allow camera permissions.');
      console.error(err);
    }
  }, []);

  const startRecording = useCallback(() => {
    if (!streamRef.current) return;

    chunksRef.current = [];

    const mediaRecorder = new MediaRecorder(streamRef.current, {
      mimeType: 'video/webm;codecs=vp9,opus',
    });

    mediaRecorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        chunksRef.current.push(event.data);
      }
    };

    mediaRecorder.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: 'video/webm' });
      const url = URL.createObjectURL(blob);
      setVideoBlob(blob);
      setVideoUrl(url);
      setIsRecording(false);

      // Stop all tracks
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
      setIsPreviewing(false);
    };

    mediaRecorderRef.current = mediaRecorder;
    mediaRecorder.start(1000);
    setIsRecording(true);
  }, []);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
    }
  }, [isRecording]);

  const resetRecording = useCallback(() => {
    if (videoUrl) {
      URL.revokeObjectURL(videoUrl);
    }
    setVideoUrl(null);
    setVideoBlob(null);
    setIsRecording(false);
    setIsPreviewing(false);
    chunksRef.current = [];
  }, [videoUrl]);

  return {
    isRecording,
    isPreviewing,
    videoUrl,
    videoBlob,
    error,
    startPreview,
    startRecording,
    stopRecording,
    resetRecording,
    setVideoElement,
  };
}

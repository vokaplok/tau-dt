import { useEffect, useState } from 'react';
import { useVideoRecorder } from '../hooks/useVideoRecorder';

interface VideoRecordScreenProps {
  onComplete: (videoBlob: Blob) => void;
  onBack: () => void;
}

export function VideoRecordScreen({ onComplete, onBack }: VideoRecordScreenProps) {
  const [isVideoReady, setIsVideoReady] = useState(false);
  const {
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
  } = useVideoRecorder();

  useEffect(() => {
    startPreview();
  }, [startPreview]);

  // Reset video ready state when URL changes
  useEffect(() => {
    if (videoUrl) {
      setIsVideoReady(false);
    }
  }, [videoUrl]);

  const handleSubmit = () => {
    if (videoBlob) {
      onComplete(videoBlob);
    }
  };

  const handleVideoLoaded = () => {
    setIsVideoReady(true);
  };

  return (
    <div className="video-record-container">
      <p className="video-prompt">
        {!isPreviewing && !videoUrl && 'Preparing camera...'}
        {isPreviewing && !isRecording && 'Ready to record your thoughts'}
        {isRecording && 'Recording... speak freely'}
        {videoUrl && (isVideoReady ? 'Review your recording' : 'Loading video...')}
      </p>

      {error && <p className="error-text">{error}</p>}

      <div className="video-preview-wrapper">
        {!videoUrl ? (
          <video
            ref={setVideoElement}
            className="video-preview"
            playsInline
            muted
          />
        ) : (
          <>
            {!isVideoReady && <div className="video-loading">Loading...</div>}
            <video
              src={videoUrl}
              className={`video-preview ${isVideoReady ? '' : 'hidden'}`}
              controls
              playsInline
              preload="auto"
              onLoadedData={handleVideoLoaded}
              onCanPlay={handleVideoLoaded}
            />
          </>
        )}

        {isRecording && <div className="recording-indicator" />}
      </div>

      <div className="video-actions">
        {isPreviewing && !isRecording && !videoUrl && (
          <button
            className="record-button"
            onClick={startRecording}
            type="button"
          >
            Start Recording
          </button>
        )}

        {isRecording && (
          <button
            className="stop-button"
            onClick={stopRecording}
            type="button"
          >
            Stop Recording
          </button>
        )}

        {videoUrl && isVideoReady && (
          <>
            <button
              className="submit-button"
              onClick={handleSubmit}
              type="button"
            >
              Analyze
            </button>
            <button
              className="retry-button"
              onClick={() => {
                resetRecording();
                setIsVideoReady(false);
                startPreview();
              }}
              type="button"
            >
              Record Again
            </button>
          </>
        )}
      </div>

      <button className="back-link" onClick={onBack} type="button">
        Back
      </button>
    </div>
  );
}

import { useState, useEffect } from 'react';
import { useSpeechInput } from '../hooks/useSpeechInput';

interface InputScreenProps {
  onSubmit: (input: string) => void;
  onBack: () => void;
  isLoading?: boolean;
  error?: string | null;
}

export function InputScreen({ onSubmit, onBack, isLoading, error }: InputScreenProps) {
  const [text, setText] = useState('');
  const { isListening, transcript, isSupported, startListening, stopListening } =
    useSpeechInput();

  useEffect(() => {
    if (transcript) {
      setText(transcript);
    }
  }, [transcript]);

  const handleSubmit = () => {
    const trimmed = text.trim();
    if (trimmed && !isLoading) {
      onSubmit(trimmed);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="input-container">
      <p className="input-prompt">What's making you anxious right now?</p>

      <textarea
        className="input-textarea"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Type or speak..."
        rows={4}
        autoFocus
        disabled={isLoading}
      />

      {error && <p className="error-text">{error}</p>}

      <div className="input-actions">
        {isSupported && (
          <button
            className="voice-button"
            onClick={isListening ? stopListening : startListening}
            type="button"
            disabled={isLoading}
          >
            {isListening ? 'Stop' : 'Speak'}
          </button>
        )}

        <button
          className="submit-button"
          onClick={handleSubmit}
          disabled={!text.trim() || isLoading}
          type="button"
        >
          {isLoading ? '...' : 'Continue'}
        </button>
      </div>

      <button className="back-link" onClick={onBack} type="button">
        Back
      </button>
    </div>
  );
}

import { useState } from 'react';

interface QuestionDisplayProps {
  question: string;
  onContinue: (rating: number) => void;
  onSkip: () => void;
  onDone: () => void;
  isLoading?: boolean;
}

export function QuestionDisplay({
  question,
  onContinue,
  onSkip,
  onDone,
  isLoading,
}: QuestionDisplayProps) {
  const [selectedRating, setSelectedRating] = useState<number | null>(null);

  const handleContinue = () => {
    if (selectedRating) {
      onContinue(selectedRating);
      setSelectedRating(null);
    }
  };

  return (
    <div className="question-container">
      <p className="question-text">{question}</p>

      <div className="rating-section">
        <p className="rating-label">How much does this resonate?</p>
        <div className="rating-buttons">
          {[1, 2, 3, 4, 5].map((rating) => (
            <button
              key={rating}
              className={`rating-button ${selectedRating === rating ? 'selected' : ''}`}
              onClick={() => setSelectedRating(rating)}
              type="button"
              disabled={isLoading}
            >
              {rating}
            </button>
          ))}
        </div>
        <div className="rating-labels">
          <span>Not at all</span>
          <span>Deeply</span>
        </div>
      </div>

      <div className="question-actions">
        <button
          className="continue-button"
          onClick={handleContinue}
          type="button"
          disabled={!selectedRating || isLoading}
        >
          {isLoading ? '...' : 'Go Deeper'}
        </button>

        <button
          className="skip-button"
          onClick={onSkip}
          type="button"
          disabled={isLoading}
        >
          Skip
        </button>

        <button className="done-button" onClick={onDone} type="button">
          Done
        </button>
      </div>
    </div>
  );
}

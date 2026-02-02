import { useState } from 'react';

type Rating = 'yes' | 'somewhat' | 'no' | 'dont_remember';

interface FeedbackPromptProps {
  onSubmit: (rating: Rating, freeText?: string) => void;
  onDismiss: () => void;
}

export function FeedbackPrompt({ onSubmit, onDismiss }: FeedbackPromptProps) {
  const [rating, setRating] = useState<Rating | null>(null);
  const [freeText, setFreeText] = useState('');
  const [showFreeText, setShowFreeText] = useState(false);

  const handleRatingSelect = (selected: Rating) => {
    setRating(selected);
    setShowFreeText(true);
  };

  const handleSubmit = () => {
    if (rating) {
      onSubmit(rating, freeText.trim() || undefined);
    }
  };

  return (
    <div className="feedback-container">
      <p className="feedback-prompt">
        Earlier, you paused on a question.
        <br />
        Did it help?
      </p>

      {!showFreeText ? (
        <div className="feedback-options">
          <button
            className={`feedback-option ${rating === 'yes' ? 'selected' : ''}`}
            onClick={() => handleRatingSelect('yes')}
            type="button"
          >
            Yes
          </button>
          <button
            className={`feedback-option ${rating === 'somewhat' ? 'selected' : ''}`}
            onClick={() => handleRatingSelect('somewhat')}
            type="button"
          >
            Somewhat
          </button>
          <button
            className={`feedback-option ${rating === 'no' ? 'selected' : ''}`}
            onClick={() => handleRatingSelect('no')}
            type="button"
          >
            No
          </button>
          <button
            className={`feedback-option ${rating === 'dont_remember' ? 'selected' : ''}`}
            onClick={() => handleRatingSelect('dont_remember')}
            type="button"
          >
            I don't remember
          </button>
        </div>
      ) : (
        <div className="feedback-followup">
          <p className="feedback-selected">You selected: {formatRating(rating!)}</p>

          <textarea
            className="feedback-textarea"
            value={freeText}
            onChange={(e) => setFreeText(e.target.value)}
            placeholder="Anything else? (optional)"
            rows={3}
          />

          <button className="submit-button" onClick={handleSubmit} type="button">
            Submit
          </button>
        </div>
      )}

      <button className="back-link" onClick={onDismiss} type="button">
        Skip
      </button>
    </div>
  );
}

function formatRating(rating: Rating): string {
  switch (rating) {
    case 'yes':
      return 'Yes';
    case 'somewhat':
      return 'Somewhat';
    case 'no':
      return 'No';
    case 'dont_remember':
      return "I don't remember";
  }
}

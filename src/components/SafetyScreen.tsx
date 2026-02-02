interface SafetyScreenProps {
  onBack: () => void;
}

export function SafetyScreen({ onBack }: SafetyScreenProps) {
  return (
    <div className="safety-container">
      <p className="safety-message">
        This is beyond what this app can help with.
        <br />
        Please reach out to someone who can help.
      </p>

      <div className="safety-resources">
        <div className="resource">
          <p className="resource-name">988 Suicide & Crisis Lifeline</p>
          <a className="resource-link" href="tel:988">
            Call or text 988
          </a>
        </div>

        <div className="resource">
          <p className="resource-name">Crisis Text Line</p>
          <p className="resource-link">Text HOME to 741741</p>
        </div>

        <div className="resource">
          <p className="resource-name">International Association for Suicide Prevention</p>
          <a
            className="resource-link"
            href="https://www.iasp.info/resources/Crisis_Centres/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Find local resources
          </a>
        </div>
      </div>

      <button className="back-link" onClick={onBack} type="button">
        Back
      </button>
    </div>
  );
}

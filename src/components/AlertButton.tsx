interface AlertButtonProps {
  onClick: () => void;
}

export function AlertButton({ onClick }: AlertButtonProps) {
  return (
    <div className="alert-container">
      <button className="alert-button" onClick={onClick} type="button">
        I need a moment
      </button>
    </div>
  );
}

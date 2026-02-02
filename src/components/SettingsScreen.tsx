import { useState } from 'react';
import { setApiKey, getApiKey } from '../ai/client';
import { setHumeApiKey, getHumeApiKey } from '../ai/humeAnalysis';

interface SettingsScreenProps {
  onSave: () => void;
  onBack: () => void;
}

export function SettingsScreen({ onSave, onBack }: SettingsScreenProps) {
  const [claudeKey, setClaudeKey] = useState(getApiKey() || '');
  const [humeKey, setHumeKey] = useState(getHumeApiKey() || '');
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    if (claudeKey.trim()) {
      setApiKey(claudeKey.trim());
    }
    if (humeKey.trim()) {
      setHumeApiKey(humeKey.trim());
    }
    setSaved(true);
    setTimeout(() => {
      onSave();
    }, 500);
  };

  const hasAnyKey = claudeKey.trim() || humeKey.trim();

  return (
    <div className="settings-container">
      <h2 className="settings-header">API Keys</h2>

      <div className="settings-section">
        <label className="settings-label">Claude API Key</label>
        <p className="settings-desc">For text-based Socratic questioning</p>
        <input
          type="password"
          className="settings-input"
          value={claudeKey}
          onChange={(e) => setClaudeKey(e.target.value)}
          placeholder="sk-ant-..."
        />
        <a
          className="settings-link-small"
          href="https://console.anthropic.com/settings/keys"
          target="_blank"
          rel="noopener noreferrer"
        >
          Get Claude API key →
        </a>
      </div>

      <div className="settings-section">
        <label className="settings-label">Hume AI API Key</label>
        <p className="settings-desc">For video expression analysis (face, voice, emotions)</p>
        <input
          type="password"
          className="settings-input"
          value={humeKey}
          onChange={(e) => setHumeKey(e.target.value)}
          placeholder="..."
        />
        <a
          className="settings-link-small"
          href="https://platform.hume.ai/settings/keys"
          target="_blank"
          rel="noopener noreferrer"
        >
          Get Hume API key →
        </a>
      </div>

      <p className="settings-hint">
        Keys are stored locally and only sent to their respective services.
      </p>

      <button
        className="submit-button"
        onClick={handleSave}
        disabled={!hasAnyKey}
        type="button"
      >
        {saved ? 'Saved' : 'Save'}
      </button>

      <button className="back-link" onClick={onBack} type="button">
        Back
      </button>
    </div>
  );
}

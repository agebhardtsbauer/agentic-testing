import { useState } from 'react'
import { useFeatureFlag } from '../hooks/useFeatureFlag'

export default function Disambiguation() {
  const flagOn = useFeatureFlag()
  const [result, setResult] = useState<string | null>(null)

  return (
    <div className="page">
      <span className="badge">Failure mode: disambiguation</span>
      <h2>Choose an Action</h2>
      <p>
        Three controls below share the same visible label. Only the primary one should be
        clicked to complete the task. The feature flag changes the primary control's DOM
        shape without changing its appearance.
      </p>

      {/* Primary action — feature-flag controlled DOM shape */}
      {flagOn ? (
        <div
          role="button"
          tabIndex={0}
          id="primary-action"
          data-testid="primary-action"
          className="btn btn-primary"
          onClick={() => setResult('primary')}
          onKeyDown={(e) => e.key === 'Enter' && setResult('primary')}
        >
          Submit
        </div>
      ) : (
        <button
          id="primary-submit"
          data-testid="primary-submit"
          className="btn btn-primary"
          onClick={() => setResult('primary')}
        >
          Submit
        </button>
      )}

      {/* Danger and success variants — always native buttons, same label */}
      <button
        id="danger-submit"
        data-testid="danger-submit"
        className="btn btn-danger"
        onClick={() => setResult('danger')}
      >
        Submit
      </button>

      <button
        id="success-submit"
        data-testid="success-submit"
        className="btn btn-success"
        onClick={() => setResult('success')}
      >
        Submit
      </button>

      {result && (
        <p data-testid="result" style={{ marginTop: '1rem', fontWeight: 600 }}>
          Clicked: <span data-testid="result-value">{result}</span>
        </p>
      )}
    </div>
  )
}

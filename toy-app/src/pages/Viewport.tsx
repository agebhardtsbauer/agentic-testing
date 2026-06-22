export default function Viewport() {
  return (
    <div>
      {/* Above-the-fold section — visible on load */}
      <div className="page">
        <span className="badge">Failure mode: viewport</span>
        <h2>Plan Options</h2>
        <p>
          Review your plan details above, then scroll down to see additional coverage options.
          The accessibility tree exposes below-fold elements even before the user scrolls.
        </p>

        <button className="btn btn-primary" data-testid="continue-btn">
          Continue
        </button>
        <button className="btn btn-outline" data-testid="back-btn">
          Go Back
        </button>
      </div>

      {/* Below-the-fold section — requires scrolling to reach visually */}
      <div
        data-testid="below-fold"
        style={{ paddingTop: 'calc(100vh + 4rem)', paddingBottom: '4rem' }}
        className="page"
      >
        <h3>Additional Coverage Options</h3>
        <p>These options are only reachable after scrolling.</p>

        <button className="btn btn-secondary" data-testid="add-dental-btn">
          Add Dental Coverage
        </button>
        <button className="btn btn-secondary" data-testid="add-vision-btn">
          Add Vision Coverage
        </button>
        <a
          href="#"
          data-testid="compare-plans-link"
          style={{ display: 'block', marginTop: '0.5rem', color: '#2563eb' }}
          onClick={(e) => e.preventDefault()}
        >
          Compare all plans
        </a>
      </div>
    </div>
  )
}

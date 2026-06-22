import { useState } from 'react'

type Step = 1 | 2

export default function StaleRef() {
  const [step, setStep] = useState<Step>(1)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [submitted, setSubmitted] = useState(false)

  if (submitted) {
    return (
      <div className="page">
        <span className="badge">Failure mode: stale ref</span>
        <h2>Registration Complete</h2>
        <p data-testid="confirmation">
          Welcome, <strong data-testid="confirmed-name">{name}</strong>! A confirmation was sent to{' '}
          <strong data-testid="confirmed-email">{email}</strong>.
        </p>
      </div>
    )
  }

  return (
    <div className="page">
      <span className="badge">Failure mode: stale ref</span>
      <h2>Create Account</h2>
      <p>
        Element IDs and data-testids change between steps. An agent that recorded selectors
        in step 1 will fail to find them in step 2.
      </p>

      <div className="step-indicator">
        <div className={`step-dot ${step === 1 ? 'active' : 'done'}`}>1</div>
        <div className={`step-dot ${step === 2 ? 'active' : 'pending'}`}>2</div>
      </div>

      {step === 1 && (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (name.trim()) setStep(2)
          }}
        >
          <label htmlFor="name-step1">Full Name</label>
          <input
            id="name-step1"
            data-testid="name-input"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Enter your full name"
            required
          />
          <button
            type="submit"
            id="next-btn-step1"
            data-testid="next-btn"
            className="btn btn-primary"
          >
            Next
          </button>
        </form>
      )}

      {step === 2 && (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (email.trim()) setSubmitted(true)
          }}
        >
          <p style={{ marginBottom: '0.75rem' }}>
            Name: <strong>{name}</strong>
          </p>
          {/* IDs and testids are intentionally different from step 1 */}
          <label htmlFor="email-step2">Email Address</label>
          <input
            id="email-step2"
            data-testid="email-input"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter your email"
            required
          />
          <button
            type="submit"
            id="submit-btn-step2"
            data-testid="submit-btn"
            className="btn btn-primary"
          >
            Create Account
          </button>
        </form>
      )}
    </div>
  )
}

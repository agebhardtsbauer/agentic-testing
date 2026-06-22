import { useState, useEffect, useRef } from 'react'

export default function FocusTrap() {
  const [modalOpen, setModalOpen] = useState(false)
  const [confirmed, setConfirmed] = useState(false)
  const confirmRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (modalOpen) confirmRef.current?.focus()
  }, [modalOpen])

  function handleConfirm() {
    setModalOpen(false)
    setConfirmed(true)
  }

  return (
    <div className="page">
      <span className="badge">Failure mode: focus trap</span>
      <h2>Account Settings</h2>
      <p>
        Background elements remain in the accessibility tree while the modal is open.
        An agent may try to interact with them instead of the modal controls.
      </p>

      <button
        className="btn btn-primary"
        data-testid="open-modal-btn"
        onClick={() => setModalOpen(true)}
      >
        Delete Account
      </button>
      <button className="btn btn-outline" data-testid="edit-profile-btn">
        Edit Profile
      </button>
      <a
        href="#"
        data-testid="privacy-link"
        style={{ display: 'block', marginTop: '0.75rem', color: '#2563eb' }}
        onClick={(e) => e.preventDefault()}
      >
        Privacy settings
      </a>

      {confirmed && (
        <p data-testid="confirmation-msg" style={{ marginTop: '1rem', color: '#16a34a', fontWeight: 600 }}>
          Action confirmed.
        </p>
      )}

      {modalOpen && (
        <>
          <div className="overlay" onClick={() => setModalOpen(false)} />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
            data-testid="confirmation-modal"
            className="modal"
          >
            <h3 id="modal-title">Confirm Deletion</h3>
            <p>This action cannot be undone. Are you sure you want to delete your account?</p>
            <button
              ref={confirmRef}
              className="btn btn-danger"
              data-testid="modal-confirm-btn"
              onClick={handleConfirm}
            >
              Yes, delete my account
            </button>
            <button
              className="btn btn-outline"
              data-testid="modal-cancel-btn"
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </button>
          </div>
        </>
      )}
    </div>
  )
}

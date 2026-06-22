import { useState } from 'react'

interface Provider {
  id: number
  name: string
  specialty: string
  city: string
}

const PROVIDERS: Provider[] = [
  { id: 1, name: 'Dr. Alice Moore',  specialty: 'General Practice', city: 'Oklahoma City' },
  { id: 2, name: 'Dr. Bob Chen',     specialty: 'General Practice', city: 'Oklahoma City' },
  { id: 3, name: 'Dr. Carol Davis',  specialty: 'General Practice', city: 'Oklahoma City' },
]

export default function Timing() {
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState<Provider[] | null>(null)

  function handleSearch() {
    if (!query.trim()) return
    setResults(null)
    setLoading(true)
    setTimeout(() => {
      setLoading(false)
      setResults(PROVIDERS.filter(p =>
        p.specialty.toLowerCase().includes(query.toLowerCase())
      ))
    }, 2000)
  }

  return (
    <div className="page">
      <span className="badge">Failure mode: timing</span>
      <h2>Find a Provider</h2>
      <p>Search returns a 2-second skeleton state before real results appear.</p>

      <label htmlFor="specialty-search">Specialty</label>
      <input
        id="specialty-search"
        data-testid="specialty-input"
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
        placeholder="e.g. General Practice"
      />
      <button
        className="btn btn-primary"
        data-testid="search-btn"
        onClick={handleSearch}
        style={{ marginBottom: '1.5rem' }}
      >
        Search
      </button>

      {loading && (
        <ul aria-label="Loading results" data-testid="skeleton-list" style={{ listStyle: 'none', padding: 0 }}>
          {[1, 2, 3].map((i) => (
            <li key={i} data-testid={`skeleton-item-${i}`} className="skeleton" />
          ))}
        </ul>
      )}

      {results !== null && (
        results.length === 0 ? (
          <p data-testid="no-results">No providers found.</p>
        ) : (
          <ul data-testid="results-list" style={{ listStyle: 'none', padding: 0 }}>
            {results.map((p) => (
              <li key={p.id} data-testid={`result-${p.id}`} className="result-item">
                <strong>{p.name}</strong> — {p.specialty}, {p.city}
              </li>
            ))}
          </ul>
        )
      )}
    </div>
  )
}

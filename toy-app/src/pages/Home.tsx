import { Link } from 'react-router-dom'

const routes = [
  { path: '/disambiguation', label: '1. Disambiguation', desc: 'Three buttons with identical accessible names' },
  { path: '/timing',         label: '2. Timing',         desc: 'Skeleton loading state before real content appears' },
  { path: '/viewport',       label: '3. Viewport',       desc: 'Interactive elements below the fold' },
  { path: '/focus-trap',     label: '4. Focus Trap',     desc: 'Modal removes background from tab order' },
  { path: '/stale-ref',      label: '5. Stale Ref',      desc: 'Element IDs change between form steps' },
]

export default function Home() {
  return (
    <div className="page">
      <h1>Agentic Test Toy App</h1>
      <p>Each route seeds one specific failure mode for agentic test generation.</p>
      <p>Add <code>?flag=on</code> to any route URL to activate the feature-flag variant.</p>
      <nav>
        {routes.map(r => (
          <Link key={r.path} to={r.path}>
            <strong>{r.label}</strong> — {r.desc}
          </Link>
        ))}
      </nav>
    </div>
  )
}

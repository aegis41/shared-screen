import { useState } from 'react'
import type { Person } from './api/types'
import { TopBar } from './components/TopBar'
import { useCoStars } from './hooks/useCoStars'
import { usePersonCredits } from './hooks/usePersonCredits'

export default function App() {
  const [a, setA] = useState<Person | null>(null)
  // B is always one of A's co-stars, picked from the co-star list (SSCR-7).
  const [b, setB] = useState<Person | null>(null)
  const creditsA = usePersonCredits(a?.id)
  const coStars = useCoStars(a?.id, creditsA.data)

  function changeA(person: Person) {
    setA(person)
    // A new A has a new co-star list, so the old B no longer applies.
    if (person.id !== a?.id) setB(null)
  }

  return (
    <>
      <TopBar a={a} b={b} onChangeA={changeA} />
      <main>
        {!a && <p>Pick an actor to see who they have worked with most.</p>}
        {a && creditsA.isPending && <p>Loading {a.name}&apos;s credits…</p>}
        {a && creditsA.isError && (
          <p role="alert">
            Could not load {a.name}&apos;s credits.{' '}
            <button type="button" onClick={() => creditsA.refetch()}>
              Retry
            </button>
          </p>
        )}
        {a && creditsA.data && (
          <section aria-label="Co-stars (preview)">
            <p>
              {a.name}: {creditsA.data.length} acting credits. Checked {coStars.loaded} of{' '}
              {coStars.total} casts, {coStars.coStars.length} co-stars so far.
            </p>
            {/* Temporary top 10 until the co-star panel lands in SSCR-7. */}
            <ol>
              {coStars.coStars.slice(0, 10).map((c) => (
                <li key={c.id}>
                  {c.name}: {c.sharedKeys.length} shared
                </li>
              ))}
            </ol>
          </section>
        )}
      </main>
    </>
  )
}

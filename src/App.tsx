import { useMemo, useState } from 'react'
import type { CoStar, Person } from './api/types'
import { CoStarPanel } from './components/CoStarPanel'
import { TopBar } from './components/TopBar'
import { DEFAULT_MIN_EPISODES } from './domain/coStars'
import { sortCoStars, type CoStarSort } from './domain/sortCoStars'
import { useCoStars } from './hooks/useCoStars'
import { usePersonCredits } from './hooks/usePersonCredits'

function coStarToPerson(c: CoStar): Person {
  return { id: c.id, name: c.name, profile_path: c.profilePath, popularity: c.popularity }
}

export default function App() {
  const [a, setA] = useState<Person | null>(null)
  // B is always one of A's co-stars, picked from the co-star list.
  const [b, setB] = useState<Person | null>(null)
  const creditsA = usePersonCredits(a?.id)
  const [minEpisodes, setMinEpisodes] = useState(DEFAULT_MIN_EPISODES)
  const coStars = useCoStars(a?.id, creditsA.data, minEpisodes)
  const [sort, setSort] = useState<CoStarSort>('shared')
  const sortedCoStars = useMemo(() => sortCoStars(coStars.coStars, sort), [coStars.coStars, sort])

  function changeA(person: Person) {
    setA(person)
    // A new A has a new co-star list, so the old B no longer applies.
    if (person.id !== a?.id) setB(null)
  }

  return (
    <>
      <TopBar a={a} b={b} onChangeA={changeA} />
      {!a && (
        <main>
          <p>Pick an actor to see who they have worked with most.</p>
        </main>
      )}
      {a && (
        <div className="layout">
          {creditsA.isError ? (
            <aside className="costar-panel">
              <p role="alert">
                Could not load {a.name}&apos;s credits.{' '}
                <button type="button" onClick={() => creditsA.refetch()}>
                  Retry
                </button>
              </p>
            </aside>
          ) : (
            <CoStarPanel
              actor={a}
              coStars={sortedCoStars}
              sort={sort}
              onSortChange={setSort}
              minEpisodes={minEpisodes}
              onMinEpisodesChange={setMinEpisodes}
              loaded={coStars.loaded}
              failed={coStars.failed}
              total={coStars.total}
              creditsLoading={creditsA.isPending}
              selectedId={b?.id ?? null}
              onSelect={(c) => setB(coStarToPerson(c))}
              onRetry={coStars.retryFailed}
            />
          )}
          <main className="comparison">
            {b ? (
              <p>
                Comparing {a.name} and {b.name}. The Venn diagram arrives in SSCR-11.
              </p>
            ) : (
              <p>Pick a co-star on the left to compare.</p>
            )}
          </main>
        </div>
      )}
    </>
  )
}

import { useMemo, useState } from 'react'
import type { CoStar, Person } from './api/types'
import { CoStarPanel } from './components/CoStarPanel'
import { TopBar } from './components/TopBar'
import { VennDiagram } from './components/VennDiagram'
import { DEFAULT_MIN_EPISODES } from './domain/coStars'
import { sortCoStars, type CoStarSort } from './domain/sortCoStars'
import { regionLabel, splitVenn, type VennRegion } from './domain/venn'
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
  const creditsB = usePersonCredits(b?.id)
  const regions = useMemo(
    () =>
      creditsA.data && creditsB.data ? splitVenn(creditsA.data, creditsB.data, minEpisodes) : null,
    [creditsA.data, creditsB.data, minEpisodes],
  )
  const [region, setRegion] = useState<VennRegion>('both')

  function changeB(person: Person) {
    setB(person)
    setRegion('both')
  }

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
              onSelect={(c) => changeB(coStarToPerson(c))}
              onRetry={coStars.retryFailed}
            />
          )}
          <main className="comparison">
            {!b && <p>Pick a co-star on the left to compare.</p>}
            {b && creditsB.isError && (
              <p role="alert">
                Could not load {b.name}&apos;s credits.{' '}
                <button type="button" onClick={() => creditsB.refetch()}>
                  Retry
                </button>
              </p>
            )}
            {b && !creditsB.isError && !regions && <p>Loading {b.name}&apos;s credits...</p>}
            {b && regions && (
              <>
                <VennDiagram
                  nameA={a.name}
                  nameB={b.name}
                  counts={{
                    onlyA: regions.onlyA.length,
                    both: regions.both.length,
                    onlyB: regions.onlyB.length,
                  }}
                  selected={region}
                  onSelect={setRegion}
                />
                <p className="comparison__note">
                  Showing {regionLabel(region, a.name, b.name)}. The title list arrives in SSCR-12.
                </p>
              </>
            )}
          </main>
        </div>
      )}
    </>
  )
}

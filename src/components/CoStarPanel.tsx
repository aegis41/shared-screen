import { tmdbImage, tmdbPersonUrl } from '../api/tmdb'
import type { CoStar, Person } from '../api/types'
import { MIN_EPISODES_RANGE } from '../domain/coStars'
import { SORT_LABELS, type CoStarSort } from '../domain/sortCoStars'

interface Props {
  actor: Person
  coStars: CoStar[]
  loaded: number
  failed: number
  total: number
  creditsLoading: boolean
  selectedId: number | null
  onSelect: (coStar: CoStar) => void
  onRetry: () => void
  sort: CoStarSort
  onSortChange: (sort: CoStarSort) => void
  minEpisodes: number
  onMinEpisodesChange: (n: number) => void
}

function Photo({ path, size }: { path: string | null; size: number }) {
  const src = tmdbImage(path, 'w92')
  return src ? (
    <img src={src} alt="" width={size} height={Math.round(size * 1.5)} />
  ) : (
    <span
      className="actor-photo--empty"
      style={{ width: size, height: Math.round(size * 1.5) }}
      aria-hidden="true"
    />
  )
}

export function CoStarPanel({
  actor,
  coStars,
  loaded,
  failed,
  total,
  creditsLoading,
  selectedId,
  onSelect,
  onRetry,
  sort,
  onSortChange,
  minEpisodes,
  onMinEpisodesChange,
}: Props) {
  const done = !creditsLoading && loaded + failed >= total
  const percent = total === 0 ? 0 : Math.round(((loaded + failed) / total) * 100)

  return (
    <aside className="costar-panel" aria-label={`Co-stars of ${actor.name}`}>
      <div className="costar-panel__actor">
        <Photo path={actor.profile_path} size={64} />
        <div>
          <a href={tmdbPersonUrl(actor.id)} target="_blank" rel="noreferrer">
            <h2>{actor.name}</h2>
          </a>
          <p className="costar-panel__summary">
            {creditsLoading
              ? 'Loading credits…'
              : `${coStars.length} co-stars across ${total} titles`}
          </p>
        </div>
      </div>

      {!done && (
        <div className="costar-panel__progress">
          <progress
            max={100}
            value={percent}
            aria-label={`Checked ${loaded + failed} of ${total} titles`}
          />
          <span>
            {loaded + failed} / {total} titles
          </span>
        </div>
      )}

      <div className="costar-panel__controls">
        <label>
          Sort by{' '}
          <select value={sort} onChange={(e) => onSortChange(e.target.value as CoStarSort)}>
            {(Object.keys(SORT_LABELS) as CoStarSort[]).map((key) => (
              <option key={key} value={key}>
                {SORT_LABELS[key]}
              </option>
            ))}
          </select>
        </label>
        <label className="costar-panel__episodes">
          Min. TV episodes together{' '}
          <input
            type="range"
            min={MIN_EPISODES_RANGE[0]}
            max={MIN_EPISODES_RANGE[1]}
            value={minEpisodes}
            onChange={(e) => onMinEpisodesChange(Number(e.target.value))}
          />{' '}
          <output>{minEpisodes}</output>
        </label>
      </div>

      {failed > 0 && done && (
        <p role="alert" className="costar-panel__warning">
          {failed} {failed === 1 ? 'title' : 'titles'} could not be loaded.{' '}
          <button type="button" onClick={onRetry}>
            Retry
          </button>
        </p>
      )}

      {done && coStars.length === 0 && <p>No co-stars found with the current filters.</p>}

      <ul className="costar-list">
        {coStars.map((c) => {
          const selected = c.id === selectedId
          return (
            <li key={c.id}>
              <button
                type="button"
                className="costar-row"
                aria-pressed={selected}
                onClick={() => onSelect(c)}
              >
                <Photo path={c.profilePath} size={36} />
                <span className="costar-row__name">{c.name}</span>
                <span className="costar-row__shared" title="Shared titles">
                  {c.sharedKeys.length}
                </span>
                <span className="costar-row__popularity" title="TMDB popularity">
                  {c.popularity.toFixed(1)}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </aside>
  )
}

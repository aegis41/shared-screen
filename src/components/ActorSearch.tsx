import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { tmdbImage } from '../api/tmdb'
import type { Person } from '../api/types'
import { usePersonSearch } from '../hooks/usePersonSearch'

interface Props {
  label: string
  onSelect: (person: Person) => void
  onCancel: () => void
}

function knownFor(person: Person): string {
  return (person.known_for ?? [])
    .map((t) => t.title ?? t.name)
    .filter(Boolean)
    .slice(0, 2)
    .join(', ')
}

export function ActorSearch({ label, onSelect, onCancel }: Props) {
  const [text, setText] = useState('')
  const [active, setActive] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const listId = useId()
  const { data: people = [], isFetching, isError, enabled, refetch } = usePersonSearch(text)

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Escape') {
      onCancel()
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((i) => Math.min(i + 1, people.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => Math.max(i - 1, 0))
    } else if (e.key === 'Enter' && people[active]) {
      e.preventDefault()
      onSelect(people[active])
    }
  }

  const showEmpty = enabled && !isFetching && !isError && people.length === 0

  return (
    <div className="actor-search">
      <input
        ref={inputRef}
        type="search"
        role="combobox"
        aria-label={label}
        aria-expanded={people.length > 0}
        aria-controls={listId}
        aria-activedescendant={people[active] ? `${listId}-${people[active].id}` : undefined}
        placeholder="Search for an actor"
        value={text}
        onChange={(e) => {
          setText(e.target.value)
          setActive(0)
        }}
        onKeyDown={onKeyDown}
        onBlur={(e) => {
          if (!e.currentTarget.parentElement?.contains(e.relatedTarget)) onCancel()
        }}
      />
      {isFetching && <p className="actor-search__status">Searching…</p>}
      {isError && (
        <p className="actor-search__status" role="alert">
          Search failed.{' '}
          <button type="button" onClick={() => refetch()}>
            Retry
          </button>
        </p>
      )}
      {showEmpty && <p className="actor-search__status">No actors found.</p>}
      {people.length > 0 && (
        <ul id={listId} role="listbox" className="actor-search__results">
          {people.map((p, i) => {
            const img = tmdbImage(p.profile_path, 'w45')
            return (
              <li
                key={p.id}
                id={`${listId}-${p.id}`}
                role="option"
                aria-selected={i === active}
                tabIndex={-1}
                onMouseEnter={() => setActive(i)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => onSelect(p)}
              >
                {img ? (
                  <img src={img} alt="" width={45} height={68} />
                ) : (
                  <span className="actor-photo--empty" aria-hidden="true" />
                )}
                <span>
                  <span className="actor-search__name">{p.name}</span>
                  {knownFor(p) && <span className="actor-search__known">{knownFor(p)}</span>}
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

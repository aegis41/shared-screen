import { useState } from 'react'
import { tmdbImage, tmdbPersonUrl } from '../api/tmdb'
import type { Person } from '../api/types'
import { ActorSearch } from './ActorSearch'

interface Props {
  slot: 'A' | 'B'
  actor: Person | null
  /** Only slot A searches. Slot B is filled from A's co-star list. */
  onChange?: (person: Person) => void
  /** Shown when the slot is empty and has no search. */
  placeholder?: string
}

export function ActorSlot({ slot, actor, onChange, placeholder }: Props) {
  const [searching, setSearching] = useState(false)
  const label = `Actor ${slot}`

  if (searching && onChange) {
    return (
      <div className="actor-slot actor-slot--searching">
        <span className="actor-slot__badge">{slot}</span>
        <ActorSearch
          label={`Search ${label}`}
          onSelect={(p) => {
            onChange(p)
            setSearching(false)
          }}
          onCancel={() => setSearching(false)}
        />
      </div>
    )
  }

  const img = actor ? tmdbImage(actor.profile_path, 'w92') : null

  return (
    <div className="actor-slot">
      <span className="actor-slot__badge">{slot}</span>
      {actor ? (
        <>
          {img ? (
            <img src={img} alt="" width={46} height={69} />
          ) : (
            <span className="actor-photo--empty" aria-hidden="true" />
          )}
          <a href={tmdbPersonUrl(actor.id)} target="_blank" rel="noreferrer">
            {actor.name}
          </a>
          {onChange && (
            <button type="button" onClick={() => setSearching(true)} aria-label={`Change ${label}`}>
              Change
            </button>
          )}
        </>
      ) : onChange ? (
        <button type="button" onClick={() => setSearching(true)}>
          Choose {label}
        </button>
      ) : (
        <span className="actor-slot__placeholder">{placeholder}</span>
      )}
    </div>
  )
}

import type { Person } from '../api/types'
import { ActorSlot } from './ActorSlot'

interface Props {
  a: Person | null
  b: Person | null
  onChangeA: (p: Person) => void
}

export function TopBar({ a, b, onChangeA }: Props) {
  return (
    <header className="top-bar">
      <h1>Shared Screen</h1>
      <div className="top-bar__slots">
        <ActorSlot slot="A" actor={a} onChange={onChangeA} />
        <ActorSlot
          slot="B"
          actor={b}
          placeholder={a ? 'Pick a co-star from the list' : 'Pick actor A first'}
        />
      </div>
    </header>
  )
}

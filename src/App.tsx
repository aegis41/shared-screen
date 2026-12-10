import { useState } from 'react'
import type { Person } from './api/types'
import { TopBar } from './components/TopBar'

export default function App() {
  const [a, setA] = useState<Person | null>(null)
  // B is always one of A's co-stars, picked from the co-star list (SSCR-7).
  const [b, setB] = useState<Person | null>(null)

  function changeA(person: Person) {
    setA(person)
    // A new A has a new co-star list, so the old B no longer applies.
    if (person.id !== a?.id) setB(null)
  }

  return (
    <>
      <TopBar a={a} b={b} onChangeA={changeA} />
      <main>{!a && <p>Pick an actor to see who they have worked with most.</p>}</main>
    </>
  )
}

import { useState } from 'react'
import type { Person } from './api/types'
import { TopBar } from './components/TopBar'

export default function App() {
  const [a, setA] = useState<Person | null>(null)
  const [b, setB] = useState<Person | null>(null)

  return (
    <>
      <TopBar a={a} b={b} onChangeA={setA} onChangeB={setB} />
      <main>{!a && <p>Pick an actor to see who they have worked with most.</p>}</main>
    </>
  )
}

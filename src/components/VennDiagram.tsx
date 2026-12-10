import type { KeyboardEvent } from 'react'
import { regionLabel, type VennRegion } from '../domain/venn'

interface Props {
  nameA: string
  nameB: string
  counts: Record<VennRegion, number>
  selected: VennRegion
  onSelect: (region: VennRegion) => void
}

// Fixed-size circles: sizes never change with the counts, so the diagram stays readable.
const R = 100
const CY = 130
const CXA = 140
const CXB = 220
// Where the two circles cross: x is halfway between centers, y is above and below CY.
const MID = (CXA + CXB) / 2
const DY = Math.sqrt(R * R - (MID - CXA) ** 2)
const TOP = `${MID} ${CY - DY}`
const BOTTOM = `${MID} ${CY + DY}`

const PATHS: Record<VennRegion, string> = {
  onlyA: `M ${TOP} A ${R} ${R} 0 1 0 ${BOTTOM} A ${R} ${R} 0 0 1 ${TOP} Z`,
  both: `M ${TOP} A ${R} ${R} 0 0 1 ${BOTTOM} A ${R} ${R} 0 0 1 ${TOP} Z`,
  onlyB: `M ${TOP} A ${R} ${R} 0 1 1 ${BOTTOM} A ${R} ${R} 0 0 0 ${TOP} Z`,
}

const LABEL_X: Record<VennRegion, number> = { onlyA: CXA - 45, both: MID, onlyB: CXB + 45 }

const REGIONS: VennRegion[] = ['onlyA', 'both', 'onlyB']

/** Two fixed circles. Each region shows its title count and can be clicked or focused. */
export function VennDiagram({ nameA, nameB, counts, selected, onSelect }: Props) {
  function onKeyDown(e: KeyboardEvent, region: VennRegion) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      onSelect(region)
    }
  }

  return (
    <figure className="venn">
      <svg viewBox="0 0 360 270" role="group" aria-label={`Shared titles of ${nameA} and ${nameB}`}>
        <text className="venn__name" x={CXA - 40} y={18} textAnchor="middle">
          {nameA}
        </text>
        <text className="venn__name" x={CXB + 40} y={18} textAnchor="middle">
          {nameB}
        </text>
        {REGIONS.map((region) => {
          const count = counts[region]
          const label = `${regionLabel(region, nameA, nameB)}: ${count} ${count === 1 ? 'title' : 'titles'}`
          return (
            <g
              key={region}
              className={`venn__region venn__region--${region}`}
              role="button"
              tabIndex={0}
              aria-label={label}
              aria-pressed={selected === region}
              onClick={() => onSelect(region)}
              onKeyDown={(e) => onKeyDown(e, region)}
            >
              <path d={PATHS[region]} />
              <text x={LABEL_X[region]} y={CY + 10} textAnchor="middle" aria-hidden="true">
                {count}
              </text>
            </g>
          )
        })}
      </svg>
    </figure>
  )
}

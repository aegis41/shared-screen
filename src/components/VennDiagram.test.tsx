import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { VennDiagram } from './VennDiagram'

function setup(onSelect = vi.fn()) {
  render(
    <VennDiagram
      nameA="Tom Hanks"
      nameB="Tim Allen"
      counts={{ onlyA: 80, both: 12, onlyB: 1 }}
      selected="both"
      onSelect={onSelect}
    />,
  )
  return onSelect
}

describe('VennDiagram', () => {
  it('labels each region with its count', () => {
    setup()
    expect(screen.getByRole('button', { name: 'Only Tom Hanks: 80 titles' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Both: 12 titles' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.getByRole('button', { name: 'Only Tim Allen: 1 title' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
  })

  it('selects a region by click, Enter, or Space', async () => {
    const user = userEvent.setup()
    const onSelect = setup()
    await user.click(screen.getByRole('button', { name: /Only Tom Hanks/ }))
    expect(onSelect).toHaveBeenLastCalledWith('onlyA')

    screen.getByRole('button', { name: /Only Tim Allen/ }).focus()
    await user.keyboard('{Enter}')
    expect(onSelect).toHaveBeenLastCalledWith('onlyB')

    screen.getByRole('button', { name: /Both/ }).focus()
    await user.keyboard(' ')
    expect(onSelect).toHaveBeenLastCalledWith('both')
  })
})

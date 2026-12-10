import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'

const results = [
  {
    id: 31,
    name: 'Tom Hanks',
    profile_path: '/hanks.jpg',
    popularity: 40,
    known_for_department: 'Acting',
    known_for: [{ title: 'Forrest Gump' }, { title: 'Cast Away' }],
  },
  {
    id: 99,
    name: 'Tom Hanks Jr',
    profile_path: null,
    popularity: 90,
    known_for_department: 'Directing',
  },
  {
    id: 500,
    name: 'Tom Cruise',
    profile_path: '/cruise.jpg',
    popularity: 60,
    known_for_department: 'Acting',
  },
]

const credits = {
  id: 31,
  cast: [
    { id: 13, media_type: 'movie', credit_id: 'a', title: 'Forrest Gump', poster_path: null },
    { id: 1, media_type: 'tv', credit_id: 'b', name: 'Bosom Buddies', poster_path: null },
    { id: 1, media_type: 'tv', credit_id: 'c', name: 'Bosom Buddies', poster_path: null },
    {
      id: 2,
      media_type: 'tv',
      credit_id: 'd',
      name: 'A Talk Show',
      genre_ids: [10767],
      poster_path: null,
    },
  ],
  crew: [],
}

const robinCredits = {
  id: 7,
  cast: [
    { id: 13, media_type: 'movie', credit_id: 'r1', title: 'Forrest Gump', poster_path: null },
    {
      id: 20,
      media_type: 'movie',
      credit_id: 'r2',
      title: 'The Princess Bride',
      poster_path: null,
    },
  ],
  crew: [],
}

function renderApp() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <App />
    </QueryClientProvider>,
  )
}

describe('App', () => {
  let fetchMock: ReturnType<typeof vi.fn>

  beforeEach(() => {
    fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.includes('%2Fperson%2F7%2Fcombined_credits')) {
        return new Response(JSON.stringify(robinCredits))
      }
      if (url.includes('combined_credits')) {
        return new Response(JSON.stringify(credits))
      }
      if (url.includes('%2Fmovie%2F13%2Fcredits')) {
        return new Response(
          JSON.stringify({
            id: 13,
            cast: [
              { id: 31, name: 'Tom Hanks', profile_path: null },
              { id: 7, name: 'Robin Wright', profile_path: null, popularity: 5 },
            ],
          }),
        )
      }
      if (url.includes('aggregate_credits')) {
        return new Response(
          JSON.stringify({
            id: 1,
            cast: [
              { id: 31, name: 'Tom Hanks', profile_path: null, total_episode_count: 37 },
              {
                id: 7,
                name: 'Robin Wright',
                profile_path: null,
                popularity: 25,
                total_episode_count: 3,
              },
              {
                id: 8,
                name: 'Peter Scolari',
                profile_path: null,
                popularity: 10,
                total_episode_count: 37,
              },
            ],
          }),
        )
      }
      return new Response(JSON.stringify({ page: 1, results, total_results: 3 }))
    })
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('renders the title, a searchable A slot, and a locked B slot', () => {
    renderApp()
    expect(screen.getByRole('heading', { name: 'Shared Screen' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Choose Actor A' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Actor B/ })).not.toBeInTheDocument()
    expect(screen.getByText('Pick actor A first')).toBeInTheDocument()
  })

  it('searches through the proxy and shows actors first, by popularity', async () => {
    const user = userEvent.setup()
    renderApp()
    await user.click(screen.getByRole('button', { name: 'Choose Actor A' }))
    await user.type(screen.getByRole('combobox', { name: 'Search Actor A' }), 'tom')

    const options = await screen.findAllByRole('option')
    expect(options.map((o) => o.textContent)).toEqual([
      'Tom Cruise',
      'Tom HanksForrest Gump, Cast Away',
      'Tom Hanks Jr',
    ])
    const url = String(fetchMock.mock.calls[0][0])
    expect(url).toContain('/api/tmdb?')
    expect(url).toContain('path=%2Fsearch%2Fperson')
    expect(url).toContain('query=tom')
  })

  it('does not search for a single letter', async () => {
    const user = userEvent.setup()
    renderApp()
    await user.click(screen.getByRole('button', { name: 'Choose Actor A' }))
    await user.type(screen.getByRole('combobox', { name: /Search/ }), 't')
    await new Promise((r) => setTimeout(r, 350))
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('fills slot A with a TMDB link and points B to the co-star list', async () => {
    const user = userEvent.setup()
    renderApp()
    await user.click(screen.getByRole('button', { name: 'Choose Actor A' }))
    await user.type(screen.getByRole('combobox', { name: /Search/ }), 'tom')
    await user.click(await screen.findByRole('option', { name: /Forrest Gump/ }))

    const link = within(screen.getByRole('banner')).getByRole('link', { name: 'Tom Hanks' })
    expect(link).toHaveAttribute('href', 'https://www.themoviedb.org/person/31')
    expect(screen.getByRole('button', { name: 'Change Actor A' })).toBeInTheDocument()
    expect(screen.getByText('Pick a co-star from the list')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Actor B/ })).not.toBeInTheDocument()
    const panel = await screen.findByRole('complementary', { name: 'Co-stars of Tom Hanks' })
    expect(await within(panel).findByText('2 co-stars across 2 titles')).toBeInTheDocument()
    const rows = within(panel).getAllByRole('button', { pressed: false })
    expect(rows.map((r) => r.textContent)).toEqual(['Robin Wright225.0', 'Peter Scolari110.0'])

    await user.selectOptions(within(panel).getByLabelText('Sort by'), 'name')
    expect(
      within(panel)
        .getAllByRole('button', { pressed: false })
        .map((r) => r.textContent),
    ).toEqual(['Peter Scolari110.0', 'Robin Wright225.0'])
    await user.selectOptions(within(panel).getByLabelText('Sort by'), 'shared')

    // Robin Wright has 3 episodes of the show; raising the minimum to 4 drops that credit.
    const slider = within(panel).getByRole('slider', { name: /Min. TV episodes/ })
    expect(slider).toHaveValue('3')
    fireEvent.change(slider, { target: { value: '4' } })
    expect(
      within(panel)
        .getAllByRole('button', { pressed: false })
        .map((r) => r.textContent),
    ).toEqual(['Peter Scolari110.0', 'Robin Wright15.0'])
    fireEvent.change(slider, { target: { value: '3' } })

    await user.click(rows[0])
    expect(within(panel).getByRole('button', { pressed: true })).toHaveTextContent('Robin Wright')
    expect(await screen.findByRole('button', { name: 'Both: 1 title' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.getByRole('button', { name: 'Only Tom Hanks: 1 title' })).toBeInTheDocument()
    const onlyB = screen.getByRole('button', { name: 'Only Robin Wright: 1 title' })
    await user.click(onlyB)
    expect(onlyB).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText(/Showing Only Robin Wright/)).toBeInTheDocument()
    expect(screen.queryByText('Pick a co-star from the list')).not.toBeInTheDocument()
  })

  it('selects with the keyboard and closes with Escape', async () => {
    const user = userEvent.setup()
    renderApp()
    await user.click(screen.getByRole('button', { name: 'Choose Actor A' }))
    await user.type(screen.getByRole('combobox', { name: /Search/ }), 'tom')
    await screen.findAllByRole('option')
    await user.keyboard('{ArrowDown}{Enter}')
    expect(
      within(screen.getByRole('banner')).getByRole('link', { name: 'Tom Hanks' }),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Change Actor A' }))
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('combobox', { name: /Search/ })).not.toBeInTheDocument()
  })

  it('shows a retry option when the search fails', async () => {
    fetchMock.mockResolvedValueOnce(new Response('{}', { status: 500 }))
    const user = userEvent.setup()
    renderApp()
    await user.click(screen.getByRole('button', { name: 'Choose Actor A' }))
    await user.type(screen.getByRole('combobox', { name: /Search/ }), 'tom')
    expect(await screen.findByRole('alert')).toHaveTextContent('Search failed')
    await user.click(screen.getByRole('button', { name: 'Retry' }))
    expect(await screen.findAllByRole('option')).toHaveLength(3)
  })
})

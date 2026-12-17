// @vitest-environment jsdom
import { it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Landing from './Landing'
import { Session } from '../context/Session'
it('offers real create and join destinations for a signed-in user', () => {
  render(
    <MemoryRouter>
      <Session.Provider value={{ user: { id: '1' } }}>
        <Landing />
      </Session.Provider>
    </MemoryRouter>,
  )
  expect(
    screen.getByRole('link', { name: 'New meeting' }).getAttribute('href'),
  ).toBe('/create')
  expect(
    screen.getByRole('link', { name: 'Join meeting' }).getAttribute('href'),
  ).toBe('/join')
})

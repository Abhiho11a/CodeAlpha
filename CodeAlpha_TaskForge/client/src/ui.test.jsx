// @vitest-environment jsdom
import { it, expect, vi, afterEach } from 'vitest'
import { render, screen, cleanup, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Load, Context, ProjectForm } from './shared'
import { TaskForm, Comments, Details } from './Task'
import { Auth } from './Auth'
import { reorder } from './Board'
afterEach(cleanup)
const p = {
  version: 2,
  role: 'Owner',
  members: [{ userId: 'a', name: 'Ava' }],
  columns: [
    { boardId: 'b', name: 'Done', _id: 'd' },
    { boardId: 'b', name: 'Open', _id: 'o' },
  ],
  tasks: [
    {
      _id: 't',
      boardId: 'b',
      columnId: 'o',
      position: 0,
      labels: [],
      title: 'Test',
    },
  ],
}
function mount(node, fn) {
  const client = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity } },
  })
  client.setQueryData(['/tasks/t/comments'], [])
  render(
    <MemoryRouter>
      <QueryClientProvider client={client}>
        <Context.Provider value={{ user: { _id: 'a' }, login: fn, run: fn }}>
          {node}
        </Context.Provider>
      </QueryClientProvider>
    </MemoryRouter>,
  )
  return userEvent.setup()
}
const field = (name) => screen.getByLabelText(name)
it('submits validated login', async () => {
  const fn = vi.fn(),
    user = mount(<Auth />, fn)
  await user.type(field('Email'), 'ava@example.test')
  await user.type(field(/Password/), 'long-password')
  await user.click(screen.getByText('Log in'))
  await waitFor(() =>
    expect(fn).toHaveBeenCalledWith(false, {
      email: 'ava@example.test',
      password: 'long-password',
    }),
  )
})
it('submits project creation', async () => {
  const fn = vi.fn(),
    user = mount(<ProjectForm submit={fn} />)
  await user.type(field('Project name'), 'Launch')
  await user.click(screen.getByText('Create project'))
  expect(fn.mock.calls[0][0].name).toBe('Launch')
})
it('creates assigned task with revision', async () => {
  const fn = vi.fn(),
    user = mount(<TaskForm p={p} submit={fn} />)
  await user.type(field('Title'), 'Prepare')
  await user.selectOptions(field(/Assignee/), 'a')
  await user.click(screen.getByText('Create task'))
  expect(fn).toHaveBeenCalledWith(
    expect.objectContaining({ assigneeId: 'a', title: 'Prepare' }),
    2,
  )
})
it('moves by accessible select', async () => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true
  }
  HTMLDialogElement.prototype.close = vi.fn()
  const fn = vi.fn(),
    user = mount(<Details p={p} t={p.tasks[0]} move={fn} />)
  await user.selectOptions(
    screen.getByRole('combobox', { name: 'Column' }),
    'd',
  )
  expect(fn).toHaveBeenCalledWith('t', 'd', 0)
})
it('computes optimistic reorder without mutating source', () => {
  const tasks = [...p.tasks, { _id: 'x', columnId: 'o', position: 1 }]
  expect(reorder(tasks, 'x', 'o', 0)[0]._id).toBe('x')
  expect(reorder(tasks, 't', 'd', 0).find((t) => t._id === 'x').position).toBe(
    0,
  )
  expect(tasks[1].position).toBe(1)
})
it('posts a comment', async () => {
  const fn = vi.fn(),
    user = mount(<Comments p={p} path="/tasks/t" />, fn)
  await user.type(field('Add a comment'), 'Ready')
  await user.click(screen.getByText('Post comment'))
  expect(fn).toHaveBeenCalledWith(
    '/tasks/t/comments',
    'POST',
    { content: 'Ready' },
    2,
  )
})
it('announces loading and offers retry on errors', async () => {
  const fn = vi.fn(),
    { rerender } = render(<Load query={{}} />)
  expect(screen.getByRole('status')).toBeTruthy()
  rerender(
    <Load query={{ isError: true, error: Error('Offline'), refetch: fn }} />,
  )
  await userEvent.click(screen.getByText('Retry'))
  expect(fn).toHaveBeenCalled()
})

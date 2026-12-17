import { readInvite } from './invitation'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  ArrowRight,
  Check,
  Plus,
  MoreHorizontal,
  MessageSquare,
  Calendar,
  CheckCircle2,
} from 'lucide-react'
import { Brand, Field, useApp } from './shared'
export function Landing() {
  return (
    <div className="landing">
      <nav>
        <Brand />
        <div className="actions">
          <Link to="/login">Log in</Link>
          <Link className="primary" to="/register">
            Get started <ArrowRight size={16} />
          </Link>
        </div>
      </nav>
      <main className="hero">
        <div>
          <div className="eyebrow">
            <span /> TEAM PROJECT MANAGEMENT
          </div>
          <h1>
            Plan smarter.
            <br />
            Collaborate better.
            <br />
            <em>Deliver faster.</em>
          </h1>
          <p>
            Bring your team, tasks and conversations together in one shared
            workspace. See what’s moving and what needs your attention.
          </p>
          <div className="actions">
            <Link className="primary" to="/register">
              Create your workspace <ArrowRight size={18} />
            </Link>
            <Link to="/login">Sign in</Link>
          </div>
        </div>
        <div className="art" aria-label="Illustration of an example project">
          <div className="sample">
            <header>
              <small>Projects &nbsp; / &nbsp; Design team</small>
              <div className="faces">
                {['JD', 'NS', 'AK'].map((x) => (
                  <i key={x}>{x}</i>
                ))}
              </div>
            </header>
            <h2>Website launch</h2>
            <div className="tabs">
              <b>Board</b> Overview &nbsp; Team
            </div>
            <div className="lanes">
              {['To Do', 'In Progress', 'Done'].map((s, i) => (
                <div key={s}>
                  <header>
                    <strong>
                      <i className={'dot d' + i} />
                      {s}
                    </strong>
                    <Plus size={13} />
                  </header>
                  {[
                    ['Map user flow', 'Write launch copy'],
                    ['Design homepage', 'Review mobile UI'],
                    ['Brand guidelines', 'Research brief'],
                  ][i].map((t, j) => (
                    <article key={t}>
                      <header>
                        <span
                          className={'pill ' + ['Medium', 'High', 'Low'][i]}
                        >
                          {['Content', 'Design', 'Research'][i]}
                        </span>
                        <MoreHorizontal size={14} />
                      </header>
                      {i === 1 && !j && (
                        <div className="thumbnail">
                          <div />
                          <i />
                        </div>
                      )}
                      <strong>
                        {i === 2 && <Check size={14} />}
                        {t}
                      </strong>
                      <footer>
                        <Calendar size={12} /> Jun {12 + i + j}{' '}
                        <MessageSquare size={12} />
                        {i + 2}
                      </footer>
                    </article>
                  ))}
                </div>
              ))}
            </div>
          </div>
          <div className="floating">
            <CheckCircle2 /> Task completed
          </div>
        </div>
      </main>
    </div>
  )
}
export function Auth({ registering = false }) {
  const { login } = useApp(),
    navigate = useNavigate()
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(
      z.object({
        ...(registering ? { name: z.string().trim().min(1) } : {}),
        email: z.string().email(),
        password: z.string().min(10),
      }),
    ),
  })
  const next = readInvite() ? '/invitations' : '/dashboard'
  return (
    <div className="center">
      <section>
        <Brand />
        <h1>{registering ? 'Create your account' : 'Welcome back'}</h1>
        <form
          onSubmit={handleSubmit(async (data) => {
            try {
              await login(registering, data)
              navigate(next)
            } catch (e) {
              setError('root', { message: e.message })
            }
          })}
        >
          {registering && <Field label="Full name" {...register('name')} />}
          <Field type="email" label="Email" {...register('email')} />
          <Field
            label="Password (10+ characters)"
            type="password"
            {...register('password')}
          />
          {Object.values(errors).map((e, i) => (
            <p role="alert" className="error" key={i}>
              {e.message}
            </p>
          ))}
          <button className="primary" disabled={isSubmitting}>
            {registering ? 'Register' : 'Log in'}
          </button>
        </form>
        <Link to={registering ? '/login' : '/register'}>
          {registering ? 'Already registered? Sign in' : 'Create an account'}
        </Link>
      </section>
    </div>
  )
}

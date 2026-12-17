import { useForm } from 'react-hook-form'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { z } from 'zod'
import { api } from '../../services/api'
import { useSession } from '../../context/Session'
export default function Account({ mode }) {
  const { user, refresh } = useSession(),
    nav = useNavigate(),
    location = useLocation()
  const profile = mode === 'profile',
    login = mode === 'login',
    title = profile ? 'Edit profile' : login ? 'Sign in' : 'Create account'
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: profile
      ? { name: user.name, avatar: user.avatar }
      : undefined,
  })
  return (
    <form
      className="card narrow"
      onSubmit={handleSubmit(async (values) => {
        try {
          if (!login) {
            values.name = values.name.trim()
            if (!values.name) {
              setError(
                'name',
                { message: 'Enter a display name.' },
                { shouldFocus: true },
              )
              return
            }
          }
          if (!profile && !z.email().safeParse(values.email).success)
            throw Error('Enter a valid email')
          await api(
            '/auth/' + (profile ? 'me' : mode),
            values,
            profile ? 'PATCH' : 'POST',
          )
          await refresh({ throwOnError: true })
          nav(location.state?.next || '/dashboard')
        } catch (e) {
          setError('root', { message: e.message })
        }
      })}
    >
      <h1>{title}</h1>
      {!login && (
        <label>
          Display name
          <input
            required
            maxLength={50}
            aria-invalid={!!errors.name}
            aria-describedby="account-error"
            {...register('name')}
          />
        </label>
      )}
      {profile ? (
        <label>
          Avatar color
          <select {...register('avatar')}>
            <option>iris</option>
            <option>mint</option>
            <option>rose</option>
          </select>
        </label>
      ) : (
        <>
          <label>
            Email
            <input type="email" required {...register('email')} />
          </label>
          <label>
            Password
            <input
              type="password"
              required
              minLength={8}
              placeholder="8 or more characters"
              {...register('password')}
            />
          </label>
        </>
      )}
      <small id="account-error" role="alert">
        {errors.name?.message || errors.root?.message}
      </small>
      <button disabled={isSubmitting}>{title}</button>
      {!profile && (
        <Link state={location.state} to={login ? '/register' : '/login'}>
          {login ? 'Create account' : 'Sign in'}
        </Link>
      )}
    </form>
  )
}

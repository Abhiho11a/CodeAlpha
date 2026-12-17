import { Link, useLocation, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight } from "lucide-react";
import { useSession } from "../context/session";
import { api } from "../services/api";
import { Brand } from "../layouts/Shell";
export function Landing() {
  return (
    <div className="welcome">
      <header>
        <Brand />
        <Link className="soft" to="/login">
          Sign in <ArrowRight />
        </Link>
      </header>
      <div className="hero">
        <div>
          <h1>
            Connect.
            <br />
            Share.
            <br />
            <em>Belong.</em>
          </h1>
          <p>
            Find your people, share everyday moments, and keep up with the
            voices you care about.
          </p>
          <Link className="primary" to="/register">
            Create account <ArrowRight />
          </Link>
        </div>
        <img
          src="/community.svg"
          alt="Friends connected across a lakeside sunset"
        />
      </div>
    </div>
  );
}
const schema = z.object({
  email: z.string().trim().email("Enter a valid email"),
  password: z.string().min(8, "Use at least 8 characters"),
});
export function Auth({ signup }) {
  const { login } = useSession(),
    nav = useNavigate(),
    loc = useLocation();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(
      signup
        ? schema.extend({
            username: z
              .string()
              .regex(
                /^[a-zA-Z0-9_]{3,25}$/,
                "Use 3–25 letters, digits or underscores",
              ),
            displayName: z.string().trim().min(1, "Enter your name").max(50),
          })
        : schema,
    ),
  });
  async function submit(data) {
    try {
      login(
        await api("/auth/" + (signup ? "register" : "login"), "POST", data),
      );
      nav(loc.state?.from || "/", { replace: true });
    } catch (e) {
      setError("root", { message: e.message });
    }
  }
  return (
    <div className="auth">
      <Brand />
      <form className="panel stack" onSubmit={handleSubmit(submit)} noValidate>
        <h1>{signup ? "Create account" : "Welcome back"}</h1>
        {[
          ...(signup
            ? [
                ["displayName", "Display name"],
                ["username", "Username"],
              ]
            : []),
          ["email", "Email"],
          ["password", "Password"],
        ].map(([key, label]) => (
          <label key={key}>
            {label}
            <input
              {...register(key)}
              type={["email", "password"].includes(key) ? key : "text"}
              autoComplete={
                key === "password"
                  ? signup
                    ? "new-password"
                    : "current-password"
                  : key
              }
              placeholder={key === "password" ? "At least 8 characters" : ""}
            />
            {errors[key] && <small role="alert">{errors[key].message}</small>}
          </label>
        ))}
        {errors.root && <div role="alert">{errors.root.message}</div>}
        <button className="primary" disabled={isSubmitting}>
          {signup ? "Create account" : "Sign in"}
        </button>
        <Link
          className="accent text-center"
          state={loc.state}
          to={signup ? "/login" : "/register"}
        >
          {signup ? "Already a member? Sign in" : "New here? Create account"}
        </Link>
      </form>
    </div>
  );
}

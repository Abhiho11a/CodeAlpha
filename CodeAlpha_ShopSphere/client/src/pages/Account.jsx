import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useShop } from "../context/shop";
export function Form({ fields, initial, schema, onSave, label }) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema), defaultValues: initial });
  return (
    <form className="stack" onSubmit={handleSubmit(onSave)}>
      {Object.entries(fields).map(([name, title]) => (
        <div key={name}>
          <label htmlFor={"field-" + name}>{title}</label>
          <input
            id={"field-" + name}
            aria-invalid={!!errors[name]}
            aria-describedby={errors[name] ? "error-" + name : undefined}
            {...register(name)}
            type={
              name.toLowerCase().includes("password")
                ? "password"
                : name === "email"
                  ? "email"
                  : "text"
            }
          />
          {errors[name] && (
            <span id={"error-" + name} role="alert">
              {errors[name].message}
            </span>
          )}
        </div>
      ))}
      <button disabled={isSubmitting}>{label}</button>
    </form>
  );
}
const name = z.string().trim().min(1).max(100),
  phone = z.string().regex(/^\d{10}$/, "Use 10 digits");
const auth = z.object({
  email: z.string().trim().email(),
  password: z.string().min(8),
});
export function Account({ mode }) {
  const { user, run } = useShop(),
    nav = useNavigate(),
    location = useLocation(),
    signup = mode === "register",
    profile = mode === "profile";
  const label = profile
    ? "Save changes"
    : signup
      ? "Create account"
      : "Sign in";
  const fields = profile
    ? { name: "Name", phone: "Phone", address: "Default address" }
    : {
        ...(signup ? { name: "Name" } : {}),
        email: "Email",
        password: "Password",
        ...(signup ? { confirmPassword: "Confirm password" } : {}),
      };
  const schema = profile
    ? z.object({
        name,
        phone: phone.or(z.literal("")),
        address: z.string().max(300),
      })
    : signup
      ? auth
          .extend({ name, confirmPassword: z.string() })
          .refine((v) => v.password === v.confirmPassword, {
            path: ["confirmPassword"],
            message: "Passwords must match",
          })
      : auth;
  return (
    <section className="panel narrow stack">
      <h1>{profile ? "My profile" : label}</h1>
      {profile && <p>{user.email}</p>}
      <Form
        label={label}
        fields={fields}
        schema={schema}
        initial={
          profile
            ? {
                name: user.name,
                phone: user.phone || "",
                address: user.addresses[0] || "",
              }
            : {}
        }
        onSave={(v) =>
          profile
            ? run(
                "auth/me",
                "PATCH",
                { ...v, addresses: [v.address, ...user.addresses.slice(1)] },
                "Saved",
              )
            : run("auth/" + mode, "POST", v, "Welcome", () =>
                nav(location.state?.from || "/", { replace: true }),
              )
        }
      />
      {profile ? (
        <>
          <Link to="/orders">Order history</Link>
          <button
            onClick={() =>
              run("auth/logout", "POST", {}, "Signed out", () => nav("/"))
            }
          >
            Sign out
          </button>
        </>
      ) : (
        <Link state={location.state} to={signup ? "/login" : "/register"}>
          {signup
            ? "Already registered? Sign in"
            : "New here? Create an account"}
        </Link>
      )}
    </section>
  );
}
export const delivery = z.object({
  name,
  phone,
  address: z.string().trim().min(5).max(300),
  city: name,
  state: name,
  postalCode: z.string().regex(/^[1-9]\d{5}$/, "Use a six-digit PIN"),
});

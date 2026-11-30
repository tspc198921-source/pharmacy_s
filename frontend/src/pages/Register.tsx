import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/lib/supabase";
import { AuthCard } from "./AuthCard";

export default function Register() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const navigate = useNavigate();

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName }, emailRedirectTo: window.location.origin },
    });
    setBusy(false);
    if (error) return void toast.error("Registration failed", { description: error.message });
    if (data.session) {
      toast.success("Account created");
      navigate("/");
    } else setSent(true);
  }

  if (sent)
    return (
      <AuthCard title="Check your email">
        <p className="text-muted-foreground">We sent a confirmation link to <strong>{email}</strong>. Confirm it, then log in.</p>
        <Button asChild className="mt-6 w-full"><Link to="/login">Go to login</Link></Button>
      </AuthCard>
    );

  return (
    <AuthCard title="Create account">
      <form onSubmit={submit} className="space-y-4">
        <div className="space-y-2"><Label htmlFor="name">Full name</Label><Input id="name" autoComplete="name" required value={fullName} onChange={(e) => setFullName(e.target.value)} /></div>
        <div className="space-y-2"><Label htmlFor="email">Email</Label><Input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <div className="space-y-2"><Label htmlFor="password">Password</Label><Input id="password" type="password" autoComplete="new-password" minLength={6} required value={password} onChange={(e) => setPassword(e.target.value)} /></div>
        <Button type="submit" className="w-full" disabled={busy}>{busy ? "Creating…" : "Register"}</Button>
      </form>
      <p className="mt-4 text-center text-sm text-muted-foreground">Have an account? <Link to="/login" className="text-primary underline">Log in</Link></p>
    </AuthCard>
  );
}

import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { Cross, LogOut, Package, ShoppingCart, User } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import { supabase, supabaseConfigured } from "@/lib/supabase";

export default function Layout() {
  const { user } = useAuth();
  const { count } = useCart();
  const navigate = useNavigate();
  const name = (user?.user_metadata?.["full_name"] as string | undefined) || user?.email;

  async function logout() {
    await supabase.auth.signOut();
    toast.success("Signed out");
    navigate("/");
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:p-2">
        Skip to content
      </a>
      <header className="sticky top-0 z-30 border-b bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
          <Link to="/" className="flex items-center gap-2 font-bold text-primary">
            <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground">
              <Cross className="size-5" aria-hidden />
            </span>
            <span className="text-lg">GreenCross</span>
          </Link>
          <nav className="flex items-center gap-1 sm:gap-2" aria-label="Main">
            <Button asChild variant="ghost" size="sm">
              <NavLink to="/cart" aria-label={`Cart, ${count} items`} className="relative">
                <ShoppingCart className="size-5" />
                <span className="hidden sm:inline">Cart</span>
                {count > 0 && (
                  <span className="absolute -top-1 -right-1 grid min-w-5 place-items-center rounded-full bg-primary px-1 text-xs text-primary-foreground">
                    {count}
                  </span>
                )}
              </NavLink>
            </Button>
            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" aria-label="Account menu">
                    <User className="size-4" />
                    <span className="hidden max-w-32 truncate sm:inline">{name}</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuLabel className="max-w-56 truncate">{user.email}</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={() => navigate("/orders")}>
                    <Package className="size-4" /> My orders
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={logout}>
                    <LogOut className="size-4" /> Log out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <>
                <Button asChild variant="ghost" size="sm">
                  <Link to="/login">Log in</Link>
                </Button>
                <Button asChild size="sm">
                  <Link to="/register">Register</Link>
                </Button>
              </>
            )}
          </nav>
        </div>
      </header>
      {!supabaseConfigured && (
        <div role="alert" className="bg-destructive px-4 py-2 text-center text-sm text-destructive-foreground">
          Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.
        </div>
      )}
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <Outlet />
      </main>
      <footer className="border-t py-6 text-center text-sm text-muted-foreground">
        © {new Date().getFullYear()} GreenCross Pharmacy · Prices in GEL
      </footer>
    </div>
  );
}

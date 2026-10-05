import { Button } from "@trainerr/ui";
import { useNavigate } from "react-router-dom";
import { ROUTE_PATHS } from "../../../routes/route-paths";
// Landing-page navbar. Static UI only: links point at in-page anchors for
// sections that don't exist yet, and Login has no behavior wired up.
const NAV_LINKS = [
  { label: "How it works", href: "#how-it-works" },
  { label: "Why Trainerrs", href: "#why-trainerrs" },
];

export function Navbar() {
   const navigate = useNavigate();
  return (
    <header className="border-b border-zinc-200/70 bg-[#F9F9FB]">
      <nav
        aria-label="Main"
        className="mx-auto grid h-16 grid-cols-[1fr_auto] items-center px-4 sm:h-[86px] sm:px-9 lg:grid-cols-[1fr_auto_1fr]"
      >
        <a href="/" aria-label="Trainerrs.ai home" className="flex items-center gap-3 justify-self-start">
          <span
            aria-hidden="true"
            className="flex size-10 items-center justify-center rounded-xl bg-[#5B3FE8] text-xl font-semibold text-white sm:size-12 sm:text-2xl"
          >
            T
          </span>
          <span className="text-2xl font-semibold tracking-tight text-zinc-900 sm:text-[28px]">
            Trainerrs<span className="text-[#5B3FE8]">.ai</span>
          </span>
        </a>

        {/* Center links: hidden below lg so they never crowd the logo on tablets. */}
        <ul className="hidden items-center gap-9 lg:flex">
          {NAV_LINKS.map((link) => (
            <li key={link.href}>
              <a
                href={link.href}
                className="text-base text-zinc-500 transition-colors hover:text-zinc-900"
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>

        <Button
          type="button"
          variant="outline"
          className="h-10 justify-self-end rounded-xl border-zinc-200 bg-white px-6 text-base font-normal text-zinc-900 shadow-sm hover:bg-zinc-50 sm:h-11 sm:px-9"
          onClick={()=>{navigate(ROUTE_PATHS.ADMIN_LOGIN)}}
        >
          Login
        </Button>
      </nav>
    </header>
  );
}

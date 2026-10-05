// Site footer. Static UI only: links point at in-page landing anchors.
const FOOTER_LINKS = [
  { label: "How it works", href: "#how-it-works" },
  { label: "For trainers", href: "#why-trainerrs" },
  { label: "For colleges", href: "#audience-heading" },
];

export function Footer() {
  return (
    <footer className="border-t border-[#5B3FE8] bg-[#0D0F24]">
      {/* Brand block and links stack below xl; from xl up the links sit
          on the right, bottom-aligned with the last line of the tagline. */}
      <div className="flex flex-col gap-10 px-4 py-12 sm:px-9 sm:py-16 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <a href="/" aria-label="Trainerrs.ai home" className="inline-flex items-center gap-3 sm:gap-4">
            <span
              aria-hidden="true"
              className="flex size-10 items-center justify-center rounded-xl bg-[#5B3FE8] text-xl font-semibold text-white sm:size-12 sm:text-2xl"
            >
              T
            </span>
            <span className="text-2xl font-semibold tracking-tight text-white sm:text-[28px]">
              Trainerrs<span className="text-[#7C66F0]">.ai</span>
            </span>
          </a>
          <p className="mt-6 max-w-[480px] text-base leading-[1.8] text-zinc-300 sm:mt-7 sm:text-[17px]">
            Helping colleges discover trusted trainers, and trainers get recognised for their expertise.
          </p>
        </div>

        <div className="flex flex-col gap-6 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-8 sm:gap-y-4">
          <nav aria-label="Footer">
            <ul className="flex flex-wrap gap-x-8 gap-y-3">
              {FOOTER_LINKS.map((link) => (
                <li key={link.label}>
                  <a
                    href={link.href}
                    className="text-base text-zinc-400 transition-colors hover:text-white sm:text-[17px]"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <p className="text-base text-zinc-400 sm:text-[17px]">© {new Date().getFullYear()} Trainerrs.ai</p>
        </div>
      </div>
    </footer>
  );
}

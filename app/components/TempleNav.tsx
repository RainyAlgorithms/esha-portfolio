"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./templeNav.module.css";

const sections = [
  { label: "Home", href: "/" },
  { label: "Experience", href: "/play" },
  { label: "Skills", href: "/play/ice" },
  { label: "Projects", href: "/play/crystal" },
  { label: "Hackathons", href: "/play/light" },
  { label: "Contact", href: "/portfolio#contact" },
];

/** Shared navigation for the game and the original portfolio fallback. */
export default function TempleNav() {
  const pathname = usePathname();

  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Link href="/" className={styles.brand} aria-label="Esha's Adventure — Home">
          <span aria-hidden="true" className={styles.symbol}>✦</span> ESHA&apos;S ADVENTURE
        </Link>
        <nav className={styles.links} aria-label="Portfolio sections">
          {sections.map(({ label, href }) => {
            const current = href === "/" ? pathname === "/" : href === "/play" ? pathname === "/play" : href === "/play/ice" ? pathname === "/play/ice" : href === "/play/crystal" ? pathname === "/play/crystal" : href === "/play/light" ? pathname === "/play/light" : false;
            return (
              <Link
                href={href}
                key={label}
                className={`${styles.link} ${current ? styles.current : ""}`}
                aria-current={current ? "page" : undefined}
              >
                {label}
              </Link>
            );
          })}
        </nav>
        <a
          className={styles.cv}
          href="/Esha_Pakalapati_ML_Dev_Resume_2025.pdf"
          target="_blank"
          rel="noopener noreferrer"
        >
          View CV <span aria-hidden="true">↗</span>
        </a>
      </div>
    </header>
  );
}

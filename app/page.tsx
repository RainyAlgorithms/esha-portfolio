"use client";

import Link from "next/link";
import Typewriter from "./components/Typewriter";
import styles from "./home.module.css";

const chapters = [
  { number: "01", name: "Experience", temple: "Forest Temple", href: "/play", tone: "forest" },
  { number: "02", name: "Skills", temple: "Ice Temple", href: "/portfolio#skills", tone: "ice" },
  { number: "03", name: "Projects", temple: "Crystal Temple", href: "/portfolio#projects", tone: "crystal" },
  { number: "04", name: "Hackathons", temple: "Light Temple", href: "/portfolio#hackathons", tone: "light" },
];

function SocialIcon({ name }: { name: "github" | "linkedin" | "cv" }) {
  if (name === "github") return <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d="M12 .8a11.2 11.2 0 0 0-3.54 21.82c.56.1.77-.24.77-.54v-2.09c-3.13.68-3.79-1.33-3.79-1.33-.51-1.3-1.25-1.65-1.25-1.65-1.03-.7.08-.68.08-.68 1.14.08 1.73 1.17 1.73 1.17 1.01 1.73 2.65 1.23 3.3.94.1-.73.4-1.23.72-1.51-2.5-.29-5.13-1.25-5.13-5.58 0-1.23.44-2.24 1.17-3.03-.12-.29-.5-1.43.11-2.98 0 0 .95-.3 3.08 1.16A10.7 10.7 0 0 1 12 6.09c.95 0 1.91.13 2.8.38 2.13-1.46 3.08-1.16 3.08-1.16.62 1.55.23 2.69.12 2.98.73.79 1.16 1.8 1.16 3.03 0 4.34-2.63 5.29-5.14 5.57.41.36.77 1.06.77 2.14v3.05c0 .3.2.65.78.54A11.2 11.2 0 0 0 12 .8Z"/></svg>;
  if (name === "linkedin") return <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d="M20.45 20.45h-3.55v-5.57c0-1.33-.03-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13ZM7.12 20.45H3.56V9h3.56v11.45ZM22.23 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.46c.97 0 1.77-.77 1.77-1.73V1.73C24 .77 23.2 0 22.23 0Z"/></svg>;
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M7 2h7l5 5v15H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z"/><path d="M14 2v6h5M9 13h6M9 17h6"/></svg>;
}

export default function Home() {
  return (
    <main className={styles.page}>
      <div className={styles.ambient} aria-hidden="true" />
      <header className={styles.nav}>
        <Link href="/" className={styles.brand} aria-label="Esha's Adventure home"><span className={styles.brandMark}>✦</span> ESHA&apos;S ADVENTURE</Link>
        <nav className={styles.navLinks} aria-label="Main navigation">
          <a href="#chapters">Chapters</a>
          <Link href="/portfolio">Browse work</Link>
          <a href="/portfolio#contact">Contact</a>
        </nav>
        <a className={styles.navCv} href="/Esha_Pakalapati_ML_Dev_Resume_2025.pdf" target="_blank" rel="noopener noreferrer">View CV <span aria-hidden="true">↗</span></a>
      </header>

      <section className={styles.hero} aria-labelledby="hero-title">
        <div className={styles.heroCopy}>
          <div className={styles.eyebrow}><span className={styles.eyebrowDot}/> A LITTLE WORLD I BUILT</div>
          <h1 id="hero-title" className={styles.heading}>Hey! I&apos;m <span className={styles.typed}><Typewriter /></span></h1>
          <p className={styles.intro}>Software engineering, machine learning, and a little childhood nostalgia. Welcome to my corner of the internet — where building things is an adventure.</p>
          <p className={styles.detail}>Currently automating ML pipelines at <strong>Airbus</strong>. I love building intelligent, thoughtful experiences for real people.</p>
          <div className={styles.actions}>
            <Link href="/play" className={styles.primary}>Enter the Adventure <span aria-hidden="true">→</span></Link>
            <Link href="/portfolio" className={styles.secondary}>Browse my work <span aria-hidden="true">↗</span></Link>
          </div>
          <div className={styles.socials} aria-label="My links">
            <a href="https://github.com/rainyalgorithms" aria-label="GitHub profile" target="_blank" rel="noopener noreferrer"><SocialIcon name="github"/><span>GitHub</span></a>
            <a href="https://linkedin.com/in/esha-pakalapati/" aria-label="LinkedIn profile" target="_blank" rel="noopener noreferrer"><SocialIcon name="linkedin"/><span>LinkedIn</span></a>
            <a href="/Esha_Pakalapati_ML_Dev_Resume_2025.pdf" aria-label="View CV PDF" target="_blank" rel="noopener noreferrer"><SocialIcon name="cv"/><span>Resume</span></a>
          </div>
        </div>

        <div className={styles.heroArt}>
          <div className={styles.artCave} aria-hidden="true">
            <div className={styles.artArch} />
            <div className={styles.vineLeft} />
            <div className={styles.vineRight} />
            <div className={styles.artFloor} />
            <span className={styles.fireOrb}/><span className={styles.waterOrb}/>
            <span className={styles.sparkleOne}>✦</span><span className={styles.sparkleTwo}>✧</span>
          </div>
          <div className={styles.photoFrame}>
            {/* Your original photograph remains unchanged. */}
            <img src="/me.jpg" alt="Esha Pakalapati" className={styles.photo} />
          </div>
          <img
            src="/elemental-ring.png"
            alt=""
            aria-hidden="true"
            className={styles.photoRing}
          />
          <div className={styles.artLabel}><span className={styles.artLabelStar}>✦</span> THE PERSON BEHIND THE ADVENTURE</div>
        </div>
      </section>

      <section className={styles.chapterSection} id="chapters" aria-labelledby="chapters-title">
        <div className={styles.sectionIntro}>
          <div><span className={styles.sectionKicker}>CHOOSE YOUR PATH</span><h2 id="chapters-title">Explore the chapters</h2></div>
          <p>Play around, or jump straight to what interests you. Nothing important is locked behind a puzzle.</p>
        </div>
        <div className={styles.chapterGrid}>
          {chapters.map((chapter) => (
            <Link href={chapter.href} key={chapter.number} className={`${styles.chapterCard} ${styles[chapter.tone]}`}>
              <span className={styles.chapterNumber}>CHAPTER {chapter.number}</span>
              <span className={styles.chapterName}>{chapter.name}</span>
              <span className={styles.chapterFooter}>{chapter.temple}<span aria-hidden="true">↗</span></span>
            </Link>
          ))}
        </div>
        <div className={styles.bottomLinks}>
          <Link href="/portfolio#contact">Say hello <span aria-hidden="true">↗</span></Link>
          <span>Beyond Code — a separate space for life outside tech — is coming later.</span>
        </div>
      </section>
      <footer className={styles.footer}><span>Made with curiosity & a little nostalgia.</span><span>© 2026 Esha Pakalapati</span></footer>
    </main>
  );
}

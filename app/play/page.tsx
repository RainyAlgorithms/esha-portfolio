"use client";

import GameScreen from "../components/GameScreen";
import TempleNav from "../components/TempleNav";
import { usePortfolioData } from "../hooks/usePortfolioData";

type Experience = {
  id: number;
  title: string;
  company: string;
  location?: string | null;
  start_date: string;
  end_date?: string | null;
  description: string[] | null;
  skills: string[] | null;
  type?: string | null;
};

function formatMonth(date: string | null | undefined) {
  if (!date) return "Present";
  const [year, month] = date.split("-").map(Number);
  if (!year || !month || month < 1 || month > 12) return date;
  return new Intl.DateTimeFormat("en-CA", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, 1)));
}

export default function PlayPage() {
  const { data, loading, error } = usePortfolioData<Experience>("experience");
  const experiences = [...data].sort((a, b) =>
    (b.start_date ?? "").localeCompare(a.start_date ?? "")
  );

  return (
    <>
      <TempleNav />
      <GameScreen />

      <section className="forest-experience" id="experience" aria-labelledby="forest-experience-title">
        <div className="forest-experience__inner">
          <div className="forest-experience__eyebrow">FOREST TEMPLE · CHAPTER 01</div>
          <h2 id="forest-experience-title">Experience discoveries</h2>
          <p className="forest-experience__intro">
            Explore the temple above, or discover the work behind the adventure here.
            Select a role to read about the technologies and accomplishments.
          </p>

          {loading && <p role="status" className="forest-experience__notice">Loading experience from Supabase…</p>}
          {!loading && error && (
            <div role="alert" className="forest-experience__error">
              Couldn&apos;t load experience from the API ({error}). Make sure your FastAPI backend is running on port 8000.
            </div>
          )}
          {!loading && !error && experiences.length === 0 && (
            <p className="forest-experience__notice">No experience entries are available yet.</p>
          )}

          {!loading && !error && (
            <div className="forest-experience__list">
              {experiences.map((job, index) => (
                <details key={job.id} className="forest-experience__card" open={index === 0}>
                  <summary className="forest-experience__summary">
                    <span className="forest-experience__gem" aria-hidden="true">◆</span>
                    <span className="forest-experience__heading">
                      <span className="forest-experience__company">{job.company}</span>
                      <strong>{job.title}</strong>
                      <span className="forest-experience__meta">
                        {formatMonth(job.start_date)} – {formatMonth(job.end_date)}
                        {job.location ? ` · ${job.location}` : ""}
                      </span>
                    </span>
                    <span className="forest-experience__expand" aria-hidden="true">＋</span>
                  </summary>
                  <div className="forest-experience__body">
                    {Array.isArray(job.description) && job.description.length > 0 && (
                      <ul>
                        {job.description.map((point, i) => <li key={i}>{point}</li>)}
                      </ul>
                    )}
                    {Array.isArray(job.skills) && job.skills.length > 0 && (
                      <div className="forest-experience__skills" aria-label="Technologies used">
                        {job.skills.map((skill, i) => <span key={`${skill}-${i}`}>{skill}</span>)}
                      </div>
                    )}
                  </div>
                </details>
              ))}
            </div>
          )}
          <p className="forest-experience__footer">Content is fetched live from your Supabase Experience table via FastAPI.</p>
        </div>
      </section>

      <style jsx>{`
        .forest-experience { padding: 60px 20px 88px; color: #f0eed6; background: radial-gradient(ellipse at 50% 0%, #29371f 0%, #101810 55%, #0c120c 100%); }
        .forest-experience__inner { max-width: 880px; margin: 0 auto; }
        .forest-experience__eyebrow { font-size: 11px; letter-spacing: .22em; font-weight: 800; color: #bdc794; margin-bottom: 14px; }
        .forest-experience h2 { font-size: clamp(28px, 4vw, 44px); font-weight: 750; line-height: 1.12; color: #fcf8df; margin: 0 0 14px; }
        .forest-experience__intro { max-width: 650px; line-height: 1.7; color: #c1c9b8; margin: 0 0 30px; }
        .forest-experience__notice { padding: 22px; color: #d5ddc5; }
        .forest-experience__error { border: 1px solid #a86b59; color: #ffe4d9; background: #3b2420; border-radius: 14px; padding: 16px; line-height: 1.6; }
        .forest-experience__list { display: grid; gap: 14px; }
        .forest-experience__card { background: linear-gradient(120deg, #25321f, #1a2519); border: 1px solid #506142; border-radius: 16px; box-shadow: 0 9px 25px #0004; overflow: hidden; }
        .forest-experience__card[open] { border-color: #97a86a; }
        .forest-experience__summary { cursor: pointer; display: flex; align-items: center; gap: 18px; padding: 23px 24px; list-style: none; }
        .forest-experience__summary::-webkit-details-marker { display: none; }
        .forest-experience__summary:focus-visible { outline: 3px solid #dfcf70; outline-offset: -3px; }
        .forest-experience__gem { font-size: 26px; color: #cbda74; text-shadow: 0 0 14px #b6d85388; flex: 0 0 30px; }
        .forest-experience__heading { display: flex; flex: 1; flex-direction: column; min-width: 0; gap: 5px; }
        .forest-experience__company { font-size: 13px; color: #c8d99d; font-weight: 650; }
        .forest-experience__heading strong { font-size: clamp(17px, 2.4vw, 22px); color: #fffbe8; }
        .forest-experience__meta { font-size: 13px; color: #b9c2ad; line-height: 1.5; }
        .forest-experience__expand { font-size: 23px; color: #dde9aa; transition: transform .2s; }
        .forest-experience__card[open] .forest-experience__expand { transform: rotate(45deg); }
        .forest-experience__body { padding: 0 26px 25px 72px; }
        .forest-experience__body ul { margin: 0 0 20px; padding-left: 20px; color: #e0e5d8; line-height: 1.7; }
        .forest-experience__body li + li { margin-top: 9px; }
        .forest-experience__body li::marker { color: #bfcc83; }
        .forest-experience__skills { display: flex; flex-wrap: wrap; gap: 8px; }
        .forest-experience__skills span { font-size: 12px; border-radius: 999px; padding: 6px 11px; color: #e4ecc5; border: 1px solid #677c4d; background: #35462b; }
        .forest-experience__footer { color: #94a58c; font-size: 12px; margin-top: 22px; }
        @media(max-width:600px) { .forest-experience { padding: 40px 16px 65px; } .forest-experience__summary { padding: 18px 15px; gap: 10px; } .forest-experience__body { padding: 0 15px 20px 35px; } .forest-experience__gem { font-size: 20px; flex-basis: 24px; } }
      `}</style>
    </>
  );
}

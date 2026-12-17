"use client"

import { useEffect, useRef, useState } from "react"
import {
  ArrowDownRight, ArrowRight, AudioLines, BriefcaseBusiness, CalendarDays, Check,
  ChevronDown, Clock3, ExternalLink, Globe2, MessageCircle,
  Mic, Presentation, Sparkles, Target, Timer, Users, Video, X,
} from "lucide-react"
import { track } from "./checkout"
import SeatModal from "./seat-modal"
import RegistrationToast from "./registration-toast"
import {
  bonuses, choices, coachHighlights, event, faqs, framework, inclusions,
  masterclass, mediaCredits, organisations, outcomes, painPoints, practiceExamples,
  ratings, segments, testimonials, transformation,
} from "./content"

const offer = `₹${event.price}`
const attributionKeys = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid"]
const audienceIcons = [Presentation, Users, BriefcaseBusiness, MessageCircle]
const outcomeIcons = [Mic, Target, Presentation, Users, BriefcaseBusiness, MessageCircle]
const countdownUnits = [["days", 86400], ["hr", 3600], ["min", 60], ["sec", 1]]

function Countdown({ remaining }) {
  return (
    <div className="countdown">
      <span><CalendarDays size={15} aria-hidden="true" /> {event.date
        ? [event.date, event.time].filter(Boolean).join(" · ")
        : "Upcoming live masterclass with Roy"}</span>
      {event.startAt && remaining !== 0 ? (
        <div className="countdown-units" role="timer" aria-label="Time until the masterclass" aria-live="off">
          {countdownUnits.map(([unit, divisor], index) => {
            const value = remaining === null ? 0 : Math.floor(remaining / divisor) % (index === 0 ? Infinity : index === 1 ? 24 : 60)
            return <span key={unit}><strong>{remaining === null ? "–" : String(value).padStart(2, "0")}</strong><small>{unit}</small></span>
          })}
        </div>
      ) : <span>{event.startAt ? "Session date has passed" : `${event.duration} · ${offer} per seat`}</span>}
    </div>
  )
}

function SectionTitle({ id, kicker, title, children }) {
  return <div className="section-title">
    {kicker && <p className="eyebrow">{kicker}</p>}
    <h2 id={id}>{title}</h2>
    {children && <p className="section-summary">{children}</p>}
  </div>
}

function Schedule({ compact = false }) {
  const details = [
    [CalendarDays, "Date", event.date || "19th December 2026"],
    [Clock3, "Time", event.time || "11 AM IST | 2hrs"],
    [Globe2, "Language", event.language || "English"],
    [Video, "Platform", event.platform || "Zoom"],
  ]
  return <dl className={`schedule${compact ? " schedule-compact" : ""}`}>
    {details.map(([Icon, label, value]) => <div key={label}>
      <span className="icon-box"><Icon size={18} aria-hidden="true" /></span>
      <div><dt>{label}</dt><dd>{value}</dd></div>
    </div>)}
  </dl>
}

function BulletList({ items, icon: Icon = Check }) {
  return <ul className="bullet-list">{items.map(item => <li key={item}>
    <Icon size={17} aria-hidden="true" /><span>{item}</span>
  </li>)}</ul>
}

function FrameworkGraphic() {
  return <div className="framework-graphic" aria-hidden="true">
    <span className="framework-color framework-top" />
    <span className="framework-color framework-left" />
    <span className="framework-color framework-right" />
    <span className="framework-graphic-point">Point</span>
    <span className="framework-graphic-example">Example</span>
    <span className="framework-graphic-takeaway">Takeaway</span>
    <span className="framework-graphic-center"><MessageCircle size={27} /><small>Clear<br />answers</small></span>
  </div>
}

export default function Landing() {
  const [segment, setSegment] = useState("")
  const [attribution, setAttribution] = useState({})
  const [remaining, setRemaining] = useState(null)
  const dialog = useRef(null)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const selected = segments.find(({ id }) => id === params.get("segment"))
    const fields = Object.fromEntries(
      attributionKeys.flatMap(key => params.has(key) ? [[key, params.get(key).slice(0, 300)]] : [])
    )
    if (selected) {
      setSegment(selected.id)
      fields.segment = selected.id
    }
    setAttribution(fields)
    track("MasterclassViewed", fields)
  }, [])

  useEffect(() => {
    if (!event.startAt) return
    const start = Date.parse(event.startAt)
    const update = () => setRemaining(Math.max(0, Math.ceil((start - Date.now()) / 1000)))
    update()
    const timer = window.setInterval(update, 1000)
    return () => window.clearInterval(timer)
  }, [])

  const matched = segments.find(({ id }) => segment === id)
  const ordered = matched ? [matched, ...segments.filter(({ id }) => id !== segment)] : segments

  function register(placement) {
    track("BookingAvailabilityViewed", attribution, { placement })
    dialog.current?.showModal()
  }

  function cta(placement) {
    return <button type="button" className="button" onClick={() => register(placement)}>
      Book my seat for {offer} <ArrowRight size={18} aria-hidden="true" />
    </button>
  }

  function timer(placement) {
    return <div className="timer-band" data-placement={placement}><div className="wrap"><Countdown remaining={remaining} /></div></div>
  }

  const sessionFaqs = [
    ...faqs,
    ...(event.confirmationDetails ? [["How do I join the session?", event.confirmationDetails]] : []),
    ...(event.replayDetails ? [["Will there be a recording?", event.replayDetails]] : []),
  ]

  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <main id="main">

        <section className="hero" id="hero" aria-labelledby="hero-title">
          <div className="wrap">
            <div className="hero-copy hero-copy-centered">
              <p className="hero-kicker"><AudioLines size={16} aria-hidden="true" /> {masterclass.label}</p>
              <h1 id="hero-title">Learn how to communicate so powerfully that you <em>2X Your Income</em>, own every room, and <em>get treated like a leader</em></h1>
              <p className="hero-intro">Even if you’ve been doing the work for years, but still feel <strong>underpaid, overlooked, or underestimated</strong></p>
            </div>
            <div className="hero-grid hero-grid-split">
              <div className="hero-coach-col">
                <div className="hero-vsl" role="region" aria-label="Masterclass VSL">
                  <div className="hero-vsl-badge">VSL Video</div>
                  <p>Watch how this framework works</p>
                </div>
                <p className="hero-proof"><strong>{ratings[0].value}</strong> learners felt improvement in their communication</p>
              </div>
              <div className="hero-details">
                <h2>Workshop Details</h2>
                <Schedule />
                <div className="hero-action">{cta("hero")}</div>
                <div className="hero-social-proof">
                  <div className="hero-trained-row">
                    <div className="hero-avatars" aria-hidden="true">
                      <img src="https://i.pravatar.cc/64?img=11" alt="" />
                      <img src="https://i.pravatar.cc/64?img=32" alt="" />
                      <img src="https://i.pravatar.cc/64?img=12" alt="" />
                      <img src="https://i.pravatar.cc/64?img=47" alt="" />
                    </div>
                    <strong>10,000+ Trained</strong>
                  </div>
                  <p className="hero-rating-row">
                    <span className="hero-stars" aria-hidden="true">★★★★★</span>
                    <span>4.9/5 Rating avg. score</span>
                  </p>
                </div>
              </div>
            </div>
            <div className="hero-learn">
              <h3>In this workshop, you’ll learn how to:</h3>
              <ul className="hero-learn-list">
                {[
                  "Influence outcomes in meetings and high-stakes conversations",
                  "Speak with clarity, claim authority, and presence",
                  "Build Confidence and fluency in English Speaking",
                  "Communicate confidently in front of Senior Leaders",
                ].map(item => (
                  <li key={item}><Check size={17} aria-hidden="true" /><span>{item}</span></li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="section credits-section" id="credits" aria-labelledby="credits-title">
          <div className="wrap">
            <SectionTitle id="credits-title" title={<>My communication skills have helped me land work on <em>famous movies &amp; shows</em></>}>
              Roy’s visual effects and artist development career spans major Hollywood blockbusters and series.
            </SectionTitle>
          </div>
          <div className="credits-marquee" aria-label="Famous movies and shows Roy has worked on">
            <ul className="credits-track">
              {[0, 1].map(loop =>
                [
                  ["Snow White", "Visual Effects Training & Development Artist"],
                  ["Mufasa: The Lion King", "Visual Effects Training & Artist Development"],
                  ["Sonic the Hedgehog 3", "Training & Artist Development"],
                  ["Transformers One", "Training & Artist Development"],
                  ["Orion and the Dark", "Training & Artist Development"],
                  ["Ant-Man and the Wasp: Quantumania", "Training & Artist Development"],
                  ["House of the Dragon", "Visual Effects Artist"],
                  ["Man of Steel", "Roto Animator"],
                  ["World War Z", "Animator: MPC"],
                  ["Wrath of the Titans", "Roto Artist"],
                  ["John Carter", "Rotomation"],
                  ["1911", "Roto Animator"],
                  ["Harry Potter and the Deathly Hallows: Part 2", "Roto Animator"],
                  ["X-Men: First Class", "Roto Artist"],
                ].map(([title, role]) => (
                  <li key={`${loop}-${title}`} aria-hidden={loop === 1 ? "true" : undefined}>
                    <strong>{title}</strong>
                    <span>{role}</span>
                  </li>
                ))
              )}
            </ul>
          </div>
        </section>

        <section className="section section-muted" id="eligibility" aria-labelledby="eligibility-title">
          <div className="wrap">
            <SectionTitle id="eligibility-title" title={<>This masterclass is for <em>professionals who want to be heard</em></>} />
            <ul className="audience-list">
              {ordered.map(item => {
                const Icon = audienceIcons[segments.indexOf(item)]
                return <li key={item.id} className={item.id === segment ? "matched" : undefined}>
                  <span className="icon-box"><Icon size={22} aria-hidden="true" /></span>
                  <div><h3>{item.label}</h3><p>{item.description}</p></div>
                </li>
              })}
            </ul>
            <div className="section-cta">{cta("eligibility")}</div>
          </div>
        </section>

        <section className="section" id="pain-points" aria-labelledby="pain-title">
          <div className="wrap">
            <SectionTitle id="pain-title" title={<>Does this <em>sound like you?</em></>}>
              Think about the last time you had to speak under pressure.
            </SectionTitle>
            <ul className="pain-grid">{painPoints.map(point => <li key={point}>
              <ArrowDownRight size={17} aria-hidden="true" /><span>{point}</span>
            </li>)}</ul>
            <div className="section-cta">{cta("pain_points")}</div>
          </div>
        </section>



        <section className="section section-muted" id="outcomes" aria-labelledby="outcomes-title">
          <div className="wrap">
            <SectionTitle id="outcomes-title" title={<>What you’ll learn in <em>this masterclass</em></>}>
              Discover how to communicate like a true leader and earn the respect you deserve
            </SectionTitle>
            <div className="outcome-grid">
              {outcomes.map(([title, description], index) => {
                const Icon = outcomeIcons[index]
                return <article key={title}><span className="icon-box"><Icon size={24} aria-hidden="true" /></span><h3>{title}</h3><p>{description}</p></article>
              })}
            </div>
            <div className="section-cta">{cta("outcomes")}</div>
          </div>
        </section>

        <section className="section" id="framework" aria-labelledby="framework-title">
          <div className="wrap">
            <SectionTitle id="framework-title" title="What Leaders Say About Roy" />
            <div className="leader-testimonials-grid">
              {[
                {
                  quote: "Before joining the programme, I would often hesitate before speaking, especially in front of senior colleagues. I always had ideas, but putting them into words confidently was a challenge. The sessions helped me overcome that hesitation and express myself much more clearly. I now feel far more confident participating in meetings and conversations.",
                  name: "Dr. Arvind Kulkarni",
                  role: "Senior Medical Director",
                },
                {
                  quote: "I always found it challenging to present my ideas in front of an audience. Even when I knew my subject well, I struggled to communicate it effectively. This programme has completely changed the way I approach presentations. I am now much more confident, structured and articulate when speaking in front of others.",
                  name: "CA Neha Deshmukh",
                  role: "Finance Controller",
                },
                {
                  quote: "One of the biggest challenges in my professional life was communicating my ideas effectively to senior management. I knew what I wanted to say, but often struggled to convey it with the right confidence and clarity. The training helped me develop a much stronger communication style. I can now express my thoughts more effectively and make my contributions count.",
                  name: "Mr. Rajeshwar Nair",
                  role: "VP Operations",
                },
                {
                  quote: "I used to get nervous during interviews, particularly when I had to explain my experience or answer unexpected questions in English. Despite having the necessary skills and knowledge, I wasn't always able to communicate them effectively. The programme helped me become more fluent, confident and composed. I now feel much better prepared to present myself and my abilities.",
                  name: "Ms. Priyanka Iyer",
                  role: "Senior Product Analyst",
                },
                {
                  quote: "Being able to communicate effectively with your team is essential, but it doesn't always come naturally. I previously struggled to explain my thoughts clearly and ensure that my team understood what I was trying to communicate. The sessions helped me become a better communicator and express my expectations, ideas and feedback with much greater clarity.",
                  name: "Mr. Siddharth Chatterjee",
                  role: "Engineering Manager",
                },
                {
                  quote: "I have always understood English, but speaking fluently and confidently was a different challenge altogether. I would often pause, search for words or second guess myself while speaking. The programme helped me work on these difficulties and develop greater confidence in everyday professional communication. It has made a noticeable difference in how I interact with people.",
                  name: "Dr. Meenakshi Verma",
                  role: "Head of Learning & Development",
                },
              ].map(({ quote, name, role }) => (
                <article className="leader-quote-card" key={name}>
                  <span className="leader-quote-mark" aria-hidden="true">“</span>
                  <p className="leader-quote-text">{quote}</p>
                  <footer className="leader-quote-author">
                    <strong>{name}</strong>
                    <span>{role}</span>
                  </footer>
                </article>
              ))}
            </div>
            <div className="section-cta">{cta("framework")}</div>
          </div>
        </section>

        <section className="proof-band organisations-band" id="organisations" aria-labelledby="organisations-title">
          <div className="wrap">
            <h2 id="organisations-title">Roy has mentored professionals from</h2>
            <div className="company-cards">
              <div className="company-card">
                <img src="https://upload.wikimedia.org/wikipedia/commons/2/2f/Google_2015_logo.svg" alt="Google" loading="lazy" />
              </div>
              <div className="company-card">
                <img src="https://upload.wikimedia.org/wikipedia/commons/1/1a/Axis_Bank_logo.svg" alt="Axis Bank" loading="lazy" />
              </div>
              <div className="company-card">
                <img src="https://upload.wikimedia.org/wikipedia/commons/9/96/Microsoft_logo_%282012%29.svg" alt="Microsoft" loading="lazy" />
              </div>
              <div className="company-card">
                <img src="https://upload.wikimedia.org/wikipedia/commons/9/95/Infosys_logo.svg" alt="Infosys" loading="lazy" />
              </div>
            </div>
          </div>
        </section>

        <section className="section" id="transformation" aria-labelledby="transformation-title">
          <div className="wrap">
            <SectionTitle id="transformation-title" title="Your Transformation">Before &amp; After the Masterclass</SectionTitle>
            <div className="compare-grid transformation-grid">
              <article>
                <h3 className="transformation-badge transformation-before">Before</h3>
                <BulletList items={[
                  "Nervous during meetings",
                  "Forget words mid-sentence",
                  "Avoid opportunities to speak",
                  "Feel invisible despite experience",
                  "Lack confidence with seniors",
                  "Struggle with presentations",
                ]} icon={X} />
              </article>
              <article>
                <h3 className="transformation-badge transformation-after">After</h3>
                <BulletList items={[
                  "Speak with confidence anytime",
                  "Structure thoughts instantly",
                  "Lead conversations like a pro",
                  "Command attention and respect",
                  "Engage confidently at all levels",
                  "Present with authority",
                ]} />
              </article>
            </div>
            <div className="section-cta">{cta("transformation")}</div>
          </div>
        </section>

        <section className="section mentor-opt-1" id="mentor" aria-labelledby="mentor-title-1">
          <div className="wrap">
            <SectionTitle id="mentor-title-1" title={<>Meet <em>Roy</em>, your communication coach</>} />
            <div className="m1-layout">
              <figure className="m1-portrait">
                <img src={masterclass.portrait} alt={masterclass.coach} width="320" height="360" loading="lazy" />
                <figcaption>
                  <strong>{masterclass.coach}</strong>
                  <span>Masterclass Instructor</span>
                </figcaption>
              </figure>
              <div className="m1-content">
                <p className="m1-bio">{masterclass.bio}</p>
                <dl className="m1-stats">
                  {[...ratings, { label: "Live masterclass", value: event.duration }, { label: "Average rating", value: "4.9+" }]
                    .map(({ label, value }) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
                </dl>
                <ul className="m1-highlights">{coachHighlights.map(item => <li key={item}><Check size={17} aria-hidden="true" /><span>{item}</span></li>)}</ul>
              </div>
            </div>
          </div>
        </section>

        <section className="section" id="stories" aria-labelledby="stories-title">
          <div className="wrap">
            <SectionTitle id="stories-title" title="Success Stories">
              Join 10,000+ ambitious professionals who transform their confidence
            </SectionTitle>
            <div className="story-grid">
              {[1, 2, 3].map(num => (
                <figure className="story-card" key={num}>
                  <video src={`/testimonials/testimonial-${num}.mp4`} controls preload="metadata" aria-label={`Success story ${num}`} />
                </figure>
              ))}
            </div>
          </div>
        </section>

        <section className="section offer-section" id="offer" aria-labelledby="offer-title">
          <div className="wrap">
            <SectionTitle id="offer-title" kicker="Live online masterclass" title="Secure your spot today">
              Spend {event.duration} practising how to get to the point and make it heard.
            </SectionTitle>
            <article className="offer-card">
              <p className="offer-urgency-pill">Over 91% seats filled up. Hurry.</p>
              <div className="offer-price"><span>{masterclass.name}</span><strong><s>₹999</s> {offer}/- Only</strong><small>One seat in the live session</small></div>
              <Schedule compact />
              <div className="offer-included"><h3>What’s included</h3><BulletList items={inclusions} /></div>
              <p className="offer-seats-left">Last 9 seats remaining. Join before it’s too late.</p>
              <div className="section-cta">{cta("offer")}</div>
            </article>
          </div>
        </section>

        <section className="section section-muted" id="decision" aria-labelledby="decision-title">
          <div className="wrap">
            <SectionTitle id="decision-title" title="You’ve got two choices now" />
            <div className="compare-grid decision-grid">
              {choices.map(({ title, points }, index) => <article key={title}><h3>{title}</h3><BulletList items={points} icon={index === 0 ? ArrowDownRight : Check} /></article>)}
            </div>
            <div className="section-cta">{cta("decision")}</div>
          </div>
        </section>



        <section className="section faq-section" id="faq" aria-labelledby="faq-title">
          <div className="wrap">
            <SectionTitle id="faq-title" title="Frequently asked questions" />
            <div className="faq-list">
              {sessionFaqs.map(([question, answer], index) => <details key={question} open={index === 0}>
                <summary>{question}<ChevronDown size={19} aria-hidden="true" /></summary><p>{answer}</p>
              </details>)}
            </div>
          </div>
        </section>
      </main>

      <footer className="footer">
        <div className="wrap"><AudioLines size={18} aria-hidden="true" /><strong>{masterclass.name} with {masterclass.coach}</strong></div>
      </footer>

      <aside className="sticky" aria-label="Masterclass registration">
        <div className="wrap sticky-inner">
          <span className="sticky-urgency">Last 9 seats remaining. Join before it’s too late.</span>
          {cta("sticky")}
        </div>
      </aside>
      <RegistrationToast />
      <SeatModal dialog={dialog} />
    </>
  )
}

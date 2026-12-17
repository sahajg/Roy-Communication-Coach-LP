import { useRef, useState } from "react"
import { X } from "lucide-react"
import { event } from "./content"

const registrationEndpoint = process.env.NEXT_PUBLIC_REGISTRATION_ENDPOINT ||
  (process.env.NODE_ENV === "production"
    ? "https://srrrcswkcjqqfyevmcrx.supabase.co/functions/v1/register"
    : "")

export default function SeatModal({ dialog }) {
  const requestId = useRef(null)
  const sending = useRef(false)
  const [status, setStatus] = useState("idle")
  const [error, setError] = useState("")

  async function handleSubmit(submission) {
    submission.preventDefault()
    if (sending.current) return
    if (!registrationEndpoint) {
      setError("Registration is temporarily unavailable. Please try again later.")
      return
    }

    const fields = Object.fromEntries(new FormData(submission.currentTarget))
    requestId.current ??= crypto.randomUUID()
    sending.current = true
    setStatus("saving")
    setError("")

    try {
      const response = await fetch(registrationEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...fields, submission_id: requestId.current }),
        signal: AbortSignal.timeout(15000),
      })
      const result = await response.json()

      if (response.ok && result.saved === true) {
        setStatus("saved")
        return
      }

      setError(response.status === 400
        ? "Check your name, email, phone number and experience, then try again."
        : "We couldn’t save your registration. Please try again.")
    } catch {
      setError("We couldn’t confirm your registration. Please try again.")
    } finally {
      sending.current = false
    }
    setStatus("idle")
  }

  function resetError() {
    requestId.current = null
    setError("")
  }

  return (
    <dialog ref={dialog} className="seat-modal" aria-labelledby="seat-modal-title">
      <button type="button" className="seat-modal-close" aria-label="Close" onClick={() => dialog.current?.close()}>
        <X size={18} aria-hidden="true" />
      </button>
      <h2 id="seat-modal-title">{status === "saved" ? "Registration received" : "Save My Seat"}</h2>
      {status === "saved" ? (
        <>
          <p className="seat-modal-sub" role="status">We’ve saved your details. To reserve a paid seat, continue to checkout.</p>
          <a className="button seat-modal-payment" href={event.registrationUrl}>Continue to Razorpay · ₹{event.price}</a>
        </>
      ) : (
        <>
          <p className="seat-modal-sub">
            {event.date ? [event.date, event.time].filter(Boolean).join(" at ") : event.duration + " · Live online with Roy"}
          </p>
          <form className="seat-modal-form" onSubmit={handleSubmit} onChange={resetError} aria-busy={status === "saving"}>
            <label>
              <span>Your Name</span>
              <input type="text" name="name" placeholder="Name" autoComplete="name" maxLength={100} disabled={status === "saving"} required />
            </label>
            <label>
              <span>Your Email Address</span>
              <input type="email" name="email" placeholder="Email" autoComplete="email" maxLength={254} disabled={status === "saving"} required />
            </label>
            <label>
              <span>Your Phone Number</span>
              <input type="tel" name="phone" placeholder="Your Phone Number" autoComplete="tel" maxLength={30} disabled={status === "saving"} required />
            </label>
            <label>
              <span>Experience (Years)</span>
              <input type="text" name="experience" placeholder="Years of Experience" maxLength={80} disabled={status === "saving"} required />
            </label>
            <div hidden>
              <label>Website<input type="text" name="website" tabIndex={-1} autoComplete="off" /></label>
            </div>
            <button type="submit" className="button seat-modal-submit" disabled={status === "saving"}>
              {status === "saving" ? "Saving…" : "Register Now"}
            </button>
          </form>
          {error && <p className="seat-modal-error" role="alert">{error}</p>}
        </>
      )}
    </dialog>
  )
}

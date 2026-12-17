"use client"

import { useEffect, useRef, useState } from "react"
import { Check, X } from "lucide-react"
import { recentRegistrants } from "./content"

const visibleFor = 7_000
const dismissedKey = "roy-registrations-dismissed-v2"

export default function RegistrationToast() {
  const [message, setMessage] = useState("")
  const [dismissed, setDismissed] = useState(false)
  const toast = useRef(null)

  useEffect(() => {
    if (dismissed) return
    const names = recentRegistrants
    if (names.length === 0) return
    try {
      if (window.sessionStorage.getItem(dismissedKey) === "yes") return
    } catch {
      // The toast can still be dismissed for the current page if storage is unavailable.
    }

    let nextTimer
    let hideTimer
    let previous = ""
    function hide() {
      if (toast.current?.matches(":hover, :focus-within")) {
        hideTimer = window.setTimeout(hide, 750)
        return
      }
      setMessage("")
    }

    function show() {
      if (document.visibilityState === "visible" && !document.querySelector(".seat-modal[open]") && !toast.current) {
        const choices = names.filter(candidate => candidate !== previous || names.length === 1)
        previous = choices[Math.floor(Math.random() * choices.length)]
        setMessage(previous)
        hideTimer = window.setTimeout(hide, visibleFor)
      }
      schedule(22_000, 38_000)
    }

    function schedule(min, max) {
      nextTimer = window.setTimeout(show, min + Math.random() * (max - min))
    }

    schedule(8_000, 14_000)
    return () => {
      window.clearTimeout(nextTimer)
      window.clearTimeout(hideTimer)
    }
  }, [dismissed])

  function dismiss() {
    setMessage("")
    setDismissed(true)
    try {
      window.sessionStorage.setItem(dismissedKey, "yes")
    } catch {
      // The current page state records the dismissal.
    }
  }

  if (!message) return null

  return (
    <aside ref={toast} className="registration-toast" aria-label="Masterclass registration activity">
      <span className="registration-toast-icon"><Check size={20} aria-hidden="true" /></span>
      <strong>{message} registered for the masterclass</strong>
      <button type="button" onClick={dismiss} aria-label="Dismiss masterclass pop-ups"><X size={17} aria-hidden="true" /></button>
    </aside>
  )
}

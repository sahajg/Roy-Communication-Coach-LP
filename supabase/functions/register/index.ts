const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
}

function reply(status: number, body: Record<string, unknown>) {
  return Response.json(body, { status, headers: cors })
}

type MetaLeadConfig = { datasetId: string; token: string; testCode?: string; userAgent: string }

function metaLeadConfig(email: string, request: Request): MetaLeadConfig | undefined {
  const mode = Deno.env.get("META_CAPI_MODE")
  const datasetId = Deno.env.get("META_CAPI_DATASET_ID") ?? ""
  const token = Deno.env.get("META_CAPI_ACCESS_TOKEN")
  const userAgent = request.headers.get("user-agent")
  if (!/^\d{5,30}$/.test(datasetId) || !token || !userAgent) return

  if (mode === "test") {
    const testCode = Deno.env.get("META_CAPI_TEST_EVENT_CODE")
    const testEmail = Deno.env.get("META_CAPI_TEST_EMAIL")?.trim().toLowerCase()
    if (!testCode || email !== testEmail || !email.endsWith(".invalid")) return
    return { datasetId, token, testCode, userAgent }
  }

  if (mode === "live") return { datasetId, token, userAgent }
}

async function matchHash(value: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value))
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("")
}

async function sendMetaLead(
  config: MetaLeadConfig,
  submissionId: string,
  submittedAt: string,
  email: string,
  phone: string,
) {
  const eventTime = Math.floor(Date.parse(submittedAt) / 1000)
  if (!Number.isFinite(eventTime)) throw new Error("Invalid submission timestamp")
  const [emailHash, phoneHash] = await Promise.all([matchHash(email), matchHash(phone.slice(1))])
  const event = {
    event_name: "Lead",
    event_id: submissionId,
    event_time: eventTime,
    action_source: "website",
    event_source_url: "https://roy-speak-with-impact.vercel.app/",
    user_data: { em: [emailHash], ph: [phoneHash], client_user_agent: config.userAgent },
  }
  const body = JSON.stringify({
    data: [event],
    ...(config.testCode ? { test_event_code: config.testCode } : {}),
  })
  const endpoint = "https://graph.facebook.com/v25.0/" + config.datasetId + "/events"

  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { Authorization: "Bearer " + config.token, "Content-Type": "application/json" },
        body,
        signal: AbortSignal.timeout(5000),
      })
      if (response.ok && (await response.json()).events_received === 1) {
        console.info("Meta CAPI accepted a Lead", config.testCode ? "test" : "live")
        return
      }
      if (response.status !== 429 && response.status < 500) {
        console.error("Meta CAPI rejected a Lead", response.status)
        return
      }
    } catch {
      // Retry with the same event ID after a network error.
    }
    if (attempt < 2) await new Promise((resolve) => setTimeout(resolve, 500 * (attempt + 1)))
  }
  console.error("Meta CAPI Lead delivery failed after three attempts")
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors })
  if (request.method !== "POST") return reply(405, { saved: false })

  const raw = await request.text()
  if (raw.length > 4096) return reply(413, { saved: false })

  let fields
  try {
    fields = JSON.parse(raw)
  } catch {
    return reply(400, { saved: false })
  }

  const field = (name: string) => typeof fields?.[name] === "string" ? fields[name].trim() : ""
  const submissionId = field("submission_id")
  const name = field("name")
  const email = field("email").toLowerCase()
  const enteredPhone = field("phone").replace(/[\s().-]/g, "")
  const phone = /^\+/.test(enteredPhone)
    ? enteredPhone
    : "+91" + enteredPhone.replace(/^0(?=\d{10}$)/, "")
  const experience = field("experience")
  if (field("website")) return reply(400, { saved: false })

  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(submissionId) ||
    !name || name.length > 100 || !experience || experience.length > 80 ||
    email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    (!enteredPhone.startsWith("+") && !/^0?[1-9]\d{9}$/.test(enteredPhone)) ||
    !/^\+[1-9]\d{6,14}$/.test(phone)
  ) return reply(400, { saved: false })

  const url = Deno.env.get("SUPABASE_URL")
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")
  if (!url || !key) return reply(503, { saved: false })
  const meta = metaLeadConfig(email, request)

  try {
    const registrationUrl = url + "/rest/v1/masterclass_registrations?on_conflict=submission_id"
    const saved = await fetch(meta ? registrationUrl + "&select=submitted_at" : registrationUrl, {
      method: "POST",
      headers: {
        apikey: key,
        Authorization: "Bearer " + key,
        "Content-Type": "application/json",
        Prefer: meta ? "resolution=ignore-duplicates,return=representation" : "resolution=ignore-duplicates,return=minimal",
      },
      body: JSON.stringify({ submission_id: submissionId, name, email, phone, experience }),
      signal: AbortSignal.timeout(10000),
    })
    if (!saved.ok) {
      console.error("Registration database response", saved.status)
      return reply(503, { saved: false })
    }
    if (meta) {
      EdgeRuntime.waitUntil(saved.json().then((rows) => {
        const submittedAt = rows[0]?.submitted_at
        if (submittedAt) return sendMetaLead(meta, submissionId, submittedAt, email, phone)
      }).catch(() => console.error("Could not prepare a Meta CAPI Lead")))
    }
    return reply(200, { saved: true })
  } catch {
    return reply(503, { saved: false })
  }
})

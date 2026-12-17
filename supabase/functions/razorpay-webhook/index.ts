import { createHmac, timingSafeEqual } from "node:crypto"
import { Buffer } from "node:buffer"

Deno.serve(async (request) => {
  if (request.method !== "POST") return new Response(null, { status: 405 })

  // Use a field verified on this Webstore's signed order events.
  const secret = Deno.env.get("RAZORPAY_WEBHOOK_SECRET")
  const matchPath = Deno.env.get("RAZORPAY_MATCH_PATH")
  const matchValue = Deno.env.get("RAZORPAY_MATCH_VALUE")
  const url = Deno.env.get("SUPABASE_URL")
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")
  if (
    !secret || !matchValue || !url || !key ||
    !matchPath || !/^(order|payment)\.entity\.[\w-]+(\.[\w-]+)*$/.test(matchPath)
  ) return new Response(null, { status: 503 })

  const signature = request.headers.get("x-razorpay-signature") ?? ""
  if (!/^[a-f0-9]{64}$/i.test(signature)) return new Response(null, { status: 401 })
  const raw = Buffer.from(await request.arrayBuffer())
  if (raw.length > 131072) return new Response(null, { status: 413 })
  const expected = createHmac("sha256", secret).update(raw).digest()
  if (!timingSafeEqual(expected, Buffer.from(signature, "hex"))) {
    return new Response(null, { status: 401 })
  }

  let body
  try {
    body = JSON.parse(raw.toString("utf8"))
  } catch {
    return new Response(null, { status: 400 })
  }
  if (body?.event !== "order.paid") return new Response(null, { status: 204 })

  const marker = matchPath.split(".").reduce(
    (value, property) => value && Object.hasOwn(value, property) ? value[property] : undefined,
    body?.payload,
  )
  if (marker !== matchValue) return new Response(null, { status: 204 })

  const payment = body.payload.payment?.entity
  const order = body.payload.order?.entity
  if (
    payment?.status !== "captured" || order?.status !== "paid" ||
    !/^pay_[a-zA-Z0-9]+$/.test(payment.id) ||
    !/^order_[a-zA-Z0-9]+$/.test(order.id) || payment.order_id !== order.id ||
    !Number.isSafeInteger(payment.amount) || payment.amount <= 0 || payment.currency !== "INR" ||
    !Number.isSafeInteger(body.created_at) || body.created_at <= 0 || body.created_at >= 4102444800
  ) return new Response(null, { status: 422 })

  const phone = typeof payment.contact === "string" ? payment.contact.replace(/[\s().-]/g, "") : ""
  const normalPhone = /^[1-9]\d{9}$/.test(phone) ? "+91" + phone : phone
  const buyerEmail = typeof payment.email === "string" ? payment.email.trim().toLowerCase() : ""
  const purchase = {
    payment_id: payment.id,
    order_id: order.id,
    buyer_email: buyerEmail.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(buyerEmail) ? buyerEmail : null,
    buyer_phone: /^\+[1-9]\d{6,14}$/.test(normalPhone) ? normalPhone : null,
    amount_paise: payment.amount,
    currency: payment.currency,
    paid_at: new Date(body.created_at * 1000).toISOString(),
  }

  try {
    const saved = await fetch(url + "/rest/v1/masterclass_purchases?on_conflict=payment_id", {
      method: "POST",
      headers: {
        apikey: key,
        Authorization: "Bearer " + key,
        "Content-Type": "application/json",
        Prefer: "resolution=ignore-duplicates,return=minimal",
      },
      body: JSON.stringify(purchase),
      signal: AbortSignal.timeout(4000),
    })
    if (saved.ok) return new Response(null, { status: 204 })
    console.error("Purchase database response", saved.status)
  } catch {
    return new Response(null, { status: 503 })
  }
  return new Response(null, { status: 503 })
})

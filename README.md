# Speak With Impact

Roy’s ₹99 communication masterclass landing page. Its section order follows the supplied webinar reference, with a centered headline, visual and session details above the fold, two proof bands, a three-step framework graphic, bonus cards, an instructor profile, transformation panels, success stories, a focused offer, a two-choice section and FAQ.

## Edit the session

`app/content.js` contains the page copy, session details, registration URL, media links, exercises and testimonials. Roy’s supplied portrait is `public/roy.webp` and appears in his instructor profile. Three generated WebP assets supply the hero, bonus mockups and illustrative scenarios. The success-story section displays those scenarios until testimonial videos are added to `testimonials`.

| Section | Fields |
| --- | --- |
| Date, countdown and schedule | `event.startAt` as an ISO timestamp with offset, `date`, `time`, `duration`, `language`, `platform` |
| Registration | `NEXT_PUBLIC_REGISTRATION_ENDPOINT`, `NEXT_PUBLIC_REGISTRATION_URL`, `event.confirmationDetails`, `event.replayDetails` |
| Instructor and proof | `masterclass`, `ratings`, `mediaCredits`, `organisations` |
| Curriculum and practice | `segments`, `painPoints`, `outcomes`, `framework`, `bonuses`, `practiceExamples` |
| Learner stories | Optional `testimonials` entries with a title, audience, video URL and optional poster |

The event strips display a countdown once a date is set. The registration form saves the submitted details in Supabase. Once it confirms the save, the visitor can choose to continue to the hosted Razorpay Webstore. Set `NEXT_PUBLIC_REGISTRATION_URL` before building when the client changes the checkout URL. Configure private joining details in Razorpay’s payment confirmation.

## Run the page

Use Node.js 22 or newer.

```sh
npm ci
npm run dev
npm run build
```

Open [http://localhost:3000](http://localhost:3000) during development. For Vercel, import the project folder with the Next.js preset.

## Supabase setup

1. Apply the SQL migration in `supabase/migrations`. In the Supabase dashboard, it can run in SQL Editor. The registration, purchase and buyer records are private.
2. Deploy the `register` and `razorpay-webhook` Edge Functions with the JWT check off, as in `supabase/config.toml`. The registration form accepts public submissions. The Razorpay function checks the provider's signature before writing.
3. Production builds use Roy’s Supabase function by default. Set `NEXT_PUBLIC_REGISTRATION_ENDPOINT=https://<project-ref>.supabase.co/functions/v1/register` in `.env.local` for local testing or to use a different project.

## Razorpay buyer tracking

Ask the Razorpay account owner to verify the `order.paid` payload from this Webstore. Identify a stable order or payment field that uniquely identifies the masterclass product. A store identifier works if the Webstore sells only this masterclass. Configure these Supabase Edge Function secrets:

| Secret | Value |
| --- | --- |
| `RAZORPAY_WEBHOOK_SECRET` | A strong secret shared by the Razorpay webhook configuration and Supabase |
| `RAZORPAY_MATCH_PATH` | Verified field below `payload`, starting with `order.entity.` or `payment.entity.` |
| `RAZORPAY_MATCH_VALUE` | Exact verified value of the field |

In Razorpay, subscribe `https://<project-ref>.supabase.co/functions/v1/razorpay-webhook` to `order.paid`. Verify with a test event matching the masterclass and an event for another product. Use the `masterclass_buyer_list` view to see verified purchases and matching registrations. Matches use email or normalized phone and appear only when the available details identify one registration email. Buyer names appear from matching registrations. The Webstore transaction report is the source for existing orders and refund history.

## Ad variants

Use `?segment=presentation`, `?segment=leadership`, `?segment=growth` or `?segment=interview`. Each variant changes the hero’s supporting sentence and puts the matching audience criterion first. UTM and segment details are present on local browser events emitted as `masterclass:activity`. A production analytics integration has not been enabled.

## Masterclass pop-ups

Set `NEXT_PUBLIC_RECENT_REGISTRANTS` to a comma-separated list of approved first names from confirmed registrations. When names are configured, each ad variant shows registration notices at the bottom-left of the viewport, just above the registration bar. No notice appears when the list is empty. The first pop-up appears after 8 to 14 seconds, with later pop-ups scheduled 22 to 38 seconds apart. Each pop-up lasts seven seconds, with extra time while hovered or focused. The close button hides the pop-ups for the rest of the browser tab’s session.


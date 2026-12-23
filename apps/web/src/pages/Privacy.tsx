import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Activity, ChevronLeft } from 'lucide-react'
import { supabase } from '@/lib/supabase'

// Public privacy policy (no sign-in needed). Linked from the login page and
// from the Google sign-in consent screen. Keep it in step with what the app
// actually collects and which services it sends data to.

export const PRIVACY_EFFECTIVE_DATE = 'December 23, 2026'
const COMPANY = 'Mandal Medical Care PLLC'
const CONTACT_EMAIL = 'admin.metaform@gmail.com'

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-bold text-slate-900">{title}</h2>
      <div className="space-y-3 text-sm leading-relaxed text-slate-600">{children}</div>
    </section>
  )
}

function List({ items }: { items: React.ReactNode[] }) {
  return (
    <ul className="list-disc space-y-1.5 pl-5">
      {items.map((item, i) => <li key={i}>{item}</li>)}
    </ul>
  )
}

// The policy text itself, also shown on the /consent screen after sign-up.
export function PrivacyPolicyContent() {
  return (
    <>
      <Section title="Who we are">
        <p>
          Metabolic Health (“the app”) is operated by {COMPANY}, based in New York State (“we”, “us”).
          This policy explains what information the app collects, how it is used and shared, and the
          choices you have. If you have questions, contact us at{' '}
          <a href={`mailto:${CONTACT_EMAIL}`} className="font-semibold text-teal-700 hover:underline">{CONTACT_EMAIL}</a>.
        </p>
      </Section>

      <Section title="Information we collect">
        <p>We collect only what you enter or allow, to run the app for you:</p>
        <List items={[
          <><strong>Account information:</strong> your name, email address, password (stored only in encrypted, hashed form by our sign-in provider), and profile picture. If you sign in with Google, we receive your name, email address and Google profile picture from Google.</>,
          <><strong>Health profile:</strong> age, sex, height, weight, body fat, waist measurement, activity level, goals, health conditions, symptoms, and whether you take a GLP-1 or weight-loss medication.</>,
          <><strong>Tracking data:</strong> meals you log (with calories and nutrients), daily calories, protein, steps and water, glucose readings you enter, and progress check-ins (weight, waist, body fat).</>,
          <><strong>Photos:</strong> meal photos and progress photos. These are kept on your device; a meal photo is sent for analysis only when you choose to analyze it (see below). Your profile picture is stored with your account.</>,
          <><strong>Technical information:</strong> our hosting and database providers automatically record basic technical data such as IP address, browser type and request times, for security and to keep the service running.</>,
        ]} />
        <p>We do not use advertising trackers or analytics tools, and we do not sell your information.</p>
      </Section>

      <Section title="How we use your information">
        <List items={[
          'To provide the app: calculate your targets, show your progress, and save your history to your account so it is available on any device you sign in on.',
          'To analyze meal photos when you ask the app to, and to look up foods when you search.',
          'To let authorized clinicians support your care (see “Who can see your information”).',
          'To keep the app secure, prevent misuse, fix problems, and comply with the law.',
        ]} />
      </Section>

      <Section title="Who can see your information">
        <List items={[
          <><strong>You.</strong> Your account data is protected so that other users cannot see it.</>,
          <><strong>Authorized clinicians and administrators of {COMPANY}</strong> may view your information to support your care and to operate the app. Clinicians can view, but not change, your data.</>,
          <><strong>Service providers</strong> that run parts of the app for us, only as needed to provide it:
            <List items={[
              'Supabase: secure database, sign-in, and storage for your account data and profile picture.',
              'Vercel: hosts the app and its server functions.',
              'OpenAI: when you analyze a meal photo, the photo is sent to OpenAI to estimate its nutrition. It is not linked to your name or email.',
              'U.S. Department of Agriculture (FoodData Central) and Open Food Facts: when you search for a food, the search words are sent to these food databases. No personal information is sent.',
              'Google: if you choose “Continue with Google”, Google handles that sign-in.',
            ]} />
          </>,
          <><strong>When required by law,</strong> or to protect the rights, safety or security of our users or others.</>,
        ]} />
        <p>Each of these services handles data under its own terms and privacy policy. Links in the app to other websites (for example, social media) are governed by those sites’ own policies.</p>
      </Section>

      <Section title="How we protect your information">
        <p>
          Data is sent over encrypted connections (HTTPS) and stored with our providers, which encrypt it at rest.
          Access to account data is restricted so that each user can only reach their own records, and only
          authorized staff can view others’ records. No method of storage or transmission is completely secure,
          but we work to protect your information and will notify you of a data breach as required by law.
        </p>
      </Section>

      <Section title="Storage on your device">
        <p>
          The app uses your browser’s local storage to keep you signed in and to store meal and progress photos
          on your device. Clearing your browser data signs you out and removes those photos from that device.
          We do not use advertising cookies.
        </p>
      </Section>

      <Section title="How long we keep your information">
        <p>
          If you create an account but don’t agree to this policy, we delete the account and the little
          information it holds (your name, email address and, for Google sign-in, your Google profile picture)
          right away if you decline, or automatically within 7 days if you don’t respond.
        </p>
        <p>
          We keep your information while your account is open, so your history stays available to you. If you
          ask us to delete your account, we will delete your information, except where we must keep it to meet
          legal, medical-record or security obligations.
        </p>
      </Section>

      <Section title="Your choices and rights">
        <List items={[
          'View and update your profile and tracking data in the app at any time.',
          <>Request a copy of your information, a correction, or deletion of your account and data by emailing <a href={`mailto:${CONTACT_EMAIL}`} className="font-semibold text-teal-700 hover:underline">{CONTACT_EMAIL}</a>. We may need to confirm your identity first.</>,
          'If you signed in with Google, you can also remove the app’s access from your Google Account settings.',
        ]} />
      </Section>

      <Section title="Children">
        <p>The app is intended for adults 18 and older. We do not knowingly collect information from children.</p>
      </Section>

      <Section title="Not medical advice">
        <p>
          Targets, estimates and alerts in the app are for general information and do not replace advice from
          your clinician. Talk to a qualified healthcare professional before making changes to your diet,
          exercise or medication.
        </p>
      </Section>

      <Section title="Changes to this policy">
        <p>
          We may update this policy as the app changes. We will post the new version here with a new effective
          date, and tell you in the app or by email if the changes are significant.
        </p>
      </Section>

      <Section title="Contact us">
        <p>
          {COMPANY}, New York State ·{' '}
          <a href={`mailto:${CONTACT_EMAIL}`} className="font-semibold text-teal-700 hover:underline">{CONTACT_EMAIL}</a>
        </p>
      </Section>
    </>
  )
}

export default function Privacy() {
  // Signed-in users came from inside the app; everyone else from the login page.
  const [signedIn, setSignedIn] = useState(false)
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSignedIn(!!data.session))
  }, [])

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10">
      <div className="mx-auto max-w-2xl">
        <Link to={signedIn ? '/dashboard' : '/login'} className="mb-6 inline-flex items-center gap-1 text-sm font-semibold text-teal-700 hover:text-teal-900">
          <ChevronLeft className="h-4 w-4" />
          {signedIn ? 'Back to the app' : 'Back to sign in'}
        </Link>

        <div className="mb-8 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-700">
            <Activity className="h-6 w-6 text-white" strokeWidth={2.5} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Privacy Policy</h1>
            <p className="text-sm text-slate-500">Metabolic Health · Effective {PRIVACY_EFFECTIVE_DATE}</p>
          </div>
        </div>

        <div className="space-y-8 rounded-3xl border border-slate-100 bg-white p-6 shadow-sm sm:p-8">
          <PrivacyPolicyContent />
        </div>
      </div>
    </div>
  )
}

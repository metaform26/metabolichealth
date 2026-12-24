import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Activity, ChevronLeft } from 'lucide-react'
import { supabase } from '@/lib/supabase'

// Public privacy policy (no sign-in needed). Linked from the login page and
// from the Google sign-in consent screen. Keep it in step with what the app
// actually collects and which services it sends data to.

export const PRIVACY_EFFECTIVE_DATE = 'December 23, 2026'
const POLICY_VERSION_LABEL = '2.0'
const CONTACT_EMAIL = 'admin.metaform@gmail.com'

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-bold text-slate-900">{title}</h2>
      <div className="space-y-3 text-sm leading-relaxed text-slate-600">{children}</div>
    </section>
  )
}

// The policy text itself, also shown on the /consent screen after sign-up.
// Version 2.0, supplied by the practice: keep the wording as approved.
export function PrivacyPolicyContent() {
  return (
    <>
      <Section title="1. Who we are">
        <p>Metabolic Health (the app, the platform, we, us or our) is an independent digital wellness, nutrition, lifestyle and health education platform operated by Mandal Medical Care PLLC, a professional limited liability company based in New York State, United States.</p>
        <p>The platform supports general wellness, nutrition tracking, lifestyle improvement, body composition monitoring and personal health awareness. We do not currently provide medical diagnosis, treatment, prescribing, telemedicine or other clinical healthcare services through the platform. This policy explains how we collect, use, store, protect and share information and the choices available to users.</p>
      </Section>

      <Section title="2. Information we collect">
        <p><strong>Account information:</strong> name, email address, authentication information, profile photograph if provided, and information received from authorized third-party sign-in services. Passwords are managed by our authentication provider using secure password hashing.</p>
        <p><strong>Health and wellness information:</strong> age, sex, height, weight, body mass index, body composition, waist measurements, activity levels, goals, voluntarily disclosed health conditions and symptoms, and GLP-1 or other weight-management medication use.</p>
        <p><strong>Tracking information:</strong> meals, calories, protein, other nutrients, steps, activity, water intake, glucose readings you enter and progress measurements.</p>
        <p><strong>Photographs:</strong> meal and progress photographs may be stored locally on your device. Meal photographs are transmitted for external AI-assisted analysis only when you select that feature. Profile photographs may be stored with your account.</p>
        <p><strong>Technical information:</strong> hosting, authentication and database providers may automatically collect IP addresses, browser and device information, request times and diagnostic information for security and operation. We do not sell personal information or use personal health information for targeted advertising.</p>
      </Section>

      <Section title="3. How we use your information">
        <p>We use information to maintain accounts, calculate general wellness and nutritional targets, track nutrition and activity, save and synchronize supported information, provide requested AI meal analysis, retrieve food information, provide educational resources, respond to inquiries, maintain security and reliability, prevent misuse and comply with applicable law. Personal health information is not intended to be used to provide individualized medical diagnosis or treatment.</p>
      </Section>

      <Section title="4. Access to your information">
        <p>Access is restricted to authorized personnel with a legitimate operational need, including qualified wellness professionals and designated administrators, for platform functionality, support, authorized wellness services or security. Access is subject to appropriate confidentiality and security requirements. Other users are not permitted to access your private account information. Information may also be disclosed when legally required or otherwise permitted by law to protect rights, safety or security.</p>
      </Section>

      <Section title="5. Third-party service providers">
        <p>We use Supabase for database services, authentication and account storage; Vercel for hosting and server functions; OpenAI for requested AI meal analysis; USDA FoodData Central and Open Food Facts for food searches and nutritional information; and Google for optional account authentication.</p>
        <p>Educational videos are hosted by YouTube, a Google service. When you play a video, YouTube receives technical information such as your IP address and the video viewed, under Google’s own privacy policy.</p>
        <p>We seek to limit information shared to what is reasonably necessary for designated functions and apply appropriate contractual and security safeguards as required by law. External websites independently accessed by users are subject to their own policies and terms.</p>
      </Section>

      <Section title="6. Artificial intelligence and meal analysis">
        <p>When you select AI-assisted meal analysis, your selected photograph is transmitted to an external AI service provider to estimate nutritional content. We do not intentionally include names, email addresses or unrelated health profile information in requests. Avoid photographs containing faces, prescription labels, medical documents or other identifying information. AI estimates may be inaccurate or incomplete and should not be relied upon for medical treatment decisions. Third-party processing and retention are subject to applicable service agreements and data protection requirements. AI analysis is voluntary; manual nutrition tracking is an alternative.</p>
      </Section>

      <Section title="7. Educational content and physician opinions">
        <p>Articles, videos, blogs and other educational materials may reflect professional opinions, experience and interpretations of scientific evidence by licensed physicians and other qualified contributors. They are intended for the general population and are not tailored to individual medical history, laboratory results, medications, diagnoses or treatment requirements. Scientific evidence and opinions evolve, and content may not reflect every subsequent development. Viewing content, using the platform or purchasing products does not establish a physician-patient relationship.</p>
      </Section>

      <Section title="8. Independent third-party supplement storefronts">
        <p>The platform may provide educational information about dietary supplements, nutritional products and other wellness products and redirect users to independent third-party storefronts, retailers, distributors or fulfillment providers operating in the United States. Storefronts may be selected based on general reputation, accessibility, product availability and commercial suitability. Selection does not constitute independent verification, certification or a guarantee of individual products.</p>
        <p>Purchases are voluntary and are not required to use the platform. Independent storefronts have their own privacy policies, terms, payment arrangements, shipping and return policies. We do not automatically transfer personal health profiles, symptoms, conditions, medication information, body measurements or wellness tracking records to supplement storefronts. Information collected by storefronts during browsing, registration, payment, purchasing or fulfillment is governed by their applicable policies. Review these before purchasing.</p>
      </Section>

      <Section title="9. Product verification and quality disclaimer">
        <p>We do not manufacture, formulate, package, independently laboratory-test, certify or verify third-party products. We do not independently verify or guarantee authenticity, purity, potency, ingredient accuracy, labeling, manufacturing standards, quality control, safety, efficacy, clinical effectiveness, absence of contaminants or allergens, regulatory compliance, third-party certifications or individual suitability.</p>
        <p>Product information and claims may be supplied by manufacturers, distributors or retailers and are not independently verified by the platform. Discussion or availability does not guarantee quality, safety, effectiveness or suitability. Review labels, ingredients, contraindications and warnings and consult your healthcare professional before purchasing or using supplements.</p>
      </Section>

      <Section title="10. Financial interests and commercial relationships">
        <p>We may maintain commercial relationships with independent retailers, storefronts, manufacturers, distributors and other wellness businesses. We may receive commissions, referral fees, affiliate revenue or other financial compensation from qualifying purchases. Users are not obligated to purchase through the platform and may use alternative sources. Applicable financial relationships will be disclosed alongside relevant promotional and endorsement content.</p>
      </Section>

      <Section title="11. Third-party products and limitation of responsibility">
        <p>To the fullest extent permitted by applicable law, we disclaim warranties and liability arising from third-party manufacturing, formulation, contamination, labeling inaccuracies, defects, shipping, fulfillment, misuse, adverse reactions or other matters outside our reasonable control. We do not control independent manufacturers’ or retailers’ manufacturing, storage, distribution or fulfillment practices. Product complaints, quality concerns, refunds and fulfillment disputes should be directed to the applicable provider. Nothing in this policy excludes or limits liability that cannot lawfully be excluded or limited.</p>
      </Section>

      <Section title="12. Protection of your information">
        <p>We use reasonable administrative, technical and organizational safeguards designed to protect information against unauthorized access, disclosure, alteration or destruction. These may include encrypted transmission, secure cloud storage, authentication controls and restricted access. No method of transmission or storage is completely secure. We will provide breach notifications as required by applicable law.</p>
      </Section>

      <Section title="13. Information stored on your device">
        <p>The platform may use browser local storage or similar technologies to maintain authentication sessions and store meal photographs, progress photographs and preferences. Locally stored information may be accessible to individuals with access to your device or browser. Protect devices with passwords and security controls. Clearing browser data may sign you out and remove local information. Deleting an online account may not remove information stored on other devices. We do not use advertising cookies.</p>
      </Section>

      <Section title="14. Data retention and deletion">
        <p>Information is retained as reasonably necessary to provide services, maintain accounts and fulfill legal, regulatory and security obligations. If a user creates an account but declines this policy, registration information will be deleted upon rejection or automatically within seven days if no response is received. Users may request deletion of accounts and associated information. Certain information may be retained temporarily in secure backups or as necessary for legal, regulatory, fraud-prevention or security obligations. Requests will be processed within applicable legal timeframes.</p>
      </Section>

      <Section title="15. Your privacy choices and rights">
        <p>Subject to applicable law, users may access, correct, obtain copies of or request deletion of personal information; withdraw optional processing consent; revoke access granted to connected services; request information about applicable third-party disclosures; and exercise additional state or federal privacy rights. Identity verification may be necessary. Users will not be unlawfully discriminated against for exercising applicable rights. Submit requests using the contact information below.</p>
      </Section>

      <Section title="16. Consumer health information privacy">
        <p>The platform operates as a consumer wellness service and does not currently provide clinical healthcare services. Information collected through consumer wellness applications may not be protected by HIPAA in the same manner as information maintained by HIPAA-covered healthcare providers. We recognize the sensitivity of health information and seek to protect it under applicable consumer health privacy, data protection and security laws. We do not sell personal health information or use it for targeted advertising. If regulated services are introduced, appropriate disclosures and legally required authorizations will be provided.</p>
      </Section>

      <Section title="17. Children and age restrictions">
        <p>The platform is intended exclusively for individuals aged 18 or older. We do not knowingly collect information from individuals under 18. If we become aware of such collection, we will take appropriate steps to restrict the account and delete information, subject to applicable legal requirements.</p>
      </Section>

      <Section title="18. General wellness and medical disclaimer">
        <p>The platform is intended for general wellness, education and information only. It is not intended to diagnose, treat, cure or prevent disease or replace individualized medical advice, diagnosis or treatment. Nutritional estimates, calculations, targets, alerts, AI-generated information and educational recommendations may be inaccurate, incomplete or unsuitable for particular individuals.</p>
        <p>Information is not continuously monitored by healthcare professionals. The platform is not a clinical monitoring or emergency response service. Do not initiate, discontinue or modify medications, supplements or medical treatment based solely on platform information. Supplements may have side effects, contraindications and interactions. Consult your own qualified healthcare professional before significant changes to nutrition, exercise, supplements or medications. Use does not establish a physician-patient relationship. In an emergency, contact emergency medical services immediately.</p>
      </Section>

      <Section title="19. Changes to this policy">
        <p>We may update this policy as features, business activities, technology and legal requirements evolve. Updated versions will be published with a revised effective date. Users will be notified of material changes through the platform or email, as appropriate. Additional consent will be obtained when required by law for materially different uses or disclosures of personal health information.</p>
      </Section>

      <Section title="20. Contact us">
        <p>Metabolic Health | New York State, United States</p>
        <p>For privacy questions or requests: <a href={`mailto:${CONTACT_EMAIL}`} className="font-semibold text-teal-700 hover:underline">{CONTACT_EMAIL}</a></p>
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
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-700">
            <Activity className="h-6 w-6 text-white" strokeWidth={2.5} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Privacy Policy and General Wellness Disclosures</h1>
            <p className="text-sm text-slate-500">Metabolic Health · Version {POLICY_VERSION_LABEL} · Effective {PRIVACY_EFFECTIVE_DATE}</p>
          </div>
        </div>

        <div className="space-y-8 rounded-3xl border border-slate-100 bg-white p-6 shadow-sm sm:p-8">
          <PrivacyPolicyContent />
        </div>
      </div>
    </div>
  )
}

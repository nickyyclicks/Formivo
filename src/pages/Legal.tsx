import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Logo } from '../components/ui/Logo';
import { SiteFooter } from './Landing';
import { openCookieSettings } from '../lib/consent';

/*
 * PRIVACY POLICY AND TERMS: placeholder text.
 * Replace everything in [square brackets] with your own details, and have the text checked
 * by someone who knows Dutch/EU law before you launch. Change LAST_UPDATED when you edit.
 */
const LAST_UPDATED = '[1 January 2027]';
const OWNER = '[Your name or company name]';
const CONTACT_EMAIL = '[privacy@yourdomain.nl]';
const ADDRESS = '[Street 1, 1234 AB City, the Netherlands]';
const KVK = '[KvK number, if you have one]';

/** Reading layout (DESIGN.md §7.9): max 680px, display-m title, body-l text, headings in title, links in blue-deep. */
function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-canvas">
      <header className="mx-auto flex h-16 max-w-app items-center px-5 md:px-8"><Logo /></header>
      <main className="mx-auto max-w-prose px-5 py-10">
        <h1 className="display-m m-0">{title}</h1>
        <p className="small mt-2 text-ink-muted">Last updated {LAST_UPDATED}</p>
        <div className="fv-prose mt-8">{children}</div>
      </main>
      <SiteFooter />
    </div>
  );
}

export function Privacy() {
  return (
    <LegalPage title="Privacy policy">
      <p>This policy explains what personal data Formivo collects, why, and what your rights are. Formivo is run by {OWNER}, {ADDRESS}, {KVK}. You can reach us at <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.</p>

      <h2>Two kinds of people use Formivo</h2>
      <ul>
        <li><strong>Creators</strong> make an account and build forms. For their data, we are the controller.</li>
        <li><strong>Respondents</strong> fill in a form. The creator of that form decides what to ask and what to do with the answers, so the creator is the controller for those answers, and we process them on the creator's behalf.</li>
      </ul>

      <h2>What we collect</h2>
      <ul>
        <li>Account data: your email address, an encrypted password and your settings.</li>
        <li>Forms you create, and the answers people send to them, including uploaded files (up to 5 MB each).</li>
        <li>With each answer: the time it was sent, how long it took and the browser type (user agent). We do not store IP addresses with answers.</li>
        <li>Counts of how often a form was opened and started. These are totals, not linked to a person.</li>
      </ul>

      <h2>Why we use it</h2>
      <ul>
        <li>To run the service: log you in, save your forms and show you your answers (contract).</li>
        <li>To keep Formivo safe from spam and abuse (legitimate interest).</li>
        <li>To show ads that pay for Formivo, only if you agree (consent).</li>
      </ul>

      <h2>Cookies and ads</h2>
      <p>We use necessary storage in your browser to keep you logged in and remember your cookie choice. With your consent, Google AdSense shows an ad on the dashboard, the response summary and the thank-you screen after you send a form. Google may then use cookies to show and measure ads. Without consent, no ad script is loaded. You can change your choice at any time in <button type="button" className="link cursor-pointer border-0 bg-transparent p-0 text-body-l" onClick={openCookieSettings}>cookie settings</button>.</p>

      <h2>Who processes data for us</h2>
      <ul>
        <li>Supabase (database, login and file storage). [Region of your Supabase project, for example Frankfurt, EU.]</li>
        <li>Hostinger (website hosting). [Hosting location.]</li>
        <li>Google (AdSense ads and Google Fonts), only for the purposes above.</li>
      </ul>

      <h2>How long we keep it</h2>
      <p>We keep your account and forms until you delete them. Deleting a form deletes its answers and files. Deleting your account (on the Account page) deletes everything. [Backups are removed within X days.]</p>

      <h2>Your rights</h2>
      <p>Under the GDPR (AVG) you can ask to see, correct, export or delete your data, and object to or limit how we use it. Email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>. If you answered someone's form, contact that form's creator first. You can also complain to the Dutch Data Protection Authority (Autoriteit Persoonsgegevens).</p>

      <h2>Changes</h2>
      <p>If we change this policy, we update the date at the top. For big changes we tell account holders by email.</p>
    </LegalPage>
  );
}

export function Terms() {
  return (
    <LegalPage title="Terms">
      <p>These terms apply to everyone who uses Formivo, run by {OWNER}, {ADDRESS}, {KVK}. By making an account or sending a form you agree to them.</p>

      <h2>The service</h2>
      <p>Formivo lets you build forms and surveys and collect answers, free of charge. Ads pay for it. We try to keep Formivo running all the time, but we can't promise that it is never down or never loses data. Export the answers you need to keep.</p>

      <h2>Your account</h2>
      <p>Keep your password safe. You are responsible for what happens in your account. You must be at least [16] years old to make an account.</p>

      <h2>Your forms and answers</h2>
      <p>Your forms and the answers you collect belong to you. You give us permission to store and show them only so we can run Formivo. When you collect personal data with a form, you are responsible for doing that lawfully, including telling respondents what you do with their answers.</p>

      <h2>What you may not do</h2>
      <ul>
        <li>Use forms for phishing, such as asking for passwords or bank details while pretending to be someone else.</li>
        <li>Collect data you have no right to, or send spam.</li>
        <li>Upload illegal content, malware, or content that infringes someone else's rights.</li>
        <li>Try to break, overload or get around the limits of the service.</li>
      </ul>
      <p>We may remove forms or close accounts that break these rules. Report abuse to <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.</p>

      <h2>Liability</h2>
      <p>[Formivo is provided as it is. To the extent the law allows, we are not liable for indirect damage or lost data. Have this section written for your situation.]</p>

      <h2>Ending</h2>
      <p>You can delete your account at any time on the Account page. We may end the service with [30] days' notice by email.</p>

      <h2>Law</h2>
      <p>Dutch law applies. Disputes go to the competent court in [city].</p>

      <p className="small text-ink-muted">See also our <Link to="/privacy">privacy policy</Link>.</p>
    </LegalPage>
  );
}

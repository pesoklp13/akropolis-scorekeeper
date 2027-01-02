import { useState, type ReactNode } from 'react'
import { Cover } from '../components/Cover'
import { Dialog } from '../components/Dialog'
import { Row, RowGroup } from '../components/Rows'
import { formatDate } from '../domain/format'
import { GAME_NAMES } from '../domain/kinds'
import type { OwnKind } from '../domain/library'
import { contactUrl, LEGAL_DATE, OPERATOR } from '../domain/operator'
import lexend from '../../node_modules/@fontsource-variable/lexend/LICENSE?raw'
import neohellenic from '../../node_modules/@fontsource/gfs-neohellenic/LICENSE?raw'
import react from '../../node_modules/react/LICENSE?raw'
import tailwind from '../../node_modules/tailwindcss/LICENSE?raw'
import workbox from '../../node_modules/workbox-window/LICENSE?raw'
import { t } from '../i18n'
import { T } from '../i18n/T'

const LICENSES = [
  { name: 'React', license: 'MIT', text: react },
  { name: 'Workbox', license: 'MIT', text: workbox },
  { name: 'Tailwind CSS', license: 'MIT', text: tailwind },
  { name: 'Lexend', license: 'SIL Open Font License', text: lexend },
  { name: 'GFS Neohellenic', license: 'SIL Open Font License', text: neohellenic },
]

const CREDITS: [OwnKind, string][] = [
  ['akropolis', 'Jules Messaud, Gigamic'],
  ['bere', 'Wolfgang Kramer, AMIGO'],
  ['hot', 'Jon Perry, CMYK'],
  ['gaudi', 'Dani Garcia, Devir'],
  ['rivers', 'Good Games Publishing'],
]

export function LegalLinks() {
  return (
    <nav aria-label={t('Legal')} className="mt-8 flex flex-wrap justify-center gap-x-6 text-ink-soft">
      <a href="#/privacy" className="link">{t('Privacy')}</a>
      <a href="#/terms" className="link">{t('Terms')}</a>
      <a href="#/about" className="link">{t('About')}</a>
    </nav>
  )
}

function Page({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
  return (
    <article className="mx-auto max-w-xl space-y-6">
      <h1>{title}</h1>
      <p className="text-xl leading-snug font-medium">{intro}</p>
      {children}
    </article>
  )
}

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <h2>{title}</h2>
      {children}
    </section>
  )
}

const Out = ({ href, children }: { href: string; children: ReactNode }) => (
  <a href={href} target="_blank" rel="noreferrer" className="text-action underline underline-offset-4">
    {children}
  </a>
)

const Updated = () => <p className="text-ink-soft">{t('Last updated {date}', { date: formatDate(LEGAL_DATE) })}</p>

function Operator() {
  return (
    <>
      <p>
        <Out href={OPERATOR.repository}>{OPERATOR.name}</Out>
        {OPERATOR.address && `, ${OPERATOR.address}`}
      </p>
      <p>
        {OPERATOR.email ? (
          <Out href={contactUrl}>{OPERATOR.email}</Out>
        ) : (
          <>
            <T
              text="Get in touch through the <a>public issue list</a>. Don’t write personal details there, because everyone can read it."
              link={(text) => <Out href={contactUrl}>{text}</Out>}
            />
          </>
        )}
      </p>
    </>
  )
}

export function PrivacyScreen() {
  return (
    <Page title={t('Privacy')} intro={t('Your games stay on your device. You don’t need an account, and there is no advertising and no tracking.')}>
      <Part title={t('What is saved on your device')}>
        <p>{t('Player names, colors and symbols, your groups and favorites, your library, your games, scores and notes, and your settings. They are kept in your browser’s storage until you delete them, because the app cannot work without them. That is why you see no cookie banner. The app itself is saved too, so that it works offline.')}</p>
        <p>{t('Nobody else can see them, including the person who runs this app.')}</p>
      </Part>
      <Part title={t('What the hosting service sees')}>
        <p>
          <T
            text="The app is delivered by GitHub Pages, a service of GitHub, Inc. Like any web host, GitHub records the IP address of visitors, for security. This relies on the legitimate interest in running the app safely. Read the <a>GitHub privacy statement</a>, which also covers transfers outside the EU and how long records are kept."
            link={(text) => (
              <Out href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">{text}</Out>
            )}
          />
        </p>
        <p>
          <T
            text="On the way, visits pass through Cloudflare, Inc., which also sees the IP address. It delivers the app and protects it from attacks. Read the <a>Cloudflare privacy policy</a>."
            link={(text) => <Out href="https://www.cloudflare.com/privacypolicy/">{text}</Out>}
          />
        </p>
      </Part>
      <Part title={t('If you sign in')}>
        <p>{t('Signing in is optional. Google then tells the app your name, your email address and the number of your Google account. The app uses them only to show who is signed in, because you asked for it. Your games are not sent anywhere.')}</p>
        <p>{t('These details are kept in an encrypted cookie in your browser, for 30 days or until you sign out. The server that reads the cookie runs at Cloudflare and keeps no list of accounts.')}</p>
        <p>
          <T
            text="Google learns that you signed in to this app. Read the <a>Google privacy policy</a>."
            link={(text) => <Out href="https://policies.google.com/privacy">{text}</Out>}
          />
        </p>
      </Part>
      <Part title={t('When you share')}>
        <p>{t('Results and backups leave your device only when you send them. They contain the names of the players.')}</p>
      </Part>
      <Part title={t('How to delete it')}>
        <p>
          <T
            text="Choose Delete all data in <a>Settings</a>, or clear this site’s data in your browser. Nobody can restore it without a backup."
            link={(text) => <a href="#/settings" className="text-action underline underline-offset-4">{text}</a>}
          />
        </p>
      </Part>
      <Part title={t('Your rights')}>
        <p>
          <T
            text="You can ask for access, correction or deletion, ask to limit processing or object to it, and complain to the <a>Slovak data protection office</a> (Úrad na ochranu osobných údajov SR). Your games are only on your device, so you can change or delete them yourself."
            link={(text) => <Out href="https://dataprotection.gov.sk">{text}</Out>}
          />
        </p>
      </Part>
      <Part title={t('Who runs this app')}>
        <Operator />
        <Updated />
      </Part>
    </Page>
  )
}

export function TermsScreen() {
  return (
    <Page title={t('Terms of use')} intro={t('Free to use, for keeping score among friends.')}>
      <Part title={t('Use at your own risk')}>
        <p>{t('The app is provided as it is. It tries to count correctly, but the rules of your game always decide. Check the result before you celebrate.')}</p>
      </Part>
      <Part title={t('Your data is your responsibility')}>
        <p>{t('Your games are saved only on your device. Save a backup if you want to keep them. Lost games cannot be recovered.')}</p>
      </Part>
      <Part title={t('Names of other players')}>
        <p>{t('Ask people before you share results with their names.')}</p>
      </Part>
      <Part title={t('Not an official app')}>
        <p>{t('Game names and trademarks belong to their owners. This app is not made, endorsed or sponsored by any publisher. Its pictures are drawn for the app.')}</p>
      </Part>
      <Part title={t('Changes')}>
        <p>{t('The app and these terms may change, and the app may stop being offered. The current terms are always on this page.')}</p>
      </Part>
      <Part title={t('The law')}>
        <p>{t('Slovak law applies. Nothing here limits the rights you have by law.')}</p>
        <Updated />
      </Part>
    </Page>
  )
}

export function AboutScreen() {
  const [shown, setShown] = useState<(typeof LICENSES)[number] | null>(null)
  return (
    <Page title={t('About')} intro={t('Game Scorecards is an unofficial scorekeeper for board games.')}>
      <Part title={t('Who makes it')}>
        <Operator />
        <p>{t('The code is open source under the MIT license.')}{' '}<Out href={OPERATOR.repository}>{t('See it on GitHub')}</Out>
        </p>
      </Part>
      <Part title={t('The games')}>
        <p className="text-ink-soft">{t('None of their designers or publishers is affiliated with this app.')}</p>
        <ul>
          {CREDITS.map(([kind, people]) => (
            <li key={kind} className="flex items-center gap-3 border-t border-line py-2">
              <Cover game={{ key: kind, title: GAME_NAMES[kind] }} className="size-11 rounded-lg" />
              <span>
                <span className="block font-semibold">{kind === 'bere' ? `${GAME_NAMES.bere} (6 nimmt!)` : GAME_NAMES[kind]}</span>
                <span className="block text-sm text-ink-soft">{people}</span>
              </span>
            </li>
          ))}
        </ul>
      </Part>
      <RowGroup title={t('Open source licenses')}>
        {LICENSES.map((item) => (
          <Row key={item.name} label={item.name} hint={item.license} onClick={() => setShown(item)} />
        ))}
      </RowGroup>
      <Part title={t('Thank you')}>
        <p>{t('To everyone who designs and makes the games.')}</p>
      </Part>
      {shown && (
        <Dialog title={shown.name} onClose={() => setShown(null)}>
          <p className="max-h-[55vh] overflow-y-auto text-sm whitespace-pre-wrap" tabIndex={0}>
            {shown.text}
          </p>
          <button className="btn mt-4 w-full" onClick={() => setShown(null)}>{t('Close')}</button>
        </Dialog>
      )}
    </Page>
  )
}

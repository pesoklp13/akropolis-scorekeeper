/**
 * Who runs this copy of the app. Shown on the Privacy, Terms and About pages.
 * Change these when a person or a company with an address and an email takes over the site.
 */
export const OPERATOR = {
  name: 'pesoklp13 on GitHub',
  /** A postal address, or null to leave it out. */
  address: null as string | null,
  /** Without an email, people are sent to the public issue list. */
  email: null as string | null,
  repository: 'https://github.com/pesoklp13/akropolis-scorekeeper',
}

/** When the legal pages last changed. */
export const LEGAL_DATE = '2027-01-01'

export const contactUrl = OPERATOR.email ? `mailto:${OPERATOR.email}` : `${OPERATOR.repository}/issues`

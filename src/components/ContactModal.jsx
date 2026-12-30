import { useEffect, useRef, useState } from 'react'

export const GITHUB_URL = 'https://github.com/InSynchronous'
export const LINKEDIN_URL = 'https://www.linkedin.com/in/ahsan-ahmed-646664371/'
export const EMAIL = 'me@ahsan.foo'
export const EMAIL_URL = `mailto:${EMAIL}`

const socials = [
  {
    label: 'Email',
    handle: EMAIL,
    url: EMAIL_URL,
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></svg>
    ),
  },
  {
    label: 'GitHub',
    handle: '@InSynchronous',
    url: GITHUB_URL,
    external: true,
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z" /></svg>
    ),
  },
  {
    label: 'LinkedIn',
    handle: 'Ahsan Ahmed',
    url: LINKEDIN_URL,
    external: true,
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.225 0z" /></svg>
    ),
  },
]

export default function ContactModal({ open, onClose }) {
  const dialogRef = useRef(null)
  const triggerRef = useRef(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (open) {
      triggerRef.current = document.activeElement
      if (!dialog.open && typeof dialog.showModal === 'function') {
        dialog.showModal()
      }
      document.body.style.overflow = 'hidden'
    } else {
      if (dialog.open) dialog.close()
      document.body.style.overflow = ''
      const prev = triggerRef.current
      if (prev && typeof prev.focus === 'function') {
        prev.focus()
      }
      triggerRef.current = null
    }

    return () => {
      document.body.style.overflow = ''
    }
  }, [open])

  function handleBackdropClick(e) {
    if (e.target === dialogRef.current) onClose()
  }

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(EMAIL)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      // Clipboard API unavailable
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="modal-dialog"
      aria-labelledby="contact-modal-title"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={handleBackdropClick}
    >
      <div className="modal-inner">
        <button type="button" className="modal-close" onClick={onClose} aria-label="Close contact dialog">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12" /></svg>
        </button>
        <p className="kicker">
          <span className="kicker-rule" />
          Contact
        </p>
        <h2 id="contact-modal-title" className="modal-title">Get in touch</h2>
        <div className="modal-email-row">
          <p className="modal-subtitle">
            Fastest via email: <a href={EMAIL_URL}>{EMAIL}</a>
          </p>
          <button
            type="button"
            className="modal-copy-btn"
            onClick={copyEmail}
            aria-label={copied ? 'Email copied' : 'Copy email address'}
          >
            {copied ? 'Copied' : 'Copy email'}
          </button>
        </div>
        <div className="modal-socials">
          {socials.map(({ label, handle, url, icon, external }) => (
            <a
              key={label}
              href={url}
              {...(external ? { target: '_blank', rel: 'noreferrer' } : {})}
              className="modal-social"
            >
              {icon}
              <span className="modal-social-text">
                <span className="modal-social-label">{label}</span>
                <span className="modal-social-handle">{handle}</span>
              </span>
              <span className="modal-arrow" aria-hidden="true">
                {external ? '↗' : '→'}
              </span>
            </a>
          ))}
        </div>
      </div>
    </dialog>
  )
}

import { useEffect, useState } from 'react'
import ContactModal from './ContactModal'
import { CONTACT_EVENT } from '../utils/navigation'
import { track } from '../analytics'

// Global contact dialog host. The navbar's Contact button dispatches
// CONTACT_EVENT, but the modal used to live inside Hero — so on any
// route without a hero (e.g. /blog) the button silently did nothing.
// Mounted once in App, this works from every page.
export default function ContactHost() {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const show = (event) => {
      track('contact_open', { source: event?.detail?.source || 'site' })
      setOpen(true)
    }
    window.addEventListener(CONTACT_EVENT, show)
    return () => window.removeEventListener(CONTACT_EVENT, show)
  }, [])

  return <ContactModal open={open} onClose={() => setOpen(false)} />
}

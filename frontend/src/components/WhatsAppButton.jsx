import { callUrl, whatsappUrl } from '../utils/store';

// Floating quick-contact buttons shown on every page
export default function WhatsAppButton() {
  return (
    <div className="floating-actions">
      <a
        className="float-btn float-call"
        href={callUrl}
        aria-label="Call Khodiyar Auto Parts"
        title="Call Now"
      >
        📞 Call
      </a>
      <a
        className="float-btn float-whatsapp"
        href={whatsappUrl()}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="WhatsApp inquiry"
        title="WhatsApp Inquiry"
      >
        💬 WhatsApp
      </a>
    </div>
  );
}

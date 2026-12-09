import { FaWhatsapp } from 'react-icons/fa';

// International format, digits only (Bangladesh +880).
export const WHATSAPP_NUMBER = '8801986570093';
const GREETING = 'Hi Rajiul, I found your portfolio and would like to talk.';
/** wa.me chat link with a short greeting pre-filled. */
export const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(GREETING)}`;

/** Floating bottom-right button that opens a WhatsApp chat (app on mobile, web on desktop). */
export function WhatsAppButton() {
  const href = whatsappUrl;
  return (
    <a
      className="whatsapp-float"
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with Rajiul on WhatsApp"
      title="Chat on WhatsApp"
    >
      <FaWhatsapp size={30} aria-hidden="true" />
    </a>
  );
}

import React from 'react';
import { Phone, HelpCircle, BookOpen, Info } from 'lucide-react';

const phones = [
  { number: '(63) 99237-8989', region: 'Tocantins' },
  { number: '(94) 99115-8989', region: 'Pará' },
  { number: '(99) 99161-8989', region: 'Maranhão' },
];

const getWhatsAppLink = (number) =>
  `https://wa.me/55${number.replace(/\D/g, '')}`;

const LandingFooter = () => (
  <footer className="landing-footer">
    <div className="footer-content">
      <div className="footer-row">
        <div className="footer-contact">
          <h3>DISK ÓLEO</h3>
          <div className="phone-list">
            {phones.map((phone) => (
              <a
                key={phone.number}
                href={getWhatsAppLink(phone.number)}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Phone size={16} />
                <span>{phone.number} ({phone.region})</span>
              </a>
            ))}
          </div>
        </div>
        <nav className="footer-links" aria-label="Links">
          <a href="/ajuda"><BookOpen size={16} /><span>Ajuda</span></a>
          <a href="/faq"><HelpCircle size={16} /><span>FAQ</span></a>
          <a href="/sobre"><Info size={16} /><span>Sobre</span></a>
        </nav>
      </div>
      <div className="footer-copyright">
        <p>&copy; {new Date().getFullYear()} RJR Óleo. Todos os direitos reservados.</p>
      </div>
    </div>
  </footer>
);

export default LandingFooter;

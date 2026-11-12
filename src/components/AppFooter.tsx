import React from 'react';
import { LegalPagesModal } from './legal/LegalPagesModal';
import { LEGAL_DOC_ORDER, LEGAL_DOCS } from '../lib/legal/legalDocs';
import { openLegalDoc } from '../lib/legal/legalPagesStore';
import { PRODUCT_NAME } from '../lib/brand';
import { MedicalDisclosureModal, hasDisclosureAcknowledged, resetDisclosureAcknowledgment } from './legal/MedicalDisclosureModal';

export const AppFooter: React.FC = () => {
  const [disclaimerOpen, setDisclaimerOpen] = React.useState(false);

  const handleDisclaimerClick = () => {
    setDisclaimerOpen(true);
  };

  return (
    <footer className="shell-footer shrink-0 py-3 md:py-4 px-4 md:px-10">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-x-6 gap-y-2">
        {/* On a phone the legal row wraps to five lines at the desktop gap,
            which pinned the footer at ~185px of an 844px screen. Tighter gaps
            fit three links per line and leave the reading region the room. */}
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 sm:gap-x-4">
          <span>© {new Date().getFullYear()} {PRODUCT_NAME}</span>
          {LEGAL_DOC_ORDER.map((docId) => (
            <button
              key={docId}
              onClick={() => openLegalDoc(docId)}
              className="transition-colors cursor-pointer uppercase tracking-wider"
            >
              {LEGAL_DOCS[docId].shortLabel}
            </button>
          ))}
          <button
            onClick={handleDisclaimerClick}
            data-shell-action="disclaimer"
            className="transition-colors cursor-pointer uppercase tracking-wider"
          >
            Health &amp; Safety
          </button>
          <button
            type="button"
            onClick={() => { window.dispatchEvent(new CustomEvent('bodysignal:navigate', { detail: 'feedback' })); }}
            className="uppercase tracking-wider transition-colors hover:text-white cursor-pointer"
          >
            Feedback &amp; Ideas
          </button>
        </div>
        <div className="shell-footer__note shrink-0">
          <span>Educational reflection only. Not medical advice.</span>
        </div>
      </div>
      <MedicalDisclosureModal
        open={disclaimerOpen}
        onAcknowledge={() => setDisclaimerOpen(false)}
      />
      <LegalPagesModal />
    </footer>
  );
};

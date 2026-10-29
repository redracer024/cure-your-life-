// OriginBackButton — the single return affordance a deep concept page carries
// (Connected Exploration Part XXXI: "← Back to IBS"; Experience Polish Part B).
//
// It never reads browser history. Resolution order, and there is always exactly
// one button (never two competing Back controls):
//
//   1. a real BodySignal door the reader arrived through → "Back to <door>"
//   2. the caller's logical parent (a browse list, an expanded card) →
//      "Back to <parent>"
//   3. otherwise Home — Part B's rule that Back is never a dead end.
//
// The fallback is a real navigation event (`bodysignal:navigate`), not a
// history call, so it can never dump the reader on an external site.

import { AppBackButton } from './AppBackButton';
import { useExplorationOrigin } from '../../hooks/useExplorationOrigin';
import { openDoor } from '../../lib/navigation/doorNavigation';
import { returnToDoor } from '../../lib/navigation/explorationOrigin';

export interface OriginBackFallback {
  /** Visible label, e.g. "All patterns" / "All symptoms". */
  label: string;
  /** Optional aria-label override (keeps an existing spec's accessible name). */
  ariaLabel?: string;
  /** Where the fallback goes when no origin door exists. */
  onFallback: () => void;
}

interface OriginBackButtonProps {
  className?: string;
  /**
   * Logical parent used when the reader did not arrive through a real door
   * (deep link, reload, first entry). Omit it and Back returns Home.
   */
  fallback?: OriginBackFallback;
}

export function OriginBackButton({ className, fallback }: OriginBackButtonProps) {
  const { returnDoor } = useExplorationOrigin();

  if (returnDoor) {
    return (
      <AppBackButton
        onBack={() => returnToDoor()}
        label={`Back to ${returnDoor.label}`}
        ariaLabel={`Back to ${returnDoor.label}`}
        className={className}
      />
    );
  }

  if (fallback) {
    return (
      <AppBackButton
        onBack={fallback.onFallback}
        label={fallback.label}
        ariaLabel={fallback.ariaLabel ?? `Back to ${fallback.label}`}
        className={className}
      />
    );
  }

  return (
    <AppBackButton
      onBack={() => openDoor({ type: 'home', id: 'home', label: 'Home' }, { recordOrigin: false })}
      label="Home"
      ariaLabel="Back to Home"
      className={className}
    />
  );
}

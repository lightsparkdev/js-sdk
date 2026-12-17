import styled from "@emotion/styled";
import { AlertDialog, Button } from "@lightsparkdev/origin";
import { useCallback, useState, type ReactNode } from "react";

const LOCAL_HOSTS = new Set([
  "localhost",
  "127.0.0.1",
  "0.0.0.0",
  "[::1]",
  "::1",
]);
const LOCAL_SUFFIXES = [".localhost"];
const NON_PROD_LABELS = new Set(["dev", "test", "loadtest", "staging"]);
// A namespace label says nothing about which cluster serves the name.
const IN_CLUSTER_SUFFIXES = [".svc", ".internal", ".local"];

/**
 * Whether a base URL reaches a production Grid. Anything that is not
 * recognisably local or a named non-prod environment counts as production, so
 * an unfamiliar host gets the guard.
 */
export function isProdUrl(url: string | undefined): boolean {
  if (!url) return false;
  let host: string;
  try {
    host = new URL(url).hostname.toLowerCase().replace(/\.+$/, "");
  } catch {
    return true;
  }
  if (LOCAL_HOSTS.has(host)) return false;
  if (host.startsWith("[")) return true;
  if (LOCAL_SUFFIXES.some((suffix) => host.endsWith(suffix))) return false;
  if (IN_CLUSTER_SUFFIXES.some((suffix) => host.endsWith(suffix))) return true;
  if (
    /^\d+\.\d+\.\d+\.\d+$/.test(host) &&
    /^(10|127|192\.168|172\.(1[6-9]|2\d|3[01]))\./.test(host)
  ) {
    return false;
  }
  return !host.split(".").some((label) => NON_PROD_LABELS.has(label));
}

export function ProdBanner({ target }: { target: string }) {
  return (
    <Banner role="alert">
      <BannerTag>PRODUCTION</BannerTag>
      <span>
        Requests go to <Mono>{target}</Mono> and move real money. Execute and
        transfer-out ask for confirmation first.
      </span>
    </Banner>
  );
}

export interface ProdConfirmRequest {
  title: string;
  target: string;
  request: string;
  detail?: string;
  run: () => Promise<void> | void;
}

/**
 * Holds one pending money-moving action until the operator confirms it. When
 * the target is not production, `guard` runs the action straight away.
 */
export function useProdConfirm(isProd: boolean) {
  const [pending, setPending] = useState<ProdConfirmRequest | null>(null);
  const [busy, setBusy] = useState(false);

  const guard = useCallback(
    (request: ProdConfirmRequest) => {
      if (!isProd) {
        void request.run();
        return;
      }
      setPending(request);
    },
    [isProd],
  );

  const confirm = async () => {
    if (!pending) return;
    setBusy(true);
    try {
      await pending.run();
    } finally {
      setBusy(false);
      setPending(null);
    }
  };

  const dialog: ReactNode = (
    <AlertDialog.Root
      open={pending !== null}
      onOpenChange={(open) => {
        if (!open && !busy) setPending(null);
      }}
    >
      <AlertDialog.Portal>
        <AlertDialog.Backdrop />
        <Popup>
          <AlertDialog.Title>{pending?.title}</AlertDialog.Title>
          <AlertDialog.Description>
            This sends a live request to production. Funds that leave cannot be
            pulled back from the harness.
          </AlertDialog.Description>
          <Summary>
            <SummaryRow label="Target" value={pending?.target ?? ""} />
            <SummaryRow label="Request" value={pending?.request ?? ""} />
            {pending?.detail ? (
              <SummaryRow label="Body" value={pending.detail} mono />
            ) : null}
          </Summary>
          <AlertDialog.Actions>
            <AlertDialog.Close
              render={<Button variant="outline" size="compact" />}
              disabled={busy}
            >
              Cancel
            </AlertDialog.Close>
            <Button
              variant="critical"
              size="compact"
              loading={busy}
              disabled={busy}
              onClick={() => void confirm()}
            >
              Send to production
            </Button>
          </AlertDialog.Actions>
        </Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );

  return { guard, dialog };
}

function SummaryRow({
  label,
  value,
  mono,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div>
      <SummaryLabel>{label}</SummaryLabel>
      {mono ? <Pre>{value}</Pre> : <SummaryValue>{value}</SummaryValue>}
    </div>
  );
}

const Banner = styled.div`
  display: flex;
  align-items: center;
  gap: var(--spacing-sm, 12px);
  padding: var(--spacing-sm, 12px) var(--spacing-md, 16px);
  border-radius: var(--corner-radius-lg, 12px);
  background: var(--surface-critical, #d92d20);
  color: var(--text-on-critical, #fff);
  font-size: var(--font-size-base, 14px);
  font-weight: var(--font-weight-medium, 500);
`;

const BannerTag = styled.span`
  padding: 2px 8px;
  border: 1.5px solid currentColor;
  border-radius: var(--corner-radius-sm, 6px);
  font-weight: var(--font-weight-bold, 700);
  letter-spacing: 0.08em;
`;

const Mono = styled.span`
  font-family: var(--font-family-mono);
  word-break: break-all;
`;

const Popup = styled(AlertDialog.Popup)`
  && {
    top: 50%;
    max-height: calc(100dvh - var(--spacing-2xl, 32px));
  }
`;

const Summary = styled.div`
  display: flex;
  flex-direction: column;
  flex: 1 1 auto;
  min-height: 0;
  overflow: auto;
  gap: var(--spacing-xs, 8px);
  margin: 0 var(--spacing-xl, 24px) var(--spacing-md, 16px);
  padding: var(--spacing-sm, 12px);
  border: var(--stroke-xs, 0.5px) solid var(--border-primary);
  border-radius: var(--corner-radius-sm, 6px);
  background: var(--surface-secondary);
`;

const SummaryLabel = styled.div`
  color: var(--text-primary, #1a1a1a);
  font-size: var(--font-size-sm, 12px);
  font-weight: var(--font-weight-medium, 500);
`;

const SummaryValue = styled.div`
  color: var(--text-secondary, #7c7c7c);
  font-size: var(--font-size-base, 14px);
  overflow-wrap: anywhere;
`;

const Pre = styled.pre`
  margin: 0;
  font-family: var(--font-family-mono);
  font-size: var(--font-size-sm, 12px);
  color: var(--text-secondary, #7c7c7c);
  white-space: pre-wrap;
  word-break: break-all;
`;

import { Button } from "@lightsparkdev/origin";
import { useEffect, useState } from "react";

import { gridPath, parseJsonField } from "../api";
import { ButtonRow, CopyableId, Note, Panel } from "../sca/ui";
import { JsonField, pickId, TextField, type CallFn } from "./common";

// The cross-border templates use placeholders, so an unedited body fails
// validation instead of paying out to a real account someone else owns.
const TEMPLATES = {
  EUR: (customerId: string) => ({
    customerId,
    currency: "EUR",
    defaultUmaDepositAccount: false,
    accountInfo: {
      accountType: "EUR_ACCOUNT",
      iban: "DE89370400440532013000",
      swiftCode: "COBADEFFXXX",
      beneficiary: {
        beneficiaryType: "INDIVIDUAL",
        fullName: "Harness Test User",
        address: {
          line1: "Friedrichstrasse 123",
          city: "Berlin",
          postalCode: "10117",
          country: "DE",
        },
      },
    },
  }),
  MXN: (customerId: string) => ({
    customerId,
    currency: "MXN",
    defaultUmaDepositAccount: false,
    accountInfo: {
      accountType: "MXN_ACCOUNT",
      clabeNumber: "<18-digit CLABE>",
      beneficiary: {
        beneficiaryType: "INDIVIDUAL",
        fullName: "<account holder name>",
        address: {
          line1: "<street>",
          city: "<city>",
          postalCode: "<postal code>",
          country: "MX",
        },
      },
    },
  }),
  // taxId is the holder's CPF (11 digits) or CNPJ (14 digits).
  BRL: (customerId: string) => ({
    customerId,
    currency: "BRL",
    defaultUmaDepositAccount: false,
    accountInfo: {
      accountType: "BRL_ACCOUNT",
      pixKey: "<PIX key>",
      pixKeyType: "CPF",
      taxId: "<CPF or CNPJ digits>",
      beneficiary: {
        beneficiaryType: "INDIVIDUAL",
        fullName: "<account holder name>",
        address: {
          line1: "<street>",
          city: "<city>",
          postalCode: "<postal code>",
          country: "BR",
        },
      },
    },
  }),
  // bankName must match a GET /discoveries name exactly.
  NGN: (customerId: string) => ({
    customerId,
    currency: "NGN",
    defaultUmaDepositAccount: false,
    accountInfo: {
      accountType: "NGN_ACCOUNT",
      accountNumber: "<10-digit NUBAN>",
      bankName: "<bankName from /discoveries>",
      beneficiary: {
        beneficiaryType: "INDIVIDUAL",
        fullName: "<account holder name>",
        address: {
          line1: "<street>",
          city: "<city>",
          postalCode: "<postal code>",
          country: "NG",
        },
      },
    },
  }),
  Crypto: (customerId: string) => ({
    customerId,
    currency: "USDC",
    ownershipType: "FIRST_PARTY",
    accountInfo: {
      accountType: "SOLANA_WALLET",
      address: "<solana-address>",
    },
  }),
} satisfies Record<string, (customerId: string) => object>;

type TemplateId = keyof typeof TEMPLATES;

const TEMPLATE_BUTTONS: { id: TemplateId; label: string }[] = [
  { id: "EUR", label: "EUR IBAN" },
  { id: "MXN", label: "MXN CLABE" },
  { id: "BRL", label: "BRL PIX" },
  { id: "NGN", label: "NGN bank" },
  { id: "Crypto", label: "Crypto" },
];

function template(id: TemplateId, customerId: string): string {
  return JSON.stringify(TEMPLATES[id](customerId), null, 2);
}

export function ExternalAccountsPanel({
  call,
  customerId,
  onAccountId,
}: {
  call: CallFn;
  customerId: string;
  onAccountId?: (customerId: string, id: string) => void;
}) {
  const [templateId, setTemplateId] = useState<TemplateId>("EUR");
  const [body, setBody] = useState(() => template("EUR", customerId));
  const [externalAccountId, setExternalAccountId] = useState("");

  // Rebuild the template when the active customer changes so the body always
  // carries the right customerId; switching customers resets any hand edits.
  useEffect(() => {
    setBody(template(templateId, customerId));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [customerId]);

  const pickTemplate = (id: TemplateId) => {
    setTemplateId(id);
    setBody(template(id, customerId));
  };

  const create = async () => {
    const payload = parseJsonField(body);
    const sentFor = (payload as { customerId?: unknown } | null)?.customerId;
    const forCustomer = typeof sentFor === "string" ? sentFor : customerId;
    const r = await call(
      "POST",
      gridPath("/customers/external-accounts"),
      payload,
    );
    const id = pickId(r.json);
    if (id) {
      setExternalAccountId(id);
      onAccountId?.(forCustomer, id);
    }
  };

  const list = () =>
    void call(
      "GET",
      gridPath("/customers/external-accounts?customerId=") +
        encodeURIComponent(customerId),
    );

  const byId = (method: "GET" | "DELETE") => {
    const id = externalAccountId.trim();
    if (!id) return;
    void call(
      method,
      gridPath(`/customers/external-accounts/${encodeURIComponent(id)}`),
    );
  };

  return (
    <Panel
      title="External accounts"
      subtitle="Create EUR, MXN, BRL, NGN or crypto-wallet destinations, then trust / pay out to them. Replace every <placeholder> with real account details."
    >
      <ButtonRow>
        {TEMPLATE_BUTTONS.map(({ id, label }) => (
          <Button
            key={id}
            variant={id === templateId ? "secondary" : "outline"}
            onClick={() => pickTemplate(id)}
          >
            {label}
          </Button>
        ))}
      </ButtonRow>
      <JsonField
        label={`Create body — POST ${gridPath("/customers/external-accounts")}`}
        value={body}
        onChange={setBody}
        rows={18}
      />
      <ButtonRow>
        <Button disabled={!customerId} onClick={() => void create()}>
          Create external account
        </Button>
        <Button variant="secondary" disabled={!customerId} onClick={list}>
          List
        </Button>
      </ButtonRow>
      <TextField
        label="External account id (get / delete)"
        value={externalAccountId}
        onChange={setExternalAccountId}
      />
      <ButtonRow>
        <Button variant="secondary" onClick={() => byId("GET")}>
          Get
        </Button>
        <Button variant="ghost" onClick={() => byId("DELETE")}>
          Delete
        </Button>
      </ButtonRow>
      {externalAccountId && (
        <Note>
          Last external account: <CopyableId value={externalAccountId} />
        </Note>
      )}
    </Panel>
  );
}

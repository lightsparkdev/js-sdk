import { AlertDialog } from "./index";
import { Button } from "../Button";

const LONG_NAME =
  "GRID_RFI_OUTGOING_CORSA_ENABLED_FOR_EVERY_PLATFORM_IN_PRODUCTION";

export function TestDialog() {
  return (
    <AlertDialog.Root defaultOpen>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop />
        <AlertDialog.Popup>
          <AlertDialog.Title>Test Title</AlertDialog.Title>
          <AlertDialog.Description>
            Test description text.
          </AlertDialog.Description>
          <AlertDialog.Actions>
            <AlertDialog.Close render={<Button variant="outline" />}>
              Cancel
            </AlertDialog.Close>
            <AlertDialog.Close render={<Button variant="filled" />}>
              Confirm
            </AlertDialog.Close>
          </AlertDialog.Actions>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}

export function TestDialogWithTrigger() {
  return (
    <AlertDialog.Root>
      <AlertDialog.Trigger render={<Button variant="outline" />}>
        Open Dialog
      </AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop />
        <AlertDialog.Popup>
          <AlertDialog.Title>Test Title</AlertDialog.Title>
          <AlertDialog.Description>Test description.</AlertDialog.Description>
          <AlertDialog.Actions>
            <AlertDialog.Close render={<Button variant="outline" />}>
              Cancel
            </AlertDialog.Close>
          </AlertDialog.Actions>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}

export function TestLongNameDialog() {
  return (
    <AlertDialog.Root defaultOpen>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop />
        <AlertDialog.Popup>
          <AlertDialog.Title>Save changes to {LONG_NAME}?</AlertDialog.Title>
          <AlertDialog.Description>
            Every check of {LONG_NAME} uses the new groups.
          </AlertDialog.Description>
          <AlertDialog.Actions>
            <AlertDialog.Close render={<Button variant="outline" />}>
              Cancel
            </AlertDialog.Close>
          </AlertDialog.Actions>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}

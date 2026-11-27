"use client";

import { PButton, PHeading, PModal, PText } from "@porsche-design-system/components-react";
import styles from "./ClearAllDialog.module.css";

type Props = {
  open: boolean;
  count: number;
  onConfirm: () => void;
  onCancel: () => void;
};

export function ClearAllDialog({ open, count, onConfirm, onCancel }: Props) {
  return (
    <PModal
      open={open}
      aria={{ role: "alertdialog" }}
      disableBackdropClick
      onDismiss={onCancel}
    >
      <PHeading slot="header" size="lg" tag="h2">
        Delete all tickets?
      </PHeading>
      <PText>
        {`This removes all ${count} ticket${count === 1 ? "" : "s"} from this browser. You can undo it right after.`}
      </PText>
      <div slot="footer" role="group" className={styles.footer}>
        <PButton type="button" onClick={onConfirm}>
          Delete all
        </PButton>
        <PButton type="button" variant="secondary" onClick={onCancel}>
          Cancel
        </PButton>
      </div>
    </PModal>
  );
}

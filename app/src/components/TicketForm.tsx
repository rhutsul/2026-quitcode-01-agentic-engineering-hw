"use client";

import { useState, type FormEvent } from "react";
import {
  PButton,
  PInputText,
  PRadioGroup,
  PRadioGroupOption,
  PTextarea,
  type InputTextInputEventDetail,
  type RadioGroupChangeEventDetail,
  type TextareaInputEventDetail,
} from "@porsche-design-system/components-react";
import {
  isPriority,
  validateDraft,
  validateField,
  SEVERITY_RULE,
  type FieldName,
  type FormErrors,
  type TicketDraft,
} from "@/lib/tickets";
import styles from "./TicketForm.module.css";

const EMPTY_DRAFT: TicketDraft = {
  customer: "",
  address: "",
  issue: "",
  priority: "Normal",
};

type Props = {
  // Returns false when the ticket could not be saved; the input is kept then.
  onCreate: (draft: TicketDraft) => boolean;
};

export function TicketForm({ onCreate }: Props) {
  const [draft, setDraft] = useState<TicketDraft>(EMPTY_DRAFT);
  const [errors, setErrors] = useState<FormErrors>({});

  // Fields are controlled: `value` always comes from React state. The PDS
  // wrapper re-applies every prop when `state`/`message` change; with an
  // uncontrolled input that reset the value and lost the first typed
  // character (see docs/ab-experiment.md). With a controlled value the
  // re-applied prop is the text the user just typed.
  const updateField = (field: FieldName, value: string) => {
    setDraft((prev) => ({ ...prev, [field]: value }));
    // Re-check only fields that already show an error, so the message goes
    // away as soon as the input becomes valid, without nagging on first focus.
    setErrors((prev) => {
      if (!prev[field]) return prev;
      return { ...prev, [field]: validateField(field, value) };
    });
  };

  const onTextInput =
    (field: FieldName) =>
    (event: CustomEvent<InputTextInputEventDetail | TextareaInputEventDetail>) => {
      updateField(field, (event.target as HTMLElement & { value: string }).value ?? "");
    };

  const onPriorityChange = (event: CustomEvent<RadioGroupChangeEventDetail>) => {
    const value = (event.target as HTMLElement & { value: unknown }).value;
    if (isPriority(value)) setDraft((prev) => ({ ...prev, priority: value }));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = validateDraft(draft);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const saved = onCreate({
      customer: draft.customer.trim(),
      address: draft.address.trim(),
      issue: draft.issue.trim(),
      priority: draft.priority,
    });
    if (saved) setDraft(EMPTY_DRAFT);
  };

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <div className={styles.formGrid}>
        <PInputText
          name="customer"
          label="Customer"
          required
          value={draft.customer}
          onInput={onTextInput("customer")}
          state={errors.customer ? "error" : "none"}
          message={errors.customer}
        />
        <PInputText
          name="address"
          label="Address"
          required
          value={draft.address}
          onInput={onTextInput("address")}
          state={errors.address ? "error" : "none"}
          message={errors.address}
        />
      </div>
      <PTextarea
        name="issue"
        label="Issue"
        description='Mention "OOS" or "out of service" if the line is down.'
        rows={4}
        required
        value={draft.issue}
        onInput={onTextInput("issue")}
        state={errors.issue ? "error" : "none"}
        message={errors.issue}
      />
      <PRadioGroup
        name="priority"
        label="Priority"
        description={SEVERITY_RULE}
        direction="row"
        value={draft.priority}
        onChange={onPriorityChange}
      >
        <PRadioGroupOption value="Normal" label="Normal" />
        <PRadioGroupOption value="High" label="High" />
      </PRadioGroup>
      <PButton type="submit">Create ticket</PButton>
    </form>
  );
}

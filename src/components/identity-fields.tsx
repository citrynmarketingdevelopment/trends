"use client";

import { useState } from "react";

type Channel = "phone" | "email";

type ContactInputProps = {
  id: string;
  channel: Channel;
  name: "phone" | "email" | "identifier";
  required: boolean;
  disabled?: boolean;
  defaultValue: string | undefined;
  error: string | undefined;
};

function ContactInput({ id, channel, name, required, disabled, defaultValue, error }: ContactInputProps) {
  const type = channel === "phone" ? "tel" : "email";
  const errorId = error ? id + "-error" : undefined;

  return (
    <div className="tr-field">
      <label className="tr-label" htmlFor={id}>
        {channel === "phone" ? "Phone number" : "Email address"}{" "}
        <span className="tr-qualifier">({required ? "required" : "optional"})</span>
      </label>
      <input
        className="tr-control"
        id={id}
        name={name}
        type={type}
        inputMode={type}
        pattern={channel === "phone" ? "(?=.*[0-9])[^@]+" : undefined}
        autoComplete={name === "identifier" ? "username" : type}
        autoCapitalize="none"
        spellCheck={false}
        required={required}
        disabled={disabled}
        defaultValue={defaultValue}
        aria-invalid={error ? true : undefined}
        aria-describedby={errorId}
      />
      {error && <p id={errorId} className="tr-error">{error}</p>}
    </div>
  );
}

type ContactFieldsProps = {
  idPrefix: string;
  values?: Partial<Record<Channel, string>>;
  errors?: Partial<Record<Channel, string>>;
};

/** Contact details within an intake form or a manager-authorized worker enrollment. */
export function ContactFields({ idPrefix, values, errors }: ContactFieldsProps) {
  return (
    <div className="tr-stack">
      <ContactInput id={idPrefix + "-phone"} channel="phone" name="phone" required
        defaultValue={values?.phone} error={errors?.phone} />
      <ContactInput id={idPrefix + "-email"} channel="email" name="email" required={false}
        defaultValue={values?.email} error={errors?.email} />
    </div>
  );
}

type SignInFieldsProps = {
  idPrefix: string;
  initialChannel?: Channel;
  values?: Partial<Record<Channel, string>>;
  errors?: Partial<Record<Channel, string>>;
};

/** The enclosing form submits only the selected channel and its identifier. */
export function SignInFields({ idPrefix, initialChannel = "phone", values, errors }: SignInFieldsProps) {
  const [channel, setChannel] = useState<Channel>(initialChannel);
  const channels: Channel[] = ["phone", "email"];

  return (
    <div className="tr-stack">
      <fieldset className="tr-methods">
        <legend className="tr-label">Sign in with</legend>
        <div className="tr-cluster">
          {channels.map((method) => (
            <label key={method}>
              <input type="radio" name="channel" value={method} checked={channel === method}
                onChange={() => setChannel(method)} />
              {method === "phone" ? "Phone" : "Email"}
            </label>
          ))}
        </div>
      </fieldset>
      {channels.map((method) => (
        <div key={method} hidden={channel !== method}>
          <ContactInput id={idPrefix + "-" + method} name="identifier" channel={method}
            required={channel === method} disabled={channel !== method}
            defaultValue={values?.[method]} error={errors?.[method]} />
        </div>
      ))}
    </div>
  );
}

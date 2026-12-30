import { type InvalidEvent, type SubmitEvent, useRef, useState } from 'react';

import { ApiError, createUrl, type Field as FieldName } from '@/api';
import { EndingPreview } from '@/components/ending-preview';
import type { CreatedUrl } from '@/components/short-url-result';
import { Button } from '@/components/ui/button';
import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';

type Errors = Partial<Record<FieldName | 'form', string>>;

const FIELD_ERRORS: Record<FieldName, string> = {
  longUrl: 'Enter a full link that starts with http:// or https://, up to 2,048 characters.',
  customAlias:
    'Use 3 to 32 letters, digits, “_” or “-”, starting with a letter or digit. “urls” is reserved.',
  expiresAt: 'Choose today or a later date.',
};

export function CreateUrlForm({ onCreated }: { onCreated: (created: CreatedUrl) => void }) {
  const form = useRef<HTMLFormElement>(null);
  const [alias, setAlias] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [pending, setPending] = useState(false);

  function showFieldError(field: FieldName, message: string) {
    setErrors((current) => ({ ...current, [field]: message }));
    // Browser checks can fail for several fields at once: focus the first one. If they pass, the
    // server rejected this field.
    form.current?.querySelector<HTMLInputElement>(`:invalid, [name=${field}]`)?.focus();
  }

  // Shows our message instead of the browser's popup.
  function handleInvalid(event: InvalidEvent<HTMLInputElement>) {
    event.preventDefault();
    const field = event.currentTarget.name as FieldName;
    showFieldError(field, FIELD_ERRORS[field]);
  }

  function clearError(field: FieldName) {
    setErrors((current) => ({ ...current, [field]: undefined, form: undefined }));
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const longUrl = String(data.get('longUrl'));
    const lastDay = String(data.get('expiresAt'));
    // The link works until the end of the chosen day in the user's time zone.
    const expiresAt = lastDay ? new Date(`${lastDay}T23:59:59`).toISOString() : undefined;

    setErrors({});
    setPending(true);
    try {
      const shortUrl = await createUrl({ longUrl, customAlias: alias || undefined, expiresAt });
      onCreated({ shortUrl, longUrl, expiresAt });
    } catch (error) {
      setPending(false);
      if (!(error instanceof ApiError)) throw error;
      if (error.field) {
        showFieldError(
          error.field,
          error.code === 'ALIAS_TAKEN'
            ? `“${alias}” is already taken. Try another ending.`
            : FIELD_ERRORS[error.field],
        );
      } else {
        setErrors({ form: describeFailure(error) });
      }
    }
  }

  return (
    <>
      <h1 className="text-4xl font-extrabold text-balance sm:text-5xl">Make a long link short</h1>

      <form ref={form} onSubmit={handleSubmit} className="mt-7 flex flex-col gap-7">
        <Field data-invalid={Boolean(errors.longUrl)}>
          <FieldLabel htmlFor="longUrl">Long link</FieldLabel>
          <Input
            id="longUrl"
            name="longUrl"
            type="url"
            required
            pattern="[Hh][Tt][Tt][Pp][Ss]?://.+"
            autoFocus
            autoComplete="off"
            placeholder="https://"
            className="h-18 text-xl"
            aria-invalid={Boolean(errors.longUrl)}
            aria-describedby="longUrl-error"
            onInvalid={handleInvalid}
            onChange={() => clearError('longUrl')}
          />
          <FieldError id="longUrl-error">{errors.longUrl}</FieldError>
        </Field>

        <div className="grid items-start gap-x-6 gap-y-7 md:grid-cols-[1fr_1fr_auto]">
          <Field data-invalid={Boolean(errors.customAlias)}>
            <FieldLabel htmlFor="customAlias">Custom ending (optional)</FieldLabel>
            <Input
              id="customAlias"
              name="customAlias"
              pattern="(?!urls$)[A-Za-z0-9][A-Za-z0-9_\-]{2,31}"
              maxLength={32}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              value={alias}
              aria-invalid={Boolean(errors.customAlias)}
              aria-describedby="customAlias-error"
              onInvalid={handleInvalid}
              onChange={(event) => {
                setAlias(event.target.value);
                clearError('customAlias');
              }}
            />
            <FieldError id="customAlias-error">{errors.customAlias}</FieldError>
          </Field>

          <Field data-invalid={Boolean(errors.expiresAt)}>
            <FieldLabel htmlFor="expiresAt">Last day it works (optional)</FieldLabel>
            <Input
              id="expiresAt"
              name="expiresAt"
              type="date"
              min={today()}
              aria-invalid={Boolean(errors.expiresAt)}
              aria-describedby="expiresAt-error"
              onInvalid={handleInvalid}
              onChange={() => clearError('expiresAt')}
            />
            <FieldError id="expiresAt-error">{errors.expiresAt}</FieldError>
          </Field>

          {/* The top margin is the height of a label, so the button lines up with the inputs. */}
          <Button type="submit" disabled={pending} className="md:mt-8">
            {pending ? 'Shortening…' : 'Shorten link'}
          </Button>
        </div>

        {errors.form && (
          <p role="alert" className="text-destructive">
            {errors.form}
          </p>
        )}
      </form>

      <EndingPreview ending={alias} />
    </>
  );
}

function describeFailure({ code }: ApiError): string {
  return code === 'NETWORK_ERROR'
    ? 'Could not reach the server. Check your connection and try again.'
    : 'Something went wrong on the server and the link was not shortened. Try again.';
}

/** Local date as YYYY-MM-DD. `toISOString` would give the UTC date. */
function today(): string {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

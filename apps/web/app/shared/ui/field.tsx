import { useId, useRef, useState } from "react";

/**
 * Input bersama (design.md §5.4) dengan efek ketik yang konsisten di seluruh
 * platform.
 *
 * Ciri yang dijaga di sini, bukan didisiplin per halaman:
 * - **Garis bawah tumbuh** dari kiri saat fokus, dan berdenyut sekali setiap
 *   ketukan — itu "efek mengetik"-nya: umpan balik halus bahwa huruf masuk,
 *   tanpa menggeser teks atau memicu layout ulang.
 * - `caret-color` merek, jadi kursor ketik ikut berwarna di semua field.
 * - Label selalu terlihat di atas field; placeholder bukan label.
 * - Galat dihubungkan lewat `aria-describedby`, bukan sekadar teks merah.
 *
 * Efek ketukan dimatikan pada `prefers-reduced-motion` lewat CSS.
 */
function useTypingPulse() {
  const [typing, setTyping] = useState(false);
  const timer = useRef<number>(0);

  function bump() {
    setTyping(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setTyping(false), 220);
  }

  return { typing, bump } as const;
}

type FieldShellProps = {
  label: string;
  hint?: string;
  error?: string;
  htmlFor: string;
  typing: boolean;
  children: React.ReactNode;
};

function FieldShell({ label, hint, error, htmlFor, typing, children }: FieldShellProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-[13px] font-semibold text-ink">
        {label}
      </label>
      <div
        className="field-shell"
        data-typing={typing ? "true" : "false"}
        data-invalid={error ? "true" : "false"}
      >
        {children}
      </div>
      {error ? (
        <p id={`${htmlFor}-error`} className="text-[12px] text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={`${htmlFor}-hint`} className="text-[12px] text-subtle">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

const CONTROL =
  "h-11 w-full rounded-[var(--radius-md)] border border-line bg-surface-2 px-3 text-[15px] font-normal text-ink outline-none transition-colors duration-[var(--t-base)] placeholder:text-subtle/70 focus:border-brand";

export function TextField({
  label,
  hint,
  error,
  className = "",
  id,
  onInput,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  hint?: string;
  error?: string;
}) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  const { typing, bump } = useTypingPulse();

  return (
    <FieldShell label={label} hint={hint} error={error} htmlFor={fieldId} typing={typing}>
      <input
        id={fieldId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${fieldId}-error` : hint ? `${fieldId}-hint` : undefined}
        className={`${CONTROL} ${className}`}
        onInput={(event) => {
          bump();
          onInput?.(event);
        }}
        {...props}
      />
    </FieldShell>
  );
}

export function TextAreaField({
  label,
  hint,
  error,
  className = "",
  id,
  onInput,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label: string;
  hint?: string;
  error?: string;
}) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  const { typing, bump } = useTypingPulse();

  return (
    <FieldShell label={label} hint={hint} error={error} htmlFor={fieldId} typing={typing}>
      <textarea
        id={fieldId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${fieldId}-error` : hint ? `${fieldId}-hint` : undefined}
        className={`${CONTROL} h-auto min-h-[120px] resize-y py-3 leading-relaxed ${className}`}
        onInput={(event) => {
          bump();
          onInput?.(event);
        }}
        {...props}
      />
    </FieldShell>
  );
}

/**
 * Nominal rupiah.
 *
 * `type="number"` ditolak di sini karena dua alasan nyata: peramban
 * menampilkan "010000" apa adanya ketika pengguna mengetik nol di awal, dan
 * pemisah ribuan tidak mungkin ditampilkan. Field ini menyimpan angka murni,
 * menampilkan format lokal, dan membuang nol di depan setiap ketukan.
 */
export function CurrencyField({
  label,
  hint,
  error,
  value,
  onValueChange,
  locale = "id-ID",
  id,
  ...props
}: Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange"> & {
  label: string;
  hint?: string;
  error?: string;
  value: number;
  onValueChange: (value: number) => void;
  locale?: string;
}) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  const { typing, bump } = useTypingPulse();

  const display =
    value > 0 ? new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(value) : "";

  return (
    <FieldShell label={label} hint={hint} error={error} htmlFor={fieldId} typing={typing}>
      <span className="relative block">
        <span
          aria-hidden
          className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-[15px] font-semibold text-subtle"
        >
          Rp
        </span>
        <input
          id={fieldId}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          value={display}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${fieldId}-error` : hint ? `${fieldId}-hint` : undefined}
          onChange={(event) => {
            // Hanya digit yang dihitung: "010000" menjadi 10000, dan nol di
            // depan tidak pernah tersimpan maupun tampil.
            const digits = event.target.value.replace(/\D/g, "").slice(0, 12);
            onValueChange(digits === "" ? 0 : Number(digits));
            bump();
          }}
          className={`${CONTROL} h-14 pl-11 pr-4 text-[20px] font-semibold tabular-nums ${props.className ?? ""}`}
          {...props}
        />
      </span>
    </FieldShell>
  );
}

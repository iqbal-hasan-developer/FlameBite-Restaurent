"use client";

import { MapPin, UserRound } from "lucide-react";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { formatPrice } from "@/lib/utils/format-price";
import type { CustomerInfo, DeliveryZone } from "@/types/order";

type CustomerFormProps = {
  copy: Dictionary["checkoutPage"];
  errors: Partial<Record<keyof CustomerInfo, string>>;
  form: CustomerInfo;
  locale: Locale;
  onChange: (field: keyof CustomerInfo, value: string) => void;
  selectedZone?: DeliveryZone;
  zones: DeliveryZone[];
};

export function CustomerForm({
  copy,
  errors,
  form,
  locale,
  onChange,
  selectedZone,
  zones,
}: CustomerFormProps) {
  return (
    <div className="rounded-lg border border-brand-line bg-white p-5 shadow-soft">
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-brand-red text-white">
          <UserRound className="h-5 w-5" />
        </span>
        <div>
          <h2 className="text-xl font-black leading-[1.18] text-brand-ink">
            {copy.customer.title}
          </h2>
          <p className="mt-1 text-sm leading-6 text-brand-muted">
            {copy.customer.subtitle}
          </p>
        </div>
      </div>
      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <TextField
          error={errors.fullName}
          label={copy.fields.fullName}
          onChange={(value) => onChange("fullName", value)}
          placeholder={copy.placeholders.fullName}
          value={form.fullName}
        />
        <TextField
          error={errors.phone}
          label={copy.fields.phone}
          onChange={(value) => onChange("phone", value)}
          placeholder={copy.placeholders.phone}
          value={form.phone}
        />
        <TextField
          label={copy.fields.email}
          onChange={(value) => onChange("email", value)}
          placeholder={copy.placeholders.email}
          value={form.email ?? ""}
        />
        <label>
          <span className="mb-2 block text-sm font-black leading-relaxed text-brand-ink">
            {copy.fields.area}
          </span>
          <select
            className="h-12 w-full rounded-lg border border-brand-line bg-brand-cream px-4 text-sm font-semibold text-brand-ink outline-none transition focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/20"
            onChange={(event) => onChange("areaId", event.target.value)}
            value={form.areaId}
          >
            <option value="">{copy.placeholders.area}</option>
            {zones.map((zone) => (
              <option key={zone.id} value={zone.id}>
                {zone.name[locale]} - {formatPrice(zone.charge, locale)}
              </option>
            ))}
          </select>
          {errors.areaId ? (
            <p className="mt-1.5 text-sm font-bold leading-6 text-brand-red">
              {errors.areaId}
            </p>
          ) : null}
        </label>
        <div className="md:col-span-2">
          <TextArea
            error={errors.deliveryAddress}
            label={copy.fields.address}
            onChange={(value) => onChange("deliveryAddress", value)}
            placeholder={copy.placeholders.address}
            value={form.deliveryAddress}
          />
        </div>
        <div className="md:col-span-2">
          <TextArea
            label={copy.fields.orderNote}
            onChange={(value) => onChange("orderNote", value)}
            placeholder={copy.placeholders.orderNote}
            value={form.orderNote ?? ""}
          />
        </div>
      </div>
      {selectedZone ? (
        <div className="mt-5 flex items-start gap-3 rounded-lg bg-brand-cream p-4">
          <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-brand-orange" />
          <p className="text-sm font-bold leading-6 text-brand-muted md:leading-7">
            {copy.customer.estimatedDelivery}:{" "}
            <span className="text-brand-ink">
              {selectedZone.estimatedDeliveryTime[locale]}
            </span>
          </p>
        </div>
      ) : null}
    </div>
  );
}

function TextField({
  error,
  label,
  onChange,
  placeholder,
  value,
}: {
  error?: string;
  label: string;
  onChange: (value: string) => void;
  placeholder: string;
  value: string;
}) {
  return (
    <label>
      <span className="mb-2 block text-sm font-black leading-relaxed text-brand-ink">
        {label}
      </span>
      <input
        className="h-12 w-full rounded-lg border border-brand-line bg-brand-cream px-4 text-sm font-semibold outline-none transition placeholder:text-brand-muted focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/20"
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        value={value}
      />
      {error ? (
        <p className="mt-1.5 text-sm font-bold leading-6 text-brand-red">
          {error}
        </p>
      ) : null}
    </label>
  );
}

function TextArea({
  error,
  label,
  onChange,
  placeholder,
  value,
}: {
  error?: string;
  label: string;
  onChange: (value: string) => void;
  placeholder: string;
  value: string;
}) {
  return (
    <label>
      <span className="mb-2 block text-sm font-black leading-relaxed text-brand-ink">
        {label}
      </span>
      <textarea
        className="min-h-24 w-full resize-none rounded-lg border border-brand-line bg-brand-cream p-4 text-sm font-semibold outline-none transition placeholder:text-brand-muted focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/20"
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        value={value}
      />
      {error ? (
        <p className="mt-1.5 text-sm font-bold leading-6 text-brand-red">
          {error}
        </p>
      ) : null}
    </label>
  );
}

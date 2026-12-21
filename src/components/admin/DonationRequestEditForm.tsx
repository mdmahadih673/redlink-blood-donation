"use client";

import { useState, type FormEvent } from "react";
import { LoaderCircle } from "lucide-react";
import type { AdminDonationRequestRecord } from "@/types/admin";

const fields = [
  "recipientName", "recipientDistrict", "recipientUpazila", "hospitalName",
  "fullAddress", "bloodGroup", "donationDate", "donationTime", "requestMessage",
] as const;

export type DonationRequestEditValues = Pick<AdminDonationRequestRecord, (typeof fields)[number]>;

const textFields = [
  { key: "recipientName", label: "Patient name", max: 100 },
  { key: "recipientDistrict", label: "District", max: 100 },
  { key: "recipientUpazila", label: "Upazila", max: 100 },
  { key: "hospitalName", label: "Hospital", max: 150 },
  { key: "fullAddress", label: "Full address", max: 500 },
] as const;

const bloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const control = "mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-[#DC2626] focus:ring-2 focus:ring-[#DC2626]/10";

export default function DonationRequestEditForm({ request, saving, error, onCancel, onSave }: {
  request: AdminDonationRequestRecord;
  saving: boolean;
  error: string | null;
  onCancel: () => void;
  onSave: (values: DonationRequestEditValues) => Promise<void>;
}) {
  const [values, setValues] = useState<DonationRequestEditValues>(() => ({
    recipientName: request.recipientName,
    recipientDistrict: request.recipientDistrict,
    recipientUpazila: request.recipientUpazila,
    hospitalName: request.hospitalName,
    fullAddress: request.fullAddress,
    bloodGroup: request.bloodGroup,
    donationDate: request.donationDate,
    donationTime: request.donationTime,
    requestMessage: request.requestMessage,
  }));
  const [validationError, setValidationError] = useState<string | null>(null);
  const changed = fields.some((key) => values[key].trim() !== request[key].trim());
  const setField = (key: (typeof fields)[number], value: string) => {
    setValues((current) => ({ ...current, [key]: value }));
    setValidationError(null);
  };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (fields.some((key) => !values[key].trim())) {
      setValidationError("All request fields are required.");
      return;
    }
    if (!changed || saving) return;
    const trimmed = Object.fromEntries(fields.map((key) => [key, values[key].trim()])) as DonationRequestEditValues;
    void onSave(trimmed);
  };

  return (
    <form onSubmit={submit} className="mt-5 space-y-4">
      <p className="text-sm text-slate-500">Update the pending request details. Requester and status cannot be changed here.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {textFields.map(({ key, label, max }) => (
          <label key={key} className={`text-xs font-semibold text-slate-600 ${key === "fullAddress" ? "sm:col-span-2" : ""}`}>
            {label}
            <input className={control} value={values[key]} onChange={(event) => setField(key, event.target.value)} required maxLength={max} disabled={saving} />
          </label>
        ))}
        <label className="text-xs font-semibold text-slate-600">Blood group
          <select className={control} value={values.bloodGroup} onChange={(event) => setField("bloodGroup", event.target.value)} required disabled={saving}>
            {bloodGroups.map((group) => <option key={group} value={group}>{group}</option>)}
          </select>
        </label>
        <label className="text-xs font-semibold text-slate-600">Donation date
          <input type="date" className={control} value={values.donationDate} onChange={(event) => setField("donationDate", event.target.value)} required disabled={saving} />
        </label>
        <label className="text-xs font-semibold text-slate-600">Donation time
          <input type="time" className={control} value={values.donationTime} onChange={(event) => setField("donationTime", event.target.value)} required disabled={saving} />
        </label>
      </div>
      <label className="block text-xs font-semibold text-slate-600">Request message
        <textarea className={control} rows={4} value={values.requestMessage} onChange={(event) => setField("requestMessage", event.target.value)} required maxLength={2000} disabled={saving} />
      </label>
      {(validationError || error) && <p role="alert" className="text-sm text-rose-700">{validationError || error}</p>}
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCancel} disabled={saving} className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold disabled:opacity-50">Cancel</button>
        <button type="submit" disabled={saving || !changed} className="inline-flex items-center gap-2 rounded-lg bg-[#DC2626] px-3 py-2 text-sm font-semibold text-white hover:bg-[#B91C1C] disabled:opacity-50">
          {saving && <LoaderCircle className="h-4 w-4 animate-spin" />} {saving ? "Saving…" : "Save changes"}
        </button>
      </div>
    </form>
  );
}

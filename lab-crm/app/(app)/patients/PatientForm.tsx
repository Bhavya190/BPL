"use client";

import React, { useState, useEffect, useTransition } from "react";
import { createPatient, updatePatient } from "../../../server/actions/patients";
import { Gender } from "@prisma/client";

interface Doctor {
  id: string;
  name: string;
}

interface Clinic {
  id: string;
  name: string;
}

export function PatientForm({ 
  doctors, 
  clinics, 
  initialData, 
  onCancel 
}: { 
  doctors: Doctor[]; 
  clinics: Clinic[]; 
  initialData?: any; 
  onCancel?: () => void; 
}) {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [gender, setGender] = useState<Gender>(Gender.UNKNOWN);
  const [birthDate, setBirthDate] = useState("");
  const [addressLine, setAddressLine] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [notes, setNotes] = useState("");
  const [referralDoctorId, setReferralDoctorId] = useState("");
  const [clinicId, setClinicId] = useState("");

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    setFirstName(initialData?.firstName || "");
    setLastName(initialData?.lastName || "");
    setPhone(initialData?.phone || "");
    setEmail(initialData?.email || "");
    setGender(initialData?.gender || Gender.UNKNOWN);
    
    // Format birthDate string to yyyy-MM-dd for HTML input
    let bDateStr = "";
    if (initialData?.birthDate) {
      const d = new Date(initialData.birthDate);
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      bDateStr = `${year}-${month}-${day}`;
    }
    setBirthDate(bDateStr);
    
    setAddressLine(initialData?.addressLine || "");
    setCity(initialData?.city || "");
    setState(initialData?.state || "");
    setPostalCode(initialData?.postalCode || "");
    setNotes(initialData?.notes || "");
    setReferralDoctorId(initialData?.referralDoctorId || "");
    setClinicId(initialData?.clinicId || "");
    setError(null);
    setSuccess(false);
  }, [initialData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    if (!firstName || !lastName) {
      setError("First and Last name are required.");
      return;
    }

    startTransition(async () => {
      try {
        const payload = {
          firstName,
          lastName,
          phone: phone || null,
          email: email || null,
          gender,
          birthDate: birthDate ? new Date(birthDate) : null,
          addressLine: addressLine || null,
          city: city || null,
          state: state || null,
          postalCode: postalCode || null,
          notes: notes || null,
          referralDoctorId: referralDoctorId || null,
          clinicId: clinicId || null,
        };

        if (initialData) {
          await updatePatient(initialData.id, payload);
        } else {
          await createPatient(payload);
          // Reset
          setFirstName("");
          setLastName("");
          setPhone("");
          setEmail("");
          setGender(Gender.UNKNOWN);
          setBirthDate("");
          setAddressLine("");
          setCity("");
          setState("");
          setPostalCode("");
          setNotes("");
          setReferralDoctorId("");
          setClinicId("");
        }
        setSuccess(true);
      } catch (err: any) {
        setError(err.message || "Failed to save patient");
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 text-xs">
      {error && (
        <div className="rounded-md bg-rose-50 border border-rose-200 p-3 text-rose-700 font-semibold">
          {error}
        </div>
      )}
      {success && (
        <div className="rounded-md bg-emerald-50 border border-emerald-200 p-3 text-emerald-700 font-semibold">
          Patient registered successfully!
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block font-semibold text-slate-700 mb-1">First Name *</label>
          <input
            type="text"
            required
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
          />
        </div>
        <div>
          <label className="block font-semibold text-slate-700 mb-1">Last Name *</label>
          <input
            type="text"
            required
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block font-semibold text-slate-700 mb-1">Gender</label>
          <select
            value={gender}
            onChange={(e) => setGender(e.target.value as Gender)}
            className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 bg-white outline-none focus:border-teal-500"
          >
            <option value={Gender.UNKNOWN}>Unknown</option>
            <option value={Gender.MALE}>Male</option>
            <option value={Gender.FEMALE}>Female</option>
            <option value={Gender.OTHER}>Other</option>
          </select>
        </div>
        <div>
          <label className="block font-semibold text-slate-700 mb-1">Birth Date</label>
          <input
            type="date"
            value={birthDate}
            onChange={(e) => setBirthDate(e.target.value)}
            className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 outline-none focus:border-teal-500"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block font-semibold text-slate-700 mb-1">Phone</label>
          <input
            type="text"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 outline-none focus:border-teal-500"
            placeholder="e.g. 9876543210"
          />
        </div>
        <div>
          <label className="block font-semibold text-slate-700 mb-1">Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 outline-none focus:border-teal-500"
            placeholder="patient@gmail.com"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block font-semibold text-slate-700 mb-1">Referral Doctor</label>
          <select
            value={referralDoctorId}
            onChange={(e) => setReferralDoctorId(e.target.value)}
            className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 bg-white outline-none focus:border-teal-500"
          >
            <option value="">Self / Walk-in</option>
            {doctors.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block font-semibold text-slate-700 mb-1">Partner Clinic</label>
          <select
            value={clinicId}
            onChange={(e) => setClinicId(e.target.value)}
            className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 bg-white outline-none focus:border-teal-500"
          >
            <option value="">None / Direct</option>
            {clinics.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="block font-semibold text-slate-700 mb-1">Address Line</label>
        <input
          type="text"
          value={addressLine}
          onChange={(e) => setAddressLine(e.target.value)}
          className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 outline-none focus:border-teal-500"
          placeholder="Street address"
        />
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div>
          <label className="block font-semibold text-slate-700 mb-1">City</label>
          <input
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 outline-none focus:border-teal-500"
          />
        </div>
        <div>
          <label className="block font-semibold text-slate-700 mb-1">State</label>
          <input
            type="text"
            value={state}
            onChange={(e) => setState(e.target.value)}
            className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 outline-none focus:border-teal-500"
          />
        </div>
        <div>
          <label className="block font-semibold text-slate-700 mb-1">Pincode</label>
          <input
            type="text"
            value={postalCode}
            onChange={(e) => setPostalCode(e.target.value)}
            className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 outline-none focus:border-teal-500"
          />
        </div>
      </div>

      <div>
        <label className="block font-semibold text-slate-700 mb-1">Clinical Notes</label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={2}
          className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 outline-none focus:border-teal-500 resize-none"
          placeholder="Allergies, chronic conditions, remarks..."
        />
      </div>

      <div className="flex gap-2">
        {initialData && (
          <button
            type="button"
            onClick={onCancel}
            className="w-1/3 rounded-md border border-slate-350 bg-white py-2 font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer text-sm"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={isPending}
          className={`${initialData ? "w-2/3" : "w-full"} rounded-md bg-teal-700 py-2 font-bold text-white hover:bg-teal-850 transition-colors disabled:opacity-50 cursor-pointer shadow-sm text-sm`}
        >
          {isPending 
            ? (initialData ? "Updating..." : "Submitting...") 
            : (initialData ? "Update Patient" : "Register Patient")
          }
        </button>
      </div>
    </form>
  );
}

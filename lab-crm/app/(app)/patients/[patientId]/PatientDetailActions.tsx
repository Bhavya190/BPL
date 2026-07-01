"use client";

import React, { useState, useTransition } from "react";
import { archivePatient } from "../../../../server/actions/patients";
import { PatientForm } from "../PatientForm";
import { Button } from "../../../../components/ui/Button";

export function PatientDetailActions({ 
  patient, 
  doctors, 
  clinics 
}: { 
  patient: any; 
  doctors: any[]; 
  clinics: any[]; 
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleArchive = () => {
    if (confirm(`Are you sure you want to archive this patient? All order history will remain, but the patient will be hidden from lists and new order registrations.`)) {
      startTransition(async () => {
        try {
          await archivePatient(patient.id);
          alert("Patient archived successfully.");
          window.location.href = "/patients";
        } catch (err: any) {
          alert(err.message || "Failed to archive patient");
        }
      });
    }
  };

  return (
    <div className="space-y-4 pt-4 border-t border-slate-200 mt-4">
      <div className="flex gap-2">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setIsEditing(true)}
          className="w-1/2 justify-center text-xs cursor-pointer"
        >
          Edit Profile
        </Button>
        <Button
          variant="danger"
          size="sm"
          onClick={handleArchive}
          className="w-1/2 justify-center text-xs cursor-pointer"
          loading={isPending}
        >
          Archive
        </Button>
      </div>

      {isEditing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-lg border border-slate-200 shadow-xl max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide">
                Edit Demographics ({patient.mrn})
              </h3>
              <button
                onClick={() => setIsEditing(false)}
                className="text-slate-400 hover:text-slate-600 font-bold text-lg cursor-pointer"
              >
                ×
              </button>
            </div>
            <PatientForm
              doctors={doctors}
              clinics={clinics}
              initialData={patient}
              onCancel={() => setIsEditing(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
}

import React from "react";

export type ClaimFilter = "all" | "claimed" | "unclaimed";

interface ClaimToggleProps {
  value: ClaimFilter;
  onChange: (value: ClaimFilter) => void;
}

export function ClaimToggle({ value, onChange }: ClaimToggleProps) {
  return (
    <div className="flex gap-2 mb-4">

      <button
        className={`px-3 py-1 border rounded ${
          value === "all" ? "bg-[#5c4033] text-white" : ""
        }`}
        onClick={() => onChange("all")}
      >
        All
      </button>

      <button
        className={`px-3 py-1 border rounded ${
          value === "claimed" ? "bg-[#5c4033] text-white" : ""
        }`}
        onClick={() => onChange("claimed")}
      >
        Claimed
      </button>

      <button
        className={`px-3 py-1 border rounded ${
          value === "unclaimed" ? "bg-[#5c4033] text-white" : ""
        }`}
        onClick={() => onChange("unclaimed")}
      >
        Unclaimed
      </button>

    </div>
  );
}
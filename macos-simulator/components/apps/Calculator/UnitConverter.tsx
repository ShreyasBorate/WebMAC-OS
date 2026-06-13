import React, { useState } from "react";

const lengthUnits = {
  m: 1,
  km: 1000,
  cm: 0.01,
  mm: 0.001,
} as const;

type LengthUnit = keyof typeof lengthUnits;

export default function UnitConverter() {
  const [value, setValue] = useState(1);
  const [from, setFrom] = useState<LengthUnit>("m");
  const [to, setTo] = useState<LengthUnit>("km");

  const convert = () => {
    const base = value * lengthUnits[from];
    return base / lengthUnits[to];
  };

  return (
    <div className="p-4 space-y-3">
      <input
        type="number"
        value={value}
        onChange={(e) => setValue(Number(e.target.value))}
        className="w-full bg-black/10 px-3 py-2 rounded"
      />

      <div className="flex gap-2">
        <select value={from} onChange={(e) => setFrom(e.target.value as LengthUnit)}>
          {Object.keys(lengthUnits).map(u => <option key={u}>{u}</option>)}
        </select>

        <select value={to} onChange={(e) => setTo(e.target.value as LengthUnit)}>
          {Object.keys(lengthUnits).map(u => <option key={u}>{u}</option>)}
        </select>
      </div>

      <div className="text-xl font-medium">
        = {convert()}
      </div>
    </div>
  );
}

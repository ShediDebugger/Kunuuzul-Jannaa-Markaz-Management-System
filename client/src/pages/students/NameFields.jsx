import React from 'react';

export default function NameFields({ scope, firstName, middleName, lastName, setFirstName, setMiddleName, setLastName, t }) {
  const fields = [
    [t(`${scope}.first_name`), firstName, setFirstName, true],
    [t(`${scope}.middle_name`), middleName, setMiddleName, false],
    [t(`${scope}.last_name`), lastName, setLastName, false],
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:col-span-2">
      {fields.map(([label, value, setter, required]) => (
        <div key={label}>
          <label className="block text-xs font-semibold text-gray-700 mb-1">
            {label}{required ? ' *' : ''}
          </label>
          <input
            type="text"
            required={required}
            value={value}
            onChange={(event) => setter(event.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>
      ))}
    </div>
  );
}

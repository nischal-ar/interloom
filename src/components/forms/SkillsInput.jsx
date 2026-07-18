// src/components/forms/SkillsInput.jsx
// ─── Chip-based skill input ──────────────────────────────────────────────────

import React, { useState } from 'react';
import { X } from 'lucide-react';

/**
 * @param {string[]} value - array of skill strings
 * @param {function} onChange - called with new array
 * @param {string} placeholder
 * @param {string} id
 */
export default function SkillsInput({ value = [], onChange, placeholder = 'Type a skill and press Enter', id }) {
  const [input, setInput] = useState('');

  function addSkill(skill) {
    const trimmed = skill.trim();
    if (!trimmed) return;
    if (value.includes(trimmed)) return; // no duplicates
    onChange([...value, trimmed]);
    setInput('');
  }

  function removeSkill(skill) {
    onChange(value.filter((s) => s !== skill));
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addSkill(input);
    } else if (e.key === 'Backspace' && !input && value.length > 0) {
      removeSkill(value[value.length - 1]);
    }
  }

  return (
    <div
      className="flex flex-wrap gap-1.5 w-full min-h-[42px] rounded-lg border border-gray-300 px-3 py-2 focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-transparent"
      onClick={() => document.getElementById(id)?.focus()}
    >
      {value.map((skill) => (
        <span
          key={skill}
          className="inline-flex items-center gap-1 bg-blue-50 text-blue-700 text-xs font-medium px-2 py-1 rounded-md"
        >
          {skill}
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); removeSkill(skill); }}
            className="text-blue-500 hover:text-blue-700"
            aria-label={`Remove ${skill}`}
          >
            <X size={12} />
          </button>
        </span>
      ))}
      <input
        id={id}
        type="text"
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={handleKeyDown}
        onBlur={() => addSkill(input)}
        placeholder={value.length === 0 ? placeholder : ''}
        className="flex-1 min-w-[120px] text-sm text-gray-900 placeholder-gray-400 outline-none bg-transparent"
      />
    </div>
  );
}

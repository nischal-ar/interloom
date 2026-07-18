// src/components/ui/Badge.jsx
import React from 'react';
import { statusColor } from '../../utils/helpers';

/**
 * Generic colored pill badge.
 * @param {string} status - e.g. 'submitted', 'active', 'draft'
 * @param {string} className - extra classes
 */
export default function Badge({ status, children, className = '' }) {
  const colorClass = statusColor(status || children);
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${colorClass} ${className}`}
    >
      {children || status}
    </span>
  );
}

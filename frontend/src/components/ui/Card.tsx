// Responsabilidad: Contenedor Card reutilizable con borde suave y tema claro blanco+azul.

import React from "react";

interface CardProps {
  children: React.ReactNode;
  className?: string;
  title?: string;
  subtitle?: string;
  rightSlot?: React.ReactNode;
}

export function Card({
  children,
  className = "",
  title,
  subtitle,
  rightSlot,
}: CardProps) {
  return (
    <div
      className={`bg-white border border-slate-200 rounded-2xl p-6 shadow-sm ${className}`}
    >
      {(title || rightSlot) && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            {title && (
              <h3 className="text-md font-semibold text-slate-900">{title}</h3>
            )}
            {subtitle && (
              <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
            )}
          </div>
          {rightSlot}
        </div>
      )}
      {children}
    </div>
  );
}

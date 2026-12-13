import React from 'react';
import { SubjectId } from '../types';

interface PlanetIconProps {
  subjectId: SubjectId;
  size?: number;
  className?: string;
}

export const BrandLogoIcon: React.FC<{ size?: number }> = ({ size = 34 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 40 40"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <rect x="2" y="2" width="36" height="36" rx="11" fill="#1F2256" stroke="#4D52A8" strokeWidth="2" />
    <ellipse cx="20" cy="21" rx="14" ry="5.5" transform="rotate(-22 20 21)" stroke="#FACC15" strokeWidth="2.4" />
    <circle cx="20" cy="20" r="8.5" fill="#8B5CF6" stroke="#0F1028" strokeWidth="2" />
    <path
      d="M21.5 14L17 20.5H20.5L18.5 26L23.5 19.5H20L21.5 14Z"
      fill="#FACC15"
      stroke="#0F1028"
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
    <circle cx="31" cy="10" r="2" fill="#FACC15" />
    <circle cx="9.5" cy="29" r="1.5" fill="#67E8F9" />
  </svg>
);

export const PlanetIcon: React.FC<PlanetIconProps> = ({ subjectId, size = 44, className = '' }) => {
  switch (subjectId) {
    case 'maths':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="21" fill="#1B1D4A" stroke="#FACC15" strokeWidth="1.5" strokeOpacity="0.45" />
          <ellipse cx="24" cy="25" rx="17" ry="5.5" transform="rotate(-18 24 25)" stroke="#FDE047" strokeWidth="2.4" />
          <circle cx="24" cy="24" r="9.5" fill="#FACC15" stroke="#0B0C20" strokeWidth="2" />
          <path d="M20 22H28M24 18V26" stroke="#0B0C20" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="13" cy="14" r="1.6" fill="#FDE047" />
        </svg>
      );
    case 'francais':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="21" fill="#1B1D4A" stroke="#F472B6" strokeWidth="1.5" strokeOpacity="0.45" />
          <circle cx="24" cy="24" r="10.5" fill="#F472B6" stroke="#0B0C20" strokeWidth="2" />
          <path
            d="M17.5 21.5C17.5 20.5 18.4 19.8 19.5 19.8H23.2V28.2H19.5C18.4 28.2 17.5 27.6 17.5 26.8V21.5Z"
            fill="#FFF1F2"
            stroke="#0B0C20"
            strokeWidth="1.6"
          />
          <path
            d="M30.5 21.5C30.5 20.5 29.6 19.8 28.5 19.8H24.8V28.2H28.5C29.6 28.2 30.5 27.6 30.5 26.8V21.5Z"
            fill="#FFF1F2"
            stroke="#0B0C20"
            strokeWidth="1.6"
          />
          <circle cx="35" cy="14" r="2" fill="#F9A8D4" />
        </svg>
      );
    case 'histoire-geo':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="21" fill="#1B1D4A" stroke="#FBBF24" strokeWidth="1.5" strokeOpacity="0.45" />
          <circle cx="24" cy="24" r="11" fill="#312E81" stroke="#FBBF24" strokeWidth="2" />
          <path d="M16 21L24 16L32 21H16Z" fill="#FBBF24" stroke="#0B0C20" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M18.5 21V28.5M22 21V28.5M26 21V28.5M29.5 21V28.5" stroke="#FDE68A" strokeWidth="2" strokeLinecap="round" />
          <path d="M15 29.5H33" stroke="#FBBF24" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'svt':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="21" fill="#1B1D4A" stroke="#4ADE80" strokeWidth="1.5" strokeOpacity="0.45" />
          <ellipse cx="24" cy="24" rx="16" ry="7" transform="rotate(28 24 24)" stroke="#86EFAC" strokeWidth="1.8" strokeOpacity="0.65" />
          <path
            d="M31 15C22 15 16 21 16 29C24 29 31 24 31 15Z"
            fill="#4ADE80"
            stroke="#0B0C20"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M16 29C20 25 24 21 28 18" stroke="#0B0C20" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'anglais':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="21" fill="#1B1D4A" stroke="#22D3EE" strokeWidth="1.5" strokeOpacity="0.45" />
          <circle cx="24" cy="24" r="11" fill="#0E7490" stroke="#22D3EE" strokeWidth="2" />
          <rect x="15.5" y="18.5" width="17" height="11" rx="4" fill="#22D3EE" stroke="#0B0C20" strokeWidth="1.8" />
          <text
            x="24"
            y="26.5"
            textAnchor="middle"
            fill="#0B0C20"
            fontSize="8.5"
            fontWeight="800"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            EN
          </text>
        </svg>
      );
    case 'physique-chimie':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="21" fill="#1B1D4A" stroke="#60A5FA" strokeWidth="1.5" strokeOpacity="0.45" />
          <ellipse cx="24" cy="24" rx="14" ry="5.5" transform="rotate(35 24 24)" stroke="#60A5FA" strokeWidth="2" />
          <ellipse cx="24" cy="24" rx="14" ry="5.5" transform="rotate(-35 24 24)" stroke="#FACC15" strokeWidth="2" />
          <circle cx="24" cy="24" r="3.6" fill="#38BDF8" stroke="#0B0C20" strokeWidth="1.5" />
          <circle cx="34" cy="17" r="1.8" fill="#FACC15" />
        </svg>
      );
  }
};

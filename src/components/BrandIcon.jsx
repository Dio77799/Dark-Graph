import React from "react";
import brandMark from "../assets/brand-icon.svg";

/** Main Dark Graph brand mark, stored with the application's static assets. */
export default function BrandIcon({ size = 34 }) {
  return <img src={brandMark} width={size} height={size} alt="Dark Graph" draggable="false" />;
}

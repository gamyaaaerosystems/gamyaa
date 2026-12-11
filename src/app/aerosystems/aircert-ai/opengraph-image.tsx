import { OG_CONTENT_TYPE, OG_SIZE, renderOg } from "@/lib/og";

export const alt = "AirCert AI — Airworthiness Certification Engineering Copilot";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function Image() {
  return renderOg({
    eyebrow: "Gamyaa Aero Systems · AirCert AI™",
    title: "AirCert AI™",
    subtitle: "Airworthiness Certification Engineering Copilot. Planned product.",
    url: "gamyaa.in/aerosystems/aircert-ai",
  });
}

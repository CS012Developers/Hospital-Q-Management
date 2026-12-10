import Link from "next/link";
import type { Hospital } from "@/lib/types";
import { tField } from "@/lib/hospital-labels";

type HospitalCardProps = {
  hospital: Hospital;
  waitingCount: number;
  departmentLabel: string;
  waitingLabel: string;
  language: "en" | "kn";
};

export function HospitalCard({
  hospital,
  waitingCount,
  departmentLabel,
  waitingLabel,
  language,
}: HospitalCardProps) {
  return (
    <Link className="hospital-card" href={`/hospital/${hospital.id}`}>
      <span className="hospital-icon" aria-hidden="true">
        ✚
      </span>
      <div>
        <h2>{tField(hospital, "name", language)}</h2>
        <p>⌖ {tField(hospital, "area", language)}</p>
        <div className="hospital-card-meta">
          <span>
            {hospital.departments.length} {departmentLabel}
          </span>
          <span>
            {waitingCount} {waitingLabel}
          </span>
        </div>
      </div>
      <span className="hospital-arrow" aria-hidden="true">
        →
      </span>
    </Link>
  );
}

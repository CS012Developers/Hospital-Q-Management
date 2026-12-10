"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { HospitalCard } from "@/components/hospitals/HospitalCard";
import { HospitalSearch } from "@/components/hospitals/HospitalSearch";
import { TokenEmptyState } from "@/components/hospitals/TokenEmptyState";
import { Layout } from "@/components/Shell";
import { useQueue } from "@/components/QueueContext";
import { getDepartmentStats } from "@/lib/api";
import { estimateWait, formatTime, leaveAt, queueOrder } from "@/lib/eta";
import { departmentLabel, queueStatusLabel } from "@/lib/hospital-labels";
import type { Patient } from "@/lib/types";

const closedStatuses = ["Completed", "Missed", "Rescheduled"];

export default function Home() {
  const queue = useQueue();
  const [search, setSearch] = useState("");

  const filteredHospitals = useMemo(() => {
    const searchTerm = search.trim().toLowerCase();
    return queue.hospitals.filter((hospital) =>
      `${hospital.name} ${hospital.nameKn ?? ""} ${hospital.area} ${hospital.areaKn ?? ""}`.toLocaleLowerCase().includes(searchTerm),
    );
  }, [queue.hospitals, search]);

  const myPatients = queue.patients.filter(
    (patient) => patient.phone === queue.currentUser?.phone,
  );
  const activePatients = myPatients.filter(
    (patient) => !closedStatuses.includes(patient.status),
  );
  const pastPatients = myPatients
    .filter((patient) => closedStatuses.includes(patient.status))
    .sort((first, second) => second.arrival - first.arrival);

  function getPatientTiming(patient: Patient) {
    const hospital = queue.hospitals.find(
      (item) => item.id === patient.hospitalId,
    );
    const department = hospital?.departments.find(
      (item) => item.id === patient.departmentId,
    );

    if (!department) {
      return {
        ahead: 0,
        wait: patient.predictedWait,
        leave: "—",
        hospital,
        department,
        doctor: undefined,
      };
    }

    const departmentPatients = queue.patients.filter(
      (item) =>
        item.hospitalId === patient.hospitalId &&
        item.departmentId === patient.departmentId,
    );
    const openQueue = queueOrder(
      departmentPatients.filter((item) =>
        ["Booked", "Waiting", "Your turn soon"].includes(item.status),
      ),
      queue.priorityEnabled,
    );
    const ahead = Math.max(
      0,
      openQueue.findIndex((item) => item.id === patient.id),
    );
    const delay = Math.max(0, ...departmentPatients.map((item) => item.delay));
    const wait = estimateWait(ahead, department, delay);
    const leave = formatTime(
      leaveAt(new Date(Date.now() + wait * 60_000), patient.travel),
    );

    return {
      ahead,
      wait,
      leave,
      hospital,
      department,
      doctor: department.doctors.find(
        (doctor) => doctor.id === patient.doctorId,
      ),
    };
  }

  function handleSearchChange(value: string) {
    setSearch(value);
  }

  return (
    <Layout>
      <main className="hospital-home page-wrap">
        <section className="my-tokens-section" id="my-tokens">
          <div className="section-heading">
            <div>
              <span className="eyebrow">{queue.t("yourVisits")}</span>
              <h2>{queue.t("myTokens")}</h2>
            </div>
          </div>

          {activePatients.length > 0 ? (
            <div className="my-token-grid">
              {activePatients.map((patient) => {
                const timing = getPatientTiming(patient);
                const stats = getDepartmentStats(
                  queue.patients,
                  patient.departmentId,
                  patient.hospitalId,
                );

                return (
                  <article className="my-token-card card" key={patient.id}>
                    <div className="my-token-top">
                      <span>{timing.hospital?.name}</span>
                      <span className="status-pill">
                        {queueStatusLabel(
                          patient.status,
                          queue.language === "kn",
                        )}
                      </span>
                    </div>
                    <strong className="my-token-number">{patient.token}</strong>
                    <p>
                      {timing.department
                        ? departmentLabel(
                            timing.department.id,
                            queue.language === "kn",
                          )
                        : patient.departmentId}
                      {" · "}
                      {timing.doctor?.name ?? queue.t("doctorUnassigned")}
                    </p>
                    <div className="my-token-stats">
                      <span>
                        👥 {queue.t("aheadShort")} <b>{timing.ahead}</b>
                      </span>
                      <span>
                        ◷ {queue.t("waitShort")}{" "}
                        <b>
                          ~{timing.wait} {queue.t("minutes")}
                        </b>
                      </span>
                      <span>
                        ⌂ {queue.t("leaveHome")} <b>{timing.leave}</b>
                      </span>
                    </div>
                    <div className="live-department-mini">
                      <span>
                        {queue.t("nowServingShort")}{" "}
                        <b>{stats.now?.token ?? "—"}</b>
                      </span>
                      <span>
                        {stats.waiting} {queue.t("peopleWaitingShort")}
                      </span>
                    </div>
                    <div className="my-token-actions">
                      <Link
                        className="btn-outline"
                        href={`/hospital/${patient.hospitalId}/${patient.departmentId}`}
                      >
                        {queue.t("live")}
                      </Link>
                      <button
                        className="btn-primary"
                        onClick={() =>
                          document
                            .getElementById("voice-assistant-button")
                            ?.click()
                        }
                      >
                        {queue.t("voiceAssistant")}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <TokenEmptyState message={queue.t("noActiveToken")} />
          )}
        </section>

        {pastPatients.length > 0 && (
          <section className="history-section">
            <h2>{queue.t("bookingHistory")}</h2>
            {pastPatients.map((patient) => {
              const timing = getPatientTiming(patient);
              const statusLabel =
                patient.status === "Completed"
                  ? queue.t("completed")
                  : patient.status === "Missed"
                    ? queue.t("missed")
                    : queue.t("rescheduled");

              return (
                <div className="history-row" key={patient.id}>
                  <b>{patient.token}</b>
                  <span>
                    {timing.hospital?.name} ·{" "}
                    {timing.department
                      ? departmentLabel(
                          timing.department.id,
                          queue.language === "kn",
                        )
                      : patient.departmentId}
                  </span>
                  <span>
                    {new Date(`${patient.date}T00:00:00`).toLocaleDateString(
                      queue.language === "kn" ? "kn-IN" : "en-IN",
                    )}
                  </span>
                  <span className="tag neutral">{statusLabel}</span>
                </div>
              );
            })}
          </section>
        )}

        <header className="hospital-intro">
          <span className="eyebrow">{queue.t("hospitalDirectory")}</span>
          <h1>{queue.t("chooseHospital")}</h1>
          <p>{queue.t("hospitalDirectorySub")}</p>
        </header>

        <HospitalSearch
          label={queue.t("searchHospitals")}
          placeholder={queue.t("searchHospitalPlaceholder")}
          value={search}
          onChange={handleSearchChange}
        />

        <section className="hospital-list" aria-label={queue.t("hospitals")}>
          {filteredHospitals.map((hospital) => {
            const waitingCount = hospital.departments.reduce(
              (total, department) =>
                total +
                getDepartmentStats(queue.patients, department.id, hospital.id)
                  .waiting,
              0,
            );

            return (
              <HospitalCard
                key={hospital.id}
                hospital={hospital}
                language={queue.language}
                waitingCount={waitingCount}
                departmentLabel={queue.t("departmentsShort")}
                waitingLabel={queue.t("peopleWaitingShort")}
              />
            );
          })}
          {filteredHospitals.length === 0 && (
            <TokenEmptyState message={queue.t("noHospitalsFound")} />
          )}
        </section>
      </main>
    </Layout>
  );
}

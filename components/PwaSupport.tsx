"use client";

import { useEffect, useState } from "react";
import { useQueue } from "@/components/QueueContext";
import { useRef } from "react";

export function PwaSupport() {
  const { t, patients, currentUser } = useQueue();
  const [offline, setOffline] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">("default");
  const priorPatients = useRef(new Map<string, { status: string; delay: number; position: number }>());
  const priorStatuses = useRef(new Map<string, string>());
  const [statusToast, setStatusToast] = useState("");
  useEffect(() => {
    setOffline(!navigator.onLine);
    setPermission("Notification" in window ? Notification.permission : "unsupported");
    const update = () => setOffline(!navigator.onLine);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    if ("serviceWorker" in navigator) void navigator.serviceWorker.register("/sw.js");
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);
  useEffect(() => {
    const showError = () => {
      setStatusToast(t("queueWriteFailed"));
      window.setTimeout(() => setStatusToast(""), 4000);
    };
    window.addEventListener("carequeue-write-failed", showError);
    return () => window.removeEventListener("carequeue-write-failed", showError);
  }, [t]);
  useEffect(() => {
    if (!patients.length) return;
    const previous = priorStatuses.current;
    let changed = "";
    const next = new Map<string, string>();
    patients.forEach((patient) => {
      next.set(patient.id, patient.status);
      if (!changed && previous.has(patient.id) && previous.get(patient.id) !== patient.status) {
        changed = `${patient.token} · ${patient.status}`;
      }
    });
    priorStatuses.current = next;
    if (changed) {
      setStatusToast(`${t("queueUpdateToast")}: ${changed}`);
      const timeout = window.setTimeout(() => setStatusToast(""), 4000);
      return () => window.clearTimeout(timeout);
    }
  }, [patients, t]);
  useEffect(() => {
    if (currentUser?.role !== "patient" || !("Notification" in window) || Notification.permission !== "granted") return;
    const active = patients.filter((patient) => patient.phone === currentUser.phone && !["Completed", "Missed", "Rescheduled"].includes(patient.status));
    const current = new Map<string, { status: string; delay: number; position: number }>();
    active.forEach((appointment) => {
      const sameQueue = patients.filter((patient) => patient.hospitalId === appointment.hospitalId && patient.departmentId === appointment.departmentId && patient.date === appointment.date);
      const queue = sameQueue.filter((patient) => ["Booked", "Waiting", "Your turn soon"].includes(patient.status)).sort((left, right) => left.time.localeCompare(right.time) || left.arrival - right.arrival);
      const index = queue.findIndex((patient) => patient.id === appointment.id);
      const value = { status: appointment.status, delay: appointment.delay, position: index < 0 ? 0 : index + 1 };
      const prior = priorPatients.current.get(appointment.id);
      current.set(appointment.id, value);
      if (!prior) return;
      if (prior.status !== "Now serving" && value.status === "Now serving") new Notification("CareQueue", { body: t("notificationCalled"), icon: "/icons/carequeue.svg" });
      else if (prior.position > 3 && value.position > 0 && value.position <= 3) new Notification("CareQueue", { body: t("notificationNear"), icon: "/icons/carequeue.svg" });
      if (value.delay > prior.delay) new Notification("CareQueue", { body: t("notificationDelay"), icon: "/icons/carequeue.svg" });
    });
    priorPatients.current = current;
  }, [currentUser, patients, t]);
  const enableNotifications = async () => {
    if (!("Notification" in window)) return setPermission("unsupported");
    setPermission(await Notification.requestPermission());
  };
  return <>
    {offline && <div className="offline-banner" role="status">{t("offlineBanner")}</div>}
    {statusToast && <div className="toast" role="status">{statusToast}</div>}
    {currentUser?.role === "patient" && permission !== "granted" && permission !== "unsupported" && (
      <button className="notification-opt-in" onClick={enableNotifications}>{t("enableNotifications")}</button>
    )}
  </>;
}

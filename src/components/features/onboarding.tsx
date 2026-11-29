"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  defaultProfile,
  profileKey,
  profileSchema,
  readProfile,
  type Profile,
} from "../../services/profile";

export function Onboarding() {
  const [profile, setProfile] = useState<Profile>(defaultProfile);
  const [step, setStep] = useState(0);
  const [message, setMessage] = useState("");
  useEffect(() => {
    const load = () => setProfile(readProfile() ?? defaultProfile);
    load();
    const listener = (event: StorageEvent) => {
      if (event.key === profileKey) load();
    };
    window.addEventListener("storage", listener);
    return () => window.removeEventListener("storage", listener);
  }, []);
  function update(key: keyof Profile, value: string | boolean) {
    const result = profileSchema.safeParse({ ...profile, [key]: value });
    if (result.success) setProfile(result.data);
  }
  function save() {
    try {
      localStorage.setItem(profileKey, JSON.stringify(profile));
      setMessage("Profile saved on this device.");
    } catch {
      setMessage("This device could not save the profile.");
    }
  }
  function remove() {
    try {
      for (const key of ["saans:profile:v1", "saans:ledger:v1", "saans:ask:v1"])
        localStorage.removeItem(key);
      setProfile(defaultProfile);
      setStep(0);
      setMessage("Saans data cleared from this device.");
    } catch {
      setMessage("This device could not clear the data.");
    }
  }
  function download() {
    try {
      const data = Object.fromEntries(
        ["saans:profile:v1", "saans:ledger:v1", "saans:ask:v1"].map((key) => [
          key,
          JSON.parse(localStorage.getItem(key) ?? "null"),
        ]),
      );
      const href = URL.createObjectURL(
        new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
      );
      const link = document.createElement("a");
      link.href = href;
      link.download = "saans-data.json";
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(href), 1000);
    } catch {
      setMessage("This device could not export the data.");
    }
  }
  return (
    <>
      <h1>Household setup</h1>
      <p>Choose who the plan is for. Saved settings stay in this browser.</p>
      <section className="conditions" aria-labelledby="profile-step">
        <h2 id="profile-step">
          {["Household member", "Home", "Routine"][step]} · {step + 1} of 3
        </h2>
        <div className="sim-controls">
          {step === 0 && (
            <>
              <label>
                Age group
                <select value={profile.age} onChange={(e) => update("age", e.target.value)}>
                  <option value="child">Child</option>
                  <option value="adult">Adult</option>
                  <option value="senior">Older adult</option>
                </select>
              </label>
              <label className="demo-toggle">
                <input
                  type="checkbox"
                  checked={profile.sensitive}
                  onChange={(e) => update("sensitive", e.target.checked)}
                />
                Sensitive to poor air
              </label>
            </>
          )}
          {step === 1 && (
            <>
              <label>
                Windows
                <select value={profile.home} onChange={(e) => update("home", e.target.value)}>
                  <option value="leaky">Drafty</option>
                  <option value="sealed">Well sealed</option>
                </select>
              </label>
              <label>
                Purifier
                <select
                  value={profile.purifier}
                  onChange={(e) => update("purifier", e.target.value)}
                >
                  <option value="none">None</option>
                  <option value="basic">Basic</option>
                  <option value="hepa">HEPA</option>
                </select>
              </label>
            </>
          )}
          {step === 2 && (
            <>
              <label>
                Typical commute
                <select value={profile.travel} onChange={(e) => update("travel", e.target.value)}>
                  {Object.entries({
                    walk: "Walk",
                    cycle: "Cycle",
                    metro: "Metro",
                    bus: "Bus",
                    two_wheeler: "Two-wheeler",
                    car: "Car",
                  }).map(([id, label]) => (
                    <option key={id} value={id}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="demo-toggle">
                <input
                  type="checkbox"
                  checked={profile.zeroBudget}
                  onChange={(e) => update("zeroBudget", e.target.checked)}
                />
                No extra spending
              </label>
            </>
          )}
        </div>
        <div className="plan-options">
          {step > 0 && (
            <button className="outline" onClick={() => setStep(step - 1)}>
              Back
            </button>
          )}
          {step < 2 ? (
            <button className="primary" onClick={() => setStep(step + 1)}>
              Next
            </button>
          ) : (
            <button className="primary" onClick={save}>
              Save profile
            </button>
          )}
          {step === 2 && (
            <Link className="text-button" href="/plan">
              Open plan
            </Link>
          )}
        </div>
      </section>
      <section className="conditions">
        <h2>Data on this device</h2>
        <div className="plan-options">
          <button className="outline" onClick={download}>
            Export data
          </button>
          <button className="outline" onClick={remove}>
            Clear Saans data
          </button>
        </div>
        <p role="status">{message}</p>
      </section>
    </>
  );
}

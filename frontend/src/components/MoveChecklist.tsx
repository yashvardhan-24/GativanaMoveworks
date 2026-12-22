"use client";

import { useEffect, useState } from "react";
import { CHECKLIST_ITEMS } from "@/lib/data";
import { loadChecklist, saveChecklist } from "@/lib/drafts";

export function MoveChecklist() {
  const [checked, setChecked] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setChecked(loadChecklist());
  }, []);

  function toggle(id: string) {
    setChecked((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      saveChecklist(next);
      return next;
    });
  }

  const doneCount = CHECKLIST_ITEMS.filter((item) => checked[item.id]).length;

  return (
    <div className="card">
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 14,
          paddingBottom: 12,
          borderBottom: "1px solid var(--line)",
        }}
      >
        <h3 style={{ fontSize: 18 }}>Move-day checklist</h3>
        <span className="badge badge-reviewing">
          {doneCount} / {CHECKLIST_ITEMS.length}
        </span>
      </div>
      <div style={{ display: "grid", gap: 12 }}>
        {CHECKLIST_ITEMS.map((item) => (
          <label
            key={item.id}
            style={{
              display: "flex",
              gap: 12,
              alignItems: "flex-start",
              cursor: "pointer",
            }}
          >
            <input
              type="checkbox"
              checked={Boolean(checked[item.id])}
              onChange={() => toggle(item.id)}
              style={{ marginTop: 3 }}
            />
            <span>
              <strong
                style={{
                  display: "block",
                  fontSize: 14,
                  textDecoration: checked[item.id] ? "line-through" : "none",
                  color: checked[item.id] ? "var(--muted)" : "var(--navy)",
                }}
              >
                {item.title}
              </strong>
              <small style={{ color: "var(--muted)", fontSize: 12 }}>{item.detail}</small>
            </span>
          </label>
        ))}
      </div>
      <p style={{ fontSize: 11, color: "var(--muted)", marginTop: 12 }}>
        Saved locally in this browser on your device.
      </p>
    </div>
  );
}

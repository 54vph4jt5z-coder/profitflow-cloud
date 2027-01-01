import React, { useState, useEffect } from "react";
import { ShieldCheck, RefreshCcw, Download } from "lucide-react";
import { supabase } from "./supabaseClient";
import "./owner.css";

const date = (t) =>
  t
    ? new Date(t).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "Europe/London",
      })
    : "Never";
const tabs = {
  overview: "Overview",
  accounts: "Registered accounts",
  payments: "Payments",
};
function Trend({ daily }) {
  const [key, set] = useState("accounts");
  const max = Math.max(1, ...daily.map((d) => d[key]));
  function download() {
    const url = URL.createObjectURL(
      new Blob(
        [
          [
            "Date,Registrations,Logged actions",
            ...daily.map((d) => [d.date, d.accounts, d.activity].join(",")),
          ].join("\r\n"),
        ],
        { type: "text/csv" },
      ),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "profitspilot-daily-" + daily.at(-1).date + ".csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }
  return (
    <section className="card">
      <div className="row">
        <h2>
          {key === "accounts" ? "New registrations" : "Logged actions"} by day
        </h2>
        <button className="plain" onClick={download}>
          <Download size={16} />
          Daily CSV
        </button>
      </div>
      <div className="sub">
        {["accounts", "activity"].map((k) => (
          <button
            key={k}
            aria-pressed={k === key}
            className={k === key ? "current" : ""}
            onClick={() => set(k)}
          >
            {k === "accounts" ? "Registrations" : "Activity"}
          </button>
        ))}
      </div>
      <p>
        {key === "accounts"
          ? "Accounts created in this period."
          : "Recorded workspace actions. One person can perform multiple actions."}
      </p>
      <div className="ownerBars" aria-hidden="true">
        {daily.map((d) => (
          <div key={d.date} title={date(d.date) + " · " + d[key]}>
            <i style={{ height: (d[key] / max) * 100 + "%" }} />
          </div>
        ))}
      </div>
      <div className="row">
        <small>{date(daily[0].date)}</small>
        <small>{date(daily.at(-1).date)}</small>
      </div>
      <details>
        <summary>Daily figures</summary>
        {daily
          .slice()
          .reverse()
          .map((d) => (
            <div className="row line" key={d.date}>
              {date(d.date)}
              <b>{d[key]}</b>
            </div>
          ))}
      </details>
    </section>
  );
}
function Accounts({ rows }) {
  const [q, search] = useState(""),
    [page, move] = useState(0);
  const list = rows.filter((r) =>
    [r.email, r.shops].join(" ").toLowerCase().includes(q.trim().toLowerCase()),
  );
  return (
    <section className="card">
      <div className="row">
        <h2>Registered accounts · {list.length}</h2>
        <input
          type="search"
          aria-label="Search accounts"
          placeholder="Email or workspace"
          value={q}
          onChange={(e) => {
            move(0);
            search(e.target.value);
          }}
        />
      </div>
      <p>All dates · newest first</p>
      {list.slice(page * 12, page * 12 + 12).map((r, i) => (
        <div key={i} className="line row">
          <div>
            <b>{r.email || "No email"}</b>
            <p>{r.shops || "No workspace"}</p>
          </div>
          <div>
            <span>
              {r.verified ? "Verified" : "Unconfirmed"} · Joined{" "}
              {date(r.joined)}
            </span>
            <p>Last sign-in · {date(r.last_login)}</p>
          </div>
        </div>
      ))}
      {!list.length && <p>No matching accounts.</p>}
      {list.length > 12 && (
        <div className="row">
          <button disabled={!page} onClick={() => move(page - 1)}>
            Previous
          </button>
          {page + 1} / {Math.ceil(list.length / 12)}
          <button
            disabled={(page + 1) * 12 >= list.length}
            onClick={() => move(page + 1)}
          >
            Next
          </button>
        </div>
      )}
    </section>
  );
}
export default function Owner({ initial, renderPayments }) {
  const [section, set] = useState(initial),
    [days, period] = useState(30),
    [stamp, refresh] = useState(0),
    [state, update] = useState({}),
    [pending, only] = useState(false);
  const token = [section, days, stamp].join("/");
  useEffect(() => {
    let live = true;
    update({});
    supabase.rpc("pp_site_overview", { days, section }).then(
      ({ data, error }) => {
        if (live) update({ token, data, error });
      },
      () => {
        if (live) update({ token, error: true });
      },
    );
    return () => {
      live = false;
    };
  }, [token, days, section]);
  const d = state.token === token ? state.data : null;
  return (
    <div className="ownerView">
      <div className="row">
        <div>
          <small>
            <ShieldCheck size={16} /> Private · ProfitsPilot
          </small>
          <h1>Owner dashboard</h1>
        </div>
        <div className="tools">
          {section !== "accounts" && (
            <select
              aria-label="Reporting period"
              value={days}
              onChange={(e) => period(+e.target.value)}
            >
              {[7, 30, 90].map((n) => (
                <option value={n} key={n}>
                  Last {n} days
                </option>
              ))}
            </select>
          )}
          <button className="secondary" onClick={() => refresh(stamp + 1)}>
            <RefreshCcw size={16} />
            Refresh
          </button>
        </div>
      </div>
      <div className="sub">
        {Object.entries(tabs).map(([k, label]) => (
          <button
            key={k}
            className={section === k ? "current" : ""}
            aria-pressed={section === k}
            onClick={() => {
              set(k);
              only(false);
            }}
          >
            {label}
          </button>
        ))}
      </div>
      {state.token === token && state.error ? (
        <p role="alert">
          Private dashboard unavailable. Refresh to check access again.
        </p>
      ) : !d ? (
        <p role="status">Checking access…</p>
      ) : section === "accounts" ? (
        <Accounts rows={d.accounts} />
      ) : section === "payments" ? (
        <>
          <label>
            <input
              type="checkbox"
              checked={pending}
              onChange={(e) => only(e.target.checked)}
            />{" "}
            Pending only
          </label>
          {renderPayments(
            d.requests.filter((r) => !pending || r.status === "pending"),
          )}
        </>
      ) : (
        <>
          <div className="grid">
            {[
              ["Registered accounts", d.users, "All time"],
              [
                "New accounts",
                d.daily.reduce((n, r) => n + r.accounts, 0),
                "Last " + days + " days",
              ],
              ["Workspaces", d.shops, "All plans"],
              ["Pending payments", d.pending, "Awaiting review"],
            ].map(([t, n, note]) => (
              <section className="stat" key={t}>
                <span>{t}</span>
                <strong>{n}</strong>
                <small>{note}</small>
              </section>
            ))}
          </div>
          <div className="dashboard-split">
            <Trend daily={d.daily} />
            <section className="card">
              <h2>Workspaces by plan</h2>
              {["free", "pro", "business"].map((k) => (
                <div className="planBar" key={k}>
                  <div className="row">
                    {k}
                    <b>{d.plans?.[k] || 0}</b>
                  </div>
                  <progress value={d.plans?.[k] || 0} max={d.shops || 1} />
                </div>
              ))}
              <button
                onClick={() => {
                  only(true);
                  set("payments");
                }}
              >
                Review pending payments ({d.pending})
              </button>
            </section>
          </div>
          <small>
            Updated{" "}
            {new Date(d.asof).toLocaleString("en-GB", {
              timeZone: "Europe/London",
            })}{" "}
            · London time
          </small>
        </>
      )}
    </div>
  );
}

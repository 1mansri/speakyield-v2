"use client";

/** A staff page could not load (the database or the sign-in service did not answer). */
export default function StaffError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="sp">
      <main className="sp-main">
        <h1>पन्ना नहीं खुल सका</h1>
        <p className="lead">थोड़ी देर में फिर कोशिश कीजिए.</p>
        <p className="lead">
          <button className="btn" type="button" onClick={reset}>
            फिर से खोलें
          </button>
        </p>
      </main>
    </div>
  );
}

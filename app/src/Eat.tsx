import { type FormEvent, useState } from "react";
import type { Body } from "./backend";
import { LineChart } from "./LineChart";
import { useScreen } from "./useScreen";

// Typical amounts for home portions. Close enough to steer by.
const foods: [string, number][] = [
  ["Dal, 1 bowl", 7],
  ["Rajma or chana, 1 bowl", 10],
  ["Paneer, 100 g", 18],
  ["Soya chunks, 50 g dry", 26],
  ["Milk, 1 glass", 8],
  ["Curd, 1 bowl", 7],
  ["Peanuts, 1 handful", 7],
  ["Roti, 1", 3],
  ["Rice, 1 bowl", 4],
  ["Tofu, 100 g", 12],
];

const advice: Record<Body["status"], string> = {
  NeedMoreData: "Weigh yourself a few mornings a week. After two weeks you will see which way it goes.",
  Steady: "Steady. Keep eating like this.",
  Dropping: "You are losing weight. Eat more today: an extra glass of milk, a handful of peanuts and one more roti at each meal.",
};

export function Eat() {
  const { data, error, busy, run } = useScreen("body");
  const [kg, setKg] = useState("");
  const [grams, setGrams] = useState("");
  const [hint, setHint] = useState("");
  /** Problems show next to the field they are about. */
  const [used, setUsed] = useState<"weight" | "food">("food");
  if (!data) return error ? <p role="alert">{error}</p> : null;

  const eaten = data.eaten.reduce((sum, f) => sum + f.grams, 0);
  const wrong = (hint || error) && <p role="alert">{hint || error}</p>;
  const saveWeight = async (e: FormEvent) => {
    e.preventDefault();
    setUsed("weight");
    const value = parseFloat(kg.replace(",", "."));
    if (!Number.isFinite(value)) return setHint("Enter your weight as a number, like 60.5.");
    setHint("");
    if (await run("log_weight", { kg: value })) setKg("");
  };
  const eat = (name: string, amount: number) => {
    setUsed("food");
    setHint("");
    return run("log_food", { name, grams: amount });
  };
  const saveOther = async (e: FormEvent) => {
    e.preventDefault();
    setUsed("food");
    const value = Math.round(parseFloat(grams));
    if (!(value >= 1 && value <= 200)) return setHint("Enter 1 to 200 grams of protein.");
    if (await eat("Something else", value)) setGrams("");
  };

  const weight = (
    <>
      <form className="entry" onSubmit={saveWeight}>
        <label htmlFor="kg">Weight today, in kg</label>
        <input id="kg" inputMode="decimal" value={kg} onChange={(e) => setKg(e.target.value)} placeholder={String(data.weights.at(-1)?.kg ?? "60.5")} />
        {kg.trim() && (
          <button type="submit" className="main" disabled={busy}>
            Save
          </button>
        )}
      </form>
      {used === "weight" && wrong}
    </>
  );

  return (
    <>
      <h1>Food and weight</h1>

      <section className="current" aria-label="Protein">
        {data.target === null ? (
          <>
            <h2>Start with your weight</h2>
            <p>Then you will see how much protein you need each day.</p>
            {weight}
          </>
        ) : (
          <>
            <p className="huge">{data.left}</p>
            <p>{data.left === 0 ? "Protein goal reached. Well done." : `grams of protein to go. You have had ${eaten} of ${data.target}.`}</p>
          </>
        )}
      </section>
      {data.status === "Dropping" && <p role="alert">{advice.Dropping}</p>}

      <section className="block" aria-labelledby="foods">
        <h2 id="foods">What did you eat?</h2>
        {data.eaten.length > 0 && (
          <ul className="rows" aria-label="Eaten today">
            {data.eaten.map((f) => (
              <li key={f.id}>
                <span>{f.name}</span>
                <b>{f.grams} g</b>
                <button type="button" className="link" disabled={busy} aria-label={`Remove ${f.name}`} onClick={() => run("delete_food", { id: f.id })}>
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="foods">
          {foods.map(([name, amount]) => (
            <button key={name} type="button" disabled={busy} onClick={() => eat(name, amount)}>
              {name} <b>{amount} g</b>
            </button>
          ))}
        </div>
        <form className="entry" onSubmit={saveOther}>
          <label htmlFor="grams">Something else, grams of protein</label>
          <input id="grams" inputMode="numeric" value={grams} onChange={(e) => setGrams(e.target.value)} placeholder="The packet shows it" />
          {grams.trim() && (
            <button type="submit" className="main" disabled={busy}>
              Add
            </button>
          )}
        </form>
        {used === "food" && wrong}
      </section>

      {data.target !== null && (
        <section className="block" aria-labelledby="weight">
          <h2 id="weight">Your weight</h2>
          {data.status !== "Dropping" && <p>{advice[data.status]}</p>}
          {weight}
          <LineChart title="Weight" unit="kg" points={data.weights.map((w) => ({ day: w.day, value: Math.round(w.kg * 10) / 10 }))} />
        </section>
      )}
    </>
  );
}

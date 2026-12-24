// Access to claude.ai artifact capabilities. Each one resolves to null when the page
// runs outside claude.ai (e.g. `npm run dev`), and the app degrades gracefully.

/* eslint-disable @typescript-eslint/no-explicit-any */
type Any = any;

type Input = string | { role: "user" | "assistant"; content: string }[];

export interface SampleOpts {
  signal?: AbortSignal;
  modelTier?: "quick" | "default" | "complex";
  cache?: boolean;
  onText?: (e: { text: string; delta: string }) => void;
}

export interface Sample {
  (input: Input, opts?: SampleOpts): Promise<{ text: string }>;
  json<T>(input: Input, opts?: SampleOpts): Promise<T>;
}

export interface Platform {
  sample: Sample | null;
  db: Any | null;
  user: Any | null;
}

const use = (name: string): Promise<Any | null> => {
  const claude = (window as Any).claude;
  return claude?.use ? claude.use(name).catch(() => null) : Promise.resolve(null);
};

export async function loadPlatform(): Promise<Platform> {
  const [sample, db, user] = await Promise.all(["sample", "db", "user"].map(use));
  return { sample, db, user };
}

export function errorText(e: unknown): string {
  switch ((e as Any)?.code as string | undefined) {
    case "not_granted":
      return "Claude ist für diese Seite nicht freigegeben. Du kannst es im Menü der Seite unter Berechtigungen erlauben.";
    case "rate_limited":
      return "Dein Claude-Limit ist gerade erreicht. Versuch es später noch einmal.";
    case "prompt_too_large":
      return "Das war zu viel Text auf einmal.";
    case "invalid_json":
    case "empty_completion":
      return "Die Antwort kam unlesbar an. Bitte noch einmal versuchen.";
    case "cancelled":
      return "Angehalten.";
    default:
      return "Claude ist gerade nicht erreichbar. Bitte noch einmal versuchen.";
  }
}

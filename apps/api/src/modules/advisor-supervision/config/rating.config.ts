export interface WeeklyRatingOption {
  readonly value: number;
  readonly label: string;
}

export interface WeeklyRatingScale {
  readonly enabled: boolean;
  readonly min: number | null;
  readonly max: number | null;
  readonly label: string;
  readonly options: readonly WeeklyRatingOption[];
}

function parseInteger(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isInteger(parsed) ? parsed : fallback;
}

function buildScale(): WeeklyRatingScale {
  const enabled = process.env["WEEKLY_RATING_ENABLED"] === "true";
  const min = parseInteger(process.env["WEEKLY_RATING_MIN"], 1);
  const max = parseInteger(process.env["WEEKLY_RATING_MAX"], 5);

  if (!enabled) {
    return {
      enabled: false,
      min: null,
      max: null,
      label: "Weekly rating scale is not configured",
      options: [],
    };
  }

  const configuredLabels = process.env["WEEKLY_RATING_LABELS"]
    ?.split(",")
    .map((label) => label.trim())
    .filter(Boolean);

  const options: WeeklyRatingOption[] = [];
  for (let value = min; value <= max; value += 1) {
    const label = configuredLabels?.[value - min];
    options.push({ value, label: label ?? `Rating ${value}` });
  }

  return {
    enabled: true,
    min,
    max,
    label:
      process.env["WEEKLY_RATING_LABEL"] ??
      "Weekly supervision rating (not used for final grading)",
    options,
  };
}

export const weeklyRatingScale = buildScale();

export function isRatingValid(rating: number | null | undefined): boolean {
  if (!weeklyRatingScale.enabled) {
    return rating === null || rating === undefined;
  }
  if (rating === null || rating === undefined) {
    return false;
  }
  return (
    Number.isInteger(rating) &&
    weeklyRatingScale.min !== null &&
    weeklyRatingScale.max !== null &&
    rating >= weeklyRatingScale.min &&
    rating <= weeklyRatingScale.max
  );
}

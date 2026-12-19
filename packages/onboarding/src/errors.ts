/** Base class for every error this package throws. */
export class OnboardingError extends Error {
  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

/** A TrackProvider returned malformed units (bad number, duplicate, wrong track, unknown level). */
export class InvalidUnitError extends OnboardingError {}

/** A unit reference could not be parsed or does not exist in the journey. */
export class UnknownUnitError extends OnboardingError {}

/** A UnitResult is inconsistent (correct > total, negative, non-integer). */
export class InvalidResultError extends OnboardingError {}

/** Engine dependencies or policy are invalid (duplicate provider ids, accuracy out of range, ...). */
export class InvalidConfigError extends OnboardingError {}

import "server-only";
import { getLithologyProfile } from "./lithology-profile";

// SONDI_SHARED_LITHOLOGY_PROFILE_V1
// Share concurrent calculations for identical coordinates.
// Cache successful results briefly within this server process only.
type SharedLithologyResult = Awaited<ReturnType<typeof getLithologyProfile>>;
type SharedLithologyEntry = {
  promise: Promise<SharedLithologyResult>;
  finishedAt: number | null;
};

const sharedLithologyProfiles = new Map<string, SharedLithologyEntry>();

export function getSharedLithologyProfile(
  latitude: number,
  longitude: number
): Promise<SharedLithologyResult> {
  const key = `${latitude.toFixed(6)},${longitude.toFixed(6)}`;
  const now = Date.now();
  const previous = sharedLithologyProfiles.get(key);

  if (
    previous &&
    (previous.finishedAt === null || now - previous.finishedAt < 30000)
  ) {
    if (process.env.NODE_ENV !== "production") {
      console.info("[SONDI_PROFILE] SHARED_HIT", key);
    }
    return previous.promise;
  }

  sharedLithologyProfiles.delete(key);

  if (process.env.NODE_ENV !== "production") {
    console.info("[SONDI_PROFILE] COMPUTE", key);
  }

  const promise = Promise.resolve().then(
    () => getLithologyProfile(latitude, longitude)
  );

  const entry: SharedLithologyEntry = {
    promise,
    finishedAt: null
  };

  sharedLithologyProfiles.set(key, entry);

  void promise.then(
    () => {
      entry.finishedAt = Date.now();
    },
    () => {
      if (sharedLithologyProfiles.get(key) === entry) {
        sharedLithologyProfiles.delete(key);
      }
    }
  );

  if (sharedLithologyProfiles.size > 24) {
    for (const [oldKey, oldEntry] of sharedLithologyProfiles) {
      if (sharedLithologyProfiles.size <= 24) break;
      if (oldEntry.finishedAt !== null && oldKey !== key) {
        sharedLithologyProfiles.delete(oldKey);
      }
    }
  }

  return promise;
}

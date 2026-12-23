// City jobs and Dead Streets once shared one name in the storage of the
// browser and overwrote each other. Jobs moved out. Both sides call this before
// they read, so that a surviving job account is not lost.
export const jobsKey = "wb-jobs",
  careerKey = "wb-career";
export function separate(
  store: Pick<Storage, "getItem" | "setItem"> = localStorage,
) {
  try {
    if (store.getItem(jobsKey)) return;
    const raw = store.getItem(careerKey);
    if (raw && "cash" in JSON.parse(raw)) store.setItem(jobsKey, raw);
  } catch {}
}

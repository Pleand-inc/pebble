const key = "pebble is on";

function storageOfTheTab() {
  try {
    return sessionStorage;
  } catch {
    return undefined;
  }
}

export function isMarked() {
  return storageOfTheTab()?.getItem(key) != null;
}

export function markTheTab() {
  storageOfTheTab()?.setItem(key, "");
}

export function takeTheMarkOff() {
  storageOfTheTab()?.removeItem(key);
}

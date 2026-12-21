import { EDITOR_TYPE, VERSION } from "./const";

let loading: Promise<unknown> | undefined;

/**
 * The card editor lives in its own file next to the card (refract-card-editor.js) and is only
 * fetched when someone edits a card: everyone else, on every dashboard, never downloads it.
 * The version in the address makes browsers fetch the new file after an update.
 */
export function loadEditor(): Promise<unknown> {
  if (customElements.get(EDITOR_TYPE)) return Promise.resolve();
  return (loading ??= import(new URL(`./refract-card-editor.js?v=${VERSION}`, import.meta.url).href).catch((err) => {
    loading = undefined; // a failed download is tried again the next time the editor opens
    throw err;
  }));
}

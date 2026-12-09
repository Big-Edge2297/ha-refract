/**
 * Class decorator that registers a custom element once.
 *
 * Someone may already have the card from the standalone HACS plugin. A plain
 * `customElements.define` would throw for the second copy, so the first copy
 * wins and the second one explains why it stepped aside.
 */
export const defineOnce =
  (name: string) =>
  (cls: CustomElementConstructor): void => {
    if (customElements.get(name)) {
      console.warn(
        `[refract-stats-card] <${name}> is already registered, probably by the standalone HACS card. ` +
          "Remove that copy to use the card that ships with the Refract integration.",
      );
      return;
    }
    try {
      customElements.define(name, cls);
    } catch (err) {
      // Home Assistant's frontend wraps the registry (scoped custom element registries); there `get`
      // can miss a name another copy already took, and `define` then throws. Same outcome: the
      // other copy stays, this one steps aside quietly instead of an uncaught error in the logs.
      const e = err as Error | undefined;
      console.warn(
        `[refract-stats-card] <${name}> could not be registered (${e?.name ?? "error"}: ${e?.message ?? err}); ` +
          "another copy of the card is probably loaded.",
      );
    }
  };

// Entry point Home Assistant loads (/local/ha-screens/ha-screens.js).
// It never changes; it loads the real bundle with a fresh query string so a
// deploy shows up on the next page load without changing configuration.yaml.
import(new URL(`./ha-screens-app.js?v=${Date.now()}`, import.meta.url).href);

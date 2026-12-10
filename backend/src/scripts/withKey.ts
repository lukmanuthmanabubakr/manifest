// Adds the X-API-Key header to every request the scripts send to our own API.
const base = process.env.API_URL ?? "http://localhost:5902";
const key = process.env.API_KEY;
const realFetch = globalThis.fetch;

globalThis.fetch = (input, init) => {
  const url =
    typeof input === "string"
      ? input
      : input instanceof URL
        ? input.href
        : input.url;

  if (!key || !url.startsWith(base)) return realFetch(input, init);

  const headers = new Headers(init?.headers);
  headers.set("x-api-key", key);
  return realFetch(input, { ...init, headers });
};
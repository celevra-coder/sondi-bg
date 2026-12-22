(function () {
  "use strict";

  const countries = Object.freeze({
    BG: Object.freeze({
      country: "BG",
      locale: "bg",
      center: Object.freeze([42.72, 25.35]),
      zoom: 7,
      searchCountry: "bg",
      searchLanguage: "bg",
      routePrefix: "",
      dataNamespace: "BG",
      scientificContextEndpoint: null,
      legacyBulgarianLayers: true,
      legacyBulgarianAnalysis: true
    }),

    GR: Object.freeze({
      country: "GR",
      locale: "el",
      center: Object.freeze([38.5, 23.7]),
      zoom: 6,
      searchCountry: "gr",
      searchLanguage: "el",
      routePrefix: "/gr",
      dataNamespace: "GR",
      scientificContextEndpoint: "/api/gr/context",
      legacyBulgarianLayers: false,
      legacyBulgarianAnalysis: false
    })
  });

  function resolve(value) {
    if (value === null || value === undefined) {
      return countries.BG;
    }

    if (value === "BG" || value === "GR") {
      return countries[value];
    }

    throw new Error("UNSUPPORTED_MAP_COUNTRY");
  }

  function storageKey(country, key) {
    const config = resolve(country);

    if (typeof key !== "string" || !key.trim()) {
      throw new Error("INVALID_MAP_STORAGE_KEY");
    }

    return config.country === "BG"
      ? key
      : "sondi:GR:v1:" + key;
  }

  function searchParameters(country, query) {
    const config = resolve(country);

    return new URLSearchParams({
      format: "jsonv2",
      countrycodes: config.searchCountry,
      limit: "6",
      addressdetails: "1",
      namedetails: "1",
      dedupe: "1",
      q: String(query).trim()
    });
  }

  window.SondiMapCountry = Object.freeze({
    resolve,
    storageKey,
    searchParameters
  });
})();

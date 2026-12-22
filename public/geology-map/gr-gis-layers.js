
(function () {
  "use strict";

  window.SondiGreekGIS = {
    attach(map) {
      const definitions = [
        ["geology", "Γεωλογία", "#ad7945", 7],
        ["lithology", "Λιθολογία", "#9575cd", 7],
        ["waterbody", "Υπόγεια υδατικά συστήματα", "#1689ce", 7],
        ["districts", "Υδατικά διαμερίσματα", "#174b91", 6],
        ["faults", "Γεωλογικά ρήγματα", "#a52a2a", 7],
        ["active_faults", "Ενεργά ρήγματα", "#d71920", 8],
        ["thermal_fields", "Γεωθερμικά πεδία", "#f97316", 7],
        ["thermal_points", "Γεωθερμικά σημεία", "#e64a19", 7],
        ["mineral_springs", "Μεταλλικές πηγές", "#c026d3", 7],
        ["rivers", "Υδρογραφικό δίκτυο", "#278bd2", 10],
        ["natural_lakes", "Φυσικές λίμνες", "#38bdf8", 8],
        ["technical_lakes", "Τεχνητές λίμνες", "#0369a1", 8],
        ["coastline", "Ακτογραμμή", "#64748b", 8],
        ["boreholes", "Μητρώο γεωτρήσεων και πηγαδιών", "#2563eb", 11],
        ["monitoring", "Σταθμοί παρακολούθησης", "#d97706", 11]
      ];

      const panel = document.querySelector(".panel");
      const box = document.createElement("div");
      box.className = "layerbox";

      const title = document.createElement("b");
      title.textContent = "Επιστημονικοί χάρτες";
      box.appendChild(title);

      const note = document.createElement("p");
      note.className = "small";
      note.textContent =
        "Ενεργοποιήστε θεματικά επίπεδα. " +
        "Οι χάρτες είναι ενδεικτικοί.";
      box.appendChild(note);

      const first = panel.querySelector(".layerbox");
      first.after(box);

      const states = [];
      const renderer = L.canvas({ padding: 0.3 });

      function colorFor(code, fallback) {
        if (!code) return fallback;
        let h = 0;
        for (const c of String(code)) {
          h = ((h * 31) + c.charCodeAt(0)) >>> 0;
        }
        return "hsl(" + (h % 360) + ",48%,48%)";
      }

      function popup(feature, label) {
        const div = document.createElement("div");
        const b = document.createElement("strong");
        b.textContent = label;
        div.appendChild(b);

        const labels = {
          class_code: "Κωδικός",
          description_el: "Περιγραφή",
          description_en: "Περιγραφή (EN)",
          name: "Ονομασία",
          name_el: "Ονομασία",
          wb_name_el: "Υδατικό σύστημα",
          wb_code: "Κωδικός συστήματος",
          quant_stat: "Ποσοτική κατάσταση",
          chem_stat: "Χημική κατάσταση",
          source_oid: "Κωδικός πηγής",
          reference_id: "Κωδικός εγγραφής",
          category: "Κατηγορία",
          source: "Πηγή",
          lithology: "Λιθολογία",
          source_license: "Άδεια"
        };

        for (const [k, v] of Object.entries(feature.properties || {})) {
          if (v == null || !labels[k]) continue;
          const p = document.createElement("p");
          p.textContent = labels[k] + ": " + v;
          div.appendChild(p);
        }

        return div;
      }

      for (const [id, label, color, minZoom] of definitions) {
        const row = document.createElement("label");
        row.className = "layerrow";

        const input = document.createElement("input");
        input.type = "checkbox";

        const swatch = document.createElement("span");
        swatch.style.cssText =
          "width:12px;height:12px;flex-shrink:0;" +
          "border-radius:3px;background:" + color;

        const text = document.createElement("span");
        text.textContent = label;

        row.append(input, swatch, text);
        box.appendChild(row);

        const message = document.createElement("div");
        message.className = "small";
        message.style.paddingLeft = "24px";
        box.appendChild(message);

        const group = L.geoJSON(null, {
          renderer,
          style(feature) {
            const c = ["geology", "lithology"].includes(id)
              ? colorFor(feature.properties?.class_code, color)
              : color;

            return {
              color: c,
              fillColor: c,
              weight: id.includes("fault") ? 2 : 1,
              fillOpacity: 0.25,
              opacity: 0.85
            };
          },
          pointToLayer(feature, latlng) {
            return L.circleMarker(latlng, {
              renderer,
              radius: 5,
              color,
              fillColor: color,
              fillOpacity: 0.85,
              weight: 1
            });
          },
          onEachFeature(feature, layer) {
            
                layer.bindPopup(() =>
                    window.SondiGreekCartographicPassport
                        ?.render(feature, label)
                    || popup(feature, label)
                );
                
          }
        });

        const state = {
          id, input, group, message, minZoom,
          controller: null,
          version: 0
        };

        states.push(state);

        input.addEventListener("change", () => {
          state.version++;

          if (state.controller) state.controller.abort();

          if (input.checked) {
            group.addTo(map);
            schedule();
          } else {
            group.clearLayers();
            group.remove();
            message.textContent = "";
          }
        });
      }

      let timer;
      let generation = 0;

      async function load(state, current) {
        if (!state.input.checked || current !== generation) return;

        if (state.controller) state.controller.abort();

        const version = ++state.version;

        if (map.getZoom() < state.minZoom) {
          state.group.clearLayers();
          state.message.textContent =
            "Μεγεθύνετε τον χάρτη (zoom " + state.minZoom + ").";
          return;
        }

        const controller = new AbortController();
        state.controller = controller;

        const b = map.getBounds();

        const params = new URLSearchParams({
          layer: state.id,
          west: String(Math.max(-180, b.getWest())),
          south: String(Math.max(-85, b.getSouth())),
          east: String(Math.min(180, b.getEast())),
          north: String(Math.min(85, b.getNorth())),
          zoom: String(map.getZoom())
        });

        state.message.textContent = "Φόρτωση...";

        try {
          const response = await fetch(
            "/api/gr/layers?" + params,
            { signal: controller.signal, cache: "no-store" }
          );

          if (!response.ok) throw new Error("GIS_ERROR");

          const data = await response.json();

          if (
            current !== generation ||
            version !== state.version ||
            !state.input.checked
          ) return;

          if (data.country !== "GR" ||
              data.type !== "FeatureCollection") {
            throw new Error("INVALID_COUNTRY");
          }

          state.group.clearLayers();
          state.group.addData(data);

          state.message.textContent = data.truncated
            ? "Μερική εμφάνιση — μεγεθύνετε τον χάρτη."
            : data.features.length + " στοιχεία";

        } catch (error) {
          if (error.name === "AbortError" ||
              current !== generation ||
              version !== state.version) return;

          state.group.clearLayers();
          state.message.textContent =
            "Αδυναμία φόρτωσης. Μετακινήστε τον χάρτη.";
        }
      }

      function schedule() {
        const current = ++generation;

        clearTimeout(timer);

        for (const state of states) {
          if (state.controller) state.controller.abort();
        }

        timer = setTimeout(async () => {
          const enabled = states.filter(s => s.input.checked);

          for (let i = 0; i < enabled.length; i += 2) {
            if (current !== generation) return;

            await Promise.all(
              enabled.slice(i, i + 2).map(s => load(s, current))
            );
          }
        }, 400);
      }

      map.on("moveend", schedule);
    }
  };
})();

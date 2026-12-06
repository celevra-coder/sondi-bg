import fs from "node:fs";
import path from "node:path";

function readJson(relativePath: string) {
  let content: string;
  switch (relativePath) {
    case "public/geology-map/data/bd_danube_active_groundwater_facilities.geojson":
      content = fs.readFileSync(path.join(process.cwd(), "public/geology-map/data/bd_danube_active_groundwater_facilities.geojson"), "utf8");
      break;
    case "public/geology-map/data/bd_bs_ordinary_groundwater_wells.geojson":
      content = fs.readFileSync(path.join(process.cwd(), "public/geology-map/data/bd_bs_ordinary_groundwater_wells.geojson"), "utf8");
      break;
    case "public/geology-map/data/bd_ibr_ordinary_groundwater_wells.geojson":
      content = fs.readFileSync(path.join(process.cwd(), "public/geology-map/data/bd_ibr_ordinary_groundwater_wells.geojson"), "utf8");
      break;
    case "public/geology-map/data/bd_wabd_active_groundwater_facilities.geojson":
      content = fs.readFileSync(path.join(process.cwd(), "public/geology-map/data/bd_wabd_active_groundwater_facilities.geojson"), "utf8");
      break;
    case "public/geology-map/data/bd_danube_groundwater_bodies.geojson":
      content = fs.readFileSync(path.join(process.cwd(), "public/geology-map/data/bd_danube_groundwater_bodies.geojson"), "utf8");
      break;
    case "public/geology-map/data/bd_bs_groundwater_bodies.geojson":
      content = fs.readFileSync(path.join(process.cwd(), "public/geology-map/data/bd_bs_groundwater_bodies.geojson"), "utf8");
      break;
    case "public/geology-map/data/bd_ibr_groundwater_bodies.geojson":
      content = fs.readFileSync(path.join(process.cwd(), "public/geology-map/data/bd_ibr_groundwater_bodies.geojson"), "utf8");
      break;
    case "public/geology-map/data/bd_wabd_groundwater_bodies.geojson":
      content = fs.readFileSync(path.join(process.cwd(), "public/geology-map/data/bd_wabd_groundwater_bodies.geojson"), "utf8");
      break;
    case "public/geology-map/data/bd_danube_quantitative_monitoring.geojson":
      content = fs.readFileSync(path.join(process.cwd(), "public/geology-map/data/bd_danube_quantitative_monitoring.geojson"), "utf8");
      break;
    case "public/geology-map/data/bd_ibr_monitoring_2019_2020.geojson":
      content = fs.readFileSync(path.join(process.cwd(), "public/geology-map/data/bd_ibr_monitoring_2019_2020.geojson"), "utf8");
      break;
    case "public/geology-map/data/bd_wabd_chemical_monitoring.geojson":
      content = fs.readFileSync(path.join(process.cwd(), "public/geology-map/data/bd_wabd_chemical_monitoring.geojson"), "utf8");
      break;
    case "public/geology-map/data/bd_wabd_quantitative_monitoring.geojson":
      content = fs.readFileSync(path.join(process.cwd(), "public/geology-map/data/bd_wabd_quantitative_monitoring.geojson"), "utf8");
      break;
    case "public/geology-map/data/mineral_water_free.geojson":
      content = fs.readFileSync(path.join(process.cwd(), "public/geology-map/data/mineral_water_free.geojson"), "utf8");
      break;
    case "public/geology-map/data/active_faults_master.json":
      content = fs.readFileSync(path.join(process.cwd(), "public/geology-map/data/active_faults_master.json"), "utf8");
      break;
    case "data/mineral-water/mineral_water_master.json":
      content = fs.readFileSync(path.join(process.cwd(), "data/mineral-water/mineral_water_master.json"), "utf8");
      break;
    case "data/mineral-water/legal/mineral_deposits_legal.json":
      content = fs.readFileSync(path.join(process.cwd(), "data/mineral-water/legal/mineral_deposits_legal.json"), "utf8");
      break;
    case "data/soil-lithology/bulgaria_borehole_lithology.json":
      content = fs.readFileSync(path.join(process.cwd(), "data/soil-lithology/bulgaria_borehole_lithology.json"), "utf8");
      break;
    default:
      throw new Error("SHOWCASE_UNKNOWN_SOURCE: " + relativePath);
  }
  return JSON.parse(content.replace(/^\uFEFF/, ""));
}

const mapRoot = "public/geology-map/data/";

const basinSources = [
  {
    id: "danube",
    name: "Дунавски район",
    color: "#2563eb",
    file: "bd_danube_active_groundwater_facilities.geojson"
  },
  {
    id: "black-sea",
    name: "Черноморски район",
    color: "#0d9488",
    file: "bd_bs_ordinary_groundwater_wells.geojson"
  },
  {
    id: "east-aegean",
    name: "Източнобеломорски район",
    color: "#0891b2",
    file: "bd_ibr_ordinary_groundwater_wells.geojson"
  },
  {
    id: "west-aegean",
    name: "Западнобеломорски район",
    color: "#d97706",
    file: "bd_wabd_active_groundwater_facilities.geojson"
  }
];

function collection(
  data: any,
  key: string
): any[] {
  if (!Array.isArray(data?.[key])) {
    throw new Error(
      "SHOWCASE_INVALID_COLLECTION: " + key
    );
  }

  return data[key];
}

function features(file: string): any[] {
  return collection(
    readJson(mapRoot + file),
    "features"
  );
}

type MapPoint = {
  lat: number;
  lng: number;
  category: string;
};

function points(
  records: any[],
  category: string
): MapPoint[] {
  return records.flatMap(record => {
    const coords = record?.geometry?.coordinates;

    if (
      record?.geometry?.type !== "Point" ||
      !Array.isArray(coords) ||
      !Number.isFinite(coords[0]) ||
      !Number.isFinite(coords[1]) ||
      coords[0] < 20 ||
      coords[0] > 30 ||
      coords[1] < 40 ||
      coords[1] > 45
    ) return [];

    return [{
      lng: coords[0],
      lat: coords[1],
      category
    }];
  });
}

export function getSondiExploreShowcaseData() {
  const basins = basinSources.map(source => {
    const records = features(source.file);

    return {
      id: source.id,
      name: source.name,
      color: source.color,
      count: records.length,
      points: points(records, source.id)
    };
  });

  const mineral = readJson(
    "data/mineral-water/mineral_water_master.json"
  );

  const mineralLegal = readJson(
    "data/mineral-water/legal/mineral_deposits_legal.json"
  );

  const lithology = readJson(
    "data/soil-lithology/bulgaria_borehole_lithology.json"
  );

  const boreholes = collection(
    lithology,
    "boreholes"
  );

  const depths: number[] = boreholes
    .map(item => item.total_depth_m)
    .filter(value =>
      typeof value === "number" &&
      Number.isFinite(value) &&
      value > 0
    );

  const groundwaterFiles = [
    "bd_danube_groundwater_bodies.geojson",
    "bd_bs_groundwater_bodies.geojson",
    "bd_ibr_groundwater_bodies.geojson",
    "bd_wabd_groundwater_bodies.geojson"
  ];

  const monitoringFiles = [
    "bd_danube_quantitative_monitoring.geojson",
    "bd_ibr_monitoring_2019_2020.geojson",
    "bd_wabd_chemical_monitoring.geojson",
    "bd_wabd_quantitative_monitoring.geojson"
  ];

  const monitoring = monitoringFiles.flatMap(
    file => features(file)
  );

  const mineralPoints = points(
    features("mineral_water_free.geojson"),
    "mineral"
  );

  return {
    version: 1,

    metrics: {
      groundwaterFacilityRecords:
        basins.reduce(
          (sum, basin) => sum + basin.count,
          0
        ),

      mineralFacilities:
        collection(mineral, "facilities").length,

      mineralDeposits:
        collection(mineralLegal, "deposits").length,

      groundwaterBodyRecords:
        groundwaterFiles.reduce(
          (sum, file) =>
            sum + features(file).length,
          0
        ),

      activeFaultRecords:
        collection(
          readJson(mapRoot + "active_faults_master.json"),
          "records"
        ).length,

      monitoringRecords: monitoring.length,

      boreholeRecords: boreholes.length,

      lithologyIntervals: boreholes.reduce(
        (sum, record) => sum +
          (Array.isArray(record.lithology)
            ? record.lithology.length
            : 0),
        0
      ),

      documentedDepthM:
        depths.reduce((sum, depth) => sum + depth, 0),

      maximumDepthM:
        depths.length ? Math.max(...depths) : null,

      lithologySources:
        collection(lithology, "sources").length
    },

    basins: basins.map(basin => ({
      id: basin.id,
      name: basin.name,
      color: basin.color,
      count: basin.count
    })),

    mapPoints: [
      ...basins.flatMap(basin => basin.points),
      ...mineralPoints,
      ...points(monitoring, "monitoring")
    ]
  };
}

export type SondiExploreShowcaseData =
  ReturnType<typeof getSondiExploreShowcaseData>;
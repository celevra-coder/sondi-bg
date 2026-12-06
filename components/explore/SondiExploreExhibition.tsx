import {
  packShowcasePoints
} from "@/lib/sondi-showcase-point-codec";

import SondiDynamicShowcase from "./SondiDynamicShowcase";

import {
  getSondiExploreShowcaseData
} from "@/lib/sondi-explore-showcase-data";

import {
  getSondiExploreBoreholeProfiles
} from "@/lib/sondi-explore-borehole-profiles";

export default function SondiExploreExhibition() {

  const data = getSondiExploreShowcaseData();

  const profiles =
    getSondiExploreBoreholeProfiles();

  return (
    <SondiDynamicShowcase
      metrics={data.metrics}
      mapPoints={packShowcasePoints(data.mapPoints)}
      profiles={profiles}
    />
  );
}
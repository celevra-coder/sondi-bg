
import data from "@/data/greece/gr-home-exhibition.json";
import SondiGreekDynamicShowcase from "./SondiGreekDynamicShowcase";

export default function SondiGreekExhibition() {
  return (
    <div data-sondi-home-compact data-gr-exhibition="true" lang="el">
      <SondiGreekDynamicShowcase
        metrics={data.metrics}
        mapPoints={data.groups}
        profiles={data.profiles}
      />
    </div>
  );
}

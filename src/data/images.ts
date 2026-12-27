import sikkim from "@/assets/sikkim-hero.jpg";
import himachal from "@/assets/himachal-hero.jpg";
import gangtok from "@/assets/gangtok.jpg";
import tsomgoLake from "@/assets/tsomgo-lake.jpg";
import yumthangValley from "@/assets/yumthang-valley.jpg";
import manali from "@/assets/manali.jpg";
import spitiValley from "@/assets/spiti-valley.jpg";
import dharamshala from "@/assets/dharamshala.jpg";

/** Photos by the state ids in destinations.ts. */
export const stateImages: Record<string, string> = { sikkim, "himachal-pradesh": himachal };

/** Photos by the location ids in destinations.ts. */
export const locationImages: Record<string, string> = {
  gangtok,
  "tsomgo-lake": tsomgoLake,
  "yumthang-valley": yumthangValley,
  manali,
  "spiti-valley": spitiValley,
  dharamshala,
};

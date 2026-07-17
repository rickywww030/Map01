import type { Landmark } from "../types";
import { assetUrl } from "../utils/assets";
import { changhuaBankMission } from "./investigations";

export const landmarks: Landmark[] = [
  { id: "miyahara", name: "宮原眼科", x: 0.354, y: 0.462, icon: assetUrl("landmark-01.png"), description: "內容建置中" },
  { id: "first-market", name: "第一市場周邊建築", x: 0.314, y: 0.542, icon: assetUrl("landmark-02.png"), description: "內容建置中" },
  { id: "taichung-station", name: "臺中車站", x: 0.343, y: 0.716, icon: assetUrl("landmark-03.png"), description: "內容建置中" },
  {
    id: "changhua-bank",
    name: "彰化銀行本店",
    x: 0.482,
    y: 0.495,
    icon: assetUrl("landmark-changhua-bank.png"),
    address: "臺中市中區公園里臺灣大道一段147號",
    year: "1938年（昭和13年）",
    mapUrl: "https://maps.app.goo.gl/7Uvpm5wtu9iEJDvTA",
    exploreUrl: "https://maps.app.goo.gl/7Uvpm5wtu9iEJDvTA",
    mission: changhuaBankMission
  },
  { id: "central-building", name: "中區商業建築", x: 0.49, y: 0.603, icon: assetUrl("landmark-05.png"), description: "內容建置中" },
  { id: "old-townhouse", name: "舊城街屋", x: 0.571, y: 0.74, icon: assetUrl("landmark-06.png"), description: "內容建置中" }
];

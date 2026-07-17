import type { InvestigationMission } from "../types";
import { assetUrl } from "../utils/assets";

export const changhuaBankMission: InvestigationMission = {
  title: "調查任務",
  subtitle: "完成以下調查即可獲得寶物情報",
  rewardTitle: "埋沉物資情報!!",
  rewardImage: assetUrl("changhua-reward.png"),
  rewardText: "日本龍銀，是明治年間，為了貿易需求鑄造，流通於台灣與東亞地區。其特徵是正面龍圖，環繞「大日本」字樣，背面標示面額。",
  questions: [
    {
      id: "q1",
      title: "Q1. 觀察建築外觀",
      prompt: "銀行建築仿______的柱廊式風格，外觀氣勢雄偉，工藝精美細膩，因為存戶無法看到金庫裡的錢，所以透過建築讓人相信它不會倒，具有公信力。",
      image: assetUrl("changhua-q1.png"),
      answer: "古希臘羅馬",
      options: ["古希臘羅馬", "日式傳統建築", "閩南傳統建築"]
    },
    {
      id: "q2",
      title: "Q2. 靠近觀察建築的牆面",
      prompt: "臺灣並不生產歐洲古典建築慣用的大塊______材，因此在設計上使用抿石子的工法仿製。",
      image: assetUrl("changhua-q2.png"),
      answer: "石",
      options: ["玉", "木", "鋼", "銅", "石", "人", "火", "鐵"]
    },
    {
      id: "q3",
      title: "Q3. 牆面下的這個小窗是？",
      prompt: "台灣地區由於氣候較為______，會在建築下方建置「通氣孔」通風，此設計讓台灣的建築有別於日本建築的特色之一。",
      image: assetUrl("changhua-q3.png"),
      answer: "天熱潮濕",
      options: ["溫差極大", "颱風多雨", "天熱潮濕"]
    },
    {
      id: "q4",
      title: "Q4. 觀察牆面上的紋樣",
      prompt: "在列柱上以劍方菱為紋飾，形似日本的七寶紋的設計，原是佛教用語「七寶」，具有繁榮與______寓意。",
      image: assetUrl("changhua-q4.png"),
      answer: "財富",
      mode: "tiles",
      options: ["年", "輕", "長", "壽", "健", "康", "財", "富"]
    },
    {
      id: "q5",
      title: "Q5. 建築邊緣的裝飾設計",
      prompt: "建築邊緣以忍冬草紋作為裝飾，此裝飾源於印度佛教，因為忍冬花到冬天都不會凋謝，在佛教寓意為______。",
      image: assetUrl("changhua-q5.png"),
      answer: "永世輪迴",
      mode: "tiles",
      options: ["永", "世", "輪", "迴", "健", "康", "財", "富"]
    }
  ]
};

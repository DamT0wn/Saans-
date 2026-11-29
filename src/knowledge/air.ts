export const sources = {
  air: { title: "Open-Meteo air model", href: "https://open-meteo.com/en/docs/air-quality-api" },
  indoor: {
    title: "EPA indoor air guide",
    href: "https://www.epa.gov/indoor-air-quality-iaq/air-cleaners-and-air-filters-home",
  },
  smoke: {
    title: "AirNow smoke guidance",
    href: "https://www.airnow.gov/wildfires/when-smoke-is-in-the-air/",
  },
  grap: { title: "CAQM orders", href: "https://caqm.nic.in/" },
  method: { title: "How this was computed", href: "/method" },
  challenge: { title: "Saans impact simulator", href: "/impact" },
};
export type Citation = keyof typeof sources;

export const knowledge = [
  {
    id: "purifier",
    terms: /purif|filter|hepa|फ़िल्टर|प्यूरिफायर/iu,
    ref: "indoor",
    en: "A room air cleaner can supplement source control and ventilation when outdoor air is cleaner. Follow its placement and filter replacement instructions.",
    hi: "कम प्रदूषण वाले समय की हवादारी और घर के प्रदूषण स्रोत घटाने के साथ एक एयर क्लीनर मदद कर सकता है। फ़िल्टर बदलने के लिए उसके निर्देश देखें।",
  },
  {
    id: "ventilation",
    terms: /window|ventilat|खिड़क|हवादार/iu,
    ref: "indoor",
    en: "Use the forecast to pick a lower-pollution time for routine ventilation. Remove indoor smoke sources where possible.",
    hi: "हवादारी के लिए पूर्वानुमान में कम प्रदूषण वाला समय चुनें। जहाँ संभव हो, घर में धुएँ के स्रोत हटाएँ।",
  },
  {
    id: "outdoors",
    terms: /exercis|play|outdoor|school|walk|बाहर|स्कूल|खेल|टहल/iu,
    ref: "smoke",
    en: "During smoky periods, consider less strenuous activity or move it to a lower-pollution time. Check the forecast again before heading out.",
    hi: "धुएँ के समय कम मेहनत वाली गतिविधि चुनें या उसे कम प्रदूषण वाले समय तक टालें। बाहर जाने से पहले पूर्वानुमान फिर देखें।",
  },
  {
    id: "mask",
    terms: /mask|respirator|मास्क/iu,
    ref: "smoke",
    en: "For smoke particles, protection depends on the type and fit of the respirator. AirNow distinguishes respirators from cloth face coverings.",
    hi: "धुएँ के कणों से बचाव मास्क के प्रकार और फिट पर निर्भर करता है। AirNow कपड़े के मास्क और रेस्पिरेटर में अंतर बताता है।",
  },
  {
    id: "cooking",
    terms: /cooking|kitchen|incense|candle|रसोई|अगरबत्ती/iu,
    ref: "indoor",
    en: "Reducing indoor pollution at the source is the first step. Consider avoiding unnecessary indoor smoke and using an externally vented kitchen extractor if available.",
    hi: "पहला कदम घर के भीतर प्रदूषण के स्रोत घटाना है। अनावश्यक धुआँ कम करें और उपलब्ध हो तो बाहर हवा छोड़ने वाला किचन एग्ज़ॉस्ट चलाएँ।",
  },
  {
    id: "grap",
    terms: /grap|caqm|restriction|पाबंद/iu,
    ref: "grap",
    en: "GRAP restrictions apply according to published CAQM orders. The tier on Today is an estimate based on the local pollution model.",
    hi: "GRAP की पाबंदियाँ CAQM के प्रकाशित आदेशों के अनुसार लागू होती हैं। आज के पन्ने पर स्तर स्थानीय मॉडल का अनुमान है।",
  },
] satisfies { id: string; terms: RegExp; ref: Citation; en: string; hi: string }[];

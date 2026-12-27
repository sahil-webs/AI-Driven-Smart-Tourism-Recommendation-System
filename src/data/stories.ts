import kasol from "@/assets/kasol.jpg";
import pelling from "@/assets/pelling.jpg";
import { locationImages } from "@/data/images";

/** A place's history, shown when someone opens its photo on the home page. */
export interface Story {
  id: string;
  name: string;
  stateId: "sikkim" | "himachal-pradesh";
  image: string;
  height: string;
  teaser: string;
  intro: string;
  /** Moments in history, or the seasons for places without a recorded history */
  timeline: { title: string; events: [when: string, what: string][] };
  /** Told as a legend, not as a fact */
  legend?: string;
  didYouKnow: string[];
  sources: [title: string, page: string][];
}

/** Every fact here comes from the Wikipedia articles in `sources`, read in December 2026. */
export const stories: Story[] = [
  {
    id: "tsomgo-lake",
    name: "Tsomgo Lake",
    stateId: "sikkim",
    image: locationImages["tsomgo-lake"],
    height: "3,753 m",
    teaser: "The lake that monks read to see the future",
    intro:
      "Tsomgo is a sacred glacial lake about 40 km from Gangtok, on the road to Nathula. Its colour changes with the seasons, and it freezes in winter. Buddhist monks once studied those colours to predict what was coming.",
    timeline: {
      title: "Through the year",
      events: [
        ["Winter", "The lake freezes, and the ice sometimes lasts until May."],
        ["Spring", "From mid-May, rhododendrons, primulas and poppies bloom around the shore."],
        ["Summer", "Melting snow from the steep mountains around it fills the lake."],
        ["Guru Purnima", "Faith healers called Jhakris gather here, because they believe the water can heal."],
      ],
    },
    didYouKnow: [
      "In Sikkimese, \"tso\" means lake and \"mgo\" means head, so the name means \"source of the lake\".",
      "It is shallower than it looks: about 15 m at its deepest point.",
      "India Post released a stamp of the lake in 2006.",
    ],
    sources: [["Lake Tsomgo", "Lake_Tsomgo"]],
  },
  {
    id: "gangtok",
    name: "Gangtok",
    stateId: "sikkim",
    image: locationImages.gangtok,
    height: "1,650 m",
    teaser: "From tiny village to a kingdom's capital",
    intro:
      "Gangtok was a small village until a monastery made it a place of pilgrimage. It then became the capital of a Himalayan kingdom, and stayed the capital when that kingdom joined India.",
    timeline: {
      title: "History",
      events: [
        ["1716", "The first records of Gangtok, when a small monastery was built."],
        ["1840", "Enchey Monastery was built, and pilgrims began to come."],
        ["1894", "King Thutob Namgyal moved his capital here from Tumlong."],
        ["Early 1900s", "Gangtok became a major stop for traders between Lhasa in Tibet and Kolkata."],
        ["1947", "India became independent, and Sikkim stayed a separate kingdom."],
        ["1962", "The mountain passes to Tibet closed after the war between India and China."],
        ["1975", "After a referendum, Sikkim became India's 22nd state."],
        ["2006", "Nathula pass opened again for limited trade."],
      ],
    },
    didYouKnow: [
      "Nobody is fully sure what the name means, but most people agree on \"hill top\".",
      "The kings of Sikkim were called Chogyals.",
    ],
    sources: [["Gangtok", "Gangtok"]],
  },
  {
    id: "yumthang-valley",
    name: "Yumthang Valley",
    stateId: "sikkim",
    image: locationImages["yumthang-valley"],
    height: "3,564 m",
    teaser: "Flowers, snow and herders",
    intro:
      "Yumthang is Sikkim's Valley of Flowers, north of the village of Lachung. It has no old forts or palaces. Its story is about flowers, snow and the herders who bring their animals here every summer.",
    timeline: {
      title: "Through the year",
      events: [
        ["December to March", "Heavy snow usually closes the valley."],
        ["Late February to mid-June", "The flowers bloom, starting with the rhododendrons."],
        ["Summer", "Villagers bring their cattle up to graze, as herders have long done in the mountains."],
      ],
    },
    didYouKnow: [
      "It is home to the Shingba Rhododendron Sanctuary, with more than 24 kinds of rhododendron.",
      "The only permanent building for staying here is a forest rest house.",
      "There is a natural hot spring in the valley.",
    ],
    sources: [["Yumthang Valley of Flowers", "Yumthang_Valley_of_Flowers"]],
  },
  {
    id: "pelling",
    name: "Pelling",
    stateId: "sikkim",
    image: pelling,
    height: "2,150 m",
    teaser: "A lost capital, and a murder in the royal family",
    intro:
      "Pelling is known for its views of Kanchenjunga. Close by are the ruins of Rabdentse, which was Sikkim's capital for almost 150 years until an invading army destroyed it.",
    timeline: {
      title: "History",
      events: [
        ["1642", "Sikkim's first king was crowned at Yuksom, the first capital."],
        ["1670", "His son moved the capital to Rabdentse, near today's Pelling."],
        ["1700", "Chador Namgyal became king as a child. His half-sister drove him out with help from Bhutan, and he fled to Tibet."],
        ["1705", "Pemayangtse Monastery, which began as a small shrine, was made much bigger."],
        ["1716", "The king was back on the throne, but his half-sister had him murdered at a hot spring. She was put to death for it."],
        ["1814", "Rabdentse's time as the capital ended. The Gurkha army had left it in ruins."],
        ["2018", "The glass Sky Walk opened, leading to a 42 m statue of Chenrezig."],
      ],
    },
    didYouKnow: [
      "Pemayangtse means \"perfect sublime lotus\".",
      "The head lama of Pemayangtse had the special right to bless Sikkim's kings with holy water.",
    ],
    sources: [["Pelling", "Pelling"], ["Rabdentse", "Rabdentse"], ["Pemayangtse Monastery", "Pemayangtse_Monastery"]],
  },
  {
    id: "manali",
    name: "Manali",
    stateId: "himachal-pradesh",
    image: locationImages.manali,
    height: "2,050 m",
    teaser: "Where life began again after the great flood",
    intro:
      "Manali is named after the sage Manu: \"Manu-Alaya\" means \"the home of Manu\". Long before tourists came, it was the start of an old trade route through Ladakh and over the Karakoram Pass into Central Asia.",
    timeline: {
      title: "History",
      events: [
        ["1553", "Maharaja Bahadur Singh built the wooden Hidimba Devi Temple around a rock that people worshipped."],
        ["1800s and early 1900s", "Under British rule, Manali became a hill retreat, and settlers planted apple orchards."],
        ["After 1947", "Better roads turned it into one of India's best-known mountain towns."],
      ],
    },
    legend:
      "In Hindu tradition, Manu stepped off his boat here after a great flood and began human life again. In another story from the Mahabharata, Hidimba promised to marry whoever could defeat her brother. Bhima did, and they had a son, Ghatotkacha.",
    didYouKnow: [
      "Hidimba Temple's wooden tower is 24 m tall, but the brass image of the goddess inside is only about 7.5 cm.",
      "The Kullu Valley around Manali is often called the Valley of the Gods.",
    ],
    sources: [["Manali", "Manali,_Himachal_Pradesh"], ["Hidimba Devi Temple", "Hidimba_Devi_Temple"]],
  },
  {
    id: "dharamshala",
    name: "Dharamshala",
    stateId: "himachal-pradesh",
    image: locationImages.dharamshala,
    height: "1,457 m",
    teaser: "The Dalai Lama's home in India",
    intro:
      "A \"dharamshala\" is a rest house for pilgrims, and the town is named after one that stood here. Since 1960 it has been the home of the Dalai Lama and the centre of the Tibetan community in exile.",
    timeline: {
      title: "History",
      events: [
        ["1846", "The British took control of the area after a war with the Sikh Empire."],
        ["1860", "A Gurkha regiment moved in, and the town grew into a popular hill station."],
        ["1905", "The Kangra earthquake destroyed much of the area and killed nearly 20,000 people."],
        ["1959", "The 14th Dalai Lama fled Tibet and came to India."],
        ["1960", "He settled in McLeod Ganj, above the town."],
        ["1970", "He opened a library to protect Tibetan books and records."],
        ["2017", "Dharamshala became Himachal Pradesh's winter capital."],
      ],
    },
    didYouKnow: [
      "McLeod Ganj is nicknamed \"Little Lhasa\". It is named after Sir Donald McLeod, a British governor of Punjab.",
      "The church of St. John in the Wilderness was built in 1852. Its bell tower had to be replaced after the 1905 earthquake.",
    ],
    sources: [["Dharamshala", "Dharamshala"], ["McLeod Ganj", "McLeod_Ganj"]],
  },
  {
    id: "kasol",
    name: "Kasol",
    stateId: "himachal-pradesh",
    image: kasol,
    height: "1,580 m",
    teaser: "A riverside hamlet surrounded by legends",
    intro:
      "Kasol is a small hamlet on the Parvati River, popular with backpackers. So many Israeli travellers visit that it is called \"Mini Israel\". Its oldest stories come from its neighbours, Manikaran and Malana.",
    timeline: {
      title: "The valley's story",
      events: [
        ["1500s", "Sikhs believe Guru Nanak visited Manikaran, 4 km away, and bread was cooked in its hot spring."],
        ["1905", "Legend says jewels kept rising from Manikaran's water until the great earthquake of this year."],
        ["2008", "A fire in Malana village burned for more than five hours and destroyed parts of its old temples."],
      ],
    },
    legend:
      "The goddess Parvati lost an earring near Manikaran, and the serpent Shesha hid it under the ground. When Shiva danced in anger, the serpent sent the jewel shooting up through the water. People tell this story about the hot springs.",
    didYouKnow: [
      "Malana has its own language, Kanashi, with only about 1,700 speakers.",
      "Many people in Malana believe they descend from soldiers of Alexander the Great. It is a local belief, not proven history.",
    ],
    sources: [["Kasol", "Kasol"], ["Manikaran", "Manikaran"], ["Malana", "Malana,_Himachal_Pradesh"]],
  },
  {
    id: "spiti-valley",
    name: "Spiti Valley",
    stateId: "himachal-pradesh",
    image: locationImages["spiti-valley"],
    height: "Kaza: about 3,800 m",
    teaser: "3,000-year-old rock art and a 1,000-year-old monastery",
    intro:
      "Spiti means \"the middle land\", because it lies between India and Tibet. It is a cold desert above the tree line, and people have left their mark here for about 3,000 years.",
    timeline: {
      title: "History",
      events: [
        ["About 1000 BCE", "People carved the valley's earliest known rock art."],
        ["900s", "Spiti became part of a western Tibetan kingdom, and its history was later tied to Ladakh's."],
        ["996", "Tabo Monastery was founded. It is known as the oldest Buddhist monastery in India still in use."],
        ["1846", "Spiti was separated from Ladakh and came under British rule."],
        ["1950s and 60s", "The first roads were built, after China took over Tibet and the border became sensitive."],
        ["1975", "An earthquake badly damaged Tabo Monastery. It was later restored."],
      ],
    },
    didYouKnow: [
      "Local rulers were called Nonos.",
      "Traditionally the eldest son inherited the family's land, and the younger sons became monks.",
      "More than 450 kinds of plants grow in this desert.",
    ],
    sources: [["Spiti", "Spiti"], ["Tabo Monastery", "Tabo_Monastery"]],
  },
];

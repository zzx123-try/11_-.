export type Exhibit = {
  id: string;
  name: string;
  latin: string;
  code: string;
  part: string;
  region: string;
  note: string;
  images: string[];
  labels: string[];
};
function herb(
  id: string,
  name: string,
  latin: string,
  number: string,
  part: string,
  region: string,
  note: string,
  photos: string[],
  labels: string[],
): Exhibit {
  return {
    id,
    name,
    latin,
    code: "TCM-" + number,
    part,
    region,
    note,
    images: [...photos, "plate-" + id],
    labels: [...labels, "绘本图版"],
  };
}
export const collection = [
  herb(
    "baishao",
    "白芍",
    "Paeonia lactiflora",
    "011",
    "根",
    "浙江磐安",
    "芍药花开在枝头，入药的是地下的根。循着切片边缘向内看，环纹与细密的放射纹理交错。",
    ["baishao-flower", "baishao-root"],
    ["芍药花", "白芍片"],
  ),
  herb(
    "danggui",
    "当归",
    "Angelica sinensis",
    "001",
    "根",
    "甘肃岷县",
    "从根头到末端，粗壮的主根逐渐分出细长的支根。切片宽窄不一，边缘可见深色的外皮。",
    ["danggui"],
    ["当归片"],
  ),
  herb(
    "jinyinhua",
    "金银花",
    "Lonicera japonica",
    "006",
    "花蕾或初开的花",
    "河南封丘",
    "成对的花从叶腋间伸出。对照枝头盛开的忍冬和干燥的花蕾，留意细长的花筒。",
    ["jinyinhua-plant", "jinyinhua"],
    ["忍冬花", "干花蕾"],
  ),
  herb(
    "juhua",
    "菊花",
    "Chrysanthemum × morifolium",
    "003",
    "头状花序",
    "安徽亳州",
    "从边缘的舌状花到中央的管状花，许多小花聚在一起，形成一整个头状花序。",
    ["juhua"],
    ["干菊花"],
  ),
  herb(
    "gouqi",
    "枸杞子",
    "Lycium barbarum",
    "007",
    "果实",
    "宁夏中宁",
    "果实长圆，两端渐窄。干燥后表皮微皱，深浅不同的红色沿着皱褶起伏。",
    ["gouqi"],
    ["干燥果实"],
  ),
  herb(
    "bohe",
    "薄荷",
    "Mentha canadensis",
    "008",
    "地上部分",
    "江苏苏州",
    "成对的叶片沿茎节展开。放大观察叶缘细小的锯齿，再找一找叶腋间成簇的小花。",
    ["bohe"],
    ["薄荷植株"],
  ),
  herb(
    "huangqi",
    "黄芪",
    "Astragalus membranaceus",
    "010",
    "根",
    "内蒙古固阳",
    "留意切面中央和边缘的色差。顺着淡黄的木部向外看，可以看到细密的放射纹理。",
    ["huangqi"],
    ["黄芪片"],
  ),
  herb(
    "shengjiang",
    "生姜",
    "Zingiber officinale",
    "012",
    "根茎",
    "山东莱芜",
    "根茎向两侧分枝，表面有一圈圈清晰的节。图中为嫩姜，芽端略带粉红色。",
    ["shengjiang"],
    ["嫩姜"],
  ),
];
export const parts = ["全部", ...new Set(collection.map((x) => x.part))];
export const match = (q: string, part: string) =>
  collection.filter(
    (x) =>
      (part === "全部" || part === x.part) &&
      [x.name, x.code, x.region, x.latin].some((f) =>
        f.toLowerCase().includes(q.trim().toLowerCase()),
      ),
  );
export const material = (x: Exhibit) => (x.images.length === 3 ? 1 : 0);
export const plate = (x: Exhibit) => x.images.length - 1;
export const n2 = (n: number) => String(n).padStart(2, "0");
export const chinese = "一二三四五六七八";

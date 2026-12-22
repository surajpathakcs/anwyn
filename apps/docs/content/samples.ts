export type SampleFile =
  "p10.jpg" | "p15.jpg" | "p28.jpg" | "p29.jpg" | "p1015.jpg" | "p1018.jpg" | "p1039.jpg" | "p1043.jpg" | "p1050.jpg";

/** Who took each sample photo, and its page on Unsplash. */
export const samples: Record<SampleFile, { photographer: string; url: string }> = {
  "p10.jpg": { photographer: "Paul Jarvis", url: "https://unsplash.com/photos/6J--NXulQCs" },
  "p15.jpg": { photographer: "Paul Jarvis", url: "https://unsplash.com/photos/NYDo21ssGao" },
  "p28.jpg": { photographer: "Jerry Adney", url: "https://unsplash.com/photos/_WiFMBRT7Aw" },
  "p29.jpg": { photographer: "Go Wild", url: "https://unsplash.com/photos/V0yAek6BgGk" },
  "p1015.jpg": { photographer: "Alexey Topolyanskiy", url: "https://unsplash.com/photos/-oWyJoSqBRM" },
  "p1018.jpg": { photographer: "Andrew Ridley", url: "https://unsplash.com/photos/Kt5hRENuotI" },
  "p1039.jpg": { photographer: "Andrew Coelho", url: "https://unsplash.com/photos/VB-w_3dnyvI" },
  "p1043.jpg": { photographer: "Christian Joudrey", url: "https://unsplash.com/photos/mWRR1xj95hg" },
  "p1050.jpg": { photographer: "Joseph Barrientos", url: "https://unsplash.com/photos/xcC5ozHk_N8" },
};

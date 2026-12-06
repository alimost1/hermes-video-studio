import { documentaryBoardSchema, type VideoProps } from "./schema";

// Historical facts: Office of the Historian, "Camp David Accords and the Arab-Israeli Peace Process".
export const documentarySource =
  "https://history.state.gov/milestones/1977-1980/camp-david";
export const sampleBoard = documentaryBoardSchema.parse({
  title: "ما بعد المصافحة",
  scenes: [
    {
      id: "open",
      type: "hook",
      title: "متى وُقّعت معاهدة السلام؟",
      narration:
        "في صور كامب ديفيد، تبدو المصافحة كأنها نهاية الحكاية. لكن معاهدة السلام بين مصر وإسرائيل لم تُوقّع يومها.",
      points: ["من كامب ديفيد إلى معاهدة السلام"],
      visual: { kind: "cover" },
      evidence: { date: "١٩٧٨ — ١٩٧٩" },
    },
    {
      id: "places",
      type: "facts",
      title: "من القدس إلى ماريلاند",
      narration:
        "زار أنور السادات القدس في نوفمبر. وفي العام التالي، دعا جيمي كارتر السادات ومناحم بيغن إلى كامب ديفيد في ولاية ماريلاند.",
      visual: {
        kind: "map",
        places: [
          { name: "القدس", lat: 31.78, lon: 35.22, cue: "القدس" },
          { name: "كامب ديفيد", lat: 39.65, lon: -77.46, cue: "كامب ديفيد" },
        ],
      },
      evidence: { date: "نوفمبر ١٩٧٧" },
    },
    {
      id: "calendar",
      type: "facts",
      title: "ثلاثة عشر يوماً",
      narration:
        "من الخامس إلى السابع عشر من سبتمبر، أمضى القادة ثلاثة عشر يوماً في المفاوضات. وخرجوا بإطار للسلام.",
      visual: {
        kind: "insert",
        drawing: "calendar",
        intertitle: "إطارٌ للسلام",
        cue: "وخرجوا",
      },
      evidence: {
        counters: [
          { value: 13, label: "يوماً من المفاوضات", cue: "ثلاثة عشر" },
        ],
      },
    },
    {
      id: "sequence",
      type: "facts",
      title: "ثلاث محطات",
      narration:
        "زيارة القدس فتحت باب الحوار. وقمة سبتمبر وضعت إطاراً للاتفاق. ثم جاء مارس، ومعه نص المعاهدة.",
      visual: {
        kind: "timeline",
        events: [
          { date: "نوفمبر ١٩٧٧", label: "زيارة القدس", cue: "زيارة القدس" },
          {
            date: "سبتمبر ١٩٧٨",
            label: "اتفاقات كامب ديفيد",
            cue: "وقمة سبتمبر",
          },
          { date: "مارس ١٩٧٩", label: "معاهدة السلام", cue: "ثم جاء مارس" },
        ],
      },
    },
    {
      id: "signature",
      type: "facts",
      title: "بين وثيقتين",
      narration:
        "استمر التفاوض بعد القمة. وفي السادس والعشرين من مارس، وقّعت مصر وإسرائيل معاهدة السلام.",
      visual: {
        kind: "insert",
        drawing: "document",
        intertitle: "توقيع المعاهدة",
        cue: "وقّعت مصر",
      },
      evidence: { date: "٢٦ مارس ١٩٧٩", stamp: "توقيع" },
    },
    {
      id: "end",
      type: "closing",
      title: "ما بعد المصافحة",
      narration:
        "هكذا تفصل ستة أشهر بين صورة الاتفاق وتوقيع المعاهدة. وراء كل توقيع تاريخ آخر يستحق أن نعرفه.",
      points: ["اتفاقات سبتمبر مهّدت لمعاهدة مارس"],
      visual: { kind: "closing" },
      evidence: {
        counters: [{ value: 6, label: "أشهر بين التوقيعين", cue: "ستة أشهر" }],
      },
    },
  ],
});
export const documentarySample: VideoProps = {
  style: "documentary",
  brand: "Hermes Studio",
  language: "ar",
  accent: "#ac483a",
  scenes: sampleBoard.scenes.map((s) => ({
    ...s,
    durationFrames: 150,
    words: [],
  })),
};

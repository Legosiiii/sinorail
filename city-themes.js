(() => {
  "use strict";

  const musicTracks = [
    { id: "music1", label: "背景音乐1", src: "bg-music.mp3", available: true },
    { id: "music2", label: "背景音乐2", src: "bg-music-2.mp3", available: true },
    { id: "music3", label: "背景音乐3", src: "bg-music-3.mp3", available: true },
    { id: "music4", label: "背景音乐4", src: "bg-music-4.mp3", available: true },
    { id: "music5", label: "背景音乐5", src: "bg-music-5.mp3", available: true }
  ];

  const extraLineColors = [
    "#F6B8B0", "#F2CE84", "#E8E173", "#BFDD91", "#9FD8C4", "#9DD4E8",
    "#A9BDE8", "#BDA8DD", "#DDADD0", "#D7C0AA", "#D71920", "#EF796B",
    "#ED9D3C", "#D1C342", "#75B95D", "#3FB598", "#349DC8", "#547DCC",
    "#8066BE", "#BF5CA8", "#9A6D4E", "#A63831", "#A7641C", "#77791E",
    "#2F793E", "#226E66", "#275D85", "#39457F", "#523777", "#7E315A",
    "#4D4D4D"
  ];

  const extraColorNames = [
    "浅珊瑚粉", "杏黄", "柠檬黄", "嫩芽绿", "薄荷绿", "浅青", "天蓝", "淡紫",
    "灰粉", "燕麦色", "正红", "珊瑚红", "橙色", "芥末黄", "草绿", "青绿",
    "湖蓝", "钴蓝", "紫罗兰", "品红", "棕色", "砖红", "赭石", "橄榄绿",
    "森林绿", "深青", "海军蓝", "靛蓝", "深紫", "梅紫", "炭灰"
  ];

  window.CITY_THEME_DATA = {
    guangzhou: {
      hideOfficialPalette: false,
      paletteTitle: "线路标识色 · 广州地铁 18 色与其他 31 色",
      officialLineColors: [
        { line: "1", color: "#F3D03E" }, { line: "2", color: "#00629B" },
        { line: "3", color: "#ECA154" }, { line: "4", color: "#00843D" },
        { line: "5", color: "#C5003E" }, { line: "6", color: "#80225F" },
        { line: "7", color: "#97D700" }, { line: "8", color: "#008C95" },
        { line: "9", color: "#71CC98" }, { line: "10", color: "#7D9BC1" },
        { line: "11", color: "#FFB40C" }, { line: "12", color: "#59621D" },
        { line: "13", color: "#8E8C13" }, { line: "14", color: "#81312F" },
        { line: "18", color: "#0047BA" }, { line: "21", color: "#201747" },
        { line: "22", color: "#CE532A" }, { line: "APM", color: "#00B5E2" }
      ],
      extraLineColors,
      extraColorNames,
      musicTracks
    },
    quanzhou: {
      hideOfficialPalette: true,
      paletteTitle: "线路标识色 · 色盘与自由选色",
      officialLineColors: [],
      extraLineColors,
      extraColorNames,
      musicTracks
    },
    hongkong: {
      hideOfficialPalette: false,
      paletteTitle: "线路标识色 · 香港地铁 16 色",
      officialPaletteTitle: "香港地铁线路标识色",
      officialPaletteColumns: 5,
      officialPaletteRowSizes: [5, 5, 6],
      officialLineColors: [
        { line: "机场快线", label: "机场快线", color: "#00888A" },
        { line: "迪士尼线", label: "迪士尼线", color: "#F173AC" },
        { line: "东九龙线", label: "东九龙线", color: "#006633" },
        { line: "东铁线", label: "东铁线", color: "#53B7E8" },
        { line: "高铁线", label: "高铁线", color: "#BBB0A3" },
        { line: "港岛线", label: "港岛线", color: "#007DC5" },
        { line: "观塘线", label: "观塘线", color: "#00AB4E" },
        { line: "轻铁", label: "轻铁", color: "#D3A809" },
        { line: "北环线", label: "北环线", color: "#B0008E" },
        { line: "南港岛线", label: "南港岛线", color: "#BAC429" },
        { line: "南港岛线西段", label: "南港岛线西段", color: "#9182C2" },
        { line: "将军澳线", label: "将军澳线", color: "#7D499D" },
        { line: "荃湾线", label: "荃湾线", color: "#ED1D24" },
        { line: "东涌线", label: "东涌线", color: "#F7943E" },
        { line: "屯马线", label: "屯马线", color: "#923011" },
        { line: "西铁线", label: "西铁线", color: "#A3238F" }
      ],
      extraLineColors,
      extraColorNames,
      musicTracks
    },
    wuhan: {
      hideOfficialPalette: false,
      paletteTitle: "线路标识色 · 武汉地铁 15 色",
      officialPaletteTitle: "武汉地铁线路标识色",
      officialPaletteColumns: 5,
      officialPaletteRowSizes: [5, 5, 5],
      officialLineColors: [
        { line: "1", color: "#0067A1" },
        { line: "2", color: "#EC9CBB" },
        { line: "3", color: "#D3B466" },
        { line: "4", color: "#A6D30B" },
        { line: "5", color: "#A43034" },
        { line: "6", color: "#007128" },
        { line: "7", color: "#EE7800" },
        { line: "8", color: "#9DABAA" },
        { line: "10", color: "#6C4C8F" },
        { line: "11", color: "#FDD000" },
        { line: "12", color: "#00A3E9" },
        { line: "16", color: "#C24C6D" },
        { line: "19", color: "#469C7F" },
        { line: "21", color: "#B2007B" },
        { line: "34", color: "#008B8B" }
      ],
      extraLineColors,
      extraColorNames,
      musicTracks
    },
    zhongshan: {
      hideOfficialPalette: true,
      paletteTitle: "线路标识色 · 色盘与自由选色",
      officialLineColors: [],
      extraLineColors,
      extraColorNames,
      musicTracks
    },
    "zhuhai-macau": {
      hideOfficialPalette: true,
      paletteTitle: "线路标识色 · 色盘与自由选色",
      officialLineColors: [],
      extraLineColors,
      extraColorNames,
      musicTracks
    },
    nanchang: {
      hideOfficialPalette: false,
      paletteTitle: "线路标识色 · 南昌地铁及规划线路",
      officialPaletteTitle: "南昌地铁线路标识色",
      officialPaletteColumns: 2,
      officialPaletteRowSizes: [2, 2, 2],
      officialLineColors: [
        { line: "1", color: "#C8102E" },
        { line: "2", color: "#FFC72C" },
        { line: "3", color: "#0079C3" },
        { line: "4", color: "#00A651" },
        { line: "5", color: "#F58220" },
        { line: "6", color: "#6F2C91" }
      ],
      extraLineColors,
      extraColorNames,
      musicTracks
    }
  };
})();

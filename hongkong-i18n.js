(() => {
  "use strict";
  const STORAGE_KEY = "sinorail-hongkong-script-v1";
  const map = {"万":"萬","与":"與","业":"業","东":"東","两":"兩","严":"嚴","个":"個","丰":"豐","临":"臨","为":"為","丽":"麗","乌":"烏","乐":"樂","乡":"鄉","亚":"亞","产":"產","仅":"僅","从":"從","仑":"侖","价":"價","会":"會","体":"體","侧":"側","侨":"僑","储":"儲","儿":"兒","兑":"兌","兰":"蘭","关":"關","兴":"興","内":"內","写":"寫","军":"軍","农":"農","冲":"沖","净":"凈","凤":"鳳","凫":"鳧","击":"擊","划":"劃","创":"創","删":"刪","别":"別","剑":"劍","剧":"劇","办":"辦","务":"務","动":"動","区":"區","医":"醫","华":"華","单":"單","卧":"臥","卫":"衛","压":"壓","厢":"廂","厦":"廈","县":"縣","参":"參","双":"雙","发":"發","台":"臺","号":"號","吕":"呂","吗":"嗎","启":"啟","吴":"吳","员":"員","团":"團","园":"園","围":"圍","国":"國","图":"圖","场":"場","块":"塊","坚":"堅","声":"聲","壶":"壺","处":"處","备":"備","复":"復","头":"頭","夹":"夾","奥":"奧","妇":"婦","学":"學","宁":"寧","宝":"寶","实":"實","宫":"宮","寻":"尋","寿":"壽","将":"將","屿":"嶼","岗":"崗","岛":"島","岩":"巖","岭":"嶺","峡":"峽","师":"師","帮":"幫","广":"廣","庄":"莊","庆":"慶","库":"庫","应":"應","庙":"廟","开":"開","张":"張","弯":"彎","归":"歸","当":"當","径":"徑","态":"態","总":"總","恺":"愷","戏":"戲","户":"戶","扩":"擴","拟":"擬","拥":"擁","择":"擇","挤":"擠","换":"換","据":"據","数":"數","无":"無","旧":"舊","时":"時","显":"顯","晋":"晉","晓":"曉","暂":"暫","机":"機","条":"條","杨":"楊","极":"極","枢":"樞","枫":"楓","柠":"檸","标":"標","栏":"欄","树":"樹","样":"樣","档":"檔","桥":"橋","楼":"樓","榄":"欖","横":"橫","毕":"畢","汉":"漢","汤":"湯","沟":"溝","没":"沒","沥":"瀝","沧":"滄","沪":"滬","泽":"澤","泾":"涇","浅":"淺","济":"濟","浏":"瀏","浔":"潯","涨":"漲","温":"溫","湾":"灣","滚":"滾","滨":"濱","滩":"灘","潜":"潛","濑":"瀨","灵":"靈","点":"點","烂":"爛","烧":"燒","爱":"愛","状":"狀","独":"獨","狮":"獅","猎":"獵","猪":"豬","玛":"瑪","环":"環","现":"現","画":"畫","畅":"暢","疗":"療","盖":"蓋","盘":"盤","矿":"礦","码":"碼","砖":"磚","硖":"硤","确":"確","离":"離","称":"稱","稳":"穩","窝":"窩","笋":"筍","简":"簡","篓":"簍","红":"紅","约":"約","级":"級","纪":"紀","纬":"緯","纯":"純","纽":"紐","线":"綫","组":"組","细":"細","终":"終","经":"經","结":"結","绘":"繪","络":"絡","统":"統","继":"繼","续":"續","维":"維","综":"綜","绿":"綠","编":"編","缘":"緣","缩":"縮","网":"網","罗":"羅","职":"職","联":"聯","胜":"勝","节":"節","芦":"蘆","苍":"蒼","苏":"蘇","荆":"荊","荡":"蕩","药":"藥","莱":"萊","莲":"蓮","萝":"蘿","营":"營","萧":"蕭","蓝":"藍","虾":"蝦","蚝":"蠔","补":"補","见":"見","观":"觀","规":"規","视":"視","览":"覽","誉":"譽","认":"認","让":"讓","讲":"講","许":"許","设":"設","评":"評","识":"識","试":"試","诗":"詩","该":"該","详":"詳","语":"語","误":"誤","说":"說","请":"請","读":"讀","调":"調","谢":"謝","谭":"譚","贝":"貝","贡":"貢","财":"財","贤":"賢","败":"敗","贵":"貴","资":"資","赛":"賽","车":"車","轨":"軌","转":"轉","轮":"輪","轻":"輕","载":"載","较":"較","辆":"輛","辋":"輞","输":"輸","边":"邊","达":"達","过":"過","运":"運","这":"這","进":"進","远":"遠","连":"連","适":"適","选":"選","邻":"鄰","郑":"鄭","针":"針","钟":"鐘","钴":"鈷","钻":"鉆","铁":"鐵","铜":"銅","铭":"銘","铲":"鏟","银":"銀","铺":"鋪","销":"銷","错":"錯","锚":"錨","锣":"鑼","锦":"錦","键":"鍵","镇":"鎮","镰":"鐮","长":"長","门":"門","闭":"閉","闲":"閑","间":"間","闽":"閩","阁":"閣","阳":"陽","际":"際","陆":"陸","陇":"隴","陈":"陳","随":"隨","韵":"韻","页":"頁","顶":"頂","顷":"頃","顺":"順","须":"須","题":"題","颜":"顏","风":"風","飞":"飛","馆":"館","马":"馬","鱼":"魚","鲁":"魯","鲤":"鯉","鳌":"鰲","鸟":"鳥","鸡":"雞","鸥":"鷗","鸿":"鴻","鹅":"鵝","鹊":"鵲","鹏":"鵬","鹤":"鶴","鹭":"鷺","麦":"麥","黄":"黃","龙":"龍","龟":"龜"};
  const reverseMap = Object.fromEntries(
    Object.entries(map)
      .filter(([simplified, traditional]) => simplified !== traditional)
      .map(([simplified, traditional]) => [traditional, simplified])
  );
  let current = localStorage.getItem(STORAGE_KEY) === "zh-Hant-HK" ? "zh-Hant-HK" : "zh-Hans";
  let applying = false;
  let queued = false;

  function convertText(value, target = current) {
    if (value == null) return value;
    const sourceMap = target === "zh-Hant-HK" ? map : reverseMap;
    return String(value).replace(/[\u3400-\u9fff]/g, (character) => sourceMap[character] || character);
  }

  function convertElement(root) {
    if (!root) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const textNodes = [];
    while (walker.nextNode()) textNodes.push(walker.currentNode);
    for (const node of textNodes) {
      const tag = node.parentElement?.tagName;
      if (tag === "SCRIPT" || tag === "STYLE" || tag === "TEXTAREA") continue;
      const converted = convertText(node.nodeValue);
      if (converted !== node.nodeValue) node.nodeValue = converted;
    }
    const elements = root.querySelectorAll?.("[title], [placeholder], [aria-label]") || [];
    for (const element of elements) {
      for (const attribute of ["title", "placeholder", "aria-label"]) {
        if (!element.hasAttribute(attribute)) continue;
        const value = element.getAttribute(attribute);
        const converted = convertText(value);
        if (converted !== value) element.setAttribute(attribute, converted);
      }
    }
  }

  function applyLanguage() {
    applying = true;
    document.documentElement.lang = current === "zh-Hant-HK" ? "zh-HK" : "zh-CN";
    document.title = convertText(document.title);
    convertElement(document.body);
    applying = false;
    window.dispatchEvent(new CustomEvent("sinorail-language-change", { detail: current }));
  }

  const select = document.getElementById("languageSelect");
  function setLanguage(language) {
    current = language === "zh-Hant-HK" ? "zh-Hant-HK" : "zh-Hans";
    localStorage.setItem(STORAGE_KEY, current);
    if (select) select.value = current;
    applyLanguage();
  }

  if (select) {
    select.value = current;
    select.addEventListener("change", () => setLanguage(select.value));
  }

  const observer = new MutationObserver(() => {
    if (applying || queued || current !== "zh-Hant-HK") return;
    queued = true;
    queueMicrotask(() => {
      queued = false;
      if (!applying) applyLanguage();
    });
  });
  observer.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: ["title", "placeholder", "aria-label"]
  });

  window.HK_LOCALE = {
    get language() { return current; },
    convertText,
    setLanguage,
    toSimplified(value) {
      return String(value || "").replace(/[\u3400-\u9fff]/g, (character) => reverseMap[character] || character);
    }
  };
  applyLanguage();
})();

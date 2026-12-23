// Each shelf is [left, right, walkable Y]. Ropes connect pairs of shelves.
// Encounters and shrines use world X and the floor under it.
const ROUNDS = [
  {
    name:['Shamboo Canyon','香布峽谷'], seconds:85,
    shelves:[[-90,740,480],[903,1910,480],[2080,2760,394],[2920,3550,480],[3740,4460,430],[4620,5790,480]],
    spawns:[[1100,'magma'],[1420,'raider'],[1710,'scuttler'],[2460,'roller'],[2660,'scuttler'],[3180,'drake'],[3430,'raider'],[4050,'magma'],[4270,'scuttler'],[4940,'roller'],[5270,'raider']],
    stones:[[456,0],[1220,1],[2165,5],[3110,2],[3860,3],[4740,4]],
    decor:[[1670,'bones'],[3340,'ruin'],[5240,'bones']]
  },
  {
    name:['Red Mesa Ravine','赤嶺深谷'], seconds:90,
    shelves:[[-90,960,475],[1120,1760,400],[1820,2670,95],[2820,3350,194],[3520,4250,315],[4310,5160,4],[5310,5900,75],[6080,7000,170]],
    ropes:[[1700,95,400],[4190,4,315]],
    spawns:[[700,'viper'],[1390,'raider'],[2220,'stack'],[2470,'roller'],[3120,'drake'],[3820,'viper'],[4000,'scuttler'],[4750,'stack'],[5040,'raider'],[5630,'magma'],[6310,'viper'],[6610,'stack']],
    stones:[[475,0],[1230,2],[1990,1],[3000,6],[3700,3],[4500,4],[5490,7],[6190,1]],
    decor:[[842,'ruin'],[2290,'bones'],[3950,'ruin'],[4830,'bones'],[6410,'ruin']]
  },
  {
    name:['Obsidian Lava Flats','黑曜熔原'], seconds:95,
    shelves:[[-90,850,480],[1020,1510,410],[1720,2300,460],[2500,3050,350],[3230,3860,435],[4050,4910,480],[5100,5730,420],[5850,7480,465]],
    spawns:[[712,'magma'],[1320,'magma'],[1990,'roller'],[2150,'magma'],[2720,'raider'],[2950,'drake'],[3560,'magma'],[3740,'magma'],[4470,'scuttler'],[4730,'viper'],[5440,'magma'],[6820,'giant']],
    stones:[[460,1],[1140,0],[1840,3],[2610,5],[3380,2],[4190,4],[5240,6],[6000,1]],
    decor:[[1400,'bones'],[3720,'ruin'],[4530,'bones'],[7040,'ruin']],boss:'giant'
  },
  {
    name:['Sunken Reliquary','沉沒的聖殿'], seconds:105,
    shelves:[[-90,1270,480],[1330,2020,185],[2180,2980,240],[3130,3750,130],[3810,4740,-166],[4900,5680,-56],[5740,6500,-374],[6670,7820,-300]],
    ropes:[[1210,185,480],[3680,-166,130],[5620,-374,-56]],
    spawns:[[920,'beast'],[1780,'drake'],[1880,'viper'],[2510,'stack'],[2830,'scuttler'],[3490,'roller'],[4300,'beast'],[4580,'raider'],[5230,'magma'],[5500,'scuttler'],[6100,'stack'],[6360,'drake'],[7190,'beast'],[7440,'viper']],
    stones:[[440,1],[1050,0],[1510,3],[2330,7],[3240,2],[4010,4],[5040,1],[5900,5],[6830,0]],
    decor:[[1070,'ruin'],[1700,'bones'],[2630,'ruin'],[3550,'ruin'],[4630,'bones'],[5410,'ruin'],[6220,'ruin'],[7410,'bones']]
  },
  {
    name:['Caldera Citadel','火山口要塞'], seconds:115,
    shelves:[[-90,990,475],[1140,1880,390],[2070,2910,455],[2970,3870,158],[4030,4690,224],[4880,5690,320],[5890,6570,250],[6720,8460,320]],
    ropes:[[2850,158,455]],
    spawns:[[805,'stack'],[1490,'magma'],[1680,'drake'],[2480,'beast'],[2700,'viper'],[3400,'stack'],[3680,'roller'],[4330,'magma'],[4520,'viper'],[5290,'beast'],[5530,'drake'],[6270,'raider'],[6420,'magma'],[7950,'warlock']],
    stones:[[450,0],[1260,1],[2210,2],[3140,4],[4150,3],[5030,7],[6050,1],[6900,0],[7200,5]],
    decor:[[900,'ruin'],[1760,'bones'],[2650,'ruin'],[3540,'bones'],[4610,'ruin'],[5400,'bones'],[6380,'ruin']],boss:'warlock'
  }
];
const FOE_STATS = { // collision width, height, life, score
  scuttler:[92,68,1,150],roller:[90,92,1,200],magma:[118,110,1,250],
  drake:[131,87,1,600],raider:[88,172,1,250],viper:[85,116,1,350],
  giant:[170,285,10,2500],beast:[158,183,3,650],wraith:[108,178,Infinity,0],
  warlock:[134,222,18,5000]
};
const POWERS=[
 ['Tether Star','星之長索','Longer reach','延長射程'],['Solar Crown','太陽王冠','Pierce enemies','貫穿敵人'],
 ['Sand Fang','沙獸之牙','Stomp to crush','踩踏擊殺'],['Zenith Sun','天頂之日','Vertical strike','垂直攻擊'],
 ['Relic Cross','聖物十字','Invincible','無敵護身'],['Spice jar','香料罐'],['Bone comb','骨梳'],['Recipe tablet','食譜石板']
];
const QUIPS=[
 ['Good thing I don’t bill by the bruise.','還好我不按瘀青計費。'],['That was the rehearsal.','剛剛算彩排。'],
 ['Put that on my tab.','記在我帳上。'],['I was testing the floor.','我在測試地板。'],
 ['Death and I go way back.','我跟死神是老交情了。'],['The tooth is fine. Thanks for asking.','牙齒沒事。謝謝關心。'],
 ['I’m going to need a longer lunch.','午休得延長一下了。']
];

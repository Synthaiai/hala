/* ألوان ونكهات هلا كما في متجر hala.eco. bottle: لون القنينة، bg: لون المشهد */
window.HALA = {
  logo: [
    // نقاط مسار الشعار (منحنيات بيزيه مكعّبة) مع عمق z لكل نقطة حتى يتقاطع الخط بلا تداخل
    [78,133,18],
    [120,163, 163,192, 205,223, 20], [270,270, 381,360, 381,460, 4], [381,520, 340,562, 281,562, -6],
    [205,562, 163,490, 163,400, -16], [163,330, 180,265, 212,215, -20], [240,170, 285,141, 335,141, -8],
    [400,141, 432,195, 443,255, 0], [455,325, 455,400, 475,460, 4], [495,530, 540,570, 592,570, 14],
    [680,570, 734,490, 734,385, 20], [734,290, 695,207, 636,207, 4], [600,207, 578,245, 578,280, 0],
    [578,380, 650,480, 690,525, -20], [715,552, 745,567, 780,567, -16], [850,567, 886,490, 886,400, -6],
    [886,270, 805,137, 695,137, 0], [630,137, 578,190, 578,280, 0]
  ],
  // إذا تضيف لون: ضيف قنينته بآخر img/rack.webp بنفس الترتيب
  colors: [
    {id:'flamingo', name:'فلامنكو',     bottle:'#ff8a5c', bg:'#ff9d6e'},
    {id:'laser',    name:'ليزر',        bottle:'#74d13f', bg:'#5fb63a'},
    {id:'pistachio',name:'فستق',        bottle:'#cfdcb4', bg:'#dbe6c4'},
    {id:'iron',     name:'حديد',        bottle:'#45403d', bg:'#5a5350'},
    {id:'lavender', name:'لافندر',      bottle:'#b48fd6', bg:'#c3a5e2'},
    {id:'night',    name:'ليل',         bottle:'#24407c', bg:'#1b2f63'},
    {id:'ocean',    name:'محيط',        bottle:'#5b7ba6', bg:'#6f90bb'},
    {id:'pink',     name:'وردي',        bottle:'#f03f92', bg:'#ff62aa'},
    {id:'sand',     name:'رمل',         bottle:'#f2dd88', bg:'#f7e7a4'},
    {id:'pine',     name:'صنوبر',       bottle:'#12655d', bg:'#0d534d'},
    {id:'sunflower',name:'زهرة الشمس',  bottle:'#ffc21f', bg:'#ffcf40'},
    {id:'snow',     name:'ثلجي',        bottle:'#e2e2e0', bg:'#d3d6da'},
    {id:'baby',     name:'بيبي بنك',    bottle:'#efb9d6', bg:'#f6cde3'},
    {id:'orange',   name:'برتقال',      bottle:'#ff7424', bg:'#ff8a42'},
    {id:'eggplant', name:'باذنجان',     bottle:'#6d3f7c', bg:'#7e4f8e'},
    {id:'rose',     name:'جوري',        bottle:'#de2a22', bg:'#c71f1c'},
    {id:'mint',     name:'نعناع',       bottle:'#8fd0a0', bg:'#a5dcb3'}
  ],
  // أطقم القطع: لكل لون قنينة، الغطاء والقاعدة والطلاء الجديد، كلهن من عائلة لون وحدة. stage: خلفية قسم الأجزاء
  // lids و boots و coats: الخيارات اللي تطلع للزبون، وكلها تنلبس ويا بعض
  kits: {
    flamingo: ['sand','baby','rose','flamingo','sunflower'], laser: ['pine','pistachio','mint','sand','laser'], pistachio: ['pine','mint','laser','sand','pistachio'],
    iron: ['sand','flamingo','snow','pistachio','iron'], lavender: ['eggplant','baby','pink','snow','lavender'], night: ['ocean','sand','snow','baby','night'],
    ocean: ['night','snow','sand','lavender','ocean'], pink: ['baby','eggplant','lavender','rose','pink'], sand: ['flamingo','orange','pine','pistachio','sand'],
    pine: ['mint','sand','pistachio','laser','pine'], sunflower: ['orange','sand','iron','flamingo','sunflower'], snow: ['ocean','night','iron','lavender','snow'],
    baby: ['pink','lavender','eggplant','rose','baby'], orange: ['sunflower','sand','rose','flamingo','orange'], eggplant: ['lavender','baby','pink','snow','eggplant'],
    rose: ['flamingo','sand','baby','orange','rose'], mint: ['pine','pistachio','sand','ocean','mint']
  },
  // img: صورة العبوة بمجلد img/juice، tint: لون العصير بالجهاز، bg: لون المشهد، word: لون الاسم الكبير (من غطاء العبوة ورسمتها)، pct: نسبة الفاكهة المكتوبة على العبوة
  flavors: [
    {name:'كرز',        img:'cherry',    tint:'#e0193f', bg:'#ffb0c2', word:'#c8102f', pct:60},
    {name:'ليمون',      img:'lemon',     tint:'#f2e34a', bg:'#ffdd45', word:'#2a62c9', pct:60},
    {name:'مانجو',      img:'mango',     tint:'#ff9d1c', bg:'#ffa02e', word:'#a3104f', pct:60},
    {name:'خوخ',        img:'peach',     tint:'#ffab7d', bg:'#ffb796', word:'#6a358f', pct:60},
    {name:'عنب',        img:'grape',     tint:'#9ac24a', bg:'#b4dc62', word:'#65287c', pct:60},
    {name:'توت العليق', img:'raspberry', tint:'#f0457f', bg:'#ff93b4', word:'#b80f3c', pct:60},
    {name:'كشمش أسود',  img:'currant',   tint:'#7a3a8c', bg:'#55268a', word:'#f6e6b4', pct:60},
    {name:'إسكنجبيل',   img:'elder',     tint:'#cfe39a', bg:'#e6ee8f', word:'#2b5fb8', pct:60},
    {name:'كولا',       img:'cola',      tint:'#6b2a14', bg:'#3a110b', word:'#ff5140', pct:50}
  ]
};

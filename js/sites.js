// 六座渡槽的内容数据。模型与文字通过 part.id 对应。
export const SITES = [
  {
    id: 'pont-du-gard',
    index: '01',
    name: '加尔桥',
    en: 'Pont du Gard',
    country: '法国 · 加尔省',
    era: '公元 1 世纪 · 罗马',
    tagline: '把水架到五十米高',
    lead: '三层石拱横跨加尔河。它是尼姆输水渠最壮观的一段，也是罗马人“以坡定线”的工程杰作。',
    stats: [
      { k: '桥长', v: '275 m' },
      { k: '最高', v: '49 m' },
      { k: '拱层', v: '3 层' },
      { k: '世界遗产', v: '1985' }
    ],
    palette: {
      top: '#69b4e6', bottom: '#d9eef9', fog: '#d6e8f2',
      ground: '#9aad66', groundRim: '#71804a', accent: '#c9553d', accent2: '#2f6f7d'
    },
    frame: { x: 0, y: 18, z: 0, r: 58 },
    photo: {
      src: 'assets/photos/pont.jpg',
      title: '加尔桥 · 实景',
      caption: '从下游看三层拱与加尔河。',
      credit: 'Krzysztof Golik',
      license: 'CC BY-SA 4.0',
      source: 'https://commons.wikimedia.org/wiki/File:Pont_du_Gard_(24).jpg'
    },
    view: [0.42, 0.4, 0.95],
    story: '罗马人要把于泽斯附近的泉水送到约五十公里外的尼姆城。全程不能有水泵，只能让水靠重力慢慢走；于是他们先在山里凿隧洞，再让渡槽以三层拱桥的姿态一步跨过加尔河河谷。',
    parts: [
      {
        id: 'channel', name: '输水槽', en: 'Specus',
        tag: '重力输水的核心',
        text: '水在离河面约五十米的高处，沿一条封闭石槽前进。全程约五十公里，总落差只有约十七米，坡度约千分之一——每前进一公里，水面只下降三十多厘米。',
        facts: [{ k: '渠首至尼姆', v: '约 50 km' }, { k: '总落差', v: '约 17 m' }, { k: '平均坡度', v: '约 1 / 3000' }]
      },
      {
        id: 'upper', name: '上层小拱廊', en: 'Upper Arcade',
        tag: '把重量切碎',
        text: '最上一层拱最密、最小，却要托住水道和检修通道。密集的小拱把荷载切成许多小份，一路传给下层桥墩，也让整座桥在视觉上显得轻。',
        facts: [{ k: '现存小拱', v: '约 35 个' }, { k: '层高', v: '约 5 m' }, { k: '作用', v: '承托水道' }]
      },
      {
        id: 'middle', name: '中层拱廊', en: 'Middle Arcade',
        tag: '供人通行的走廊',
        text: '中层有十一个大拱，是三层中最舒展的一层。拱脚正落在下层桥墩的延长线上，力线几乎垂直向下，没有多余的横向推力。',
        facts: [{ k: '拱数', v: '11 个' }, { k: '功能', v: '通行 / 检修' }, { k: '传力', v: '拱脚对位' }]
      },
      {
        id: 'lower', name: '下层大拱', en: 'Lower Arcade',
        tag: '跨过河谷的主力',
        text: '六个大拱承担全桥最重的部分，最大跨度约二十四米。罗马工匠用当地石灰岩干砌，不用砂浆，靠石块精确切削和自重咬合站住。',
        facts: [{ k: '拱数', v: '6 个' }, { k: '最大跨度', v: '约 24 m' }, { k: '砌筑', v: '石灰岩干砌' }]
      },
      {
        id: 'piers', name: '桥墩与分水尖', en: 'Piers & Cutwaters',
        tag: '和洪水讲和',
        text: '迎水面的桥墩做成尖角，洪水来时把水流劈向两侧，减少涡流对基础的掏刷。墩身下宽上窄，把上部拱推力稳稳压进岩基。',
        facts: [{ k: '迎水面', v: '三角形分水尖' }, { k: '基础', v: '直接落在岩基' }, { k: '病害重点', v: '洪水掏刷' }]
      },
      {
        id: 'river', name: '加尔河与河谷', en: 'The Gardon Valley',
        tag: '为什么必须跨过去',
        text: '桥下是加尔河。罗马人本可以绕路或做倒虹吸，但那样会增加水头损失和维护难度；直接架高桥跨谷，反而让整条水道的坡度最平稳。',
        facts: [{ k: '跨越', v: '加尔河' }, { k: '方案比选', v: '高架 vs 倒虹吸' }, { k: '现状', v: '旅游与遗产保护' }]
      }
    ]
  },
  {
    id: 'segovia',
    index: '02',
    name: '塞哥维亚渡槽',
    en: 'Aqueduct of Segovia',
    country: '西班牙 · 卡斯蒂利亚-莱昂',
    era: '公元 1 世纪末 · 罗马',
    tagline: '不用一滴砂浆的双层石拱',
    lead: '花岗岩石块层层干砌，靠自重与咬合站了两千年。城区段最高处约 28.5 米。',
    stats: [
      { k: '城区段', v: '约 813 m' },
      { k: '最高', v: '28.5 m' },
      { k: '拱层', v: '2 层' },
      { k: '世界遗产', v: '1985' }
    ],
    palette: {
      top: '#6db6e3', bottom: '#dceff8', fog: '#d8e8ef',
      ground: '#9dbb63', groundRim: '#758b4a', accent: '#a84b36', accent2: '#4f6b52'
    },
    frame: { x: 0, y: 12, z: 0, r: 46 },
    photo: {
      src: 'assets/photos/segovia.jpg',
      title: '塞哥维亚渡槽 · 实景',
      caption: '阿索格霍广场旁的双层拱廊。',
      credit: 'Bernard Gagnon',
      license: 'CC BY-SA 3.0',
      source: 'https://commons.wikimedia.org/wiki/File:Aqueduct_of_Segovia_01.jpg'
    },
    view: [0.34, 0.34, 1],
    story: '塞哥维亚建在两河之间的山冈上，取水却要翻过十几公里外的瓜达拉马山。罗马人把花岗岩一块块垒成双层拱廊，让水从山间一路走进城，直到今天仍是城市天际线的一部分。',
    parts: [
      {
        id: 'arches', name: '双层拱券', en: 'Double Arcade',
        tag: '上下两排拱',
        text: '下层拱高、上层拱矮，两排拱券上下对齐。上层把水槽和人群的荷载收拢到拱脚，再由下层大拱跨过街道，传进墩座。',
        facts: [{ k: '结构', v: '双层拱廊' }, { k: '材料', v: '花岗岩' }, { k: '拱数', v: '城区段百余个' }]
      },
      {
        id: 'high', name: '中央高架段', en: 'The Highest Span',
        tag: '全桥最高点',
        text: '阿索格霍广场一带是全桥最高处，约 28.5 米。为了让水槽保持连续坡度，工匠把这一段墩身做得格外高，也让渡槽在城里像一座石门。',
        facts: [{ k: '最高点', v: '28.5 m' }, { k: '位置', v: '阿索格霍广场' }, { k: '视觉', v: '城市地标' }]
      },
      {
        id: 'drystone', name: '花岗岩干砌', en: 'Dry-Stone Masonry',
        tag: '两千年不加砂浆',
        text: '石块之间没有砂浆，全靠精确切割、自重压紧和彼此咬合。地震、风化、车马震动都经历过，局部石块至今仍保持原位。',
        facts: [{ k: '砌法', v: '干砌' }, { k: '砂浆', v: '无' }, { k: '病害', v: '风化 / 局部松动' }]
      },
      {
        id: 'channel', name: '输水槽', en: 'Water Channel',
        tag: '顶部的 U 形石槽',
        text: '水槽藏在最上层拱廊的顶部，断面呈 U 形。槽底做得很平顺，让水以稳定流速前进；槽顶加石板，减少蒸发和污染。',
        facts: [{ k: '断面', v: 'U 形石槽' }, { k: '坡度', v: '沿程平顺' }, { k: '维护', v: '可开启盖板' }]
      },
      {
        id: 'city', name: '老城与广场', en: 'Old Town',
        tag: '渡槽就是街道',
        text: '渡槽从老城中间穿过，拱下就是街道和广场。它不只是供水设施，也定义了塞哥维亚的城市空间；1985 年与老城一起列入世界遗产。',
        facts: [{ k: '关系', v: '穿城而过' }, { k: '世界遗产', v: '1985' }, { k: '今日', v: '步行与观光' }]
      }
    ]
  },
  {
    id: 'pontcysyllte',
    index: '03',
    name: '庞特卡萨尔特渡槽',
    en: 'Pontcysyllte Aqueduct',
    country: '英国 · 威尔士',
    era: '1805 年 · 工业革命',
    tagline: '把运河架到三十八米高',
    lead: '细高的石墩托起一条铸铁水槽，窄船从迪河河谷上空驶过。1805 年建成，2009 年列入世界遗产。',
    stats: [
      { k: '全长', v: '307 m' },
      { k: '最高', v: '38 m' },
      { k: '拱数', v: '19 拱' },
      { k: '世界遗产', v: '2009' }
    ],
    palette: {
      top: '#6fb6df', bottom: '#dcecf4', fog: '#d9e6ea',
      ground: '#9bbb6c', groundRim: '#738b4d', accent: '#c25a3a', accent2: '#4c6f6a'
    },
    frame: { x: 0, y: 23, z: 0, r: 82 },
    view: [0.45, 0.56, 0.95],
    photo: {
      src: 'assets/photos/pontcysyllte.jpg',
      title: '庞特卡萨尔特渡槽 · 实景',
      caption: '窄船正从铸铁水槽里驶过，右侧是纤道。',
      credit: 'Adrian Pingstone',
      license: 'Public domain',
      source: 'https://commons.wikimedia.org/wiki/File:Pontcysyllte_aqueduct_arp.jpg'
    },
    story: '威尔士东北部的迪河河谷挡住了 Llangollen 运河。工程师 Thomas Telford 没有用石砌水槽，而是把铸铁板拼成一条轻而强的水槽，架在 18 座细高石墩上。1805 年通航时，船在 38 米高空从河谷上驶过——今天仍然如此。',
    parts: [
      {
        id: 'trough', name: '铸铁水槽', en: 'Cast-iron Trough',
        tag: '既是水道，也是梁',
        text: '19 跨的铸铁水槽由铁板拼接，槽壁本身就是承重梁。水在槽里，纤道悬在一侧；从外面看，它像一条架在空中的铁槽。',
        facts: [{ k: '材料', v: '铸铁板' }, { k: '槽宽', v: '约 3.6 m' }, { k: '建成', v: '1805' }]
      },
      {
        id: 'piers', name: '细高石墩', en: 'Stone Piers',
        tag: '把铁槽举到 38 米',
        text: '18 座石墩上窄下宽，最高 38 米。石墩把水槽和船的重量一路传进迪河两岸的岩基；细高的比例让整座桥看起来像一排石柱。',
        facts: [{ k: '最高', v: '38 m' }, { k: '石墩', v: '18 座' }, { k: '断面', v: '上窄下宽' }]
      },
      {
        id: 'arches', name: '铸铁拱肋', en: 'Cast-iron Arches',
        tag: '能看穿的拱',
        text: '每跨是一道铸铁拱肋，拱肋之间是空的，所以从侧面能看穿。它没有石砌渡槽的实心拱肩，这也是它和塞哥维亚最不一样的地方。',
        facts: [{ k: '拱数', v: '19' }, { k: '单跨', v: '约 16 m' }, { k: '拱肋', v: '铸铁' }]
      },
      {
        id: 'canal', name: '运河与纤道', en: 'Canal & Towpath',
        tag: '船在 38 米高空走',
        text: '水槽里走窄船，旁边是纤道。船最初靠马拉，后来换成发动机；今天仍有游船从 38 米高空驶过。',
        facts: [{ k: '运河', v: 'Llangollen' }, { k: '船', v: '窄船' }, { k: '纤道', v: '槽侧悬挑' }]
      },
      {
        id: 'boat', name: '窄船', en: 'Narrowboat',
        tag: '38 米高空的船',
        text: '窄船只有约 2 米宽，刚好放进铸铁水槽；船头是尖的，船身低，才能从槽里通过。今天仍有游船从这条空中航道驶过。',
        facts: [{ k: '船宽', v: '约 2 m' }, { k: '航道', v: 'Llangollen' }, { k: '现状', v: '游船通行' }]
      },
      {
        id: 'valley', name: '迪河河谷', en: 'River Dee Valley',
        tag: '桥下的河',
        text: '桥下是迪河。1805 年通航时，它是世界上最高、最长的人工运河渡槽之一；2009 年列入世界遗产，至今仍在通航。',
        facts: [{ k: '河谷', v: '迪河' }, { k: '世界遗产', v: '2009' }, { k: '现状', v: '仍通航' }]
      }
    ]
  },
  {
    id: 'redflag',
    index: '04',
    name: '红旗渠',
    en: 'Red Flag Canal',
    country: '中国 · 河南林州',
    era: '1960–1969',
    tagline: '悬崖上凿出的人工天河',
    lead: '太行山绝壁上，一条总干渠蜿蜒 70.6 公里，把浊漳河水引进干渴的林县。',
    stats: [
      { k: '总干渠', v: '70.6 km' },
      { k: '削平山头', v: '1250 座' },
      { k: '隧洞', v: '211 个' },
      { k: '建设', v: '1960–1969' }
    ],
    palette: {
      top: '#7ab9da', bottom: '#e0edef', fog: '#dbe7e7',
      ground: '#aea36e', groundRim: '#847549', accent: '#c0362c', accent2: '#5b7f8a'
    },
    frame: { x: 0, y: 26, z: -4, r: 70 },
    photo: {
      src: 'assets/photos/redflag.jpg',
      title: '红旗渠 · 实景',
      caption: '总干渠在太行山绝壁上切出的渠段。',
      credit: 'eregli bob',
      license: 'CC BY-SA 3.0',
      source: 'https://commons.wikimedia.org/wiki/File:RedFlagCanal_TigersMouthCliff.jpg'
    },
    view: [0.4, 0.36, 1],
    story: '林县十年九旱。上世纪六十年代，数万林县人在太行山的悬崖上腰系绳索、手挥铁锤，用十年时间凿出一条挂在绝壁上的水渠。它不是古罗马的石头拱桥，却是同一件事：把水从远处送到需要它的地方。',
    parts: [
      {
        id: 'tunnel', name: '青年洞', en: 'Youth Tunnel',
        tag: '616 米的硬仗',
        text: '青年洞是总干渠上最险的一段，全长 616 米。300 名青年突击队用一年零五个月，在坚硬的石英砂岩里一锤一钎凿通。洞名由此而来。',
        facts: [{ k: '长度', v: '616 m' }, { k: '队伍', v: '300 名青年' }, { k: '工期', v: '1 年 5 个月' }]
      },
      {
        id: 'cliffCanal', name: '悬崖渠道', en: 'Cliff Canal',
        tag: '挂在绝壁上的水槽',
        text: '渠道在垂直崖壁上切出一道平台，外侧砌渠墙，内侧靠山体。人走在渠墙上，脚下就是几十米深的谷底。',
        facts: [{ k: '总干渠', v: '70.6 km' }, { k: '渠墙', v: '浆砌石' }, { k: '施工', v: '崖壁悬空作业' }]
      },
      {
        id: 'bridge', name: '渡槽', en: 'Aqueduct Bridge',
        tag: '遇沟跨沟',
        text: '遇到山沟就架渡槽，遇到山梁就凿隧洞。红旗渠沿线架设了一百多座渡槽，把水渠一段段接起来，保持水面连续。',
        facts: [{ k: '渡槽', v: '151 座' }, { k: '隧洞', v: '211 个' }, { k: '原则', v: '渠线服从地形' }]
      },
      {
        id: 'mountain', name: '太行山绝壁', en: 'Taihang Cliff',
        tag: '工程的对手',
        text: '太行山石灰岩坚硬而破碎，崖壁近乎垂直。测量靠脸盆、水壶和麻绳找水平，炸药和钢钎是主要工具。山体既是障碍，也是渠道的天然支座。',
        facts: [{ k: '岩性', v: '石灰岩 / 石英砂岩' }, { k: '地形', v: '垂直绝壁' }, { k: '测量', v: '土法找平' }]
      },
      {
        id: 'water', name: '渠水与分水闸', en: 'Water & Gates',
        tag: '从浊漳河到田头',
        text: '渠首把浊漳河水引进总干渠，再通过分水闸、支渠和斗渠送到各村。设计上要兼顾引水、排洪和检修，闸门与溢流段沿渠布置。',
        facts: [{ k: '水源', v: '浊漳河' }, { k: '配水', v: '总干—支—斗' }, { k: '建筑物', v: '闸 / 涵 / 渡槽' }]
      }
    ]
  },
  {
    id: 'tuanhe',
    index: '05',
    name: '湍河渡槽',
    en: 'Tuanhe Aqueduct',
    country: '中国 · 河南邓州',
    era: '2011–2013',
    tagline: '世界最大 U 形薄壁渡槽',
    lead: '南水北调中线干线上，U 形槽身像一条巨型水槽，把长江水举过湍河。',
    stats: [
      { k: '全长', v: '约 1.0 km' },
      { k: '单跨', v: '40 m' },
      { k: '断面', v: 'U 形' },
      { k: '线路', v: '南水北调中线' }
    ],
    palette: {
      top: '#6db7e2', bottom: '#dceef6', fog: '#d8e7ee',
      ground: '#98b85f', groundRim: '#718a47', accent: '#d0603c', accent2: '#5f8f9a'
    },
    frame: { x: 0, y: 13, z: 0, r: 56 },
    photo: {
      src: 'assets/photos/tuanhe.jpg',
      title: '湍河渡槽 · 实景',
      caption: '节制闸与 U 形槽身，渠水从闸下进入渡槽。',
      credit: '网友供图（百度图片）',
      license: '许可未知',
      source: ''
    },
    view: [0.4, 0.48, 0.95],
    story: '南水北调中线要从丹江口一路北上，跨过无数条河流。到了邓州的湍河，工程师把槽身做成 U 形薄壁结构：自重轻、过水能力强，再用高墩把整条水槽举过河面。',
    parts: [
      {
        id: 'trough', name: 'U 形槽身', en: 'U-Shaped Trough',
        tag: '薄壁 + 预应力',
        text: '槽身断面像一只巨大的 U 形槽，底部圆弧、两侧直墙。薄壁减轻自重，预应力钢筋把混凝土压紧，防止开裂和渗漏。',
        facts: [{ k: '断面', v: 'U 形薄壁' }, { k: '单跨', v: '40 m' }, { k: '工艺', v: '造槽机逐跨浇筑' }]
      },
      {
        id: 'piers', name: '薄壁墩', en: 'Thin-Walled Piers',
        tag: '把水举过河',
        text: '高墩采用空心薄壁断面，既省混凝土又减轻自重。墩顶设支座和横向联系梁，把槽身荷载均匀传下去，同时抵抗风载和温度变形。',
        facts: [{ k: '型式', v: '空心薄壁墩' }, { k: '墩顶', v: '支座 + 横梁' }, { k: '荷载', v: '水重 / 风 / 温度' }]
      },
      {
        id: 'foundation', name: '承台与基础', en: 'Pile Cap & Foundation',
        tag: '把力送进河床',
        text: '墩下是承台和群桩基础，桩端穿过软土进入持力层。河道汛期水位变化大，基础还要考虑冲刷和漂流物撞击。',
        facts: [{ k: '基础', v: '承台 + 群桩' }, { k: '风险', v: '洪水冲刷' }, { k: '设计', v: '按汛期工况' }]
      },
      {
        id: 'river', name: '湍河', en: 'Tuanhe River',
        tag: '被跨过的河',
        text: '湍河是汉江水系的一条支流。渡槽主跨一跨过河，减少桥墩阻水；施工时则要避开汛期，先做基础，再逐跨架设槽身。',
        facts: [{ k: '水系', v: '汉江支流' }, { k: '跨越方式', v: '主跨过河' }, { k: '施工', v: '避开汛期' }]
      }
    ]
  },
  {
    id: 'california',
    index: '06',
    name: '加州渡槽',
    en: 'California Aqueduct',
    country: '美国 · 加利福尼亚',
    era: '1960 年代至今',
    tagline: '在干旱谷地里铺一条混凝土长河',
    lead: '主干约 715 公里，把北加州三角洲的水一路送到南加州。梯形断面、泵站、倒虹吸与节制闸组成一套巨型输水系统。',
    stats: [
      { k: '主干', v: '约 715 km' },
      { k: '衬砌', v: '混凝土' },
      { k: '最大扬程', v: '约 587 m' },
      { k: '服务', v: '约 2700 万人' }
    ],
    palette: {
      top: '#6fb4de', bottom: '#e8f0ef', fog: '#e2ecec',
      ground: '#d3b27c', groundRim: '#a8875a', accent: '#c25a3a', accent2: '#628b8f'
    },
    frame: { x: 0, y: 7, z: -4, r: 78 },
    photo: {
      src: 'assets/photos/california.jpg',
      title: '加州渡槽 · 实景',
      caption: '加州渡槽的梯形混凝土渠道。',
      credit: 'Dicklyon',
      license: 'CC BY-SA 4.0',
      source: 'https://commons.wikimedia.org/wiki/File:California_Aqueduct_east_of_route_138.jpg'
    },
    view: [0.42, 0.46, 0.95],
    story: '加州的水北多南少。州水工程把萨克拉门托—圣华金三角洲的水抽进运河，翻过山、穿过谷，送到圣华金河谷和南加州的城市。渡槽不是一座桥，而是一条几百公里长的“地面水线”。',
    parts: [
      {
        id: 'canal', name: '梯形渠道', en: 'Trapezoidal Canal',
        tag: '一渠到底',
        text: '渠道断面做成梯形，边坡稳定、施工方便。渠底和边坡用混凝土衬砌，减少渗漏；每隔一段设伸缩缝，防止温度开裂。',
        facts: [{ k: '断面', v: '梯形' }, { k: '衬砌', v: '混凝土板' }, { k: '关键', v: '防渗 / 防冲' }]
      },
      {
        id: 'siphon', name: '倒虹吸', en: 'Siphon',
        tag: '从谷底绕过去',
        text: '遇到深谷，渠道不会架高桥，而是用大口径管道下到谷底再翻上来。水靠上下游水位差自己流过去，管身要承受内水压力。',
        facts: [{ k: '型式', v: '倒虹吸' }, { k: '原理', v: '水位差驱动' }, { k: '关注', v: '压力 / 排气 / 检修' }]
      },
      {
        id: 'gate', name: '节制闸', en: 'Check Gate',
        tag: '控制水位与流量',
        text: '节制闸横跨渠道，用闸门抬高上游水位，保证取水口和泵站有足够水深。闸墩上架启闭机，闸下做消能防冲。',
        facts: [{ k: '功能', v: '壅水 / 配水' }, { k: '设备', v: '闸门 + 启闭机' }, { k: '保护', v: '消能防冲' }]
      },
      {
        id: 'pump', name: '泵站与输电', en: 'Pumping Plants',
        tag: '把水往高处送',
        text: '全线多级泵站把水逐级抬高，最大的埃德蒙斯顿泵站扬程约 587 米。巨大的输电塔和高压线，是这条水线真正的“心脏”。',
        facts: [{ k: '最大扬程', v: '约 587 m' }, { k: '能源', v: '电力驱动' }, { k: '规模', v: '多级泵站' }]
      },
      {
        id: 'desert', name: '谷地与荒漠', en: 'Valley & Desert',
        tag: '水线与大地',
        text: '渡槽穿过圣华金河谷的农田，也穿过干旱的山口。沿线设调蓄水库，丰水时存、枯水时放；渠道两侧则是防风林、道路和巡检便桥。',
        facts: [{ k: '沿线', v: '谷地 / 山口' }, { k: '调蓄', v: '水库' }, { k: '管理', v: '巡检道路' }]
      }
    ]
  }
];

export const SITE_BY_ID = Object.fromEntries(SITES.map(s => [s.id, s]));

















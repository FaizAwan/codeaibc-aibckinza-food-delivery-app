// FreshFleet seed data — demo dataset for all four interfaces
// Real food photography from Unsplash's CDN (hotlink-friendly). Base URLs omit the
// width param so views can request responsive sizes via foodPic().
const IU = id => 'https://images.unsplash.com/photo-' + id + '?q=60&auto=format&fit=crop';

// Dish name -> image base URL (each genuinely matches the dish)
const IMG = {
  // BBQ
  'Chicken Tikka Boti':IU('1555939594-58d7cb561ad1'),
  'Seekh Kebab (4 pcs)':IU('1555939594-58d7cb561ad1'),
  'Malai Boti Roll':IU('1555939594-58d7cb561ad1'),
  'BBQ Platter Family':IU('1555939594-58d7cb561ad1'),
  'Mutton Karahi (Half)':IU('1631452180519-c014fe946bc7'),
  'Naan':IU('1509440159596-0249088772ff'),
  // Karahi
  'Chicken Karahi (Full)':IU('1631452180519-c014fe946bc7'),
  'Mutton White Karahi':IU('1631452180519-c014fe946bc7'),
  'Chicken Handi':IU('1631452180519-c014fe946bc7'),
  'Daal Makhani':IU('1547592166-23ac45744acb'),
  'Garlic Naan':IU('1509440159596-0249088772ff'),
  'Raita':IU('1512621776951-a57141f2eefd'),
  // Burgers
  'Zinger Burger':IU('1568901346375-23c9450c5869'),
  'Beef Smash Burger':IU('1568901346375-23c9450c5869'),
  'Loaded Fries':IU('1573080496219-bb080dd4f877'),
  'Chicken Wings (6)':IU('1527477396000-e27163b481c2'),
  'Mighty Stack Double':IU('1568901346375-23c9450c5869'),
  'Soft Drink':IU('1554866585-cd94860890b7'),
  // Biryani
  'Chicken Biryani (Regular)':IU('1589302168068-964664d93a54'),
  'Chicken Biryani (Special)':IU('1589302168068-964664d93a54'),
  'Beef Biryani':IU('1589302168068-964664d93a54'),
  'Shami Kebab':IU('1555939594-58d7cb561ad1'),
  'Salad':IU('1512621776951-a57141f2eefd'),
  // Pizza
  'Chicken Fajita Medium':IU('1513104890138-7c7496570f36'),
  'Crown Crust Large':IU('1513104890138-7c7496570f36'),
  'Garlic Bread':IU('1509440159596-0249088772ff'),
  'BBQ Chicken Slice Deal':IU('1513104890138-7c7496570f36'),
  'Cheesy Dip':IU('1513104890138-7c7496570f36'),
  // Nihari / stews
  'Nihari (Single)':IU('1547592166-23ac45744acb'),
  'Nihari Family Pot':IU('1547592166-23ac45744acb'),
  'Haleem Bowl':IU('1547592166-23ac45744acb'),
  'Maghaz':IU('1547592166-23ac45744acb'),
  'Lassi':IU('1554866585-cd94860890b7'),
  // Desserts
  'Kulfi Falooda':IU('1497034825429-c343d7c32a0d'),
  'Gulab Jamun (4)':IU('1551024506-0bccd828d307'),
  'Chocolate Lava Cake':IU('1578985545062-69928b1d9587'),
  'Rabri':IU('1497034825429-c343d7c32a0d'),
  'Brownie Sundae':IU('1497034825429-c343d7c32a0d'),
  'Kheer':IU('1551024506-0bccd828d307')
};

// Restaurant cover photos (16:9 crop) keyed by cuisine
const COVER = {
  bbq:IU('1555939594-58d7cb561ad1'),
  karahi:IU('1631452180519-c014fe946bc7'),
  burger:IU('1568901346375-23c9450c5869'),
  biryani:IU('1589302168068-964664d93a54'),
  pizza:IU('1513104890138-7c7496570f36'),
  nihari:IU('1547592166-23ac45744acb'),
  dessert:IU('1578985545062-69928b1d9587')
};

// Professional icon per cuisine (Lucide names) — one consistent icon set app-wide
const CUISINE_ICON = {
  bbq:'flame', karahi:'soup', burger:'sandwich', biryani:'utensils',
  pizza:'pizza', nihari:'soup', dessert:'cake'
};
function cuisineIcon(c){
  return '<i data-lucide="' + (CUISINE_ICON[c] || 'utensils') + '"></i>';
}

// Neutral branded placeholder: inline utensils SVG used when a photo is missing
// or fails to load (replaces the old emoji placeholder).
const FOOD_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
  + '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/>'
  + '<path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/></svg>';

// Branded fallback: replaces a failed <img> with a neutral SVG placeholder tile
// plus a clear "Image unavailable" caption (CSS shows the caption only on large
// tiles; on small thumbnails the aria-label explains instead).
window.imgFail = function(img){
  const d = document.createElement('div');
  d.className = 'img-fallback ' + (img.className || '');
  d.style.aspectRatio = img.style.aspectRatio || '4/3';
  d.setAttribute('role','img');
  d.setAttribute('aria-label', (img.alt || 'Food image') + ' — image unavailable');
  d.innerHTML = FOOD_SVG + '<span class="fb-cap" aria-hidden="true">Image unavailable</span>';
  img.replaceWith(d);
};

// Shared responsive <img> builder: srcset for small/large screens, explicit
// dimensions (no CLS), lazy loading below the fold, graceful branded fallback.
// o = {img, alt, w, h, cls, eager, sizes}
function foodPic(o){
  if(!o.img) {
    return '<div class="img-fallback ' + (o.cls||'') + '" style="aspect-ratio:' + o.w + '/' + o.h + '" role="img" aria-label="' + (o.alt||'Food image') + ' — no photo yet">' + FOOD_SVG + '<span class="fb-cap" aria-hidden="true">No photo yet</span></div>';
  }
  const small = Math.round(o.w * 0.6), big = o.w * 2;
  return '<img src="' + o.img + '&w=' + o.w + '"' +
    ' srcset="' + o.img + '&w=' + small + ' ' + small + 'w, ' + o.img + '&w=' + big + ' ' + big + 'w"' +
    ' sizes="' + (o.sizes || (o.w + 'px')) + '"' +
    ' alt="' + o.alt + '" width="' + o.w + '" height="' + o.h + '"' +
    ' class="' + (o.cls||'') + '" loading="' + (o.eager ? 'eager' : 'lazy') + '" decoding="async"' +
    ' onerror="imgFail(this)"' +
    ' style="aspect-ratio:' + o.w + '/' + o.h + '">';
}

// Menu seed data: [name, price] — imagery comes from IMG, icons from cuisineIcon
const CUISINES = {
  bbq:{items:[
    ['Chicken Tikka Boti','450'],['Seekh Kebab (4 pcs)','520'],
    ['Malai Boti Roll','380'],['BBQ Platter Family','1850'],
    ['Mutton Karahi (Half)','1650'],['Naan','40']]},
  karahi:{items:[
    ['Chicken Karahi (Full)','1750'],['Mutton White Karahi','2200'],
    ['Chicken Handi','1450'],['Daal Makhani','420'],
    ['Garlic Naan','60'],['Raita','120']]},
  burger:{items:[
    ['Zinger Burger','590'],['Beef Smash Burger','690'],
    ['Loaded Fries','380'],['Chicken Wings (6)','560'],
    ['Mighty Stack Double','990'],['Soft Drink','120']]},
  biryani:{items:[
    ['Chicken Biryani (Regular)','350'],['Chicken Biryani (Special)','480'],
    ['Beef Biryani','420'],['Raita','90'],['Shami Kebab','120'],['Salad','60']]},
  pizza:{items:[
    ['Chicken Fajita Medium','1250'],['Crown Crust Large','1890'],
    ['Garlic Bread','350'],['BBQ Chicken Slice Deal','990'],
    ['Cheesy Dip','180'],['Soft Drink','120']]},
  nihari:{items:[
    ['Nihari (Single)','550'],['Nihari Family Pot','1900'],
    ['Haleem Bowl','450'],['Maghaz','280'],['Naan','40'],['Lassi','180']]},
  dessert:{items:[
    ['Kulfi Falooda','380'],['Gulab Jamun (4)','320'],
    ['Chocolate Lava Cake','550'],['Rabri','420'],['Brownie Sundae','620'],['Kheer','300']]}
};
// dietary / popularity tags per dish (used by filters & menu badges)
const ITEM_TAGS = {
  'Chicken Tikka Boti':'Spicy','Seekh Kebab (4 pcs)':'Spicy','BBQ Platter Family':'Bestseller',
  'Chicken Karahi (Full)':'Bestseller','Mutton White Karahi':'Spicy','Daal Makhani':'Veg',
  'Garlic Naan':'Veg','Raita':'Veg','Zinger Burger':'Bestseller','Beef Smash Burger':'Spicy',
  'Loaded Fries':'Veg','Chicken Biryani (Special)':'Bestseller','Chicken Biryani (Regular)':'Spicy',
  'Chicken Fajita Medium':'Spicy','Crown Crust Large':'Bestseller','Garlic Bread':'Veg',
  'Nihari (Single)':'Bestseller','Haleem Bowl':'Bestseller','Kulfi Falooda':'Bestseller',
  'Gulab Jamun (4)':'Veg','Kheer':'Veg','Chocolate Lava Cake':'Bestseller'
};
// add-ons offered at item customisation time
const ADDONS = [
  {id:'ad1',name:'Extra Raita',price:120},
  {id:'ad2',name:'Extra Naan',price:40},
  {id:'ad3',name:'Cheese Sauce',price:150},
  {id:'ad4',name:'Side Salad',price:60},
  {id:'ad5',name:'Cold Drink 345ml',price:120}
];
const SPICE_LEVELS = ['Mild','Medium','Hot','Extra Hot'];
const RESTAURANTS = [
  ['Karahi Kings','Karachi','karahi',4.8,'25-35',0,99,'Open'],
  ['BBQ Tonight Express','Karachi','bbq',4.7,'30-40',0,120,'Open'],
  ['Biryani House','Lahore','biryani',4.9,'20-30',0,80,'Open'],
  ['Lahori Nihari Co.','Lahore','nihari',4.6,'35-45',0,100,'Open'],
  ['Smash Bros Burgers','Islamabad','burger',4.5,'25-35',0,110,'Open'],
  ['Pizza Republic','Islamabad','pizza',4.4,'30-45',0,130,'Open'],
  ['Charcoal & Co.','Karachi','bbq',4.3,'40-50',0,99,'Open'],
  ['Dhaka Biryani Corner','Karachi','biryani',4.2,'20-30',0,70,'Suspended'],
  ['Sweet Surrender','Lahore','dessert',4.8,'15-25',0,90,'Open'],
  ['Capital Karahi','Islamabad','karahi',4.5,'30-40',0,120,'Open']
].map((r,i)=>({
  id:'r'+(i+1), name:r[0], city:r[1], cuisine:r[2], rating:r[3], eta:r[4],
  minOrder:300, deliveryFee:r[6], status:r[7], commissionPct:18,
  cover: COVER[r[2]] || '',
  // Prices are converted to numbers so cart maths (price + add-ons) adds correctly.
  menu: Object.entries(CUISINES[r[2]].items).reduce((acc,[,v],idx)=>{
    const cat = idx<2 ? 'Signatures' : idx<4 ? 'Mains' : 'Sides & Extras';
    (acc[cat]=acc[cat]||[]).push({id:'r'+(i+1)+'i'+idx,name:v[0],price:+v[1],
      image:IMG[v[0]]||'',tag:ITEM_TAGS[v[0]]||null,available:true});
    return acc;
  },{})
}));
const RIDERS = [
  {id:'rd1',name:'Bilal Ahmed',city:'Karachi',bike:'AP-1234',rating:4.9,trips:842,online:true,earnings:4820},
  {id:'rd2',name:'Usman Tariq',city:'Lahore',bike:'LEB-4456',rating:4.7,trips:611,online:true,earnings:3610},
  {id:'rd3',name:'Sana Khan',city:'Islamabad',bike:'IK-9087',rating:4.8,trips:390,online:false,earnings:2140},
  {id:'rd4',name:'Faisal Nawaz',city:'Karachi',bike:'JZ-2211',rating:4.5,trips:1204,online:true,earnings:6305}
];
const ADDRESSES = [
  {id:'a1',label:'Home',text:'A-302, Sea Breeze Apartments, DHA Phase 5, Karachi'},
  {id:'a2',label:'Work',text:'Level 8, Arfa Software Technology Park, Lahore'}
];
const PROMOS = {QUICK10:{pct:10,label:'10% off (max Rs 300)'},FIRSTBITE:{pct:20,label:'20% off first order'}};
const SEED_ORDERS = [
  {id:'QB-8841',restaurantId:'r1',customer:'Ayesha Siddiqui',address:'DHA Phase 5, Karachi',
   items:[{name:'Chicken Karahi (Full)',qty:1,price:1750,image:IMG['Chicken Karahi (Full)']},{name:'Garlic Naan',qty:2,price:60,image:IMG['Garlic Naan']}],
   subtotal:1870,fee:99,tax:98,total:2067,payment:'JazzCash',status:'preparing',riderId:null,
   createdAt:Date.now()-14*60000,otp:'4417',events:[['placed',-14],['accepted',-12],['preparing',-9]]},
  {id:'QB-8839',restaurantId:'r5',customer:'Hamza Raza',address:'F-7 Markaz, Islamabad',
   items:[{name:'Zinger Burger',qty:2,price:590,image:IMG['Zinger Burger']},{name:'Loaded Fries',qty:1,price:380,image:IMG['Loaded Fries']}],
   subtotal:1560,fee:110,tax:83,total:1753,payment:'COD',status:'picked_up',riderId:'rd3',
   createdAt:Date.now()-26*60000,otp:'9082',events:[['placed',-26],['accepted',-24],['preparing',-21],['ready',-14],['picked_up',-8]]},
  {id:'QB-8836',restaurantId:'r3',customer:'Mariam Yousuf',address:'Gulberg III, Lahore',
   items:[{name:'Chicken Biryani (Special)',qty:3,price:480,image:IMG['Chicken Biryani (Special)']}],
   subtotal:1440,fee:80,tax:76,total:1596,payment:'EasyPaisa',status:'delivered',riderId:'rd2',
   createdAt:Date.now()-90*60000,otp:'2210',events:[['placed',-90],['accepted',-88],['preparing',-85],['ready',-70],['picked_up',-62],['delivered',-45]]}
];
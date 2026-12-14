// QuickBite seed data — demo dataset for all four interfaces
const CUISINES = {
  bbq:{icon:'🍖',items:[
    ['Chicken Tikka Boti','450','🔥'],['Seekh Kebab (4 pcs)','520','🍢'],
    ['Malai Boti Roll','380','🌯'],['BBQ Platter Family','1850','🍽️'],
    ['Mutton Karahi (Half)','1650','🥘'],['Naan','40','🫓']]},
  karahi:{icon:'🥘',items:[
    ['Chicken Karahi (Full)','1750','🥘'],['Mutton White Karahi','2200','🍲'],
    ['Chicken Handi','1450','🍛'],['Daal Makhani','420','🥣'],
    ['Garlic Naan','60','🫓'],['Raita','120','🥗']]},
  burger:{icon:'🍔',items:[
    ['Zinger Burger','590','🍔'],['Beef Smash Burger','690','🍔'],
    ['Loaded Fries','380','🍟'],['Chicken Wings (6)','560','🍗'],
    ['Mighty Stack Double','990','🍔'],['Soft Drink','120','🥤']]},
  biryani:{icon:'🍛',items:[
    ['Chicken Biryani (Regular)','350','🍛'],['Chicken Biryani (Special)','480','🍛'],
    ['Beef Biryani','420','🍛'],['Raita','90','🥗'],['Shami Kebab','120','🥩'],['Salad','60','🥗']]},
  pizza:{icon:'🍕',items:[
    ['Chicken Fajita Medium','1250','🍕'],['Crown Crust Large','1890','🍕'],
    ['Garlic Bread','350','🥖'],['BBQ Chicken Slice Deal','990','🍕'],
    ['Cheesy Dip','180','🧀'],['Soft Drink','120','🥤']]},
  nihari:{icon:'🍲',items:[
    ['Nihari (Single)','550','🍲'],['Nihari Family Pot','1900','🍲'],
    ['Haleem Bowl','450','🥣'],['Maghaz','280','🍲'],['Naan','40','🫓'],['Lassi','180','🥛']]},
  dessert:{icon:'🍰',items:[
    ['Kulfi Falooda','380','🍨'],['Gulab Jamun (4)','320','🍮'],
    ['Chocolate Lava Cake','550','🍰'],['Rabri','420','🥛'],['Brownie Sundae','620','🍨'],['Kheer','300','🍮']]}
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
  // NOTE: the reduce already builds the menu object — no Object.fromEntries here
  // (fromEntries on a plain object throws "object is not iterable").
  // Prices are converted to numbers so cart maths (price + add-ons) adds correctly.
  menu: Object.entries(CUISINES[r[2]].items).reduce((acc,[,v],idx)=>{
    const cat = idx<2 ? 'Signatures' : idx<4 ? 'Mains' : 'Sides & Extras';
    (acc[cat]=acc[cat]||[]).push({id:'r'+(i+1)+'i'+idx,name:v[0],price:+v[1],emoji:v[2],
      tag:ITEM_TAGS[v[0]]||null,available:true});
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
   items:[{name:'Chicken Karahi (Full)',qty:1,price:1750},{name:'Garlic Naan',qty:2,price:60}],
   subtotal:1870,fee:99,tax:98,total:2067,payment:'JazzCash',status:'preparing',riderId:null,
   createdAt:Date.now()-14*60000,otp:'4417',events:[['placed',-14],['accepted',-12],['preparing',-9]]},
  {id:'QB-8839',restaurantId:'r5',customer:'Hamza Raza',address:'F-7 Markaz, Islamabad',
   items:[{name:'Zinger Burger',qty:2,price:590},{name:'Loaded Fries',qty:1,price:380}],
   subtotal:1560,fee:110,tax:83,total:1753,payment:'COD',status:'picked_up',riderId:'rd3',
   createdAt:Date.now()-26*60000,otp:'9082',events:[['placed',-26],['accepted',-24],['preparing',-21],['ready',-14],['picked_up',-8]]},
  {id:'QB-8836',restaurantId:'r3',customer:'Mariam Yousuf',address:'Gulberg III, Lahore',
   items:[{name:'Chicken Biryani (Special)',qty:3,price:480}],
   subtotal:1440,fee:80,tax:76,total:1596,payment:'EasyPaisa',status:'delivered',riderId:'rd2',
   createdAt:Date.now()-90*60000,otp:'2210',events:[['placed',-90],['accepted',-88],['preparing',-85],['ready',-70],['picked_up',-62],['delivered',-45]]}
];
// Nestly seed data — all people, listings and prices are fictional demo data.
const IMG = id => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1200&q=80`;
const PHOTOS = [
 "1568605114967-8130f3a36994","1570129477492-45c003edd2be","1564013799919-ab600027ffc6",
 "1600596542815-ffad4c1539a9","1600585154340-be6161a56a0c","1512917774080-9991f1c4c750",
 "1600607687939-ce8a6c25118c","1600566753086-00f18fb6b3ea","1580587771525-78b9dba3b914",
 "1600047509807-ba8f99d2cdde","1605146769289-440113cc3d00","1600210492486-724fe5c67fb0",
 "1522708323590-d24dbb6b0267","1502672260266-1c1ef2d93688","1493809842364-78817add7ffb",
 "1560448204-e02f11c3d0e2","1484154218962-a197022b5858","1554995207-c18c203602cb",
 "1448630360428-65456885c650","1416331108676-a22ccb276e35"
].map(IMG);

const SELLERS = [
 {id:"s1",name:"Maya Chen",agency:"Chen Homes Austin",phone:"+1 (512) 555-0142",verified:true,areas:"Zilker, Barton Hills, Travis Heights",rating:4.9,reviews:37},
 {id:"s2",name:"Jordan Blake",agency:"Blake Property Group",phone:"+1 (512) 555-0198",verified:true,areas:"Hyde Park, Mueller, Cherrywood",rating:4.8,reviews:52},
 {id:"s3",name:"Priya Nair",agency:"Nair Estates",phone:"+1 (737) 555-0111",verified:false,areas:"Round Rock, Cedar Park",rating:4.7,reviews:21},
 {id:"s4",name:"Sam Ortiz",agency:"Ortiz Living",phone:"+1 (512) 555-0177",verified:true,areas:"Downtown, East Austin, Holly",rating:4.9,reviews:64}
];

// [title, area, purpose, type, price, beds, baths, sqft]
const RAW = [
 ["Sun-filled craftsman near Barton Springs","Zilker","sale","house",685000,4,3,2140],
 ["Modern farmhouse with wraparound porch","Barton Hills","sale","house",925000,5,4,3120],
 ["Downtown skyline apartment, 18th floor","Downtown","rent","apartment",2450,2,2,1080],
 ["Garden cottage with studio shed","Travis Heights","sale","house",545000,3,2,1460],
 ["Mueller family home by the lake park","Mueller","sale","house",715000,4,3,2280],
 ["Hyde Park duplex, both units vacant","Hyde Park","sale","house",620000,4,2,1890],
 ["East Austin loft in converted warehouse","East Austin","rent","apartment",1895,1,1,860],
 ["Hill country estate with pool","West Lake Hills","sale","house",1850000,5,5,4600],
 ["Cherrywood bungalow, renovated kitchen","Cherrywood","sale","house",498000,3,2,1320],
 ["Round Rock two-storey near schools","Round Rock","rent","house",2200,4,3,2050],
 ["Cedar Park starter home, big backyard","Cedar Park","sale","house",425000,3,2,1540],
 ["South Lamar condo with skyline deck","South Lamar","rent","apartment",1750,2,2,940],
 ["Holly street artist home + gallery","Holly","sale","house",575000,3,2,1680],
 ["North Loop retro ranch, original floors","North Loop","sale","house",465000,3,1,1280],
 ["Downtown furnished executive rental","Downtown","rent","apartment",3200,2,2,1210],
 ["Zilker pool home, walk to the park","Zilker","sale","house",1150000,4,4,2860],
 ["Mueller townhome, low maintenance","Mueller","rent","house",2600,3,3,1740],
 ["East Austin buildable corner plot","East Austin","sale","plot",289000,0,0,7200],
 ["Barton Hills treehouse-style retreat","Barton Hills","rent","house",2950,3,2,1620],
 ["Travis Heights pending family home","Travis Heights","sale","house",799000,4,3,2410]
];
const AMEN_POOL = ["Garage","Garden","Pool","AC","Fireplace","Home office","Deck","Laundry","EV charger","Furnished","Pet friendly","Gym"];

function seedProperties(){
  return RAW.map((r,i)=>{
    const [title,area,purpose,type,price,beds,baths,sqft]=r;
    const status = i===19 ? "pending" : (i===8 ? "sold" : "active");
    return {
      id:"p"+(i+1), title, area, city:"Austin, TX", purpose, type, price, beds, baths, sqft,
      sellerId: SELLERS[i%4].id,
      status, featured: i===0||i===7,
      photos:[PHOTOS[i], PHOTOS[(i+5)%20], PHOTOS[(i+11)%20]],
      amenities: AMEN_POOL.filter((_,k)=>(i+k)%3===0).slice(0,6),
      furnishing: purpose==="rent" ? (i%2?"Furnished":"Unfurnished") : "Unfurnished",
      yearBuilt: 1962 + (i*3)%60,
      views: 120 + i*47, favouritesCount: 4 + (i*7)%38,
      listedDaysAgo: 2 + i,
      x: 12 + (i*37)%76, y: 15 + (i*53)%70,
      deposit: purpose==="rent" ? price : null,
      leaseTerm: purpose==="rent" ? "12 months" : null,
      availableFrom: purpose==="rent" ? "2027-01-05" : null,
      billsIncluded: purpose==="rent" ? i%3===0 : false,
      description:`${title}. A ${beds||"flexible"}-bed ${type} in ${area}, Austin, with light-filled living spaces, a practical kitchen and easy access to parks, schools and local cafés. ${purpose==="rent"?"Available on a 12-month lease.":"Priced to reflect recent comparable sales in the area."} Fictional demo listing.`,
      priceHistory:[{label:"Listed",price:Math.round(price*1.03)},{label:"Price updated",price}]
    };
  });
}

function seedState(){
  const props = seedProperties();
  return {
    role:"buyer", plan:"Free", featuredCredits:1,
    properties: props,
    favourites:["p1","p5"], compare:["p1","p5"], recentlyViewed:["p2"],
    savedSearches:[{id:"ss1",label:"Zilker · Sale · under $900k",q:"Zilker",purpose:"sale",maxPrice:900000}],
    conversations:[
      {id:"c1",propertyId:"p1",buyer:"Alex Rivera (you)",sellerId:"s1",unread:1,messages:[
        {from:"buyer",text:"Hi Maya, is the Zilker craftsman still available this weekend?",at:"Today 09:12"},
        {from:"seller",text:"Hi Alex — yes, we have Saturday morning slots open. Want me to hold one?",at:"Today 09:40"}]}
    ],
    viewings:[
      {id:"v1",propertyId:"p1",buyer:"Alex Rivera (you)",date:"2026-12-19",time:"10:30",status:"pending"},
      {id:"v2",propertyId:"p5",buyer:"Alex Rivera (you)",date:"2026-12-20",time:"12:00",status:"approved"}
    ],
    offers:[
      {id:"o1",propertyId:"p1",buyer:"Alex Rivera (you)",amount:660000,status:"pending",conditions:"Subject to inspection",expiry:"2026-12-21"}
    ],
    notifications:[
      {id:"n1",text:"Price drop on a favourited home in Mueller.",read:false,at:"Today"},
      {id:"n2",text:"Your viewing for the Mueller family home was approved.",read:false,at:"Yesterday"}
    ],
    reports:[], reviews:[
      {sellerId:"s1",by:"Casey M.",stars:5,text:"Responsive, honest about the roof age, smooth closing."},
      {sellerId:"s1",by:"Devon R.",stars:5,text:"Booked a viewing same day. Great local knowledge."},
      {sellerId:"s2",by:"Robin T.",stars:4,text:"Clear pricing advice, quick replies."}
    ],
    team:[{name:"Maya Chen",role:"Agency admin"},{name:"Leo Park",role:"Agent"}],
    payments:[]
  };
}

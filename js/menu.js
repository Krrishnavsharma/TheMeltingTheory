/* The menu. To change a price or add an item, edit this file only.
   price: null shows "Price coming soon" and a WhatsApp button instead. */
const CATEGORIES = [
  { id:"cookies", name:"NYC-style cookies", note:"100 g each" },
  { id:"basque",  name:"Burnt Basque cheesecakes", note:"150 g or 900 g" },
  { id:"cakes",   name:"Special cakes",     note:"500 g each" },
];

const one = (label, price) => [{ label, price }];

const PRODUCTS = [
  { id:"smores", cat:"cookies", name:"Hot Chocolate S'mores", flavour:"Chocolate and toasted marshmallow", sizes:one("100 g", null), img:"smores", imgs:["smores","smores-2"], pos:"50% 80%", melt:"#e9b568", isNew:true,
    story:"Our Christmas launch. A deep chocolate cookie studded with marshmallows, toasted until golden.", fun:"Campfire energy, zero smoke. Crack it open and the chocolate does the talking." },
  { id:"red-handed", cat:"cookies", dough:"#8e1f2f", fill:"#f6e8d2", name:"Caught Red Handed", flavour:"Red velvet and cream cheese core", sizes:one("100 g",152), img:"redvelvet", pos:"50% 40%", melt:"#8e1f2f",
    story:"Deep red velvet that breaks open to a cool, tangy cream cheese centre.", fun:"The evidence is all over your fingers. We won’t tell if you won’t." },
  { id:"biscoff", cat:"cookies", dough:"#d29a55", fill:"#a9561f", name:"Biscoff-a-lot", flavour:"Banoffee and Biscoff", sizes:one("100 g",156), img:"biscoff", pos:"20% 60%", melt:"#b4662f",
    story:"Banoffee cookie, a lot of Biscoff. The name is not exaggerating.", fun:"One bite and you will understand why we named it after the amount you’ll want." },
  { id:"sticky", cat:"cookies", dough:"#bd8650", fill:"#5f2f16", name:"Sticky Situation", flavour:"Coffee, toffee and pecan", sizes:one("100 g",163), img:"sticky", pos:"45% 55%", melt:"#6d3b1f",
    story:"Coffee for the kick, toffee for the pull, pecans for the crunch.", fun:"A sticky situation you will happily get yourself into." },
  { id:"pistachio", cat:"cookies", dough:"#4b2c20", fill:"#b7c64a", name:"Pistachi-Oh Yes!", flavour:"Double chocolate and pistachio", sizes:one("100 g",174), img:"pistachio", pos:"30% 65%", melt:"#8a9a45",
    story:"Double chocolate under ribbons of pistachio.", fun:"Green flags only. Pistachi-Oh yes, you read that right." },
  { id:"nutella", cat:"cookies", dough:"#c78d4c", fill:"#4a2414", name:"Nuts About You", flavour:"Brown butter and Nutella", sizes:one("100 g",144), img:"nutella", pos:"45% 65%", melt:"#5a3322",
    story:"Nutty brown butter dough around a generous heart of Nutella.", fun:"Warning: may cause sudden, unrelated happiness." },

  { id:"basque-classic", cat:"basque", name:"Burnt to Perfection", flavour:"Classic Burnt Basque", sizes:[{label:"150 g",price:252},{label:"900 g",price:1520}], img:"basque-classic", pos:"40% 50%" },
  { id:"basque-pistachio", cat:"basque", name:"Basque-ing in Pistachio", flavour:"Pistachio Burnt Basque", sizes:[{label:"150 g",price:292},{label:"900 g",price:1774}], img:"basque-pistachio", pos:"50% 45%" },

  { id:"banana", cat:"cakes", name:"Going Bananas", flavour:"Banana walnut crumble", sizes:one("500 g",557), img:"banana" },
  { id:"berry", cat:"cakes", name:"Berry Dramatic", flavour:"Lemon blueberry", sizes:one("500 g",710), img:"blueberry" },

];

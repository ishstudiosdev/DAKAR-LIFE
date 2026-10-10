export const locations=[
 {name:"Sandaga",hood:"Centre-ville",type:"Marché",desc:"Négocie, travaille et retrouve la foule.",tone:"#e8a045",cost:300},
 {name:"Plateau",hood:"Dakar-Plateau",type:"Business",desc:"Bureaux, banques et institutions.",tone:"#77b7ff",cost:500},
 {name:"Almadies",hood:"Pointe des Almadies",type:"Loisirs",desc:"Océan, restaurants et vie nocturne.",tone:"#52b788",cost:800},
 {name:"Parcelles",hood:"Parcelles Assainies",type:"Quartier",desc:"Communauté active et logements accessibles.",tone:"#ed5a4f",cost:400},
 {name:"Yoff",hood:"Yoff",type:"Village",desc:"Pêche, plage et traditions léboues.",tone:"#5ed4dc",cost:450},
 {name:"VDN",hood:"Voie de Dégagement Nord",type:"Premium",desc:"Appartements et adresses haut de gamme.",tone:"#bd8cff",cost:650},
 {name:"Grand Dakar",hood:"Grand Dakar",type:"Transport",desc:"Un carrefour vivant au cœur de la ville.",tone:"#ff8b4c",cost:350},
 {name:"Touba",hood:"Diourbel",type:"Voyage",desc:"Pèlerinage et événements exceptionnels.",tone:"#d8b466",cost:2500},
 {name:"Médina",hood:"Médina",type:"Culture",desc:"Musique, artisanat et histoire populaire.",tone:"#f36c63",cost:300},
 {name:"Aéroport",hood:"Diass",type:"Voyage",desc:"Import-export et départs internationaux.",tone:"#a4b1a6",cost:1800},
 {name:"Guédiawaye",hood:"Guédiawaye",type:"Banlieue",desc:"Grande banlieue populaire, énergie ouvrière.",tone:"#c77b3d",cost:320},
 {name:"Pikine",hood:"Pikine",type:"Banlieue",desc:"La plus grande banlieue de Dakar, toujours animée.",tone:"#b86a4a",cost:350},
 {name:"Rufisque",hood:"Rufisque",type:"Voyage",desc:"Ville côtière historique, comptoir colonial d'antan.",tone:"#8a6a4f",cost:900},
 {name:"Thiès",hood:"Thiès",type:"Voyage",desc:"Grande ville voisine, le bout de la ligne.",tone:"#a0522d",cost:3500},
 {name:"HLM",hood:"HLM",type:"Quartier",desc:"Logements accessibles et marché textile.",tone:"#d9a441",cost:280},
 {name:"Liberté",hood:"Liberté",type:"Quartier",desc:"Quartier résidentiel de la classe moyenne.",tone:"#cf8f52",cost:320},
 {name:"Mermoz",hood:"Mermoz",type:"Premium",desc:"Quartier résidentiel chic près de l'océan.",tone:"#4f8f8a",cost:480},
 {name:"Ouakam",hood:"Ouakam",type:"Village",desc:"Quartier côtier près de la base militaire.",tone:"#5a9b8f",cost:400},
 {name:"Ngor",hood:"Ngor",type:"Village",desc:"Petit village de pêcheurs et plage mythique.",tone:"#3f8b8f",cost:420},
];
export const jobs=([
 ["Vendeur ambulant","Marché",4500,"1h","Aucun prérequis"],["Pêcheur","Pêche",7200,"2h","Pêche niv. 1"],["Chauffeur","Transport",8500,"2h","Conduite niv. 2"],["Commerçant","Commerce",12500,"3h","Commerce niv. 3"],["Fonctionnaire","Administration",15000,"4h","Réputation 20"],["Entrepreneur","Business",28000,"5h","Commerce niv. 5"],["Footballeur","Sport",22000,"3h","Athlétisme niv. 4"],["Rappeur","Culture",18000,"2h","Performance niv. 3"],["Informaticien","Tech",24000,"4h","Tech niv. 4"],["Homme d'affaires","Business",48000,"6h","Réputation 80"]
] as [string,string,number,string,string][]).map(([name,skill,pay,time,req],i)=>({id:i+1,name,skill,pay,time,req,open:i<3}));
export const homes=[
 ["Chambre de bonne","Médina",1500,1],["Chambre en colocation","Parcelles",3000,2],["Studio","Grand Dakar",6500,3],["Appartement","Plateau",14000,4],["Villa","Almadies",38000,5]
].map(([name,hood,rent,quality],i)=>({id:i+1,name,hood,rent,quality}));
export const shopItems=[
 ["Thiéboudiène","Repas",1500,25],["Café Touba","Boisson",500,10],["Boubou brodé","Style",18000,0],["Maillot Sénégal","Style",12000,0],["Smartphone","Tech",45000,8],["Ballon de foot","Loisir",8000,18]
].map(([name,category,price,boost],i)=>({id:i+1,name,category,price,boost}));

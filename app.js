{
'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store = {
  get(k, d) { try { const v = localStorage.getItem('olapt.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('olapt.' + k, JSON.stringify(v)); } catch (e) {} }
};
const pad = n => String(n).padStart(2, '0');

/* ---------- Trip (personal data comes from the private link, never from this file) ---------- */
function loadTrip() {
  const m = location.hash.match(/t=([A-Za-z0-9_-]+)/);
  if (m) {
    try {
      const b = atob(m[1].replace(/-/g, '+').replace(/_/g, '/'));
      const json = new TextDecoder().decode(Uint8Array.from(b, c => c.charCodeAt(0)));
      const t = JSON.parse(json); store.set('trip', t);
      history.replaceState(null, '', location.pathname);
      return t;
    } catch (e) {}
  }
  return store.get('trip', null);
}
let TRIP = loadTrip();
// Portugal is on UTC+0 in December, so trip clock times are read as UTC.
const ts = s => s ? Date.parse(s + ':00Z') : null;
const evs = () => (TRIP?.events || []).map(e => ({ ...e, t: ts(store.get('time.' + e.id, e.at)) }));
const stays = () => TRIP?.stays || [];

/* ---------- Places (public info) ---------- */
const S = 'sight', F = 'food', V = 'view', M = 'move', W = 'sweet';
const POIS = [
 // Lisbon
 {id:'comercio',c:'L',k:S,n:'Praça do Comércio',la:38.7077,lo:-9.1365,d:'The huge riverside square where kings once arrived by boat. In December a giant Christmas tree and lights fill it.',f:'Locals still call it Terreiro do Paço, "Palace Yard", because the royal palace stood here until the 1755 earthquake swallowed it.'},
 {id:'arco',c:'L',k:S,n:'Arco da Rua Augusta',la:38.7086,lo:-9.1367,d:'Triumphal arch with a rooftop viewpoint over the square and the river (small fee, lift + a few steps).',f:'It took over 100 years to finish. The figures on top are Glory crowning Genius and Valour.'},
 {id:'justa',c:'L',k:S,n:'Elevador de Santa Justa',la:38.7121,lo:-9.1394,d:'Neo-Gothic iron lift from Baixa up to Carmo. The queue is long; you can walk in from the Carmo side to the top deck.',f:'Built in 1902 by Raoul Mesnier du Ponsard, a student of Gustave Eiffel. It first ran on steam!'},
 {id:'rossio',c:'L',k:S,n:'Rossio Square',la:38.7139,lo:-9.1394,d:'Lisbon\'s living room, with wavy black-and-white cobbles and two baroque fountains.',f:'The wave pattern, "Mar Largo", inspired the famous Copacabana promenade in Rio.'},
 {id:'carmo',c:'L',k:S,n:'Carmo Convent ruins',la:38.7121,lo:-9.1407,d:'A Gothic church left roofless by the 1755 earthquake. Its open arches against the sky are unforgettable.',f:'The earthquake hit on 1 November, All Saints\' Day, when candles were lit in every church, so fires spread everywhere.'},
 {id:'se',c:'L',k:S,n:'Lisbon Cathedral (Sé)',la:38.7098,lo:-9.1335,d:'A fortress-like cathedral from 1147, right on the Tram 28 route.',f:'Saint Anthony, Lisbon\'s favourite saint, was baptised here. On his feast in June the city eats grilled sardines all night.'},
 {id:'castelo',c:'L',k:S,n:'São Jorge Castle',la:38.7139,lo:-9.1335,d:'Moorish castle on Lisbon\'s highest hill, with peacocks and the best 360° view. Steep walk: take a tuk-tuk or Tram 28 + walk.',f:'People have lived on this hill since at least the 7th century BC. Lisbon is older than Rome.'},
 {id:'luzia',c:'L',k:V,n:'Miradouro de Santa Luzia',la:38.7118,lo:-9.1302,d:'Tiled terrace with bougainvillea and Alfama rooftops tumbling down to the river.',f:'The tile panels here show Praça do Comércio before the earthquake.'},
 {id:'portasol',c:'L',k:V,n:'Miradouro das Portas do Sol',la:38.7124,lo:-9.1301,d:'Wide terrace over the Alfama rooftops and the river, with a kiosk café. A lovely place to sit for a coffee.',f:'It is named after one of the old city gates, the "Sun Gate", which faced east toward the sunrise.'},
 {id:'oceanario',c:'L',k:S,n:'Oceanário de Lisboa',la:38.7635,lo:-9.0937,q:'Oceanário de Lisboa, Parque das Nações',d:'One of Europe\'s biggest aquariums, built around a huge central tank. Flat and step-free inside, with benches by the big windows.',f:'It was built for Expo 98. Look for the sunfish and the sea otters, the stars of the show.'},
 {id:'nacoes',c:'L',k:V,n:'Parque das Nações riverside',la:38.7660,lo:-9.0950,q:'Passeio do Tejo, Parque das Nações, Lisboa',d:'Flat, wide promenade along the river next to the Oceanário. An easy walk with benches and views of the long Vasco da Gama bridge.',f:'The Vasco da Gama bridge is about 12 km long, one of the longest in Europe.'},
 {id:'graca',c:'L',k:V,n:'Miradouro da Senhora do Monte',la:38.7193,lo:-9.1329,d:'The highest viewpoint in Lisbon, quieter than the others. Great at sunset.',f:'On a clear day you can see the castle, the whole Baixa grid and the red 25 de Abril bridge.'},
 {id:'spedro',c:'L',k:V,n:'Miradouro de São Pedro de Alcântara',la:38.7155,lo:-9.1444,d:'Garden terrace facing the castle across the valley. Reach it by the Glória funicular or a gentle walk.',f:'A tile map on the terrace names every rooftop landmark you can see.'},
 {id:'brasileira',c:'L',k:S,n:'Café A Brasileira',la:38.7107,lo:-9.1426,d:'Art-deco café from 1905 in Chiado. Order "uma bica" (espresso) at the bar.',f:'The bronze man at the table outside is the poet Fernando Pessoa, who wrote under more than 70 different names.'},
 {id:'tram28',c:'L',k:M,n:'Tram 28 at Martim Moniz',la:38.7160,lo:-9.1365,d:'Start of the famous yellow tram through Graça, Alfama and Chiado. Go before 9:30 to get a seat. €3.10 on board, or use a Viva Viagem card.',f:'Some of these trams are from the 1930s and still have wooden seats and brass fittings.'},
 {id:'alfama',c:'L',k:S,n:'Alfama lanes',la:38.7115,lo:-9.1290,d:'The oldest neighbourhood: a maze of stairs, laundry lines and tiny tascas. Wear grippy shoes, the cobbles are slippery.',f:'"Alfama" comes from the Arabic al-hamma, "hot springs".'},
 {id:'fadomuseum',c:'L',k:S,n:'Fado Museum',la:38.7104,lo:-9.1278,d:'Small, lovely museum with headphones to hear fado legends. Nice warm-up before your show.',f:'Fado was added to UNESCO\'s Intangible Cultural Heritage list in 2011.'},
 {id:'oriente',c:'L',k:M,n:'Oriente station',la:38.7678,lo:-9.0990,d:'Your 10:09 train to Porto leaves from here. Taxi from Baixa takes 15 to 20 min (about €12 to €15).',f:'Its glass-and-steel "forest" roof was designed by Santiago Calatrava for Expo 98.'},
 {id:'pena',c:'L',k:S,n:'Pena Palace (Sintra)',la:38.7876,lo:-9.3906,q:'Palácio Nacional da Pena, Sintra',d:'The red-and-yellow fairytale palace on a hilltop in Sintra. Palace entry is at your ticket time; the park opens at 9:00.',f:'King Ferdinand II built it in the 1800s on the ruins of an old monastery. Today it is part of a UNESCO World Heritage landscape.'},
 {id:'regaleira',c:'L',k:S,n:'Quinta da Regaleira (Sintra)',la:38.7963,lo:-9.3960,q:'Quinta da Regaleira, Sintra',d:'Mysterious gardens with grottoes, tunnels and the famous spiral Initiation Well. Close to the village centre.',f:'The Initiation Well is not a well at all: its spiral stairs were built for secret ceremonies.'},
 {id:'piriquita',c:'L',k:W,n:'Piriquita (Sintra)',la:38.7978,lo:-9.3903,q:'Piriquita, Rua das Padarias 16, Sintra',d:'Bakery from 1862, home of Sintra\'s famous pastries.',f:'King Carlos I nicknamed the founder\'s wife "Piriquita" because she was so small, and the name stuck.',sweet:'For him: a warm "travesseiro" (puff pastry with almond cream). For you: an espresso.'},
 {id:'santini',c:'L',k:W,n:'Santini (Chiado)',la:38.7118,lo:-9.1403,q:'Santini, Rua do Carmo 88, Lisboa',d:'Lisbon\'s most famous ice cream, since 1949. Fruit sorbets and creamy flavours.',f:'Santini started as a beach stand in Cascais, where Europe\'s exiled royals queued for it in the 1950s.',sweet:'A treat for him. For you: a cup of a fruit sorbet is lighter, or just an espresso.'},
 {id:'nannarella',c:'L',k:W,n:'Nannarella',la:38.7136,lo:-9.1497,d:'Tiny Roman-style gelateria near São Bento, served with a spatula. Expect a short queue.',f:'The owner is from Rome and makes everything fresh each day.',sweet:'Try the panna (cream) topping for him. Ask for a taste first: "Posso provar?"'},
 {id:'manteigaria',c:'L',k:W,n:'Manteigaria (Chiado)',la:38.7108,lo:-9.1440,d:'Many locals\' favourite pastel de nata, warm from the oven. A bell rings when a fresh batch comes out!',f:'The custard tarts are baked in front of you all day.',sweet:'Eat it warm with cinnamon and powdered sugar on top.'},
 {id:'jeronimos',c:'L',k:S,n:'Jerónimos Monastery (Belém)',la:38.6979,lo:-9.2068,d:'Lacy stone cloister, a UNESCO site. Closed Mondays. Tram 15 from Praça do Comércio, about 25 min.',f:'It was paid for with the "pepper tax" on spices from Vasco da Gama\'s route to India.'},
 {id:'torre',c:'L',k:S,n:'Belém Tower',la:38.6916,lo:-9.2160,d:'A little fortress on the river, the starting point for explorers.',f:'Look for the stone rhinoceros on the wall: one of Europe\'s first rhino carvings, from 1515.'},
 {id:'nata',c:'L',k:F,n:'Pastéis de Belém',la:38.6975,lo:-9.2032,d:'The original custard tart bakery, since 1837.',f:'Legend says only a handful of master bakers know the recipe, which is kept in a locked room.',keto:'Pure sugar and pastry. Share one bite for the story, or skip and admire.'},
 {id:'saodebento',c:'L',k:F,n:'Café de São Bento',q:'Café de São Bento, Rua de São Bento 212, Lisboa',la:38.7128,lo:-9.1532,d:'Clubby red room famous for one thing: steak in a creamy mustard sauce. Book ahead for dinner.',f:'Politicians from the parliament next door have argued over these steaks for decades.',keto:'Ask: "Bife com salada, sem batatas" (steak with salad, no fries). The sauce is cream-based, so it\'s keto friendly.'},
 {id:'bifanas',c:'L',k:F,n:'As Bifanas do Afonso',la:38.7110,lo:-9.1361,q:'As Bifanas do Afonso, Rua da Madalena 146, Lisboa',d:'Tiny standing-room counter famous for its bifana: thin pork slices simmered in garlic and white wine. Cash only, usually a short queue.',f:'Locals say the secret is the sauce, which simmers all day and is never thrown away.'},
 {id:'saladecorte',c:'L',k:F,n:'Sala de Corte',la:38.7074,lo:-9.1468,q:'Sala de Corte, Rua da Ribeira Nova 28, Lisboa',d:'Small steakhouse with dry-aged beef cooked in a charcoal oven, next to Time Out Market. Book ahead.',f:'It is a tiny room, so booking ahead really matters.',keto:'Steak plus grilled vegetables or salad. Skip the bread basket ("couvert").'},
 {id:'bonjardim',c:'L',k:F,n:'Bonjardim (Rei dos Frangos)',la:38.7153,lo:-9.1408,d:'Classic, cheap and cheerful piri-piri chicken near Restauradores.',f:'Piri-piri chilli came to Portugal from Africa; Portuguese sailors spread it around the world.',keto:'"Meio frango com salada, sem batatas". Ask for the piri-piri oil on the side.'},
 {id:'zecornos',c:'L',k:F,n:'Zé dos Cornos',q:'Zé dos Cornos, Beco dos Surradores 5, Lisboa',la:38.7152,lo:-9.1350,d:'Tiny, beloved Mouraria tasca for grilled meat at lunch. Expect to share tables.',f:'The name means "Joe of the Horns". Just go with it.',keto:'Grilled pork ribs or beef with salad. Lunch only, arrive by 12:30.'},
 {id:'trindade',c:'L',k:F,n:'Cervejaria Trindade',la:38.7125,lo:-9.1420,d:'Beer hall from 1836 inside an old convent, covered in tiles.',f:'The building was a convent before it became Lisbon\'s oldest beer hall; look for the tiled walls.',keto:'"Bife à Trindade" (steak with egg). Ask for salad instead of chips; dry wine instead of beer.'},
 {id:'timeout',c:'L',k:F,n:'Time Out Market',la:38.7068,lo:-9.1458,d:'Food hall with dozens of stalls, good when you each want something different.',f:'It has been Lisbon\'s main fresh market, Mercado da Ribeira, since 1882.',keto:'Look for steak, chicken or charcuterie stalls. Easy to dodge the fish.'},
 // Porto
 {id:'saobento',c:'P',k:S,n:'São Bento Station',la:41.1456,lo:-8.6107,d:'Step inside the hall for walls of blue tiles showing battles and village life.',f:'About 20,000 azulejo tiles, painted by Jorge Colaço between 1905 and 1916.'},
 {id:'lello',c:'P',k:S,n:'Livraria Lello',la:41.1469,lo:-8.6149,d:'Fairy-tale bookshop with a red curving staircase. Entry needs a paid ticket, booked online; the price counts toward a book.',f:'J.K. Rowling taught English in Porto in the early 1990s. Fans link Lello to Hogwarts, though she says she never went in.'},
 {id:'clerigos',c:'P',k:S,n:'Clérigos Tower',la:41.1458,lo:-8.6140,d:'Baroque tower with 240 steps to the top. Paid entry.',f:'For years it was the tallest building in Portugal, and ships used it as a landmark.'},
 {id:'sep',c:'P',k:S,n:'Porto Cathedral (Sé)',la:41.1428,lo:-8.6112,d:'Fortress cathedral with a tiled cloister and a free view over the rooftops.',f:'Prince Henry the Navigator\'s parents married here in 1387.'},
 {id:'ribeira',c:'P',k:S,n:'Ribeira riverfront',la:41.1406,lo:-8.6133,d:'Colourful houses stacked over the Douro, with the old rabelo boats moored below.',f:'Porto people are nicknamed "tripeiros", tripe eaters, because they gave all their meat to Henry\'s ships in 1415 and kept the tripe.'},
 {id:'ponte',c:'P',k:V,n:'Luís I Bridge (top deck)',la:41.1399,lo:-8.6094,d:'Walk the upper deck beside the metro for the best Porto view. Windy, bring a scarf.',f:'Designed by Théophile Seyrig, Gustave Eiffel\'s former partner. It opened in 1886.'},
 {id:'morro',c:'P',k:V,n:'Jardim do Morro',la:41.1373,lo:-8.6093,d:'Hilltop garden in Gaia. Everyone gathers here for sunset over Porto.',f:'The monastery above, Serra do Pilar, is UNESCO-listed and was a fortress during a civil war in 1832.'},
 {id:'cellars',c:'P',k:F,n:'Port cellars, Vila Nova de Gaia',la:41.1368,lo:-8.6135,d:'Taylor\'s, Graham\'s, Sandeman and more offer tours and tastings. Book a time slot.',f:'Port is wine with grape brandy added mid-fermentation, which stops it and keeps it sweet and strong.',keto:'All port is sweet. Small sips; ask for a dry white port ("branco seco") or a Douro red table wine instead.'},
 {id:'bolhao',c:'P',k:F,n:'Mercado do Bolhão',la:41.1497,lo:-8.6058,d:'Restored 1914 market hall. Stalls of cheese, cured ham, olives and flowers.',f:'It reopened in 2022 after a five-year restoration, with the old traders back in their places.',keto:'Perfect keto picnic: "presunto" (cured ham), "queijo da Serra" (cheese), olives.'},
 {id:'almas',c:'P',k:S,n:'Capela das Almas',la:41.1494,lo:-8.6062,d:'Small chapel covered top to bottom in blue and white tiles, on shopping street Santa Catarina.',f:'The outside has almost 16,000 tiles showing the lives of saints.'},
 {id:'majestic',c:'P',k:S,n:'Majestic Café',la:41.1471,lo:-8.6064,d:'Belle-époque café from 1921 with mirrors and carved wood. Pricey, but worth a coffee.',f:'It is often listed among the most beautiful cafés in the world.'},
 {id:'brasao',c:'P',k:F,n:'Brasão Aliados',la:41.1491,lo:-8.6098,q:'Brasão Cervejaria Aliados, Rua Ramalho Ortigão 28, Porto',d:'Lively spot for steaks and Porto\'s famous francesinha.',f:'The francesinha ("little French girl") was invented in the 1950s by a returning emigrant inspired by the croque-monsieur.',keto:'Francesinha is bread-heavy. Go for "posta" (beef) or "picanha" with salad.'},
 {id:'avillezp',c:'P',k:F,n:'Cantinho do Avillez Porto',la:41.1438,lo:-8.6131,d:'Relaxed restaurant by chef José Avillez (the Encanto chef), modern Portuguese plates.',f:'Avillez trained with Ferran Adrià at the legendary elBulli.',keto:'Meat dishes are on the menu; ask for vegetables instead of rice or potatoes.'},
 {id:'manteigariap',c:'P',k:W,n:'Manteigaria (Porto)',la:41.1486,lo:-8.6062,d:'The Porto branch of the famous custard-tart bakery, a short walk from your hotel.',f:'The bell rings here too when fresh tarts come out.',sweet:'A warm nata for him with his morning coffee.'},
 {id:'confbolhao',c:'P',k:W,n:'Confeitaria do Bolhão',la:41.1493,lo:-8.6070,d:'Historic pastry shop from 1896 by the market. Glass cases of traditional Porto sweets.',f:'It is one of the oldest pastry shops in Porto.',sweet:'For him: try a "pão de ló" (airy sponge) or a "jesuíta" (puff pastry with icing).'},
 {id:'campanha',c:'P',k:M,n:'Porto Campanhã station',la:41.1488,lo:-8.5855,d:'Where the train from Lisbon arrives. Taxi to the centre about 10 minutes.',f:'Porto\'s metro and trains meet here; the old city station São Bento is one stop away.'}
];
const CITY = { L: { n: 'Lisbon', la: 38.7110, lo: -9.1390, z: 15, wx: [38.71, -9.14] }, P: { n: 'Porto', la: 41.1440, lo: -8.6110, z: 15, wx: [41.15, -8.61] } };

const PH = [
 ['Olá','oh-LAH','Hello'],['Bom dia','bon DEE-ah','Good morning'],['Boa tarde','BOH-ah TAR-d','Good afternoon'],['Boa noite','BOH-ah NOYT','Good evening'],
 ['Obrigado / Obrigada','oh-bree-GAH-doo / -dah','Thank you (men say -o, women -a)'],['Por favor','poor fa-VOR','Please'],['Desculpe','desh-KOOLP','Excuse me / sorry'],
 ['Fala inglês?','FAH-la een-GLESH','Do you speak English?'],['Quanto custa?','KWAN-too KOOSH-ta','How much is it?'],['Onde fica…?','ON-d FEE-ka','Where is…?'],
 ['A conta, por favor','a KON-ta poor fa-VOR','The bill, please'],['Sem pão, obrigado','sayn POWN','No bread, thanks'],['Sem batatas, com salada','sayn ba-TA-tash, kon sa-LAH-da','No potatoes, with salad'],
 ['Sem açúcar','sayn a-SOO-kar','No sugar'],['Sem peixe nem marisco','sayn PAYSH nayn ma-REESH-koo','No fish or seafood'],['Carne grelhada','KAR-n greh-LYAH-da','Grilled meat'],
 ['Um café','oon ka-FEH','An espresso'],['Água sem gás','AH-gwa sayn GASH','Still water'],['Saúde!','sa-OOD','Cheers!'],['Que lindo!','k LEEN-doo','How beautiful!'],
 ['Até logo','a-TEH LOH-goo','See you later'],['Não percebo','nown per-SEH-boo','I don\'t understand'],['Casa de banho','KA-za d BAN-yoo','Toilet'],['Farmácia','far-MA-see-a','Pharmacy']
];
const QUIZ = [
 ['Which number is Lisbon\'s famous yellow tram?',['12','28','15','42'],1,'Tram 28 rattles through Graça, Alfama and Chiado.'],
 ['On which day did the great 1755 earthquake strike Lisbon?',['New Year\'s Day','Easter Sunday','All Saints\' Day','Christmas Eve'],2,'1 November 1755. An earthquake, a tsunami and fires followed.'],
 ['Who first made pastéis de nata?',['Bakers for the king','Monks of Jerónimos','Sailors','A French chef'],1,'Monks used egg yolks left over from starching their habits with egg whites.'],
 ['The Luís I Bridge in Porto was designed by a partner of…',['Gustave Eiffel','Antoni Gaudí','Leonardo da Vinci','Le Corbusier'],0,'Théophile Seyrig had worked with Eiffel.'],
 ['Portugal got its name from which city?',['Lisbon','Coimbra','Porto','Braga'],2,'The Roman settlement Portus Cale gave "Portugal".'],
 ['What is added to port wine to make it strong and sweet?',['Sugar syrup','Grape brandy','Honey','Rum'],1,'Brandy (aguardente) stops fermentation and keeps the grape sugar.'],
 ['"Azulejo" (tile) comes from an Arabic word meaning…',['Blue','Polished stone','Sky','Water'],1,'Az-zulayj, "small polished stone". Not from "azul"!'],
 ['Which country is Portugal\'s oldest ally?',['Spain','France','England','Brazil'],2,'The Treaty of Windsor, 1386, is the oldest alliance still in force.'],
 ['J.K. Rowling lived in Porto in the early 1990s. What did she do there?',['Waitress','Taught English','Bookseller','Journalist'],1,'She started Harry Potter while teaching English in Porto.'],
 ['Fado means…',['Song','Fate','Night','Love'],1,'From Latin "fatum". Fado songs are about longing, called "saudade".'],
 ['How many tiles cover São Bento station\'s hall?',['About 2,000','About 20,000','About 200,000','About 500'],1,'About 20,000, painted over 11 years.'],
 ['Ginjinha, the shot sold by Rossio, is made from…',['Sour cherries','Figs','Oranges','Almonds'],0,'Ginja berries, a kind of sour cherry. Very sugary: keto skip!'],
 ['How do you say "thank you" if you are a woman?',['Obrigado','Obrigada','Gracias','Merci'],1,'It agrees with the speaker, not the listener.'],
 ['The wave pattern of Rossio\'s cobbles inspired a promenade in…',['Barcelona','Rio de Janeiro','Miami','Tel Aviv'],1,'Copacabana\'s famous pavement copies "Mar Largo".'],
 ['What is "saudade"?',['A dessert','A longing for something absent','A dance','A wine'],1,'The feeling at the heart of fado, said to have no exact translation.']
];

/* ---------- day suggestions, by day of the stay in each city ---------- */
// [startHour, endHour, title, text, pins, word]
const PLAN = {
 L: [
  [[19.5,23.9,'First evening stroll','Walk down Rua Augusta under the Christmas lights to the river at Praça do Comércio. For an easy keto dinner nearby: piri-piri chicken at Bonjardim.',['comercio','arco','bonjardim'],0]],
  [[8,10.25,'Today at a glance','Castle, Alfama, light lunch, Rossio, then the Oceanário at 16:00 and steak at 20:00. Skipping today: Tram 28 (long queues), Carmo and Chiado (Friday) and Belém (Friday). Book the castle ticket online to skip the queue, or just take a Bolt there and buy it at the gate.',['castelo'],1],
   [10.25,11.75,'Castelo de São Jorge','Take a Bolt up: the hill is very steep. Medieval walls, towers, gardens, peacocks and the best view in Lisbon. Open 09:00 to 18:00.',['castelo'],19],
   [11.75,12.25,'Miradouro das Portas do Sol','Walk down from the castle to this viewpoint over Alfama. Sit outside with a coffee: "um café, sem açúcar".',['portasol'],13],
   [12.25,12.5,'Miradouro de Santa Luzia','Just two minutes further down: blue tiles, a romantic terrace and river views.',['luzia'],19],
   [12.5,13.25,'Wander through Alfama','Head towards Largo de São Miguel through the alleys and stairs. Don\'t follow the map too closely, getting a little lost is the fun. The cobbles are slippery, so go slowly. Love a street? Linger, and shorten Rossio.',['alfama'],19],
   [13.25,13.75,'Sé de Lisboa','Lisbon\'s cathedral from 1147. Go inside if you like, or admire it as the yellow trams pass.',['se'],19],
   [13.75,14.25,'Light lunch: As Bifanas do Afonso','The famous pork bifana. Keto: ask for the pork without the bread ("sem pão"), with mustard or piri-piri. Bring cash. Keep it light, steak tonight!',['bifanas'],11],
   [14.25,15,'Rossio and Baixa','Praça da Figueira, Rossio and the walking streets. No sweet stops today: skip the pastel de nata, and the ginjinha (cherry liqueur) is very sugary too.',['rossio','comercio'],13],
   [15,16,'Hotel break, then the Oceanário','Rest at Pestana. Order a Bolt at 15:15 to 15:20 to the Oceanário (about 21 min) for your 16:00 entry. Have the tickets ready on your phone.',['@stayL','oceanario'],5],
   [16,18,'Oceanário de Lisboa','Your entry is at 16:00. Start at the big central tank. It is flat inside, with benches by the windows.',['oceanario'],19],
   [18,19.5,'Riverside walk, then hotel','An easy, flat stroll along the river at Parque das Nações, then a Bolt back to the hotel to change for dinner.',['nacoes','@stayL'],19],
   [19.5,22.5,'Steak night at Sala de Corte','Table at 20:00. Dry-aged steak with grilled vegetables or salad. About 6 min from the hotel.',['saladecorte'],15]],
  [[8,10,'Sintra tour day','Your tour handles the transport today. Wear comfy shoes and a warm layer: Sintra is cooler and damper than Lisbon.',['pena'],19],
   [10,15,'Pena Palace and Sintra','The paths up to Pena are steep, so use the park shuttle if offered. Keto lunch tip: grilled meat with salad, "sem batatas".',['pena','regaleira'],19],
   [16,18.5,'Rest before the fado','Back at the hotel, put your feet up. Fado tonight!',[],3],
   [18.5,20.5,'Eat before the show','The fado show only includes a glass of port, no dinner, so eat first nearby.',['@food'],12]],
  [[9.3,12.5,'Chiado and Bairro Alto','Coffee at A Brasileira with Pessoa, Carmo ruins, then up to São Pedro de Alcântara.',['brasileira','carmo','spedro'],16],
   [12.5,14.5,'Lunch in a tiled beer hall','Cervejaria Trindade: "Bife à Trindade", salad instead of chips.',['trindade'],11],
   [14.5,17,'Shop and stroll','Rua Augusta and Chiado shops.',['comercio'],8],
   [17.5,19.5,'Pack before dinner','Late dinner tonight, and the train from Oriente leaves tomorrow at 10:09. Order the taxi for 9:15.',['oriente'],20]]
 ],
 P: [
  [[13.5,16.2,'First Porto afternoon','Drop bags, then São Bento station tiles, the Clérigos Tower and Livraria Lello (needs an online ticket).',['saobento','clerigos','lello'],0],
   [16.2,17.2,'Sunset over the Douro','Sun sets around 17:05. Walk the top deck of the Luís I bridge to Jardim do Morro.',['ponte','morro'],19],
   [19,22.5,'Dinner','Portuguese dinner starts around 20:00. Keto-friendly spots near you are on the map.',['@food'],10]],
  [[9.3,12.5,'Ribeira and the cathedral','Cathedral terrace, then down the stairs to Ribeira.',['sep','ribeira','ponte'],19],
   [12.5,14.3,'Lunch','Cantinho do Avillez Porto, close to Ribeira.',['avillezp'],12],
   [14.3,16.3,'Port tasting in Gaia','Cross the lower deck to the cellars for a tour. Keto tip: small sips, or dry white port.',['cellars'],18],
   [16.3,17.2,'Sunset at Jardim do Morro','The best sunset spot in Porto, right above the cellars.',['morro','ponte'],19],
   [17.2,18.3,'Spa hour','Relax at the hotel spa before dinner.',[],3],
   [18.3,22,'Dinner at Brasão Aliados','A good steak with salad. Skip the francesinha: it is a bread sandwich.',['brasao'],15]],
  [[8.5,11.5,'Last morning','Mercado do Bolhão for cheese and ham, the tiled Capela das Almas, coffee at the Majestic.',['bolhao','almas','majestic'],16],
   [11.5,15.5,'Last lunch, then head off','Your flight is at 20:45. Have a relaxed lunch, then leave for the airport by about 17:00.',['@food'],12]]
 ]
};
const GENERIC = [
 [7,9.3,'Breakfast, keto style','"Ovos mexidos" (scrambled eggs), "presunto" (cured ham), "queijo" (cheese). The pastries are the hard part!',[],1],
 [12.5,14.5,'Lunch time','Here are keto-friendly spots near you. Say "sem batatas, com salada".',['@food'],12],
 [19,22,'Dinner time','Portuguese dinner starts late, around 20:00. Ask for no "couvert" (bread, butter and olives) if you won\'t eat it; it\'s charged.',['@food'],10],
 [22.5,26,'Boa noite','Lisbon and Porto are safe at night, but keep phones zipped in busy spots.',[],3]
];

/* ---------- state ---------- */
let sim = null, here = null, follow = false, cityView = null;
const now = () => sim ?? Date.now();
const stamps = new Set(store.get('stamps', []));
const nearSeen = store.get('near', {});
const T0 = () => { const e = (TRIP?.events || []).find(e => e.id === 'arrive'); return ts(e?.at) ?? Date.UTC(2026, 11, 8, 17, 50); };
const trainT = () => evs().find(e => e.id === 'train')?.t ?? Date.UTC(2026, 11, 12, 10, 9);
const endT = () => evs().find(e => e.id === 'flight')?.t ?? Date.UTC(2026, 11, 14, 23, 0);

const gps = () => sim == null ? here : null;
function cityAt(t) {
  const here = gps();
  if (here) { const dl = dist(here, CITY.L), dp = dist(here, CITY.P); if (Math.min(dl, dp) < 40000) return dl < dp ? 'L' : 'P'; }
  return t >= trainT() + 3 * 36e5 ? 'P' : 'L';
}
function dist(a, b) { const R = 6371000, r = Math.PI / 180, dLa = (b.la - a.la) * r, dLo = (b.lo - a.lo) * r; const x = Math.sin(dLa / 2) ** 2 + Math.cos(a.la * r) * Math.cos(b.la * r) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); }
function stayFor(c) { return stays().find(s => s.city === c); }
function refPoint(c) { const here = gps(); return here && cityAt(now()) === c ? here : (stayFor(c) || CITY[c]); }
function walk(p, c) { const m = dist(refPoint(c), p); const min = Math.max(1, Math.round(m * 1.3 / 75)); return { m, txt: min > 35 ? (m / 1000).toFixed(1) + ' km, take a taxi or tram' : min + ' min walk' + (gps() ? '' : ' from hotel') }; }
const dayStart = t => { const d = new Date(t); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()); };
const hourOf = t => { const d = new Date(t); return d.getUTCHours() + d.getUTCMinutes() / 60; };
const fmtT = t => { const d = new Date(t); return pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes()); };
const DOW = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'], MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const fmtD = t => { const d = new Date(t); return DOW[d.getUTCDay()] + ' ' + d.getUTCDate() + ' ' + MON[d.getUTCMonth()]; };
const mins = ms => { const m = Math.round(ms / 6e4); return m >= 120 ? Math.round(m / 60) + ' h' : m + ' min'; };

/* ---------- what to show right now ---------- */
function cards() {
  const t = now(), out = [], c = cityAt(t), h = hourOf(t), here = gps();
  // 1. proximity
  if (here) {
    POIS.filter(p => dist(here, p) < 170).sort((a, b) => dist(here, a) - dist(here, b)).slice(0, 2).forEach(p => {
      out.push({ cls: 'near', tag: 'You\'re right here!', ti: p.n, tx: p.f, pins: [p.id], stamp: p.id });
    });
  }
  // 2. events
  for (const e of evs()) {
    if (!e.t) continue;
    const dt = e.t - t;
    const pl = e.la ? { la: e.la, lo: e.lo } : null;
    const w = pl ? walk(pl, c).txt : '';
    if (e.id === 'arrive' && dt <= 0 && dt > -3 * 36e5) out.push({ cls: 'urgent', tag: 'Welcome!', ti: 'Bem-vindos a Lisboa!', tx: 'From the airport: taxi or Uber to Baixa takes 20 to 30 min (about €15 to €25). The metro (red line, then green to Baixa-Chiado) is cheaper but has stairs with luggage. Hotel: ' + (stayFor('L')?.name || 'your hotel') + '.', pins: ['@stayL'], w: 0 });
    else if (e.id === 'train') {
      if (dt > 0 && dt < 3.2 * 36e5) out.push({ cls: 'urgent', tag: 'Train in ' + mins(dt), ti: e.ti + ' at ' + fmtT(e.t), tx: (e.place || '') + '. Check out and take a taxi by 9:15 (15 to 20 min to Oriente). Be there 20 min early and find your "carruagem" (carriage) and "lugar" (seat) on the ticket.', pins: ['oriente'], ev: e, w: 22 });
      else if (dt <= 0 && dt > -3 * 36e5) out.push({ tag: 'On the train', ti: 'About 3 hours to Porto', tx: 'Perfect time for the trivia quiz and the memory game in Play. You arrive at Porto Campanhã; a taxi to the hotel takes about 10 min.', pins: ['campanha'], w: 21, play: 1 });
      else if (dt <= -3 * 36e5 && dt > -6 * 36e5) out.push({ cls: 'urgent', tag: 'Arrived', ti: 'Olá Porto!', tx: 'Taxi from Campanhã to ' + (stayFor('P')?.name || 'the hotel') + ' is about 10 min.', pins: ['@stayP'], w: 0 });
    } else if (e.id === 'flight') {
      if (dt > 0 && dt < 9 * 36e5) out.push({ cls: 'urgent', tag: 'Flight in ' + mins(dt), ti: e.ti + ' at ' + fmtT(e.t), tx: 'Be at Porto airport about 3 hours early for Israel flights, so leave the hotel by 17:00. Taxi takes 20 to 30 min, or metro line E (violet) from Trindade, about 35 min.', pins: [], ev: e, w: 20 });
    } else if (e.id !== 'arrive') {
      if (dt > 0 && dt <= 45 * 6e4) out.push({ cls: 'urgent', tag: 'Leave in ' + mins(Math.max(0, dt - 15 * 6e4)), ti: e.ti + ' at ' + fmtT(e.t), tx: (e.place || '') + '. ' + w + '. ' + (e.tip || ''), pins: ['@ev:' + e.id], ev: e, w: e.word ?? 15 });
      else if (dt > 0 && dt < 10 * 36e5 && dayStart(e.t) === dayStart(t)) out.push({ cls: 'urgent', tag: 'Tonight', ti: e.ti + ' at ' + fmtT(e.t), tx: (e.note || '') + ' ' + w + '.', pins: ['@ev:' + e.id], ev: e, w: e.word ?? 15 });
      else if (dt <= 0 && -dt < (e.dur || 90) * 6e4) out.push({ cls: 'urgent', tag: 'Happening now', ti: e.ti, tx: e.during || 'Enjoy!', pins: ['@ev:' + e.id], ev: e, w: e.word ?? 18 });
    }
  }
  // 3. before / after trip
  if (t < T0() && dayStart(t) === dayStart(T0())) { out.push({ cls: 'urgent', tag: 'Travel day', ti: 'You land at ' + fmtT(T0()), tx: 'Boa viagem! Keep the hotel name handy: ' + (stayFor('L')?.name || 'your hotel') + '. Download the offline map area in Google Maps before you fly.', pins: ['@stayL'], w: 21 }); out.push({ tag: 'On the plane', ti: 'Warm up your Portuguese', tx: 'Try the Word match game, or learn the five words that matter most: olá, obrigado/a, por favor, a conta, sem pão.', pins: [], w: 4, play: 1 }); return out; }
  if (t < T0()) {
    const d = Math.ceil((T0() - t) / 864e5);
    out.push({ tag: 'Countdown', ti: d + (d === 1 ? ' day' : ' days') + ' to Lisbon!', tx: 'Pack comfy shoes with grip (hills and shiny cobbles), a light rain jacket and layers: about 15°C by day, 8°C at night. Sockets are type F: Israeli 2-pin plugs fit, 3-pin ones need an adapter.', pins: [], w: 0 });
    out.push({ tag: 'Try it now', ti: 'Preview your trip', tx: 'Open Plan and drag the time slider to see what will pop up on each day.', pins: [], w: 20, plan: 1 });
    out.push({ tag: 'Practice', ti: 'Learn 5 words before you fly', tx: 'Olá, obrigado/a, por favor, a conta, sem pão. Tap the speaker to hear them.', pins: [], w: 4 });
    return out;
  }
  if (t > endT() + 2 * 36e5) { out.push({ tag: 'Até breve!', ti: 'Welcome home', tx: 'You collected ' + stamps.size + ' stamps. Portugal will miss you.', pins: [], w: 20 }); return out; }
  // 4. today's plan
  const startDay = c === 'P' ? dayStart(trainT()) : dayStart(T0());
  const idx = Math.round((dayStart(t) - startDay) / 864e5);
  const plan = (PLAN[c][idx] || []).filter(p => h >= p[0] && h < p[1]);
  for (const p of plan) out.push({ tag: fmtD(t) + ' idea', ti: p[2], tx: p[3], pins: p[4], w: p[5] });
  // 5. sunset & meals
  const sunset = c === 'L' ? 17.25 : 17.1;
  if (h >= sunset - .8 && h < sunset + .1 && !plan.some(p => /unset/.test(p[2]))) {
    const v = POIS.filter(p => p.c === c && p.k === V).sort((a, b) => dist(refPoint(c), a) - dist(refPoint(c), b))[0];
    out.push({ tag: 'Sunset in ' + mins((sunset - h) * 36e5), ti: 'Golden hour', tx: 'Nearest viewpoint: ' + v.n + ', ' + walk(v, c).txt + '.', pins: [v.id], w: 19 });
  }
  for (const g of GENERIC) if (h >= g[0] && h < g[1] && !plan.length && !out.some(o => o.cls === 'urgent' || o.ev || o.play)) out.push({ tag: 'Right now', ti: g[2], tx: g[3], pins: g[4], w: g[5] });
  if (!out.length) out.push({ tag: 'Explore', ti: 'What\'s around you', tx: 'Tap any pin for its story. Blue are sights, green keto-friendly food (no fish), orange viewpoints, pink sweet treats.', pins: [], w: 19 });
  return out;
}
function resolvePins(list, c) {
  const ids = [];
  for (const p of list || []) {
    if (p === '@food') POIS.filter(x => x.c === c && x.k === F && x.keto).sort((a, b) => dist(refPoint(c), a) - dist(refPoint(c), b)).slice(0, 3).forEach(x => ids.push(x.id));
    else if (p === '@stayL') ids.push('stay-L'); else if (p === '@stayP') ids.push('stay-P');
    else if (p.startsWith('@ev:')) ids.push('ev-' + p.slice(4));
    else ids.push(p);
  }
  return ids;
}


/* ---------- photos (Wikipedia search term), menus, prices, booking ---------- */
const EX = {
 comercio:{img:'c:Praça do Comércio Lisboa'}, arco:{img:'w:Rua Augusta Arch'}, justa:{img:'w:Santa Justa Lift'}, rossio:{img:'w:Rossio'},
 carmo:{img:'w:Carmo Convent'}, se:{img:'w:Lisbon Cathedral'}, castelo:{img:'w:São Jorge Castle'}, luzia:{img:'c:Miradouro de Santa Luzia'}, portasol:{img:'c:Miradouro das Portas do Sol'}, oceanario:{img:'w:Lisbon Oceanarium'}, nacoes:{img:'w:Parque das Nações'},
 bifanas:{img:'w:Bifana',cap:'Bifana',price:'€ · about €3 to €5 a person, cash only',menu:[['Bifana (pork in garlic and wine)','ask for it "sem pão" for keto'],['Add mustard or piri-piri','free']]},
 graca:{img:'c:Miradouro da Senhora do Monte'}, spedro:{img:'c:Miradouro de São Pedro de Alcântara'}, brasileira:{img:'w:A Brasileira'},
 tram28:{img:'c:Lisbon tram 28'}, alfama:{img:'w:Alfama'}, fadomuseum:{img:'w:Fado Museum'}, oriente:{img:'c:Estação do Oriente Calatrava'},
 jeronimos:{img:'w:Jerónimos Monastery'}, torre:{img:'w:Belém Tower'}, nata:{img:'w:Pastéis de Belém',price:'€',menu:[['Pastel de Belém (custard tart)','about €1.50']]},
 saodebento:{img:'w:Steak',cap:'Dish photo',price:'€€€ · about €35 to €45 a person',menu:[['Bife à Café de São Bento (steak in cream and mustard sauce)','signature'],['Steak tartare or carpaccio','starter'],['Prego (steak roll), skip the bread','light option']],book:'https://cafesaobento.com',hours:'Lunch Mon to Fri, dinner every day from 19:00 until late'},
 saladecorte:{img:'w:Steak',cap:'Dish photo',price:'€€€ · about €40 to €60 a person',menu:[['Dry-aged rib-eye or T-bone, charcoal oven','signature'],['Grilled vegetables or salad','side'],['Oxtail','house favourite']],book:'https://saladecorte.pt',hours:'Lunch and dinner every day'},
 bonjardim:{img:'c:Frango piri-piri',cap:'Piri-piri chicken',price:'€ · about €12 to €18 a person',menu:[['Frango assado piri-piri (half chicken)','signature'],['Mixed salad','side'],['Grilled pork or steak','options']],phone:'+351 21 342 7424',hours:'Every day 12:00 to 23:00. No booking, just walk in.'},
 zecornos:{img:'w:Churrasco',cap:'Grilled meat',price:'€ · about €12 to €18 a person',menu:[['Entrecosto ("piano" pork ribs)','best-seller'],['Grilled steak or pork chop','with salad']],phone:'+351 21 886 9641',hours:'Lunch Mon to Sat; dinner Thu to Sat. Walk-in, arrive early.'},
 trindade:{img:'c:Cervejaria Trindade',price:'€€ · about €25 to €35 a person',menu:[['Bife à Trindade (steak with egg and sauce)','signature'],['Presunto (cured ham)','starter'],['Salad instead of chips','ask for it']],book:'https://www.cervejariatrindade.pt/en/',phone:'+351 213 423 506',hours:'Every day from noon until midnight (1:00 Fri and Sat)'},
 timeout:{img:'c:Mercado da Ribeira Time Out',price:'€€ · stalls about €10 to €20 a dish',menu:[['Steak, grilled chicken and charcuterie stalls','pick and mix'],['Santini ice cream stall','for him']],hours:'Every day, roughly 10:00 to midnight'},
 pena:{img:'w:Pena Palace'}, regaleira:{img:'w:Quinta da Regaleira'}, piriquita:{img:'c:Piriquita Sintra'},
 santini:{img:'w:Gelato',cap:'Photo of gelato',price:'€ · about €3 to €5'}, nannarella:{img:'w:Gelato',cap:'Photo of gelato',price:'€ · about €3 to €5'},
 manteigaria:{img:'c:Manteigaria pastel de nata',price:'€ · about €1.50 a tart'},
 saobento:{img:'w:São Bento railway station'}, lello:{img:'w:Livraria Lello'}, clerigos:{img:'w:Clérigos Church'}, sep:{img:'w:Porto Cathedral'},
 ribeira:{img:'c:Cais da Ribeira Porto'}, ponte:{img:'w:Dom Luís I Bridge'}, morro:{img:'c:Jardim do Morro'}, cellars:{img:'c:Caves vinho do Porto Gaia',price:'€€ · tours and tastings about €20 to €40 a person'},
 bolhao:{img:'c:Mercado do Bolhão',price:'€ · ham, cheese and olives priced by weight'}, almas:{img:'c:Capela das Almas Porto'}, majestic:{img:'c:Café Majestic Porto',price:'€€ · coffee is pricey, about €5'},
 brasao:{img:'w:Francesinha',cap:'Dish photo: francesinha',price:'€€ · about €20 to €30 a person',menu:[['Lombo (sirloin) with Serra da Estrela cheese','keto pick'],['Picanha with salad','keto pick'],['Francesinha','for him, not keto']],phone:'+351 93 415 8672',hours:'Lunch and dinner every day'},
 avillezp:{img:'c:Cantinho do Avillez',price:'€€€ · about €35 to €50 a person',menu:[['Francesinha "Cantinho style"','for him'],['Meat dishes with vegetables','ask to swap rice or potatoes']],book:'https://www.cantinhodoavillez.pt/en/cantinho-do-avillez-porto/',phone:'+351 223 227 879',hours:'Every day 12:30 to 23:00'},
 manteigariap:{img:'w:Pastel de nata',price:'€ · about €1.50 a tart'}, confbolhao:{img:'c:Confeitaria do Bolhão',cap:'Photo of pão de ló',price:'€ · pastries about €1.50 to €3'},
 campanha:{img:'w:Porto-Campanhã railway station'}
};
const photoCache = store.get('photos2', {});
async function photoFor(term) {
  if (term in photoCache) return photoCache[term];
  try {
    const [kind, q] = [term.slice(0, 1), term.slice(2)];
    let src = null;
    if (kind === 'w') {
      const j = await (await fetch('https://en.wikipedia.org/w/api.php?action=query&titles=' + encodeURIComponent(q) + '&prop=pageimages&piprop=thumbnail&pithumbsize=900&redirects=1&format=json&origin=*')).json();
      src = Object.values(j?.query?.pages || {})[0]?.thumbnail?.source || null;
    } else {
      const j = await (await fetch('https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=' + encodeURIComponent(q + ' filetype:bitmap') + '&gsrlimit=1&prop=imageinfo&iiprop=url&iiurlwidth=900&format=json&origin=*')).json();
      src = Object.values(j?.query?.pages || {})[0]?.imageinfo?.[0]?.thumburl || null;
    }
    photoCache[term] = src && src.startsWith('https://') ? src : null; store.set('photos2', photoCache);
    return photoCache[term];
  } catch (e) { return null; }
}

/* ---------- map ---------- */
const hasL = typeof maplibregl !== 'undefined';
let map = null; const markers = {}; let meMk = null; let is3D = store.get('3d', true);
const GLYPH = {
 sight: '<svg viewBox="0 0 24 24"><path d="M12 2l2.9 6.3 6.9.7-5.1 4.6 1.4 6.8L12 17l-6.1 3.4 1.4-6.8L2.2 9l6.9-.7Z"/></svg>',
 food: '<svg viewBox="0 0 24 24"><path d="M7 2v8a2 2 0 0 1-1 1.7V22H4V11.7A2 2 0 0 1 3 10V2h1.5v6h1V2h1v6h1V2Zm9 0c2.2 0 4 2.7 4 6 0 2.2-.8 3.5-2 4.2V22h-2Z"/></svg>',
 view: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="5"/><path d="M11 1h2v4h-2zM11 19h2v4h-2zM1 11h4v2H1zM19 11h4v2h-4z"/></svg>',
 move: '<svg viewBox="0 0 24 24"><path d="M6 3h12a2 2 0 0 1 2 2v10a3 3 0 0 1-3 3l2 3h-2.5l-2-3h-5l-2 3H5l2-3a3 3 0 0 1-3-3V5a2 2 0 0 1 2-2Zm0 3v5h12V6Zm1.5 8a1.5 1.5 0 1 0 0 .01Zm9 0a1.5 1.5 0 1 0 0 .01Z"/></svg>',
 hotel: '<svg viewBox="0 0 24 24"><path d="M12 3 2 11h3v10h5v-6h4v6h5V11h3Z"/></svg>',
 event: '<svg viewBox="0 0 24 24"><path d="M9 3v11.3A3.5 3.5 0 1 0 11 17V8h7V3Z"/></svg>',
 sweet: '<svg viewBox="0 0 24 24"><path d="M7 10a5 5 0 0 1 10 0Zm-.5 1.5h11L12 23Z"/></svg>'
};
function allPlaces() {
  const list = POIS.slice();
  for (const s of stays()) list.push({ id: 'stay-' + s.city, c: s.city, k: 'hotel', n: s.name, la: s.la, lo: s.lo, d: 'Your home base. ' + (s.addr || ''), q: s.name + ', ' + (s.addr || '') });
  for (const e of evs()) if (e.la) list.push({ id: 'ev-' + e.id, c: e.city || 'L', k: 'event', n: e.ti, la: e.la, lo: e.lo, d: (e.place || '') + (e.t ? ' · ' + fmtD(e.t) + ' at ' + fmtT(e.t) : ''), f: e.note, q: e.q || e.place, ev: e });
  return list;
}
function initMap() {
  if (!hasL) { $('#map').innerHTML = '<p style="padding:120px 20px;text-align:center">Map could not load. Check your connection.</p>'; return; }
  map = new maplibregl.Map({ container: 'map', style: 'https://tiles.openfreemap.org/styles/liberty', center: [CITY.L.lo, CITY.L.la], zoom: 15, pitch: is3D ? 50 : 0, bearing: is3D ? -20 : 0, maxPitch: 75, attributionControl: { compact: true } });
  map.addControl(new maplibregl.NavigationControl({ visualizePitch: true, showZoom: false }), 'top-left');
  map.on('load', () => {
    try {
      map.addSource('dem', { type: 'raster-dem', tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'], encoding: 'terrarium', tileSize: 256, maxzoom: 14 });
      map.addLayer({ id: 'hills', type: 'hillshade', source: 'dem', paint: { 'hillshade-exaggeration': .5, 'hillshade-shadow-color': '#6B7A8A' } }, map.getStyle().layers.find(l => l.type === 'symbol')?.id);
    } catch (e) {}
  });
  for (const p of allPlaces()) {
    const el = document.createElement('div');
    el.className = 'pinw' + (stamps.has(p.id) ? ' got' : '') + (p.k === 'hotel' ? ' home' : '');
    if (p.k === 'hotel') el.dataset.label = 'Your hotel';
    el.innerHTML = '<div class="pin k-' + p.k + '">' + GLYPH[p.k] + '</div>';
    el.title = p.n;
    el.addEventListener('click', ev => { ev.stopPropagation(); openPlace(p.id); });
    markers[p.id] = { el, mk: new maplibregl.Marker({ element: el, anchor: 'bottom' }).setLngLat([p.lo, p.la]).addTo(map) };
  }
  map.on('click', e => { if (!e.originalEvent?.target?.closest?.('.pinw')) closeSheet(); });
  map.on('dragstart', () => { follow = false; $('#locate').classList.remove('on'); });
}
function toggle3D() {
  is3D = !is3D; store.set('3d', is3D); $('#d3').classList.toggle('on', is3D);
  if (!map) return;
  map.easeTo({ pitch: is3D ? 55 : 0, bearing: is3D ? -20 : 0, duration: 700 });
  toast(is3D ? '3D on: drag with two fingers to tilt and turn.' : 'Flat map, seen from above.');
}
function setHot(ids) {
  for (const [id, m] of Object.entries(markers)) m.el.classList.toggle('hot', ids.includes(id));
}
function showCity(c, fly) {
  cityView = c; $('#cityLbl').textContent = c === 'L' ? 'PORTO' : 'LISBOA';
  if (map && fly) map.flyTo({ center: [CITY[c].lo, CITY[c].la], zoom: CITY[c].z, duration: 900 });
}

/* ---------- GPS ---------- */
function startGPS() {
  if (!navigator.geolocation) { toast('This browser has no GPS access.'); return; }
  navigator.geolocation.watchPosition(pos => {
    const first = !here;
    here = { la: pos.coords.latitude, lo: pos.coords.longitude, acc: pos.coords.accuracy };
    if (map) {
      if (!meMk) { const el = document.createElement('div'); el.className = 'me'; meMk = new maplibregl.Marker({ element: el }).setLngLat([here.lo, here.la]).addTo(map); }
      else meMk.setLngLat([here.lo, here.la]);
      if (follow || first) map.easeTo({ center: [here.lo, here.la], zoom: Math.max(map.getZoom(), 16) });
    }
    checkNear(); refresh();
  }, err => { toast(err.code === 1 ? 'Location is off. Allow it in your browser settings to see your dot.' : 'Can\'t find you right now.'); follow = false; $('#locate').classList.remove('on'); }, { enableHighAccuracy: true, maximumAge: 15000, timeout: 20000 });
}
function checkNear() {
  const day = dayStart(Date.now());
  for (const p of POIS) if (dist(here, p) < 120 && nearSeen[p.id] !== day) {
    nearSeen[p.id] = day; store.set('near', nearSeen);
    toast('You\'re at ' + p.n + '! Tap it for a fun fact.');
    try { navigator.vibrate?.(120); } catch (e) {}
    break;
  }
}

/* ---------- card rendering ---------- */
const MASCOT = '<svg class="masc" viewBox="0 0 54 54" aria-hidden="true"><rect x="4" y="9" width="46" height="34" rx="9" fill="#E3C281" stroke="#2B3A4A" stroke-width="2"/><path d="M27 2v7M20 2h14" stroke="#2B3A4A" stroke-width="2"/><rect x="9" y="14" width="15" height="11" rx="3" fill="#E4ECF3" stroke="#2B3A4A" stroke-width="1.6"/><rect x="30" y="14" width="15" height="11" rx="3" fill="#E4ECF3" stroke="#2B3A4A" stroke-width="1.6"/><circle cx="16.5" cy="20" r="2.4" fill="#2B3A4A"/><circle cx="37.5" cy="20" r="2.4" fill="#2B3A4A"/><path d="M22 32q5 4 10 0" stroke="#2B3A4A" stroke-width="2" fill="none" stroke-linecap="round"/><circle cx="12" cy="31" r="2.5" fill="#E8A898"/><circle cx="42" cy="31" r="2.5" fill="#E8A898"/><rect x="4" y="36" width="46" height="4" fill="#B5523B"/><circle cx="15" cy="47" r="4" fill="#2B3A4A"/><circle cx="39" cy="47" r="4" fill="#2B3A4A"/></svg>';
const SPK = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 9h4l5-4v14l-5-4H4Z"/><path d="M16 8a5 5 0 0 1 0 8M18.5 5.5a8.5 8.5 0 0 1 0 13" stroke="currentColor" stroke-width="2" fill="none"/></svg>';
let lastKey = '';
function refresh() {
  const t = now(), c = cityAt(t);
  if (cityView == null) showCity(c, false);
  const list = cards();
  const key = JSON.stringify(list.map(x => x.ti + x.tag)) + c;
  // clock chip
  $('#clock').innerHTML = esc(CITY[c].n) + ' <small>' + esc(fmtD(t)) + '</small> ' + esc(fmtT(t));
  if (key === lastKey) return; lastKey = key;
  const hot = []; list.forEach(x => hot.push(...resolvePins(x.pins, c)));
  $('#cards').innerHTML = list.map((x, i) => {
    const ids = resolvePins(x.pins, c);
    const names = ids.map(id => allPlaces().find(p => p.id === id)).filter(Boolean);
    const w = x.w != null ? PH[x.w] : null;
    return '<article class="card ' + (x.cls || '') + '">' + MASCOT + '<div><div class="tag">' + esc(x.tag) + '</div><h3>' + esc(x.ti) + '</h3><p>' + esc(x.tx) + '</p>' +
      (names.length ? '<div class="row">' + names.map(p => '<button class="mini" data-open="' + esc(p.id) + '">' + esc(p.n) + '</button>').join('') + '</div>' : '') +
      (x.stamp && !stamps.has(x.stamp) ? '<div class="row"><button class="btn yel" data-stamp="' + esc(x.stamp) + '">Collect stamp</button></div>' : '') +
      (x.play ? '<div class="row"><button class="btn alt" data-tab="play">Play now</button></div>' : '') +
      (x.plan ? '<div class="row"><button class="btn alt" data-tab="plan">Open Plan</button></div>' : '') +
      (w ? '<div class="word"><span>Say it: <b>' + esc(w[0]) + '</b> · ' + esc(w[2]) + '</span><button class="say" data-say="' + esc(w[0]) + '" aria-label="Hear it">' + SPK + '</button></div>' : '') +
      '</div></article>';
  }).join('');
  $('#dots').innerHTML = list.length > 1 ? list.map((_, i) => '<i class="' + (i ? '' : 'on') + '"></i>').join('') : '';
  setHot(hot);
  $('#cards').scrollLeft = 0;
}
$('#cards').addEventListener('scroll', () => {
  const el = $('#cards'), n = el.children.length; if (!n) return;
  const i = Math.round(el.scrollLeft / (el.scrollWidth / n));
  [...$('#dots').children].forEach((d, j) => d.classList.toggle('on', i === j));
}, { passive: true });

/* ---------- place sheet ---------- */
function gmaps(p) { const q = encodeURIComponent(p.q || (p.n + ', ' + (p.c === 'P' ? 'Porto' : 'Lisboa') + ', Portugal')); return 'https://www.google.com/maps/dir/?api=1&destination=' + q + '&travelmode=walking'; }
function openPlace(id) {
  const p = allPlaces().find(x => x.id === id); if (!p) return;
  const x = EX[p.id] || {};
  const kinds = { sweet: 'Sweet treat for him', sight: 'Landmark', food: 'Keto-friendly food', view: 'Viewpoint', move: 'Getting around', hotel: 'Your hotel', event: 'Your booking' };
  const w = walk(p, p.c);
  const gq = encodeURIComponent(p.q || (p.n + ', ' + (p.c === 'P' ? 'Porto' : 'Lisboa')));
  $('#sheetIn').innerHTML = (x.img ? '<div class="photo" id="ph"></div>' : '') + '<div class="kind">' + esc(kinds[p.k]) + ' · ' + esc(w.txt) + '</div><h2>' + esc(p.n) + '</h2>' +
    (x.price ? '<div style="margin-top:6px"><span class="price">' + esc(x.price) + '</span></div>' : '') +
    '<p>' + esc(p.d) + '</p>' +
    (x.menu ? '<table class="menu">' + x.menu.map(m => '<tr><td>' + esc(m[0]) + '</td><td>' + esc(m[1]) + '</td></tr>').join('') + '</table>' : '') +
    (x.hours ? '<p class="note">' + esc(x.hours) + (x.phone ? ' · Phone ' + esc(x.phone) : '') + '</p>' : '') +
    (p.f ? '<div class="fact"><b>Fun fact</b><br>' + esc(p.f) + '</div>' : '') +
    (p.keto ? '<div class="keto"><b>Keto tip</b><br>' + esc(p.keto) + '</div>' : '') +
    (p.sweet ? '<div class="keto" style="background:color-mix(in srgb,#C2607F 14%,var(--card))"><b>Sweet tip</b><br>' + esc(p.sweet) + '</div>' : '') +
    '<div class="btns"><a class="btn" href="' + gmaps(p) + '" target="_blank" rel="noopener">Directions</a>' +
    (x.book ? '<a class="btn yel" href="' + esc(x.book) + '" target="_blank" rel="noopener">Book a table</a>' : '') +
    (x.phone ? '<a class="btn alt" href="tel:' + esc(x.phone.replace(/\s/g, '')) + '">Call</a>' : '') +
    ((p.k === 'food' || p.k === 'sweet') ? '<a class="btn alt" href="https://www.google.com/maps/search/?api=1&query=' + gq + '" target="_blank" rel="noopener">Photos and reviews</a>' : '') +
    (POIS.some(y => y.id === p.id) ? (stamps.has(p.id) ? '<span class="btn alt">Stamp collected</span>' : '<button class="btn alt" data-stamp="' + esc(p.id) + '">I\'m here! Collect stamp</button>') : '') +
    '<button class="btn alt" id="closeSheet">Close</button></div>' + ((p.k === 'food' || p.k === 'sweet') ? '<p class="note">Prices are approximate and December hours can change; check before you go.</p>' : '');
  $('#sheet').classList.add('open'); $('#sheet').scrollTop = 0;
  const tok = openPlace.tok = (openPlace.tok || 0) + 1;
  if (x.img) photoFor(x.img).then(src => { const ph = $('#ph'); if (!ph || tok !== openPlace.tok) return; if (src) { const im = new Image(); im.alt = p.n; im.src = src; im.onerror = () => ph.remove(); ph.append(im); const sm = document.createElement('small'); sm.textContent = (x.cap ? x.cap + ' · ' : '') + 'Wikimedia'; ph.append(sm); } else ph.remove(); });
  if (map) map.easeTo({ center: [p.lo, p.la], offset: [0, -Math.round(innerHeight * .25)], duration: 600 });
}
function closeSheet() { $('#sheet').classList.remove('open'); }

/* ---------- speech ---------- */
function say(text) {
  try {
    const u = new SpeechSynthesisUtterance(text.split(' / ')[0]);
    const v = speechSynthesis.getVoices().find(v => v.lang === 'pt-PT') || speechSynthesis.getVoices().find(v => v.lang.startsWith('pt'));
    if (v) u.voice = v; u.lang = v?.lang || 'pt-PT'; u.rate = .85;
    speechSynthesis.cancel(); speechSynthesis.speak(u);
  } catch (e) { toast('Sound isn\'t available on this phone.'); }
}
function toast(msg) { const el = $('#toast'); el.textContent = msg; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => el.hidden = true, 3800); }
function collect(id) {
  stamps.add(id); store.set('stamps', [...stamps]);
  markers[id]?.el.classList.add('got');
  toast('Stamp collected! ' + stamps.size + ' of ' + POIS.length + '.'); lastKey = ''; refresh();
  if ($('#sheet').classList.contains('open')) openPlace(id);
}

/* ---------- Plan panel ---------- */
function calLink(e) {
  const f = d => new Date(d).toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(e.ti) + '&dates=' + f(e.t) + '/' + f(e.t + (e.dur || 60) * 6e4) + '&location=' + encodeURIComponent(e.place || '');
}
function renderPlan() {
  const t = now(), start = dayStart(T0()), end = dayStart(endT());
  let h = '<h2>Your trip</h2><p class="sub">Your bookings in red, ideas in blue. Times are Portugal time, 2 hours behind Israel.</p>';
  h += '<div class="box"><h3>Preview a moment</h3><p class="note" style="margin:0 0 8px">See what will pop up on the map at any time of the trip.</p><input type="range" id="simR" min="0" max="' + Math.round((endT() + 2 * 36e5 - start - 7 * 36e5) / 18e5) + '" step="1" value="' + (sim ? Math.round((sim - start - 7 * 36e5) / 18e5) : 0) + '" aria-label="Trip time"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:6px"><b id="simL">' + (sim ? esc(fmtD(sim) + ' ' + fmtT(sim)) : 'Live time') + '</b><button class="btn alt" id="simGo">Show on map</button></div></div>';
  for (let d = start; d <= end; d += 864e5) {
    const c = d >= dayStart(trainT()) ? (d === dayStart(trainT()) ? 'L→P' : 'P') : 'L';
    const cc = c === 'L→P' ? 'P' : c;
    const startDay = cc === 'P' ? dayStart(trainT()) : start;
    const items = [];
    for (const e of evs()) if (e.t && dayStart(e.t) === d) items.push({ t: hourOf(e.t), ti: e.ti, tx: e.place || '', fix: 1, e });
    for (const p of PLAN[cc][Math.round((d - startDay) / 864e5)] || []) items.push({ t: p[0], ti: p[2], tx: p[3] });
    items.sort((a, b) => a.t - b.t);
    h += '<div class="day">' + esc(fmtD(d)) + '<small>' + (c === 'L' ? 'Lisbon' : c === 'P' ? 'Porto' : 'Lisbon to Porto') + '</small></div>';
    h += items.map(i => {
      const isNow = dayStart(t) === d && hourOf(t) >= i.t && hourOf(t) < i.t + 2;
      return '<div class="ev' + (i.fix ? ' fix' : '') + (isNow ? ' now' : '') + '"><div class="t">' + pad(Math.floor(i.t)) + ':' + pad(Math.round((i.t % 1) * 60)) + '</div><div><b>' + esc(i.ti) + '</b><span>' + esc(i.tx) + '</span>' +
        (i.e ? '<div class="btns" style="margin-top:6px"><a class="btn alt" style="min-height:36px;padding:6px 12px;font-size:14px" href="' + calLink(i.e) + '" target="_blank" rel="noopener">Add to Google Calendar</a></div>' : '') + '</div></div>';
    }).join('') || '<div class="ev"><div class="t">·</div><div><span>Free day</span></div></div>';
  }
  const fl = evs().find(e => e.id === 'flight');
  if (fl) h += '<div class="box" style="margin-top:16px"><h3>Flight time</h3><p class="note" style="margin:0 0 8px">Set your flight home so the app reminds you when to leave.</p><input type="time" id="flT" value="' + (fl.t ? fmtT(fl.t) : '') + '"></div>';
  if (!TRIP) h += '<div class="box"><h3>No trip loaded</h3><p>Open the personal link you were sent to load your bookings.</p></div>';
  h += '<p class="note">Reminders show inside the app while it\'s open. For phone alerts, add each booking to Google Calendar.</p>';
  $('#planIn').innerHTML = h;
  const r = $('#simR');
  r.oninput = () => { sim = start + 7 * 36e5 + (+r.value) * 18e5; $('#simL').textContent = fmtD(sim) + ' ' + fmtT(sim); };
  $('#simGo').onclick = () => { if (sim) { $('#preview').hidden = false; cityView = null; lastKey = ''; refresh(); showCity(cityAt(now()), true); } tab('map'); };
  const ft = $('#flT'); if (ft) ft.onchange = () => { const d = new Date(fl.t || Date.UTC(2026, 11, 14)); store.set('time.flight', d.toISOString().slice(0, 10) + 'T' + ft.value); lastKey = ''; toast('Flight time saved.'); };
}

/* ---------- Play panel ---------- */
let game = store.get('game', 'quiz'), qi = 0, qs = 0, qorder = [], memState = null;
function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function renderPlay() {
  const best = store.get('best', 0);
  let h = '<h2>Play</h2><p class="sub">Little games for queues, trams and the train.</p><div class="seg">' +
    [['quiz', 'Trivia'], ['mem', 'Word match'], ['stamps', 'Stamps']].map(([k, n]) => '<button data-g="' + k + '" class="' + (game === k ? 'on' : '') + '">' + n + '</button>').join('') + '</div>';
  if (game === 'quiz') {
    if (!qorder.length) { qorder = shuffle(QUIZ.map((_, i) => i)).slice(0, 8); qi = 0; qs = 0; }
    if (qi >= qorder.length) {
      if (qs > best) store.set('best', qs);
      h += '<div class="tile"><h3 style="font-size:26px">' + qs + ' / ' + qorder.length + '</h3><p style="margin:6px 0 12px">' + (qs >= 7 ? 'Fantástico! You\'re practically Portuguese.' : qs >= 4 ? 'Muito bem! Nice work.' : 'Good start. Try again on the next tram!') + '</p><button class="btn yel" id="again">Play again</button></div>';
    } else {
      const q = QUIZ[qorder[qi]];
      h += '<div class="box"><div class="score"><span>Question ' + (qi + 1) + ' of ' + qorder.length + '</span><span>Score ' + qs + ' · best ' + best + '</span></div><div class="q">' + esc(q[0]) + '</div><div class="opts">' + q[1].map((o, i) => '<button data-a="' + i + '">' + esc(o) + '</button>').join('') + '</div><p id="why" class="note"></p></div>';
    }
  } else if (game === 'mem') {
    if (!memState) newMem();
    const pairs = memState.done.size / 2;
    h += '<div class="box"><div class="score"><span>Match the Portuguese to English</span><span>' + pairs + ' / 6 · ' + memState.moves + ' moves</span></div></div><div class="mem">' +
      memState.cards.map((c, i) => '<button data-m="' + i + '" class="' + (memState.done.has(i) ? 'done' : memState.open.includes(i) ? 'up' : '') + '">' + (memState.done.has(i) || memState.open.includes(i) ? esc(c.txt) : '') + '</button>').join('') + '</div>' +
      (pairs === 6 ? '<div class="tile" style="margin-top:12px"><h3>Parabéns!</h3><p>All matched in ' + memState.moves + ' moves.</p><button class="btn yel" id="memAgain">New words</button></div>' : '');
  } else {
    h += '<div class="box"><h3>' + stamps.size + ' of ' + POIS.length + ' stamps</h3><p class="note" style="margin:0">Walk up to a place and tap "Collect stamp" when it pops up, or tap its pin.</p></div><div class="stamps">' +
      POIS.map(p => '<div class="stamp ' + (stamps.has(p.id) ? 'got' : '') + '">' + esc(p.n.replace(/ \(.*\)/, '')) + '</div>').join('') + '</div>';
  }
  $('#playIn').innerHTML = h;
}
function newMem() {
  const pick = shuffle(PH.filter(p => p[0].length < 16)).slice(0, 6);
  const cards = shuffle(pick.flatMap((p, i) => [{ k: i, txt: p[0] }, { k: i, txt: p[2].replace(/ \(.*\)/, '') }]));
  memState = { cards, open: [], done: new Set(), moves: 0 };
}
$('#playIn').addEventListener('click', ev => {
  const b = ev.target.closest('button'); if (!b) return;
  if (b.dataset.g) { game = b.dataset.g; store.set('game', game); renderPlay(); return; }
  if (b.id === 'again') { qorder = []; renderPlay(); return; }
  if (b.id === 'memAgain') { newMem(); renderPlay(); return; }
  if (b.dataset.a != null && !b.parentNode.dataset.done) {
    const q = QUIZ[qorder[qi]], a = +b.dataset.a; b.parentNode.dataset.done = 1;
    [...b.parentNode.children].forEach((x, i) => { if (i === q[2]) x.classList.add('ok'); else if (x === b) x.classList.add('no'); });
    if (a === q[2]) qs++;
    $('#why').textContent = (a === q[2] ? 'Certo! ' : 'Not quite. ') + q[3];
    setTimeout(() => { qi++; renderPlay(); }, 2200); return;
  }
  if (b.dataset.m != null) {
    const i = +b.dataset.m, s = memState;
    if (s.done.has(i) || s.open.includes(i) || s.open.length === 2) return;
    s.open.push(i); if (PH.some(p => p[0] === s.cards[i].txt)) say(s.cards[i].txt);
    if (s.open.length === 2) {
      s.moves++; const [x, y] = s.open;
      if (s.cards[x].k === s.cards[y].k) { s.done.add(x); s.done.add(y); s.open = []; }
      else setTimeout(() => { s.open = []; renderPlay(); }, 900);
    }
    renderPlay();
  }
});

/* ---------- Words panel ---------- */
function renderWords() {
  const day = Math.floor(Date.now() / 864e5) % PH.length, w = PH[day];
  $('#wordsIn').innerHTML = '<h2>Words</h2><p class="sub">European Portuguese sounds softer and "swallows" vowels. Tap to hear it.</p>' +
    '<div class="tile"><div style="font-weight:800;opacity:.9">Word of the day</div><div class="disp" style="font-size:34px;line-height:1.1">' + esc(w[0]) + '</div><div>' + esc(w[1]) + ' · ' + esc(w[2]) + '</div><button class="btn yel" style="margin-top:10px" data-say="' + esc(w[0]) + '">Hear it</button></div>' +
    '<div class="box">' + PH.map(p => '<div class="ph"><div><b>' + esc(p[0]) + '</b><i>' + esc(p[1]) + '</i> · ' + esc(p[2]) + '</div><button class="say" data-say="' + esc(p[0]) + '" aria-label="Hear ' + esc(p[0]) + '">' + SPK + '</button></div>').join('') + '</div>' +
    '<p class="note">Voice uses your phone\'s built-in Portuguese voice when it has one.</p>';
}

/* ---------- Tools panel ---------- */
let rate = store.get('rate', 3.45), rateSrc = store.get('rateSrc', 'saved'), eurFirst = true, wx = store.get('wx', {});
function renderTools() {
  const c = cityAt(now());
  const w = wx[c];
  const codes = { 0: 'Sunny', 1: 'Mostly sunny', 2: 'Partly cloudy', 3: 'Cloudy', 45: 'Fog', 48: 'Fog', 51: 'Drizzle', 53: 'Drizzle', 55: 'Drizzle', 61: 'Light rain', 63: 'Rain', 65: 'Heavy rain', 80: 'Showers', 81: 'Showers', 82: 'Heavy showers', 95: 'Storm' };
  let h = '<h2>Tools</h2><p class="sub">Money, weather and handy know-how.</p>';
  h += '<div class="box"><h3>Euro ⇄ Shekel</h3><div class="conv"><input id="cA" inputmode="decimal" value="10" aria-label="' + (eurFirst ? 'Euros' : 'Shekels') + '"><button class="swap" id="swap" aria-label="Swap">⇄</button><input id="cB" inputmode="decimal" aria-label="' + (eurFirst ? 'Shekels' : 'Euros') + '"></div><div style="display:flex;justify-content:space-between;font-weight:800;color:var(--soft);font-size:14px;margin-top:4px"><span>' + (eurFirst ? '€ Euro' : '₪ Shekel') + '</span><span>' + (eurFirst ? '₪ Shekel' : '€ Euro') + '</span></div>' +
    '<div class="quick">' + [['Espresso (bica)', 1], ['Pastel de nata', 1.6], ['Tram 28 ticket', 3.1], ['Glass of wine', 4], ['Taxi airport to Baixa', 20], ['Steak dinner for two', 80]].map(([n, v]) => '<button data-eur="' + v + '">' + esc(n) + '<b>€' + v + ' ≈ ₪' + Math.round(v * rate) + '</b></button>').join('') + '</div>' +
    '<p class="note">€1 = ₪' + rate.toFixed(3) + ' (' + esc(rateSrc) + '). Typical prices; card fees from your bank may add 1 to 3%. <label for="rateIn">Your rate:</label> <input id="rateIn" inputmode="decimal" style="width:6em;min-height:36px;padding:4px 8px" value="' + rate.toFixed(3) + '"></p></div>';
  h += '<div class="box"><h3>Weather in ' + esc(CITY[c].n) + '</h3>' + (w ? '<p style="margin:0 0 8px"><b class="disp" style="font-size:30px">' + Math.round(w.cur) + '°C</b> ' + esc(codes[w.code] || '') + '</p><div class="wx">' + w.days.slice(0, 7).map(d => '<div>' + esc(d.d) + '<b>' + Math.round(d.hi) + '°</b>' + Math.round(d.lo) + '° · ' + d.p + '% rain</div>').join('') + '</div><p class="note">Live forecast from Open-Meteo.</p>' : '<p>Typical December: ' + (c === 'L' ? '15°C by day, 9°C at night, rain about 1 day in 3.' : '14°C by day, 6°C at night, rainier than Lisbon.') + ' Live forecast loads when you\'re online.</p>') + '</div>';
  h += '<div class="box tips"><h3>First-timer tips</h3><ul style="padding-left:20px;margin:0">' +
    '<li><b>Emergency: 112.</b> Tourist police in Lisbon: Praça dos Restauradores.</li>' +
    '<li><b>Couvert:</b> the bread, butter and olives put on your table are not free. Say "não, obrigado" if you won\'t eat them. Easy keto win!</li>' +
    '<li><b>Tipping:</b> not expected; round up or leave 5 to 10% for great service.</li>' +
    '<li><b>Cobbles get slippery</b> when wet and the hills are steep. Shoes with grip, and take the tram or a taxi uphill.</li>' +
    '<li><b>Pickpockets</b> love Tram 28 and the Santa Justa queue. Zip your bag in front.</li>' +
    '<li><b>Transport card:</b> buy a reusable "Viva Viagem" card at any metro station and top it up. Uber and Bolt work well in both cities.</li>' +
    '<li><b>Tap water</b> is safe to drink. Ask for "água da torneira".</li>' +
    '<li><b>Pharmacy</b> = green cross, "Farmácia". Pharmacists give good advice for small problems.</li>' +
    '<li><b>Dinner is late:</b> kitchens open around 19:30, locals eat at 20:30 to 21:00.</li>' +
    '<li><b>Time:</b> Portugal is 2 hours behind Israel in December.</li></ul></div>';
  h += '<div class="box"><h3>Useful links</h3><p style="margin:0"><a href="https://www.ipma.pt/en/" target="_blank" rel="noopener">IPMA, Portugal\'s weather service</a><br><a href="https://www.cp.pt/passageiros/en" target="_blank" rel="noopener">CP trains (Lisbon to Porto)</a></p></div>';
  h += '<button class="btn alt" id="resetAll">Reset games and stamps</button>';
  $('#toolsIn').innerHTML = h;
  const A = $('#cA'), B = $('#cB'), num = v => parseFloat(String(v).replace(',', '.')) || 0;
  const conv = () => { const v = num(A.value); B.value = (eurFirst ? v * rate : v / rate).toFixed(2); };
  const back = () => { const v = num(B.value); A.value = (eurFirst ? v / rate : v * rate).toFixed(2); };
  A.oninput = conv; B.oninput = back; conv();
  $('#swap').onclick = () => { eurFirst = !eurFirst; renderTools(); };
  $('#rateIn').onchange = e => { const v = num(e.target.value); if (v > 1 && v < 10) { rate = v; rateSrc = 'set by you'; store.set('rate', rate); store.set('rateSrc', rateSrc); renderTools(); updEur(); } };
  $('#resetAll').onclick = () => { if ($('#resetAll').dataset.sure) { stamps.clear(); store.set('stamps', []); store.set('best', 0); toast('Reset done.'); renderTools(); } else { $('#resetAll').dataset.sure = 1; $('#resetAll').textContent = 'Tap again to confirm reset'; } };
  $('#toolsIn').querySelectorAll('[data-eur]').forEach(b => b.onclick = () => { eurFirst = true; renderTools(); $('#cA').value = b.dataset.eur; $('#cA').oninput(); });
}
function updEur() { $('#eurchip').innerHTML = '€1 = ₪' + esc(rate.toFixed(2)); }
function updWx() { const c = cityAt(now()), w = wx[c]; $('#wxchip').innerHTML = w ? Math.round(w.cur) + '°C <small>' + esc(CITY[c].n) + '</small>' : (c === 'L' ? '15°' : '14°') + ' <small>typical</small>'; }
async function fetchLive() {
  try {
    const r = await fetch('https://api.frankfurter.dev/v1/latest?base=EUR&symbols=ILS'); const j = await r.json();
    if (j?.rates?.ILS && rateSrc !== 'set by you') { rate = j.rates.ILS; rateSrc = 'European Central Bank rate, ' + j.date; store.set('rate', rate); store.set('rateSrc', rateSrc); updEur(); }
  } catch (e) {}
  for (const c of ['L', 'P']) {
    try {
      const [la, lo] = CITY[c].wx;
      const r = await fetch('https://api.open-meteo.com/v1/forecast?latitude=' + la + '&longitude=' + lo + '&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Europe%2FLisbon&forecast_days=16');
      const j = await r.json();
      wx[c] = { cur: j.current.temperature_2m, code: j.current.weather_code, days: j.daily.time.map((d, i) => ({ d: fmtD(Date.parse(d + 'T12:00Z')).slice(0, 6), hi: j.daily.temperature_2m_max[i], lo: j.daily.temperature_2m_min[i], p: j.daily.precipitation_probability_max[i] ?? 0 })) };
    } catch (e) {}
  }
  store.set('wx', wx); updWx();
}


/* ---------- Ask anything (opens the question in the person's own Claude app; nothing is paid or sent by this page) ---------- */
function nearestPlace() {
  const t = now(), c = cityAt(t), ref = refPoint(c);
  const p = POIS.filter(x => x.c === c).sort((a, b) => dist(ref, a) - dist(ref, b))[0];
  return { c, name: gps() ? p.n : (stayFor(c)?.name || p.n) };
}
function askPrompt(q) {
  const t = now(), np = nearestPlace();
  return 'We are a couple in our 40s on holiday in ' + CITY[np.c].n + ', Portugal. It is ' + fmtD(t) + ', ' + fmtT(t) + ' local time. We are near ' + np.name + ', on foot. My partner does not eat fish or seafood, and I eat keto (no sugar, low carb). He loves ice cream and sweets. Please answer briefly with specific places, walking times and Google Maps links.\n\nQuestion: ' + q;
}
function renderAsk() {
  const np = nearestPlace();
  $('#askIn').innerHTML = '<h2>Ask anything</h2><p class="sub">Type a question. It opens in your Claude app with where you are and your food preferences already filled in.</p>' +
    '<textarea id="askQ" placeholder="Where\'s the nearest park with nice benches where we can eat our ice cream?"></textarea>' +
    '<div class="ex">' + ['Nearest park with benches for our ice cream?', 'A keto-friendly dinner nearby, no fish?', 'Best gelato within 10 minutes?', 'Somewhere dry and fun if it rains?', 'Is there a pharmacy open now?'].map(e => '<button data-ex="' + esc(e) + '">' + esc(e) + '</button>').join('') + '</div>' +
    '<div class="btns"><a class="btn" id="askClaude" target="_blank" rel="noopener" href="#">Ask Claude</a><a class="btn alt" id="askMaps" target="_blank" rel="noopener" href="#">Search Google Maps nearby</a></div>' +
    '<p class="note">Using: near ' + esc(np.name) + ', ' + esc(CITY[np.c].n) + '. Uses your own Claude account, with no extra cost. Nothing is sent until you tap a button.</p>';
  const q = $('#askQ');
  const upd = () => {
    const v = q.value.trim() || q.placeholder;
    $('#askClaude').href = 'https://claude.ai/new?q=' + encodeURIComponent(askPrompt(v));
    $('#askMaps').href = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(v.replace(/\?$/, '') + ' near ' + np.name + ', ' + CITY[np.c].n);
  };
  q.oninput = upd; upd();
  $('#askIn').querySelectorAll('[data-ex]').forEach(b => b.onclick = () => { q.value = b.dataset.ex; upd(); q.focus(); });
}
function goHome() {
  const c = cityAt(now()), s = stayFor(c) || stays()[0];
  if (!s) { toast('Open your personal link to load your hotel.'); return; }
  tab('map'); showCity(s.city, false);
  map?.flyTo({ center: [s.lo, s.la], zoom: 16.5, duration: 900 });
}

/* ---------- tabs & events ---------- */
function tab(name) {
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === name));
  ['ask', 'plan', 'play', 'words', 'tools'].forEach(p => $('#p-' + p).hidden = p !== name);
  closeSheet();
  if (name === 'ask') renderAsk(); if (name === 'plan') renderPlan(); if (name === 'play') renderPlay(); if (name === 'words') renderWords(); if (name === 'tools') renderTools();
  if (name === 'map') { map?.resize(); lastKey = ''; refresh(); }
}
document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-t],[data-tab],[data-open],[data-say],[data-stamp],#closeSheet,#preview,#locate,#cityBtn,#d3,#homeBtn');
  if (!b) return;
  if (b.dataset.t) tab(b.dataset.t);
  else if (b.dataset.tab) tab(b.dataset.tab);
  else if (b.dataset.open) openPlace(b.dataset.open);
  else if (b.dataset.say) say(b.dataset.say);
  else if (b.dataset.stamp) collect(b.dataset.stamp);
  else if (b.id === 'closeSheet') closeSheet();
  else if (b.id === 'preview') { sim = null; b.hidden = true; cityView = null; lastKey = ''; refresh(); showCity(cityAt(now()), true); }
  else if (b.id === 'locate') { follow = true; b.classList.add('on'); if (here && map) map.easeTo({ center: [here.lo, here.la], zoom: 17 }); startGPS(); }
  else if (b.id === 'd3') toggle3D();
  else if (b.id === 'homeBtn') goHome();
  else if (b.id === 'cityBtn') showCity(cityView === 'L' ? 'P' : 'L', true);
});


initMap();
$('#d3').classList.toggle('on', is3D);
refresh();
updEur(); updWx();
fetchLive();
startGPS();
setInterval(refresh, 30000);
try { speechSynthesis.getVoices(); } catch (e) {}
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}

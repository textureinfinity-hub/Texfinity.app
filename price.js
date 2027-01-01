// Pro's price: the one place to change it. Every price on the site reads proPrice(), and a sale
// ends by itself when the visitor's clock passes SALE_END, so ending it needs no new deploy.
(function(){
  const FULL=20,SALE=14.99;
  const SALE_END=Date.parse('2027-01-03T12:30:00+02:00'); // 3 January 2027, 12:30 in Sofia (EET, UTC+2), the same moment as in the app and the Discord bot
  const END_TEXT=new Intl.DateTimeFormat('en-GB',{dateStyle:'long',timeZone:'Europe/Sofia'}).format(SALE_END);
  const eur=v=>'€'+(Number.isInteger(v)?v:v.toFixed(2));
  globalThis.proPrice=(now=Date.now())=>{
    const sale=now<SALE_END;
    return{price:sale?SALE:FULL,full:FULL,sale,ends:SALE_END,endDate:END_TEXT,endText:END_TEXT+', 12:30 Bulgarian time',eur};
  };
})();

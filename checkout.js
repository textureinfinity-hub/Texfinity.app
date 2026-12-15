// The checkout rules (the price comes from price.js), without the page: store.js draws them, tests/checkout.test.mjs tests them.
// Ko-fi takes the money and tells our account server, which unlocks Pro on that email by itself.
// Before Ko-fi opens we save the Discord username with the email, so our bot can give the Pro role.
(function(){
  const DISCORD_NAME=/^(?!.*\.\.)[a-z0-9_.]{2,32}$/;
  const EMAIL=/^[^@\s]+@[^@\s]+\.[^@\s]+$/;
  const DISCORD_HINT='Use your Discord username (under your name in Discord, like efou_), not your display name.';
  const cleanEmail=v=>v.trim(),cleanDiscord=v=>v.trim().replace(/^@/,'').toLowerCase();

  // save({email,discord}) resolves to {saved,refused}: refused is the server's reason for saying no to the name
  globalThis.createCheckout=({cart,save})=>{
    let email='',discord='',roleSaved=false,busy=false,stage='details';
    return{
      get PRICE(){return proPrice().price}, // read each time, so a sale that ends while the page is open ends here too
      get email(){return email},get discord(){return discord},get roleSaved(){return roleSaved},
      get busy(){return busy},get stage(){return stage},
      // what's wrong with a box while it's being filled in (an empty one is fine until Pay is pressed)
      emailError(v){v=cleanEmail(v);return v&&!EMAIL.test(v)?'That email doesn’t look right.':''},
      discordError(v){v=cleanDiscord(v);return v&&!DISCORD_NAME.test(v)?DISCORD_HINT:''},
      // resolves to {field,error} for a wrong entry, {ready:true} when Ko-fi can open, or {} if Pro left the cart meanwhile
      async submit(rawEmail,rawDiscord){
        const e=cleanEmail(rawEmail),d=cleanDiscord(rawDiscord);
        if(!EMAIL.test(e))return{field:'email',error:'Enter the email you use (or will use) to log in to Texfinity.'};
        if(!d)return{field:'discord',error:'Enter your Discord username so our bot can give you the Pro role.'};
        if(!DISCORD_NAME.test(d))return{field:'discord',error:DISCORD_HINT};
        email=e;discord=d;roleSaved=false;busy=true;let refused='';
        try{({saved:roleSaved,refused}=await save({email,discord}))}
        catch{/* server unreachable or too slow: paying still works, the role then comes from a ticket */}
        busy=false;
        if(!cart.has('pro'))return{};
        return refused?{field:'discord',error:refused}:{ready:true};
      },
      paid(){stage='paid'},
      restart(){stage='details'},
      orderText(){const p=proPrice();return 'Texfinity Pro order\nEmail for the license: '+email+'\nDiscord: @'+discord+'\nItems: PRO\nTotal: '+p.eur(p.price)+'\nPaid with Ko-fi (receipt attached)'}
    };
  };

  // the real save: our account server, given up on after a few seconds so a slow server never blocks a sale
  globalThis.accountServer=(url,ms=8000)=>async order=>{
    const r=await fetch(url+'/pro-discord',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(order),signal:AbortSignal.timeout(ms)});
    const d=await r.json().catch(()=>({}));
    return{saved:r.ok,refused:r.status===400&&d.error||''};
  };
})();

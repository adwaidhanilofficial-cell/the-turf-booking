// Explicit development-only simulation. Never used by authenticated production routes.
const key='turf.preview.management.v1';
const profile={id:'preview-admin',full_name:'Preview Administrator',role:'admin',email:'preview@example.test',is_blocked:false};
export function managementPreviewSource(){
 if(!import.meta.env.DEV || new URLSearchParams(location.search).get('preview')!=='1')throw Error('Local preview required');
 const seed=()=>({venues:[{id:'the-turf',name:'Panchayath Ground',address:'Kannambra-I, Kerala 678686',phone:'',email:'',latitude:null,longitude:null,maps_url:'',features:[]}],venue_hours:Array.from({length:7},(_,d)=>({venue_id:'the-turf',day_of_week:d,enabled:true,open_time:'06:00',close_time:'23:00'})),venue_booking_settings:[{venue_id:'the-turf',slot_duration_minutes:60,advance_booking_days:60,weekend_enabled:false,weekend_surcharge:0,peak_enabled:false,peak_start:'18:00',peak_end:'22:00',peak_price:500}],pricing_rules:[{id:'preview-rate',venue_id:'the-turf',name:'Standard',start_time:'06:00',end_time:'23:00',price_per_hour:500}],profiles:[profile],support_settings:[{id:true,support_phone:'',support_email:'',whatsapp_number:'',help_message:''}],policy_documents:['terms-and-conditions','privacy-policy','cancellation-policy','refund-policy'].map(slug=>({slug,title:slug.replaceAll('-',' '),content:'',version:1,is_published:false})),venue_gallery:[],maintenance_blocks:[],staff_invites:[],staff_permissions:[],reviews:[],bookings:[],payments:[],exports:[],staff_logs:[],qr_scans:[],faqs:[],admin_preferences:[]});
 const read=()=>{try{return {...seed(),...JSON.parse(localStorage.getItem(key)||'{}')}}catch{return seed()}};
 const write=data=>localStorage.setItem(key,JSON.stringify(data));
 function query(table){let op='select',payload,filters=[],sort,range,single=false;
  const q={select(){return q},eq(k,v){filters.push(r=>r[k]===v);return q},neq(k,v){filters.push(r=>r[k]!==v);return q},is(k,v){filters.push(r=>(r[k]??null)===v);return q},gte(k,v){filters.push(r=>r[k]>=v);return q},lte(k,v){filters.push(r=>r[k]<=v);return q},order(k,opts={}){sort=[k,opts.ascending!==false];return q},range(a,b){range=[a,b];return q},single(){single=true;return q},maybeSingle(){single=true;return q},update(v){op='update';payload=v;return q},upsert(v){op='upsert';payload=v;return q},insert(v){op='upsert';payload=v;return q},delete(){op='delete';return q},then(resolve,reject){return Promise.resolve().then(()=>{
    const data=read();if(!(table in data))throw Error('This feature requires a connected account.');
    let items=data[table], matches=items.filter(r=>filters.every(f=>f(r)));
    if(op==='upsert'){matches=(Array.isArray(payload)?payload:[payload]).map(v=>{const pk=v.user_id?'user_id':v.slug?'slug':v.id!==undefined?'id':v.venue_id?'venue_id':'id',id=v[pk]??crypto.randomUUID();return {...items.find(r=>r[pk]===id),...v,[pk]:id,created_at:v.created_at||new Date().toISOString()};});data[table]=[...items.filter(r=>!matches.some(v=>(v.user_id&&v.user_id===r.user_id)||(v.slug&&v.slug===r.slug)||(v.id!==undefined&&v.id===r.id)||(v.venue_id&&v.venue_id===r.venue_id&&!v.id))),...matches];}
    if(op==='update'){data[table]=items.map(r=>matches.includes(r)?{...r,...payload}:r);matches=matches.map(r=>({...r,...payload}));}
    if(op==='delete')data[table]=items.filter(r=>!matches.includes(r));
    if(op!=='select'){if(table==='maintenance_blocks'&&matches.some(b=>Date.parse(b.end_at)<=Date.parse(b.start_at)))throw Error('End must be after start');write(data);}
    if(sort)matches.sort((a,b)=>String(a[sort[0]]).localeCompare(String(b[sort[0]]))*(sort[1]?1:-1));if(range)matches=matches.slice(range[0],range[1]+1);
    return {data:single?matches[0]||null:matches,error:null};
  }).then(resolve,reject)}};return q;
 }
 const result=async promise=>{const {data,error}=await promise;if(error)throw error;return data;};
 const db={from:query,rpc:async(name,v)=>{if(name!=='save_pricing')throw Error('Staff identity and access changes require a real authenticated account.');const data=read();data.venue_booking_settings=[v.p_settings];data.pricing_rules=v.p_rules;data.venue_hours=v.p_hours;write(data);return {data:true};},functions:{invoke:async()=>({error:new Error('Invitations require a real authenticated account. No message was sent.')})},storage:{from:()=>({remove:async()=>({data:[]})})}};
 return {profile,preview:true,db,result,rows:(table,filter=q=>q)=>result(filter(query(table))),save:(table,data)=>result(query(table).upsert(data)),remove:(table,id)=>result(query(table).delete().eq('id',id)),imageUrl:async(bucket,path)=>path,
 upload:async(bucket,file)=>{if(!file||!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>1024*1024)throw Error('Choose a JPG, PNG or WebP of at most 1 MB for this local preview.');return new Promise(resolve=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.readAsDataURL(file);});}};
}

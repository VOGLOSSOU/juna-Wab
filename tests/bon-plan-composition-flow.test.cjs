const {test}=require('node:test')
const assert=require('node:assert/strict')
const compile=require('./helpers/compile.cjs')
const {createFakeReact,createJsxRuntime,findClickable}=require('./helpers/fake-react.cjs')
const flush=async()=>{for(let i=0;i<25;i++)await Promise.resolve()}
const text=n=>n==null?'':Array.isArray(n)?n.map(text).join(''):typeof n==='object'?text(n.props?.children):String(n)
function find(n,p){if(!n||typeof n!=='object')return null;if(Array.isArray(n))return n.map(v=>find(v,p)).find(Boolean)??null;return p(n)?n:find(n.props?.children,p)}
const provider={id:'resto-1',businessName:'Resto',acceptsDelivery:true,acceptsPickup:false}
const main={id:'meal-1',providerId:provider.id,name:'Poulet',description:'Poulet et riz',price:3000,priceType:'FIXED',provider}
const drink={id:'drink-1',name:'Jus',price:500,priceType:'FIXED',category:'DRINK'}
const resolved=[{role:'MAIN',mealId:main.id,mealNameSnapshot:main.name,priceMode:'FIXED',unitPrice:3000,quantity:1,pricingId:null,pricingLabelSnapshot:null,includedItemsSnapshot:null}]
const preview={providerId:provider.id,lines:resolved,totalAmount:3000,commissionAmount:150,netAmount:2850}
const selection={providerId:provider.id,lines:[{role:'MAIN',mealId:main.id,quantity:1}],preview,mealName:main.name,providerName:'Resto',note:'Sans piment'}

function harness(t,{account=null,api={},reception=false,meal=main}={}){
 const oldWindow=global.window,oldStorage=global.sessionStorage,oldSet=global.setTimeout,oldClear=global.clearTimeout
 const items=new Map(),timers=new Map();let timerId=0
 const storage={getItem:k=>items.get(k)??null,setItem:(k,v)=>items.set(k,String(v)),removeItem:k=>items.delete(k)}
 global.window={sessionStorage:storage};global.sessionStorage=storage
 global.setTimeout=fn=>{const id=++timerId;timers.set(id,fn);return id};global.clearTimeout=id=>timers.delete(id)
 t.after(()=>{if(oldWindow===undefined)delete global.window;else global.window=oldWindow;if(oldStorage===undefined)delete global.sessionStorage;else global.sessionStorage=oldStorage;global.setTimeout=oldSet;global.clearTimeout=oldClear})
 const jsx=createJsxRuntime(),fake=createFakeReact(),routes=[],calls={preview:[],quote:[],get:0}
 const session=compile('lib/utils/session-intent.ts'),store=compile('lib/utils/bon-plan-session.ts',{'./session-intent':session})
 const choices=compile('components/bon-plans/meal-choice.tsx',{'react/jsx-runtime':jsx,'@/lib/utils':{formatPrice:(n,c='XOF')=>`${n} ${c}`}})
 const state={user:account?{id:account}:null};const auth=selector=>selector(state)
 const errors=compile('lib/utils/api-error.ts',{'react-hot-toast':{__esModule:true,default:{error(){}}}})
 const router={push:path=>routes.push(path),replace:path=>routes.push(path)}
 const {default:Page}=compile(reception?'app/(main)/bons-plans/checkout/reception/_reception-client.tsx':'app/(main)/bons-plans/[mealId]/_bons-plans-meal-client.tsx',{
  react:fake.react,'react/jsx-runtime':jsx,'next/navigation':{useParams:()=>({mealId:'meal-1'}),useSearchParams:()=>({get:()=> 'meal-1'}),useRouter:()=>router},
  'next/image':{__esModule:true,default:'img'},'next/link':{__esModule:true,default:'a'},'@/lib/store/auth':{useAuthStore:auth},'@/lib/hooks/use-auth-guard':{useAuthGuard:()=>({hydrated:true,isAuthenticated:!!account})},
  '@/lib/api/bon-plan':{getBonPlanMeal:async()=>{calls.get++;return{meal,addons:[drink]}},previewBonPlan:async input=>{calls.preview.push(input);return api.preview?api.preview(input):preview},quoteBonPlan:async input=>{calls.quote.push(input);return api.quote?api.quote(input):{...preview,...input}}},
  '@/lib/utils/request-guard':compile('lib/utils/request-guard.ts'),'@/lib/utils/bon-plan-session':store,'@/lib/utils/api-error':errors,
  '@/lib/utils':{formatPrice:(n,c='XOF')=>`${n} ${c}`},'@/components/bon-plans/meal-choice':choices,'@/components/bon-plans/order-lines':{BonPlanOrderLines:'OrderLines'},
 })
 const render=()=>fake.render(Page)
 async function settle(){await flush();render();await flush();render();for(const [id,fn]of [...timers]){timers.delete(id);fn()}await flush();return render()}
 return{render,settle,store,items,calls,routes,choices}
}

test('a visitor previews the meal without an address, and additions stay optional',async t=>{
 const h=harness(t);h.render();const tree=await h.settle()
 assert.equal(h.calls.preview.length,1)
 assert.deepEqual(h.calls.preview[0],{providerId:provider.id,lines:[{role:'MAIN',mealId:main.id,quantity:1}]})
 assert.equal(h.calls.quote.length,0)
 assert.doesNotMatch(text(tree),/Mode de réception|Adresse de livraison/)
 findClickable(tree,'Continuer').props.onClick()
 assert.match(h.routes[0],/checkout\/reception/)
 assert.equal(h.store.readBonPlanSelection('meal-1','A').note,undefined)
})

test('main quantity and optional addition have independent quantities in the server preview',async t=>{
 const h=harness(t);h.render();let tree=await h.settle()
 find(tree,n=>n.type===h.choices.BonPlanQuantity&&n.props.label==='plat principal').props.onChange(2)
 tree=h.render();find(tree,n=>n.props?.['aria-label']==='Ajouter Jus').props.onClick()
 await h.settle()
 assert.deepEqual(h.calls.preview.at(-1).lines,[{role:'MAIN',mealId:'meal-1',quantity:2},{role:'ADDON',mealId:'drink-1',quantity:1}])
})

test('a required variant must be selected before the preview or continuation',async t=>{
 const h=harness(t,{meal:{...main,priceType:'MULTIPLE',pricings:[{id:'half',label:'Demi',price:2000}]}})
 h.render();let tree=await h.settle();assert.equal(h.calls.preview.length,0)
 find(tree,n=>n.type===h.choices.BonPlanPriceChoice).props.onPricing('half')
 tree=await h.settle();assert.equal(h.calls.preview[0].lines[0].pricingId,'half');assert.ok(findClickable(tree,'Continuer'))
})

test('reception asks for a real delivery address before the final authenticated quote',async t=>{
 const h=harness(t,{account:'A',reception:true,api:{quote:async input=>({...input,...preview,totalAmount:3500})}})
 h.store.writeBonPlanSelection('meal-1','guest',selection)
 h.render();let tree=await h.settle();assert.equal(h.calls.quote.length,0)
 assert.equal(find(tree,n=>n.type==='input'&&n.props.value==='PICKUP'),null)
 find(tree,n=>n.type==='input'&&n.props.autoComplete==='street-address').props.onChange({target:{value:'Quartier et repère'}})
 tree=await h.settle()
 assert.equal(h.calls.quote[0].deliveryMethod,'DELIVERY');assert.equal(h.calls.quote[0].deliveryAddress,'Quartier et repère')
 assert.equal(h.calls.quote[0].note,'Sans piment');assert.match(text(tree),/Le prix a été actualisé/)
 findClickable(tree,'Passer au paiement').props.onClick()
 assert.equal(h.store.readBonPlanQuote('meal-1','A').quote.totalAmount,3500)
 assert.match(h.routes[0],/checkout\?mealId/)
 assert.equal(h.store.readBonPlanSelection('meal-1','B'),null)
})

test('an unresolved payment is resumed before reception or any catalogue dependency',async t=>{
 const h=harness(t,{account:'A',reception:true})
 h.store.writeBonPlanIntent('meal-1',{ownerId:'A',clientRequestId:'request-1',submitted:true,payload:{...selection,deliveryMethod:'PICKUP',clientRequestId:'request-1',expectedTotalAmount:3000,phoneNumber:'0166000000',provider:'MTN'}})
 h.render();await h.settle()
 assert.match(h.routes[0],/checkout\?mealId/);assert.equal(h.calls.get,0);assert.equal(h.calls.quote.length,0)
})
